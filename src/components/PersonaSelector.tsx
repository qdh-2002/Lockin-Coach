import { personas } from "../lib/coachMessages";
import type { PersonaId } from "../types";

interface PersonaSelectorProps {
  selectedPersona: PersonaId;
  onSelect: (persona: PersonaId) => void;
  compact?: boolean;
}

export function PersonaSelector({
  selectedPersona,
  onSelect,
  compact = false,
}: PersonaSelectorProps) {
  return (
    <section className="space-y-3">
      <div>
        <p className="text-xs font-semibold uppercase text-zinc-500">Coach persona</p>
        <h2 className={compact ? "text-lg font-semibold text-zinc-950" : "text-2xl font-semibold text-zinc-950"}>
          Choose your coach
        </h2>
      </div>

      <div className={compact ? "grid gap-2" : "grid gap-3 md:grid-cols-2"}>
        {personas.map((persona) => {
          const selected = persona.id === selectedPersona;

          return (
            <button
              key={persona.id}
              type="button"
              onClick={() => onSelect(persona.id)}
              className={`group rounded-lg border p-4 text-left transition duration-200 ${
                selected
                  ? "border-zinc-950 bg-zinc-950 text-white shadow-glow"
                  : "border-zinc-200 bg-white text-zinc-900 hover:-translate-y-0.5 hover:border-zinc-400"
              }`}
            >
              <div className="flex items-start gap-3">
                <span className={`mt-1 h-3 w-3 rounded-full ${persona.accentColor}`} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-5">{persona.name}</span>
                  {!compact && (
                    <span className={`mt-1 block text-sm leading-5 ${selected ? "text-zinc-200" : "text-zinc-500"}`}>
                      {persona.description}
                    </span>
                  )}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
