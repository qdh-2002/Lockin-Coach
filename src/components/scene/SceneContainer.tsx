import type { SpeechSynthesisStatus } from "../../voice/useSpeechSynthesis";
import type {
  AgentRuntimeStatus,
  AttentionState,
  AvatarAgentAction,
  CVRuntimeStatus,
  CVSignals,
  PersonaId,
} from "../../types";
import { BackgroundLayer } from "./BackgroundLayer";
import { CoachLayer } from "./CoachLayer";
import { CVDiagnostics } from "./CVDiagnostics";
import { MinimalControls } from "./MinimalControls";

interface SceneContainerProps {
  action: AvatarAgentAction;
  agentError: string | null;
  agentModel: string;
  agentRuntimeStatus: AgentRuntimeStatus;
  attentionState: AttentionState;
  coachVisible: boolean;
  cvError: string | null;
  cvSignals: CVSignals;
  cvStatus: CVRuntimeStatus;
  isListening: boolean;
  isRunning: boolean;
  lockInScore: number;
  onCallOrTalk: () => void;
  onExitSession: () => void;
  onToggleSession: () => void;
  persona: PersonaId;
  speechError: string | null;
  speechInterim: string;
  speechLastTranscript: string;
  speechRecognitionSupported: boolean;
  voiceStatus: SpeechSynthesisStatus;
}

export function SceneContainer({
  action,
  agentError,
  agentModel,
  agentRuntimeStatus,
  attentionState,
  coachVisible,
  cvError,
  cvSignals,
  cvStatus,
  isListening,
  isRunning,
  lockInScore,
  onCallOrTalk,
  onExitSession,
  onToggleSession,
  persona,
  speechError,
  speechInterim,
  speechLastTranscript,
  speechRecognitionSupported,
  voiceStatus,
}: SceneContainerProps) {
  const isSpeaking = voiceStatus === "speaking";
  const showCaption =
    action.shouldAppear &&
    action.message &&
    action.presence !== "hidden" &&
    action.presence !== "leave" &&
    voiceStatus === "unsupported";

  return (
    <section
      className="relative min-h-screen overflow-hidden bg-zinc-950 text-white"
      aria-label="Immersive coach view"
    >
      <BackgroundLayer />
      <CoachLayer
        animation={action.animation}
        emotion={action.emotion}
        isSpeaking={isSpeaking || isListening}
        persona={persona}
        presence={action.presence}
        shouldAppear={action.shouldAppear}
      />

      {showCaption && (
        <div className="scene-message-bubble pointer-events-none absolute left-1/2 top-10 z-30 max-w-md -translate-x-1/2 rounded-lg border border-white/15 bg-black/45 px-4 py-3 text-sm leading-6 text-white/85 shadow-2xl backdrop-blur-md">
          {action.message}
        </div>
      )}

      <CVDiagnostics
        agentError={agentError}
        agentModel={agentModel}
        agentRuntimeStatus={agentRuntimeStatus}
        attentionState={attentionState}
        cvError={cvError}
        cvSignals={cvSignals}
        cvStatus={cvStatus}
        isListening={isListening}
        lockInScore={lockInScore}
        speechError={speechError}
        speechInterim={speechInterim}
        speechLastTranscript={speechLastTranscript}
        speechRecognitionSupported={speechRecognitionSupported}
      />

      <MinimalControls
        agentRuntimeStatus={agentRuntimeStatus}
        coachVisible={coachVisible}
        cvStatus={cvStatus}
        isListening={isListening}
        isRunning={isRunning}
        onCallOrTalk={onCallOrTalk}
        onExitSession={onExitSession}
        onToggleSession={onToggleSession}
        speechRecognitionSupported={speechRecognitionSupported}
        voiceStatus={voiceStatus}
      />
    </section>
  );
}
