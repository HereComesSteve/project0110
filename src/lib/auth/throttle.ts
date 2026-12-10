// ============================================================
// 登录失败节流（server-only，进程内存）
// ============================================================
// 同一来源 IP + 用户名连续失败 MAX_FAILURES 次后锁定 WINDOW_MS。
// 单进程有效；多实例部署时换成 Redis 之类的共享存储。
// ============================================================

import 'server-only';

const MAX_FAILURES = 5;
const WINDOW_MS = 10 * 60 * 1000;

type Entry = { failures: number; firstAt: number };

const attempts = new Map<string, Entry>();

function prune(now: number) {
  for (const [key, entry] of attempts) if (now - entry.firstAt >= WINDOW_MS) attempts.delete(key);
}

/** 已锁定时返回剩余秒数，否则返回 0。 */
export function lockedFor(key: string): number {
  const now = Date.now();
  prune(now);
  const entry = attempts.get(key);
  if (!entry) return 0;
  const remaining = WINDOW_MS - (now - entry.firstAt);
  return entry.failures >= MAX_FAILURES && remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

export function recordFailure(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.firstAt >= WINDOW_MS) {
    attempts.set(key, { failures: 1, firstAt: now });
    return;
  }
  entry.failures += 1;
}

export function clearFailures(key: string): void {
  attempts.delete(key);
}
