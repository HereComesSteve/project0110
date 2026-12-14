'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useVoiceConfigStore } from '../voice-config-store';
import { ARIS } from './aris';
import type { CharacterMood } from './types';

/** 一句台词合成出的 PCM 分段，边收边播 */
type PcmSegment = { sampleRate: number; samples: Float32Array<ArrayBuffer> };

const WAV_HEADER_BYTES = 44;

function readSampleRate(header: Uint8Array): number {
  if (header.length < 28) return 32000;
  return new DataView(header.buffer, header.byteOffset).getUint32(24, true) || 32000;
}

export default function Companion({ line, mood }: { line: string | null; mood: CharacterMood }) {
  const config = useVoiceConfigStore((state) => state.config);
  const hydrate = useVoiceConfigStore((state) => state.hydrate);
  const [displayed, setDisplayed] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState(false);
  // 进入页面时随机挑一条游戏原声，null 表示还没挑
  const [entrance, setEntrance] = useState<{ audio: string; text: string } | null>(null);
  // 点击立绘时播的角色原声，气泡暂时显示它对应的中文
  const [clip, setClip] = useState<{ audio: string; text: string } | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const timersRef = useRef<number[]>([]);
  const spokenLineRef = useRef<string | null>(null);
  const entrancePlayedRef = useRef(false);
  const lastClipRef = useRef(-1);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // 出现新的回答时收起点击留下的原声字幕，交回给回答台词
  useEffect(() => {
    if (!line) return;
    const timer = window.setTimeout(() => setClip(null), 0);
    return () => window.clearTimeout(timer);
  }, [line]);

  // 没有回答时显示开场白，让用户知道她是谁
  const target = clip?.text ?? line ?? entrance?.text ?? ARIS.openingLine;

  // 打字机：台词逐字出现。不在 effect 里同步 setState，避免级联渲染
  useEffect(() => {
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setDisplayed(target.slice(0, index));
      if (index >= target.length) window.clearInterval(timer);
    }, 28);
    return () => window.clearInterval(timer);
  }, [target]);

  // 只显示属于当前台词的前缀，切换台词时旧文本不会残留
  const visible = displayed && target.startsWith(displayed) ? displayed : '';

  /** 停掉已排队的音频与计时器；cleanup 里不能碰 state */
  const stopSources = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    sourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // 已经播完的节点 stop 会抛，忽略
      }
    });
    sourcesRef.current = [];
  }, []);

  const stopPlayback = useCallback(() => {
    stopSources();
    setSpeaking(false);
  }, [stopSources]);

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

  /** 把一段 PCM 排到播放队列上，返回这一段的结束时间 */
  const schedule = useCallback(
    (ctx: AudioContext, segment: PcmSegment, playhead: { value: number }) => {
      if (!gainRef.current) return playhead.value;
      const buffer = ctx.createBuffer(1, segment.samples.length, segment.sampleRate);
      buffer.copyToChannel(segment.samples, 0);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(gainRef.current);
      const startAt = Math.max(ctx.currentTime + 0.06, playhead.value);
      source.start(startAt);
      sourcesRef.current.push(source);
      return startAt + buffer.duration;
    },
    []
  );

  const markProgress = useCallback((playhead: { value: number }) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const remaining = Math.max(0, (playhead.value - ctx.currentTime) * 1000) + 120;
    const timer = window.setTimeout(() => setSpeaking(false), remaining);
    timersRef.current.push(timer);
  }, []);

  const speak = useCallback(
    async (text: string) => {
      if (!config.enabled || !text.trim()) return;
      stopPlayback();
      setVoiceError(false);

      setSpeaking(true);
      try {
        const response = await fetch('/api/voice/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            baseUrl: config.baseUrl,
            fishKey: config.fishKey
          })
        });
        if (!response.ok || !response.body) throw new Error('tts failed');

        const ctx = ensureContext();
        const playhead = { value: ctx.currentTime + 0.1 };
        const segments: PcmSegment[] = [];
        const reader = response.body.getReader();
        let pending = new Uint8Array(0);
        let sampleRate = 32000;
        let dataStarted = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const merged = new Uint8Array(pending.length + value.length);
          merged.set(pending);
          merged.set(value, pending.length);

          let offset = 0;
          if (!dataStarted) {
            if (merged.length < WAV_HEADER_BYTES) {
              pending = merged;
              continue;
            }
            sampleRate = readSampleRate(merged);
            dataStarted = true;
            offset = WAV_HEADER_BYTES;
          }

          const rest = merged.length - offset;
          const usable = rest - (rest % 2);
          if (usable > 0) {
            const int16 = new Int16Array(merged.buffer, merged.byteOffset + offset, usable / 2);
            const samples = new Float32Array(new ArrayBuffer(int16.length * 4));
            for (let i = 0; i < int16.length; i += 1) samples[i] = int16[i] / 32768;
            const segment = { sampleRate, samples };
            segments.push(segment);
            playhead.value = schedule(ctx, segment, playhead);
          }
          pending = merged.slice(offset + usable);
        }

        if (!segments.length) throw new Error('empty audio');
        markProgress(playhead);
      } catch {
        setSpeaking(false);
        setVoiceError(true);
      }
    },
    [config, ensureContext, markProgress, schedule, stopPlayback]
  );

  /** 播放一段现成音频（游戏原声），不经过 TTS */
  const playClip = useCallback(
    async (url: string) => {
      stopPlayback();
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('clip failed');
        const ctx = ensureContext();
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        if (gainRef.current) source.connect(gainRef.current);
        source.start();
        sourcesRef.current.push(source);
        setSpeaking(true);
        const timer = window.setTimeout(() => setSpeaking(false), buffer.duration * 1000 + 80);
        timersRef.current.push(timer);
      } catch {
        // 原声拿不到就安静跳过，不占用语音错误提示
        setSpeaking(false);
      }
    },
    [ensureContext, stopPlayback]
  );

  /** 点击立绘：随机播一条角色原声，不重新合成 */
  const playRandomClip = useCallback(() => {
    const list = ARIS.entranceLines;
    if (!list.length) return;
    let index = Math.floor(Math.random() * list.length);
    if (list.length > 1 && index === lastClipRef.current) index = (index + 1) % list.length;
    lastClipRef.current = index;
    const next = list[index];
    setClip(next);
    void playClip(next.audio);
  }, [playClip]);

  // 进入页面时随机挑一条角色原声，避开服务端与客户端随机值不一致
  useEffect(() => {
    if (entrance || line) return;
    const timer = window.setTimeout(() => {
      const list = ARIS.entranceLines;
      setEntrance(list[Math.floor(Math.random() * list.length)]);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [entrance, line]);

  // 每次进入页面播一次原声；用户之后提问会切到回答语音
  useEffect(() => {
    if (!entrance || !config.enabled || !config.autoSpeak || entrancePlayedRef.current) return;
    entrancePlayedRef.current = true;
    const timer = window.setTimeout(() => void playClip(entrance.audio), 280);
    return () => window.clearTimeout(timer);
  }, [entrance, config.enabled, config.autoSpeak, playClip]);

  // 新台词自动播放，同一条不重复触发
  useEffect(() => {
    if (!line || !config.autoSpeak) return;
    if (spokenLineRef.current === line) return;
    spokenLineRef.current = line;
    const timer = window.setTimeout(() => {
      void speak(line);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [line, config.autoSpeak, speak]);

  useEffect(
    () => () => {
      stopSources();
      void ctxRef.current?.close();
      ctxRef.current = null;
      gainRef.current = null;
    },
    [stopSources]
  );

  if (!config.enabled) return null;

  return (
    <aside className='companion' data-speaking={speaking}>
      {visible && (
        <div className='companion-bubble'>
          <span className='companion-name'>{ARIS.shortName}</span>
          <p className='companion-text'>{visible}</p>
          {voiceError && <span className='companion-error'>语音暂时不可用</span>}
        </div>
      )}
      <button
        type='button'
        className='companion-portrait'
        onClick={playRandomClip}
        aria-label={`听${ARIS.name}说一句`}
      >
        <Image
          src={`${ARIS.portraitDir}/${mood}.webp`}
          alt=''
          width={900}
          height={1000}
          className='companion-img'
          priority={false}
        />
        {speaking && <span className='companion-wave' aria-hidden='true' />}
      </button>
    </aside>
  );
}
