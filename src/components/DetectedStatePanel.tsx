import { userStateLabels } from "../lib/cvState";
import { getScoreDelta } from "../lib/lockInScore";
import type { DetectionSnapshot, UserState } from "../types";

interface DetectedStatePanelProps {
  detection: DetectionSnapshot;
  effectiveState: UserState;
}

function formatTimestamp(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(timestamp);
}

export function DetectedStatePanel({ detection, effectiveState }: DetectedStatePanelProps) {
  const scoreDelta = getScoreDelta(effectiveState);
  const deltaLabel = scoreDelta > 0 ? `+${scoreDelta.toFixed(1)}` : scoreDelta.toFixed(1);

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase text-zinc-500">Current detected state</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-zinc-950">{userStateLabels[effectiveState]}</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Source: {detection.source} · Confidence {Math.round(detection.confidence * 100)}%
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            scoreDelta >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
          }`}
        >
          {effectiveState === "break_time" ? "no penalty" : `${deltaLabel}/s raw`}
        </span>
      </div>
      <p className="mt-4 text-sm text-zinc-500">Updated {formatTimestamp(detection.updatedAt)}</p>
    </section>
  );
}
