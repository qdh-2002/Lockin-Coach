import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LanguageCode, PersonaId } from "../types";

export type SpeechSynthesisStatus = "unsupported" | "muted" | "idle" | "speaking";

interface UseSpeechSynthesisInput {
  enabled: boolean;
  language: LanguageCode;
  persona: PersonaId;
}

const speechLanguage: Record<LanguageCode, string> = {
  en: "en-US",
  "zh-CN": "zh-CN",
  ja: "ja-JP",
  de: "de-DE",
};

const personaSpeechStyle: Record<PersonaId, { pitch: number; rate: number; volume: number }> = {
  strict_german: { pitch: 0.82, rate: 0.95, volume: 1 },
  high_expectation_parent: { pitch: 0.95, rate: 0.98, volume: 1 },
  homeroom_teacher: { pitch: 1, rate: 0.96, volume: 0.95 },
  gentle_mentor: { pitch: 1.06, rate: 0.9, volume: 0.92 },
  cold_professor: { pitch: 0.76, rate: 0.84, volume: 0.96 },
};

function getSpeechSynthesis(): SpeechSynthesis | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }

  return window.speechSynthesis;
}

function chooseVoice(
  voices: SpeechSynthesisVoice[],
  language: LanguageCode,
): SpeechSynthesisVoice | null {
  const targetLanguage = speechLanguage[language].toLowerCase();
  const exactVoice = voices.find((voice) => voice.lang.toLowerCase() === targetLanguage);

  if (exactVoice) {
    return exactVoice;
  }

  const languagePrefix = targetLanguage.split("-")[0];
  return voices.find((voice) => voice.lang.toLowerCase().startsWith(languagePrefix)) ?? null;
}

export function useSpeechSynthesis({
  enabled,
  language,
  persona,
}: UseSpeechSynthesisInput) {
  const synthesis = getSpeechSynthesis();
  const supported = Boolean(synthesis && typeof SpeechSynthesisUtterance !== "undefined");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    synthesis?.getVoices() ?? [],
  );
  const [status, setStatus] = useState<SpeechSynthesisStatus>(
    supported ? "muted" : "unsupported",
  );
  const lastSpokenKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!synthesis) {
      return;
    }

    function updateVoices() {
      setVoices(synthesis?.getVoices() ?? []);
    }

    updateVoices();
    synthesis.addEventListener("voiceschanged", updateVoices);

    return () => synthesis.removeEventListener("voiceschanged", updateVoices);
  }, [synthesis]);

  useEffect(() => {
    if (!supported) {
      setStatus("unsupported");
      return;
    }

    if (!enabled) {
      synthesis?.cancel();
      setStatus("muted");
      return;
    }

    setStatus("idle");
  }, [enabled, supported, synthesis]);

  const selectedVoice = useMemo(
    () => chooseVoice(voices, language),
    [language, voices],
  );

  const speak = useCallback(
    (text: string, key = text) => {
      if (!enabled || !supported || !synthesis || !text.trim()) {
        return;
      }

      const spokenKey = `${language}:${persona}:${key}`;

      if (lastSpokenKeyRef.current === spokenKey) {
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      const speechStyle = personaSpeechStyle[persona];
      utterance.lang = speechLanguage[language];
      utterance.pitch = speechStyle.pitch;
      utterance.rate = speechStyle.rate;
      utterance.volume = speechStyle.volume;

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.onstart = () => setStatus("speaking");
      utterance.onend = () => setStatus(enabled ? "idle" : "muted");
      utterance.onerror = () => setStatus(enabled ? "idle" : "muted");

      synthesis.cancel();
      synthesis.speak(utterance);
      lastSpokenKeyRef.current = spokenKey;
    },
    [enabled, language, persona, selectedVoice, supported, synthesis],
  );

  const cancel = useCallback(() => {
    synthesis?.cancel();
    setStatus(enabled ? "idle" : "muted");
  }, [enabled, synthesis]);

  return {
    cancel,
    speak,
    status,
    supported,
  };
}
