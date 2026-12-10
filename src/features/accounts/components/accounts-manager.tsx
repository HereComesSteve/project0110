'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  PERMISSION_LABELS,
  ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  type Role
} from '@/lib/auth/constants';

type Account = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  createdAt: string;
  builtin: boolean;
  lastLoginAt?: string;
};

type FormState = {
  username: string;
  password: string;
  displayName: string;
  role: Role;
};

const EMPTY_FORM: FormState = {
  username: '',
  password: '',
  displayName: '',
  role: 'user'
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? '操作失败，请重试');
  return data as T;
}

function formatDate(value?: string) {
  if (!value) return '—';
  return new Date(value).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function roleBadgeVariant(role: Role) {
  if (role === 'superadmin') return 'default' as const;
  if (role === 'admin') return 'secondary' as const;
  return 'outline' as const;
}

export default function AccountsManager({ currentUserId }: { currentUserId: string }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await request<{ accounts: Account[] }>('/api/accounts');
      setAccounts(data.accounts);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '加载用户列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  // 初始加载：把 setState 放进 Promise 回调，避免在 effect 同步阶段触发级联渲染
  useEffect(() => {
    let active = true;
    request<{ accounts: Account[] }>('/api/accounts')
      .then((data) => {
        if (active) setAccounts(data.accounts);
      })
      .catch((error: unknown) => {
        if (active) toast.error(error instanceof Error ? error.message : '加载用户列表失败');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }

  function openEdit(account: Account) {
    setEditing(account);
    setForm({
      username: account.username,
      password: '',
      displayName: account.displayName,
      role: account.role
    });
    setFormOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await request(`/api/accounts/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            displayName: form.displayName,
            role: form.role,
            ...(form.password ? { password: form.password } : {})
          })
        });
        toast.success('用户已更新');
      } else {
        await request('/api/accounts', {
          method: 'POST',
          body: JSON.stringify(form)
        });
        toast.success('用户已创建');
      }
      setFormOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(account: Account) {
    if (!window.confirm(`确定删除用户「${account.displayName}」吗？该操作不可撤销。`)) return;
    try {
      await request(`/api/accounts/${account.id}`, { method: 'DELETE' });
      toast.success('用户已删除');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败');
    }
  }

  return (
    <div className='flex flex-col gap-6'>
      <Card>
        <CardHeader>
          <CardTitle>角色与权限</CardTitle>
          <CardDescription>
            共三种角色，能力逐级递减。权限在服务端校验，前端只负责隐藏不可用的入口。
          </CardDescription>
        </CardHeader>
        <CardContent className='grid gap-3 md:grid-cols-3'>
          {ROLES.map((role) => (
            <div key={role} className='rounded-lg border p-3'>
              <div className='flex items-center gap-2'>
                <Badge variant={roleBadgeVariant(role)}>{ROLE_LABELS[role]}</Badge>
                <code className='text-muted-foreground text-xs'>{role}</code>
              </div>
              <p className='text-muted-foreground mt-2 text-xs'>{ROLE_DESCRIPTIONS[role]}</p>
              <div className='mt-3 flex flex-wrap gap-1'>
                {ROLE_PERMISSIONS[role].map((permission) => (
                  <Badge key={permission} variant='outline'>
                    {PERMISSION_LABELS[permission]}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className='flex flex-row items-start justify-between gap-4'>
          <div>
            <CardTitle>用户列表</CardTitle>
            <CardDescription>共 {accounts.length} 个账号</CardDescription>
          </div>
          <Button onClick={openCreate}>新增用户</Button>
        </CardHeader>

        {formOpen && (
          <div className='border-t px-(--card-spacing)'>
            <form onSubmit={handleSubmit} className='grid gap-4 py-4 md:grid-cols-2'>
              <div className='flex flex-col gap-1.5'>
                <Label htmlFor='account-username'>用户名</Label>
                <Input
                  id='account-username'
                  placeholder='字母、数字、点、下划线或短横线'
                  value={form.username}
                  disabled={!!editing}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required={!editing}
                />
              </div>
              <div className='flex flex-col gap-1.5'>
                <Label htmlFor='account-display'>显示名</Label>
                <Input
                  id='account-display'
                  placeholder='例如：张检测'
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                />
              </div>
              <div className='flex flex-col gap-1.5'>
                <Label htmlFor='account-password'>密码{editing ? '（留空表示不修改）' : ''}</Label>
                <Input
                  id='account-password'
                  type='password'
                  autoComplete='new-password'
                  placeholder={editing ? '不修改请留空' : '至少 6 位'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required={!editing}
                />
              </div>
              <div className='flex flex-col gap-1.5'>
                <Label htmlFor='account-role'>角色</Label>
                <NativeSelect
                  id='account-role'
                  className='w-full'
                  value={form.role}
                  disabled={!!editing?.builtin}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                >
                  {ROLES.map((role) => (
                    <NativeSelectOption key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                {editing?.builtin && (
                  <p className='text-muted-foreground text-xs'>
                    内置超级管理员的角色不可修改，但可以修改密码。
                  </p>
                )}
              </div>
              <div className='flex items-center gap-2 md:col-span-2'>
                <Button type='submit' disabled={saving}>
                  {saving ? '保存中…' : editing ? '保存修改' : '创建用户'}
                </Button>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => {
                    setFormOpen(false);
                    setEditing(null);
                    setForm(EMPTY_FORM);
                  }}
                >
                  取消
                </Button>
              </div>
            </form>
          </div>
        )}

        <CardContent>
          {loading ? (
            <p className='text-muted-foreground py-6 text-center text-sm'>加载中…</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>用户名</TableHead>
                  <TableHead>显示名</TableHead>
                  <TableHead>角色</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead>最后登录</TableHead>
                  <TableHead className='text-right'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell className='font-medium'>
                      {account.username}
                      {account.id === currentUserId && (
                        <span className='text-muted-foreground ml-1 text-xs'>（我）</span>
                      )}
                    </TableCell>
                    <TableCell>{account.displayName}</TableCell>
                    <TableCell>
                      <Badge variant={roleBadgeVariant(account.role)}>
                        {ROLE_LABELS[account.role]}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-muted-foreground text-xs'>
                      {formatDate(account.createdAt)}
                    </TableCell>
                    <TableCell className='text-muted-foreground text-xs'>
                      {formatDate(account.lastLoginAt)}
                    </TableCell>
                    <TableCell className='text-right'>
                      <div className='flex justify-end gap-1'>
                        <Button variant='ghost' size='sm' onClick={() => openEdit(account)}>
                          编辑
                        </Button>
                        {!account.builtin && (
                          <Button
                            variant='ghost'
                            size='sm'
                            className='text-destructive'
                            onClick={() => handleDelete(account)}
                          >
                            删除
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
