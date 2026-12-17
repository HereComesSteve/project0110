import 'server-only';

import { allRows, graphRows, supplementRows } from '@/features/standards/standards-all';
import { FIBER_SHORT } from '@/features/standards/fiber-labels';

import type {
  DonutSlice,
  FiberEdge,
  FiberLink,
  FiberNode,
  FiberPoint,
  FiberStats,
  MethodStat
} from './types';

/** 纤检对照台数据的实时统计，供仪表盘所有卡片共用；只在服务端计算一次。 */
type Row = {
  components: string[];
  status: string;
  method: string;
  fiber_combo: string;
};

const rows = allRows as Row[];
/** 关系图专用：补录条目不进入任何节点或连边。 */
const graphOnlyRows = graphRows as Row[];
const supplementCount = supplementRows.length;

/**
 * 成分全名 → 界面短标签。真源在 features/standards/fiber-labels.ts：
 * 这里曾自维护一份 16 条的映射，新导入的成分查不到就回退全名，把关系网标签撑爆。
 */
const shortOf = (name: string) => FIBER_SHORT[name] ?? name;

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
  .map(([name, count]) => ({ label: shortOf(name), value: count }))
  .sort((a, b) => a.value - b.value);

const componentTotal = [...components.values()].reduce((sum, n) => sum + n, 0);

/** TOP11 成分的共现关系：同一条目内的成分两两连边，权重为共现条目数。 */
const topLabels = new Set(fiberSeries.map((point) => point.label));
const edgeMap = new Map<string, FiberEdge>();
for (const row of rows) {
  const labels = [...new Set(row.components.map((name) => shortOf(name)))]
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

/**
 * 关系网络：全部成分 + 收录料子。
 * - 成分—成分：同一条目内共现，权重为共现条数；
 * - 料子—成分：料子包含该成分（包含关系）。
 * 料子以 fiber_combo 原文为节点，收录的每种写法各自成点，与看板「收录料子」口径一致。
 */
const graphComponents = tally(graphOnlyRows.flatMap((row) => row.components));
const comboBuckets = new Map<string, { components: string[]; count: number }>();
const comboNameCount = new Map<string, Map<string, number>>();
for (const row of graphOnlyRows) {
  const bucket = comboBuckets.get(row.fiber_combo);
  if (bucket) bucket.count += 1;
  else comboBuckets.set(row.fiber_combo, { components: row.components, count: 1 });

  const key = [...row.components].sort().join('|');
  const names = comboNameCount.get(key) ?? new Map<string, number>();
  names.set(row.fiber_combo, (names.get(row.fiber_combo) ?? 0) + 1);
  comboNameCount.set(key, names);
}

/** 同一成分组合有多种写法时（涤/棉 与 棉/涤），统一用最高频写法作为对照台检索词。 */
const canonicalComboName = new Map<string, string>();
for (const names of comboNameCount.values()) {
  const canonical = [...names.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh')
  )[0][0];
  for (const name of names.keys()) canonicalComboName.set(name, canonical);
}

const networkNodes: FiberNode[] = [
  ...[...graphComponents.entries()].map(([name, value]) => ({
    id: `fiber:${shortOf(name)}`,
    label: shortOf(name),
    kind: 'fiber' as const,
    value,
    term: shortOf(name)
  })),
  ...[...comboBuckets.entries()].map(([name, bucket]) => ({
    id: `combo:${name}`,
    label: name,
    kind: 'combo' as const,
    value: bucket.count,
    term: canonicalComboName.get(name) ?? name,
    components: [...new Set(bucket.components.map(shortOf))]
  }))
];

const fiberIdOf = (short: string) => `fiber:${short}`;

/** 关系网专用：全部成分的全量共现边（不受 TOP11 折线口径限制）。 */
const allEdgeMap = new Map<string, FiberEdge>();
for (const row of graphOnlyRows) {
  const labels = [...new Set(row.components.map((name) => shortOf(name)))].sort();
  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) {
      const key = `${labels[i]}|${labels[j]}`;
      const edge = allEdgeMap.get(key);
      if (edge) edge.weight += 1;
      else allEdgeMap.set(key, { source: labels[i], target: labels[j], weight: 1 });
    }
  }
}

const networkLinks: FiberLink[] = [
  ...[...allEdgeMap.values()].map((edge) => ({
    source: fiberIdOf(edge.source),
    target: fiberIdOf(edge.target),
    weight: edge.weight,
    kind: 'cooccur' as const
  })),
  ...networkNodes
    .filter((node) => node.kind === 'combo' && node.components)
    .flatMap((node) =>
      (node.components ?? []).map((component) => ({
        source: node.id,
        target: fiberIdOf(component),
        weight: 1,
        kind: 'contains' as const
      }))
    )
];

/** 关系网络：全部成分 + 收录料子，供首页关系图渲染。 */
const network = {
  nodes: networkNodes,
  links: networkLinks
};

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
  supplementCount,
  current,
  rest: total - current,
  rate: Math.round((current / total) * 100),
  comboCount: combos.size,
  methodCount: methods.size,
  methodTop,
  fiberSeries,
  cooccurrence,
  comboSeries: [...combos.values()].sort((a, b) => a - b),
  donut,
  network
};
