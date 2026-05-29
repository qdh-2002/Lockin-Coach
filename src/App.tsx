import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CoachTheater } from "./components/CoachTheater";
import { LanguageSelector } from "./components/LanguageSelector";
import { PersonaSelector } from "./components/PersonaSelector";
import { getAvatarAgentAction } from "./agent/avatarAgent";
import {
  appendConversationMessages,
  createConversationMessage,
  getRecentCoachMessages,
} from "./agent/avatarMemory";
import {
  getConfiguredAgentModelLabel,
  getQwenAvatarAgentAction,
} from "./agent/qwenAgent";
import { initialCVSignals } from "./cv/attentionClassifier";
import { useMediaPipeAttention } from "./cv/useMediaPipeAttention";
import { getLanguageByCode, getPersonaById } from "./lib/coachMessages";
import { calculateNextLockInScoreFromAttention } from "./lib/lockInScore";
import { useSpeechRecognition } from "./voice/useSpeechRecognition";
import { useSpeechSynthesis } from "./voice/useSpeechSynthesis";
import type {
  AgentRuntimeStatus,
  AttentionState,
  AvatarAgentAction,
  ConversationMessage,
  LanguageCode,
  PersonaId,
  SessionPhase,
  SessionStats,
} from "./types";

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
const STATS_KEY = "lockin-coach-session-stats";

const initialStats: SessionStats = {
  bestLockInStreak: 0,
  distractions: 0,
  focusSeconds: 0,
  interventions: 0,
};

const hiddenCoachAction: AvatarAgentAction = {
  animation: "idle",
  emotion: "neutral",
  message: "",
  presence: "hidden",
  shouldAppear: false,
  speak: false,
};

const thinkingCoachAction: AvatarAgentAction = {
  animation: "nod",
  emotion: "neutral",
  message: "",
  presence: "converse",
  shouldAppear: true,
  speak: false,
};

type Screen = "landing" | "setup" | "dashboard";

function loadStats(): SessionStats {
  if (typeof window === "undefined") {
    return initialStats;
  }

  try {
    const rawStats = window.localStorage.getItem(STATS_KEY);

    if (!rawStats) {
      return initialStats;
    }

    return { ...initialStats, ...JSON.parse(rawStats) };
  } catch {
    return initialStats;
  }
}

function isSuspiciousAttention(attentionState: AttentionState): boolean {
  return attentionState === "uncertain" || attentionState === "possibly_distracted" || attentionState === "absent";
}

function isFocusedAttention(attentionState: AttentionState): boolean {
  return attentionState === "locked_in" || attentionState === "probably_focused";
}

function createLeaveAction(action: AvatarAgentAction): AvatarAgentAction {
  return {
    ...action,
    animation: "step_out",
    listen: false,
    presence: "leave",
    shouldEndConversation: false,
    speak: false,
  };
}

function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [selectedPersona, setSelectedPersona] = useState<PersonaId>("gentle_mentor");
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>("en");
  const [phase, setPhase] = useState<SessionPhase>("focus");
  const [, setSecondsLeft] = useState(FOCUS_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [lockInScore, setLockInScore] = useState(72);
  const [stats, setStats] = useState<SessionStats>(() => loadStats());
  const [voiceEnabled] = useState(true);
  const [conversationMessages, setConversationMessages] = useState<ConversationMessage[]>([]);
  const [conversationAction, setConversationAction] =
    useState<AvatarAgentAction | null>(null);
  const [agentRuntimeStatus, setAgentRuntimeStatus] =
    useState<AgentRuntimeStatus>("qwen_ready");
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentModelLabel] = useState(() => getConfiguredAgentModelLabel());
  const agentRequestIdRef = useRef(0);
  const currentStreakRef = useRef(0);
  const lastInterventionAtRef = useRef<number | undefined>(undefined);
  const previousAttentionForStatsRef = useRef<AttentionState>("probably_focused");
  const previousAttentionForReturnRef = useRef<AttentionState>("probably_focused");
  const previousPresenceRef = useRef(hiddenCoachAction.presence);

  const cv = useMediaPipeAttention({
    enabled: screen === "dashboard" && isRunning,
  });
  const attentionState = isRunning ? cv.attentionState : "probably_focused";
  const cvSignals = isRunning ? cv.signals : initialCVSignals;
  const recentCoachMessages = useMemo(
    () => getRecentCoachMessages(conversationMessages),
    [conversationMessages],
  );

  const agentContext = useMemo(
    () => ({
      attentionState,
      cvSignals,
      focusStreak: currentStreakRef.current,
      language: getLanguageByCode(selectedLanguage),
      lastInterventionAt: lastInterventionAtRef.current,
      lockInScore,
      minutesFocused: Math.floor(stats.focusSeconds / 60),
      persona: getPersonaById(selectedPersona),
      recentCoachMessages,
      recentDistractions: stats.distractions,
      recentInterruptions: stats.interventions,
      sessionPhase: phase,
    }),
    [
      attentionState,
      cvSignals,
      lockInScore,
      phase,
      recentCoachMessages,
      selectedLanguage,
      selectedPersona,
      stats.distractions,
      stats.focusSeconds,
      stats.interventions,
    ],
  );

  const ambientCoachAction = useMemo(
    () => (isRunning ? getAvatarAgentAction(agentContext) : hiddenCoachAction),
    [agentContext, isRunning],
  );

  const coachAction = useMemo(
    () =>
      ambientCoachAction.presence === "intervene"
        ? ambientCoachAction
        : conversationAction ?? ambientCoachAction,
    [ambientCoachAction, conversationAction],
  );
  const coachVisible =
    coachAction.shouldAppear &&
    coachAction.presence !== "hidden" &&
    coachAction.presence !== "leave";
  const speechSynthesis = useSpeechSynthesis({
    enabled: voiceEnabled,
    language: selectedLanguage,
    persona: selectedPersona,
  });
  const {
    cancel: cancelSpeech,
    speak: speakCoachMessage,
    status: voiceStatus,
  } = speechSynthesis;

  const handleFinalTranscript = useCallback(
    (transcript: string) => {
      const requestId = agentRequestIdRef.current + 1;
      const userMessage = createConversationMessage("user", transcript);

      agentRequestIdRef.current = requestId;
      setAgentRuntimeStatus("thinking");
      setAgentError(null);
      setConversationAction(thinkingCoachAction);

      setConversationMessages((currentMessages) =>
        appendConversationMessages(currentMessages, userMessage),
      );

      void getQwenAvatarAgentAction({
        ...agentContext,
        userMessage: transcript,
      }).then((result) => {
        if (agentRequestIdRef.current !== requestId) {
          return;
        }

        const coachMessage = createConversationMessage(
          "coach",
          result.action.message,
          result.action,
        );

        setConversationMessages((currentMessages) =>
          appendConversationMessages(currentMessages, coachMessage),
        );
        setConversationAction(result.action);
        setAgentRuntimeStatus(
          result.source === "qwen"
            ? "qwen_used"
            : result.error
              ? "qwen_error"
              : "local_rules",
        );
        setAgentError(result.error);
      });
    },
    [agentContext],
  );

  const speechRecognition = useSpeechRecognition({
    language: selectedLanguage,
    onFinalTranscript: handleFinalTranscript,
  });

  useEffect(() => {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const timerId = window.setInterval(() => {
      setSecondsLeft((currentSeconds) => {
        if (currentSeconds > 1) {
          return currentSeconds - 1;
        }

        setPhase((currentPhase) => (currentPhase === "focus" ? "break" : "focus"));
        return phase === "focus" ? BREAK_SECONDS : FOCUS_SECONDS;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isRunning, phase]);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const scoreId = window.setInterval(() => {
      setLockInScore((currentScore) =>
        calculateNextLockInScoreFromAttention(currentScore, attentionState, phase),
      );

      if (phase === "focus" && isFocusedAttention(attentionState)) {
        setStats((currentStats) => ({
          ...currentStats,
          focusSeconds: currentStats.focusSeconds + 1,
        }));

        const nextStreak = currentStreakRef.current + 1;
        currentStreakRef.current = nextStreak;
        setStats((currentStats) => ({
          ...currentStats,
          bestLockInStreak: Math.max(currentStats.bestLockInStreak, nextStreak),
        }));
      } else {
        currentStreakRef.current = 0;
      }
    }, 1000);

    return () => window.clearInterval(scoreId);
  }, [attentionState, isRunning, phase]);

  useEffect(() => {
    if (!isRunning || phase !== "focus") {
      previousAttentionForStatsRef.current = attentionState;
      return;
    }

    if (
      isSuspiciousAttention(attentionState) &&
      previousAttentionForStatsRef.current !== attentionState
    ) {
      setStats((currentStats) => ({
        ...currentStats,
        distractions: currentStats.distractions + 1,
      }));
    }

    previousAttentionForStatsRef.current = attentionState;
  }, [attentionState, isRunning, phase]);

  useEffect(() => {
    if (!isRunning) {
      previousAttentionForReturnRef.current = attentionState;
      return;
    }

    if (
      previousAttentionForReturnRef.current === "absent" &&
      attentionState !== "absent"
    ) {
      const returnAction = getAvatarAgentAction({
        ...agentContext,
        recoveringFocus: true,
      });

      setConversationMessages((currentMessages) =>
        appendConversationMessages(
          currentMessages,
          createConversationMessage("coach", returnAction.message, returnAction),
        ),
      );
      setConversationAction(returnAction);
    }

    previousAttentionForReturnRef.current = attentionState;
  }, [agentContext, attentionState, isRunning]);

  useEffect(() => {
    if (
      isRunning &&
      phase === "focus" &&
      coachAction.speak &&
      isSuspiciousAttention(attentionState) &&
      previousPresenceRef.current !== coachAction.presence
    ) {
      setStats((currentStats) => ({
        ...currentStats,
        interventions: currentStats.interventions + 1,
      }));
      lastInterventionAtRef.current = Date.now();
    }

    previousPresenceRef.current = coachAction.presence;
  }, [attentionState, coachAction.presence, coachAction.speak, isRunning, phase]);

  useEffect(() => {
    if (!coachAction.speak || !coachAction.message || screen !== "dashboard") {
      return;
    }

    speakCoachMessage(
      coachAction.message,
      `${coachAction.presence}:${coachAction.animation}:${coachAction.message}`,
    );
  }, [
    coachAction.animation,
    coachAction.message,
    coachAction.presence,
    coachAction.speak,
    screen,
    speakCoachMessage,
  ]);

  useEffect(() => {
    if (!conversationAction) {
      return;
    }

    if (conversationAction.presence === "leave") {
      const leaveId = window.setTimeout(() => {
        setConversationAction(null);
      }, 900);

      return () => window.clearTimeout(leaveId);
    }

    const timeoutId = window.setTimeout(
      () => {
        setConversationAction((currentAction) =>
          currentAction ? createLeaveAction(currentAction) : null,
        );
      },
      conversationAction.shouldEndConversation ? 8_000 : 26_000,
    );

    return () => window.clearTimeout(timeoutId);
  }, [conversationAction]);

  useEffect(() => {
    if (
      attentionState === "locked_in" &&
      conversationAction &&
      conversationAction.presence !== "leave"
    ) {
      setConversationAction(createLeaveAction(conversationAction));
    }
  }, [attentionState, conversationAction]);

  function startSession() {
    setScreen("dashboard");
    setIsRunning(true);
    setPhase("focus");
    setSecondsLeft(FOCUS_SECONDS);
    setAgentRuntimeStatus("qwen_ready");
    setAgentError(null);
  }

  function stopSession() {
    agentRequestIdRef.current += 1;
    setIsRunning(false);
    speechRecognition.stopListening();
    cancelSpeech();
    setConversationAction(null);
    setAgentRuntimeStatus("qwen_ready");
    setAgentError(null);
  }

  function exitSession() {
    stopSession();
    setConversationMessages([]);
    currentStreakRef.current = 0;
    previousAttentionForStatsRef.current = "probably_focused";
    previousAttentionForReturnRef.current = "probably_focused";
    previousPresenceRef.current = hiddenCoachAction.presence;
    setScreen("setup");
  }

  function toggleSession() {
    if (isRunning) {
      stopSession();
      return;
    }

    startSession();
  }

  function callCoachOrTalk() {
    if (!isRunning) {
      return;
    }

    if (coachVisible) {
      if (speechRecognition.isListening) {
        speechRecognition.stopListening();
        return;
      }

      speechRecognition.startListening();
      return;
    }

    const manualAction = getAvatarAgentAction({
      ...agentContext,
      manualCall: true,
    });

    setConversationMessages((currentMessages) =>
      appendConversationMessages(
        currentMessages,
        createConversationMessage("coach", manualAction.message, manualAction),
      ),
    );
    setConversationAction(manualAction);
  }

  if (screen === "landing") {
    return (
      <main className="min-h-screen overflow-hidden bg-[#f6f7f9] text-zinc-950">
        <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1fr_0.92fr]">
          <section className="max-w-2xl">
            <p className="text-sm font-semibold uppercase text-emerald-700">Local-first focus companion</p>
            <h1 className="mt-4 text-5xl font-black leading-none text-zinc-950 sm:text-7xl">
              LockIn Coach
            </h1>
            <p className="mt-6 max-w-xl text-xl leading-8 text-zinc-600">
              An adaptive study accountability coach that appears only when you need it.
            </p>
            <button
              type="button"
              onClick={() => setScreen("setup")}
              className="mt-8 rounded-lg bg-zinc-950 px-6 py-4 text-base font-semibold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-zinc-800"
            >
              Start
            </button>
          </section>

          <section className="relative overflow-hidden rounded-lg border border-zinc-200 bg-zinc-950 shadow-glow">
            <div className="aspect-[4/3] bg-[radial-gradient(circle_at_45%_40%,rgba(16,185,129,0.25),rgba(9,9,11,0.96)_58%)]" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <p className="text-sm font-medium text-white/70">
                Quiet room. Local vision. Doorway coach.
              </p>
            </div>
          </section>
        </div>
      </main>
    );
  }

  if (screen === "setup") {
    return (
      <main className="min-h-screen bg-[#f6f7f9] px-5 py-8 text-zinc-950">
        <div className="mx-auto max-w-5xl">
          <button
            type="button"
            onClick={() => setScreen("landing")}
            className="mb-6 text-sm font-semibold text-zinc-500 transition hover:text-zinc-950"
          >
            Back
          </button>
          <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-8">
              <p className="text-sm font-semibold uppercase text-emerald-700">Session setup</p>
              <h1 className="mt-2 text-4xl font-black text-zinc-950">Pick the voice that keeps you honest.</h1>
            </div>

            <div className="grid gap-8">
              <PersonaSelector selectedPersona={selectedPersona} onSelect={setSelectedPersona} />
              <LanguageSelector selectedLanguage={selectedLanguage} onSelect={setSelectedLanguage} />
            </div>

            <button
              type="button"
              onClick={startSession}
              className="mt-8 rounded-lg bg-zinc-950 px-6 py-4 text-base font-semibold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-zinc-800"
            >
              Start Study Session
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <CoachTheater
        action={coachAction}
        agentError={agentError}
        agentModel={agentModelLabel}
        agentRuntimeStatus={agentRuntimeStatus}
        attentionState={attentionState}
        coachVisible={coachVisible}
        cvError={cv.error}
        cvSignals={cvSignals}
        cvStatus={cv.status}
        isListening={speechRecognition.isListening}
        isRunning={isRunning}
        lockInScore={lockInScore}
        onCallOrTalk={callCoachOrTalk}
        onExitSession={exitSession}
        onToggleSession={toggleSession}
        persona={selectedPersona}
        speechError={speechRecognition.error}
        speechInterim={speechRecognition.interimTranscript}
        speechLastTranscript={speechRecognition.lastTranscript}
        speechRecognitionSupported={speechRecognition.supported}
        voiceStatus={voiceStatus}
      />
    </main>
  );
}

export default App;
