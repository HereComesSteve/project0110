'use client';

import { useState } from 'react';
import type { InterpretResult } from './interpret';

export default function QuestionBox({
  onApply
}: {
  onApply: (combo: string | null, stage: string | null) => void;
}) {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<InterpretResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function ask() {
    if (!question.trim() || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });
      const data: InterpretResult = await response.json();
      setResult(data);
      if (!data.needClarify) onApply(data.combo, data.stage);
    } catch {
      setFailed(true);
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className='bg-card text-card-foreground border-border rounded-lg border p-4'>
      <div className='mb-2 text-sm font-medium'>说句话就能问</div>
      <div className='flex flex-col gap-2 sm:flex-row'>
        <input
          className='border-border bg-background flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'
          placeholder='比如：这块涤棉混纺的面料，纤维含量怎么测？'
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') ask();
          }}
        />
        <button
          type='button'
          onClick={ask}
          disabled={busy || !question.trim()}
          className='bg-primary text-primary-foreground rounded-lg px-4 py-2 text-sm disabled:opacity-50'
        >
          {busy ? '正在听懂…' : '问一句'}
        </button>
      </div>

      {failed && (
        <p className='text-muted-foreground mt-2 text-xs'>
          这句话暂时没处理成，左边手动挑条件照样能查。
        </p>
      )}

      {result && (
        <div className='mt-3 flex flex-col gap-1 text-xs'>
          {result.needClarify ? (
            <div className='text-foreground font-medium'>
              {result.clarifyQuestion ?? '还差一点没说清楚，能再说具体些吗？'}
            </div>
          ) : (
            <div className='text-foreground font-medium'>{result.summary}</div>
          )}
          <div className='text-muted-foreground'>
            {result.source === 'rule'
              ? 'AI 临时没用上，已用本地理解方式，功能照常可用。'
              : 'AI 只负责听懂这句话，标准号和依据全部来自下面的对照表。'}
          </div>
        </div>
      )}
    </section>
  );
}
