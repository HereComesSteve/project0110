import * as z from 'zod';

/**
 * 入驻申请专用 schema —— 独立于机构管理页的 institutionSchema。
 * 除基本信息外，还要求机构申报检测资质与能力范围，供平台审核与广场展示。
 */

/** 常见检测资质（可多选）。 */
export const ACCREDITATIONS = ['CNAS', 'CMA', 'CATL', 'CNAS-CL01', '其他'] as const;
export type Accreditation = (typeof ACCREDITATIONS)[number];

/** 能力范围沿用服务广场的检测领域选项。 */
export const CAPABILITIES = [
  '纤维成分',
  '纺织品安全',
  '物理性能',
  '生态环保',
  '功能检测',
  '羽绒羽毛'
] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const onboardingSchema = z.object({
  name: z.string().trim().min(1, '请填写机构名称').max(60, '机构名称最多 60 个字符'),
  contact: z.string().trim().min(1, '请填写联系人').max(20, '联系人最多 20 个字符'),
  phone: z
    .string()
    .trim()
    .min(1, '请填写联系电话')
    .regex(/^[0-9+\-\s]+$/, '联系电话只能包含数字、空格、+ 和 -'),
  address: z.string().trim().max(200, '地址最多 200 个字符'),
  status: z.enum(['启用', '停用'], { error: '请选择状态' }),
  accreditation: z.array(z.enum(ACCREDITATIONS)).min(1, '请至少选择一项检测资质'),
  capabilities: z.array(z.enum(CAPABILITIES)).min(1, '请至少选择一项能力范围')
});

export type OnboardingFormValues = z.infer<typeof onboardingSchema>;

/** 提交给后端的申请载荷（表单值即载荷，无需额外转换）。 */
export type OnboardingPayload = OnboardingFormValues;
