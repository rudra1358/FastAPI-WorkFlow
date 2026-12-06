// Content integrity checks. Run: npm run qa
// Loads the real registry through Vite (so import.meta.glob and ?raw work exactly as in the app)
// and reports broken references, empty groups, duplicate ids, unknown icons and visuals.
import { createServer } from 'vite';
import * as Lucide from 'lucide-react';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const errors = [];
const warns = [];
const err = (m) => errors.push(m);
const warn = (m) => warns.push(m);

try {
  // Full content (every field), in the same order the app uses.
  const { full, buildIndex } = await server.ssrLoadModule('/src/data/buildIndex.ts');
  const order = buildIndex().index.topics.map((t) => t.id);
  const all = new Map(Object.values(full.topicFiles).flatMap((m) => m.topics).map((t) => [t.id, t]));
  const reg = {
    modules: full.modules,
    topics: order.map((id) => all.get(id)),
    projects: Object.values(full.projectFiles).map((m) => m.default),
  };
  const rawTopicCount = Object.values(full.topicFiles).reduce((a, m) => a + m.topics.length, 0);
  if (rawTopicCount !== order.length) err(`index has ${order.length} topics but files define ${rawTopicCount}`);
  const { SPEC_VISUALS } = await server.ssrLoadModule('/src/data/visuals/specs.ts');
  const CUSTOM_VISUAL_IDS = ['pydantic-validation', 'route-matching', 'dependency-injection', 'middleware-onion', 'sync-vs-async', 'ml-three-layers', 'mlops-lifecycle', ...Object.keys(SPEC_VISUALS)];
  const { modules, topics, projects } = reg;
  const ids = new Map();
  for (const t of topics) {
    if (ids.has(t.id)) err(`duplicate topic id "${t.id}" (${ids.get(t.id)} and ${t.moduleId})`);
    ids.set(t.id, t.moduleId);
  }
  const moduleIds = new Set(modules.map((m) => m.id));
  const ALIASES = { Github: 'GitBranch' };
  const iconOk = (n) => !!(Lucide[n] || Lucide[ALIASES[n]]);

  // Modules
  for (let i = 1; i <= 18; i++) {
    const id = `m${String(i).padStart(2, '0')}`;
    if (!moduleIds.has(id)) err(`module ${id} missing`);
  }
  for (const m of modules) {
    if (!iconOk(m.icon)) err(`module ${m.id}: unknown icon "${m.icon}"`);
    for (const d of m.dependsOn) if (!moduleIds.has(d)) err(`module ${m.id}: dependsOn unknown "${d}"`);
    for (const g of m.groups) {
      const n = topics.filter((t) => t.moduleId === m.id && t.groupId === g.id).length;
      if (n === 0) err(`module ${m.id}: group "${g.id}" has no topics`);
    }
  }
  // Topics
  for (const t of topics) {
    const m = modules.find((x) => x.id === t.moduleId);
    if (!m) err(`topic ${t.id}: unknown module ${t.moduleId}`);
    else if (!m.groups.some((g) => g.id === t.groupId)) err(`topic ${t.id}: unknown group "${t.groupId}" in ${t.moduleId}`);
    for (const p of t.prerequisites ?? []) if (!ids.has(p)) err(`topic ${t.id}: unknown prerequisite "${p}"`);
    for (const r of t.related ?? []) if (!ids.has(r)) warn(`topic ${t.id}: unknown related "${r}"`);
    if (t.prerequisites?.includes(t.id)) err(`topic ${t.id}: lists itself as prerequisite`);
    for (const f of ['what', 'why', 'how', 'summary', 'title']) if (!t[f] || String(t[f]).trim().length < 5) err(`topic ${t.id}: empty "${f}"`);
    if (!t.examples?.length) warn(`topic ${t.id}: no code examples`);
    if (!t.quiz?.length) warn(`topic ${t.id}: no quiz`);
    for (const q of t.quiz ?? []) if (q.answer < 0 || q.answer >= q.options.length) err(`topic ${t.id}: quiz answer out of range ("${q.question.slice(0, 40)}")`);
    const v = t.visual;
    if (v?.type === 'custom' && CUSTOM_VISUAL_IDS && !CUSTOM_VISUAL_IDS.includes(v.component)) err(`topic ${t.id}: unknown custom visual "${v.component}"`);
    const blob = JSON.stringify(t);
    for (const m of blob.matchAll(/\]\((?:#?\/topics?\/|topic:)([\w-]+)\)/g)) if (!ids.has(m[1])) err(`topic ${t.id}: link to unknown topic "${m[1]}"`);
    const exIds = (t.examples ?? []).map((e) => e.id);
    if (new Set(exIds).size !== exIds.length) err(`topic ${t.id}: duplicate example ids`);
    // TODO markers are expected in challenge starter code (that is where the learner writes code).
    const prose = JSON.stringify({ ...t, challenge: t.challenge ? { ...t.challenge, starterCode: '' } : undefined });
    if (/\b(TODO|TBD|FIXME)\b|lorem ipsum|coming soon/.test(prose)) warn(`topic ${t.id}: placeholder text`);
  }
  // Prerequisite cycles
  const state = new Map();
  const byId = new Map(topics.map((t) => [t.id, t]));
  const visit = (id, path) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) return err(`prerequisite cycle: ${[...path, id].join(' → ')}`);
    state.set(id, 1);
    for (const p of byId.get(id)?.prerequisites ?? []) if (byId.has(p)) visit(p, [...path, id]);
    state.set(id, 2);
  };
  topics.forEach((t) => visit(t.id, []));
  // Projects
  const pids = new Set();
  for (const p of projects) {
    if (pids.has(p.id)) err(`duplicate project id ${p.id}`);
    pids.add(p.id);
    if (!iconOk(p.icon)) err(`project ${p.id}: unknown icon "${p.icon}"`);
    for (const pr of p.prerequisites ?? []) if (!ids.has(pr) && !moduleIds.has(pr)) warn(`project ${p.id}: unknown prerequisite "${pr}"`);
    for (const f of p.files ?? []) if (!f.code || f.code.length < 10) err(`project ${p.id}: file ${f.path} has no code`);
    if (!p.steps?.length) err(`project ${p.id}: no steps`);
  }
  // Icons used in the ML architecture explorer
  const ml = await server.ssrLoadModule('/src/data/visuals/mlArchitecture.ts');
  for (const x of [...ml.APP_TYPES, ...ml.COMPONENTS]) if (!iconOk(x.icon)) err(`mlArchitecture: unknown icon "${x.icon}" (${x.id})`);
  for (const [a, b] of ml.LINKS) for (const id of [a, b]) if (!ml.COMPONENTS.some((c) => c.id === id)) err(`mlArchitecture: link to unknown component "${id}"`);

  console.log(`modules ${modules.length} · topics ${topics.length} · projects ${projects.length} · examples ${topics.reduce((a, t) => a + (t.examples?.length ?? 0), 0)}`);
  for (const m of modules) console.log(`  ${m.id} ${m.shortTitle.padEnd(22)} ${topics.filter((t) => t.moduleId === m.id).length} topics`);
} catch (e) {
  err(`failed to load content: ${e.stack ?? e}`);
} finally {
  await server.close();
}
warns.forEach((w) => console.log('WARN ', w));
errors.forEach((e) => console.log('ERROR', e));
console.log(`\n${errors.length} errors, ${warns.length} warnings`);
process.exit(errors.length ? 1 : 0);
