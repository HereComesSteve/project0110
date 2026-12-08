'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { DeviceDonut } from './widgets';

/** Sessions by device as a donut chart with a legend. */
export function PieGraph() {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>访问设备</CardTitle>
        <CardDescription>各设备会话占比</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-1 flex-col justify-center'>
        <DeviceDonut className='max-w-36' />
      </CardContent>
    </Card>
  );
}
