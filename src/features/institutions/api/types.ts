/** 检测机构档案：精简字段，够联络与停用管理即可。 */
export type InstitutionStatus = '启用' | '停用';

export type Institution = {
  id: string;
  name: string;
  contact: string;
  phone: string;
  address: string;
  status: InstitutionStatus;
  createdAt: string;
  updatedAt: string;
};

export type InstitutionsResponse = {
  institutions: Institution[];
};

/** 新增 / 编辑共用同一份字段。 */
export type InstitutionPayload = {
  name: string;
  contact: string;
  phone: string;
  address: string;
  status: InstitutionStatus;
};
