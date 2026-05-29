import type { LanguageCode, PersonaId, UserState } from "../types";

const audioLanguagePath: Record<LanguageCode, string> = {
  en: "en",
  "zh-CN": "zh",
  ja: "ja",
  de: "de",
};

export function getCoachAudioSrc(
  persona: PersonaId,
  language: LanguageCode,
  state: UserState,
): string {
  return `/voices/${audioLanguagePath[language]}/${persona}/${state}.m4a`;
}
