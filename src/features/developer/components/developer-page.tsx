'use client';

import PageContainer from '@/components/layout/page-container';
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
export default function DeveloperPage() {
  const t = useTranslations();
  const developerMode = useDeveloperMode();
  const { hidden, setVisible, reset } = useNavVisibility();

  function handleReset() {
    reset();
    toast.success('已恢复全部导航');
  }

  return (
    <PageContainer
      pageTitle={t('开发者选项')}
      pageDescription='内部调试入口，仅在解锁后可见。'
      pageHeaderAction={
        developerMode ? (
          <Button variant='outline' size='sm' disabled={hidden.size === 0} onClick={handleReset}>
            <Icons.eyeOff />
            全部恢复显示
          </Button>
        ) : undefined
      }
    >
      {developerMode ? (
        <div className='flex flex-col gap-4'>
          <p className='text-muted-foreground text-sm'>
            控制左侧边栏的显示项，默认全部显示。隐藏只影响侧边栏，页面仍可通过搜索或链接访问。
          </p>
          {navGroups.map((group) => {
            const items = group.items.filter((item) => !item.developerOnly);
            if (items.length === 0) return null;
            return (
              <Card key={group.label || 'ungrouped'} size='sm'>
                <CardHeader>
                  <CardTitle>{group.label || '未分组'}</CardTitle>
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
      ) : (
        <div className='flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center'>
          <Icons.code className='text-muted-foreground size-8' />
          <p className='text-sm font-medium'>
            <T>开发者选项未解锁</T>
          </p>
          <p className='text-muted-foreground max-w-sm text-xs leading-relaxed'>
            <T>在“关于”中连续点击版本信息 5 次即可解锁。</T>
          </p>
        </div>
      )}
    </PageContainer>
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
  const t = useTranslations();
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
  const t = useTranslations();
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
      <span className='min-w-0 flex-1 truncate text-sm'>{title}</span>
      <Switch
        checked={visible}
        onCheckedChange={onChange}
        size='sm'
        aria-label={`${title} ${visible ? '显示' : t('隐藏')}`}
      />
    </div>
  );
}
