'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent
} from 'react';
import { useRouter } from 'next/navigation';

import { cn } from '@/lib/utils';
import { T } from '@/i18n/T';

import { FIBER_TERMS, readRecentFiberCounts } from '../../standards/fiber-query-stats';
import type { FiberEdge, FiberPoint } from '../types';

// 定稿配色：高明度、低饱和的奶油色系，与仪表盘浅蓝白界面协调。
const NODE_COLOR: Record<string, string> = {
  棉: '#C7E3F5',
  聚酯: '#F7E8BD',
  羊毛: '#E4DCF2',
  锦纶: '#F9DEE7',
  粘胶: '#F8DACE',
  腈纶: '#D9F0F7',
  亚麻: '#DDF2E8',
  羊绒: '#EBF3D2',
  蚕丝: '#E4DCF2',
  氨纶: '#D9F0F7',
  醋酯: '#F9DEE7'
};
const PALETTE = Object.values(NODE_COLOR);

// 定稿节点布局（基于 11 个 TOP 成分的共现关系手工校准）。
const BASE_POSITION: Record<string, readonly [number, number]> = {
  棉: [300, 240],
  聚酯: [400, 220],
  羊毛: [250, 150],
  锦纶: [210, 280],
  粘胶: [350, 320],
  腈纶: [430, 300],
  亚麻: [470, 155],
  羊绒: [200, 180],
  蚕丝: [310, 120],
  氨纶: [150, 240],
  醋酯: [500, 250]
};

const VIEW_WIDTH = 680;
const VIEW_HEIGHT = 250;
const CENTER_X = 340;
const CENTER_Y = 125;
const DRAG_THRESHOLD = 3;

type Point = { x: number; y: number };
type GraphNode = FiberPoint &
  Point & { r: number; haloR: number; color: string; queryCount: number };

const radiusFor = (value: number) => 12 + Math.sqrt(Math.max(value, 1)) * 4.2;

export function RelationGraph({
  series,
  edges,
  className
}: {
  series: FiberPoint[];
  edges: FiberEdge[];
  className?: string;
}) {
  const router = useRouter();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ label: string; startX: number; startY: number; moved: boolean } | null>(
    null
  );
  const [hovered, setHovered] = useState<string | null>(null);
  const [queryCounts, setQueryCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const refresh = () => setQueryCounts(readRecentFiberCounts());
    refresh();
    window.addEventListener('fiber-query-changed', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('fiber-query-changed', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const layoutNodes = useMemo<GraphNode[]>(() => {
    if (series.length === 0) return [];

    const base = series.map((point, index) => {
      const configured = BASE_POSITION[point.label];
      const angle = index * 2.39996;
      const ring = 70 + index * 8;
      return {
        ...point,
        bx: configured?.[0] ?? CENTER_X + ring * Math.cos(angle),
        by: configured?.[1] ?? CENTER_Y + ring * 0.6 * Math.sin(angle),
        r: radiusFor(point.value),
        haloR: 0,
        color: NODE_COLOR[point.label] ?? PALETTE[index % PALETTE.length],
        queryCount: 0
      };
    });

    const xs = base.map((node) => node.bx);
    const ys = base.map((node) => node.by);
    const spanX = Math.max(1, Math.max(...xs) - Math.min(...xs));
    const spanY = Math.max(1, Math.max(...ys) - Math.min(...ys));
    const scale = series.length >= 11 ? 1 : Math.min(1.35, 520 / spanX, 180 / spanY);
    const midX = (Math.max(...xs) + Math.min(...xs)) / 2;
    const midY = (Math.max(...ys) + Math.min(...ys)) / 2;

    return base.map((node) => ({
      ...node,
      x: CENTER_X + (node.bx - midX) * scale,
      y: CENTER_Y + (node.by - midY) * scale
    }));
  }, [series]);

  // 拖动偏移按布局签名保存，布局变化后自动回到初始排布。
  const layoutKey = layoutNodes.map((node) => node.label).join('|');
  const [dragged, setDragged] = useState<{
    key: string;
    positions: Record<string, Point>;
  }>({ key: '', positions: {} });
  const positions = dragged.key === layoutKey ? dragged.positions : {};

  const nodes = useMemo<GraphNode[]>(
    () =>
      layoutNodes.map((node) => {
        const point = positions[node.label] ?? node;
        const queryCount = queryCounts[node.label] ?? 0;
        return {
          ...node,
          x: point.x,
          y: point.y,
          queryCount,
          // 近期查询越多，节点背景光晕越大；主圆仍按收录条数保持定稿尺寸。
          haloR: node.r + 7 + Math.min(18, Math.sqrt(queryCount) * 5)
        };
      }),
    [layoutNodes, positions, queryCounts]
  );

  const nodeByLabel = useMemo(() => new Map(nodes.map((node) => [node.label, node])), [nodes]);

  const visibleEdges = useMemo(
    () =>
      edges
        .filter((edge) => nodeByLabel.has(edge.source) && nodeByLabel.has(edge.target))
        .map((edge, index) => ({ ...edge, id: `relation-edge-${index}` })),
    [edges, nodeByLabel]
  );

  const hoveredNode = hovered ? nodeByLabel.get(hovered) : null;
  const tooltipBelow = hoveredNode ? hoveredNode.y - hoveredNode.r < 34 : false;
  const tooltipY = hoveredNode
    ? tooltipBelow
      ? hoveredNode.y + hoveredNode.r + 20
      : hoveredNode.y - hoveredNode.r - 20
    : 0;

  const clientToSvg = (clientX: number, clientY: number): Point => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return { x: CENTER_X, y: CENTER_Y };
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const local = point.matrixTransform(matrix.inverse());
    return { x: local.x, y: local.y };
  };

  const handlePointerDown = (event: ReactPointerEvent<SVGGElement>, node: GraphNode) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      label: node.label,
      startX: event.clientX,
      startY: event.clientY,
      moved: false
    };
    setHovered(null);
  };

  const handlePointerMove = (event: ReactPointerEvent<SVGGElement>, node: GraphNode) => {
    const drag = dragRef.current;
    if (!drag || drag.label !== node.label) return;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > DRAG_THRESHOLD) {
      drag.moved = true;
    }
    const point = clientToSvg(event.clientX, event.clientY);
    setDragged((prev) => ({
      key: layoutKey,
      positions: {
        ...(prev.key === layoutKey ? prev.positions : {}),
        [node.label]: {
          x: Math.min(VIEW_WIDTH - node.r - 12, Math.max(node.r + 12, point.x)),
          y: Math.min(VIEW_HEIGHT - node.r - 8, Math.max(node.r + 8, point.y))
        }
      }
    }));
  };

  const openInStandards = (node: GraphNode) => {
    const term = FIBER_TERMS[node.label]?.[0] ?? node.label;
    router.push(`/dashboard/standards?view=fiber&fiber=${encodeURIComponent(term)}`);
  };

  const handlePointerUp = (event: ReactPointerEvent<SVGGElement>, node: GraphNode) => {
    const drag = dragRef.current;
    if (drag?.label === node.label && !drag.moved) openInStandards(node);
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // 指针已释放时忽略
    }
  };

  return (
    <div className={cn('flex flex-col', className)}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        preserveAspectRatio='xMidYMid meet'
        className='h-full min-h-0 w-full select-none'
        style={{ touchAction: 'none' }}
        role='img'
        aria-label='纤维成分共现关系图'
      >
        <defs>
          {visibleEdges.map((edge) => {
            const source = nodeByLabel.get(edge.source)!;
            const target = nodeByLabel.get(edge.target)!;
            return (
              <linearGradient
                key={edge.id}
                id={edge.id}
                gradientUnits='userSpaceOnUse'
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
              >
                <stop offset='0%' stopColor={source.color} />
                <stop offset='100%' stopColor={target.color} />
              </linearGradient>
            );
          })}
        </defs>

        <g strokeWidth={2.2} strokeOpacity={0.65} strokeLinecap='round'>
          {visibleEdges.map((edge) => (
            <line
              key={edge.id}
              x1={nodeByLabel.get(edge.source)!.x}
              y1={nodeByLabel.get(edge.source)!.y}
              x2={nodeByLabel.get(edge.target)!.x}
              y2={nodeByLabel.get(edge.target)!.y}
              stroke={`url(#${edge.id})`}
            />
          ))}
        </g>

        <g>
          {nodes.map((node) => (
            <g
              key={node.label}
              role='button'
              tabIndex={0}
              aria-label={`${node.label}，${node.value} 条，近 30 天查询 ${node.queryCount} 次，点击在对照台匹配，拖动可调整位置`}
              className='cursor-grab outline-none active:cursor-grabbing'
              onPointerDown={(event) => handlePointerDown(event, node)}
              onPointerMove={(event) => handlePointerMove(event, node)}
              onPointerUp={(event) => handlePointerUp(event, node)}
              onPointerCancel={(event) => handlePointerUp(event, node)}
              onMouseEnter={() => setHovered(node.label)}
              onMouseLeave={() => setHovered(null)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openInStandards(node);
                }
              }}
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={node.haloR}
                fill={node.color}
                fillOpacity={hovered === node.label ? 0.4 : 0.28}
              />
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r}
                fill={node.color}
                className='stroke-background'
                strokeWidth={2.2}
              />
              <text
                x={node.x}
                y={node.r >= 26 ? node.y - 5 : node.y}
                textAnchor='middle'
                dominantBaseline='middle'
                fontWeight={600}
                fontSize={node.r >= 34 ? 16 : node.r >= 26 ? 13 : 11}
                className='fill-foreground'
                pointerEvents='none'
              >
                <T>{node.label}</T>
              </text>
              {node.r >= 26 && (
                <text
                  x={node.x}
                  y={node.y + 11}
                  textAnchor='middle'
                  dominantBaseline='middle'
                  fontSize={10}
                  className='fill-muted-foreground'
                  pointerEvents='none'
                >
                  {node.value} <T>条</T>
                </text>
              )}
            </g>
          ))}
        </g>

        {hoveredNode && (
          <g pointerEvents='none'>
            <rect
              x={hoveredNode.x - 105}
              y={tooltipY - 13}
              width={210}
              height={26}
              rx={8}
              className='fill-popover stroke-border'
            />
            <text
              x={hoveredNode.x}
              y={tooltipY}
              textAnchor='middle'
              dominantBaseline='middle'
              fontSize={11}
              className='fill-popover-foreground'
            >
              {hoveredNode.label} · {hoveredNode.value} <T>条</T> · <T>近30天查询</T>{' '}
              {hoveredNode.queryCount} <T>次</T>
            </text>
          </g>
        )}
      </svg>
      <div className='text-muted-foreground mt-1 text-[11px]'>
        <T>主圆 = 条数 · 光晕 = 近30天查询 · 连线 = 共现 · 拖动调位置，点击去匹配</T>
      </div>
    </div>
  );
}
