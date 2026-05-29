import { languages } from "../lib/coachMessages";
import type { LanguageCode } from "../types";

interface LanguageSelectorProps {
  selectedLanguage: LanguageCode;
  onSelect: (language: LanguageCode) => void;
  compact?: boolean;
}

export function LanguageSelector({
  selectedLanguage,
  onSelect,
  compact = false,
}: LanguageSelectorProps) {
  return (
    <section className="space-y-3">
      <div>
        <p className="text-xs font-semibold uppercase text-zinc-500">Coach language</p>
        <h2 className="text-lg font-semibold text-zinc-950">Message language</h2>
      </div>

      <div className={`grid gap-2 rounded-lg bg-zinc-100 p-1 ${compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
        {languages.map((language) => {
          const selected = language.code === selectedLanguage;

          return (
            <button
              key={language.code}
              type="button"
              onClick={() => onSelect(language.code)}
              className={`rounded-md px-3 py-2 text-sm font-medium transition ${
                selected
                  ? "bg-white text-zinc-950 shadow-sm"
                  : "text-zinc-600 hover:bg-white/70 hover:text-zinc-950"
              }`}
            >
              <span className="block">{language.nativeLabel}</span>
              <span className="block text-[11px] opacity-70">{language.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
