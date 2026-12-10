'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { CONFIGURABLE_ROLES, ROLE_LABELS } from '@/lib/auth/constants';
import { accessMutations, accessQueries } from '../api/queries';
import type { ConfigurableRole, RouteAccess } from '../api/types';

export default function RoleAccessMatrix() {
  const { data } = useSuspenseQuery(accessQueries.detail());
  const [draft, setDraft] = useState<RouteAccess>(data.routeAccess);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    ...accessMutations.update(),
    onSuccess: (response) => {
      setDraft(response.routeAccess);
      toast.success('页面权限已保存，用户下次请求即刻生效');
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: accessQueries.all() })
  });

  const dirty = JSON.stringify(draft) !== JSON.stringify(data.routeAccess);

  function toggle(role: ConfigurableRole, url: string) {
    setDraft((current) => ({
      ...current,
      [role]: current[role].includes(url)
        ? current[role].filter((item) => item !== url)
        : [...current[role], url]
    }));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>角色可见页面</CardTitle>
        <CardDescription>
          勾选后该角色可以在侧边栏进入对应页面；未勾选的页面直接访问会被拦下。
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>页面</TableHead>
              {CONFIGURABLE_ROLES.map((role) => (
                <TableHead key={role} className='w-28 text-center'>
                  {ROLE_LABELS[role]}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.routes.map((route) => (
              <TableRow key={route.url}>
                <TableCell>
                  <div className='flex flex-col'>
                    <span className='font-medium'>{route.title}</span>
                    <span className='text-muted-foreground text-xs'>{route.url}</span>
                  </div>
                </TableCell>
                {CONFIGURABLE_ROLES.map((role) => (
                  <TableCell key={role} className='text-center'>
                    <div className='flex justify-center'>
                      <Checkbox
                        checked={draft[role].includes(route.url)}
                        onCheckedChange={() => toggle(role, route.url)}
                        aria-label={`${ROLE_LABELS[role]} 可见 ${route.title}`}
                      />
                    </div>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className='flex items-center justify-end gap-2'>
          <Button
            variant='outline'
            onClick={() => setDraft(data.routeAccess)}
            disabled={!dirty || mutation.isPending}
          >
            重置
          </Button>
          <Button onClick={() => mutation.mutate(draft)} disabled={!dirty || mutation.isPending}>
            {mutation.isPending ? '保存中…' : '保存'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
