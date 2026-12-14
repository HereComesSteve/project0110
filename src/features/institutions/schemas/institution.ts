import * as z from 'zod';

/** 表单与服务端共用：路由处理器用同一份 schema 再校验一次。 */
export const institutionSchema = z.object({
  name: z.string().trim().min(1, '请填写机构名称').max(60, '机构名称最多 60 个字符'),
  contact: z.string().trim().min(1, '请填写联系人').max(20, '联系人最多 20 个字符'),
  phone: z
    .string()
    .trim()
    .min(1, '请填写联系电话')
    .regex(/^[0-9+\-\s]+$/, '联系电话只能包含数字、空格、+ 和 -'),
  address: z.string().trim().max(200, '地址最多 200 个字符'),
  status: z.enum(['启用', '停用'], { error: '请选择状态' })
});

export type InstitutionFormValues = z.infer<typeof institutionSchema>;
