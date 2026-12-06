/**
 * Content registry.
 *
 * - Modules are small and loaded up front.
 * - Topics and projects are listed from a small generated index (content-index.json: titles,
 *   prerequisites, search words…). Their full content lives in the original files, which Vite
 *   splits into separate chunks and loads only when a topic/project is opened.
 *
 * Content authors never edit this file. The index is regenerated automatically
 * (npm run dev / npm run build) from src/data/topics, src/data/projects and src/data/modules.
 */
import { useEffect, useState } from 'react';
import type { ContentIndex, Module, Project, ProjectMeta, Topic, TopicMeta } from '../types/content';
import contentIndex from './generated/content-index.json';

const moduleFiles = import.meta.glob<{ default: Module }>('./modules/m*.ts', { eager: true });
const topicLoaders = import.meta.glob<{ topics: Topic[] }>('./topics/m*/[!_]*.ts');
const projectLoaders = import.meta.glob<{ default: Project }>('./projects/[!_]*.ts');

const index = contentIndex as ContentIndex;

export const modules: Module[] = Object.values(moduleFiles)
  .map((m) => m.default)
  .sort((a, b) => a.number - b.number);
export const moduleById = new Map(modules.map((m) => [m.id, m]));

/** Every topic in course order (module → group → file order). Metadata only. */
export const topics: TopicMeta[] = index.topics;
export const topicById = new Map(topics.map((t) => [t.id, t]));

export const projects: ProjectMeta[] = index.projects;
export const projectById = new Map(projects.map((p) => [p.id, p]));

export function topicsOfModule(moduleId: string): TopicMeta[] {
  return topics.filter((t) => t.moduleId === moduleId);
}

export function topicsOfGroup(moduleId: string, groupId: string): TopicMeta[] {
  return topics.filter((t) => t.moduleId === moduleId && t.groupId === groupId);
}

/** Topics that list `id` as a prerequisite. */
export function dependentsOf(id: string): TopicMeta[] {
  return topics.filter((t) => t.prerequisites.includes(id));
}

export function topicIndex(id: string): number {
  return topics.findIndex((t) => t.id === id);
}

/* ------------------------- on-demand full content ------------------------- */

const topicCache = new Map<string, Topic>();
const fileCache = new Map<string, Promise<void>>();

function loadTopicFile(file: string): Promise<void> {
  let p = fileCache.get(file);
  if (!p) {
    const loader = topicLoaders[file];
    if (!loader) return Promise.reject(new Error(`Unknown content file ${file}`));
    p = loader().then((m) => {
      for (const t of m.topics) topicCache.set(t.id, t);
    });
    p.catch(() => fileCache.delete(file)); // allow retry after a network error
    fileCache.set(file, p);
  }
  return p;
}

export async function loadTopic(id: string): Promise<Topic | undefined> {
  const meta = topicById.get(id);
  if (!meta) return undefined;
  if (!topicCache.has(id)) await loadTopicFile(meta.file);
  return topicCache.get(id);
}

/** Start downloading a topic's content (e.g. on hover) without waiting for it. */
export function prefetchTopic(id: string) {
  const meta = topicById.get(id);
  if (meta && !topicCache.has(id)) loadTopicFile(meta.file).catch(() => undefined);
}

export type Loadable<T> = { status: 'loading' } | { status: 'ready'; value: T } | { status: 'error'; error: string } | { status: 'missing' };

function useLoad<T>(key: string | undefined, cached: () => T | undefined, load: () => Promise<T | undefined>): Loadable<T> {
  const [state, setState] = useState<{ key?: string; value: Loadable<T> }>({ value: { status: 'loading' } });
  const hit = key ? cached() : undefined;
  useEffect(() => {
    if (!key || hit) return;
    let alive = true;
    load().then(
      (v) => alive && setState({ key, value: v ? { status: 'ready', value: v } : { status: 'missing' } }),
      (e: Error) => alive && setState({ key, value: { status: 'error', error: e.message } }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, hit]);
  if (!key) return { status: 'missing' };
  if (hit) return { status: 'ready', value: hit };
  return state.key === key ? state.value : { status: 'loading' };
}

/** Full topic content for `id`, loading it if needed. */
export function useTopic(id: string | undefined): Loadable<Topic> {
  return useLoad(
    id && topicById.has(id) ? id : undefined,
    () => topicCache.get(id!),
    () => loadTopic(id!),
  );
}

const projectCache = new Map<string, Project>();
export async function loadProject(id: string): Promise<Project | undefined> {
  const meta = projectById.get(id);
  if (!meta) return undefined;
  if (!projectCache.has(id)) projectCache.set(id, (await projectLoaders[meta.file]()).default);
  return projectCache.get(id);
}

export function useProject(id: string | undefined): Loadable<Project> {
  return useLoad(
    id && projectById.has(id) ? id : undefined,
    () => projectCache.get(id!),
    () => loadProject(id!),
  );
}
