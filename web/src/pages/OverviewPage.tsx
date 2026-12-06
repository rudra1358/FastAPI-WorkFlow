import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, BrainCircuit, CheckCircle2, FolderKanban, Layers, Network, PlayCircle, Sparkles, SquareTerminal, Target, Workflow } from 'lucide-react';
import { modules, projects, topicById, topics } from '../data/registry';
import { currentStage, moduleProgress, overallProgress, projectProgress, recommendedTopics, useProgress } from '../lib/progress';
import { Icon } from '../lib/icons';
import { accent, tint } from '../lib/colors';
import { DifficultyBadge, TimeBadge } from '../components/common/Badges';
import { lazy, Suspense } from 'react';

// The animation (and framer-motion) loads after the dashboard is on screen.
const VisualRenderer = lazy(() => import('../components/visuals/VisualRenderer').then((m) => ({ default: m.VisualRenderer })));

export default function OverviewPage() {
  const p = useProgress();
  const overall = overallProgress(p);
  const modsDone = modules.filter((m) => {
    const mp = moduleProgress(p, m.id);
    return mp.total > 0 && mp.done === mp.total;
  }).length;
  const stage = currentStage(p);
  const rec = recommendedTopics(p, 4);
  const last = p.lastVisited?.kind === 'topic' ? topicById.get(p.lastVisited.id) : undefined;
  const projStarted = projects.filter((x) => projectProgress(p, x.id).done > 0).length;
  const projDone = projects.filter((x) => {
    const pp = projectProgress(p, x.id);
    return pp.total > 0 && pp.done === pp.total;
  }).length;
  const totalMinutes = topics.reduce((a, t) => a + t.estimatedMinutes, 0);
  const started = overall.done > 0 || Object.keys(p.topics).length > 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* hero */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-panel p-6 sm:p-10">
        <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full opacity-30 blur-3xl" style={{ background: 'radial-gradient(circle, #10b981, transparent 70%)' }} />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 size-80 rounded-full opacity-20 blur-3xl" style={{ background: 'radial-gradient(circle, #6366f1, transparent 70%)' }} />
        <div className="relative">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-panel-2 px-3 py-1 text-[12px] text-muted">
            <Sparkles className="size-3.5 text-accent" /> Interactive course · {modules.length} modules · {topics.length} topics · {projects.length} projects
          </div>
          <h1 className="max-w-3xl text-[32px] leading-[1.1] font-semibold tracking-tight text-fg sm:text-[44px]">
            Learn backend development with <span style={{ color: '#10b981' }}>FastAPI</span> — from “what is an API?” to serving ML models in production.
          </h1>
          <p className="mt-4 max-w-2xl text-[16px] text-fg-soft">
            The whole journey is one connected map. Every concept explains <b>what</b>, <b>why</b>, <b>how</b>, <b>when</b> and <b>where</b>, with step-by-step animations, verified code you can run in your browser, quizzes and real projects.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {rec[0] ? (
              <Link to={`/topics/${(last && p.topics[last.id] !== 'completed' ? last : rec[0]).id}`} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-[14px] font-medium text-white shadow-card hover:brightness-110">
                <PlayCircle className="size-4.5" />
                {started ? `Continue: ${(last && p.topics[last.id] !== 'completed' ? last : rec[0]).title}` : 'Start from zero'}
              </Link>
            ) : null}
            <Link to="/workflow" className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel-2 px-4 py-2.5 text-[14px] font-medium text-fg hover:bg-panel-3">
              <Workflow className="size-4.5" /> Explore the complete workflow
            </Link>
          </div>
        </div>
      </section>

      {/* stats */}
      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={<Target className="size-4" />} label="Overall progress" value={`${Math.round(overall.pct * 100)}%`} sub={`${overall.done} of ${overall.total} topics completed`} bar={overall.pct} />
        <Stat icon={<Layers className="size-4" />} label="Modules" value={`${modsDone} / ${modules.length}`} sub={`${modules.length - modsDone} remaining`} bar={modsDone / Math.max(1, modules.length)} />
        <Stat icon={<Network className="size-4" />} label="Current stage" value={stage ? `${stage.number}. ${stage.shortTitle}` : 'All done!'} sub={stage ? stage.tagline : 'You finished every topic.'} />
        <Stat icon={<FolderKanban className="size-4" />} label="Projects" value={`${projDone} done`} sub={`${projStarted} started · ${projects.length} available`} bar={projDone / Math.max(1, projects.length)} />
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* recommended */}
        <div className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold text-fg">
            <Sparkles className="size-4.5 text-accent" /> Recommended next
          </h2>
          <p className="mb-3 text-[13px] text-muted">Topics whose prerequisites you have finished, in course order.</p>
          <div className="space-y-2">
            {rec.map((t, i) => (
              <Link key={t.id} to={`/topics/${t.id}`} className="group flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 hover:border-accent">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-panel-3 text-[12px] font-semibold text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium text-fg group-hover:text-accent">{t.title}</span>
                  <span className="block truncate text-[12.5px] text-muted">{t.summary}</span>
                </span>
                <span className="hidden flex-col items-end gap-1 sm:flex">
                  <DifficultyBadge d={t.difficulty} />
                  <TimeBadge minutes={t.estimatedMinutes} />
                </span>
              </Link>
            ))}
            {rec.length === 0 && (
              <p className="flex items-center gap-2 text-[14px] text-emerald-500">
                <CheckCircle2 className="size-4" /> Everything completed. Time to build your own project!
              </p>
            )}
          </div>
        </div>
        {/* quick links */}
        <div className="grid gap-3">
          <QuickLink to="/modules/m18" icon={<BrainCircuit className="size-5" />} color="teal" title="FastAPI for ML & AI" text="Turn a Jupyter notebook model into a production API — the complete practical track." />
          <QuickLink to="/ml-architecture" icon={<Network className="size-5" />} color="violet" title="ML deployment architecture explorer" text="Click every component of classical ML, CV, NLP, LLM and RAG systems." />
          <QuickLink to="/playground" icon={<SquareTerminal className="size-5" />} color="emerald" title="Code playground" text="Write a FastAPI app in your browser and send real requests to it." />
          <QuickLink to="/projects" icon={<FolderKanban className="size-5" />} color="amber" title={`${projects.length} guided projects`} text="From a task API to a RAG system and a multi-model serving platform." />
        </div>
      </section>

      {/* the big picture */}
      <section className="mt-10">
        <h2 className="text-[20px] font-semibold text-fg">The big picture in 60 seconds</h2>
        <p className="mb-4 text-[14px] text-muted">Everything in this course is about one cycle: a client asks, a backend answers. Press play.</p>
        <Suspense fallback={<div className="h-[380px] animate-pulse rounded-2xl border border-line bg-panel" />}>
          <VisualRenderer spec={{ type: 'custom', component: 'request-response', title: 'The HTTP request–response cycle' }} />
        </Suspense>
      </section>

      {/* path */}
      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-semibold text-fg">Your learning path</h2>
            <p className="text-[14px] text-muted">
              {modules.length} modules · about {Math.round(totalMinutes / 60)} hours of focused learning, plus projects.
            </p>
          </div>
          <Link to="/modules" className="inline-flex items-center gap-1 text-[13px] text-accent hover:underline">
            All modules <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => {
            const mp = moduleProgress(p, m.id);
            return (
              <Link key={m.id} to={`/modules/${m.id}`} className="group flex gap-3 rounded-2xl border border-line bg-panel p-4 transition hover:border-line-strong hover:shadow-card">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: tint(m.color, 15), color: accent(m.color) }}>
                  <Icon name={m.icon} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: accent(m.color) }}>
                    Module {String(m.number).padStart(2, '0')}
                  </span>
                  <span className="block text-[14px] leading-snug font-semibold text-fg">{m.title}</span>
                  <span className="mt-2 flex items-center gap-2">
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-panel-3">
                      <span className="block h-full rounded-full" style={{ width: `${mp.pct * 100}%`, background: accent(m.color) }} />
                    </span>
                    <span className="text-[11px] text-muted tabular-nums">
                      {mp.done}/{mp.total}
                    </span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-10 grid gap-3 sm:grid-cols-3">
        {[
          { icon: <BookOpen className="size-5" />, t: 'Explained from zero', d: 'Every term is defined before it is used. Analogies first, then the technical detail.' },
          { icon: <SquareTerminal className="size-5" />, t: 'Verified, runnable code', d: 'Examples were executed against current library versions; outputs are real, not invented.' },
          { icon: <Network className="size-5" />, t: 'Connected, not linear', d: 'Prerequisite links show why you need a topic and what it unlocks next.' },
        ].map((x) => (
          <div key={x.t} className="rounded-2xl border border-line bg-panel p-5">
            <span className="text-accent">{x.icon}</span>
            <div className="mt-2 text-[15px] font-semibold text-fg">{x.t}</div>
            <p className="mt-1 text-[13.5px] text-muted">{x.d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

function Stat({ icon, label, value, sub, bar }: { icon: React.ReactNode; label: string; value: string; sub: string; bar?: number }) {
  return (
    <div className="rounded-2xl border border-line bg-panel p-4">
      <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
        {icon}
        {label}
      </div>
      <div className="mt-1.5 truncate text-[22px] font-semibold text-fg">{value}</div>
      <div className="truncate text-[12.5px] text-muted">{sub}</div>
      {bar !== undefined && (
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-panel-3">
          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${bar * 100}%` }} />
        </div>
      )}
    </div>
  );
}

function QuickLink({ to, icon, color, title, text }: { to: string; icon: React.ReactNode; color: Parameters<typeof accent>[0]; title: string; text: string }) {
  return (
    <Link to={to} className="group flex gap-3 rounded-2xl border border-line bg-panel p-4 hover:border-line-strong hover:shadow-card">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: tint(color, 15), color: accent(color) }}>
        {icon}
      </span>
      <span>
        <span className="block text-[14.5px] font-semibold text-fg group-hover:text-accent">{title}</span>
        <span className="block text-[13px] text-muted">{text}</span>
      </span>
    </Link>
  );
}
