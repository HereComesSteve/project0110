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
