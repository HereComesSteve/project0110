'use client';

import { useTranslations } from 'next-intl';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { type SubmitEvent, useState } from 'react';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  PERMISSION_LABELS,
  ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  type Role
} from '@/lib/auth/constants';
import { accountMutations, accountQueries, type Account } from '../api/queries';

import { T } from '@/i18n/T';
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
  const t = useTranslations();
  const { data } = useSuspenseQuery(accountQueries.list());
  const accounts = data.accounts;
  const queryClient = useQueryClient();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [pendingDelete, setPendingDelete] = useState<Account | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: accountQueries.all() });

  const createMutation = useMutation({
    ...accountMutations.create(),
    onSuccess: () => {
      toast.success('用户已创建');
      closeForm();
    },
    onError: (error) => toast.error(error.message),
    onSettled: invalidate
  });

  const updateMutation = useMutation({
    ...accountMutations.update(),
    onSuccess: () => {
      toast.success('用户已更新');
      closeForm();
    },
    onError: (error) => toast.error(error.message),
    onSettled: invalidate
  });

  const deleteMutation = useMutation({
    ...accountMutations.remove(),
    onSuccess: () => {
      toast.success('用户已删除');
      setPendingDelete(null);
    },
    onError: (error) => toast.error(error.message),
    onSettled: invalidate
  });

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  }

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

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editing)
      updateMutation.mutate({
        id: editing.id,
        payload: {
          displayName: form.displayName,
          role: form.role,
          ...(form.password ? { password: form.password } : {})
        }
      });
    else createMutation.mutate(form);
  }

  const saving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className='flex flex-col gap-6'>
      <Card>
        <CardHeader>
          <CardTitle>
            <T>角色与权限</T>
          </CardTitle>
          <CardDescription>
            <T>共三种角色，能力逐级递减。权限在服务端校验，前端只负责隐藏不可用的入口。</T>
          </CardDescription>
        </CardHeader>
        <CardContent className='grid gap-3 md:grid-cols-3'>
          {ROLES.map((role) => (
            <div key={role} className='rounded-lg border p-3'>
              <div className='flex items-center gap-2'>
                <Badge variant={roleBadgeVariant(role)}>{t(ROLE_LABELS[role])}</Badge>
                <code className='text-muted-foreground text-xs'>{role}</code>
              </div>
              <p className='text-muted-foreground mt-2 text-xs'>{t(ROLE_DESCRIPTIONS[role])}</p>
              <div className='mt-3 flex flex-wrap gap-1'>
                {ROLE_PERMISSIONS[role].map((permission) => (
                  <Badge key={permission} variant='outline'>
                    {t(PERMISSION_LABELS[permission])}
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
            <CardTitle>
              <T>用户列表</T>
            </CardTitle>
            <CardDescription>共 {accounts.length} 个账号</CardDescription>
          </div>
          <Button onClick={openCreate}>
            <T>新增用户</T>
          </Button>
        </CardHeader>

        {formOpen && (
          <div className='border-t px-(--card-spacing)'>
            <form onSubmit={handleSubmit} className='grid gap-4 py-4 md:grid-cols-2'>
              <div className='flex flex-col gap-1.5'>
                <Label htmlFor='account-username'>
                  <T>用户名</T>
                </Label>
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
                <Label htmlFor='account-display'>
                  <T>显示名</T>
                </Label>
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
                <Label htmlFor='account-role'>
                  <T>角色</T>
                </Label>
                <NativeSelect
                  id='account-role'
                  className='w-full'
                  value={form.role}
                  disabled={!!editing?.builtin}
                  onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                >
                  {ROLES.map((role) => (
                    <NativeSelectOption key={role} value={role}>
                      {t(ROLE_LABELS[role])}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                {editing?.builtin && (
                  <p className='text-muted-foreground text-xs'>
                    <T>内置超级管理员的角色不可修改，但可以修改密码。</T>
                  </p>
                )}
              </div>
              <div className='flex items-center gap-2 md:col-span-2'>
                <Button type='submit' disabled={saving}>
                  {saving ? '保存中…' : editing ? '保存修改' : '创建用户'}
                </Button>
                <Button type='button' variant='outline' onClick={closeForm}>
                  <T>取消</T>
                </Button>
              </div>
            </form>
          </div>
        )}

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <T>用户名</T>
                </TableHead>
                <TableHead>
                  <T>显示名</T>
                </TableHead>
                <TableHead>
                  <T>角色</T>
                </TableHead>
                <TableHead>
                  <T>创建时间</T>
                </TableHead>
                <TableHead>
                  <T>最后登录</T>
                </TableHead>
                <TableHead className='text-right'>
                  <T>操作</T>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((account) => (
                <TableRow key={account.id}>
                  <TableCell className='font-medium'>
                    {account.username}
                    {account.id === currentUserId && (
                      <span className='text-muted-foreground ml-1 text-xs'>
                        <T>（我）</T>
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{account.displayName}</TableCell>
                  <TableCell>
                    <Badge variant={roleBadgeVariant(account.role)}>
                      {t(ROLE_LABELS[account.role])}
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
                        <T>编辑</T>
                      </Button>
                      {!account.builtin && (
                        <Button
                          variant='ghost'
                          size='sm'
                          className='text-destructive'
                          onClick={() => setPendingDelete(account)}
                        >
                          <T>删除</T>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除用户「{pendingDelete?.displayName}」？</AlertDialogTitle>
            <AlertDialogDescription>
              <T>该操作不可撤销，用户的登录状态会立刻失效。</T>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <T>取消</T>
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingDelete && deleteMutation.mutate(pendingDelete.id)}
            >
              <T>删除</T>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
