'use client';

import { type SubmitEvent, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';

/** 只接受站内绝对路径：`//evil.com`、`/\evil.com` 会被浏览器当成外站地址。 */
function safeNextPath(next: string | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\'))
    return '/dashboard/standards';
  return next;
}
export default function LoginForm() {
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? '登录失败，请重试');
        return;
      }

      // 整页跳转：让 root layout 重新执行，把最新登录态注入 AuthProvider
      const next = searchParams.get('next');
      window.location.href = safeNextPath(next);
    } catch {
      setError('无法连接服务器，请稍后重试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className='bg-background flex min-h-dvh items-center justify-center p-4'>
      <Card className='w-full max-w-sm shadow-lg'>
        <CardHeader>
          <div className='bg-primary text-primary-foreground mb-3 flex size-10 items-center justify-center rounded-lg'>
            <Icons.logo className='size-5' />
          </div>
          <CardTitle className='text-xl'>纤检对照台</CardTitle>
          <CardDescription>登录后按你的权限使用系统</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='username'>用户名</Label>
              <Input
                id='username'
                name='username'
                autoComplete='username'
                placeholder='请输入用户名'
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='password'>密码</Label>
              <Input
                id='password'
                name='password'
                type='password'
                autoComplete='current-password'
                placeholder='请输入密码'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div
                role='alert'
                className='bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm'
              >
                {error}
              </div>
            )}

            <Button type='submit' className='w-full' disabled={loading}>
              {loading ? '登录中…' : '登录'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
