import { motion } from 'framer-motion';
import { CodeBlock } from '../../code/CodeBlock';
import { Prose } from '../../common/Prose';
import { PlayerControls, usePlayer, VisualFrame } from '../Player';

const LAYERS = [
  { id: 'err', label: 'ServerErrorMiddleware', note: 'added by Starlette (outermost)', color: '#f43f5e' },
  { id: 'cors', label: 'CORSMiddleware', note: 'app.add_middleware(...) — added last', color: '#0ea5e9' },
  { id: 'timing', label: 'TimingMiddleware', note: 'added second', color: '#8b5cf6' },
  { id: 'log', label: 'LoggingMiddleware', note: 'added first', color: '#10b981' },
  { id: 'exc', label: 'ExceptionMiddleware', note: 'HTTPException handlers', color: '#f59e0b' },
];

const CODE = `app = FastAPI()

app.add_middleware(LoggingMiddleware)    # added 1st → runs 3rd
app.add_middleware(TimingMiddleware)     # added 2nd → runs 2nd
app.add_middleware(CORSMiddleware,       # added 3rd → runs 1st
                   allow_origins=["https://myapp.com"])

@app.get("/items")
def list_items(): ...`;

/** depth = how many layers the request is inside (0 = outside, LAYERS.length = at the route). */
const STEPS: { depth: number; dir: 'in' | 'out' | 'route'; text: string }[] = [
  { depth: 0, dir: 'in', text: 'Uvicorn hands the request to the app. Middleware wraps the app like the layers of an onion: the request must pass through **every layer on the way in** and the response through **every layer on the way out**.' },
  { depth: 1, dir: 'in', text: '`ServerErrorMiddleware` (always outermost) wraps everything so that any unhandled exception becomes a 500 response. (FastAPI 0.165 also adds two small internal layers right inside it — telemetry and a request-body size limit — omitted here for clarity.)' },
  { depth: 2, dir: 'in', text: '`CORSMiddleware` runs first among yours because it was added **last**. `add_middleware` puts each new middleware on the *outside*. For a preflight `OPTIONS` request it would answer right here, without reaching the route.' },
  { depth: 3, dir: 'in', text: '`TimingMiddleware` records `start = time.perf_counter()` and calls `await call_next(request)`.' },
  { depth: 4, dir: 'in', text: '`LoggingMiddleware` (added first → innermost of yours) logs “→ GET /items”.' },
  { depth: 5, dir: 'in', text: '`ExceptionMiddleware` converts `HTTPException`s raised in routes into JSON responses. Then the router finds the route.' },
  { depth: 5, dir: 'route', text: 'Your route function runs and returns data. A response object is created.' },
  { depth: 4, dir: 'out', text: 'The response travels back out. `LoggingMiddleware` logs “← 200 GET /items”.' },
  { depth: 3, dir: 'out', text: '`TimingMiddleware` computes the elapsed time and adds a header: `X-Process-Time: 0.0021`.' },
  { depth: 2, dir: 'out', text: '`CORSMiddleware` adds `access-control-allow-origin` so the browser lets the frontend read the response.' },
  { depth: 0, dir: 'out', text: 'The response leaves the app. Order rule to remember: **the last middleware you add is the first to see the request and the last to see the response.**' },
];

export function MiddlewareOnionVisual({ title, caption }: { title: string; caption?: string }) {
  const player = usePlayer(STEPS.length, 2400);
  const s = player.step >= 0 ? STEPS[player.step] : undefined;

  return (
    <VisualFrame title={title} caption={caption ?? 'Request in, response out — through every middleware layer.'} controls={<PlayerControls player={player} count={STEPS.length} />}>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="relative mx-auto aspect-square w-full max-w-[380px]">
          {LAYERS.map((l, i) => {
            const inset = i * 9;
            const active = s && s.depth === i + 1 && s.dir !== 'route';
            return (
              <motion.div
                key={l.id}
                className="absolute rounded-full border-2"
                animate={{ opacity: s && s.depth > i ? 1 : 0.55 }}
                style={{
                  inset: `${inset}%`,
                  borderColor: l.color,
                  background: `color-mix(in oklab, ${l.color} ${active ? 22 : 6}%, transparent)`,
                }}
              >
                <div className="absolute top-[2.5%] left-1/2 -translate-x-1/2 text-center text-[10.5px] leading-tight font-semibold whitespace-nowrap" style={{ color: l.color }}>
                  {l.label}
                </div>
              </motion.div>
            );
          })}
          <motion.div
            animate={{ scale: s?.dir === 'route' ? 1.15 : 1 }}
            className={`absolute grid place-items-center rounded-full border-2 text-center font-mono text-[12px] font-semibold ${s?.dir === 'route' ? 'border-accent bg-accent text-white' : 'border-line-strong bg-panel text-fg'}`}
            style={{ inset: '42%' }}
          >
            route
          </motion.div>
          {s && (
            <motion.div
              className={`absolute left-1/2 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white ${s.dir === 'out' ? 'bg-emerald-500' : 'bg-accent'}`}
              animate={{ top: `${Math.min(s.depth, 5) * 9 + 4}%`, x: '-50%' }}
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
            >
              {s.dir === 'out' ? 'response ↑' : s.dir === 'route' ? 'handling' : 'request ↓'}
            </motion.div>
          )}
        </div>
        <div className="space-y-3">
          <CodeBlock code={CODE} language="python" filename="main.py" compact />
          <div className="rounded-xl border border-line bg-panel-2 p-3.5">
            {s ? <Prose text={s.text} className="text-[14px]" /> : <p className="text-[14px] text-muted">Press <b>Play</b> to send a request through the stack.</p>}
          </div>
        </div>
      </div>
    </VisualFrame>
  );
}
