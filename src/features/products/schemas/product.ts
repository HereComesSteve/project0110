import * as z from 'zod';

const MAX_FILE_SIZE = 5_000_000;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const productSchema = z.object({
  image: z
    .any()
    .refine((files) => files?.length == 1, '请上传商品图片。')
    .refine((files) => files?.[0]?.size <= MAX_FILE_SIZE, '文件不能超过 5MB。')
    .refine(
      (files) => ACCEPTED_IMAGE_TYPES.includes(files?.[0]?.type),
      '仅支持 .jpg、.jpeg、.png、.webp 格式。'
    ),
  name: z.string().min(2, '商品名称至少 2 个字符。'),
  category: z.string().min(1, '请选择分类'),
  price: z.number({ message: '请填写价格' }),
  description: z.string().min(10, '商品描述至少 10 个字符。')
});

export type ProductFormValues = {
  image: File[] | undefined;
  name: string;
  category: string;
  price: number | undefined;
  description: string;
};
