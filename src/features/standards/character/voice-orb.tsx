'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useVoiceConfigStore } from '../voice-config-store';
import { VOICE_STYLE_META, type VoiceStyle } from './voice-styles';

/**
 * 通用主题的语音提示：Siri 风格的光球。
 * 台词由 /api/character/line 生成，音频直接走 edge-tts 原声（不变声），
 * 没有角色专属原声，点击光球重播最近一句。
 */
export default function VoiceOrb({ line, style }: { line: string | null; style: VoiceStyle }) {
  const config = useVoiceConfigStore((state) => state.config);
  const hydrate = useVoiceConfigStore((state) => state.hydrate);
  const meta = VOICE_STYLE_META[style];
  const [displayed, setDisplayed] = useState('');
  const [localLine, setLocalLine] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const spokenRef = useRef<string | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // 出现新的回答台词时收起点击光球留下的开场白
  useEffect(() => {
    if (!line) return;
    const timer = window.setTimeout(() => setLocalLine(null), 0);
    return () => window.clearTimeout(timer);
  }, [line]);

  const target = line ?? localLine ?? '';

  // 打字机：台词逐字出现，切换台词时旧文本不会残留
  useEffect(() => {
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setDisplayed(target.slice(0, index));
      if (index >= target.length) window.clearInterval(timer);
    }, 28);
    return () => window.clearInterval(timer);
  }, [target]);

  const visible = displayed && target.startsWith(displayed) ? displayed : '';

  const stopPlayback = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
      } catch {
        // 已经播完的节点 stop 会抛，忽略
      }
      sourceRef.current = null;
    }
    setSpeaking(false);
  }, []);

  const ensureContext = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
      gainRef.current = ctxRef.current.createGain();
      gainRef.current.connect(ctxRef.current.destination);
    }
    if (gainRef.current) gainRef.current.gain.value = config.volume;
    if (ctxRef.current.state === 'suspended') void ctxRef.current.resume();
    return ctxRef.current;
  }, [config.volume]);

  const speak = useCallback(
    async (text: string) => {
      if (!config.enabled || !text.trim()) return;
      stopPlayback();
      setVoiceError(false);
      setSpeaking(true);
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;

      try {
        const response = await fetch('/api/voice/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            raw: true,
            voice: meta.edgeVoice,
            baseUrl: config.baseUrl
          })
        });
        if (!response.ok) throw new Error('tts failed');
        const data = await response.arrayBuffer();
        if (requestRef.current !== requestId) return;

        const ctx = ensureContext();
        const buffer = await ctx.decodeAudioData(data);
        if (requestRef.current !== requestId) return;

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        if (gainRef.current) source.connect(gainRef.current);
        source.start();
        sourceRef.current = source;
        timerRef.current = window.setTimeout(() => setSpeaking(false), buffer.duration * 1000 + 80);
      } catch {
        if (requestRef.current !== requestId) return;
        setSpeaking(false);
        setVoiceError(true);
      }
    },
    [config, ensureContext, meta.edgeVoice, stopPlayback]
  );

  // 新台词自动播放，同一条不重复触发
  useEffect(() => {
    if (!line || !config.autoSpeak) return;
    if (spokenRef.current === line) return;
    spokenRef.current = line;
    const timer = window.setTimeout(() => void speak(line), 120);
    return () => window.clearTimeout(timer);
  }, [line, config.autoSpeak, speak]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (sourceRef.current) {
        try {
          sourceRef.current.stop();
        } catch {
          // 已播完
        }
      }
      void ctxRef.current?.close();
      ctxRef.current = null;
      gainRef.current = null;
    },
    []
  );

  if (!config.enabled) return null;

  function handleClick() {
    if (line) {
      void speak(line);
      return;
    }
    setLocalLine(meta.openingLine);
    void speak(meta.openingLine);
  }

  return (
    <aside className='voice-orb' data-speaking={speaking}>
      {visible && (
        <div className='voice-orb-bubble'>
          <span className='voice-orb-name'>{meta.label}</span>
          <p className='voice-orb-text'>{visible}</p>
          {voiceError && <span className='voice-orb-error'>语音暂时不可用</span>}
        </div>
      )}
      <button
        type='button'
        className='voice-orb-btn'
        onClick={handleClick}
        aria-label={`${meta.name}语音提示`}
      >
        <span className='voice-orb-core' aria-hidden='true' />
        {speaking && <span className='voice-orb-ring' aria-hidden='true' />}
      </button>
    </aside>
  );
}
