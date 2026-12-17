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
  /** 检测资质（入驻申请申报，通过审核后写入；旧档案可缺省） */
  accreditation?: string[];
  /** 能力范围（检测领域，入驻申请申报；旧档案可缺省） */
  capabilities?: string[];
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
  accreditation?: string[];
  capabilities?: string[];
};
