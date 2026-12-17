'use client';

import { create } from 'zustand';
import { DEFAULT_VOICE_STYLE, isVoiceStyle, type VoiceStyle } from './character/voice-styles';

const STORAGE_KEY = 'fiberboard:voice-config';

export interface VoiceConfig {
  /** 语音提示总开关，关闭后不显示立绘/语音球也不说话 */
  enabled: boolean;
  /** 回答完成后自动合成并播放 */
  autoSpeak: boolean;
  /** 本地语音服务地址（基沃托斯走 edge-tts + RVC，通用主题只走 edge-tts） */
  baseUrl: string;
  /** Fish Audio 密钥：基沃托斯本地服务连不上时改用它合成，留空则只用本地 */
  fishKey: string;
  /** 通用主题的播报风格：实验室助手 / 实验室师兄 */
  style: VoiceStyle;
  /** 播放音量 0-1 */
  volume: number;
}

export const DEFAULT_VOICE_CONFIG: VoiceConfig = {
  enabled: true,
  autoSpeak: true,
  baseUrl: 'http://127.0.0.1:9881',
  fishKey: '',
  style: DEFAULT_VOICE_STYLE,
  volume: 1
};

function normalize(input: unknown): VoiceConfig | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const baseUrl = typeof raw.baseUrl === 'string' && raw.baseUrl.trim() ? raw.baseUrl.trim() : '';
  if (!baseUrl) return null;
  return {
    enabled: raw.enabled !== false,
    autoSpeak: raw.autoSpeak !== false,
    baseUrl,
    fishKey: typeof raw.fishKey === 'string' ? raw.fishKey.trim() : '',
    style: isVoiceStyle(raw.style) ? raw.style : DEFAULT_VOICE_STYLE,
    volume:
      typeof raw.volume === 'number' && raw.volume >= 0 && raw.volume <= 1
        ? raw.volume
        : DEFAULT_VOICE_CONFIG.volume
  };
}

function readStored(): VoiceConfig | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalize(JSON.parse(raw));
  } catch {
    return null;
  }
}

type VoiceConfigState = {
  config: VoiceConfig;
  ready: boolean;
  hydrate: () => void;
  save: (config: VoiceConfig) => void;
  reset: () => void;
};

export const useVoiceConfigStore = create<VoiceConfigState>()((set, get) => ({
  config: DEFAULT_VOICE_CONFIG,
  ready: false,
  hydrate: () => {
    if (get().ready) return;
    set({ config: readStored() ?? DEFAULT_VOICE_CONFIG, ready: true });
  },
  save: (config) => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    set({ config, ready: true });
  },
  reset: () => {
    sessionStorage.removeItem(STORAGE_KEY);
    set({ config: DEFAULT_VOICE_CONFIG, ready: true });
  }
}));
