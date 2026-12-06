import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Code2, CornerDownLeft, FolderKanban, Layers, Search } from 'lucide-react';
import { ensureSearchIndex, searchAll, useSearchReady, type SearchResult } from '../../lib/search';
import { moduleById } from '../../data/registry';
import { DifficultyBadge } from '../common/Badges';

const SUGGESTIONS = ['what is an api', 'path parameters', 'pydantic validator', 'jwt', 'Depends', 'sqlalchemy session', 'async', 'docker', 'predict endpoint', 'lifespan', 'CORS', 'pytest'];

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const nav = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const fullText = useSearchReady(); // re-run the search when the full-text data arrives
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fullText is a deliberate re-run signal
  const results = useMemo(() => searchAll(q), [q, fullText]);

  useEffect(() => {
    if (open) ensureSearchIndex();
    else {
      // Reset on close (not on open) so characters typed right after Ctrl+K are never lost.
      setQ('');
      setActive(0);
    }
  }, [open]);
  useEffect(() => setActive(0), [q]);

  if (!open) return null;

  const go = (r: SearchResult) => {
    onClose();
    if (r.kind === 'topic') nav(`/topics/${r.item.id}`);
    else if (r.kind === 'example') nav(`/topics/${r.item.id}?tab=code`);
    else if (r.kind === 'module') nav(`/modules/${r.item.id}`);
    else nav(`/projects/${r.item.id}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[10vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-panel shadow-2xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Search">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 text-faint" />
          <input
            ref={inputRef}
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter' && results[active]) go(results[active]);
            }}
            placeholder="Search concepts, HTTP methods, databases, auth, code examples, projects…"
            className="h-14 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-faint"
          />
          <kbd className="rounded border border-line px-1.5 font-mono text-[11px] text-faint">Esc</kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {!q && (
            <div className="p-3">
              <div className="mb-2 text-[11.5px] font-semibold tracking-wide text-faint uppercase">Try</div>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => setQ(s)} className="rounded-full border border-line px-2.5 py-1 text-[12.5px] text-muted hover:border-accent hover:text-accent">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {q && results.length === 0 && <p className="p-6 text-center text-[14px] text-muted">No results for “{q}”. Try a simpler word.</p>}
          {results.map((r, i) => {
            const icon = r.kind === 'topic' ? <BookOpen className="size-4" /> : r.kind === 'module' ? <Layers className="size-4" /> : r.kind === 'project' ? <FolderKanban className="size-4" /> : <Code2 className="size-4" />;
            const title = r.kind === 'example' ? r.exampleTitle : r.item.title;
            const sub =
              r.kind === 'topic'
                ? `${moduleById.get(r.item.moduleId)?.shortTitle ?? ''} · ${r.item.summary}`
                : r.kind === 'example'
                  ? `Code example in “${r.item.title}”`
                  : r.kind === 'module'
                    ? `Module ${r.item.number} · ${r.item.tagline}`
                    : `Project · ${r.item.summary}`;
            return (
              <button
                key={`${r.kind}-${r.item.id}-${i}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r)}
                data-search-result
                className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left ${i === active ? 'bg-panel-3' : ''}`}
              >
                <span className="mt-0.5 text-muted">{icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[14px] font-medium text-fg">
                    {title}
                    {r.kind === 'topic' && <DifficultyBadge d={r.item.difficulty} />}
                  </span>
                  <span className="block truncate text-[12.5px] text-muted">{sub}</span>
                </span>
                {i === active && <CornerDownLeft className="mt-1 size-4 text-faint" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
