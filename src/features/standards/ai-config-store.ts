'use client';

import { create } from 'zustand';
import { AI_PROVIDERS, type AiConfig, type AiProviderId } from './ai-providers';

const STORAGE_KEY = 'fiberboard:ai-config';

function isProvider(value: unknown): value is AiProviderId {
  return typeof value === 'string' && value in AI_PROVIDERS;
}

function readStored(): AiConfig | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const { provider, apiKey, model } = parsed as Record<string, unknown>;
    if (!isProvider(provider) || typeof apiKey !== 'string' || typeof model !== 'string') {
      return null;
    }
    return { provider, apiKey, model };
  } catch {
    return null;
  }
}

type AiConfigState = {
  config: AiConfig | null;
  ready: boolean;
  hydrate: () => void;
  save: (config: AiConfig) => void;
  clear: () => void;
};

export const useAiConfigStore = create<AiConfigState>()((set, get) => ({
  config: null,
  ready: false,
  hydrate: () => {
    if (get().ready) return;
    set({ config: readStored(), ready: true });
  },
  save: (config) => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    set({ config, ready: true });
  },
  clear: () => {
    sessionStorage.removeItem(STORAGE_KEY);
    set({ config: null, ready: true });
  }
}));
