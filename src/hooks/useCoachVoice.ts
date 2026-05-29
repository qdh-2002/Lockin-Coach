import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCoachAudioSrc } from "../lib/coachAudio";
import type {
  CoachPresence,
  LanguageCode,
  PersonaId,
  SessionPhase,
  UserState,
} from "../types";

export type CoachVoiceStatus = "unsupported" | "muted" | "idle" | "speaking";

interface UseCoachVoiceInput {
  active: boolean;
  enabled: boolean;
  language: LanguageCode;
  message: string;
  persona: PersonaId;
  phase: SessionPhase;
  presence: CoachPresence;
  speak: boolean;
  userState: UserState;
}

const speechLanguage: Record<LanguageCode, string> = {
  en: "en-US",
  "zh-CN": "zh-CN",
  ja: "ja-JP",
  de: "de-DE",
};

const personaSpeechStyle: Record<PersonaId, { pitch: number; rate: number; volume: number }> = {
  strict_german: { pitch: 0.78, rate: 0.92, volume: 1 },
  high_expectation_parent: { pitch: 0.94, rate: 0.98, volume: 1 },
  homeroom_teacher: { pitch: 1, rate: 0.96, volume: 0.95 },
  gentle_mentor: { pitch: 1.06, rate: 0.88, volume: 0.92 },
  cold_professor: { pitch: 0.74, rate: 0.82, volume: 0.96 },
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

function getCooldown(presence: CoachPresence, phase: SessionPhase): number {
  if (phase === "break") {
    return 24_000;
  }

  if (presence === "intervene") {
    return 7_000;
  }

  if (presence === "converse") {
    return 1_000;
  }

  if (presence === "doorway") {
    return 16_000;
  }

  return 34_000;
}

function shouldSpeak(
  presence: CoachPresence,
  phase: SessionPhase,
  userState: UserState,
  hasSpoken: boolean,
): boolean {
  if (!hasSpoken) {
    return true;
  }

  if (phase === "break" || userState === "break_time") {
    return true;
  }

  if (presence === "intervene" || presence === "converse") {
    return true;
  }

  if (presence === "hidden" || presence === "peek" || presence === "leave") {
    return false;
  }

  return userState !== "focused" && userState !== "deep_focus";
}

export function useCoachVoice({
  active,
  enabled,
  language,
  message,
  persona,
  phase,
  presence,
  speak: shouldSpeakMessage,
  userState,
}: UseCoachVoiceInput) {
  const synthesis = getSpeechSynthesis();
  const hasNativeSpeech = Boolean(
    synthesis && typeof SpeechSynthesisUtterance !== "undefined",
  );
  const hasAudioFallback = typeof Audio !== "undefined";
  const supported = hasNativeSpeech || hasAudioFallback;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    synthesis?.getVoices() ?? [],
  );
  const [status, setStatus] = useState<CoachVoiceStatus>(
    supported ? "muted" : "unsupported",
  );
  const lastSpokenKeyRef = useRef<string | null>(null);
  const lastSpokenAtRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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

  const selectedVoice = useMemo(
    () => chooseVoice(voices, language),
    [language, voices],
  );

  const speak = useCallback(
    (text: string) => {
      if (!supported || !text.trim()) {
        return;
      }

      if (hasNativeSpeech && synthesis) {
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
        audioRef.current?.pause();
        synthesis.speak(utterance);
        lastSpokenAtRef.current = Date.now();
        return;
      }

      if (!hasAudioFallback) {
        return;
      }

      audioRef.current?.pause();
      const audio = new Audio(getCoachAudioSrc(persona, language, userState));
      audio.preload = "auto";
      audio.volume = personaSpeechStyle[persona].volume;
      audio.onplay = () => setStatus("speaking");
      audio.onended = () => setStatus(enabled ? "idle" : "muted");
      audio.onerror = () => setStatus(enabled ? "idle" : "muted");
      audioRef.current = audio;
      void audio.play().catch(() => setStatus(enabled ? "idle" : "muted"));
      lastSpokenAtRef.current = Date.now();
    },
    [
      enabled,
      hasAudioFallback,
      hasNativeSpeech,
      language,
      persona,
      selectedVoice,
      supported,
      synthesis,
      userState,
    ],
  );

  useEffect(() => {
    if (!supported) {
      setStatus("unsupported");
      return;
    }

    if (!active || !enabled) {
      synthesis?.cancel();
      audioRef.current?.pause();
      lastSpokenKeyRef.current = null;
      setStatus(enabled ? "idle" : "muted");
      return;
    }

    if (!shouldSpeakMessage) {
      return;
    }

    const spokenKey = `${language}:${persona}:${phase}:${presence}:${userState}:${message}`;
    const hasSpoken = lastSpokenKeyRef.current !== null;

    if (lastSpokenKeyRef.current === spokenKey) {
      return;
    }

    if (!shouldSpeak(presence, phase, userState, hasSpoken)) {
      return;
    }

    const cooldown = getCooldown(presence, phase);
    const now = Date.now();

    if (
      hasSpoken &&
      presence !== "intervene" &&
      now - lastSpokenAtRef.current < cooldown
    ) {
      return;
    }

    lastSpokenKeyRef.current = spokenKey;
    speak(message);
  }, [
    active,
    enabled,
    language,
    message,
    persona,
    phase,
    presence,
    shouldSpeakMessage,
    speak,
    supported,
    synthesis,
    userState,
  ]);

  return {
    status,
    supported,
  };
}
