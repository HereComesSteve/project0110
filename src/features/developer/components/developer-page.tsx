'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { navGroups } from '@/config/nav-config';
import { useDeveloperMode } from '@/hooks/use-developer-mode';
import { navItemKey, useNavVisibility } from '@/hooks/use-nav-visibility';
import { cn } from '@/lib/utils';
import type { NavItem } from '@/types';
import { toast } from 'sonner';

import { useTranslations } from 'next-intl';
import { T } from '@/i18n/T';

/** 页头操作：一键恢复被隐藏的侧边栏项。 */
export function DeveloperResetAction() {
  const developerMode = useDeveloperMode();
  const { hidden, reset } = useNavVisibility();
  const t = useTranslations();
  if (!developerMode) return null;

  return (
    <Button
      variant='outline'
      size='sm'
      disabled={hidden.size === 0}
      onClick={() => {
        reset();
        toast.success(t('已恢复全部导航'));
      }}
    >
      <Icons.eyeOff />
      <T>全部恢复显示</T>
    </Button>
  );
}

export default function DeveloperPage() {
  const developerMode = useDeveloperMode();
  const { hidden, setVisible } = useNavVisibility();

  if (!developerMode) {
    return (
      <div className='flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center'>
        <Icons.code className='text-muted-foreground size-8' />
        <p className='text-sm font-medium'>
          <T>开发者选项未解锁</T>
        </p>
        <p className='text-muted-foreground max-w-sm text-xs leading-relaxed'>
          <T>在“关于”中连续点击版本信息 5 次即可解锁。</T>
        </p>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      <p className='text-muted-foreground text-sm'>
        <T>控制左侧边栏的显示项，默认全部显示。隐藏只影响侧边栏，页面仍可通过搜索或链接访问。</T>
      </p>
      {navGroups.map((group) => {
        // 已从侧边栏移走的入口（sidebarHidden）不在这里列出：开关控制不到它们
        const items = group.items.filter((item) => !item.developerOnly && !item.sidebarHidden);
        if (items.length === 0) return null;
        return (
          <Card key={group.label || 'ungrouped'} size='sm'>
            <CardHeader>
              <CardTitle>
                <T>{group.label || '未分组'}</T>
              </CardTitle>
            </CardHeader>
            <CardContent className='divide-y px-0'>
              {items.map((item) => (
                <NavVisibilityItem
                  key={item.title}
                  groupLabel={group.label}
                  item={item}
                  hidden={hidden}
                  setVisible={setVisible}
                />
              ))}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function NavVisibilityItem({
  groupLabel,
  item,
  hidden,
  setVisible
}: {
  groupLabel: string;
  item: NavItem;
  hidden: ReadonlySet<string>;
  setVisible: (key: string, visible: boolean) => void;
}) {
  const children = item.items ?? [];
  return (
    <>
      <NavVisibilityRow
        title={item.title}
        icon={item.icon}
        visible={!hidden.has(navItemKey(groupLabel, [item.title]))}
        onChange={(visible) => setVisible(navItemKey(groupLabel, [item.title]), visible)}
      />
      {children.map((child) => (
        <NavVisibilityRow
          key={child.title}
          title={child.title}
          icon={child.icon}
          indent
          visible={!hidden.has(navItemKey(groupLabel, [item.title, child.title]))}
          onChange={(visible) =>
            setVisible(navItemKey(groupLabel, [item.title, child.title]), visible)
          }
        />
      ))}
    </>
  );
}

function NavVisibilityRow({
  title,
  icon,
  indent = false,
  visible,
  onChange
}: {
  title: string;
  icon?: keyof typeof Icons;
  indent?: boolean;
  visible: boolean;
  onChange: (visible: boolean) => void;
}) {
  const Icon = icon ? Icons[icon] : Icons.logo;
  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-2.5',
        indent && 'pl-10',
        !visible && 'text-muted-foreground'
      )}
    >
      <Icon className='size-4 shrink-0' />
      <span className={cn('flex-1 text-sm', !visible && 'line-through')}>
        <T>{title}</T>
      </span>
      <Switch checked={visible} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}
