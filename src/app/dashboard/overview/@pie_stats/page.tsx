import { fiberStats } from '@/features/overview/fiber-data';
import { PieGraph } from '@/features/overview/components/pie-graph';

export default function Stats() {
  return <PieGraph stats={fiberStats} />;
}
