import * as z from 'zod';

export const userSchema = z.object({
  first_name: z.string().trim().min(1, '请填写名字').max(20, '名字最多 20 个字符'),
  last_name: z.string().trim().min(1, '请填写姓氏').max(20, '姓氏最多 20 个字符'),
  email: z.email('请输入有效的邮箱地址'),
  phone: z.string().min(1, '请填写手机号'),
  role: z.string().min(1, '请选择角色'),
  status: z.string().min(1, '请选择状态')
});

export type UserFormValues = z.infer<typeof userSchema>;
