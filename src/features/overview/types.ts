/** 仪表盘统计数据的传输形状：服务端算好，传给客户端组件渲染。 */

export interface MethodStat {
  name: string;
  count: number;
  pct: number;
}

export interface FiberPoint {
  label: string;
  value: number;
}

/** 两种纤维成分出现在同一标准条目中的共现关系。 */
export interface FiberEdge {
  source: string;
  target: string;
  weight: number;
}

/** 关系网络的一种节点：成分（fiber）或料子组合（combo）。 */
export type FiberNodeKind = 'fiber' | 'combo';

export interface FiberNode {
  /** 全局唯一键：纤维用短标签，料子用归并后的组合名。 */
  id: string;
  /** 节点显示名：纤维用短标签（棉/聚酯），料子用组合名（涤/棉）。 */
  label: string;
  kind: FiberNodeKind;
  /** 收录条数（纤维按出现条目计，料子按组合条目计）。 */
  value: number;
  /** 检索上报与对照台跳转使用的检索词。 */
  term: string;
  /** 料子所含成分短标签；成分节点不使用。 */
  components?: string[];
  /** 料子的其他写法（如「棉/涤」之于「涤/棉」）。 */
  aliases?: string[];
}

/** 关系网络的边：成分—成分（共现）、料子—成分（包含）、料子—料子（共享成分）。 */
export interface FiberLink {
  source: string;
  target: string;
  /** 关系强度：共现/共享取出现次数，包含关系恒为 1。 */
  weight: number;
  kind: 'cooccur' | 'contains' | 'share';
}

export interface FiberNetwork {
  nodes: FiberNode[];
  links: FiberLink[];
}

export interface DonutSlice {
  key: string;
  name: string;
  value: number;
  color: string;
  pct: number;
}

export interface FiberStats {
  /** 参与关系图及现行率等既有统计的条目数。 */
  total: number;
  /** 仅计入首页显示总数、不进入关系图和其他统计的补充标准数。 */
  supplementCount: number;
  current: number;
  rest: number;
  rate: number;
  comboCount: number;
  methodCount: number;
  methodTop: MethodStat[];
  fiberSeries: FiberPoint[];
  cooccurrence: FiberEdge[];
  comboSeries: number[];
  donut: DonutSlice[];
  /** 「收录料子 + 成分」关系网络：16 种纤维成分 + 全部料子组合。 */
  network: FiberNetwork;
}
