import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Target } from 'lucide-react';
import { Prose } from '../common/Prose';
import { DifficultyBadge, StatusIcon } from '../common/Badges';
import { Icon } from '../../lib/icons';
import { accent, tint } from '../../lib/colors';
import { moduleById, topicsOfGroup } from '../../data/registry';
import { isLocked, moduleProgress, statusOf, useProgress } from '../../lib/progress';
import type { Module } from '../../types/content';

/** Module overview used in the workflow side panel. */
export function ModuleSummary({ module: m, onOpenTopic }: { module: Module; onOpenTopic: (id: string) => void }) {
  const p = useProgress();
  const pr = moduleProgress(p, m.id);
  return (
    <div className="space-y-5 px-5 py-5">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl" style={{ background: tint(m.color, 18), color: accent(m.color) }}>
          <Icon name={m.icon} className="size-6" />
        </span>
        <div>
          <div className="text-[11.5px] font-semibold tracking-wider uppercase" style={{ color: accent(m.color) }}>
            Module {String(m.number).padStart(2, '0')}
          </div>
          <h2 className="text-[22px] leading-tight font-semibold text-fg">{m.title}</h2>
          <p className="mt-1 text-[14px] text-fg-soft">{m.tagline}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <DifficultyBadge d={m.difficulty} />
        <span className="text-[12.5px] text-muted">{pr.total} topics · {pr.done} completed</span>
        <div className="h-1.5 w-32 overflow-hidden rounded-full bg-panel-3">
          <div className="h-full rounded-full" style={{ width: `${pr.pct * 100}%`, background: accent(m.color) }} />
        </div>
      </div>
      <Link to={`/modules/${m.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-[13px] font-medium text-white">
        Open the module page <ArrowRight className="size-4" />
      </Link>
      <Prose text={m.description} />
      {m.dependsOn.length > 0 && (
        <div className="text-[13px] text-muted">
          Builds on:{' '}
          {m.dependsOn.map((d, i) => {
            const dm = moduleById.get(d);
            return (
              <span key={d}>
                {i > 0 && ', '}
                <Link to={`/workflow?module=${d}`} className="text-accent hover:underline">
                  {dm ? `${dm.number}. ${dm.shortTitle}` : d}
                </Link>
              </span>
            );
          })}
        </div>
      )}
      {m.outcomes.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold tracking-wide text-muted uppercase">
            <Target className="size-4" /> After this module you can
          </h3>
          <ul className="space-y-1.5">
            {m.outcomes.map((o) => (
              <li key={o} className="flex gap-2 text-[14px] text-fg-soft">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                {o}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="space-y-4">
        {m.groups.map((g) => {
          const ts = topicsOfGroup(m.id, g.id);
          return (
            <div key={g.id}>
              <div className="text-[14px] font-semibold text-fg">{g.title}</div>
              <p className="mb-2 text-[13px] text-muted">{g.description}</p>
              <div className="space-y-1">
                {ts.map((t) => (
                  <button key={t.id} onClick={() => onOpenTopic(t.id)} className="flex w-full items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-left text-[13.5px] text-fg-soft hover:border-accent hover:text-fg">
                    <StatusIcon status={statusOf(p, t.id)} locked={isLocked(p, t)} className="size-4 shrink-0" />
                    <span className="flex-1">{t.title}</span>
                    <span className="text-[11.5px] text-faint">{t.estimatedMinutes}m</span>
                  </button>
                ))}
                {ts.length === 0 && <p className="text-[13px] text-faint">Topics for this group are being prepared.</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
