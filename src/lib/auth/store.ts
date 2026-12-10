// ============================================================
// 用户与会话存储（server-only）
// ============================================================
// 项目没有数据库，这里用一个 JSON 文件持久化账号和会话：
//   <项目根>/data/auth.json
// 首次运行自动写入内置账号 admin / admin（超级管理员）。
// 这个文件已被 .gitignore 忽略，不会提交到仓库。
//
// 想换成真实数据库时，只需替换本文件里的函数实现：
// 上层 API / session.ts 只依赖这里导出的函数签名。
// ============================================================

import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { hashPassword, verifyPassword } from './password';
import { isRole, SESSION_MAX_AGE, type Role } from './constants';

export type AccountRecord = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
  builtin: boolean;
  lastLoginAt?: string;
};

export type PublicAccount = Omit<AccountRecord, 'passwordHash'>;

type SessionRecord = {
  token: string;
  uid: string;
  expiresAt: number;
};

type AuthDb = {
  accounts: AccountRecord[];
  sessions: SessionRecord[];
};

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'auth.json');
const BUILTIN_ADMIN_ID = 'builtin-admin';

function seedDb(): AuthDb {
  return {
    accounts: [
      {
        id: BUILTIN_ADMIN_ID,
        username: 'admin',
        displayName: 'admin',
        role: 'superadmin',
        passwordHash: hashPassword('admin'),
        createdAt: new Date().toISOString(),
        builtin: true
      }
    ],
    sessions: []
  };
}

// 只读 / 无状态部署环境（例如某些托管沙箱）无法写文件，此时降级为进程内存模式。
// 重要：只要文件可写，就每次重新读取文件——Server Component 与 Route Handler
// 会被打成不同的模块实例，长期缓存内存副本会让页面层读不到 API 层刚写入的会话。
let memoryFallback: AuthDb | null = null;
let fileWritable = true;

async function loadDb(): Promise<AuthDb> {
  if (!fileWritable && memoryFallback) return memoryFallback;
  try {
    const parsed = JSON.parse(await fs.readFile(DB_FILE, 'utf8')) as AuthDb;
    if (Array.isArray(parsed?.accounts) && Array.isArray(parsed?.sessions)) {
      memoryFallback = parsed;
      return parsed;
    }
  } catch {
    // 文件不存在或格式损坏
  }
  if (memoryFallback) return memoryFallback;
  const db = seedDb();
  await persistDb(db);
  return db;
}

async function persistDb(db: AuthDb): Promise<void> {
  memoryFallback = db;
  if (!fileWritable) return;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // 降级为内存模式：功能仍可用，但重启后会回到初始种子状态
    fileWritable = false;
  }
}

// 串行化文件读写，避免并发请求同时写造成数据丢失
let queue: Promise<unknown> = Promise.resolve();
function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

function withDb<T>(fn: (db: AuthDb) => T | Promise<T>, persist = false): Promise<T> {
  return serialize(async () => {
    const db = await loadDb();
    const result = await fn(db);
    if (persist) await persistDb(db);
    return result;
  });
}

function pruneSessions(db: AuthDb) {
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => s.expiresAt > now);
}

function toPublic(account: AccountRecord): PublicAccount {
  const { passwordHash: _passwordHash, ...rest } = account;
  return rest;
}

function newId(): string {
  return randomBytes(8).toString('hex');
}

// ------------------------------------------------------------
// 账号查询
// ------------------------------------------------------------

export async function listAccounts(): Promise<PublicAccount[]> {
  return withDb((db) =>
    db.accounts
      .slice()
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(toPublic)
  );
}

export async function findAccountById(id: string): Promise<AccountRecord | null> {
  return withDb((db) => db.accounts.find((a) => a.id === id) ?? null);
}

export async function authenticate(
  username: string,
  password: string
): Promise<AccountRecord | null> {
  return withDb((db) => {
    const account = db.accounts.find(
      (a) => a.username.toLowerCase() === username.trim().toLowerCase()
    );
    if (!account || !verifyPassword(password, account.passwordHash)) return null;
    account.lastLoginAt = new Date().toISOString();
    return { ...account };
  }, true);
}

// ------------------------------------------------------------
// 账号管理（仅超级管理员可调用，权限校验在 API 层）
// ------------------------------------------------------------

type MutationResult = { ok: true; account: PublicAccount } | { ok: false; error: string };

function normalizeUsername(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function createAccount(input: {
  username?: unknown;
  password?: unknown;
  displayName?: unknown;
  role?: unknown;
}): Promise<MutationResult> {
  const username = normalizeUsername(input.username);
  const password = typeof input.password === 'string' ? input.password : '';
  const displayName =
    typeof input.displayName === 'string' && input.displayName.trim()
      ? input.displayName.trim()
      : username;
  const role = input.role;

  if (!/^[A-Za-z0-9_.-]{2,32}$/.test(username))
    return { ok: false, error: '用户名需为 2–32 位字母、数字、点、下划线或短横线' };
  if (password.length < 6) return { ok: false, error: '密码至少 6 位' };
  if (!isRole(role)) return { ok: false, error: '请选择有效的角色' };

  return withDb((db) => {
    if (db.accounts.some((a) => a.username.toLowerCase() === username.toLowerCase()))
      return { ok: false, error: '该用户名已存在' } as MutationResult;

    const account: AccountRecord = {
      id: newId(),
      username,
      displayName,
      role,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      builtin: false
    };
    db.accounts.push(account);
    return { ok: true, account: toPublic(account) } as MutationResult;
  }, true);
}

export async function updateAccount(
  id: string,
  input: { displayName?: unknown; role?: unknown; password?: unknown }
): Promise<MutationResult> {
  return withDb((db) => {
    const account = db.accounts.find((a) => a.id === id);
    if (!account) return { ok: false, error: '用户不存在' } as MutationResult;

    if (typeof input.displayName === 'string' && input.displayName.trim())
      account.displayName = input.displayName.trim();

    if (input.role !== undefined) {
      if (!isRole(input.role)) return { ok: false, error: '请选择有效的角色' } as MutationResult;
      if (account.builtin && input.role !== 'superadmin')
        return { ok: false, error: '内置超级管理员账号不能降级' } as MutationResult;
      if (account.role === 'superadmin' && input.role !== 'superadmin') {
        const otherSuperadmins = db.accounts.filter((a) => a.id !== id && a.role === 'superadmin');
        if (otherSuperadmins.length === 0)
          return { ok: false, error: '系统必须保留至少一个超级管理员' } as MutationResult;
      }
      account.role = input.role;
    }

    if (typeof input.password === 'string' && input.password) {
      if (input.password.length < 6) return { ok: false, error: '密码至少 6 位' } as MutationResult;
      account.passwordHash = hashPassword(input.password);
    }

    return { ok: true, account: toPublic(account) } as MutationResult;
  }, true);
}

export async function deleteAccount(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  return withDb((db) => {
    const account = db.accounts.find((a) => a.id === id);
    if (!account) return { ok: false, error: '用户不存在' } as { ok: false; error: string };
    if (account.builtin)
      return { ok: false, error: '内置超级管理员账号不能删除' } as { ok: false; error: string };
    if (account.role === 'superadmin') {
      const otherSuperadmins = db.accounts.filter((a) => a.id !== id && a.role === 'superadmin');
      if (otherSuperadmins.length === 0)
        return { ok: false, error: '系统必须保留至少一个超级管理员' } as {
          ok: false;
          error: string;
        };
    }
    db.accounts = db.accounts.filter((a) => a.id !== id);
    db.sessions = db.sessions.filter((s) => s.uid !== id);
    return { ok: true } as { ok: true };
  }, true);
}

// ------------------------------------------------------------
// 会话
// ------------------------------------------------------------

export async function createSession(uid: string): Promise<string> {
  return withDb((db) => {
    pruneSessions(db);
    const token = randomBytes(32).toString('hex');
    db.sessions.push({ token, uid, expiresAt: Date.now() + SESSION_MAX_AGE * 1000 });
    return token;
  }, true);
}

export async function deleteSession(token: string): Promise<void> {
  await withDb((db) => {
    db.sessions = db.sessions.filter((s) => s.token !== token);
  }, true);
}

/** 用不透明 token 换取账号；每次都读最新角色，改权后立即生效。 */
export async function findAccountByToken(token: string): Promise<AccountRecord | null> {
  return withDb((db) => {
    const session = db.sessions.find((s) => s.token === token && s.expiresAt > Date.now());
    if (!session) return null;
    return db.accounts.find((a) => a.id === session.uid) ?? null;
  });
}
