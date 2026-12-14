import 'server-only';

import rawData from '@/data/standards.mock.json';

import type { DonutSlice, FiberEdge, FiberPoint, FiberStats, MethodStat } from './types';

/** 纤检对照台数据的实时统计，供仪表盘所有卡片共用；只在服务端计算一次。 */
type Row = {
  components: string[];
  status: string;
  method: string;
  fiber_combo: string;
};

const rows = rawData as Row[];

const SHORT_LABEL: Record<string, string> = {
  棉: '棉',
  聚酯纤维: '聚酯',
  羊毛: '羊毛',
  聚酰胺纤维: '锦纶',
  粘胶纤维: '粘胶',
  聚丙烯腈纤维: '腈纶',
  亚麻: '亚麻',
  山羊绒: '羊绒',
  桑蚕丝: '蚕丝',
  聚氨酯弹性纤维: '氨纶',
  醋酯纤维: '醋酯'
};

function tally(values: string[]) {
  const map = new Map<string, number>();
  for (const value of values) map.set(value, (map.get(value) ?? 0) + 1);
  return map;
}

const status = tally(rows.map((row) => row.status));
const methods = tally(rows.map((row) => row.method));
const combos = tally(rows.map((row) => row.fiber_combo));
const components = tally(rows.flatMap((row) => row.components));

const total = rows.length;
const current = status.get('现行') ?? 0;

/** 常用检测方法 TOP5：名称、条数、占全部条目百分比。 */
const methodTop: MethodStat[] = [...methods.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .map(([name, count]) => ({
    name,
    count,
    pct: Math.round((count / total) * 100)
  }));

/** 各纤维成分收录条数（取 TOP11 后升序，用于主趋势折线）。 */
const fiberSeries: FiberPoint[] = [...components.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 11)
  .map(([name, count]) => ({ label: SHORT_LABEL[name] ?? name, value: count }))
  .sort((a, b) => a.value - b.value);

const componentTotal = [...components.values()].reduce((sum, n) => sum + n, 0);

/** TOP11 成分的共现关系：同一条目内的成分两两连边，权重为共现条目数。 */
const topLabels = new Set(fiberSeries.map((point) => point.label));
const edgeMap = new Map<string, FiberEdge>();
for (const row of rows) {
  const labels = [...new Set(row.components.map((name) => SHORT_LABEL[name] ?? name))]
    .filter((label) => topLabels.has(label))
    .sort();
  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) {
      const key = `${labels[i]}|${labels[j]}`;
      const edge = edgeMap.get(key);
      if (edge) edge.weight += 1;
      else edgeMap.set(key, { source: labels[i], target: labels[j], weight: 1 });
    }
  }
}
const cooccurrence: FiberEdge[] = [...edgeMap.values()].sort(
  (a, b) => b.weight - a.weight || a.source.localeCompare(b.source)
);

/** 纤维成分占比环形图数据。 */
const donutRaw = [
  { key: 'cotton', name: '棉', value: components.get('棉') ?? 0, color: 'var(--chart-1)' },
  {
    key: 'polyester',
    name: '聚酯',
    value: components.get('聚酯纤维') ?? 0,
    color: 'var(--chart-2)'
  },
  { key: 'wool', name: '羊毛', value: components.get('羊毛') ?? 0, color: 'var(--chart-3)' }
];
const otherValue = componentTotal - donutRaw.reduce((sum, item) => sum + item.value, 0);
const donut: DonutSlice[] = [
  ...donutRaw,
  { key: 'other', name: '其他', value: otherValue, color: 'var(--chart-4)' }
].map((item) => ({ ...item, pct: Math.round((item.value / componentTotal) * 100) }));

export const fiberStats: FiberStats = {
  total,
  current,
  rest: total - current,
  rate: Math.round((current / total) * 100),
  comboCount: combos.size,
  methodCount: methods.size,
  methodTop,
  fiberSeries,
  cooccurrence,
  comboSeries: [...combos.values()].sort((a, b) => a - b),
  donut
};
