import { CheckCircle2, CircleDashed, Clock, Lock, PlayCircle, Sparkles } from 'lucide-react';
import { accent, DIFFICULTY_META, tint } from '../../lib/colors';
import { isLocked, statusOf, useProgress, type TopicStatus } from '../../lib/progress';
import { topicById } from '../../data/registry';
import type { Difficulty } from '../../types/content';

export function DifficultyBadge({ d }: { d: Difficulty }) {
  const m = DIFFICULTY_META[d];
  return (
    <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[11.5px] font-medium" style={{ color: accent(m.color), background: tint(m.color, 13) }}>
      {m.label}
    </span>
  );
}

export function TimeBadge({ minutes }: { minutes: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-muted">
      <Clock className="size-3.5" />
      {minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60 ? `${minutes % 60}m` : ''}` : `${minutes} min`}
    </span>
  );
}

export function StatusIcon({ status, locked, recommended, className = 'size-4' }: { status: TopicStatus; locked?: boolean; recommended?: boolean; className?: string }) {
  if (status === 'completed') return <CheckCircle2 className={`${className} text-emerald-500`} />;
  if (status === 'in-progress') return <PlayCircle className={`${className} text-amber-500`} />;
  if (recommended) return <Sparkles className={`${className} text-accent`} />;
  if (locked) return <Lock className={`${className} text-faint`} />;
  return <CircleDashed className={`${className} text-faint`} />;
}

export const STATUS_LABEL: Record<TopicStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  completed: 'Completed',
};

/** A clickable pill linking to a topic, showing its status. */
export function TopicChip({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  const p = useProgress();
  const t = topicById.get(id);
  if (!t) return null;
  const st = statusOf(p, id);
  return (
    <button
      onClick={() => onOpen(id)}
      className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1 text-[12.5px] text-fg-soft transition hover:border-accent hover:text-accent"
      title={t.summary}
    >
      <StatusIcon status={st} locked={isLocked(p, t)} className="size-3.5 shrink-0" />
      <span className="truncate">{t.title}</span>
    </button>
  );
}
