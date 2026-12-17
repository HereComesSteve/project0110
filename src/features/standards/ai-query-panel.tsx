'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useThemeConfig } from '@/components/themes/active-theme';
import { useSettingsDialog } from '@/lib/settings-dialog-store';
import { copyWithToast } from '@/lib/clipboard';
import {
  citationText,
  groupCombos,
  standardLabel,
  suggestCombos,
  type ComboGroup
} from './matcher';
import { useAiConfigStore } from './ai-config-store';
import { ARIS } from './character/aris';
import Companion from './character/companion';
import type { CharacterMood } from './character/types';
import VoiceOrb from './character/voice-orb';
import { VOICE_STYLE_META, type VoiceStyle } from './character/voice-styles';
import { useVoiceConfigStore } from './voice-config-store';
import { recordFiberQuery } from './fiber-query-stats';
import type { InterpretResult } from './interpret';
import { STATUS_TONE, type StandardRow } from './types';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
type Turn = {
  id: number;
  question: string;
  result: InterpretResult | null;
  status: 'loading' | 'done' | 'error';
  error?: string;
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
      className={`flex flex-col gap-1.5 ${
        step.missing || step.notApplicable
          ? 'border-border bg-muted/30 rounded-md border border-dashed p-3'
          : highlight
            ? 'skin-card step-card-highlight p-3'
            : 'skin-card p-3'
      }`}
    >
      <div className='flex items-center justify-between gap-1 text-[10px] text-muted-foreground'>
        <span className='step-badge'>第 {step.step} 步</span>
        <span className='flex items-center gap-1'>
          {step.multi && <span className='text-primary text-[9px]'>{step.rows.length} 种做法</span>}
          <span className='text-foreground/70'>{step.stage}</span>
        </span>
      </div>
      {step.notApplicable ? (
        <span className='text-muted-foreground text-xs'>
          <T>纯纺无需定量</T>
        </span>
      ) : step.missing ? (
        <span className='text-muted-foreground text-xs'>
          <T>未收录</T>
        </span>
      ) : (
        <div className='flex flex-col gap-2'>
          {step.rows.map((row) => (
            <div key={row.id} className='flex flex-col gap-0.5'>
              <span className='text-xs leading-snug'>{row.method}</span>
              <span className='text-muted-foreground font-mono text-[10px] leading-snug'>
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
                <span className='border-l-2 border-destructive/50 pl-1.5 text-[10px] leading-snug text-destructive'>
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
  const citedRows = group?.rows.filter((row) => result.citations.includes(row.id)) ?? [];

  const aiAnswer = (
    <div className='skin-card p-3'>
      <div className='mb-1.5 flex items-center gap-2'>
        <span className='bg-primary text-primary-foreground rounded px-1.5 py-0.5 text-[10px]'>
          AI 回答
        </span>
        <span className='text-muted-foreground/70 text-[10px]'>
          {result.source === 'ai' ? '基于演练数据' : '本地粗筛'}
        </span>
      </div>
      <p className='text-sm leading-relaxed'>{result.answer}</p>
      {result.nextStep && (
        <p className='mt-1.5 text-xs leading-relaxed'>
          <span className='text-primary font-medium'>下一步</span>
          <span className='text-muted-foreground'> · </span>
          {result.nextStep}
        </p>
      )}
      {result.pitfalls.length > 0 && (
        <ul className='mt-1.5 flex flex-col gap-1'>
          {result.pitfalls.map((item) => (
            <li key={item} className='text-brand-yellow text-[11px] leading-relaxed'>
              注意：{item}
            </li>
          ))}
        </ul>
      )}
      {result.caveat && (
        <p className='text-muted-foreground mt-1.5 text-[11px] leading-relaxed'>{result.caveat}</p>
      )}
      {citedRows.length > 0 && (
        <p className='text-muted-foreground/70 mt-1.5 text-[10px]'>
          依据：{citedRows.map((row) => `${row.method} ${standardLabel(row)}`).join('、')}
        </p>
      )}
    </div>
  );

  if (!group) {
    return (
      <div className='flex flex-col gap-2.5'>
        {aiAnswer}
        <p className='text-muted-foreground text-xs'>
          听懂了「{result.combo ?? '这个料子'}」，但对照表里没有它的条目。
        </p>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-2.5'>
      {aiAnswer}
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

      <div className='grid gap-3 sm:grid-cols-3'>
        {group.steps.map((step) => (
          <StepCard key={step.step} step={step} highlight={!!focus && step.stage === focus} />
        ))}
      </div>

      {!group.complete && (
        <p className='text-[11px] text-brand-yellow'>
          缺{group.missingStages.join('、')}，路线不完整
        </p>
      )}

      <div className='flex flex-wrap gap-2 text-xs'>
        <button
          type='button'
          onClick={() => onCopy(citationText(group))}
          className='skin-btn-secondary text-xs'
        >
          复制依据
        </button>
        <Link
          href={`/dashboard/standards?combo=${encodeURIComponent(group.name)}`}
          className='skin-btn-secondary text-xs'
        >
          在对照台打开
        </Link>
      </div>
    </div>
  );
}

export default function AiQueryPanel({
  rows,
  hasServerKey
}: {
  rows: StandardRow[];
  hasServerKey: boolean;
}) {
  const t = useTranslations();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [companion, setCompanion] = useState<{ line: string | null; mood: CharacterMood }>({
    line: null,
    mood: 'calm'
  });
  // 通用主题的语音球台词
  const [orbLine, setOrbLine] = useState<string | null>(null);
  const { activeTheme } = useThemeConfig();
  // 基沃托斯主题用爱丽丝立绘；其他主题用通用语音球（仅 edge-tts 原声）
  const withCompanion = activeTheme === 'shittim';
  const config = useAiConfigStore((state) => state.config);
  const ready = useAiConfigStore((state) => state.ready);
  const hydrate = useAiConfigStore((state) => state.hydrate);
  const voiceConfig = useVoiceConfigStore((state) => state.config);
  const hydrateVoice = useVoiceConfigStore((state) => state.hydrate);
  const openSettings = useSettingsDialog((state) => state.openSettings);

  const usable = !!config?.apiKey || hasServerKey;

  useEffect(() => {
    hydrate();
    hydrateVoice();
  }, [hydrate, hydrateVoice]);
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

  async function loadLine(
    result: InterpretResult,
    question: string,
    persona: 'aris' | VoiceStyle
  ): Promise<string | null> {
    try {
      const response = await fetch('/api/character/line', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          answer: result.answer,
          nextStep: result.nextStep,
          pitfalls: result.pitfalls,
          combo: result.combo,
          needClarify: result.needClarify,
          provider: config?.provider,
          apiKey: config?.apiKey ?? '',
          model: config?.model ?? '',
          // 基沃托斯主题用爱丽丝；通用主题按设置页选的风格（实验室助手 / 实验室师兄）
          persona
        })
      });
      const data = await response.json().catch(() => null);
      if (typeof data?.line === 'string' && data.line.trim()) return data.line as string;
    } catch {
      // 台词生成失败时保留上一条，不打断问答
    }
    return null;
  }

  async function send(raw: string) {
    const question = raw.trim();
    if (!question || busy) return;
    // 先记检索热度：即使 AI 未配置、只弹出设置，这次检索也算发生过。
    recordFiberQuery(question);
    if (!usable) {
      openSettings('ai');
      return;
    }

    const id = Date.now();
    const history = turns.flatMap((turn) =>
      turn.result
        ? [
            { role: 'user' as const, content: turn.question },
            { role: 'assistant' as const, content: turn.result.answer }
          ]
        : []
    );

    setInput('');
    if (withCompanion) setCompanion((prev) => ({ ...prev, mood: 'think' }));
    setTurns((prev) => [...prev, { id, question, result: null, status: 'loading' }]);

    try {
      const response = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history,
          context: { combo: lastCombo },
          provider: config?.provider,
          apiKey: config?.apiKey ?? '',
          model: config?.model ?? '',
          // 基沃托斯主题下让模型用爱丽丝的身份回答，其他主题保持顾问口吻
          persona: activeTheme === 'shittim' ? 'aris' : undefined
        })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 401) openSettings('ai');
        throw new Error(data?.error ?? t('没连上，再试一次'));
      }
      if (!data) throw new Error(t('没连上，再试一次'));
      const result = data as InterpretResult;
      setTurns((prev) =>
        prev.map((turn) => (turn.id === id ? { ...turn, result, status: 'done' } : turn))
      );
      if (withCompanion) {
        if (result.needClarify) {
          setCompanion({ line: ARIS.clarifyLine, mood: 'awkward' });
        } else {
          const mood: CharacterMood =
            result.stage === '定量' ? 'serious' : result.combo ? 'happy' : 'smile';
          setCompanion((prev) => ({ ...prev, mood }));
          void loadLine(result, question, 'aris').then((line) => {
            if (line) setCompanion((prev) => ({ ...prev, line }));
          });
        }
      } else if (voiceConfig.enabled) {
        // 通用主题：按设置的风格（实验室助手 / 实验室师兄）生成一句话播报
        if (result.needClarify) {
          setOrbLine(VOICE_STYLE_META[voiceConfig.style].clarifyLine);
        } else {
          void loadLine(result, question, voiceConfig.style).then((line) => {
            if (line) setOrbLine(line);
          });
        }
      }
    } catch (error) {
      if (withCompanion) setCompanion({ line: ARIS.errorLine, mood: 'surprised' });
      else if (voiceConfig.enabled) setOrbLine(VOICE_STYLE_META[voiceConfig.style].errorLine);
      setTurns((prev) =>
        prev.map((turn) =>
          turn.id === id
            ? {
                ...turn,
                status: 'error',
                error: error instanceof Error ? error.message : t('没连上，再试一次')
              }
            : turn
        )
      );
    }
  }

  return (
    <div className='chat-frame-wrap mx-auto flex w-full max-w-4xl flex-1 flex-col'>
      <div className='chat-frame'>
        <div className='chat-frame-header'>
          <span className='chat-frame-title'>
            <T>AI 问答</T>
          </span>
          <div className='chat-frame-tools'>
            <span className='chat-frame-status text-muted-foreground text-xs'>
              {!ready
                ? ''
                : config
                  ? `已保存 · ${config.model}`
                  : hasServerKey
                    ? '使用服务器默认密钥'
                    : '未配置密钥，AI 问答不可用'}
            </span>
            {turns.length > 0 && (
              <button
                type='button'
                onClick={() => setTurns([])}
                className='text-muted-foreground hover:text-foreground text-xs underline'
              >
                清空对话
              </button>
            )}
            <button type='button' onClick={() => openSettings('ai')} className='chat-btn-blue'>
              {config ? '模型设置' : '配置模型'}
            </button>
          </div>
        </div>
        <div className='chat-frame-body'>
          <div className='flex flex-col gap-5'>
            {turns.length === 0 && (
              <div className='flex flex-col gap-3 py-6'>
                <p className='text-muted-foreground text-sm'>
                  <T>用一句话问：料子 + 想问哪一步</T>
                </p>
                <div className='grid gap-2 sm:grid-cols-2'>
                  {EXAMPLES.map((example) => (
                    <button
                      key={example}
                      type='button'
                      onClick={() => send(example)}
                      className='example-chip'
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {turns.map((turn) => (
              <div key={turn.id} className='chat-turn flex flex-col gap-2'>
                <div className='flex justify-end'>
                  <div className='chat-user-bubble bg-primary text-primary-foreground max-w-[85%] rounded-2xl rounded-br-sm px-3 py-1.5 text-sm'>
                    {turn.question}
                  </div>
                </div>

                <div className='chat-answer skin-card text-card-foreground max-w-[95%] p-3'>
                  {turn.status === 'loading' && (
                    <span className='chat-typing' aria-label={t('正在理解…')}>
                      <i />
                      <i />
                      <i />
                    </span>
                  )}

                  {turn.status === 'error' && (
                    <div className='flex items-center gap-2 text-xs'>
                      <span>{turn.error ?? t('没连上，再试一次')}</span>
                      <button
                        type='button'
                        onClick={() => {
                          setTurns((prev) => prev.filter((item) => item.id !== turn.id));
                          send(turn.question);
                        }}
                        className='underline'
                      >
                        <T>重试</T>
                      </button>
                    </div>
                  )}

                  {turn.status === 'done' && turn.result && (
                    <>
                      {turn.result.needClarify ? (
                        <div className='flex flex-col gap-2'>
                          {turn.result.answer && (
                            <p className='text-sm leading-relaxed'>{turn.result.answer}</p>
                          )}
                          {turn.result.clarifyQuestion &&
                            turn.result.clarifyQuestion !== turn.result.answer && (
                              <p className='text-sm'>{turn.result.clarifyQuestion}</p>
                            )}
                          <div className='flex flex-wrap gap-1.5'>
                            {suggestCombos(turn.question, groups).map((group) => (
                              <button
                                key={group.key}
                                type='button'
                                onClick={() => send(`${group.name} 怎么测`)}
                                className='skin-chip hover:brightness-105'
                              >
                                {group.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <Answer result={turn.result} groups={groups} onCopy={copyWithToast} />
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}

            {canFollowUp && lastCombo && (
              <div className='flex flex-col gap-1.5'>
                <span className='text-muted-foreground text-[11px]'>
                  <T>接着问</T>
                </span>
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
                      className='skin-chip followup-chip hover:brightness-105 disabled:opacity-50'
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>
        </div>

        <div className='chat-frame-footer'>
          <div className='flex items-stretch gap-2'>
            <input
              className='skin-input flex-1 px-4 py-3 text-sm outline-none'
              placeholder='例如：涤棉混纺的含量怎么测'
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) send(input);
              }}
            />
            <button
              type='button'
              onClick={() => (usable ? send(input) : openSettings('ai'))}
              disabled={busy || (!usable && !input.trim())}
              className='skin-btn-primary h-auto! px-6! text-sm disabled:opacity-50'
            >
              {busy ? '…' : '发送'}
            </button>
          </div>
        </div>
      </div>
      {withCompanion && <Companion line={companion.line} mood={companion.mood} />}
      {!withCompanion && <VoiceOrb line={orbLine} style={voiceConfig.style} />}
    </div>
  );
}
