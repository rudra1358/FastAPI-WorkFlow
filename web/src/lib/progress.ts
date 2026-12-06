/**
 * Learning progress — stored in localStorage so learners keep progress without an account.
 * A tiny external store consumed with useSyncExternalStore (no state library needed).
 */
import { useSyncExternalStore } from 'react';
import { moduleById, projects, topicById, topics, topicsOfModule } from '../data/registry';
import type { TopicMeta } from '../types/content';
import { local } from './storage';

type HasPrereqs = Pick<TopicMeta, 'id' | 'prerequisites'>;

export type TopicStatus = 'not-started' | 'in-progress' | 'completed';

export interface ProgressState {
  version: 1;
  topics: Record<string, Exclude<TopicStatus, 'not-started'>>;
  /** projectId -> completed step ids */
  projectSteps: Record<string, string[]>;
  /** topicId -> best quiz score (0..1) */
  quiz: Record<string, number>;
  lastVisited?: { kind: 'topic' | 'project'; id: string; at: number };
}

const KEY = 'fwn.progress.v1';
const empty: ProgressState = { version: 1, topics: {}, projectSteps: {}, quiz: {} };

function load(): ProgressState {
  try {
    const raw = local.get(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as ProgressState;
    return { ...empty, ...parsed };
  } catch {
    return empty;
  }
}

let state: ProgressState = typeof window === 'undefined' ? empty : load();
const listeners = new Set<() => void>();

function commit(next: ProgressState) {
  state = next;
  local.set(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

// keep tabs in sync
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  });
}

export function useProgress(): ProgressState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export function getProgress() {
  return state;
}

export function setTopicStatus(id: string, status: TopicStatus) {
  const topicsNext = { ...state.topics };
  if (status === 'not-started') delete topicsNext[id];
  else topicsNext[id] = status;
  commit({ ...state, topics: topicsNext });
}

export function markVisited(kind: 'topic' | 'project', id: string) {
  const next: ProgressState = { ...state, lastVisited: { kind, id, at: Date.now() } };
  // opening a topic for the first time puts it "in progress"
  if (kind === 'topic' && !state.topics[id]) next.topics = { ...state.topics, [id]: 'in-progress' };
  commit(next);
}

export function toggleProjectStep(projectId: string, stepId: string) {
  const cur = new Set(state.projectSteps[projectId] ?? []);
  if (cur.has(stepId)) cur.delete(stepId);
  else cur.add(stepId);
  commit({ ...state, projectSteps: { ...state.projectSteps, [projectId]: [...cur] } });
}

export function recordQuiz(topicId: string, score: number) {
  const best = Math.max(score, state.quiz[topicId] ?? 0);
  commit({ ...state, quiz: { ...state.quiz, [topicId]: best } });
}

export function resetProgress() {
  commit({ ...empty });
}

export function exportProgress(): string {
  return JSON.stringify(state, null, 2);
}

export function importProgress(json: string) {
  const parsed = JSON.parse(json) as ProgressState;
  if (parsed.version !== 1 || typeof parsed.topics !== 'object') throw new Error('Not a progress file');
  commit({ ...empty, ...parsed });
}

/* ---------------- derived helpers ---------------- */

export function statusOf(p: ProgressState, id: string): TopicStatus {
  return p.topics[id] ?? 'not-started';
}

/** A topic is "locked" (soft lock — still navigable) when a prerequisite is not completed. */
export function missingPrereqs(p: ProgressState, t: HasPrereqs): TopicMeta[] {
  return t.prerequisites
    .map((id) => topicById.get(id))
    .filter((x): x is TopicMeta => !!x && p.topics[x.id] !== 'completed');
}

export function isLocked(p: ProgressState, t: HasPrereqs): boolean {
  return statusOf(p, t.id) === 'not-started' && missingPrereqs(p, t).length > 0;
}

export function moduleProgress(p: ProgressState, moduleId: string) {
  const ts = topicsOfModule(moduleId);
  const done = ts.filter((t) => p.topics[t.id] === 'completed').length;
  const started = ts.filter((t) => p.topics[t.id] === 'in-progress').length;
  return { total: ts.length, done, started, pct: ts.length ? done / ts.length : 0 };
}

export function overallProgress(p: ProgressState) {
  const done = topics.filter((t) => p.topics[t.id] === 'completed').length;
  return { total: topics.length, done, pct: topics.length ? done / topics.length : 0 };
}

export function projectProgress(p: ProgressState, projectId: string) {
  const proj = projects.find((x) => x.id === projectId);
  const total = proj?.stepIds.length ?? 0;
  const done = (p.projectSteps[projectId] ?? []).filter((s) => proj?.stepIds.includes(s)).length;
  return { total, done, pct: total ? done / total : 0 };
}

/**
 * Recommended next topics: first topics (in curriculum order) that are not completed
 * and whose prerequisites are all completed. In-progress topics come first.
 */
// Progress snapshots are immutable, so results can be cached per snapshot.
const recCache = new WeakMap<ProgressState, Map<number, TopicMeta[]>>();

export function recommendedTopics(p: ProgressState, limit = 3): TopicMeta[] {
  let byLimit = recCache.get(p);
  if (!byLimit) recCache.set(p, (byLimit = new Map()));
  const hit = byLimit.get(limit);
  if (hit) return hit;
  const res = computeRecommended(p, limit);
  byLimit.set(limit, res);
  return res;
}

function computeRecommended(p: ProgressState, limit: number): TopicMeta[] {
  const inProgress = topics.filter((t) => p.topics[t.id] === 'in-progress');
  const ready = topics.filter((t) => !p.topics[t.id] && missingPrereqs(p, t).length === 0);
  const out: TopicMeta[] = [];
  for (const t of [...inProgress, ...ready]) {
    if (!out.includes(t)) out.push(t);
    if (out.length >= limit) break;
  }
  return out;
}

export function isRecommended(p: ProgressState, id: string): boolean {
  return recommendedTopics(p, 3).some((t) => t.id === id);
}

export function currentStage(p: ProgressState) {
  const rec = recommendedTopics(p, 1)[0];
  return rec ? moduleById.get(rec.moduleId) : undefined;
}
