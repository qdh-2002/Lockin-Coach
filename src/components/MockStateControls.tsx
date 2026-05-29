import { userStateDescriptions, userStateLabels, userStates } from "../lib/cvState";
import type { UserState } from "../types";

interface MockStateControlsProps {
  selectedState: UserState;
  onSelect: (state: UserState) => void;
}

const stateClasses: Record<UserState, string> = {
  focused: "border-emerald-200 bg-emerald-50 text-emerald-800",
  deep_focus: "border-lime-200 bg-lime-50 text-lime-800",
  looking_away: "border-amber-200 bg-amber-50 text-amber-800",
  head_down: "border-orange-200 bg-orange-50 text-orange-800",
  phone_detected: "border-rose-200 bg-rose-50 text-rose-800",
  absent: "border-red-200 bg-red-50 text-red-800",
  staring_at_camera: "border-violet-200 bg-violet-50 text-violet-800",
  break_time: "border-sky-200 bg-sky-50 text-sky-800",
};

export function MockStateControls({ selectedState, onSelect }: MockStateControlsProps) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div>
        <p className="text-xs font-semibold uppercase text-zinc-500">Mock CV state</p>
        <h2 className="text-xl font-semibold text-zinc-950">Simulator controls</h2>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {userStates.map((state) => {
          const selected = state === selectedState;

          return (
            <button
              key={state}
              type="button"
              onClick={() => onSelect(state)}
              className={`rounded-lg border p-3 text-left transition hover:-translate-y-0.5 ${
                selected ? stateClasses[state] : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              <span className="block text-sm font-semibold">{userStateLabels[state]}</span>
              <span className="mt-1 block text-xs leading-5 opacity-75">{userStateDescriptions[state]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
