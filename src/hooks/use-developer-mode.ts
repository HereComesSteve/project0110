'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'fiberboard:developer-mode';
const listeners = new Set<() => void>();
let cached: boolean | undefined;

function read(): boolean {
  cached ??= localStorage.getItem(STORAGE_KEY) === 'enabled';
  return cached;
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    cached = undefined;
    listeners.forEach((notify) => notify());
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function unlockDeveloperMode(): void {
  localStorage.setItem(STORAGE_KEY, 'enabled');
  cached = undefined;
  listeners.forEach((notify) => notify());
}

export function useDeveloperMode(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
