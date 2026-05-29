export type UserState =
  | "focused"
  | "deep_focus"
  | "looking_away"
  | "head_down"
  | "phone_detected"
  | "absent"
  | "staring_at_camera"
  | "break_time";

export type CoachPresence =
  | "hidden"
  | "peek"
  | "doorway"
  | "intervene"
  | "converse"
  | "leave";

export type AvatarEmotion =
  | "neutral"
  | "encouraging"
  | "strict"
  | "concerned"
  | "proud";

export type CoachMood = AvatarEmotion;

export type AvatarAnimation =
  | "idle"
  | "peek_in"
  | "step_in"
  | "nod"
  | "shake_head"
  | "point"
  | "step_out";

export type PersonaId =
  | "strict_german"
  | "high_expectation_parent"
  | "homeroom_teacher"
  | "gentle_mentor"
  | "cold_professor";

export type LanguageCode = "en" | "zh-CN" | "ja" | "de";

export type SessionPhase = "focus" | "break";

export type AttentionState =
  | "locked_in"
  | "probably_focused"
  | "uncertain"
  | "possibly_distracted"
  | "absent";

export type CVRuntimeStatus =
  | "idle"
  | "loading"
  | "permission_needed"
  | "running"
  | "denied"
  | "unavailable"
  | "error";

export type CVSignals = {
  faceVisible: boolean;
  poseVisible: boolean;
  headPitch: number | null;
  headYaw: number | null;
  headStability: number;
  postureStability: number;
  secondsFaceMissing: number;
  secondsLookingAway: number;
  secondsHeadDown: number;
  confidence: number;
};

export interface Persona {
  id: PersonaId;
  name: string;
  description: string;
  accentColor: string;
}

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
}

export type Language = LanguageOption;

export interface SessionStats {
  focusSeconds: number;
  distractions: number;
  interventions: number;
  bestLockInStreak: number;
}

export interface DetectionSnapshot {
  state: UserState;
  confidence: number;
  source: "mock" | "webcam";
  updatedAt: number;
}

export interface AvatarAgentInput {
  persona: Persona;
  language: Language;
  attentionState: AttentionState;
  cvSignals: CVSignals;
  lockInScore: number;
  sessionPhase: SessionPhase;
  recentDistractions: number;
  recentInterruptions: number;
  minutesFocused: number;
  focusStreak: number;
  lastInterventionAt?: number;
  manualCall?: boolean;
  recentCoachMessages?: string[];
  recoveringFocus?: boolean;
  userMessage?: string;
}

export interface AvatarAgentAction {
  shouldAppear: boolean;
  presence: CoachPresence;
  emotion: AvatarEmotion;
  message: string;
  animation: AvatarAnimation;
  speak: boolean;
  listen?: boolean;
  shouldEndConversation?: boolean;
}

export type AgentRuntimeStatus =
  | "qwen_ready"
  | "thinking"
  | "qwen_used"
  | "local_rules"
  | "qwen_error";

export type ConversationRole = "user" | "coach";

export interface ConversationMessage {
  id: string;
  role: ConversationRole;
  text: string;
  timestamp: number;
  action?: AvatarAgentAction;
}
