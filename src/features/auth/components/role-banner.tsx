import { Badge } from '@/components/ui/badge';
import { PERMISSION_LABELS, ROLE_LABELS, ROLE_PERMISSIONS } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';

/** 对照台顶部的身份条：让当前角色拥有的能力一目了然。 */
export default async function RoleBanner() {
  const user = await getSession();
  if (!user) return null;

  return (
    <div className='bg-muted/30 mb-4 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm'>
      <span className='text-muted-foreground'>当前身份</span>
      <Badge>{ROLE_LABELS[user.role]}</Badge>
      <span className='text-muted-foreground'>{user.username}</span>
      <span className='text-muted-foreground'>· 已授权</span>
      {ROLE_PERMISSIONS[user.role].map((permission) => (
        <Badge key={permission} variant='outline'>
          {PERMISSION_LABELS[permission]}
        </Badge>
      ))}
      <span className='text-muted-foreground ml-auto text-xs'>
        纤维数据编辑界面将在权限系统之后接入
      </span>
    </div>
  );
}
