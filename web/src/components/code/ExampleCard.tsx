import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Footprints, Lightbulb, Loader2, Play, Send, SquareTerminal, TerminalSquare } from 'lucide-react';
import { CodeBlock, parseLines } from './CodeBlock';
import { Prose } from '../common/Prose';
import { runPython, type RunResult } from '../../lib/pyodide';
import type { CodeExample } from '../../types/content';
import { session } from '../../lib/storage';

/** Store code for the playground page, then navigate there. */
export function openInPlayground(nav: ReturnType<typeof useNavigate>, code: string, title?: string) {
  session.set('fwn.playground.incoming', JSON.stringify({ code, title }));
  nav('/playground');
}

export function isFastApiApp(code: string) {
  return /FastAPI\s*\(/.test(code) && /^\s*app\s*=/m.test(code);
}

type Mode = 'none' | 'explain' | 'steps';

export function ExampleCard({ ex }: { ex: CodeExample }) {
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>('none');
  const [lineIdx, setLineIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [run, setRun] = useState<RunResult | null>(null);
  const [runMsg, setRunMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const explanations = ex.lineByLine ?? [];
  const current = mode === 'explain' ? explanations[lineIdx] : undefined;
  const highlight = current ? parseLines(current.lines) : undefined;

  const doRun = async () => {
    setBusy(true);
    setRun(null);
    setRunMsg('Starting Python…');
    try {
      const r = await runPython(ex.code, ex.packages ?? [], (m) => setRunMsg(m));
      setRun(r);
    } catch (e) {
      setRun({ stdout: '', stderr: '', error: String((e as Error).message ?? e), ms: 0 });
    } finally {
      setBusy(false);
      setRunMsg(null);
    }
  };

  const canPlayground = ex.language === 'python';
  const fastapi = canPlayground && isFastApiApp(ex.code);

  const btn = 'inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] text-muted hover:bg-panel-3 hover:text-fg';
  const btnOn = 'bg-accent-soft text-accent hover:bg-accent-soft hover:text-accent';

  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-[15px] font-semibold text-fg">{ex.title}</h4>
        {ex.description && <Prose text={ex.description} className="mt-1 text-[14px]" />}
      </div>

      <CodeBlock
        code={ex.code}
        language={ex.language}
        filename={ex.filename}
        highlight={highlight}
        onLineClick={
          mode === 'explain'
            ? (n) => {
                const i = explanations.findIndex((e) => parseLines(e.lines).has(n));
                if (i >= 0) setLineIdx(i);
              }
            : undefined
        }
        headerRight={
          <>
            {explanations.length > 0 && (
              <button className={`${btn} ${mode === 'explain' ? btnOn : ''}`} onClick={() => setMode(mode === 'explain' ? 'none' : 'explain')} title="Explain the code line by line">
                <Lightbulb className="size-3.5" />
                <span className="hidden sm:inline">Explain</span>
              </button>
            )}
            {ex.executionSteps && ex.executionSteps.length > 0 && (
              <button className={`${btn} ${mode === 'steps' ? btnOn : ''}`} onClick={() => setMode(mode === 'steps' ? 'none' : 'steps')} title="Step through what happens at runtime">
                <Footprints className="size-3.5" />
                <span className="hidden sm:inline">Steps</span>
              </button>
            )}
            {ex.runnable && (
              <button className={`${btn} text-emerald-600 dark:text-emerald-400`} onClick={doRun} disabled={busy} title="Run this code in your browser (Pyodide)">
                {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
                <span className="hidden sm:inline">Run</span>
              </button>
            )}
            {canPlayground && (
              <button className={btn} onClick={() => openInPlayground(nav, ex.code, ex.title)} title={fastapi ? 'Open in the playground and send real requests to this app' : 'Open in the playground to edit and run'}>
                <SquareTerminal className="size-3.5" />
                <span className="hidden sm:inline">{fastapi ? 'Try API' : 'Edit'}</span>
              </button>
            )}
          </>
        }
      />

      {mode === 'explain' && current && (
        <div className="rounded-xl border border-accent/30 bg-accent-soft/60 p-3.5">
          <div className="mb-1.5 flex items-center gap-2 text-[12px] font-medium text-accent">
            <Lightbulb className="size-3.5" />
            Line {current.lines} · {lineIdx + 1} / {explanations.length}
            <span className="ml-auto flex gap-1">
              <button className="rounded p-1 hover:bg-accent/15 disabled:opacity-40" disabled={lineIdx === 0} onClick={() => setLineIdx(lineIdx - 1)} aria-label="Previous line">
                <ChevronLeft className="size-4" />
              </button>
              <button className="rounded p-1 hover:bg-accent/15 disabled:opacity-40" disabled={lineIdx >= explanations.length - 1} onClick={() => setLineIdx(lineIdx + 1)} aria-label="Next line">
                <ChevronRight className="size-4" />
              </button>
            </span>
          </div>
          <Prose text={current.text} className="text-[14px]" />
          <p className="mt-2 text-[11.5px] text-muted">Tip: click any highlighted line in the code to jump to its explanation.</p>
        </div>
      )}

      {mode === 'steps' && ex.executionSteps && (
        <div className="rounded-xl border border-line bg-panel-2 p-3.5">
          <div className="mb-2 flex items-center gap-2 text-[12px] font-medium text-muted">
            <Footprints className="size-3.5" /> What happens when this runs · step {stepIdx + 1} of {ex.executionSteps.length}
            <span className="ml-auto flex gap-1">
              <button className="rounded p-1 hover:bg-panel-3 disabled:opacity-40" disabled={stepIdx === 0} onClick={() => setStepIdx(stepIdx - 1)} aria-label="Previous step">
                <ChevronLeft className="size-4" />
              </button>
              <button className="rounded p-1 hover:bg-panel-3 disabled:opacity-40" disabled={stepIdx >= ex.executionSteps.length - 1} onClick={() => setStepIdx(stepIdx + 1)} aria-label="Next step">
                <ChevronRight className="size-4" />
              </button>
            </span>
          </div>
          <ol className="space-y-1.5">
            {ex.executionSteps.map((s, i) => (
              <li
                key={i}
                onClick={() => setStepIdx(i)}
                className={`flex cursor-pointer gap-2.5 rounded-lg px-2 py-1.5 text-[14px] transition ${i === stepIdx ? 'bg-panel text-fg shadow-card' : i < stepIdx ? 'text-muted' : 'text-faint'}`}
              >
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${i <= stepIdx ? 'bg-accent text-white' : 'bg-panel-3 text-muted'}`}>{i + 1}</span>
                <Prose text={s} className="text-[14px]" />
              </li>
            ))}
          </ol>
        </div>
      )}

      {ex.run && (
        <div className="flex items-center gap-2 text-[13px] text-muted">
          <TerminalSquare className="size-4 shrink-0" />
          Run with <code className="rounded border border-line bg-panel-3 px-1.5 py-0.5 font-mono text-[12px] text-fg">{ex.run}</code>
        </div>
      )}

      {ex.request && (
        <div>
          <Label icon={<Send className="size-3.5" />} text="Example request" />
          <CodeBlock code={ex.request} language={guessLang(ex.request)} showHeader={false} compact />
        </div>
      )}

      {(busy || run) && (
        <div>
          <Label icon={<Play className="size-3.5" />} text={busy ? 'Running in your browser…' : `Output from your browser · ${run!.ms.toFixed(0)} ms`} live />
          <pre className="max-h-80 overflow-auto rounded-xl border border-emerald-500/30 bg-code p-3 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap text-fg-soft">
            {busy ? runMsg : (run!.stdout || '') + (run!.stderr ? run!.stderr : '')}
            {run?.error && <span className="text-rose-500">{run.error}</span>}
            {run && !run.stdout && !run.stderr && !run.error && <span className="text-faint">(no output)</span>}
          </pre>
        </div>
      )}

      {ex.output && (
        <div>
          <Label icon={<ArrowRight className="size-3.5" />} text="Expected output" />
          <CodeBlock code={ex.output} language={guessLang(ex.output)} showHeader={false} compact />
          {ex.outputNote && <p className="mt-1.5 text-[12px] text-faint">{ex.outputNote}</p>}
        </div>
      )}
    </div>
  );
}

function Label({ icon, text, live }: { icon: React.ReactNode; text: string; live?: boolean }) {
  return (
    <div className={`mb-1.5 flex items-center gap-1.5 text-[12px] font-medium tracking-wide uppercase ${live ? 'text-emerald-600 dark:text-emerald-400' : 'text-faint'}`}>
      {icon}
      {text}
    </div>
  );
}

function guessLang(s: string) {
  const t = s.trim();
  if (/^(GET|POST|PUT|PATCH|DELETE|HTTP\/)/.test(t)) return 'http' as const;
  if (/^[[{]/.test(t)) return 'json' as const;
  if (/^(\$|>|PS |curl )/.test(t)) return 'bash' as const;
  return 'text' as const;
}
