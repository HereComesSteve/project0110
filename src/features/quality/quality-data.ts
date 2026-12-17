import 'server-only';

import { allRows } from '@/features/standards/standards-all';

import type { StandardRow } from '@/features/standards/types';
import {
  STEP_LABELS,
  STEP_ORDER,
  type ComboGap,
  type FieldFill,
  type QualityReport,
  type StatusFlag
} from './types';

const rows = allRows as StandardRow[];

/**
 * 需要统计填充率的业务字段。
 * 说明：path_step / id 等结构性字段恒定有值，展示意义不大，故不纳入。
 * reagent / excludes / notes 为可选补充说明，缺失可能是「不适用」而非「漏填」，
 * 看板只如实呈现，不据此判定数据错误（对应深化建议 B1.2 的边界）。
 */
const FIELDS: { key: keyof StandardRow; label: string }[] = [
  { key: 'fiber_combo', label: '纤维组合' },
  { key: 'components', label: '成分明细' },
  { key: 'stage', label: '检测环节' },
  { key: 'method', label: '检测方法' },
  { key: 'reagent', label: '试剂/溶剂' },
  { key: 'standard_no', label: '标准编号' },
  { key: 'standard_year', label: '标准年份' },
  { key: 'standard_title', label: '标准名称' },
  { key: 'status', label: '状态' },
  { key: 'excludes', label: '不适用范围' },
  { key: 'notes', label: '备注' }
];

function hasValue(row: StandardRow, key: keyof StandardRow): boolean {
  const value = row[key];
  if (Array.isArray(value)) return value.length > 0;
  return value !== undefined && value !== null && String(value).trim() !== '';
}

function fieldFills(): FieldFill[] {
  const total = rows.length;
  return FIELDS.map(({ key, label }) => {
    const filled = rows.reduce((sum, row) => sum + (hasValue(row, key) ? 1 : 0), 0);
    return { key: String(key), label, filled, total, pct: Math.round((filled / total) * 100) };
  });
}

/**
 * 按 fiber_combo 归并路线。
 * 口径（与 PRD / 预览一致）：
 * - 三步齐全：{1,2,3}
 * - 纯纺无需定量：组合下每条记录的 components 都只有 1 个成分，
 *   且仅缺「定量」一步 —— 按业务规则纯纺不需溶解法定量，不计为缺口。
 * - 真实缺口：除以上两种情况外，缺少任意必经步骤的组合。
 */
function comboAnalysis(): {
  gaps: ComboGap[];
  pureSpun: ComboGap[];
  completeCount: number;
  realGapCount: number;
  pureSpunCount: number;
} {
  const grouped = new Map<string, StandardRow[]>();
  for (const row of rows) {
    const list = grouped.get(row.fiber_combo) ?? [];
    list.push(row);
    grouped.set(row.fiber_combo, list);
  }

  const gaps: ComboGap[] = [];
  const pureSpun: ComboGap[] = [];
  let completeCount = 0;

  for (const [combo, list] of grouped) {
    const steps = [...new Set(list.map((row) => row.path_step))].toSorted((a, b) => a - b);
    const missing = STEP_ORDER.filter((step) => !steps.includes(step));
    const pure = list.every((row) => row.components.length === 1);
    const onlyMissingQuantify = missing.length === 1 && missing[0] === 2;
    const base = {
      combo,
      components: list[0]?.components ?? [],
      steps,
      hasStepsLabels: steps.map((step) => STEP_LABELS[step] ?? String(step)),
      rowCount: list.length
    };

    if (missing.length === 0) {
      completeCount += 1;
    } else if (pure && onlyMissingQuantify) {
      pureSpun.push({
        ...base,
        missingSteps: [...missing],
        missingLabels: missing.map((step) => STEP_LABELS[step] ?? String(step)),
        pureSpun: true
      });
    } else {
      gaps.push({
        ...base,
        missingSteps: [...missing],
        missingLabels: missing.map((step) => STEP_LABELS[step] ?? String(step)),
        pureSpun: false
      });
    }
  }

  gaps.sort((a, b) => a.combo.localeCompare(b.combo, 'zh'));
  pureSpun.sort((a, b) => a.combo.localeCompare(b.combo, 'zh'));

  return {
    gaps,
    pureSpun,
    completeCount,
    realGapCount: gaps.length,
    pureSpunCount: pureSpun.length
  };
}

function statusAnalysis(): {
  statusCounts: Record<string, number>;
  flags: StatusFlag[];
  flaggedCount: number;
} {
  const statusCounts: Record<string, number> = {};
  const flags: StatusFlag[] = [];
  for (const row of rows) {
    statusCounts[row.status] = (statusCounts[row.status] ?? 0) + 1;
    if (row.status === '待核' || row.status === '已换版') {
      flags.push({
        id: row.id,
        combo: row.fiber_combo,
        stage: row.stage,
        method: row.method,
        standardNo: row.standard_no,
        status: row.status
      });
    }
  }
  flags.sort((a, b) => a.id.localeCompare(b.id));
  return { statusCounts, flags, flaggedCount: flags.length };
}

const combos = comboAnalysis();
const statuses = statusAnalysis();
const fields = fieldFills();
const sources = [...new Set(rows.map((row) => row.source))];

/** 数据质量看板的唯一统计出口；纯服务端，按需缓存由调用方决定。 */
export const qualityReport: QualityReport = {
  total: rows.length,
  comboCount: combos.gaps.length + combos.pureSpun.length + combos.completeCount,
  completeCount: combos.completeCount,
  realGapCount: combos.realGapCount,
  pureSpunCount: combos.pureSpunCount,
  statusCounts: statuses.statusCounts,
  flaggedCount: statuses.flaggedCount,
  fieldFills: fields,
  gaps: combos.gaps,
  pureSpun: combos.pureSpun,
  flags: statuses.flags,
  allMock: sources.length > 0 && sources.every((source) => source.startsWith('MOCK:')),
  source: sources[0] ?? ''
};
