import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';

/** Shared step-player state: play/pause/step through N steps with auto-advance. */
export function usePlayer(count: number, intervalMs = 2600) {
  const [step, setStep] = useState(-1); // -1 = not started
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (step >= count - 1) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setStep((s) => s + 1), step < 0 ? 150 : intervalMs);
    return () => clearTimeout(id);
  }, [playing, step, count, intervalMs]);

  return {
    step,
    playing,
    setStep: (s: number) => {
      setPlaying(false);
      setStep(Math.max(-1, Math.min(count - 1, s)));
    },
    toggle: () => {
      if (step >= count - 1) setStep(-1);
      setPlaying((p) => !p);
    },
    reset: () => {
      setPlaying(false);
      setStep(-1);
    },
  };
}

export function PlayerControls({ player, count, label }: { player: ReturnType<typeof usePlayer>; count: number; label?: string }) {
  const b = 'grid size-8 place-items-center rounded-lg border border-line bg-panel text-fg-soft hover:bg-panel-3 disabled:opacity-40';
  return (
    <div className="flex items-center gap-1.5">
      <button className={b} onClick={player.reset} aria-label="Restart" title="Restart">
        <RotateCcw className="size-4" />
      </button>
      <button className={b} onClick={() => player.setStep(player.step - 1)} disabled={player.step < 0} aria-label="Previous step" title="Previous step">
        <ChevronLeft className="size-4" />
      </button>
      <button
        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-[13px] font-medium text-white hover:brightness-110"
        onClick={player.toggle}
        aria-label={player.playing ? 'Pause' : 'Play'}
      >
        {player.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        {player.playing ? 'Pause' : player.step >= count - 1 ? 'Replay' : player.step < 0 ? 'Play' : 'Resume'}
      </button>
      <button className={b} onClick={() => player.setStep(player.step + 1)} disabled={player.step >= count - 1} aria-label="Next step" title="Next step">
        <ChevronRight className="size-4" />
      </button>
      <span className="ml-1.5 text-[12px] text-muted tabular-nums">
        {label ?? 'Step'} {Math.max(0, player.step + 1)} / {count}
      </span>
    </div>
  );
}

export function VisualFrame({ title, caption, children, controls }: { title: string; caption?: string; children: React.ReactNode; controls?: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-panel">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold text-fg">{title}</div>
          {caption && <div className="text-[12.5px] text-muted">{caption}</div>}
        </div>
        {controls}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}
