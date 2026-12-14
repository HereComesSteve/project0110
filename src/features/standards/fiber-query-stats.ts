/** 近 30 天纤维查询热度：在 AI 问答提问时记录，供仪表盘关系图调整节点背景大小。 */

import { resolveAliases } from './fiber-aliases';

export const RECENT_QUERY_DAYS = 30;
const STORAGE_KEY = 'fiber-query-events-v1';
const MAX_EVENTS = 500;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 图谱节点标签 → 数据文件里的纤维名及常见叫法（第一项用作对照台筛选词）。 */
export const FIBER_TERMS: Record<string, string[]> = {
  棉: ['棉', '纯棉', '棉花'],
  聚酯: ['聚酯纤维', '聚酯', '涤纶', '涤'],
  羊毛: ['羊毛', '毛'],
  锦纶: ['聚酰胺纤维', '锦纶', '尼龙'],
  粘胶: ['粘胶纤维', '粘胶', '人造丝', '人造棉'],
  腈纶: ['聚丙烯腈纤维', '腈纶', '腈'],
  亚麻: ['亚麻', '麻'],
  羊绒: ['山羊绒', '羊绒', '开司米', 'cashmere'],
  蚕丝: ['桑蚕丝', '蚕丝'],
  氨纶: ['聚氨酯弹性纤维', '氨纶', '莱卡', 'lycra'],
  醋酯: ['醋酯纤维', '醋酯', '醋酸纤维', '醋酸']
};

type QueryEvent = { ts: number; fibers: string[] };

function readEvents(): QueryEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - RECENT_QUERY_DAYS * DAY_MS;
    return parsed.filter((item): item is QueryEvent => {
      if (!item || typeof item !== 'object') return false;
      const event = item as Partial<QueryEvent>;
      return (
        typeof event.ts === 'number' &&
        event.ts >= cutoff &&
        Array.isArray(event.fibers) &&
        event.fibers.every((fiber) => typeof fiber === 'string')
      );
    });
  } catch {
    return [];
  }
}

function writeEvents(events: QueryEvent[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events.slice(-MAX_EVENTS)));
    window.dispatchEvent(new Event('fiber-query-changed'));
  } catch {
    // 无痕模式或存储配额不足时静默降级，不影响正常提问
  }
}

/** 从问题文本里识别涉及的图谱纤维标签。 */
export function extractFibers(text: string): string[] {
  const resolved = resolveAliases(text);
  const haystack = `${text} ${resolved.text}`.toLowerCase();
  return Object.entries(FIBER_TERMS)
    .filter(([, terms]) => terms.some((term) => haystack.includes(term.toLowerCase())))
    .map(([label]) => label);
}

/** 记录一次提问命中的纤维（同一问题里多个成分都计数）。 */
export function recordFiberQuery(text: string) {
  const fibers = extractFibers(text);
  if (fibers.length === 0) return;
  writeEvents([...readEvents(), { ts: Date.now(), fibers }]);
}

/** 读取近期每种纤维的查询次数。 */
export function readRecentFiberCounts(days = RECENT_QUERY_DAYS): Record<string, number> {
  const cutoff = Date.now() - days * DAY_MS;
  const counts: Record<string, number> = {};
  for (const event of readEvents()) {
    if (event.ts < cutoff) continue;
    for (const fiber of event.fibers) counts[fiber] = (counts[fiber] ?? 0) + 1;
  }
  return counts;
}
