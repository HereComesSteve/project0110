'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';

import { T } from '@/i18n/T';
export default function NotFound() {
  const router = useRouter();

  return (
    <div className='absolute top-1/2 left-1/2 mb-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-center'>
      <span className='from-foreground bg-linear-to-b to-transparent bg-clip-text text-[10rem] leading-none font-extrabold text-transparent'>
        404
      </span>
      <h2 className='my-2 text-2xl font-bold'>
        <T>页面走丢了</T>
      </h2>
      <p>
        <T>抱歉，你要找的页面不存在，或者已经被移动了。</T>
      </p>
      <div className='mt-8 flex justify-center gap-2'>
        <Button onClick={() => router.back()} variant='default' size='lg'>
          <T>返回上一页</T>
        </Button>
        <Button onClick={() => router.push('/dashboard')} variant='ghost' size='lg'>
          <T>回到首页</T>
        </Button>
      </div>
    </div>
  );
}
