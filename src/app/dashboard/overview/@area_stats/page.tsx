import { fiberStats } from '@/features/overview/fiber-data';
import { AreaGraph } from '@/features/overview/components/area-graph';

export default function AreaStats() {
  return <AreaGraph stats={fiberStats} />;
}
