import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDownToLine, ArrowUpFromLine, ChevronRight } from 'lucide-react';
import { APP_TYPES, COMPONENTS, LINKS, type AppType } from '../data/visuals/mlArchitecture';
import { Icon } from '../lib/icons';
import { Prose } from '../components/common/Prose';
import { CodeBlock } from '../components/code/CodeBlock';
import { VisualRenderer } from '../components/visuals/VisualRenderer';

const LAYER = {
  build: { label: 'A · Build (offline)', color: '#f59e0b' },
  serve: { label: 'B · Serve (online, FastAPI)', color: '#10b981' },
  operate: { label: 'C · Operate', color: '#8b5cf6' },
} as const;

const COLS = 5;
const ROWS = 4;
const cx = (c: number) => ((c + 0.5) / COLS) * 100;
const cy = (r: number) => ((r + 0.5) / ROWS) * 100;

export default function MLArchitecturePage() {
  const [app, setApp] = useState<AppType>('classical');
  const [sel, setSel] = useState('fastapi');
  const comp = COMPONENTS.find((c) => c.id === sel)!;
  const used = (id: string) => COMPONENTS.find((c) => c.id === id)!.usedBy.includes(app);
  const appInfo = APP_TYPES.find((a) => a.id === app)!;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav className="mb-3 flex items-center gap-1 text-[12.5px] text-muted">
        <Link to="/modules/m18" className="hover:text-fg">Module 18 · ML & AI</Link>
        <ChevronRight className="size-3.5" /> <span>Architecture explorer</span>
      </nav>
      <h1 className="text-[30px] font-semibold tracking-tight text-fg">ML deployment architecture explorer</h1>
      <p className="mt-1 max-w-3xl text-[14.5px] text-muted">
        Pick an application type to highlight the components it uses, then click any component to see what it does, why it is needed, how it is implemented and what goes in and out.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {APP_TYPES.map((a) => (
          <button key={a.id} onClick={() => setApp(a.id)} className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-medium ${app === a.id ? 'border-accent bg-accent text-white' : 'border-line bg-panel text-fg-soft hover:text-fg'}`}>
            <Icon name={a.icon} className="size-4" /> {a.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[14px] text-fg-soft">{appInfo.blurb}</p>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-panel p-3">
        <div className="relative h-[430px] min-w-[760px]">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {LINKS.map(([a, b]) => {
              const A = COMPONENTS.find((c) => c.id === a)!;
              const B = COMPONENTS.find((c) => c.id === b)!;
              const on = used(a) && used(b);
              const hot = on && (sel === a || sel === b);
              return (
                <line key={a + b} x1={cx(A.col)} y1={cy(A.row)} x2={cx(B.col)} y2={cy(B.row)} stroke={hot ? 'var(--accent)' : on ? 'var(--line-strong)' : 'var(--line)'} strokeWidth={hot ? 2 : 1.2} strokeDasharray={on ? undefined : '3 4'} vectorEffect="non-scaling-stroke" opacity={on ? 1 : 0.4} className={hot ? 'flow-dash' : undefined} />
              );
            })}
          </svg>
          {COMPONENTS.map((c) => {
            const on = c.usedBy.includes(app);
            const isSel = sel === c.id;
            const L = LAYER[c.layer];
            return (
              <motion.button
                key={c.id}
                onClick={() => setSel(c.id)}
                animate={{ opacity: on ? 1 : 0.32, scale: isSel ? 1.06 : 1 }}
                className="absolute flex w-[132px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-xl border-2 bg-panel px-2 py-2 text-center shadow-card"
                style={{ left: `${cx(c.col)}%`, top: `${cy(c.row)}%`, borderColor: isSel ? 'var(--accent)' : on ? L.color : 'var(--line)' }}
                title={on ? c.label : `${c.label} — not used by ${appInfo.label}`}
              >
                <Icon name={c.icon} className="size-4.5" style={{ color: on ? L.color : 'var(--faint)' }} />
                <span className="text-[12px] leading-tight font-medium text-fg">{c.label}</span>
              </motion.button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 px-1 text-[11.5px] text-muted">
          {Object.values(LAYER).map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm border-2" style={{ borderColor: l.color }} /> {l.label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 opacity-60">faded = not used by this application type</span>
        </div>
      </div>

      <motion.div key={sel + app} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl border border-line bg-panel p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl" style={{ background: `color-mix(in oklab, ${LAYER[comp.layer].color} 15%, transparent)`, color: LAYER[comp.layer].color }}>
            <Icon name={comp.icon} className="size-5" />
          </span>
          <div>
            <div className="text-[12px] font-semibold" style={{ color: LAYER[comp.layer].color }}>{LAYER[comp.layer].label}</div>
            <h2 className="text-[20px] font-semibold text-fg">{comp.label}</h2>
          </div>
          {!comp.usedBy.includes(app) && <span className="rounded-full bg-panel-3 px-2.5 py-1 text-[12px] text-muted">Not used by {appInfo.label}</span>}
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <Block title="What it is" text={comp.what} />
            <Block title="Why it is needed" text={comp.why} />
            <Block title="How it works" text={comp.how} />
            {comp.variants?.[app] && (
              <div className="rounded-xl border border-accent/30 bg-accent-soft p-3.5">
                <div className="mb-1 text-[12.5px] font-semibold text-accent">For a {appInfo.label}</div>
                <Prose text={comp.variants[app]} className="text-[14px]" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-panel-2 p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11.5px] font-semibold tracking-wide text-faint uppercase"><ArrowDownToLine className="size-3.5" /> Input</div>
                <div className="text-[13.5px] text-fg-soft">{comp.input}</div>
              </div>
              <div className="rounded-xl bg-panel-2 p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11.5px] font-semibold tracking-wide text-faint uppercase"><ArrowUpFromLine className="size-3.5" /> Output</div>
                <div className="text-[13.5px] text-fg-soft">{comp.output}</div>
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {comp.code && (
              <div>
                <div className="mb-1.5 text-[12px] font-semibold tracking-wide text-faint uppercase">Implementation</div>
                <CodeBlock code={comp.code.code} language={comp.code.language} />
                {comp.code.note && <p className="mt-1 text-[12px] text-faint">{comp.code.note}</p>}
              </div>
            )}
            <Block title="Real-world example" text={comp.realWorld} />
            <div>
              <div className="mb-1.5 text-[12px] font-semibold tracking-wide text-faint uppercase">Connected components</div>
              <div className="flex flex-wrap gap-1.5">
                {comp.related.map((r) => {
                  const rc = COMPONENTS.find((c) => c.id === r);
                  return rc ? (
                    <button key={r} onClick={() => setSel(r)} className="rounded-full border border-line px-2.5 py-1 text-[12.5px] text-fg-soft hover:border-accent hover:text-accent">
                      {rc.label}
                    </button>
                  ) : null;
                })}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <section className="mt-10">
        <h2 className="mb-1 text-[19px] font-semibold text-fg">Three separate responsibilities</h2>
        <p className="mb-3 text-[14px] text-muted">Building, serving and operating a model are connected but different jobs. FastAPI is the serving layer — not a replacement for training or MLOps.</p>
        <VisualRenderer spec={{ type: 'custom', component: 'ml-three-layers', title: 'Build → Serve → Operate' }} />
      </section>
      <section className="mt-8">
        <VisualRenderer spec={{ type: 'custom', component: 'mlops-lifecycle', title: 'Where FastAPI sits in the MLOps lifecycle' }} />
      </section>
    </div>
  );
}

function Block({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <div className="mb-1 text-[12px] font-semibold tracking-wide text-faint uppercase">{title}</div>
      <Prose text={text} className="text-[14.5px]" />
    </div>
  );
}
