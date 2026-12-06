/**
 * Client-side search over topics, modules, projects and code examples.
 * Scoring: exact/prefix title matches > title words > keywords > summary > body text.
 *
 * Titles, keywords and summaries are always available. The body text and code of every topic
 * (search-index.json, ~300 KB gzipped) is downloaded the first time search is used; until it
 * arrives, results are based on titles, keywords and summaries only.
 */
import { useSyncExternalStore } from 'react';
import { modules, projects, topics } from '../data/registry';
import type { Module, ProjectMeta, SearchIndex, TopicMeta } from '../types/content';

export type SearchResult =
  | { kind: 'topic'; item: TopicMeta; score: number }
  | { kind: 'module'; item: Module; score: number }
  | { kind: 'project'; item: ProjectMeta; score: number }
  | { kind: 'example'; item: TopicMeta; exampleTitle: string; score: number };

const norm = (s: string) => s.toLowerCase().replace(/[`*_]/g, '');

interface Indexed {
  t: TopicMeta;
  title: string;
  keywords: string;
  summary: string;
  body: string;
  examples: { title: string; normTitle: string; words: string }[];
}

/* ------------------------- lazy full-text data ------------------------- */

let full: SearchIndex | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

/** Start downloading the full-text search data (idempotent). */
export function ensureSearchIndex(): Promise<void> {
  if (full) return Promise.resolve();
  if (!loading) {
    loading = import('../data/generated/search-index.json')
      .then((m) => {
        full = m.default as SearchIndex;
        index = null; // rebuild with body text
        listeners.forEach((l) => l());
      })
      .catch(() => {
        loading = null; // retry next time
      });
  }
  return loading;
}

/** True once the full-text data is available; re-renders the caller when it arrives. */
export function useSearchReady(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => full !== null,
  );
}

let index: Indexed[] | null = null;
function getIndex(): Indexed[] {
  if (!index) {
    index = topics.map((t) => {
      const f = full?.[t.id];
      return {
        t,
        title: norm(t.title),
        keywords: norm((t.keywords ?? []).join(' ')),
        summary: norm(t.summary),
        body: f?.words ?? '',
        examples: (f?.examples ?? []).map((e) => ({ title: e.title, normTitle: norm(e.title), words: e.words })),
      };
    });
  }
  return index;
}

function scoreText(q: string, words: string[], title: string, keywords: string, summary: string, body: string): number {
  let s = 0;
  if (title === q) s += 100;
  else if (title.startsWith(q)) s += 60;
  else if (title.includes(q)) s += 40;
  if (keywords.includes(q)) s += 30;
  if (summary.includes(q)) s += 15;
  for (const w of words) {
    if (w.length < 2) continue;
    if (title.includes(w)) s += 12;
    else if (keywords.includes(w)) s += 8;
    else if (summary.includes(w)) s += 4;
    else if (body.includes(w)) s += 1.5;
    else return 0; // every word must appear somewhere
  }
  return s;
}

export function searchTopics(query: string, limit = 30): TopicMeta[] {
  const q = norm(query.trim());
  if (!q) return [];
  ensureSearchIndex();
  const words = q.split(/\s+/);
  return getIndex()
    .map((x) => ({ t: x.t, s: scoreText(q, words, x.title, x.keywords, x.summary, x.body + ' ' + x.examples.map((e) => e.normTitle + ' ' + e.words).join(' ')) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.t);
}

export function searchAll(query: string): SearchResult[] {
  const q = norm(query.trim());
  if (!q) return [];
  ensureSearchIndex();
  const words = q.split(/\s+/);
  const out: SearchResult[] = [];

  for (const m of modules) {
    const s = scoreText(q, words, norm(m.title + ' ' + m.shortTitle), '', norm(m.tagline), norm(m.description));
    if (s > 0) out.push({ kind: 'module', item: m, score: s + 5 });
  }
  for (const p of projects) {
    const s = scoreText(q, words, norm(p.title), norm(p.techStack.join(' ')), norm(p.summary), norm(p.features.join(' ') + ' ' + p.objective));
    if (s > 0) out.push({ kind: 'project', item: p, score: s + 3 });
  }
  for (const x of getIndex()) {
    const s = scoreText(q, words, x.title, x.keywords, x.summary, x.body);
    if (s > 0) out.push({ kind: 'topic', item: x.t, score: s });
    for (const e of x.examples) {
      const es = scoreText(q, words, e.normTitle, '', '', e.words);
      if (es >= 12) out.push({ kind: 'example', item: x.t, exampleTitle: e.title, score: es * 0.6 });
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 40);
}
