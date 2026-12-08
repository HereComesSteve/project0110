'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  citationText,
  groupCombos,
  standardLabel,
  suggestCombos,
  type ComboGroup
} from './matcher';
import type { InterpretResult } from './interpret';
import { STATUS_TONE, type StandardRow } from './types';

type Turn = {
  id: number;
  question: string;
  result: InterpretResult | null;
  status: 'loading' | 'done' | 'error';
};

const EXAMPLES = [
  '这块涤棉混纺的面料，纤维含量怎么测？',
  '羊绒和羊毛怎么分辨',
  '腈纶羊毛的吊牌合规吗',
  '锦纶氨纶混纺定量用什么方法'
];

function StepCard({ step, highlight }: { step: ComboGroup['steps'][number]; highlight: boolean }) {
  return (
    <div
      className={`flex flex-col gap-1 rounded-md border p-2 ${
        step.missing
          ? 'border-dashed border-border bg-muted/30'
          : highlight
            ? 'border-primary/50 bg-primary/[0.04] ring-1 ring-primary/30'
            : 'border-border bg-card'
      }`}
    >
      <div className='flex items-center justify-between gap-1 text-[10px] text-muted-foreground'>
        <span>第 {step.step} 步</span>
        <span className='flex items-center gap-1'>
          {step.multi && <span className='text-primary text-[9px]'>{step.rows.length} 种做法</span>}
          <span className='text-foreground/70'>{step.stage}</span>
        </span>
      </div>
      {step.missing ? (
        <span className='text-muted-foreground text-xs'>未收录</span>
      ) : (
        <div className='flex flex-col gap-1.5'>
          {step.rows.map((row) => (
            <div key={row.id} className='flex flex-col gap-0.5'>
              <span className='text-xs leading-tight'>{row.method}</span>
              <span className='text-muted-foreground font-mono text-[10px] leading-tight'>
                {standardLabel(row)}
              </span>
              <span className='flex items-center gap-1'>
                <span
                  className={`rounded px-1 py-px text-[10px] leading-none ${
                    STATUS_TONE[row.status] ?? 'bg-muted text-muted-foreground'
                  }`}
                >
                  {row.status}
                </span>
              </span>
              {row.excludes && (
                <span className='border-l-2 border-rose-500/50 pl-1.5 text-[10px] leading-tight text-rose-600 dark:text-rose-400'>
                  不适用：{row.excludes}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Answer({
  result,
  groups,
  onCopy
}: {
  result: InterpretResult;
  groups: ComboGroup[];
  onCopy: (text: string) => void;
}) {
  const group = result.combo ? groups.find((item) => item.name === result.combo) : null;
  const focus = result.stage;

  if (!group) {
    return (
      <p className='text-sm'>听懂了「{result.combo ?? '这个料子'}」，但对照表里没有它的条目。</p>
    );
  }

  return (
    <div className='flex flex-col gap-2.5'>
      <p className='text-sm leading-relaxed'>{result.summary}</p>
      <p className='text-muted-foreground text-xs'>
        共 {group.steps.length} 步 · {group.rows.length} 条依据
        {!group.complete ? ' · 路线不完整' : ''}
      </p>

      <div className='flex flex-wrap items-center gap-1.5'>
        <span className='bg-primary/10 text-primary rounded-full px-2 py-0.5 text-xs font-medium'>
          {group.name}
        </span>
        {focus && (
          <span className='border-border rounded-full border px-2 py-0.5 text-xs'>{focus}</span>
        )}
        <span className='text-muted-foreground/70 text-[10px]'>
          {result.source === 'ai' ? 'AI 解析' : '本地解析'}
        </span>
      </div>

      <div className='grid gap-2 sm:grid-cols-3'>
        {group.steps.map((step) => (
          <StepCard key={step.step} step={step} highlight={!!focus && step.stage === focus} />
        ))}
      </div>

      {!group.complete && (
        <p className='text-[11px] text-amber-600 dark:text-amber-400'>
          缺{group.missingStages.join('、')}，路线不完整
        </p>
      )}

      <div className='flex flex-wrap gap-2 text-xs'>
        <button
          type='button'
          onClick={() => onCopy(citationText(group))}
          className='border-border bg-background hover:bg-muted rounded-md border px-2.5 py-1'
        >
          复制依据
        </button>
        <Link
          href={`/dashboard/standards?combo=${encodeURIComponent(group.name)}`}
          className='border-border bg-background hover:bg-muted rounded-md border px-2.5 py-1'
        >
          在对照台打开
        </Link>
      </div>
    </div>
  );
}

export default function AiQueryPanel({ rows }: { rows: StandardRow[] }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [copied, setCopied] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const groups = useMemo(() => groupCombos(rows), [rows]);
  const busy = turns.some((turn) => turn.status === 'loading');

  const lastCombo = useMemo(() => {
    for (let index = turns.length - 1; index >= 0; index -= 1) {
      const combo = turns[index].result?.combo;
      if (combo) return combo;
    }
    return null;
  }, [turns]);

  const lastTurn = turns[turns.length - 1];
  const canFollowUp =
    !!lastTurn && lastTurn.status === 'done' && !!lastTurn.result && !lastTurn.result.needClarify;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns]);

  const bootstrapped = useRef(false);
  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    const preset = new URLSearchParams(window.location.search).get('q');
    if (preset) send(preset);
    // 只在首屏读一次 ?q=，之后交给用户输入
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function send(raw: string) {
    const question = raw.trim();
    if (!question || busy) return;

    const id = Date.now();
    const history = turns.flatMap((turn) =>
      turn.result
        ? [
            { role: 'user' as const, content: turn.question },
            { role: 'assistant' as const, content: turn.result.summary }
          ]
        : []
    );

    setInput('');
    setTurns((prev) => [...prev, { id, question, result: null, status: 'loading' }]);

    try {
      const response = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, history, context: { combo: lastCombo } })
      });
      if (!response.ok) throw new Error('bad response');
      const data: InterpretResult = await response.json();
      setTurns((prev) =>
        prev.map((turn) => (turn.id === id ? { ...turn, result: data, status: 'done' } : turn))
      );
    } catch {
      setTurns((prev) =>
        prev.map((turn) => (turn.id === id ? { ...turn, status: 'error' } : turn))
      );
    }
  }

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className='mx-auto flex w-full max-w-3xl flex-col gap-4'>
      {turns.length > 0 && (
        <div className='flex justify-end'>
          <button
            type='button'
            onClick={() => setTurns([])}
            className='text-muted-foreground hover:text-foreground text-xs underline'
          >
            清空对话
          </button>
        </div>
      )}
      <div className='flex flex-col gap-5'>
        {turns.length === 0 && (
          <div className='flex flex-col gap-3 py-6'>
            <p className='text-muted-foreground text-sm'>用一句话问：料子 + 想问哪一步</p>
            <div className='grid gap-2 sm:grid-cols-2'>
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type='button'
                  onClick={() => send(example)}
                  className='border-border bg-card hover:bg-muted rounded-lg border px-3 py-2 text-left text-sm'
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn) => (
          <div key={turn.id} className='flex flex-col gap-2'>
            <div className='flex justify-end'>
              <div className='bg-primary text-primary-foreground max-w-[85%] rounded-2xl rounded-br-sm px-3 py-1.5 text-sm'>
                {turn.question}
              </div>
            </div>

            <div className='bg-card text-card-foreground border-border max-w-[95%] rounded-2xl rounded-bl-sm border p-3'>
              {turn.status === 'loading' && (
                <span className='text-muted-foreground animate-pulse text-xs'>正在理解…</span>
              )}

              {turn.status === 'error' && (
                <div className='flex items-center gap-2 text-xs'>
                  <span>没连上，再试一次</span>
                  <button
                    type='button'
                    onClick={() => {
                      setTurns((prev) => prev.filter((item) => item.id !== turn.id));
                      send(turn.question);
                    }}
                    className='underline'
                  >
                    重试
                  </button>
                </div>
              )}

              {turn.status === 'done' && turn.result && (
                <>
                  {turn.result.needClarify ? (
                    <div className='flex flex-col gap-2'>
                      <p className='text-sm'>{turn.result.clarifyQuestion}</p>
                      <div className='flex flex-wrap gap-1.5'>
                        {suggestCombos(turn.question, groups).map((group) => (
                          <button
                            key={group.key}
                            type='button'
                            onClick={() => send(`${group.name} 怎么测`)}
                            className='border-border bg-background hover:bg-muted rounded-full border px-2.5 py-0.5 text-xs'
                          >
                            {group.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <Answer result={turn.result} groups={groups} onCopy={copy} />
                  )}
                </>
              )}
            </div>
          </div>
        ))}

        {canFollowUp && lastCombo && (
          <div className='flex flex-col gap-1.5'>
            <span className='text-muted-foreground text-[11px]'>接着问</span>
            <div className='flex flex-wrap gap-1.5'>
              {[
                { label: '看完整路线', question: `${lastCombo} 怎么测` },
                { label: '那定性呢', question: '那定性呢' },
                { label: '那定量呢', question: '那定量呢' },
                { label: '标识合规吗', question: '标识合规吗' }
              ].map((item) => (
                <button
                  key={item.label}
                  type='button'
                  onClick={() => send(item.question)}
                  disabled={busy}
                  className='border-border bg-background hover:bg-muted rounded-full border px-2.5 py-1 text-xs disabled:opacity-50'
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      <div className='bg-card border-border sticky bottom-2 rounded-lg border p-2'>
        <div className='flex gap-2'>
          <input
            className='bg-background flex-1 rounded-md px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'
            placeholder='例如：涤棉混纺的含量怎么测'
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) send(input);
            }}
          />
          <button
            type='button'
            onClick={() => send(input)}
            disabled={busy || !input.trim()}
            className='bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm disabled:opacity-50'
          >
            {busy ? '…' : '发送'}
          </button>
        </div>
        {copied && <p className='text-muted-foreground mt-1 px-1 text-[11px]'>已复制依据清单</p>}
      </div>
    </div>
  );
}
