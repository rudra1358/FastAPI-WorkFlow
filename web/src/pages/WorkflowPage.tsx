import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Background, BackgroundVariant, Controls, ControlButton, MiniMap, MarkerType, ReactFlow, ReactFlowProvider, useReactFlow, type Edge } from '@xyflow/react';
import {
  ChevronsDownUp,
  ChevronsUpDown,
  ExternalLink,
  Filter,
  Flag,
  GitFork,
  Maximize2,
  PanelLeftClose,
  PanelLeftOpen,
  Route as RouteIcon,
  Search,
  Sparkles,
  Spline,
  X,
} from 'lucide-react';
import { buildLayout, type FlowNode } from '../components/workflow/layout';
import { nodeTypes, WorkflowContext, type WorkflowCtx } from '../components/workflow/nodes';
import { TopicView } from '../components/topic/TopicView';
import { ModuleSummary } from '../components/topic/ModuleSummary';
import { Icon } from '../lib/icons';
import { accent, DIFFICULTY_META } from '../lib/colors';
import { dependentsOf, moduleById, modules, topicById, topics } from '../data/registry';
import { moduleProgress, recommendedTopics, useProgress } from '../lib/progress';
import { searchTopics, useSearchReady } from '../lib/search';
import type { Difficulty } from '../types/content';

const ONBOARD_KEY = 'fwn.workflow.onboarded';

export default function WorkflowPage() {
  return (
    <ReactFlowProvider>
      <Workflow />
    </ReactFlowProvider>
  );
}

function Workflow() {
  const progress = useProgress();
  const rf = useReactFlow();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [expandedModules, setExpandedModules] = useState<Set<string>>(() => new Set(['m01']));
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());
  const [visibleModules, setVisibleModules] = useState<Set<string>>(new Set());
  const [difficulties, setDifficulties] = useState<Set<Difficulty>>(new Set());
  const [query, setQuery] = useState('');
  const [showModuleLinks, setShowModuleLinks] = useState(true);
  const [showConnections, setShowConnections] = useState(true);
  const [sidebar, setSidebar] = useState(() => window.innerWidth >= 1024);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [onboard, setOnboard] = useState(() => !localStorage.getItem(ONBOARD_KEY));

  const selTopic = params.get('topic');
  const selModule = params.get('module');
  // Opened via a ?topic= / ?module= link: centre that node instead of fitting the start of the map.
  const initialDeepLink = useRef(!!(params.get('topic') || params.get('module')));
  const selectedNodeId = selTopic ? `topic:${selTopic}` : selModule ? `module:${selModule}` : null;

  /* ---------------- layout ---------------- */
  const { nodes, edges: baseEdges } = useMemo(
    () => buildLayout({ expandedModules, expandedGroups, visibleModules, showModuleLinks }),
    [expandedModules, expandedGroups, visibleModules, showModuleLinks],
  );
  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  /* ---------------- filters ---------------- */
  const fullText = useSearchReady(); // refresh hits once the full-text search data has loaded
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fullText is a deliberate re-run signal
  const searchHits = useMemo(() => (query.trim().length >= 2 ? new Set(searchTopics(query, 200).map((t) => t.id)) : null), [query, fullText]);
  const matching = useMemo(() => {
    if (!searchHits && difficulties.size === 0) return null;
    return new Set(topics.filter((t) => (!searchHits || searchHits.has(t.id)) && (difficulties.size === 0 || difficulties.has(t.difficulty))).map((t) => t.id));
  }, [searchHits, difficulties]);

  // when searching, open the groups that contain hits so they become visible
  useEffect(() => {
    if (!searchHits || searchHits.size === 0 || searchHits.size > 60) return;
    const ms = new Set(expandedModules);
    const gs = new Set(expandedGroups);
    searchHits.forEach((id) => {
      const t = topicById.get(id)!;
      ms.add(t.moduleId);
      gs.add(t.groupId);
    });
    setExpandedModules(ms);
    setExpandedGroups(gs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchHits]);

  /* ---------------- highlight (connections) ---------------- */
  const highlight = useMemo(() => {
    if (!showConnections || !selectedNodeId) return null;
    const set = new Set<string>([selectedNodeId]);
    if (selTopic) {
      const t = topicById.get(selTopic);
      if (!t) return null;
      [...t.prerequisites, ...t.related, ...dependentsOf(t.id).map((d) => d.id)].forEach((id) => set.add(`topic:${id}`));
      set.add(`group:${t.groupId}`);
      set.add(`module:${t.moduleId}`);
    } else if (selModule) {
      const m = moduleById.get(selModule);
      if (!m) return null;
      m.dependsOn.forEach((d) => set.add(`module:${d}`));
      modules.filter((x) => x.dependsOn.includes(m.id)).forEach((x) => set.add(`module:${x.id}`));
      m.groups.forEach((g) => set.add(`group:${g.id}`));
      topics.filter((t) => t.moduleId === m.id).forEach((t) => set.add(`topic:${t.id}`));
    }
    return set;
  }, [showConnections, selectedNodeId, selTopic, selModule]);

  const edges = useMemo(() => {
    const out: Edge[] = baseEdges.map((e) => {
      if (!highlight) return e;
      const on = highlight.has(e.source) && highlight.has(e.target);
      const isDep = (e.data as { kind?: string } | undefined)?.kind === 'module-dep';
      return { ...e, animated: on && isDep, style: { ...e.style, opacity: on ? 1 : 0.15, strokeOpacity: on && isDep ? 0.95 : (e.style?.strokeOpacity as number | undefined) } };
    });
    // topic-level connection edges for the selected topic
    if (showConnections && selTopic) {
      const t = topicById.get(selTopic);
      if (t && nodeById.has(`topic:${t.id}`)) {
        t.prerequisites.forEach((p) => {
          if (nodeById.has(`topic:${p}`))
            out.push({ id: `pre:${p}->${t.id}`, source: `topic:${p}`, target: `topic:${t.id}`, sourceHandle: 'r', targetHandle: 'l', animated: true, style: { stroke: '#f59e0b', strokeWidth: 2 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#f59e0b' }, zIndex: 10 });
        });
        dependentsOf(t.id).forEach((d) => {
          if (nodeById.has(`topic:${d.id}`))
            out.push({ id: `post:${t.id}->${d.id}`, source: `topic:${t.id}`, target: `topic:${d.id}`, sourceHandle: 'r', targetHandle: 'l', animated: true, style: { stroke: 'var(--accent)', strokeWidth: 2 }, markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent)' }, zIndex: 10 });
        });
        t.related.forEach((r) => {
          if (nodeById.has(`topic:${r}`) && !t.prerequisites.includes(r))
            out.push({ id: `rel:${t.id}-${r}`, source: `topic:${t.id}`, target: `topic:${r}`, sourceHandle: 'r', targetHandle: 'l', style: { stroke: '#8b5cf6', strokeWidth: 1.5, strokeDasharray: '4 4' }, zIndex: 10 });
        });
      }
    }
    return out;
  }, [baseEdges, highlight, showConnections, selTopic, nodeById]);

  const recommended = useMemo(() => new Set(recommendedTopics(progress, 3).map((t) => t.id)), [progress]);

  /* ---------------- actions ---------------- */
  const toggleModule = useCallback((id: string) => {
    setExpandedModules((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);
  const toggleGroup = useCallback((id: string) => {
    setExpandedGroups((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);

  const pendingFocus = useRef<string | null>(null);
  const nodeByIdRef = useRef(nodeById);
  nodeByIdRef.current = nodeById;
  const centerOn = useCallback(
    (n: FlowNode) => {
      const w = n.width ?? 200;
      const h = n.height ?? 50;
      const panelWillBeOpen = window.innerWidth >= 1024;
      // shift the target left of centre because the learning panel covers the right side
      const zoom = Math.max(rf.getZoom(), 0.85);
      const offset = panelWillBeOpen ? Math.min(600, window.innerWidth * 0.46) / 2 / zoom : 0;
      rf.setCenter(n.position.x + w / 2 + offset, n.position.y + h / 2 + 140 / zoom, { zoom, duration: 500 });
    },
    [rf],
  );
  /** Centre a node now if it is laid out, otherwise as soon as the next layout contains it. */
  const focusNode = useCallback(
    (nodeId: string) => {
      const n = nodeByIdRef.current.get(nodeId);
      if (n) {
        pendingFocus.current = null;
        setTimeout(() => centerOn(n), 60); // after React Flow has initialised its viewport
      } else pendingFocus.current = nodeId;
    },
    [centerOn],
  );
  useEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    const n = nodeById.get(id);
    if (!n) return;
    pendingFocus.current = null;
    setTimeout(() => centerOn(n), 60);
  }, [nodeById, centerOn]);

  const openTopic = useCallback(
    (id: string) => {
      const t = topicById.get(id);
      if (!t) return;
      setExpandedModules((s) => new Set(s).add(t.moduleId));
      setExpandedGroups((s) => new Set(s).add(t.groupId));
      setParams({ topic: id }, { replace: false });
      focusNode(`topic:${id}`);
    },
    [setParams, focusNode],
  );

  const openModule = useCallback(
    (id: string, expand = true) => {
      if (expand) setExpandedModules((s) => new Set(s).add(id));
      setParams({ module: id });
      focusNode(`module:${id}`);
    },
    [setParams, focusNode],
  );

  // deep links: make sure the selected topic is visible
  useEffect(() => {
    if (selTopic) {
      const t = topicById.get(selTopic);
      if (t) {
        setExpandedModules((s) => new Set(s).add(t.moduleId));
        setExpandedGroups((s) => new Set(s).add(t.groupId));
        if (nodeById.has(`topic:${selTopic}`)) focusNode(`topic:${selTopic}`);
        else pendingFocus.current = `topic:${selTopic}`;
      }
    } else if (selModule && initialDeepLink.current) {
      setExpandedModules((s) => new Set(s).add(selModule));
      pendingFocus.current = `module:${selModule}`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selTopic]);

  const onNodeClick = useCallback(
    (_: unknown, node: FlowNode) => {
      const d = node.data;
      if (d.kind === 'topic') openTopic(d.topic.id);
      else if (d.kind === 'module') {
        setExpandedModules((s) => new Set(s).add(d.module.id));
        setParams({ module: d.module.id });
      } else if (d.kind === 'group') toggleGroup(d.group.id);
      else if (d.kind === 'start') openTopic(topics[0]?.id);
    },
    [openTopic, setParams, toggleGroup],
  );

  const expandAll = () => {
    setExpandedModules(new Set(modules.map((m) => m.id)));
    setExpandedGroups(new Set(modules.flatMap((m) => m.groups.map((g) => g.id))));
    setTimeout(() => rf.fitView({ duration: 500, padding: 0.05 }), 60);
  };
  const collapseAll = () => {
    setExpandedModules(new Set());
    setExpandedGroups(new Set());
    setTimeout(() => rf.fitView({ duration: 500, padding: 0.1 }), 60);
  };
  const resetView = () => {
    setExpandedModules(new Set(['m01']));
    setExpandedGroups(new Set());
    setVisibleModules(new Set());
    setDifficulties(new Set());
    setQuery('');
    setParams({});
    setTimeout(() => rf.fitView({ nodes: [{ id: 'start' }, { id: 'module:m01' }, { id: 'module:m02' }], duration: 500, maxZoom: 0.95 }), 60);
  };

  const closePanel = () => setParams({});

  const ctx: WorkflowCtx = useMemo(
    () => ({ progress, selectedId: selectedNodeId, highlight, matching, recommended, toggleModule, toggleGroup }),
    [progress, selectedNodeId, highlight, matching, recommended, toggleModule, toggleGroup],
  );

  const selectedTopic = selTopic ? topicById.get(selTopic) : undefined;
  const selectedModule = selModule ? moduleById.get(selModule) : undefined;
  const panelOpen = !!(selectedTopic || selectedModule);
  const nextTopic = recommendedTopics(progress, 1)[0];

  return (
    <div className="flex h-full min-h-0">
      {/* -------- stage sidebar -------- */}
      {sidebar && (
        <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-panel lg:flex">
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <span className="text-[11.5px] font-semibold tracking-wider text-faint uppercase">Learning stages</span>
            <button onClick={() => setSidebar(false)} className="rounded p-1 text-faint hover:text-fg" aria-label="Hide stage list">
              <PanelLeftClose className="size-4" />
            </button>
          </div>
          <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
            <button onClick={() => openTopic(topics[0]?.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-[13px] text-fg-soft hover:bg-panel-2">
              <span className="grid size-7 place-items-center rounded-lg bg-accent-soft text-accent">
                <Flag className="size-3.5" />
              </span>
              Start from zero
            </button>
            {modules.map((m) => {
              const pr = moduleProgress(progress, m.id);
              const active = selModule === m.id || selectedTopic?.moduleId === m.id;
              return (
                <button key={m.id} onClick={() => openModule(m.id)} className={`group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left ${active ? 'bg-panel-3' : 'hover:bg-panel-2'}`}>
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg" style={{ background: `color-mix(in oklab, ${accent(m.color)} 16%, transparent)`, color: accent(m.color) }}>
                    <Icon name={m.icon} className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-fg-soft group-hover:text-fg">
                      <span className="text-faint">{m.number}</span> {m.shortTitle}
                    </span>
                    <span className="mt-1 block h-[3px] overflow-hidden rounded-full bg-panel-3">
                      <span className="block h-full rounded-full" style={{ width: `${pr.pct * 100}%`, background: accent(m.color) }} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* -------- canvas -------- */}
      <div className="relative min-w-0 flex-1">
        {/* toolbar */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start gap-2">
          {!sidebar && (
            <button onClick={() => setSidebar(true)} className="pointer-events-auto hidden size-9 place-items-center rounded-lg border border-line bg-panel shadow-card lg:grid" aria-label="Show stage list">
              <PanelLeftOpen className="size-4" />
            </button>
          )}
          <div className="pointer-events-auto flex h-9 min-w-0 items-center gap-2 rounded-lg border border-line bg-panel px-2.5 shadow-card sm:w-72">
            <Search className="size-4 shrink-0 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matching && matching.size) openTopic([...matching][0]);
              }}
              placeholder="Search the map…"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-fg outline-none placeholder:text-faint"
            />
            {query && (
              <>
                <span className="text-[11px] whitespace-nowrap text-muted">{searchHits?.size ?? 0} hits</span>
                <button onClick={() => setQuery('')} aria-label="Clear search">
                  <X className="size-3.5 text-faint" />
                </button>
              </>
            )}
          </div>
          <button
            onClick={() => setFiltersOpen(!filtersOpen)}
            className={`pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] shadow-card ${difficulties.size || visibleModules.size ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-panel text-fg-soft'}`}
          >
            <Filter className="size-4" /> Filters
            {difficulties.size + visibleModules.size > 0 && <span className="rounded bg-accent px-1 text-[10.5px] text-white">{difficulties.size + visibleModules.size}</span>}
          </button>
          <div className="pointer-events-auto flex h-9 items-center rounded-lg border border-line bg-panel shadow-card">
            <ToolbarToggle on={showConnections} onClick={() => setShowConnections(!showConnections)} icon={<Spline className="size-4" />} label="Connections" title="Highlight prerequisites, related and dependent topics of the selection" />
            <ToolbarToggle on={showModuleLinks} onClick={() => setShowModuleLinks(!showModuleLinks)} icon={<GitFork className="size-4" />} label="Module links" title="Show module dependency links" />
          </div>
          <div className="pointer-events-auto flex h-9 items-center rounded-lg border border-line bg-panel shadow-card">
            <IconBtn onClick={expandAll} title="Expand everything"><ChevronsUpDown className="size-4" /></IconBtn>
            <IconBtn onClick={collapseAll} title="Collapse everything"><ChevronsDownUp className="size-4" /></IconBtn>
            <IconBtn onClick={resetView} title="Reset view"><Maximize2 className="size-4" /></IconBtn>
          </div>

          {filtersOpen && (
            <div className="pointer-events-auto w-full max-w-xl rounded-xl border border-line bg-panel p-3.5 shadow-card">
              <div className="mb-1.5 text-[11.5px] font-semibold tracking-wide text-faint uppercase">Difficulty</div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(DIFFICULTY_META) as Difficulty[]).map((d) => (
                  <Chip key={d} on={difficulties.has(d)} color={accent(DIFFICULTY_META[d].color)} onClick={() => setDifficulties(toggle(difficulties, d))}>
                    {DIFFICULTY_META[d].label}
                  </Chip>
                ))}
              </div>
              <div className="mt-3 mb-1.5 text-[11.5px] font-semibold tracking-wide text-faint uppercase">Show only modules</div>
              <div className="flex flex-wrap gap-1.5">
                {modules.map((m) => (
                  <Chip key={m.id} on={visibleModules.has(m.id)} color={accent(m.color)} onClick={() => setVisibleModules(toggle(visibleModules, m.id))}>
                    {m.number}. {m.shortTitle}
                  </Chip>
                ))}
              </div>
              {(difficulties.size > 0 || visibleModules.size > 0) && (
                <button
                  className="mt-3 text-[12.5px] text-accent underline"
                  onClick={() => {
                    setDifficulties(new Set());
                    setVisibleModules(new Set());
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>

        <WorkflowContext.Provider value={ctx}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodeClick={onNodeClick}
            onPaneClick={() => undefined}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
            minZoom={0.08}
            maxZoom={1.6}
            onlyRenderVisibleElements
            fitView={!initialDeepLink.current}
            fitViewOptions={{ nodes: [{ id: 'start' }, { id: 'module:m01' }, { id: 'module:m02' }], maxZoom: 0.95 }}
          >
            <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="var(--bg-grid)" />
            <Controls position="bottom-left" showInteractive={false}>
              <ControlButton onClick={resetView} title="Reset view">
                <RouteIcon className="size-3.5" />
              </ControlButton>
            </Controls>
            <MiniMap
              position="bottom-right"
              pannable
              zoomable
              nodeColor={(n) => {
                const d = (n as FlowNode).data;
                if (d.kind === 'topic') return progress.topics[d.topic.id] === 'completed' ? '#10b981' : accent(d.module.color);
                if (d.kind === 'module' || d.kind === 'group') return accent(d.module.color);
                return '#6366f1';
              }}
              nodeStrokeWidth={0}
              style={{ width: 170, height: 130, right: panelOpen ? 'min(600px, 46vw)' : undefined }}
            />
          </ReactFlow>
        </WorkflowContext.Provider>

        {/* legend */}
        <div className="pointer-events-none absolute bottom-3 left-14 z-10 hidden flex-wrap gap-x-3 gap-y-1 rounded-lg border border-line bg-panel/90 px-3 py-1.5 text-[11px] text-muted shadow-card backdrop-blur md:flex">
          <LegendItem swatch={<span className="size-2.5 rounded-sm bg-accent" />} text="Module" />
          <LegendItem swatch={<span className="size-2.5 rounded-sm border border-line-strong" />} text="Group" />
          <LegendItem swatch={<span className="size-2.5 rounded-full bg-emerald-500" />} text="Completed" />
          <LegendItem swatch={<span className="size-2.5 rounded-full bg-amber-500" />} text="In progress" />
          <LegendItem swatch={<Sparkles className="size-3 text-accent" />} text="Recommended next" />
          <LegendItem swatch={<span className="size-2.5 rounded-sm border border-dashed border-line-strong" />} text="Prerequisites missing" />
          <LegendItem swatch={<span className="h-0 w-4 border-t-2 border-dashed border-amber-500" />} text="Depends on" />
        </div>

        {/* onboarding */}
        {onboard && !panelOpen && (
          <div className="absolute top-16 left-1/2 z-20 w-[min(92%,500px)] -translate-x-1/2 rounded-2xl border border-line bg-panel p-5 shadow-card">
            <button
              className="absolute top-3 right-3 rounded p-1 text-faint hover:text-fg"
              onClick={() => {
                localStorage.setItem(ONBOARD_KEY, '1');
                setOnboard(false);
              }}
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
            <h2 className="text-[17px] font-semibold text-fg">The whole FastAPI journey on one map</h2>
            <ul className="mt-2.5 space-y-1.5 text-[13.5px] text-fg-soft">
              <li>• <b>Click a module</b> to see what it teaches; the arrow button opens its groups.</li>
              <li>• <b>Click a topic</b> to open its lesson: explanation, animation, code, quiz.</li>
              <li>• Amber dashed lines show <b>which modules build on which</b>. Select a topic to see its prerequisites light up.</li>
              <li>• Your progress is saved in this browser automatically.</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => {
                  localStorage.setItem(ONBOARD_KEY, '1');
                  setOnboard(false);
                  if (nextTopic) openTopic(nextTopic.id);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-[13px] font-medium text-white"
              >
                <Flag className="size-4" /> {nextTopic && progress.topics[nextTopic.id] ? 'Continue learning' : 'Start the first lesson'}
              </button>
              <button
                onClick={() => {
                  localStorage.setItem(ONBOARD_KEY, '1');
                  setOnboard(false);
                }}
                className="rounded-lg border border-line px-3.5 py-2 text-[13px] text-fg-soft"
              >
                Explore the map
              </button>
            </div>
          </div>
        )}

        {/* -------- learning panel -------- */}
        {panelOpen && (
          <aside className="absolute inset-0 z-30 flex flex-col border-l border-line bg-panel shadow-2xl lg:inset-y-0 lg:right-0 lg:left-auto lg:w-[min(600px,46vw)]">
            <div className="flex items-center gap-1 border-b border-line px-3 py-2">
              <button onClick={() => nav(-1)} className="rounded-md px-2 py-1 text-[12.5px] text-muted hover:bg-panel-2 hover:text-fg">← Back</button>
              <div className="flex-1" />
              {selectedTopic && (
                <Link to={`/topics/${selectedTopic.id}`} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12.5px] text-muted hover:bg-panel-2 hover:text-fg">
                  <ExternalLink className="size-3.5" /> Full page
                </Link>
              )}
              {selectedNodeId && (
                <button onClick={() => focusNode(selectedNodeId)} className="rounded-md px-2 py-1 text-[12.5px] text-muted hover:bg-panel-2 hover:text-fg">
                  Locate on map
                </button>
              )}
              <button onClick={closePanel} className="rounded-md p-1.5 text-muted hover:bg-panel-2 hover:text-fg" aria-label="Close panel">
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto" data-scroll-root key={selTopic ?? selModule ?? ''}>
              {selectedTopic && <TopicView key={selectedTopic.id} meta={selectedTopic} onOpenTopic={openTopic} compact />}
              {selectedModule && <ModuleSummary module={selectedModule} onOpenTopic={openTopic} />}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function toggle<T>(s: Set<T>, v: T): Set<T> {
  const n = new Set(s);
  if (n.has(v)) n.delete(v);
  else n.add(v);
  return n;
}

function ToolbarToggle({ on, onClick, icon, label, title }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string; title: string }) {
  return (
    <button onClick={onClick} title={title} aria-pressed={on} className={`inline-flex h-full items-center gap-1.5 px-2.5 text-[12.5px] first:rounded-l-lg last:rounded-r-lg ${on ? 'bg-accent-soft text-accent' : 'text-muted hover:text-fg'}`}>
      {icon}
      <span className="hidden xl:inline">{label}</span>
    </button>
  );
}

function IconBtn({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title} aria-label={title} className="grid h-full w-9 place-items-center text-muted first:rounded-l-lg last:rounded-r-lg hover:bg-panel-2 hover:text-fg">
      {children}
    </button>
  );
}

function Chip({ on, color, onClick, children }: { on: boolean; color: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="rounded-full border px-2.5 py-1 text-[12px] transition" style={{ borderColor: on ? color : 'var(--line)', background: on ? `color-mix(in oklab, ${color} 15%, transparent)` : undefined, color: on ? color : 'var(--muted)' }}>
      {children}
    </button>
  );
}

function LegendItem({ swatch, text }: { swatch: React.ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {swatch}
      {text}
    </span>
  );
}
