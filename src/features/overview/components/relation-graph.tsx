'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent
} from 'react';
import { useRouter } from 'next/navigation';

import { cn } from '@/lib/utils';
import { T } from '@/i18n/T';

import { FIBER_TERMS, readRecentFiberCounts } from '../../standards/fiber-query-stats';
import type { FiberNetwork, FiberNode } from '../types';

// 定稿配色：高明度、低饱和的奶油色系，与仪表盘浅蓝白界面协调。
const FIBER_COLOR: Record<string, string> = {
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
  醋酯: '#F9DEE7',
  丙纶: '#E2EAF6',
  莱赛尔: '#E8F1DA',
  维纶: '#E8E4F3',
  莫代尔: '#F7E5DC',
  氯纶: '#DCF0F3'
};
const PALETTE = Object.values(FIBER_COLOR);
const FALLBACK_COLOR = '#DEE8F3';

const DEFAULT_WIDTH = 760;
const DEFAULT_HEIGHT = 210;
const DRAG_THRESHOLD = 3;
const FIBER_FONT = 13;
const COMBO_FONT = 11.5;

const fiberRadius = (value: number) => 4.5 + Math.sqrt(Math.max(value, 1)) * 0.95;
const comboRadius = (value: number) => 3 + Math.sqrt(Math.max(value, 1)) * 0.8;
const labelWidth = (text: string, fontSize: number) => text.length * fontSize * 0.98 + 2;

type Point = { x: number; y: number };
type LabelAnchor = 'start' | 'middle' | 'end';
type Box = { x: number; y: number; w: number; h: number };
type GraphNode = FiberNode & {
  x: number;
  y: number;
  r: number;
  haloR: number;
  color: string;
  queryCount: number;
  labelDx: number;
  labelDy: number;
  anchor: LabelAnchor;
  showLabel: boolean;
};

const boxOf = (x: number, y: number, w: number, h: number, anchor: LabelAnchor): Box => ({
  x: anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x,
  y: y - h / 2,
  w,
  h
});

const overlaps = (a: Box, b: Box, pad = 1.5) =>
  a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;

const hitsCircle = (box: Box, cx: number, cy: number, r: number) => {
  const nearestX = Math.min(Math.max(cx, box.x), box.x + box.w);
  const nearestY = Math.min(Math.max(cy, box.y), box.y + box.h);
  return Math.hypot(cx - nearestX, cy - nearestY) < r + 1;
};

/** 多个成分角的圆周平均，用于把料子摆到它所含成分之间的扇区。 */
function meanAngle(angles: number[]): number {
  if (angles.length === 0) return -90;
  if (angles.length === 1) return angles[0];
  const rad = angles.map((a) => (a * Math.PI) / 180);
  const sumX = rad.reduce((sum, a) => sum + Math.cos(a), 0);
  const sumY = rad.reduce((sum, a) => sum + Math.sin(a), 0);
  if (Math.hypot(sumX, sumY) < 0.01) return angles[0];
  return (Math.atan2(sumY, sumX) * 180) / Math.PI;
}

export function RelationGraph({
  network,
  fiberLimit = null,
  className
}: {
  network: FiberNetwork;
  /** 只显示条数最多的前 N 种成分；null 表示全部 16 种。 */
  fiberLimit?: number | null;
  className?: string;
}) {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; moved: boolean } | null>(
    null
  );
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hovered, setHovered] = useState<string | null>(null);
  const [queryCounts, setQueryCounts] = useState<Record<string, number>>({});

  // 画布按容器实际尺寸 1:1 渲染，才能真正铺满卡片的左右空白。
  useLayoutEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (rect.width > 40 && rect.height > 40) {
      setSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
    }
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect;
      if (!next || next.width < 40 || next.height < 40) return;
      setSize({ w: Math.round(next.width), h: Math.round(next.height) });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const refresh = () => setQueryCounts(readRecentFiberCounts());
    refresh();
    // 从对照台检索后返回、切回标签页时都要重新读取，避免统计停留在 0。
    window.addEventListener('fiber-query-changed', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('fiber-query-changed', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const { nodes: layoutNodes, links } = useMemo(() => {
    const width = size.w || DEFAULT_WIDTH;
    const height = size.h || DEFAULT_HEIGHT;
    const cx = width / 2;
    const cy = height / 2;
    const innerRx = Math.min(width * 0.22, 160);
    const innerRy = Math.max(26, height * 0.18);

    const fibers = network.nodes
      .filter((node) => node.kind === 'fiber')
      .sort((a, b) => b.value - a.value)
      .slice(0, fiberLimit ?? undefined);

    const allowed = new Set(fibers.map((node) => node.label));
    const combos = network.nodes.filter(
      (node) => node.kind === 'combo' && (node.components ?? []).every((c) => allowed.has(c))
    );

    // 料子少时收一收外圈，避免节点稀疏地散在画布边缘。
    const density = Math.max(0.72, Math.min(1, Math.sqrt(combos.length / 40)));
    const outerRx = Math.max(width * 0.28, (width / 2 - 42) * density);
    const outerRy = Math.max(34, (height / 2 - 14) * Math.max(0.82, density));

    const fiberAngles = new Map<string, number>();
    fibers.forEach((node, index) => {
      fiberAngles.set(node.label, -90 + (index * 360) / Math.max(fibers.length, 1));
    });

    const toPoint = (angleDeg: number, rx: number, ry: number): Point => {
      const rad = (angleDeg * Math.PI) / 180;
      return { x: cx + rx * Math.cos(rad), y: cy + ry * Math.sin(rad) };
    };

    const fiberBase = fibers.map((node) => {
      const angle = fiberAngles.get(node.label)!;
      return { node, angle, point: toPoint(angle, innerRx, innerRy), r: fiberRadius(node.value) };
    });

    // 料子先按「所含成分的中间角度」排序，再均匀铺到外圈，减少交叉线与跳线。
    const ordered = combos
      .map((node) => {
        const raw = meanAngle((node.components ?? []).map((c) => fiberAngles.get(c) ?? -90));
        return { node, raw: ((raw % 360) + 360) % 360 };
      })
      .sort((a, b) => a.raw - b.raw || a.node.label.localeCompare(b.node.label, 'zh'));

    const comboBase = ordered.map(({ node }, index) => {
      const angle = -90 + ((index + 0.5) * 360) / Math.max(ordered.length, 1);
      return { node, angle, point: toPoint(angle, outerRx, outerRy), r: comboRadius(node.value) };
    });

    const fiberNodes: GraphNode[] = fiberBase.map(({ node, angle, point, r }) => {
      const rad = (angle * Math.PI) / 180;
      const dirX = Math.cos(rad);
      const dirY = Math.sin(rad);
      return {
        ...node,
        x: point.x,
        y: point.y,
        r,
        haloR: r,
        color: FIBER_COLOR[node.label] ?? PALETTE[hashIndex(node.label)],
        queryCount: 0,
        labelDx: dirX * (r + 7),
        labelDy: dirY * (r + 7),
        anchor: (dirX > 0.3 ? 'start' : dirX < -0.3 ? 'end' : 'middle') as LabelAnchor,
        showLabel: true
      };
    });

    const comboNodes: GraphNode[] = comboBase.map(({ node, angle, point, r }) => {
      const rad = (angle * Math.PI) / 180;
      const dirX = Math.cos(rad);
      const dirY = Math.sin(rad);
      return {
        ...node,
        x: point.x,
        y: point.y,
        r,
        haloR: r,
        color: FIBER_COLOR[node.components?.[0] ?? ''] ?? FALLBACK_COLOR,
        queryCount: 0,
        labelDx: dirX * (r + 4),
        labelDy: dirY * (r + 4),
        anchor: (dirX > 0.3 ? 'start' : dirX < -0.3 ? 'end' : 'middle') as LabelAnchor,
        showLabel: false
      };
    });

    // 标签避让：先放成分名，再按条数从大到小塞料子名，放不下就只留圆点（悬停可看）。
    const obstacles = [...fiberNodes, ...comboNodes];
    const placed: Box[] = [];
    const canPlace = (box: Box) =>
      box.x >= 2 &&
      box.x + box.w <= width - 2 &&
      box.y >= 1 &&
      box.y + box.h <= height - 1 &&
      !placed.some((item) => overlaps(item, box)) &&
      !obstacles.some((node) => hitsCircle(box, node.x, node.y, node.r + 1));

    for (const node of fiberNodes) {
      const length = Math.hypot(node.labelDx, node.labelDy) || 1;
      const ux = node.labelDx / length;
      const uy = node.labelDy / length;
      const anchor: LabelAnchor = ux > 0.3 ? 'start' : ux < -0.3 ? 'end' : 'middle';
      const width0 = labelWidth(node.label, FIBER_FONT);
      let chosen: Box | null = null;
      // 成分名优先贴近圆点，挤不下就往外推，保证 16 个名字都在。
      for (const gap of [6, 14, 22, 30]) {
        const dx = ux * (node.r + gap);
        const dy = uy * (node.r + gap);
        const box = boxOf(node.x + dx, node.y + dy, width0, 11, anchor);
        const inside =
          box.x >= 2 && box.x + box.w <= width - 2 && box.y >= 1 && box.y + box.h <= height - 1;
        if (inside && !placed.some((item) => overlaps(item, box))) {
          node.labelDx = dx;
          node.labelDy = dy;
          node.anchor = anchor;
          chosen = box;
          break;
        }
      }
      placed.push(chosen ?? boxOf(node.x, node.y + node.r + 9, width0, 11, 'middle'));
    }

    const comboSorted = [...comboNodes].sort((a, b) => b.value - a.value);
    for (const node of comboSorted) {
      const box = boxOf(
        node.x + node.labelDx,
        node.y + node.labelDy,
        labelWidth(node.label, COMBO_FONT),
        9.5,
        node.anchor
      );
      if (canPlace(box)) {
        placed.push(box);
        node.showLabel = true;
      }
    }

    const visible = new Set([...fiberNodes, ...comboNodes].map((node) => node.id));
    const links = network.links.filter(
      (link) => visible.has(link.source) && visible.has(link.target)
    );
    return { nodes: [...fiberNodes, ...comboNodes], links };
  }, [network, fiberLimit, size.w, size.h]);

  // 拖动位置按布局签名保存：网络 / 档位 / 容器尺寸变化后自动回到初始排布，无需在 effect 里同步 state。
  const layoutKey = useMemo(
    () =>
      layoutNodes.map((node) => `${node.id}@${Math.round(node.x)},${Math.round(node.y)}`).join('|'),
    [layoutNodes]
  );
  const [dragged, setDragged] = useState<{
    key: string;
    positions: Record<string, Point>;
  }>({ key: '', positions: {} });
  const positions = useMemo(
    () => (dragged.key === layoutKey ? dragged.positions : {}),
    [dragged, layoutKey]
  );

  const viewWidth = size.w || DEFAULT_WIDTH;
  const viewHeight = size.h || DEFAULT_HEIGHT;

  const nodes = useMemo<GraphNode[]>(
    () =>
      layoutNodes.map((node) => {
        const point = positions[node.id] ?? node;
        const queryCount = node.kind === 'fiber' ? (queryCounts[node.label] ?? 0) : 0;
        return {
          ...node,
          x: point.x,
          y: point.y,
          queryCount,
          // 近期查询越多，成分节点背景光晕越大；主圆仍按收录条数保持定稿尺寸。
          haloR: node.r + 4 + Math.min(12, Math.sqrt(queryCount) * 3.4)
        };
      }),
    [layoutNodes, positions, queryCounts]
  );

  const nodeById = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  const visibleLinks = useMemo(
    () =>
      links
        .map((link, index) => ({ ...link, id: `relation-edge-${index}` }))
        .filter((link) => nodeById.has(link.source) && nodeById.has(link.target)),
    [links, nodeById]
  );

  const hoveredNode = hovered ? nodeById.get(hovered) : null;
  const tooltipText = hoveredNode
    ? hoveredNode.kind === 'fiber'
      ? `${hoveredNode.label} · ${hoveredNode.value} 条 · 近30天查询 ${hoveredNode.queryCount} 次`
      : `${hoveredNode.label} · ${hoveredNode.value} 条 · 含 ${(hoveredNode.components ?? []).join(' / ')}`
    : '';
  const tooltipWidth = Math.min(260, tooltipText.length * 11.5 + 26);
  const tooltipBelow = hoveredNode ? hoveredNode.y - hoveredNode.r < 30 : false;
  const tooltipY = hoveredNode
    ? tooltipBelow
      ? hoveredNode.y + hoveredNode.r + 18
      : hoveredNode.y - hoveredNode.r - 18
    : 0;
  const tooltipX = hoveredNode
    ? Math.min(viewWidth - tooltipWidth - 4, Math.max(4, hoveredNode.x - tooltipWidth / 2))
    : 0;

  const clientToSvg = (clientX: number, clientY: number): Point => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return { x: viewWidth / 2, y: viewHeight / 2 };
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const local = point.matrixTransform(matrix.inverse());
    return { x: local.x, y: local.y };
  };

  const handlePointerDown = (event: ReactPointerEvent<SVGGElement>, node: GraphNode) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      id: node.id,
      startX: event.clientX,
      startY: event.clientY,
      moved: false
    };
    setHovered(null);
  };

  const handlePointerMove = (event: ReactPointerEvent<SVGGElement>, node: GraphNode) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== node.id) return;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > DRAG_THRESHOLD) {
      drag.moved = true;
    }
    const point = clientToSvg(event.clientX, event.clientY);
    setDragged((prev) => ({
      key: layoutKey,
      positions: {
        ...(prev.key === layoutKey ? prev.positions : {}),
        [node.id]: {
          x: Math.min(viewWidth - node.r - 6, Math.max(node.r + 6, point.x)),
          y: Math.min(viewHeight - node.r - 6, Math.max(node.r + 6, point.y))
        }
      }
    }));
  };

  const openInStandards = (node: GraphNode) => {
    if (node.kind === 'fiber') {
      const term = FIBER_TERMS[node.label]?.[0] ?? node.label;
      router.push(`/dashboard/standards?view=fiber&fiber=${encodeURIComponent(term)}`);
      return;
    }
    router.push(`/dashboard/standards?view=fiber&combo=${encodeURIComponent(node.term)}`);
  };

  const handlePointerUp = (event: ReactPointerEvent<SVGGElement>, node: GraphNode) => {
    const drag = dragRef.current;
    if (drag?.id === node.id && !drag.moved) openInStandards(node);
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // 指针已释放时忽略
    }
  };

  return (
    <div className={cn('flex w-full min-w-0 flex-col', className)}>
      <div ref={wrapRef} className='relative min-h-0 w-full min-w-0 flex-1'>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          preserveAspectRatio='xMidYMid meet'
          className='absolute inset-0 h-full w-full select-none'
          style={{ touchAction: 'none' }}
          role='img'
          aria-label='纤维成分与收录料子的关系网络'
        >
          <defs>
            {visibleLinks.map((link) => {
              const source = nodeById.get(link.source)!;
              const target = nodeById.get(link.target)!;
              return (
                <linearGradient
                  key={link.id}
                  id={link.id}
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

          <g strokeLinecap='round'>
            {visibleLinks.map((link) => (
              <line
                key={link.id}
                x1={nodeById.get(link.source)!.x}
                y1={nodeById.get(link.source)!.y}
                x2={nodeById.get(link.target)!.x}
                y2={nodeById.get(link.target)!.y}
                stroke={`url(#${link.id})`}
                strokeWidth={link.kind === 'cooccur' ? 1.7 : 0.9}
                strokeOpacity={link.kind === 'cooccur' ? 0.55 : 0.4}
              />
            ))}
          </g>

          <g>
            {nodes.map((node) => (
              <g
                key={node.id}
                role='button'
                tabIndex={0}
                aria-label={
                  node.kind === 'fiber'
                    ? `${node.label}，${node.value} 条，近 30 天查询 ${node.queryCount} 次，点击在对照台匹配`
                    : `料子 ${node.label}，${node.value} 条，含 ${(node.components ?? []).join('、')}，点击查看检测路线`
                }
                className='cursor-grab outline-none active:cursor-grabbing'
                onPointerDown={(event) => handlePointerDown(event, node)}
                onPointerMove={(event) => handlePointerMove(event, node)}
                onPointerUp={(event) => handlePointerUp(event, node)}
                onPointerCancel={(event) => handlePointerUp(event, node)}
                onMouseEnter={() => setHovered(node.id)}
                onMouseLeave={() => setHovered(null)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openInStandards(node);
                  }
                }}
              >
                {node.kind === 'fiber' && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.haloR}
                    fill={node.color}
                    fillOpacity={hovered === node.id ? 0.42 : 0.28}
                  />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  fill={node.color}
                  className='stroke-background'
                  strokeWidth={node.kind === 'fiber' ? 2 : 1.4}
                />
              </g>
            ))}
          </g>

          <g pointerEvents='none'>
            {nodes.map((node) =>
              node.showLabel ? (
                <text
                  key={`label-${node.id}`}
                  x={node.x + node.labelDx}
                  y={node.y + node.labelDy}
                  textAnchor={node.anchor}
                  dominantBaseline='middle'
                  fontWeight={node.kind === 'fiber' ? 600 : 400}
                  fontSize={node.kind === 'fiber' ? FIBER_FONT : COMBO_FONT}
                  className={node.kind === 'fiber' ? 'fill-foreground' : 'fill-muted-foreground'}
                >
                  <T>{node.label}</T>
                </text>
              ) : null
            )}
          </g>

          {hoveredNode && (
            <g pointerEvents='none'>
              <rect
                x={tooltipX}
                y={tooltipY - 12}
                width={tooltipWidth}
                height={24}
                rx={8}
                className='fill-popover stroke-border'
              />
              <text
                x={tooltipX + tooltipWidth / 2}
                y={tooltipY}
                textAnchor='middle'
                dominantBaseline='middle'
                fontSize={11}
                className='fill-popover-foreground'
              >
                {hoveredNode.kind === 'fiber' ? (
                  <>
                    {hoveredNode.label} · {hoveredNode.value} <T>条</T> · <T>近30天查询</T>{' '}
                    {hoveredNode.queryCount} <T>次</T>
                  </>
                ) : (
                  <>
                    {hoveredNode.label} · {hoveredNode.value} <T>条</T> · <T>含</T>{' '}
                    {(hoveredNode.components ?? []).join(' / ')}
                  </>
                )}
              </text>
            </g>
          )}
        </svg>
      </div>
      <div className='text-muted-foreground mt-1 shrink-0 text-[11px]'>
        <T>
          内圈 = 成分（大小按条数）· 外圈 = 收录料子 · 光晕 = 近30天查询 · 拖动调位置，点击去匹配
        </T>
      </div>
    </div>
  );
}

/** 未配置配色的成分按顺序取调色板，保证同一标签始终同色。 */
function hashIndex(label: string) {
  let hash = 0;
  for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) % 997;
  return hash % PALETTE.length;
}
