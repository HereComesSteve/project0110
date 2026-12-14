// ============================================================
// 检测机构数据：服务端 JSON 存储（server-only）
// ============================================================
// 项目没有数据库，检测机构档案持久化在 <项目根>/data/institutions.json。
// 路由处理器与页面预取都调用这里；浏览器只经 /api/institutions 访问。
//
// 想换成真实数据库时，只需替换本文件的函数实现：
// 上层的 service / queries / 组件都不用动。
//
// 写法对齐 src/lib/auth/store.ts：串行队列、临时文件 + rename 原子写入、
// 文件不可写时降级为进程内存。
// ============================================================

import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import type { Institution, InstitutionPayload, InstitutionsResponse } from './types';

type InstitutionDb = {
  institutions: Institution[];
};

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'institutions.json');

let memoryFallback: InstitutionDb | null = null;
let fileWritable = true;

function emptyDb(): InstitutionDb {
  return { institutions: [] };
}

async function loadDb(): Promise<InstitutionDb> {
  if (!fileWritable && memoryFallback) return memoryFallback;

  let raw: string;
  try {
    raw = await fs.readFile(DB_FILE, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    const seeded = emptyDb();
    await persistDb(seeded);
    return seeded;
  }

  let parsed: InstitutionDb;
  try {
    parsed = JSON.parse(raw) as InstitutionDb;
  } catch {
    const backup = `${DB_FILE}.corrupt-${Date.now()}`;
    await fs.rename(DB_FILE, backup);
    throw new Error(
      `data/institutions.json 无法解析，已备份为 ${path.basename(backup)}，请修复后重启`
    );
  }
  if (!Array.isArray(parsed?.institutions))
    throw new Error('data/institutions.json 结构不正确：institutions 必须是数组');

  memoryFallback = parsed;
  return parsed;
}

async function persistDb(db: InstitutionDb): Promise<void> {
  memoryFallback = db;
  if (!fileWritable) return;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    // 先写临时文件再 rename：进程中途退出不会留下截断的 JSON
    const tmpFile = `${DB_FILE}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmpFile, DB_FILE);
  } catch {
    // 降级为内存模式：功能仍可用，但重启后会丢失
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
function withDb<T>(fn: (db: InstitutionDb) => T | Promise<T>, persist = false): Promise<T> {
  return serialize(async () => {
    const db = await loadDb();
    const result = await fn(db);
    if (persist) await persistDb(db);
    return result;
  });
}

export type InstitutionMutationResult =
  | { ok: true; institution: Institution }
  | { ok: false; error: string };

function newId(): string {
  return randomBytes(8).toString('hex');
}

export async function getInstitutions(): Promise<InstitutionsResponse> {
  return withDb((db) => ({
    institutions: db.institutions.toSorted((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  }));
}

export async function createInstitution(
  payload: InstitutionPayload
): Promise<InstitutionMutationResult> {
  const now = new Date().toISOString();
  const institution: Institution = { id: newId(), ...payload, createdAt: now, updatedAt: now };
  return withDb((db) => {
    db.institutions.push(institution);
    return { ok: true as const, institution };
  }, true);
}

export async function updateInstitution(
  id: string,
  payload: InstitutionPayload
): Promise<InstitutionMutationResult> {
  return withDb((db) => {
    const index = db.institutions.findIndex((institution) => institution.id === id);
    if (index === -1) return { ok: false as const, error: '检测机构不存在' };

    const institution: Institution = {
      ...db.institutions[index],
      ...payload,
      updatedAt: new Date().toISOString()
    };
    db.institutions[index] = institution;
    return { ok: true as const, institution };
  }, true);
}

export async function deleteInstitution(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  return withDb((db) => {
    const index = db.institutions.findIndex((institution) => institution.id === id);
    if (index === -1) return { ok: false as const, error: '检测机构不存在' };

    db.institutions.splice(index, 1);
    return { ok: true as const };
  }, true);
}
