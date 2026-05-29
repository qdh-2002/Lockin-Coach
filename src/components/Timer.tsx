import type { SessionPhase } from "../types";

interface TimerProps {
  phase: SessionPhase;
  secondsLeft: number;
  isRunning: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function Timer({
  phase,
  secondsLeft,
  isRunning,
  onStart,
  onPause,
  onReset,
}: TimerProps) {
  const phaseLabel = phase === "focus" ? "Focus" : "Break";

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-zinc-500">Study timer</p>
          <h2 className="text-xl font-semibold text-zinc-950">{phaseLabel}</h2>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            phase === "focus" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
          }`}
        >
          {phase === "focus" ? "25 min focus" : "5 min break"}
        </span>
      </div>

      <div className="mt-6 flex items-end justify-between gap-4">
        <div className="font-mono text-6xl font-semibold leading-none text-zinc-950 sm:text-7xl">
          {formatTime(secondsLeft)}
        </div>
        <div className="h-20 w-20 rounded-full border-8 border-zinc-100">
          <div
            className={`h-full w-full rounded-full ${
              isRunning ? "animate-pulse bg-emerald-400" : "bg-zinc-300"
            }`}
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onStart}
          className="rounded-lg bg-zinc-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
          disabled={isRunning}
        >
          Start
        </button>
        <button
          type="button"
          onClick={onPause}
          className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-800 transition hover:border-zinc-400"
        >
          Pause
        </button>
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-800 transition hover:border-zinc-400"
        >
          Reset
        </button>
      </div>
    </section>
  );
}
