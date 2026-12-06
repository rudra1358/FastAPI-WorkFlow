import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTopic } from '../../data/registry';
import type { TopicMeta } from '../../types/content';
import { TopicContent, type TopicTab } from './TopicContent';

interface Props {
  meta: TopicMeta;
  onOpenTopic: (id: string) => void;
  compact?: boolean;
  initialTab?: TopicTab;
}

/**
 * Loads a topic's full content on demand (each content file is a separate chunk),
 * showing the title and summary from the index while it downloads.
 */
export function TopicView({ meta, onOpenTopic, compact, initialTab }: Props) {
  const state = useTopic(meta.id);

  if (state.status === 'ready') return <TopicContent key={meta.id} topic={state.value} onOpenTopic={onOpenTopic} compact={compact} initialTab={initialTab} />;

  return (
    <div className={compact ? 'px-5 pt-4' : ''} aria-busy={state.status === 'loading'}>
      <h1 className={`${compact ? 'text-[22px]' : 'text-[30px]'} font-semibold tracking-tight text-fg`}>{meta.title}</h1>
      <p className="mt-1 text-[15px] text-muted">{meta.summary}</p>
      {state.status === 'error' ? (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-rose-500/40 bg-rose-500/8 px-4 py-3 text-[14px] text-fg-soft">
          <AlertTriangle className="size-4.5 text-rose-500" />
          Could not load this lesson ({state.error}). Check your connection.
          <button onClick={() => location.reload()} className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-[13px]">
            <RotateCcw className="size-3.5" /> Retry
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-3" role="status" aria-label="Loading lesson">
          {[92, 100, 76, 88, 60].map((w, i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-panel-3" style={{ width: `${w}%` }} />
          ))}
        </div>
      )}
    </div>
  );
}
