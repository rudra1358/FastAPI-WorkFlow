import { Fragment } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { Icon } from '../../lib/icons';
import { accent, tint } from '../../lib/colors';
import { Prose } from '../common/Prose';
import { PlayerControls, usePlayer, VisualFrame } from './Player';
import type { PipelineVisual as Spec } from '../../types/content';

/**
 * A process animation: stages light up in order, a token travels along the connectors,
 * and the explanation panel describes what the current stage does and what it outputs.
 */
export function PipelineVisual({ spec }: { spec: Spec }) {
  const player = usePlayer(spec.stages.length, 2600);
  const cur = player.step >= 0 ? spec.stages[player.step] : undefined;

  return (
    <VisualFrame title={spec.title} caption={spec.caption} controls={<PlayerControls player={player} count={spec.stages.length} label="Stage" />}>
      <div className="flex flex-wrap items-stretch gap-y-3">
        {spec.stages.map((s, i) => {
          const state = i === player.step ? 'active' : i < player.step ? 'done' : 'todo';
          return (
            <Fragment key={s.id}>
              <motion.button
                onClick={() => player.setStep(i)}
                animate={{ scale: state === 'active' ? 1.04 : 1, opacity: state === 'todo' && player.step >= 0 ? 0.55 : 1 }}
                className="relative flex w-[118px] flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-center"
                style={{
                  borderColor: state === 'active' ? accent(s.color) : 'var(--line)',
                  background: state === 'todo' ? 'var(--panel-2)' : tint(s.color, state === 'active' ? 20 : 9),
                  boxShadow: state === 'active' ? `0 0 0 3px ${tint(s.color, 25)}` : undefined,
                }}
              >
                <span className="absolute -top-2 -left-2 grid size-5 place-items-center rounded-full border border-line bg-panel text-[10px] font-semibold text-muted">{i + 1}</span>
                <span className="grid size-8 place-items-center rounded-lg" style={{ color: accent(s.color), background: tint(s.color, 14) }}>
                  <Icon name={s.icon ?? 'Box'} className="size-4.5" />
                </span>
                <span className="text-[12px] leading-tight font-medium text-fg">{s.label}</span>
              </motion.button>
              {i < spec.stages.length - 1 && (
                <div className="relative flex w-7 items-center justify-center">
                  <div className="h-px w-full bg-line-strong" />
                  <ChevronRight className="absolute size-3.5 text-faint" />
                  {i === player.step - 1 && (
                    <motion.span
                      className="absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-accent"
                      initial={{ left: 0 }}
                      animate={{ left: '100%' }}
                      transition={{ duration: 0.6 }}
                    />
                  )}
                </div>
              )}
            </Fragment>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={player.step}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-4 rounded-xl border border-line bg-panel-2 p-3.5"
        >
          {cur ? (
            <>
              <div className="mb-1 text-[13px] font-semibold" style={{ color: accent(cur.color) }}>
                {player.step + 1}. {cur.label}
              </div>
              <Prose text={cur.detail} className="text-[14px]" />
              {cur.output && (
                <div className="mt-2">
                  <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Output of this stage</div>
                  <pre className="overflow-x-auto rounded-lg border border-line bg-code p-2.5 font-mono text-[12px] text-fg-soft">{cur.output}</pre>
                </div>
              )}
            </>
          ) : (
            <p className="text-[14px] text-muted">Press <b>Play</b> to walk through each stage, or click any stage to read about it.</p>
          )}
        </motion.div>
      </AnimatePresence>
    </VisualFrame>
  );
}
