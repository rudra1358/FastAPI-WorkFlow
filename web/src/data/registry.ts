/**
 * Content registry — discovers every module, topic and project file automatically.
 * Content authors never edit this file.
 */
import type { Module, Project, Topic } from '../types/content';

const moduleFiles = import.meta.glob<{ default: Module }>('./modules/m*.ts', { eager: true });
const topicFiles = import.meta.glob<{ topics: Topic[] }>('./topics/m*/[!_]*.ts', { eager: true });
const projectFiles = import.meta.glob<{ default: Project }>('./projects/[!_]*.ts', { eager: true });

export const modules: Module[] = Object.values(moduleFiles)
  .map((m) => m.default)
  .sort((a, b) => a.number - b.number);

const moduleOrder = new Map(modules.map((m) => [m.id, m.number]));

function groupIndex(t: Topic): number {
  const mod = modules.find((m) => m.id === t.moduleId);
  const i = mod ? mod.groups.findIndex((g) => g.id === t.groupId) : -1;
  return i < 0 ? 999 : i;
}

/** Topic order inside a group follows the order in which they appear in their file. */
const rawTopics: Topic[] = Object.keys(topicFiles)
  .sort()
  .flatMap((k) => topicFiles[k].topics);

export const topics: Topic[] = rawTopics
  .map((t, i) => ({ t, i }))
  .sort(
    (a, b) =>
      (moduleOrder.get(a.t.moduleId) ?? 99) - (moduleOrder.get(b.t.moduleId) ?? 99) ||
      groupIndex(a.t) - groupIndex(b.t) ||
      a.i - b.i,
  )
  .map((x) => x.t);

export const topicById = new Map(topics.map((t) => [t.id, t]));
export const moduleById = new Map(modules.map((m) => [m.id, m]));

export const projects: Project[] = Object.values(projectFiles).map((p) => p.default);
export const projectById = new Map(projects.map((p) => [p.id, p]));

export function topicsOfModule(moduleId: string): Topic[] {
  return topics.filter((t) => t.moduleId === moduleId);
}

export function topicsOfGroup(moduleId: string, groupId: string): Topic[] {
  return topics.filter((t) => t.moduleId === moduleId && t.groupId === groupId);
}

/** Topics that list `id` as a prerequisite. */
export function dependentsOf(id: string): Topic[] {
  return topics.filter((t) => t.prerequisites.includes(id));
}

export function topicIndex(id: string): number {
  return topics.findIndex((t) => t.id === id);
}
