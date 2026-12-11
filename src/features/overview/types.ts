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

export interface DonutSlice {
  key: string;
  name: string;
  value: number;
  color: string;
  pct: number;
}

export interface FiberStats {
  total: number;
  current: number;
  rest: number;
  rate: number;
  comboCount: number;
  methodCount: number;
  methodTop: MethodStat[];
  fiberSeries: FiberPoint[];
  comboSeries: number[];
  donut: DonutSlice[];
}
