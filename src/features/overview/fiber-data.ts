import rawData from '@/data/standards.mock.json';

/** 纤检对照台数据的实时统计，供仪表盘所有卡片共用。 */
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

export const TOTAL = rows.length;
export const CURRENT = status.get('现行') ?? 0;
export const REST = TOTAL - CURRENT;
export const RATE = Math.round((CURRENT / TOTAL) * 100);
export const COMBO_COUNT = combos.size;
export const METHOD_COUNT = methods.size;

/** 常用检测方法 TOP5：名称、条数、占全部条目百分比。 */
export const methodTop = [...methods.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .map(([name, count]) => ({
    name,
    count,
    pct: Math.round((count / TOTAL) * 100)
  }));

/** 各纤维成分收录条数（取 TOP11 后升序，用于主趋势折线）。 */
export const fiberSeries = [...components.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 11)
  .map(([name, count]) => ({ label: SHORT_LABEL[name] ?? name, value: count }))
  .sort((a, b) => a.value - b.value);

/** 每种料子的收录条数（升序，用于「收录料子」阶梯图）。 */
export const comboSeries = [...combos.values()].sort((a, b) => a - b);

export const componentTotal = [...components.values()].reduce((sum, n) => sum + n, 0);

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
export const donut = [
  ...donutRaw,
  { key: 'other', name: '其他', value: otherValue, color: 'var(--chart-4)' }
].map((item) => ({ ...item, pct: Math.round((item.value / componentTotal) * 100) }));
