import type { Institution } from '@/features/institutions/api/types';

/** 服务领域：入驻机构可承接的检测方向。 */
export const SERVICE_FIELDS = [
  '纤维成分',
  '纺织品安全',
  '物理性能',
  '生态环保',
  '功能检测',
  '羽绒羽毛'
] as const;

export type ServiceField = (typeof SERVICE_FIELDS)[number];

/** 城市：从地址里提取，用于广场按地区筛选。 */
const CITY_HINTS = [
  '上海',
  '南京',
  '杭州',
  '广州',
  '济南',
  '成都',
  '北京',
  '苏州',
  '武汉',
  '深圳'
] as const;

export type ServiceArea = (typeof CITY_HINTS)[number] | '其他';

export const AREA_OPTIONS = ['全部地区', ...CITY_HINTS, '其他'] as const;
export type AreaOption = (typeof AREA_OPTIONS)[number];

/** 机构档案 → 广场卡片的派生展示字段。数据层保持精简，展示层做增强。 */
export type ServiceInstitution = Institution & {
  fields: ServiceField[];
  area: ServiceArea;
  accreditation: string[];
  reportCount: number;
  responseHours: number;
  rating: number;
};

/** 名称关键字 → 服务领域 / 资质，覆盖我们 seed 的机构；未命中走通用默认。 */
const PROFILE: Record<string, { fields: ServiceField[]; accreditation: string[] }> = {
  华东: {
    fields: ['纤维成分', '纺织品安全', '生态环保'],
    accreditation: ['CNAS', 'CMA', 'CATL']
  },
  江苏: {
    fields: ['纤维成分', '物理性能', '羽绒羽毛'],
    accreditation: ['CNAS', 'CMA']
  },
  浙江: {
    fields: ['纺织品安全', '生态环保', '功能检测'],
    accreditation: ['CNAS', 'CMA', 'CATL']
  },
  广州: {
    fields: ['纤维成分', '物理性能', '羽绒羽毛'],
    accreditation: ['CNAS', 'CMA']
  },
  山东: {
    fields: ['纤维成分', '纺织品安全', '物理性能'],
    accreditation: ['CNAS', 'CMA']
  },
  四川: {
    fields: ['生态环保', '功能检测'],
    accreditation: ['CMA']
  }
};

function detectArea(address: string): ServiceArea {
  return CITY_HINTS.find((city) => address.includes(city)) ?? '其他';
}

/** 用 id 生成稳定的展示数字，避免每次渲染跳变。 */
function stableNumber(id: string, salt: number, min: number, max: number): number {
  let hash = salt;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return min + (hash % (max - min + 1));
}

export function toServiceInstitutions(institutions: Institution[]): ServiceInstitution[] {
  return institutions
    .filter((institution) => institution.status === '启用')
    .map((institution) => {
      const key = Object.keys(PROFILE).find((k) => institution.name.includes(k));
      const profile = key
        ? PROFILE[key]
        : { fields: ['纤维成分'] as ServiceField[], accreditation: ['CMA'] };
      // 入驻申请带来的真实资质/能力范围优先；旧档案没有则用名称派生值兜底。
      const declaredAccreditation = institution.accreditation?.length
        ? (institution.accreditation as string[])
        : profile.accreditation;
      const declaredCapabilities = institution.capabilities?.length
        ? (institution.capabilities.filter((c): c is ServiceField =>
            (SERVICE_FIELDS as readonly string[]).includes(c)
          ) as ServiceField[])
        : profile.fields;
      return {
        ...institution,
        fields: declaredCapabilities,
        area: detectArea(institution.address),
        accreditation: declaredAccreditation,
        reportCount: stableNumber(institution.id, 7, 320, 4800),
        responseHours: stableNumber(institution.id, 13, 4, 24),
        rating: Math.round((4.2 + stableNumber(institution.id, 29, 0, 8) / 10) * 10) / 10
      };
    });
}
