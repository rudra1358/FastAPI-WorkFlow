import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { CodeBlock } from '../../code/CodeBlock';
import { Prose } from '../../common/Prose';
import { VisualFrame } from '../Player';

type Seg = { start: number; end: number; kind: 'work' | 'wait' | 'blocked' | 'queued' };
interface Mode {
  id: string;
  label: string;
  code: string;
  rows: Seg[][];
  verdict: string;
  good: boolean;
  explain: string;
}

// Three requests arrive at t=0; each needs ~1 s of waiting (e.g. a DB or HTTP call) or 1 s of CPU work.
const MODES: Mode[] = [
  {
    id: 'async-await',
    label: 'async def + await (non-blocking I/O)',
    code: `@app.get("/report")
async def report():
    data = await db.fetch(...)     # or: await asyncio.sleep(1)
    return data`,
    rows: [0, 1, 2].map((i) => [
      { start: i * 0.04, end: i * 0.04 + 0.04, kind: 'work' as const },
      { start: i * 0.04 + 0.04, end: i * 0.04 + 1.04, kind: 'wait' as const },
      { start: i * 0.04 + 1.04, end: i * 0.04 + 1.08, kind: 'work' as const },
    ]),
    verdict: '≈1 s for all three',
    good: true,
    explain: 'While request 1 is **awaiting** the database, the event loop is free, so it starts request 2 and 3. All three waits overlap. One thread handles many requests — this is where async shines: **I/O-bound** work (databases, HTTP calls, files, LLM APIs).',
  },
  {
    id: 'async-blocking',
    label: 'async def + time.sleep / requests (BLOCKING)',
    code: `@app.get("/report")
async def report():
    time.sleep(1)                  # or requests.get(...)
    return {"ok": True}`,
    rows: [0, 1, 2].map((i) => [
      ...(i > 0 ? [{ start: 0, end: i * 1.0, kind: 'queued' as const }] : []),
      { start: i * 1.0, end: i * 1.0 + 1.0, kind: 'blocked' as const },
    ]),
    verdict: '≈3 s — requests wait in line',
    good: false,
    explain: 'The most common async mistake. `time.sleep` (or `requests`, or a sync DB driver) **does not yield** control. The single event loop is frozen for 1 s, so requests 2 and 3 cannot even start. Inside `async def`, only use awaitable libraries (`asyncio.sleep`, `httpx.AsyncClient`, async DB drivers).',
  },
  {
    id: 'def-threadpool',
    label: 'def + blocking call (threadpool)',
    code: `@app.get("/report")
def report():                      # plain def
    time.sleep(1)                  # blocking is OK here
    return {"ok": True}`,
    rows: [0, 1, 2].map((i) => [
      { start: i * 0.03, end: i * 0.03 + 1.0, kind: 'wait' as const },
    ]),
    verdict: '≈1 s — each request gets a worker thread',
    good: true,
    explain: 'FastAPI runs plain `def` endpoints in a **threadpool** (40 threads by default), so blocking calls don’t freeze the event loop. Waiting releases Python’s GIL, so the waits overlap. Rule: if your library is synchronous, use `def`.',
  },
  {
    id: 'cpu-bound',
    label: 'CPU-heavy work (e.g. model inference loop)',
    code: `@app.get("/heavy")
async def heavy():
    total = sum(i * i for i in range(30_000_000))  # pure CPU
    return {"total": total}`,
    rows: [0, 1, 2].map((i) => [
      ...(i > 0 ? [{ start: 0, end: i * 1.0, kind: 'queued' as const }] : []),
      { start: i * 1.0, end: i * 1.0 + 1.0, kind: 'blocked' as const },
    ]),
    verdict: '≈3 s — async cannot speed up computation',
    good: false,
    explain: 'There is nothing to *wait* for, so there is nothing to overlap. In `async def` the loop is blocked; in `def` the threads compete for Python’s **GIL** and still take ≈3 s total. For CPU-bound work, use multiple worker **processes** (`--workers`), a `ProcessPoolExecutor`, or a task queue (Celery/RQ) with separate workers. Libraries like NumPy/scikit-learn release the GIL in parts of their C code, which can help a little.',
  },
];

const TOTAL = 3.2;
const COLORS: Record<Seg['kind'], string> = {
  work: '#6366f1',
  wait: '#10b981',
  blocked: '#f43f5e',
  queued: 'var(--panel-3)',
};

export function SyncVsAsyncVisual({ title, caption }: { title: string; caption?: string }) {
  const [modeId, setModeId] = useState(MODES[0].id);
  const mode = MODES.find((m) => m.id === modeId)!;
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const raf = useRef<number>(0);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT((x) => {
        const nx = x + dt * 0.8;
        if (nx >= TOTAL) {
          setPlaying(false);
          return TOTAL;
        }
        return nx;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);

  useEffect(() => {
    setT(0);
    setPlaying(true);
  }, [modeId]);

  const finished = mode.rows.map((r) => Math.max(...r.map((s) => s.end)));
  const pct = (x: number) => `${(x / TOTAL) * 100}%`;

  return (
    <VisualFrame
      title={title}
      caption={caption ?? 'Three requests arrive at the same moment. Each needs about one second. Pick a style of endpoint and watch the timeline.'}
      controls={
        <div className="flex gap-1.5">
          <button className="grid size-8 place-items-center rounded-lg border border-line bg-panel hover:bg-panel-3" onClick={() => { setT(0); setPlaying(true); }} aria-label="Restart">
            <RotateCcw className="size-4" />
          </button>
          <button className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-[13px] text-white" onClick={() => { if (t >= TOTAL) setT(0); setPlaying(!playing); }}>
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />} {playing ? 'Pause' : 'Play'}
          </button>
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap gap-1.5">
        {MODES.map((m) => (
          <button key={m.id} onClick={() => setModeId(m.id)} className={`rounded-lg border px-2.5 py-1.5 text-left text-[12.5px] ${m.id === modeId ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:text-fg'}`}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="relative space-y-2.5 rounded-xl border border-line bg-panel-2 p-3 pt-6">
            {/* time axis */}
            <div className="absolute top-1.5 right-3 left-[84px] flex justify-between text-[10px] text-faint">
              {[0, 1, 2, 3].map((s) => (
                <span key={s} style={{ position: 'absolute', left: pct(s) }}>{s}s</span>
              ))}
            </div>
            {mode.rows.map((row, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-[72px] shrink-0 font-mono text-[11.5px] text-muted">request {i + 1}</span>
                <div className="relative h-7 flex-1 overflow-hidden rounded-md bg-panel">
                  {row.map((s, j) => {
                    const visibleEnd = Math.min(s.end, t);
                    if (visibleEnd <= s.start) return null;
                    return (
                      <div
                        key={j}
                        className="absolute top-0 bottom-0 rounded-sm"
                        style={{ left: pct(s.start), width: pct(visibleEnd - s.start), background: COLORS[s.kind], opacity: s.kind === 'queued' ? 1 : 0.85, backgroundImage: s.kind === 'queued' ? 'repeating-linear-gradient(45deg, transparent 0 4px, var(--line) 4px 6px)' : undefined }}
                      />
                    );
                  })}
                  {t >= finished[i] && (
                    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute top-1/2 -translate-y-1/2 pl-1 text-[11px] font-semibold text-fg" style={{ left: pct(finished[i]) }}>
                      ✓ {finished[i].toFixed(1)}s
                    </motion.span>
                  )}
                </div>
              </div>
            ))}
            <div className="pointer-events-none absolute top-5 bottom-2 w-px bg-accent" style={{ left: `calc(84px + (100% - 96px) * ${t / TOTAL})` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-[11.5px] text-muted">
            <Legend color={COLORS.wait} text="waiting on I/O (event loop / thread free)" />
            <Legend color={COLORS.work} text="Python code running" />
            <Legend color={COLORS.blocked} text="blocking — nothing else can run" />
            <Legend color="var(--line-strong)" text="queued, not started" />
          </div>
          <div className={`mt-3 rounded-lg px-3 py-2 text-[13px] font-semibold ${mode.good ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'}`}>
            Total time for 3 requests: {mode.verdict}
          </div>
        </div>
        <div className="space-y-3">
          <CodeBlock code={mode.code} language="python" filename="main.py" compact />
          <Prose text={mode.explain} className="text-[14px]" />
          <p className="text-[12px] text-faint">Timeline is idealised for clarity (real overhead adds a few ms). The Async module contains a real measured experiment.</p>
        </div>
      </div>
    </VisualFrame>
  );
}

function Legend({ color, text }: { color: string; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block size-2.5 rounded-sm" style={{ background: color }} />
      {text}
    </span>
  );
}
