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
};

export type Filters = {
  combo: string;
  stage: string;
  method: string;
  status: string;
  q: string;
};

export const STAGES = ['定性', '定量', '标识判定'];
export const STATUSES = ['现行', '待核', '已换版'];

export const EMPTY_FILTERS: Filters = {
  combo: '',
  stage: '',
  method: '',
  status: '',
  q: ''
};

export const STATUS_TONE: Record<string, string> = {
  现行: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  待核: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  已换版: 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
};

export const VIEWS = [
  { value: 'fiber', label: '按料子查' },
  { value: 'standard', label: '按编号查' },
  { value: 'all', label: '全部条目' }
] as const;

export type View = (typeof VIEWS)[number]['value'];
