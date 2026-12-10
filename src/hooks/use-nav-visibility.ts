'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'fiberboard:hidden-nav-items';
const EMPTY: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
let cached: ReadonlySet<string> | undefined;

function read(): ReadonlySet<string> {
  if (cached) return cached;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    cached = new Set(
      Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === 'string') : []
    );
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function write(hidden: ReadonlySet<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...hidden]));
  cached = hidden;
  listeners.forEach((notify) => notify());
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

function reset() {
  localStorage.removeItem(STORAGE_KEY);
  cached = EMPTY;
  listeners.forEach((notify) => notify());
}

export function navItemKey(groupLabel: string, trail: string[]): string {
  return [groupLabel, ...trail].join('/');
}

export function useNavVisibility() {
  const hidden = useSyncExternalStore(subscribe, read, () => EMPTY);

  function setVisible(key: string, visible: boolean) {
    const next = new Set(hidden);
    if (visible) next.delete(key);
    else next.add(key);
    write(next);
  }

  return { hidden, setVisible, reset };
}
