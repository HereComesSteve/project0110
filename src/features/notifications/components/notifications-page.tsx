'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { NotificationCard } from '@/components/ui/notification-card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useNotificationStore } from '../utils/store';

import { T } from '@/i18n/T';

const actionRoutes: Record<string, string> = {
  view: '/dashboard/overview',
  'view-product': '/dashboard/product',
  billing: '/dashboard/overview',
  open: '/dashboard/kanban',
  'open-chat': '/dashboard/chat'
};

/** 页头操作：全部标为已读。 */
export function NotificationsMarkAllAction() {
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);
  const count = useNotificationStore((state) => state.unreadCount());
  if (count === 0) return null;

  return (
    <Button variant='outline' size='sm' onClick={markAllAsRead}>
      <T>全部标为已读</T>
    </Button>
  );
}

export default function NotificationsPage() {
  const { notifications, markAsRead, unreadCount } = useNotificationStore();
  const router = useRouter();
  const t = useTranslations();
  const tr = (text: string) => (t.has(text) ? t(text) : text);

  const unreadNotifications = notifications.filter((n) => n.status === 'unread');
  const readNotifications = notifications.filter((n) => n.status === 'read');

  const renderList = (items: typeof notifications) => {
    if (items.length === 0) {
      return (
        <div className='flex flex-col items-center justify-center py-16'>
          <Icons.notification className='text-muted-foreground/40 mb-3 h-10 w-10' />
          <p className='text-muted-foreground text-sm'>
            <T>暂无通知</T>
          </p>
        </div>
      );
    }

    return (
      <div className='flex flex-col gap-0.5 rounded-xl border p-1'>
        {items.map((notification) => (
          <NotificationCard
            key={notification.id}
            id={notification.id}
            title={tr(notification.title)}
            body={tr(notification.body)}
            status={notification.status}
            createdAt={notification.createdAt}
            actions={notification.actions?.map((action) => ({
              ...action,
              label: tr(action.label)
            }))}
            onMarkAsRead={markAsRead}
            onAction={(notifId, actionId) => {
              const route = actionRoutes[actionId];
              if (route) {
                markAsRead(notifId);
                router.push(route);
              }
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <Tabs defaultValue='all'>
      <TabsList>
        <TabsTrigger value='all'>
          <T>全部</T> ({notifications.length})
        </TabsTrigger>
        <TabsTrigger value='unread'>
          <T>未读</T> ({unreadNotifications.length})
        </TabsTrigger>
        <TabsTrigger value='read'>
          <T>已读</T> ({readNotifications.length})
        </TabsTrigger>
      </TabsList>
      <TabsContent value='all' className='mt-4'>
        {renderList(notifications)}
      </TabsContent>
      <TabsContent value='unread' className='mt-4'>
        {renderList(unreadNotifications)}
      </TabsContent>
      <TabsContent value='read' className='mt-4'>
        {renderList(readNotifications)}
      </TabsContent>
    </Tabs>
  );
}
