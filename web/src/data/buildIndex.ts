/**
 * Builds the lightweight content index from the full content.
 *
 * NOT imported by the browser app. It is run at build/dev time (scripts/gen-index.mjs and the
 * dev-server plugin in vite.config.ts), which write src/data/generated/content-index.json.
 * The app loads that small JSON up front and fetches each full topic file only when opened.
 */
import type { ContentIndex, Module, Project, ProjectMeta, SearchIndex, Topic, TopicMeta } from '../types/content';

const topicFiles = import.meta.glob<{ topics: Topic[] }>('./topics/m*/[!_]*.ts', { eager: true });
const projectFiles = import.meta.glob<{ default: Project }>('./projects/[!_]*.ts', { eager: true });
const moduleFiles = import.meta.glob<{ default: Module }>('./modules/m*.ts', { eager: true });

/** Full content, for scripts (QA) that need every field. */
export const full = {
  modules: Object.values(moduleFiles).map((m) => m.default).sort((a, b) => a.number - b.number),
  topicFiles,
  projectFiles,
};

const norm = (s: string) => s.toLowerCase().replace(/[`*_]/g, '');

/** Unique words (≥2 chars) in reading order — search only checks `includes(word)`. */
function wordSet(text: string): string {
  const seen = new Set<string>();
  for (const w of norm(text).split(/[^\p{L}\p{N}@.\-/]+/u)) {
    const t = w.replace(/^[.\-/]+|[.\-/]+$/g, '');
    if (t.length >= 2) seen.add(t);
  }
  return [...seen].join(' ');
}

export function buildIndex(): { index: ContentIndex; search: SearchIndex } {
  const modules = full.modules;
  const moduleOrder = new Map(modules.map((m) => [m.id, m.number]));
  const groupIndex = (t: Topic) => {
    const mod = modules.find((m) => m.id === t.moduleId);
    const i = mod ? mod.groups.findIndex((g) => g.id === t.groupId) : -1;
    return i < 0 ? 999 : i;
  };

  // Order: module → group order in the module → order of appearance in the files.
  const raw = Object.keys(topicFiles)
    .sort()
    .flatMap((file) => topicFiles[file].topics.map((t) => ({ t, file })));
  const ordered = raw
    .map((x, i) => ({ ...x, i }))
    .sort(
      (a, b) =>
        (moduleOrder.get(a.t.moduleId) ?? 99) - (moduleOrder.get(b.t.moduleId) ?? 99) || groupIndex(a.t) - groupIndex(b.t) || a.i - b.i,
    );

  const topics: TopicMeta[] = ordered.map(({ t, file }) => ({
    id: t.id,
    moduleId: t.moduleId,
    groupId: t.groupId,
    title: t.title,
    summary: t.summary,
    kind: t.kind,
    difficulty: t.difficulty,
    estimatedMinutes: t.estimatedMinutes,
    prerequisites: t.prerequisites ?? [],
    related: t.related ?? [],
    keywords: t.keywords ?? [],
    file,
    hasVisual: !!t.visual,
    exampleCount: t.examples?.length ?? 0,
  }));

  const search: SearchIndex = Object.fromEntries(
    ordered.map(({ t }) => [
      t.id,
      {
        words: wordSet(
          [t.what, t.why, t.how, t.when, t.whenNot, t.where, t.analogy, ...(t.explanation ?? []).map((e) => e.heading + ' ' + e.body)].join(' '),
        ),
        examples: (t.examples ?? []).map((e) => ({ title: e.title, words: wordSet(e.code) })),
      },
    ]),
  );

  const projects: ProjectMeta[] = Object.entries(projectFiles)
    .map(([file, m]) => {
      const p = m.default;
      return {
        id: p.id,
        title: p.title,
        track: p.track,
        level: p.level,
        levelLabel: p.levelLabel,
        icon: p.icon,
        color: p.color,
        summary: p.summary,
        objective: p.objective,
        features: p.features,
        techStack: p.techStack,
        prerequisites: p.prerequisites,
        sourcePath: p.sourcePath,
        file,
        stepIds: p.steps.map((s) => s.id),
        endpointCount: p.endpoints.length,
        fileCount: p.files.length,
      };
    })
    .sort((a, b) => (a.track === b.track ? LEVEL[a.level] - LEVEL[b.level] || a.title.localeCompare(b.title) : a.track === 'backend' ? -1 : 1));

  return { index: { topics, projects }, search };
}

const LEVEL: Record<string, number> = { beginner: 0, intermediate: 1, advanced: 2, industry: 3 };
