/**
 * Lightweight client-side search over topics, modules, projects and code examples.
 * Scoring: exact/prefix title matches > title words > keywords > summary > body text.
 */
import { modules, projects, topics } from '../data/registry';
import type { Module, Project, Topic } from '../types/content';

export type SearchResult =
  | { kind: 'topic'; item: Topic; score: number; snippet?: string }
  | { kind: 'module'; item: Module; score: number }
  | { kind: 'project'; item: Project; score: number }
  | { kind: 'example'; item: Topic; exampleTitle: string; score: number };

const norm = (s: string) => s.toLowerCase().replace(/[`*_]/g, '');

interface Indexed {
  t: Topic;
  title: string;
  keywords: string;
  summary: string;
  body: string;
  examples: { title: string; code: string }[];
}

let index: Indexed[] | null = null;
function getIndex(): Indexed[] {
  if (!index) {
    index = topics.map((t) => ({
      t,
      title: norm(t.title),
      keywords: norm((t.keywords ?? []).join(' ')),
      summary: norm(t.summary),
      body: norm([t.what, t.why, t.how, t.when, t.where, ...(t.explanation ?? []).map((e) => e.heading + ' ' + e.body)].join(' ')),
      examples: t.examples.map((e) => ({ title: norm(e.title), code: norm(e.code) })),
    }));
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

export function searchTopics(query: string, limit = 30): Topic[] {
  const q = norm(query.trim());
  if (!q) return [];
  const words = q.split(/\s+/);
  return getIndex()
    .map((x) => ({ t: x.t, s: scoreText(q, words, x.title, x.keywords, x.summary, x.body + ' ' + x.examples.map((e) => e.title + ' ' + e.code).join(' ')) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.t);
}

export function searchAll(query: string): SearchResult[] {
  const q = norm(query.trim());
  if (!q) return [];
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
      const es = scoreText(q, words, e.title, '', '', e.code);
      if (es >= 12) out.push({ kind: 'example', item: x.t, exampleTitle: x.t.examples.find((ee) => norm(ee.title) === e.title)?.title ?? e.title, score: es * 0.6 });
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 40);
}
