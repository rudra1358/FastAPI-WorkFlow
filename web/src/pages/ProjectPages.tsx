import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Boxes, CheckCircle2, ChevronRight, Circle, Cloud, FileCode2, FlaskConical, FolderTree, GitBranch, Layers, ListChecks, Lock, Rocket, Target, Wrench } from 'lucide-react';
import { projectById, projects, useProject } from '../data/registry';
import { markVisited, projectProgress, toggleProjectStep, useProgress } from '../lib/progress';
import { Icon } from '../lib/icons';
import { accent, tint } from '../lib/colors';
import { Prose } from '../components/common/Prose';
import { DifficultyBadge, TopicChip } from '../components/common/Badges';
import { CodeBlock } from '../components/code/CodeBlock';
import { VisualRenderer } from '../components/visuals/VisualRenderer';
import { NotFound } from './NotFound';
import type { Project, ProjectMeta } from '../types/content';

export function ProjectsPage() {
  const p = useProgress();
  const backend = projects.filter((x) => x.track === 'backend');
  const ml = projects.filter((x) => x.track === 'ml');
  const rank = { beginner: 1, intermediate: 2, advanced: 3, industry: 4 };
  const sort = (a: ProjectMeta, b: ProjectMeta) => (a.id === 'ml-workshop' ? -1 : b.id === 'ml-workshop' ? 1 : rank[a.level] - rank[b.level]);

  const Card = ({ x }: { x: ProjectMeta }) => {
    const pr = projectProgress(p, x.id);
    return (
      <Link to={`/projects/${x.id}`} className="group flex flex-col rounded-2xl border border-line bg-panel p-5 transition hover:border-line-strong hover:shadow-card">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: tint(x.color, 15), color: accent(x.color) }}>
            <Icon name={x.icon} className="size-5.5" />
          </span>
          <div className="min-w-0">
            <div className="text-[16px] leading-snug font-semibold text-fg group-hover:text-accent">{x.title}</div>
            <div className="mt-1 flex items-center gap-2">
              <DifficultyBadge d={x.level} />
              <span className="text-[12px] text-muted">{x.levelLabel}</span>
            </div>
          </div>
        </div>
        <p className="mt-3 flex-1 text-[13.5px] text-muted">{x.summary}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {x.techStack.slice(0, 6).map((t) => (
            <span key={t} className="rounded-md bg-panel-2 px-1.5 py-0.5 font-mono text-[11px] text-muted">
              {t}
            </span>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-3">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${pr.pct * 100}%` }} />
          </span>
          <span className="text-[11.5px] text-muted tabular-nums">
            {pr.done}/{pr.total} steps
          </span>
        </div>
      </Link>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-[30px] font-semibold tracking-tight text-fg">Projects</h1>
      <p className="mt-1 max-w-3xl text-[15px] text-muted">
        Learning sticks when you build. Every project has an architecture diagram, a step-by-step guide, the complete source code (the exact files in the repository, all tests passing), example requests and responses, and deployment notes.
      </p>
      <h2 className="mt-8 mb-3 flex items-center gap-2 text-[18px] font-semibold text-fg">
        <Boxes className="size-5 text-accent" /> Backend engineering track
      </h2>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{backend.sort(sort).map((x) => <Card key={x.id} x={x} />)}</div>
      <h2 className="mt-10 mb-3 flex items-center gap-2 text-[18px] font-semibold text-fg">
        <Layers className="size-5 text-teal-500" /> Machine learning & AI track
      </h2>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{ml.sort(sort).map((x) => <Card key={x.id} x={x} />)}</div>
      {projects.length === 0 && <p className="text-muted">No projects found.</p>}
    </div>
  );
}

export function ProjectPage() {
  const { projectId } = useParams();
  const meta = projectId ? projectById.get(projectId) : undefined;
  const state = useProject(meta?.id);
  useEffect(() => {
    if (meta) markVisited('project', meta.id);
  }, [meta]);
  if (!meta) return <NotFound />;
  if (state.status === 'ready') return <ProjectDetail key={meta.id} x={state.value} />;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6" aria-busy={state.status === 'loading'}>
      <h1 className="text-[30px] font-semibold tracking-tight text-fg">{meta.title}</h1>
      <p className="mt-1 text-[15px] text-muted">{meta.summary}</p>
      {state.status === 'error' ? (
        <p className="mt-6 flex items-center gap-2 text-[14px] text-rose-500">
          <AlertTriangle className="size-4" /> Could not load this project ({state.error}).
          <button onClick={() => location.reload()} className="underline">Retry</button>
        </p>
      ) : (
        <div className="mt-6 space-y-3" role="status" aria-label="Loading project">
          {[90, 100, 70, 85].map((w, i) => <div key={i} className="h-4 animate-pulse rounded bg-panel-3" style={{ width: `${w}%` }} />)}
        </div>
      )}
    </div>
  );
}

function ProjectDetail({ x }: { x: Project }) {
  const p = useProgress();
  const nav = useNavigate();
  const [file, setFile] = useState(0);
  const pr = projectProgress(p, x.id);
  const done = new Set(p.projectSteps[x.id] ?? []);
  const f = x.files[file];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav className="mb-3 flex items-center gap-1 text-[12.5px] text-muted">
        <Link to="/projects" className="hover:text-fg">Projects</Link>
        <ChevronRight className="size-3.5" /> <span>{x.title}</span>
      </nav>
      <header className="rounded-3xl border border-line p-6 sm:p-8" style={{ background: `linear-gradient(135deg, ${tint(x.color, 12)}, var(--panel) 60%)` }}>
        <div className="flex items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl" style={{ background: tint(x.color, 20), color: accent(x.color) }}>
            <Icon name={x.icon} className="size-7" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DifficultyBadge d={x.level} />
              <span className="text-[12.5px] text-muted">{x.levelLabel} · {x.track === 'ml' ? 'ML & AI track' : 'Backend track'}</span>
            </div>
            <h1 className="mt-1 text-[28px] leading-tight font-semibold tracking-tight text-fg">{x.title}</h1>
            <p className="mt-1 text-[15px] text-fg-soft">{x.summary}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="h-1.5 w-48 overflow-hidden rounded-full bg-panel-3">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${pr.pct * 100}%` }} />
          </span>
          <span className="text-[12.5px] text-muted">{pr.done} of {pr.total} steps done</span>
          {x.sourcePath && (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">
              <GitBranch className="size-3.5" /> Source in this repository: <code className="font-mono text-fg-soft">{x.sourcePath}</code>
            </span>
          )}
        </div>
      </header>

      {x.scopeNote && (
        <div className="mt-5 flex gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/8 px-4 py-3 text-[13.5px]">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
          <Prose text={x.scopeNote} className="text-[13.5px]" />
        </div>
      )}

      <Section icon={<Target className="size-4.5" />} title="Objective">
        <Prose text={x.objective} />
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1.5 text-[12px] font-semibold tracking-wide text-faint uppercase">Features</div>
            <ul className="space-y-1">
              {x.features.map((ft) => (
                <li key={ft} className="flex gap-2 text-[14px] text-fg-soft">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                  <Prose text={ft} className="text-[14px]" />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="mb-1.5 text-[12px] font-semibold tracking-wide text-faint uppercase">Tech stack</div>
            <div className="flex flex-wrap gap-1.5">
              {x.techStack.map((t) => (
                <span key={t} className="rounded-md border border-line bg-panel-2 px-2 py-0.5 font-mono text-[12px] text-fg-soft">
                  {t}
                </span>
              ))}
            </div>
            {x.prerequisites.length > 0 && (
              <>
                <div className="mt-4 mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold tracking-wide text-faint uppercase">
                  <Lock className="size-3.5" /> Learn first
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {x.prerequisites.map((id) => (
                    <TopicChip key={id} id={id} onOpen={(tid) => nav(`/topics/${tid}`)} />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </Section>

      <Section icon={<Layers className="size-4.5" />} title="Architecture">
        <VisualRenderer spec={x.architecture} />
      </Section>

      <Section icon={<FolderTree className="size-4.5" />} title="Folder structure">
        <CodeBlock code={x.folderStructure} language="text" filename="project tree" compact />
      </Section>

      <Section icon={<ListChecks className="size-4.5" />} title="Step-by-step implementation">
        <p className="mb-3 text-[13.5px] text-muted">Tick each step as you complete it — your progress is saved.</p>
        <ol className="space-y-3">
          {x.steps.map((s, i) => {
            const isDone = done.has(s.id);
            return (
              <li key={s.id} className={`rounded-2xl border p-4 ${isDone ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-line bg-panel'}`}>
                <div className="flex items-start gap-3">
                  <button onClick={() => toggleProjectStep(x.id, s.id)} className="mt-0.5 shrink-0" aria-label={isDone ? 'Mark step as not done' : 'Mark step as done'}>
                    {isDone ? <CheckCircle2 className="size-5 text-emerald-500" /> : <Circle className="size-5 text-faint hover:text-accent" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15.5px] font-semibold text-fg">
                      <span className="mr-1.5 text-faint">{i + 1}.</span>
                      {s.title}
                    </h3>
                    <div className="mt-2">
                      <Prose text={s.body} className="text-[14.5px]" />
                    </div>
                    {s.code?.map((c, j) => (
                      <div key={j} className="mt-3">
                        <CodeBlock code={c.code} language={c.language} filename={c.filename} />
                      </div>
                    ))}
                    {s.output && (
                      <div className="mt-3">
                        <div className="mb-1 text-[11.5px] font-medium tracking-wide text-faint uppercase">Expected output</div>
                        <CodeBlock code={s.output} language="text" showHeader={false} compact />
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </Section>

      {x.files.length > 0 && (
        <Section icon={<FileCode2 className="size-4.5" />} title="Complete source code">
          <p className="mb-3 text-[13.5px] text-muted">These are the actual files from the repository — the same code the test-suite runs against.</p>
          <div className="grid gap-3 lg:grid-cols-[230px_1fr]">
            <div className="flex gap-1 overflow-x-auto lg:flex-col">
              {x.files.map((ff, i) => (
                <button key={ff.path} onClick={() => setFile(i)} className={`shrink-0 truncate rounded-lg px-2.5 py-1.5 text-left font-mono text-[12px] ${i === file ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-panel-2 hover:text-fg'}`} title={ff.path}>
                  {ff.path}
                </button>
              ))}
            </div>
            {f && (
              <div className="min-w-0 space-y-3">
                <Prose text={f.explanation} className="text-[14px]" />
                <CodeBlock code={f.code} language={f.language} filename={f.path} maxHeight={560} />
              </div>
            )}
          </div>
        </Section>
      )}

      {x.endpoints.length > 0 && (
        <Section icon={<Wrench className="size-4.5" />} title="API endpoints">
          <div className="space-y-3">
            {x.endpoints.map((e) => (
              <details key={e.method + e.path} className="group rounded-xl border border-line bg-panel">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
                  <span className={`w-16 rounded-md px-1.5 py-0.5 text-center font-mono text-[11.5px] font-semibold text-white ${methodColor(e.method)}`}>{e.method}</span>
                  <code className="font-mono text-[13px] text-fg">{e.path}</code>
                  {e.auth && <Lock className="size-3.5 text-amber-500" aria-label="requires authentication" />}
                  <span className="hidden flex-1 truncate text-[13px] text-muted sm:block">{e.description}</span>
                  <ChevronRight className="ml-auto size-4 text-faint transition group-open:rotate-90" />
                </summary>
                <div className="space-y-3 border-t border-line px-4 py-3">
                  <p className="text-[13.5px] text-fg-soft sm:hidden">{e.description}</p>
                  {e.request && (
                    <div>
                      <div className="mb-1 text-[11.5px] font-medium tracking-wide text-faint uppercase">Request</div>
                      <CodeBlock code={e.request} language={e.request.trim().startsWith('{') ? 'json' : 'http'} showHeader={false} compact />
                    </div>
                  )}
                  {e.response && (
                    <div>
                      <div className="mb-1 text-[11.5px] font-medium tracking-wide text-faint uppercase">Response</div>
                      <CodeBlock code={e.response} language={e.response.trim().startsWith('{') || e.response.trim().startsWith('[') ? 'json' : 'http'} showHeader={false} compact />
                    </div>
                  )}
                </div>
              </details>
            ))}
          </div>
        </Section>
      )}

      <Section icon={<FlaskConical className="size-4.5" />} title="Testing">
        <Prose text={x.testing} />
      </Section>

      {x.commonErrors.length > 0 && (
        <Section icon={<AlertTriangle className="size-4.5" />} title="Common errors and fixes">
          <div className="space-y-2.5">
            {x.commonErrors.map((m) => (
              <div key={m.mistake} className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3.5">
                <Prose text={`**${m.mistake}**`} className="text-[14px]" />
                <Prose text={m.why} className="mt-1 text-[13.5px]" />
                <Prose text={`**Fix:** ${m.fix}`} className="mt-1 text-[13.5px]" />
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section icon={<Rocket className="size-4.5" />} title="Deployment">
        <Prose text={x.deployment} />
      </Section>

      <div className="mt-10 flex items-center justify-center gap-2 text-[13px] text-muted">
        <Cloud className="size-4" /> Run it locally: clone the repository, open <code className="font-mono">{x.sourcePath ?? 'examples/'}</code> and follow its README.
      </div>
    </div>
  );
}

function methodColor(m: string) {
  return { GET: 'bg-sky-600', POST: 'bg-emerald-600', PUT: 'bg-amber-600', PATCH: 'bg-violet-600', DELETE: 'bg-rose-600', WS: 'bg-teal-600' }[m] ?? 'bg-slate-600';
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="mb-3 flex items-center gap-2 text-[19px] font-semibold text-fg">
        <span className="text-accent">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
