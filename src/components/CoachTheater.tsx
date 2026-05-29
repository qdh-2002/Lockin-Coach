import { SceneContainer } from "./scene/SceneContainer";
import type { SpeechSynthesisStatus } from "../voice/useSpeechSynthesis";
import type {
  AgentRuntimeStatus,
  AttentionState,
  AvatarAgentAction,
  CVRuntimeStatus,
  CVSignals,
  PersonaId,
} from "../types";

interface CoachTheaterProps {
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

export function CoachTheater(props: CoachTheaterProps) {
  return <SceneContainer {...props} />;
}
