import { getPersonaById } from "../lib/coachMessages";
import type { CoachPresence, PersonaId } from "../types";

interface CoachAvatarProps {
  persona: PersonaId;
  presence: CoachPresence;
  message: string;
  score: number;
}

const presenceCopy: Record<CoachPresence, string> = {
  hidden: "Quiet",
  peek: "Peeking",
  doorway: "At door",
  intervene: "Intervention",
  converse: "Conversation",
  leave: "Leaving",
};

const presenceClasses: Record<CoachPresence, string> = {
  hidden: "hidden",
  peek: "rounded-lg border border-zinc-200 bg-white p-4 shadow-sm",
  doorway: "rounded-lg border border-amber-200 bg-white p-5 shadow-glow",
  intervene: "rounded-lg border-2 border-rose-400 bg-white p-6 shadow-intervention",
  converse: "rounded-lg border border-emerald-200 bg-white p-5 shadow-glow",
  leave: "rounded-lg border border-zinc-200 bg-white p-4 opacity-60 shadow-sm",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter((part) => part.length > 2)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}

export function CoachAvatar({ persona, presence, message, score }: CoachAvatarProps) {
  const personaInfo = getPersonaById(persona);

  if (presence === "hidden") {
    return null;
  }

  const compact = presence === "peek" || presence === "leave";
  const intervention = presence === "intervene";

  return (
    <section className={`${presenceClasses[presence]} transition-all duration-300`}>
      <div className={compact ? "flex items-center justify-center" : "flex items-start gap-4"}>
        <div
          className={`relative shrink-0 rounded-full ${personaInfo.accentColor} ${
            compact ? "h-12 w-12" : intervention ? "h-24 w-24" : "h-16 w-16"
          }`}
          aria-label={`${personaInfo.name} avatar`}
        >
          <div className="absolute inset-2 rounded-full bg-white/85" />
          <div className="absolute left-[28%] top-[38%] h-2 w-2 rounded-full bg-zinc-950" />
          <div className="absolute right-[28%] top-[38%] h-2 w-2 rounded-full bg-zinc-950" />
          <div
            className={`absolute left-1/2 top-[58%] h-1 -translate-x-1/2 rounded-full bg-zinc-950 ${
              intervention ? "w-8" : "w-5"
            }`}
          />
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] font-black text-zinc-950">
            {getInitials(personaInfo.name)}
          </div>
        </div>

        {!compact && (
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-zinc-950">{personaInfo.name}</h2>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  intervention ? "bg-rose-100 text-rose-700" : "bg-zinc-100 text-zinc-600"
                }`}
              >
                {presenceCopy[presence]}
              </span>
            </div>
            <p
              className={`mt-3 leading-7 text-zinc-800 ${
                intervention ? "text-xl font-semibold" : "text-base"
              }`}
            >
              {message}
            </p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  score >= 60 ? "bg-emerald-500" : score >= 30 ? "bg-amber-500" : "bg-rose-500"
                }`}
                style={{ width: `${score}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
