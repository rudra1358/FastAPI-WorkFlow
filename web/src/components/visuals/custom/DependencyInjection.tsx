import { motion } from 'framer-motion';
import { CodeBlock } from '../../code/CodeBlock';
import { Prose } from '../../common/Prose';
import { PlayerControls, usePlayer, VisualFrame } from '../Player';

const CODE = `def get_db():                     # yield dependency
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_token(authorization: Annotated[str | None, Header()] = None): ...

def get_current_user(
    token: Annotated[str, Depends(get_token)],
    db: Annotated[Session, Depends(get_db)],
): ...

def common_params(q: str | None = None, skip: int = 0, limit: int = 10): ...

@app.get("/me")
def read_me(
    commons: Annotated[dict, Depends(common_params)],
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
): ...`;

type NodeId = 'route' | 'common' | 'user' | 'token' | 'db';
const NODES: Record<NodeId, { label: string; x: number; y: number; sub: string }> = {
  route: { label: 'read_me()', x: 50, y: 12, sub: 'path operation' },
  common: { label: 'common_params', x: 16, y: 50, sub: 'query: q, skip, limit' },
  user: { label: 'get_current_user', x: 50, y: 50, sub: 'sub-dependency' },
  db: { label: 'get_db', x: 84, y: 50, sub: 'yield → session' },
  token: { label: 'get_token', x: 35, y: 86, sub: 'header: Authorization' },
};
const EDGES: [NodeId, NodeId][] = [
  ['route', 'common'],
  ['route', 'user'],
  ['route', 'db'],
  ['user', 'token'],
  ['user', 'db'],
];

/** The steps mirror the real execution log captured with FastAPI 0.165 (see the module text). */
const STEPS: { active: NodeId[]; done: NodeId[]; text: string; log: string }[] = [
  { active: ['route'], done: [], text: 'A request for `GET /me` arrives. Before calling `read_me`, FastAPI inspects its parameters and builds a **dependency graph**. Nothing has run yet.', log: '' },
  { active: ['common'], done: [], text: 'Dependencies are solved **depth-first, in parameter order**. The first one, `common_params`, has no dependencies of its own; FastAPI fills `q`, `skip`, `limit` from the query string and calls it.', log: 'common_params' },
  { active: ['token'], done: ['common'], text: 'Next is `get_current_user` — but it needs `get_token` and `get_db` first (**sub-dependencies**). `get_token` reads the `Authorization` header.', log: 'get_token' },
  { active: ['db'], done: ['common', 'token'], text: '`get_db` is a **yield dependency**: it runs up to `yield`, hands over the session, and **pauses**. The cleanup code after `yield` will run later.', log: 'get_db: open session' },
  { active: ['user'], done: ['common', 'token', 'db'], text: 'With both inputs ready, `get_current_user(token, db)` runs and returns the user.', log: 'get_current_user' },
  { active: ['db'], done: ['common', 'token', 'user'], text: '`read_me` also asks for `get_db`. It was already called during this request, so FastAPI **re-uses the cached value** — both receive the *same* session. (Opt out with `Depends(get_db, use_cache=False)`.)', log: '(get_db cached — not called again)' },
  { active: ['route'], done: ['common', 'token', 'db', 'user'], text: 'All dependencies are solved. FastAPI finally calls `read_me(commons=..., user=..., db=...)`.', log: 'route' },
  { active: ['db'], done: ['common', 'token', 'user', 'route'], text: 'After the response is produced, FastAPI resumes every yield dependency to run its cleanup (`finally: db.close()`), in reverse order of creation. In FastAPI 0.165 this happens after the middleware stack has finished with the response.', log: 'get_db: close session' },
];

export function DependencyInjectionVisual({ title, caption }: { title: string; caption?: string }) {
  const player = usePlayer(STEPS.length, 3200);
  const s = player.step >= 0 ? STEPS[player.step] : undefined;
  const logLines = STEPS.slice(0, player.step + 1).map((x) => x.log).filter(Boolean);

  return (
    <VisualFrame title={title} caption={caption ?? 'How FastAPI resolves a tree of dependencies for one request.'} controls={<PlayerControls player={player} count={STEPS.length} />}>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="relative h-[260px] rounded-xl border border-line bg-panel-2">
            <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
              {EDGES.map(([a, b]) => {
                const A = NODES[a];
                const B = NODES[b];
                const hot = s && s.active.includes(b) && (s.active.includes(a) || a !== 'route' || true);
                return <line key={a + b} x1={A.x} y1={A.y + 6} x2={B.x} y2={B.y - 6} stroke={hot ? 'var(--accent)' : 'var(--line-strong)'} strokeWidth={hot ? 0.7 : 0.4} vectorEffect="non-scaling-stroke" />;
              })}
            </svg>
            {(Object.keys(NODES) as NodeId[]).map((id) => {
              const n = NODES[id];
              const active = s?.active.includes(id);
              const done = s?.done.includes(id);
              return (
                <motion.div
                  key={id}
                  animate={{ scale: active ? 1.08 : 1 }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border px-2.5 py-1.5 text-center shadow-card ${active ? 'border-accent bg-accent text-white' : done ? 'border-emerald-500/60 bg-emerald-500/12 text-fg' : 'border-line bg-panel text-fg'}`}
                  style={{ left: `${n.x}%`, top: `${n.y}%` }}
                >
                  <div className="font-mono text-[12px] font-semibold">{n.label}</div>
                  <div className={`text-[10.5px] ${active ? 'text-white/80' : 'text-muted'}`}>{n.sub}</div>
                </motion.div>
              );
            })}
          </div>
          <div className="mt-3 rounded-xl border border-line bg-panel-2 p-3.5">
            {s ? <Prose text={s.text} className="text-[14px]" /> : <p className="text-[14px] text-muted">Press <b>Play</b> to watch FastAPI solve the graph.</p>}
          </div>
        </div>
        <div className="space-y-3">
          <CodeBlock code={CODE} language="python" filename="dependencies.py" compact maxHeight={300} />
          <div>
            <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Execution log</div>
            <pre className="min-h-24 rounded-xl border border-line bg-code p-3 font-mono text-[12px] leading-relaxed text-fg-soft">
              {logLines.length ? logLines.map((l, i) => <div key={i}>{l}</div>) : <span className="text-faint">…</span>}
            </pre>
          </div>
        </div>
      </div>
    </VisualFrame>
  );
}
