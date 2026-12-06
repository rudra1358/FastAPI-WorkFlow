import { motion, AnimatePresence } from 'framer-motion';
import { Icon } from '../../lib/icons';
import { accent, tint } from '../../lib/colors';
import { Prose } from '../common/Prose';
import { PlayerControls, usePlayer, VisualFrame } from './Player';
import type { SequenceVisual as Spec } from '../../types/content';

const ROW = 46;

/**
 * Animated sequence diagram. Actors are columns ("lifelines"); each step is a message
 * drawn as an arrow from one lifeline to another, revealed one at a time with a moving packet.
 */
export function SequenceVisual({ spec }: { spec: Spec }) {
  const player = usePlayer(spec.steps.length, 3000);
  const n = spec.actors.length;
  const colX = (id: string) => {
    const i = spec.actors.findIndex((a) => a.id === id);
    return ((Math.max(0, i) + 0.5) / n) * 100;
  };
  const current = player.step >= 0 ? spec.steps[player.step] : undefined;
  const height = spec.steps.length * ROW + 16;

  return (
    <VisualFrame title={spec.title} caption={spec.caption} controls={<PlayerControls player={player} count={spec.steps.length} />}>
      <div className="overflow-x-auto">
        <div style={{ minWidth: Math.max(n * 120, 360) }}>
          {/* actors */}
          <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {spec.actors.map((a) => {
              const active = current && (current.from === a.id || current.to === a.id);
              return (
                <div key={a.id} className="flex flex-col items-center px-1">
                  <motion.div
                    animate={{ scale: active ? 1.08 : 1 }}
                    className="grid size-10 place-items-center rounded-xl border"
                    style={{ borderColor: active ? accent(a.color) : 'var(--line)', background: tint(a.color, active ? 22 : 10), color: accent(a.color) }}
                  >
                    <Icon name={a.icon ?? 'Box'} className="size-5" />
                  </motion.div>
                  <div className="mt-1.5 text-center text-[12px] leading-tight font-medium text-fg-soft">{a.label}</div>
                </div>
              );
            })}
          </div>

          {/* lifelines + messages */}
          <svg className="mt-2 block w-full" style={{ height }} preserveAspectRatio="none">
            <defs>
              <marker id="seq-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
              </marker>
              <marker id="seq-arrow-red" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="#f43f5e" />
              </marker>
              <marker id="seq-arrow-dim" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="var(--line-strong)" />
              </marker>
            </defs>
            {spec.actors.map((a) => (
              <line key={a.id} x1={`${colX(a.id)}%`} x2={`${colX(a.id)}%`} y1={0} y2={height} stroke="var(--line)" strokeDasharray="4 5" />
            ))}
            {spec.steps.map((s, i) => {
              if (i > player.step) return null;
              const y = i * ROW + 26;
              const x1 = colX(s.from);
              const x2 = colX(s.to);
              const isCurrent = i === player.step;
              const color = s.error ? '#f43f5e' : isCurrent ? 'var(--accent)' : 'var(--line-strong)';
              const marker = s.error ? 'url(#seq-arrow-red)' : isCurrent ? 'url(#seq-arrow)' : 'url(#seq-arrow-dim)';
              const self = s.from === s.to;
              if (self) return null;
              return (
                <motion.line
                  key={i}
                  x1={`${x1}%`}
                  x2={`${x2}%`}
                  y1={y}
                  y2={y}
                  stroke={color}
                  strokeWidth={isCurrent ? 2 : 1.5}
                  markerEnd={marker}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                />
              );
            })}
          </svg>
          {/* labels as HTML for crisp text */}
          <div className="relative" style={{ height: 0, top: -height }}>
            {spec.steps.map((s, i) => {
              if (i > player.step) return null;
              const x1 = colX(s.from);
              const x2 = colX(s.to);
              const mid = s.from === s.to ? x1 : (x1 + x2) / 2;
              const isCurrent = i === player.step;
              const y = i * ROW + 26;
              return (
                <div key={i}>
                  {s.from === s.to && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`absolute h-6 w-4 -translate-x-1/2 rounded border ${s.error ? 'border-rose-500 bg-rose-500/25' : isCurrent ? 'border-accent bg-accent/30' : 'border-line-strong bg-panel-3'}`}
                      style={{ left: `${x1}%`, top: y - 12 }}
                    />
                  )}
                  {isCurrent && s.from !== s.to && (
                    <motion.div
                      className={`absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${s.error ? 'bg-rose-500' : 'bg-accent'}`}
                      style={{ top: y, boxShadow: '0 0 0 4px color-mix(in oklab, var(--accent) 25%, transparent)' }}
                      initial={{ left: `${x1}%` }}
                      animate={{ left: `${x2}%` }}
                      transition={{ duration: 1.1, ease: 'easeInOut' }}
                    />
                  )}
                <button
                  key={i}
                  onClick={() => player.setStep(i)}
                  className={`absolute -translate-x-1/2 truncate rounded-md px-1.5 py-0.5 font-mono text-[11px] whitespace-nowrap ${
                    isCurrent ? (s.error ? 'bg-rose-500 text-white' : 'bg-accent text-white') : 'bg-panel-2 text-muted'
                  } ${s.from === s.to ? 'translate-x-[14px]' : ''}`}
                  style={{ left: `${mid}%`, top: i * ROW + 2, maxWidth: s.from === s.to ? '40%' : `${Math.max(Math.abs(x2 - x1) - 4, 22)}%`, transform: s.from === s.to ? 'translateX(14px)' : undefined }}
                  title={s.label}
                >
                  {s.label}
                </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={player.step}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-3 rounded-xl border border-line bg-panel-2 p-3.5"
        >
          {current ? (
            <>
              <div className="mb-1 flex items-center gap-2 text-[12px] font-medium text-muted">
                <span className={`grid size-5 place-items-center rounded-full text-[11px] text-white ${current.error ? 'bg-rose-500' : 'bg-accent'}`}>{player.step + 1}</span>
                {spec.actors.find((a) => a.id === current.from)?.label} → {spec.actors.find((a) => a.id === current.to)?.label}
              </div>
              <Prose text={current.detail} className="text-[14px]" />
              {current.payload && <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-code p-2.5 font-mono text-[12px] text-fg-soft">{current.payload}</pre>}
            </>
          ) : (
            <p className="text-[14px] text-muted">
              Press <b>Play</b> to watch each message travel, or use the arrows to go step by step. Click any arrow label to jump to that step.
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </VisualFrame>
  );
}
