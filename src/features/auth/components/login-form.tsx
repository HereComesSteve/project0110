'use client';

import { type SubmitEvent, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Icons } from '@/components/icons';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
/** 只接受站内绝对路径：`//evil.com`、`/\evil.com` 会被浏览器当成外站地址。 */
function safeNextPath(next: string | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\'))
    return '/dashboard/standards';
  return next;
}
export default function LoginForm() {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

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
        setError(data.error ?? t('登录失败，请重试'));
        return;
      }

      // 整页跳转：让 root layout 重新执行，把最新登录态注入 AuthProvider
      const next = searchParams.get('next');
      window.location.href = safeNextPath(next);
    } catch {
      setError(t('无法连接服务器，请稍后重试'));
    } finally {
      setLoading(false);
    }
  }

  async function handleGuestLogin() {
    setError('');
    setGuestLoading(true);
    try {
      const res = await fetch('/api/auth/guest', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? '游客登录失败，请重试');
        return;
      }

      // 与普通登录一样整页跳转，让 root layout 重新注入登录态
      const next = searchParams.get('next');
      window.location.href = safeNextPath(next);
    } catch {
      setError(t('无法连接服务器，请稍后重试'));
    } finally {
      setGuestLoading(false);
    }
  }

  return (
    <main className='bg-background flex min-h-dvh items-center justify-center p-4'>
      <Card className='w-full max-w-sm shadow-lg'>
        <CardHeader>
          <div className='bg-primary text-primary-foreground mb-3 flex size-10 items-center justify-center rounded-lg'>
            <Icons.logo className='size-5' />
          </div>
          <CardTitle className='text-xl'>
            <T>纤检对照台</T>
          </CardTitle>
          <CardDescription>
            <T>登录后按你的权限使用系统</T>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='username'>
                <T>用户名</T>
              </Label>
              <Input
                id='username'
                name='username'
                autoComplete='username'
                placeholder={t('请输入用户名')}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='password'>
                <T>密码</T>
              </Label>
              <Input
                id='password'
                name='password'
                type='password'
                autoComplete='current-password'
                placeholder={t('请输入密码')}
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

            <Button type='submit' className='w-full' disabled={loading || guestLoading}>
              {loading ? t('登录中…') : t('登录')}
            </Button>
            <Button
              type='button'
              variant='outline'
              className='w-full'
              disabled={loading || guestLoading}
              onClick={handleGuestLogin}
            >
              {guestLoading ? t('正在进入…') : t('以游客身份进入')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
