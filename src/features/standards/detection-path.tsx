'use client';

import { buildDetectionPath } from './matcher';
import type { StandardRow } from './types';

export default function DetectionPath({
  combo,
  isExample,
  rows,
  activeStage,
  onPickStage
}: {
  combo: string;
  isExample: boolean;
  rows: StandardRow[];
  activeStage: string;
  onPickStage: (stage: string) => void;
}) {
  const path = buildDetectionPath(rows);

  return (
    <section className='bg-card text-card-foreground border-border rounded-lg border p-4'>
      <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
        <div className='text-sm font-medium'>这块布该怎么测 · 完整路线</div>
        <div className='text-muted-foreground text-xs'>
          {isExample
            ? `先拿「${combo}」举个例，挑一种料子就会换成它自己的路线`
            : `当前料子：${combo}`}
        </div>
      </div>
      <div className='grid gap-3 md:grid-cols-3'>
        {path.map((step) => {
          const active = activeStage === step.stage;
          return (
            <button
              key={step.step}
              type='button'
              onClick={() => onPickStage(active ? '' : step.stage)}
              className={`flex flex-col gap-2 rounded-lg border p-3 text-left transition-colors ${
                active ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'
              }`}
            >
              <div className='text-muted-foreground text-xs'>第 {step.step} 步</div>
              <div className='text-sm font-medium'>{step.label}</div>
              {step.missing ? (
                <div className='bg-muted text-muted-foreground rounded-md px-2 py-1 text-xs'>
                  这一步还没收录，路线会缺一截
                </div>
              ) : (
                <div className='flex flex-col gap-1 text-xs'>
                  {step.rows.slice(0, 2).map((row) => (
                    <div key={row.id} className='flex flex-wrap items-baseline gap-1.5'>
                      <span>{row.method}</span>
                      <span className='text-muted-foreground font-mono'>{row.standard_no}</span>
                    </div>
                  ))}
                  {step.multi && (
                    <div className='text-primary text-xs'>有好几种做法，都列在下面了</div>
                  )}
                </div>
              )}
              <div className='text-muted-foreground mt-auto text-xs'>点一下只看这一步</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
