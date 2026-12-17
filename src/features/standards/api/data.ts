// ============================================================
// 统一 AI 配置：服务端 JSON 存储（server-only）
// ============================================================
// 模型服务商 / 模型名 / API Key 与 Fish Audio 语音密钥由超级管理员统一设置，
// 持久化在 <项目根>/data/ai-config.json。密钥只留在服务端，不下发浏览器。
// 写法对齐 src/features/institutions/api/data.ts：串行队列、临时文件 + rename
// 原子写入、文件不可写时降级为进程内存。
// ============================================================

import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { AI_PROVIDERS, type AiProviderId } from '../ai-providers';
import type { AiConfigSaveResult, AiConfigStatus, StoredAiConfig } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'ai-config.json');
const KEY_MAX_LENGTH = 300;
const MODEL_MAX_LENGTH = 80;

let memoryFallback: StoredAiConfig | null = null;
let loaded = false;
let fileWritable = true;

function isProvider(value: unknown): value is AiProviderId {
  return typeof value === 'string' && value in AI_PROVIDERS;
}

function parseStored(input: unknown): StoredAiConfig | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  if (!isProvider(raw.provider)) return null;
  if (typeof raw.model !== 'string' || !raw.model.trim()) return null;
  if (typeof raw.apiKey !== 'string' || typeof raw.fishKey !== 'string') return null;
  return {
    provider: raw.provider,
    model: raw.model.trim(),
    apiKey: raw.apiKey.trim(),
    fishKey: raw.fishKey.trim(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : ''
  };
}

async function loadDb(): Promise<StoredAiConfig | null> {
  if (loaded) return memoryFallback;

  let raw: string;
  try {
    raw = await fs.readFile(DB_FILE, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    loaded = true;
    memoryFallback = null;
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const backup = `${DB_FILE}.corrupt-${Date.now()}`;
    await fs.rename(DB_FILE, backup);
    throw new Error(
      `data/ai-config.json 无法解析，已备份为 ${path.basename(backup)}，请修复后重启`
    );
  }

  const config = parseStored(parsed);
  if (!config) throw new Error('data/ai-config.json 结构不正确，请修复后重启');

  loaded = true;
  memoryFallback = config;
  return config;
}

async function persistDb(config: StoredAiConfig | null): Promise<void> {
  loaded = true;
  memoryFallback = config;
  if (!fileWritable) return;
  try {
    if (!config) {
      await fs.rm(DB_FILE, { force: true });
      return;
    }
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpFile = `${DB_FILE}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(config, null, 2), 'utf8');
    await fs.rename(tmpFile, DB_FILE);
  } catch {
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

function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 4) return '••••';
  return `••••${key.slice(-4)}`;
}

function toStatus(config: StoredAiConfig | null, isSuperadmin: boolean): AiConfigStatus {
  const configured = !!config && isProvider(config.provider) && !!config.apiKey && !!config.model;
  const status: AiConfigStatus = {
    configured,
    provider: config?.provider ?? null,
    model: config?.model ?? '',
    voiceKeyConfigured: !!config?.fishKey
  };
  if (isSuperadmin) {
    status.apiKeyHint = maskKey(config?.apiKey ?? '');
    status.fishKeyHint = maskKey(config?.fishKey ?? '');
  }
  return status;
}

/** 服务端内部读取完整配置（含明文密钥），仅供路由调用。 */
export async function getAiConfig(): Promise<StoredAiConfig | null> {
  return serialize(loadDb);
}

/** 浏览器可见的脱敏状态；密钥掩码仅超管可见。 */
export async function getAiConfigStatus(isSuperadmin: boolean): Promise<AiConfigStatus> {
  return serialize(async () => toStatus(await loadDb(), isSuperadmin));
}

function readKey(value: unknown): string | null | undefined {
  // undefined = 未传（保留原值），'' = 留空（保留原值），null = 非法
  if (value === undefined) return undefined;
  if (typeof value !== 'string') return null;
  return value.trim();
}

export async function saveAiConfig(input: unknown): Promise<AiConfigSaveResult> {
  if (!input || typeof input !== 'object') return { ok: false, error: '请求格式不正确' };
  const body = input as Record<string, unknown>;

  if (!isProvider(body.provider)) return { ok: false, error: '请选择有效的模型服务商' };
  const model = typeof body.model === 'string' ? body.model.trim() : '';
  if (!model) return { ok: false, error: '请填写模型名称' };
  if (model.length > MODEL_MAX_LENGTH)
    return { ok: false, error: `模型名称不能超过 ${MODEL_MAX_LENGTH} 个字符` };

  const apiKeyInput = readKey(body.apiKey);
  if (apiKeyInput === null) return { ok: false, error: 'API Key 格式不正确' };
  if ((apiKeyInput?.length ?? 0) > KEY_MAX_LENGTH)
    return { ok: false, error: `API Key 不能超过 ${KEY_MAX_LENGTH} 个字符` };

  const fishKeyInput = readKey(body.fishKey);
  if (fishKeyInput === null) return { ok: false, error: '语音密钥格式不正确' };
  if ((fishKeyInput?.length ?? 0) > KEY_MAX_LENGTH)
    return { ok: false, error: `语音密钥不能超过 ${KEY_MAX_LENGTH} 个字符` };

  return serialize(async () => {
    const current = await loadDb();
    const apiKey = apiKeyInput || current?.apiKey || '';
    if (!apiKey) return { ok: false as const, error: '请填写 API Key' };

    await persistDb({
      provider: body.provider as AiProviderId,
      model,
      apiKey,
      fishKey: fishKeyInput || current?.fishKey || '',
      updatedAt: new Date().toISOString()
    });
    return { ok: true as const };
  });
}

export async function clearAiConfig(): Promise<void> {
  await serialize(() => persistDb(null));
}
