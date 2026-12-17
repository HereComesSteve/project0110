export type StandardRow = {
  id: string;
  fiber_combo: string;
  components: string[];
  stage: string;
  method: string;
  reagent?: string;
  standard_no: string;
  standard_year?: string;
  standard_title?: string;
  status: string;
  source: string;
  excludes?: string;
  path_step: number;
  notes?: string;
  // ---- 标准档案：来自「标准元数据.csv」，记录标准本身的出版信息 ----
  /** 英文名称 */
  title_en?: string;
  /** 发布日期 */
  published_on?: string;
  /** 实施日期 */
  effective_on?: string;
  /** ICS 分类号 */
  ics?: string;
  /** 提出单位 */
  proposed_by?: string;
  /** 归口单位 */
  technical_committee?: string;
  /** 起草单位 */
  drafting_units?: string[];
  /** 主要起草人 */
  drafters?: string[];
  /** 原始文件（仅记录文件名，文件本体不入库） */
  pdf_file?: string;
  /** 适用配对：标准允许与主体纤维配对的纤维范围（定量标准的关键边界） */
  applicable_partners?: string;
  /** 工艺流程：溶解/过滤/称重等操作顺序 */
  procedure?: string;
  /** 由标准名称推断、尚未核对原文的字段名 */
  inferred_fields?: string[];
};

export type Filters = {
  combo: string;
  stage: string;
  method: string;
  status: string;
  q: string;
};

export const STAGES = [
  '定性',
  '定量',
  '物理性能',
  '取样',
  '术语',
  '安全判定',
  '产品标准',
  '标识判定'
];
export const STATUSES = ['现行', '即将实施', '待核', '已换版'];

export const EMPTY_FILTERS: Filters = {
  combo: '',
  stage: '',
  method: '',
  status: '',
  q: ''
};

export const STATUS_TONE: Record<string, string> = {
  现行: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  即将实施: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
  待核: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  已换版: 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
};

export const VIEWS = [
  { value: 'fiber', label: '按料子查' },
  { value: 'standard', label: '按编号查' },
  { value: 'all', label: '全部条目' }
] as const;

export type View = (typeof VIEWS)[number]['value'];
