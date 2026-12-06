import { useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Background, BackgroundVariant, Controls, ReactFlow, ReactFlowProvider } from '@xyflow/react';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Map as MapIcon, Target, Workflow } from 'lucide-react';
import { dependentsOf, moduleById, modules, topicById, topicIndex, topics, topicsOfGroup, topicsOfModule } from '../data/registry';
import { isLocked, moduleProgress, recommendedTopics, statusOf, useProgress } from '../lib/progress';
import { Icon } from '../lib/icons';
import { accent, tint } from '../lib/colors';
import { Prose } from '../components/common/Prose';
import { DifficultyBadge, StatusIcon, TimeBadge } from '../components/common/Badges';
import { VisualRenderer } from '../components/visuals/VisualRenderer';
import { type TopicTab } from '../components/topic/TopicContent';
import { TopicView } from '../components/topic/TopicView';
import { buildLayout, type FlowNode } from '../components/workflow/layout';
import { nodeTypes, WorkflowContext } from '../components/workflow/nodes';
import { NotFound } from './NotFound';

export function ModulesPage() {
  const p = useProgress();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-[30px] font-semibold tracking-tight text-fg">Learning modules</h1>
      <p className="mt-1 max-w-2xl text-[15px] text-muted">
        Eighteen modules, from how the web works to deploying machine-learning models. Follow them in order, or jump to what you need — each topic lists its prerequisites.
      </p>
      <div className="mt-6 space-y-3">
        {modules.map((m) => {
          const mp = moduleProgress(p, m.id);
          const ts = topicsOfModule(m.id);
          const mins = ts.reduce((a, t) => a + t.estimatedMinutes, 0);
          return (
            <Link key={m.id} to={`/modules/${m.id}`} className="group flex flex-col gap-4 rounded-2xl border border-line bg-panel p-5 transition hover:border-line-strong hover:shadow-card sm:flex-row sm:items-center">
              <div className="flex flex-1 items-start gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl" style={{ background: tint(m.color, 15), color: accent(m.color) }}>
                  <Icon name={m.icon} className="size-6" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11.5px] font-semibold tracking-wider uppercase" style={{ color: accent(m.color) }}>
                      Module {String(m.number).padStart(2, '0')}
                    </span>
                    <DifficultyBadge d={m.difficulty} />
                  </div>
                  <div className="text-[17px] font-semibold text-fg group-hover:text-accent">{m.title}</div>
                  <div className="text-[13.5px] text-muted">{m.tagline}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.groups.map((g) => (
                      <span key={g.id} className="rounded-md bg-panel-2 px-2 py-0.5 text-[11.5px] text-muted">
                        {g.title}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-4 sm:w-56 sm:flex-col sm:items-end">
                <span className="text-[12.5px] text-muted">
                  {ts.length} topics · ~{Math.max(1, Math.round(mins / 60))} h
                </span>
                <span className="flex w-full items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-3">
                    <span className="block h-full rounded-full" style={{ width: `${mp.pct * 100}%`, background: accent(m.color) }} />
                  </span>
                  <span className="text-[12px] text-muted tabular-nums">{Math.round(mp.pct * 100)}%</span>
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function ModulePage() {
  const { moduleId } = useParams();
  const m = moduleId ? moduleById.get(moduleId) : undefined;
  const p = useProgress();
  if (!m) return <NotFound />;
  const mp = moduleProgress(p, m.id);
  const ts = topicsOfModule(m.id);
  const prev = modules.find((x) => x.number === m.number - 1);
  const next = modules.find((x) => x.number === m.number + 1);
  const firstOpen = ts.find((t) => p.topics[t.id] !== 'completed') ?? ts[0];
  const unlocks = modules.filter((x) => x.dependsOn.includes(m.id));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav className="mb-3 flex items-center gap-1 text-[12.5px] text-muted">
        <Link to="/modules" className="hover:text-fg">Modules</Link>
        <ChevronRight className="size-3.5" /> <span>{String(m.number).padStart(2, '0')} · {m.shortTitle}</span>
      </nav>
      <header className="rounded-3xl border border-line p-6 sm:p-8" style={{ background: `linear-gradient(135deg, ${tint(m.color, 12)}, var(--panel) 55%)` }}>
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid size-14 place-items-center rounded-2xl" style={{ background: tint(m.color, 20), color: accent(m.color) }}>
            <Icon name={m.icon} className="size-7" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-semibold tracking-wider uppercase" style={{ color: accent(m.color) }}>
              Module {String(m.number).padStart(2, '0')}
            </div>
            <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-fg sm:text-[34px]">{m.title}</h1>
            <p className="mt-1 text-[15px] text-fg-soft">{m.tagline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <DifficultyBadge d={m.difficulty} />
              <span className="text-[13px] text-muted">{ts.length} topics · {mp.done} completed</span>
              <span className="h-1.5 w-40 overflow-hidden rounded-full bg-panel-3">
                <span className="block h-full rounded-full" style={{ width: `${mp.pct * 100}%`, background: accent(m.color) }} />
              </span>
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {firstOpen && (
            <Link to={`/topics/${firstOpen.id}`} className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-[13.5px] font-medium text-white">
              {mp.done > 0 ? 'Continue module' : 'Start module'} <ArrowRight className="size-4" />
            </Link>
          )}
          <Link to={`/workflow?module=${m.id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-panel px-4 py-2 text-[13.5px] text-fg">
            <Workflow className="size-4" /> See it on the complete workflow
          </Link>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <Prose text={m.description} />
        </div>
        <div className="space-y-4">
          {m.outcomes.length > 0 && (
            <div className="rounded-2xl border border-line bg-panel p-4">
              <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold tracking-wide text-muted uppercase">
                <Target className="size-4" /> Outcomes
              </h3>
              <ul className="space-y-1.5">
                {m.outcomes.map((o) => (
                  <li key={o} className="flex gap-2 text-[14px] text-fg-soft">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> {o}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="rounded-2xl border border-line bg-panel p-4 text-[13.5px]">
            <div className="mb-1 font-semibold text-fg">How it connects</div>
            <div className="text-muted">
              Builds on:{' '}
              {m.dependsOn.length ? m.dependsOn.map((d, i) => <ModLink key={d} id={d} comma={i > 0} />) : 'nothing — start here.'}
            </div>
            <div className="mt-1 text-muted">Unlocks: {unlocks.length ? unlocks.map((u, i) => <ModLink key={u.id} id={u.id} comma={i > 0} />) : 'the end of the path.'}</div>
          </div>
        </div>
      </div>

      {m.visual && (
        <section className="mt-8">
          <VisualRenderer spec={m.visual} />
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-1 flex items-center gap-2 text-[20px] font-semibold text-fg">
          <MapIcon className="size-5 text-accent" /> Module workflow
        </h2>
        <p className="mb-3 text-[13.5px] text-muted">Every group and topic of this module. Click a topic to open its lesson. Scroll to zoom, drag to pan.</p>
        <ReactFlowProvider>
          <ModuleFlow moduleId={m.id} />
        </ReactFlowProvider>
      </section>

      <section className="mt-8 space-y-6">
        {m.groups.map((g) => (
          <div key={g.id}>
            <h3 className="text-[17px] font-semibold text-fg">{g.title}</h3>
            <p className="mb-3 text-[13.5px] text-muted">{g.description}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {topicsOfGroup(m.id, g.id).map((t) => (
                <Link key={t.id} to={`/topics/${t.id}`} className="group flex items-start gap-3 rounded-xl border border-line bg-panel p-3.5 hover:border-accent">
                  <StatusIcon status={statusOf(p, t.id)} locked={isLocked(p, t)} className="mt-0.5 size-4.5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-medium text-fg group-hover:text-accent">{t.title}</span>
                    <span className="line-clamp-2 block text-[12.5px] text-muted">{t.summary}</span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <DifficultyBadge d={t.difficulty} />
                      <TimeBadge minutes={t.estimatedMinutes} />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>

      <div className="mt-10 flex justify-between gap-3">
        {prev ? (
          <Link to={`/modules/${prev.id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2.5 text-[13.5px] text-fg-soft hover:text-fg">
            <ArrowLeft className="size-4" /> {prev.number}. {prev.shortTitle}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`/modules/${next.id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2.5 text-[13.5px] text-fg-soft hover:text-fg">
            {next.number}. {next.shortTitle} <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

function ModLink({ id, comma }: { id: string; comma: boolean }) {
  const m = moduleById.get(id);
  return (
    <>
      {comma && ', '}
      <Link to={`/modules/${id}`} className="text-accent hover:underline">
        {m ? `${m.number}. ${m.shortTitle}` : id}
      </Link>
    </>
  );
}

function ModuleFlow({ moduleId }: { moduleId: string }) {
  const p = useProgress();
  const nav = useNavigate();
  const m = moduleById.get(moduleId)!;
  const { nodes, edges } = useMemo(
    () =>
      buildLayout({
        expandedModules: new Set([moduleId]),
        expandedGroups: new Set(m.groups.map((g) => g.id)),
        visibleModules: new Set([moduleId]),
        showModuleLinks: false,
      }),
    [moduleId, m],
  );
  const recommended = useMemo(() => new Set(recommendedTopics(p, 3).map((t) => t.id)), [p]);
  const visibleNodes = nodes.filter((n) => n.id !== 'start');
  const visibleEdges = edges.filter((e) => e.source !== 'start');
  return (
    <div className="h-[520px] overflow-hidden rounded-2xl border border-line bg-bg">
      <WorkflowContext.Provider value={{ progress: p, selectedId: null, highlight: null, matching: null, recommended, toggleModule: () => undefined, toggleGroup: () => undefined }}>
        <ReactFlow
          nodes={visibleNodes}
          edges={visibleEdges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          fitView
          fitViewOptions={{ padding: 0.08 }}
          minZoom={0.1}
          preventScrolling
          zoomOnScroll={false}
          onNodeClick={(_, n: FlowNode) => {
            if (n.data.kind === 'topic') nav(`/topics/${n.data.topic.id}`);
          }}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="var(--bg-grid)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </WorkflowContext.Provider>
    </div>
  );
}

export function TopicPage() {
  const { topicId } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const t = topicId ? topicById.get(topicId) : undefined;
  if (!t) return <NotFound />;
  const i = topicIndex(t.id);
  const prev = topics[i - 1];
  const next = topics[i + 1];
  const deps = dependentsOf(t.id).slice(0, 4);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <TopicView key={t.id} meta={t} onOpenTopic={(id) => nav(`/topics/${id}`)} initialTab={(params.get('tab') as TopicTab) ?? 'overview'} />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        {prev ? (
          <Link to={`/topics/${prev.id}`} className="group flex max-w-[48%] items-center gap-2 rounded-xl border border-line px-4 py-3 hover:border-accent">
            <ChevronLeft className="size-4 shrink-0 text-muted" />
            <span className="min-w-0">
              <span className="block text-[11.5px] text-faint">Previous</span>
              <span className="block truncate text-[14px] text-fg group-hover:text-accent">{prev.title}</span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`/topics/${next.id}`} className="group ml-auto flex max-w-[48%] items-center gap-2 rounded-xl border border-line px-4 py-3 text-right hover:border-accent">
            <span className="min-w-0">
              <span className="block text-[11.5px] text-faint">Next{next.moduleId !== t.moduleId ? ' module' : ''}</span>
              <span className="block truncate text-[14px] text-fg group-hover:text-accent">{next.title}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted" />
          </Link>
        )}
      </div>
      {deps.length > 0 && (
        <div className="mt-6 rounded-2xl border border-line bg-panel p-4">
          <div className="mb-2 text-[13px] font-semibold text-fg">This topic unlocks</div>
          <div className="flex flex-wrap gap-2">
            {deps.map((d) => (
              <Link key={d.id} to={`/topics/${d.id}`} className="rounded-full border border-line px-3 py-1 text-[12.5px] text-fg-soft hover:border-accent hover:text-accent">
                {d.title}
              </Link>
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 text-center">
        <Link to={`/workflow?topic=${t.id}`} className="inline-flex items-center gap-1.5 text-[13px] text-accent hover:underline">
          <Workflow className="size-4" /> Show this topic on the complete workflow
        </Link>
      </div>
    </div>
  );
}
