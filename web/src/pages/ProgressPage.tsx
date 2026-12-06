import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardCopy, ClipboardPaste, Download, History, PlayCircle, RotateCcw, Trophy, Upload } from 'lucide-react';
import { modules, projects, topicById, topics, topicsOfModule } from '../data/registry';
import { exportProgress, importProgress, moduleProgress, overallProgress, projectProgress, recommendedTopics, resetProgress, statusOf, useProgress } from '../lib/progress';
import { Icon } from '../lib/icons';
import { accent, tint } from '../lib/colors';
import { StatusIcon } from '../components/common/Badges';

export default function ProgressPage() {
  const p = useProgress();
  const overall = overallProgress(p);
  const inProgress = topics.filter((t) => p.topics[t.id] === 'in-progress');
  const last = p.lastVisited?.kind === 'topic' ? topicById.get(p.lastVisited.id) : undefined;
  const next = recommendedTopics(p, 1)[0];
  const quizzes = Object.entries(p.quiz);
  const avgQuiz = quizzes.length ? quizzes.reduce((a, [, s]) => a + s, 0) / quizzes.length : 0;
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasted, setPasted] = useState('');

  // Works where downloads are blocked (e.g. embedded viewers): copy the JSON, paste it on another device.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exportProgress());
      setMsg('Progress copied. On another device, open Progress → Paste progress.');
    } catch {
      setMsg('Copying was blocked by the browser. Use Export progress instead.');
    }
  };

  const download = () => {
    const blob = new Blob([exportProgress()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fastapi-navigator-progress.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-[30px] font-semibold tracking-tight text-fg">Progress tracker</h1>
      <p className="mt-1 text-[14.5px] text-muted">Saved automatically in this browser. To continue on another device, copy or export it here and import it there.</p>

      <div className="mt-6 grid gap-3 md:grid-cols-[1.2fr_1fr_1fr]">
        <div className="flex items-center gap-5 rounded-2xl border border-line bg-panel p-5">
          <Ring pct={overall.pct} />
          <div>
            <div className="text-[13px] text-muted">Overall completion</div>
            <div className="text-[26px] font-semibold text-fg">{overall.done} / {overall.total}</div>
            <div className="text-[13px] text-muted">topics completed · {inProgress.length} in progress</div>
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center gap-1.5 text-[13px] text-muted"><History className="size-4" /> Continue where you stopped</div>
          {last || next ? (
            <Link to={`/topics/${(last && p.topics[last.id] !== 'completed' ? last : next)!.id}`} className="mt-2 flex items-center gap-2 rounded-xl bg-accent px-3.5 py-2.5 text-[14px] font-medium text-white">
              <PlayCircle className="size-4.5 shrink-0" />
              <span className="truncate">{(last && p.topics[last.id] !== 'completed' ? last : next)!.title}</span>
            </Link>
          ) : (
            <p className="mt-2 text-[14px] text-emerald-500">All done 🎉</p>
          )}
        </div>
        <div className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center gap-1.5 text-[13px] text-muted"><Trophy className="size-4" /> Quizzes</div>
          <div className="mt-1 text-[26px] font-semibold text-fg">{quizzes.length}</div>
          <div className="text-[13px] text-muted">taken · average best score {Math.round(avgQuiz * 100)}%</div>
        </div>
      </div>

      <h2 className="mt-10 mb-3 text-[19px] font-semibold text-fg">Modules</h2>
      <div className="space-y-2">
        {modules.map((m) => {
          const mp = moduleProgress(p, m.id);
          const isOpen = open === m.id;
          return (
            <div key={m.id} className="rounded-2xl border border-line bg-panel">
              <button onClick={() => setOpen(isOpen ? null : m.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg" style={{ background: tint(m.color, 15), color: accent(m.color) }}>
                  <Icon name={m.icon} className="size-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-fg">{m.number}. {m.title}</span>
                  <span className="mt-1 flex items-center gap-2">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-3">
                      <span className="block h-full rounded-full" style={{ width: `${mp.pct * 100}%`, background: accent(m.color) }} />
                    </span>
                  </span>
                </span>
                <span className="w-28 text-right text-[12.5px] text-muted tabular-nums">
                  {mp.done}/{mp.total}{mp.started ? ` · ${mp.started} ▶` : ''}
                </span>
                {mp.total > 0 && mp.done === mp.total && <CheckCircle2 className="size-5 text-emerald-500" />}
              </button>
              {isOpen && (
                <div className="grid gap-1 border-t border-line p-3 sm:grid-cols-2">
                  {topicsOfModule(m.id).map((t) => (
                    <Link key={t.id} to={`/topics/${t.id}`} className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-fg-soft hover:bg-panel-2">
                      <StatusIcon status={statusOf(p, t.id)} className="size-4 shrink-0" />
                      <span className="truncate">{t.title}</span>
                      {p.quiz[t.id] !== undefined && <span className="ml-auto text-[11px] text-amber-500">{Math.round(p.quiz[t.id] * 100)}%</span>}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <h2 className="mt-10 mb-3 text-[19px] font-semibold text-fg">Projects</h2>
      <div className="grid gap-2 sm:grid-cols-2">
        {projects.map((x) => {
          const pp = projectProgress(p, x.id);
          return (
            <Link key={x.id} to={`/projects/${x.id}`} className="flex items-center gap-3 rounded-xl border border-line bg-panel px-4 py-3 hover:border-accent">
              <Icon name={x.icon} className="size-4.5 shrink-0" style={{ color: accent(x.color) }} />
              <span className="min-w-0 flex-1 truncate text-[13.5px] text-fg">{x.title}</span>
              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-panel-3">
                <span className="block h-full rounded-full bg-accent" style={{ width: `${pp.pct * 100}%` }} />
              </span>
              <span className="w-12 text-right text-[12px] text-muted tabular-nums">{pp.done}/{pp.total}</span>
            </Link>
          );
        })}
      </div>

      <h2 className="mt-10 mb-3 text-[19px] font-semibold text-fg">Manage progress</h2>
      <div className="flex flex-wrap gap-2">
        <button onClick={download} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3.5 py-2 text-[13px] text-fg">
          <Download className="size-4" /> Export progress
        </button>
        <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3.5 py-2 text-[13px] text-fg">
          <ClipboardCopy className="size-4" /> Copy progress
        </button>
        <button onClick={() => setPasteOpen((o) => !o)} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3.5 py-2 text-[13px] text-fg">
          <ClipboardPaste className="size-4" /> Paste progress
        </button>
        <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3.5 py-2 text-[13px] text-fg">
          <Upload className="size-4" /> Import progress
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              importProgress(await f.text());
              setMsg('Progress imported.');
            } catch (err) {
              setMsg(`Import failed: ${(err as Error).message}`);
            }
            e.target.value = '';
          }}
        />
        {!confirm ? (
          <button onClick={() => setConfirm(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3.5 py-2 text-[13px] text-rose-600 dark:text-rose-400">
            <RotateCcw className="size-4" /> Reset all progress
          </button>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/8 px-3 py-1.5 text-[13px]">
            This deletes every completed topic, quiz score and project step.
            <button
              onClick={() => {
                resetProgress();
                setConfirm(false);
                setMsg('Progress reset.');
              }}
              className="rounded-md bg-rose-600 px-2.5 py-1 text-white"
            >
              Yes, reset
            </button>
            <button onClick={() => setConfirm(false)} className="text-muted">Cancel</button>
          </span>
        )}
      </div>
      {pasteOpen && (
        <form
          className="mt-3 max-w-xl space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              importProgress(pasted);
              setMsg('Progress imported.');
              setPasteOpen(false);
              setPasted('');
            } catch (err) {
              setMsg(`Import failed: ${(err as Error).message}`);
            }
          }}
        >
          <label htmlFor="paste-progress" className="block text-[13px] text-muted">Paste the text you copied with “Copy progress” on another device:</label>
          <textarea id="paste-progress" value={pasted} onChange={(e) => setPasted(e.target.value)} rows={4} className="w-full rounded-lg border border-line bg-panel p-2.5 font-mono text-[16px] text-fg outline-none focus:border-accent sm:text-[12.5px]" />
          <button type="submit" disabled={!pasted.trim()} className="rounded-lg bg-accent px-3.5 py-2 text-[13px] font-medium text-white disabled:opacity-50">Import</button>
        </form>
      )}
      {msg && <p className="mt-2 text-[13px] text-muted">{msg}</p>}
    </div>
  );
}

function Ring({ pct }: { pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg width="84" height="84" viewBox="0 0 84 84" className="shrink-0">
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--panel-3)" strokeWidth="8" />
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 42 42)" style={{ transition: 'stroke-dashoffset 600ms' }} />
      <text x="42" y="47" textAnchor="middle" className="fill-fg text-[16px] font-semibold">
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}
