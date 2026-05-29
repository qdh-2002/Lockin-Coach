import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageCode } from "../types";

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  0: {
    transcript: string;
  };
};

type SpeechRecognitionEventLike = Event & {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
};

type SpeechRecognitionErrorEventLike = Event & {
  error?: string;
};

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

interface UseSpeechRecognitionInput {
  language: LanguageCode;
  onFinalTranscript: (transcript: string) => void;
}

const speechRecognitionLanguage: Record<LanguageCode, string> = {
  en: "en-US",
  "zh-CN": "zh-CN",
  ja: "ja-JP",
  de: "de-DE",
};

const speechErrorMessages: Record<string, string> = {
  "audio-capture": "No microphone was found.",
  "not-allowed": "Microphone permission was denied.",
  "no-speech": "I did not hear anything clearly. Try again.",
  aborted: "Listening stopped.",
  network: "Speech recognition network service is unavailable.",
};

function formatSpeechError(error?: string): string {
  if (!error) {
    return "Speech recognition failed.";
  }

  return speechErrorMessages[error] ?? `Speech recognition failed: ${error}.`;
}

export function useSpeechRecognition({
  language,
  onFinalTranscript,
}: UseSpeechRecognitionInput) {
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [lastTranscript, setLastTranscript] = useState("");
  const supported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition ?? window.webkitSpeechRecognition);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Speech recognition is not available in this browser.");
      return;
    }

    recognitionRef.current?.stop();
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = speechRecognitionLanguage[language];
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      let interim = "";
      let finalTranscript = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];

        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }

      setInterimTranscript(interim.trim());

      if (finalTranscript.trim()) {
        const cleanTranscript = finalTranscript.trim();
        setLastTranscript(cleanTranscript);
        onFinalTranscript(cleanTranscript);
      }
    };
    recognition.onerror = (event) => {
      setError(formatSpeechError(event.error));
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript("");
    };

    recognitionRef.current = recognition;
    setError(null);
    setInterimTranscript("");
    setIsListening(true);

    try {
      recognition.start();
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : "Speech recognition could not start.";
      setError(message);
      setIsListening(false);
    }
  }, [language, onFinalTranscript]);

  useEffect(
    () => () => {
      recognitionRef.current?.stop();
    },
    [],
  );

  return {
    error,
    interimTranscript,
    isListening,
    lastTranscript,
    startListening,
    stopListening,
    supported,
  };
}
