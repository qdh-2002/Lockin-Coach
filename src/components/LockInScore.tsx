import { getScoreTone } from "../lib/lockInScore";

interface LockInScoreProps {
  score: number;
}

const scoreToneStyles = {
  great: {
    bar: "from-emerald-500 to-lime-400",
    badge: "bg-emerald-50 text-emerald-700",
  },
  steady: {
    bar: "from-sky-500 to-emerald-400",
    badge: "bg-sky-50 text-sky-700",
  },
  wobble: {
    bar: "from-amber-500 to-orange-400",
    badge: "bg-amber-50 text-amber-700",
  },
  danger: {
    bar: "from-rose-500 to-red-500",
    badge: "bg-rose-50 text-rose-700",
  },
};

export function LockInScore({ score }: LockInScoreProps) {
  const tone = getScoreTone(score);
  const toneStyle = scoreToneStyles[tone];

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase text-zinc-500">Lock-in score</p>
          <h2 className="text-xl font-semibold text-zinc-950">Flow stability</h2>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${toneStyle.badge}`}>
          {tone}
        </span>
      </div>

      <div className="mt-5 flex items-end gap-3">
        <span className="text-6xl font-semibold leading-none text-zinc-950">{Math.round(score)}</span>
        <span className="pb-2 text-lg font-semibold text-zinc-400">/ 100</span>
      </div>

      <div className="mt-5 h-4 overflow-hidden rounded-full bg-zinc-100">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${toneStyle.bar} transition-all duration-700`}
          style={{ width: `${score}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-4 gap-1 text-[11px] font-semibold uppercase text-zinc-400">
        <span>0</span>
        <span className="text-center">40</span>
        <span className="text-center">70</span>
        <span className="text-right">100</span>
      </div>
    </section>
  );
}
