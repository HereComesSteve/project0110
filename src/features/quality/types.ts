/** 字段填充率：某字段在全部条目中有值的比例。 */
export type FieldFill = {
  key: string;
  label: string;
  filled: number;
  total: number;
  pct: number;
};

/** 组合完整度：按 fiber_combo 归并后的路线覆盖情况。 */
export type ComboGap = {
  combo: string;
  components: string[];
  steps: number[];
  missingSteps: number[];
  missingLabels: string[];
  hasStepsLabels: string[];
  /** 纯纺：单一成分，定量环节按业务规则无需收录，不计入缺口。 */
  pureSpun: boolean;
  rowCount: number;
};

/** 状态异常条目：待核 / 已换版。 */
export type StatusFlag = {
  id: string;
  combo: string;
  stage: string;
  method: string;
  standardNo: string;
  status: string;
};

/** 数据质量看板的完整统计结果，全部在服务端计算一次。 */
export type QualityReport = {
  total: number;
  comboCount: number;
  completeCount: number;
  realGapCount: number;
  pureSpunCount: number;
  statusCounts: Record<string, number>;
  flaggedCount: number;
  fieldFills: FieldFill[];
  gaps: ComboGap[];
  pureSpun: ComboGap[];
  flags: StatusFlag[];
  allMock: boolean;
  source: string;
};

export const STEP_LABELS: Record<number, string> = {
  1: '定性',
  2: '定量',
  3: '标识判定'
};

export const STEP_ORDER = [1, 2, 3] as const;
