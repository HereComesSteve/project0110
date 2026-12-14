'use client';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';

import { useTranslations } from 'next-intl';
// The icon shows what the click will do: close an open sidebar, open a closed one
export function SidebarToggle() {
  const t = useTranslations();
  const { open, openMobile, isMobile, toggleSidebar } = useSidebar();
  const sidebarOpen = isMobile ? openMobile : open;

  return (
    <Button
      variant='ghost'
      size='icon'
      className='text-muted-foreground hover:text-foreground -ml-1'
      aria-label={t('切换侧边栏')}
      aria-expanded={sidebarOpen}
      onClick={toggleSidebar}
    >
      {sidebarOpen ? <Icons.panelLeftClose /> : <Icons.panelLeftOpen />}
    </Button>
  );
}
