import { useSyncExternalStore } from 'react';
import { local } from './storage';

type Theme = 'dark' | 'light';
const KEY = 'fwn.theme';
const listeners = new Set<() => void>();

function read(): Theme {
  const saved = local.get(KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

let current: Theme = typeof window === 'undefined' ? 'dark' : read();

export function applyTheme(t: Theme = current) {
  document.documentElement.classList.toggle('dark', t === 'dark');
}

export function setTheme(t: Theme) {
  current = t;
  local.set(KEY, t);
  applyTheme(t);
  listeners.forEach((l) => l());
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const t = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
  return [t, setTheme];
}
