import type { AgentRuntimeStatus, CVRuntimeStatus } from "../../types";
import type { SpeechSynthesisStatus } from "../../voice/useSpeechSynthesis";

interface MinimalControlsProps {
  agentRuntimeStatus: AgentRuntimeStatus;
  coachVisible: boolean;
  cvStatus: CVRuntimeStatus;
  isListening: boolean;
  isRunning: boolean;
  onCallOrTalk: () => void;
  onExitSession: () => void;
  onToggleSession: () => void;
  speechRecognitionSupported: boolean;
  voiceStatus: SpeechSynthesisStatus;
}

function getCallLabel({
  agentRuntimeStatus,
  coachVisible,
  isListening,
  speechRecognitionSupported,
  voiceStatus,
}: Pick<
  MinimalControlsProps,
  | "agentRuntimeStatus"
  | "coachVisible"
  | "isListening"
  | "speechRecognitionSupported"
  | "voiceStatus"
>): string {
  if (agentRuntimeStatus === "thinking") {
    return "Thinking";
  }

  if (isListening) {
    return "Stop Listening";
  }

  if (voiceStatus === "speaking") {
    return "Coach Speaking";
  }

  if (coachVisible) {
    return speechRecognitionSupported ? "Answer" : "Voice Unavailable";
  }

  return "Call Coach";
}

export function MinimalControls({
  agentRuntimeStatus,
  coachVisible,
  cvStatus,
  isListening,
  isRunning,
  onCallOrTalk,
  onExitSession,
  onToggleSession,
  speechRecognitionSupported,
  voiceStatus,
}: MinimalControlsProps) {
  const callDisabled =
    !isRunning ||
    agentRuntimeStatus === "thinking" ||
    voiceStatus === "speaking" ||
    (coachVisible && !speechRecognitionSupported);
  const sessionLabel = isRunning ? "Stop Session" : "Start Session";
  const callLabel = getCallLabel({
    agentRuntimeStatus,
    coachVisible,
    isListening,
    speechRecognitionSupported,
    voiceStatus,
  });

  return (
    <div className="pointer-events-auto absolute bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 bg-black/30 p-2 text-white shadow-2xl backdrop-blur-md">
      <button
        type="button"
        onClick={onToggleSession}
        className="rounded-full bg-white px-5 py-3 text-sm font-bold text-zinc-950 transition hover:bg-zinc-100"
      >
        {sessionLabel}
      </button>
      <button
        type="button"
        onClick={onCallOrTalk}
        disabled={callDisabled}
        className="rounded-full border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-45"
      >
        {callLabel}
      </button>
      <button
        type="button"
        onClick={onExitSession}
        className="rounded-full border border-white/15 bg-black/25 px-5 py-3 text-sm font-bold text-white/85 transition hover:bg-white/10 hover:text-white"
      >
        Exit
      </button>
      <span className="sr-only">
        CV status: {cvStatus}. Voice status: {voiceStatus}.
      </span>
    </div>
  );
}
