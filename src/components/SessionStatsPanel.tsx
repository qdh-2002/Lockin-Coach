import type { SessionStats } from "../types";

interface SessionStatsPanelProps {
  stats: SessionStats;
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) {
    return `${remainingSeconds}s`;
  }

  return `${minutes}m ${remainingSeconds}s`;
}

export function SessionStatsPanel({ stats }: SessionStatsPanelProps) {
  const statItems = [
    { label: "Focus time", value: formatDuration(stats.focusSeconds) },
    { label: "Distractions", value: stats.distractions.toString() },
    { label: "Interventions", value: stats.interventions.toString() },
    { label: "Best streak", value: formatDuration(stats.bestLockInStreak) },
  ];

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase text-zinc-500">Local session stats</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {statItems.map((item) => (
          <div key={item.label} className="rounded-lg bg-zinc-50 p-3">
            <p className="text-xs font-medium text-zinc-500">{item.label}</p>
            <p className="mt-1 text-xl font-semibold text-zinc-950">{item.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
