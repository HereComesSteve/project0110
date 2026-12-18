// ============================================================
// 用户与会话存储（server-only）
// ============================================================
// 项目没有数据库，这里用一个 JSON 文件持久化账号和会话：
//   <项目根>/data/auth.json
// 首次运行用 AUTH_BOOTSTRAP_PASSWORD 写入内置账号 admin（超级管理员）。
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
import {
  CONFIGURABLE_ROLES,
  defaultRouteAccess,
  isRole,
  SESSION_MAX_AGE,
  type Role,
  type RouteAccess
} from './constants';
import { CONFIGURABLE_ROUTES } from '@/lib/nav-routes';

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
  routeAccess: RouteAccess;
  routeAccessVersion?: number;
};

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'auth.json');
const BUILTIN_ADMIN_ID = 'builtin-admin';

export const BUILTIN_GUEST_ID = 'builtin-guest';
// 路由权限一次性迁移版本：升级后把新增页面补入已有 data/auth.json，但不覆盖之后的手动调整。
const ROUTE_ACCESS_VERSION = 2;
/** 内置游客：没有可用密码，只能走「游客登录」；角色恒为普通用户。 */
function createGuestAccount(): AccountRecord {
  return {
    id: BUILTIN_GUEST_ID,
    username: 'guest',
    displayName: '游客',
    role: 'user',
    passwordHash: hashPassword(randomBytes(32).toString('hex')),
    createdAt: new Date().toISOString(),
    builtin: true
  };
}

function seedDb(): AuthDb {
  const bootstrapPassword = process.env.AUTH_BOOTSTRAP_PASSWORD;
  if (!bootstrapPassword)
    throw new Error(
      '缺少 AUTH_BOOTSTRAP_PASSWORD：data/auth.json 不存在时用它作为内置超级管理员 admin 的初始密码'
    );

  return {
    accounts: [
      {
        id: BUILTIN_ADMIN_ID,
        username: 'admin',
        displayName: 'admin',
        role: 'superadmin',
        passwordHash: hashPassword(bootstrapPassword),
        createdAt: new Date().toISOString(),
        builtin: true
      },
      createGuestAccount()
    ],
    sessions: [],
    routeAccess: defaultRouteAccess(),
    routeAccessVersion: ROUTE_ACCESS_VERSION
  };
}

function migrateRouteAccess(db: AuthDb): boolean {
  let changed = false;
  if (!db.routeAccess) {
    db.routeAccess = defaultRouteAccess();
    changed = true;
  }
  if ((db.routeAccessVersion ?? 0) < ROUTE_ACCESS_VERSION) {
    for (const role of CONFIGURABLE_ROLES) {
      if (!db.routeAccess[role].includes('/dashboard/documents')) {
        db.routeAccess[role] = [...db.routeAccess[role], '/dashboard/documents'];
        changed = true;
      }
    }
    db.routeAccessVersion = ROUTE_ACCESS_VERSION;
    changed = true;
  }
  return changed;
}

// 只读 / 无状态部署环境（例如某些托管沙箱）无法写文件，此时降级为进程内存模式。
// 重要：只要文件可写，就每次重新读取文件——Server Component 与 Route Handler
// 会被打成不同的模块实例，长期缓存内存副本会让页面层读不到 API 层刚写入的会话。
let memoryFallback: AuthDb | null = null;
let fileWritable = true;

async function loadDb(): Promise<AuthDb> {
  if (!fileWritable && memoryFallback) return memoryFallback;

  let raw: string;
  try {
    raw = await fs.readFile(DB_FILE, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    const seeded = seedDb();
    await persistDb(seeded);
    return seeded;
  }

  let parsed: AuthDb;
  try {
    parsed = JSON.parse(raw) as AuthDb;
  } catch {
    const backup = `${DB_FILE}.corrupt-${Date.now()}`;
    await fs.rename(DB_FILE, backup);
    throw new Error(`data/auth.json 无法解析，已备份为 ${path.basename(backup)}，请修复后重启`);
  }
  if (!Array.isArray(parsed?.accounts) || !Array.isArray(parsed?.sessions))
    throw new Error('data/auth.json 结构不正确：accounts 与 sessions 必须是数组');

  // 老文件补默认权限，并按版本做一次性新增页面迁移
  if (migrateRouteAccess(parsed)) await persistDb(parsed);

  // 老文件里没有内置游客账号时补上，保证升级后也能游客登录
  if (!parsed.accounts.some((account) => account.id === BUILTIN_GUEST_ID)) {
    parsed.accounts.push(createGuestAccount());
    await persistDb(parsed);
  }

  // 读的时候顺手清掉过期会话：过期条目不清会让文件无限增长
  const liveSessions = parsed.sessions.filter((s) => s.expiresAt > Date.now());
  if (liveSessions.length !== parsed.sessions.length) {
    parsed.sessions = liveSessions;
    await persistDb(parsed);
  }

  memoryFallback = parsed;
  return parsed;
}

async function persistDb(db: AuthDb): Promise<void> {
  memoryFallback = db;
  if (!fileWritable) return;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    // 先写临时文件再 rename：进程中途退出不会留下截断的 auth.json
    const tmpFile = `${DB_FILE}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmpFile, DB_FILE);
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
      .filter((account) => account.id !== BUILTIN_GUEST_ID)
      .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(toPublic)
  );
}

export async function findAccountById(id: string): Promise<AccountRecord | null> {
  return withDb((db) => db.accounts.find((a) => a.id === id) ?? null);
}

/** 内置游客账号（loadDb 保证存在）；「游客登录」用它建会话。 */
export async function getGuestAccount(): Promise<PublicAccount> {
  return withDb((db) => {
    const account = db.accounts.find((a) => a.id === BUILTIN_GUEST_ID);
    if (!account) throw new Error('内置游客账号不存在');
    return toPublic(account);
  });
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

export type MutationResult = { ok: true; account: PublicAccount } | { ok: false; error: string };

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
  if (password.length > 128) return { ok: false, error: '密码不能超过 128 位' };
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
    if (account.id === BUILTIN_GUEST_ID)
      return { ok: false, error: '内置游客账号不能修改' } as MutationResult;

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
      // 改密码即吊销该用户所有会话：旧 token 不能继续用
      db.sessions = db.sessions.filter((s) => s.uid !== id);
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
    if (account.id === BUILTIN_GUEST_ID)
      return { ok: false, error: '内置游客账号不能修改' } as { ok: false; error: string };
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

// ------------------------------------------------------------
// 角色可见页面（仅超级管理员可改，权限校验在 API 层）
// ------------------------------------------------------------

export type AccessUpdateResult =
  | { ok: true; routeAccess: RouteAccess }
  | { ok: false; error: string };

function normalizeRouteAccess(input: unknown): RouteAccess | null {
  if (!input || typeof input !== 'object') return null;

  const known = new Set(CONFIGURABLE_ROUTES.map((route) => route.url));
  const result = {} as RouteAccess;

  for (const role of CONFIGURABLE_ROLES) {
    const value = (input as Record<string, unknown>)[role];
    if (!Array.isArray(value) || value.some((url) => typeof url !== 'string')) return null;

    const urls = value.filter((url): url is string => typeof url === 'string' && known.has(url));
    result[role] = [...new Set(urls)];
  }

  return result;
}

export async function getRouteAccess(): Promise<RouteAccess> {
  return withDb((db) => ({
    admin: [...db.routeAccess.admin],
    user: [...db.routeAccess.user]
  }));
}

export async function setRouteAccess(input: unknown): Promise<AccessUpdateResult> {
  const routeAccess = normalizeRouteAccess(input);
  if (!routeAccess) return { ok: false, error: '角色可见页面数据不正确' };

  return withDb((db) => {
    db.routeAccess = routeAccess;
    return { ok: true, routeAccess } as AccessUpdateResult;
  }, true);
}
