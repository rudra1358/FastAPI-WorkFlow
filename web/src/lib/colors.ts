import type { AccentColor, Difficulty } from '../types/content';

/** Hex values used for SVG strokes, React Flow edges and inline styles. */
export const ACCENT_HEX: Record<AccentColor, string> = {
  indigo: '#6366f1',
  sky: '#0ea5e9',
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#f43f5e',
  violet: '#8b5cf6',
  teal: '#14b8a6',
  orange: '#f97316',
  pink: '#ec4899',
  lime: '#84cc16',
  cyan: '#06b6d4',
  slate: '#64748b',
};

export function accent(c?: AccentColor | string): string {
  return ACCENT_HEX[(c as AccentColor) ?? 'indigo'] ?? ACCENT_HEX.indigo;
}

/** Translucent tint for backgrounds. */
export function tint(c: AccentColor | string | undefined, pct = 14): string {
  return `color-mix(in oklab, ${accent(c)} ${pct}%, transparent)`;
}

export const DIFFICULTY_META: Record<Difficulty, { label: string; color: AccentColor; rank: number }> = {
  beginner: { label: 'Beginner', color: 'emerald', rank: 1 },
  intermediate: { label: 'Intermediate', color: 'sky', rank: 2 },
  advanced: { label: 'Advanced', color: 'violet', rank: 3 },
  industry: { label: 'Industry', color: 'rose', rank: 4 },
};
