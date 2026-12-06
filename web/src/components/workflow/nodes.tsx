import { createContext, memo, useContext } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { ChevronDown, ChevronRight, Flag, ListTree } from 'lucide-react';
import { Icon } from '../../lib/icons';
import { accent, DIFFICULTY_META, tint } from '../../lib/colors';
import { isLocked, moduleProgress, statusOf, type ProgressState } from '../../lib/progress';
import { StatusIcon } from '../common/Badges';
import type { FlowNode, GroupNodeData, ModuleNodeData, TopicNodeData } from './layout';

export interface WorkflowCtx {
  progress: ProgressState;
  selectedId: string | null; // node id
  /** node ids to emphasise (selected + its connections / search hits) */
  highlight: Set<string> | null;
  /** topic ids that pass the difficulty/search filter (null = all) */
  matching: Set<string> | null;
  recommended: Set<string>;
  toggleModule: (moduleId: string) => void;
  toggleGroup: (groupId: string) => void;
}

export const WorkflowContext = createContext<WorkflowCtx>(null as unknown as WorkflowCtx);

function Handles() {
  return (
    <>
      <Handle type="target" position={Position.Top} id="t" />
      <Handle type="source" position={Position.Bottom} id="b" />
      <Handle type="source" position={Position.Bottom} id="bl" style={{ left: 18 }} />
      <Handle type="target" position={Position.Left} id="l" />
      <Handle type="source" position={Position.Right} id="r" />
      <Handle type="target" position={Position.Right} id="rt" style={{ top: '70%' }} />
      <Handle type="source" position={Position.Left} id="ls" style={{ top: '70%' }} />
    </>
  );
}

function useFade(id: string, topicId?: string) {
  const ctx = useContext(WorkflowContext);
  const sel = ctx.selectedId === id;
  let dim = false;
  if (ctx.highlight && !ctx.highlight.has(id)) dim = true;
  if (topicId && ctx.matching && !ctx.matching.has(topicId)) dim = true;
  return { ctx, sel, dim };
}

export const StartNode = memo(function StartNode() {
  return (
    <div className="flex h-[56px] w-[280px] items-center gap-3 rounded-full px-4 text-white shadow-card" style={{ background: 'linear-gradient(110deg, #6366f1, #0ea5e9 55%, #14b8a6)' }}>
      <span className="grid size-8 place-items-center rounded-full bg-white/20">
        <Flag className="size-4" />
      </span>
      <div className="leading-tight">
        <div className="text-[13.5px] font-semibold">New to backend? Start here</div>
        <div className="text-[11.5px] opacity-85">No API knowledge needed</div>
      </div>
      <Handles />
    </div>
  );
});

export const ModuleNode = memo(function ModuleNode({ id, data }: NodeProps<FlowNode>) {
  const { module: m, expanded } = data as ModuleNodeData;
  const { ctx, sel, dim } = useFade(id);
  const prog = moduleProgress(ctx.progress, m.id);
  const c = accent(m.color);
  return (
    <div
      className={`relative flex h-[80px] w-[330px] items-center gap-3 rounded-2xl border bg-panel px-3.5 shadow-card transition ${dim ? 'opacity-35' : ''}`}
      style={{ borderColor: sel ? c : `color-mix(in oklab, ${c} 45%, var(--line))`, boxShadow: sel ? `0 0 0 3px ${tint(m.color, 30)}` : undefined, background: `linear-gradient(135deg, ${tint(m.color, 9)}, var(--panel) 60%)` }}
    >
      <span className="absolute -top-2.5 -left-2.5 grid size-6 place-items-center rounded-full text-[11px] font-bold text-white shadow" style={{ background: c }}>
        {m.number}
      </span>
      <span className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: tint(m.color, 18), color: c }}>
        <Icon name={m.icon} className="size-5.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[10.5px] font-semibold tracking-wider uppercase" style={{ color: c }}>
          Module {String(m.number).padStart(2, '0')}
        </div>
        <div className="truncate text-[14px] leading-tight font-semibold text-fg">{m.title}</div>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-panel-3">
            <div className="h-full rounded-full" style={{ width: `${prog.pct * 100}%`, background: c }} />
          </div>
          <span className="text-[10.5px] text-muted tabular-nums">
            {prog.done}/{prog.total}
          </span>
        </div>
      </div>
      <button
        className="nodrag grid size-7 shrink-0 place-items-center rounded-lg border border-line bg-panel-2 text-muted hover:text-fg"
        onClick={(e) => {
          e.stopPropagation();
          ctx.toggleModule(m.id);
        }}
        aria-label={expanded ? 'Collapse module' : 'Expand module'}
        title={expanded ? 'Collapse' : 'Expand groups'}
      >
        {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
      </button>
      <Handles />
    </div>
  );
});

export const GroupNode = memo(function GroupNode({ id, data }: NodeProps<FlowNode>) {
  const { module: m, group: g, count, expanded } = data as GroupNodeData;
  const { ctx, sel, dim } = useFade(id);
  const c = accent(m.color);
  return (
    <div
      className={`flex h-[56px] w-[244px] items-center gap-2.5 rounded-xl border bg-panel px-3 shadow-card transition ${dim ? 'opacity-35' : ''}`}
      style={{ borderColor: sel ? c : `color-mix(in oklab, ${c} 35%, var(--line))` }}
      title={g.description}
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-lg" style={{ background: tint(m.color, 15), color: c }}>
        <ListTree className="size-4" />
      </span>
      <div className="min-w-0 flex-1 text-[13px] leading-tight font-semibold text-fg">
        <div className="line-clamp-2">{g.title}</div>
      </div>
      <button
        className="nodrag inline-flex h-6 shrink-0 items-center gap-0.5 rounded-md border border-line bg-panel-2 px-1.5 text-[11px] text-muted hover:text-fg"
        onClick={(e) => {
          e.stopPropagation();
          ctx.toggleGroup(g.id);
        }}
        aria-label={expanded ? 'Collapse group' : 'Expand group'}
      >
        {expanded ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        {count}
      </button>
      <Handles />
    </div>
  );
});

export const TopicNode = memo(function TopicNode({ id, data }: NodeProps<FlowNode>) {
  const { module: m, topic: t } = data as TopicNodeData;
  const { ctx, sel, dim } = useFade(id, t.id);
  const st = statusOf(ctx.progress, t.id);
  const locked = isLocked(ctx.progress, t);
  const rec = ctx.recommended.has(t.id);
  const c = accent(m.color);
  return (
    <div
      className={`flex h-[46px] w-[232px] items-center gap-2 rounded-lg border px-2.5 transition ${dim ? 'opacity-30' : ''} ${locked && !sel ? 'border-dashed' : ''}`}
      style={{
        borderColor: sel ? c : rec ? 'var(--accent)' : st === 'completed' ? 'color-mix(in oklab, #10b981 45%, var(--line))' : 'var(--line)',
        background: st === 'completed' ? 'color-mix(in oklab, #10b981 7%, var(--panel))' : 'var(--panel)',
        boxShadow: sel ? `0 0 0 3px ${tint(m.color, 30)}` : rec ? '0 0 0 3px color-mix(in oklab, var(--accent) 22%, transparent)' : undefined,
      }}
      title={`${t.title} — ${t.summary}`}
    >
      <StatusIcon status={st} locked={locked} recommended={rec} className="size-4 shrink-0" />
      <span className={`line-clamp-2 flex-1 text-[12.5px] leading-tight ${locked ? 'text-muted' : 'text-fg'}`}>{t.title}</span>
      <span className="size-1.5 shrink-0 rounded-full" style={{ background: accent(DIFFICULTY_META[t.difficulty].color) }} title={DIFFICULTY_META[t.difficulty].label} />
      <Handles />
    </div>
  );
});

export const nodeTypes = { start: StartNode, module: ModuleNode, group: GroupNode, topic: TopicNode };
