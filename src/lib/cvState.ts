import type { DetectionSnapshot, UserState } from "../types";

export const userStates: UserState[] = [
  "focused",
  "deep_focus",
  "looking_away",
  "head_down",
  "phone_detected",
  "absent",
  "staring_at_camera",
  "break_time",
];

export const userStateLabels: Record<UserState, string> = {
  focused: "Focused",
  deep_focus: "Deep focus",
  looking_away: "Looking away",
  head_down: "Head down",
  phone_detected: "Phone detected",
  absent: "Absent",
  staring_at_camera: "Staring at camera",
  break_time: "Break time",
};

export const userStateDescriptions: Record<UserState, string> = {
  focused: "On task and steady.",
  deep_focus: "Sustained attention with low need for coaching.",
  looking_away: "Attention drifted briefly.",
  head_down: "Posture suggests fatigue or disengagement.",
  phone_detected: "A strong distraction signal.",
  absent: "No study presence detected.",
  staring_at_camera: "Attention is on the coach instead of the work.",
  break_time: "The timer is in recovery mode.",
};

const confidenceByState: Record<UserState, number> = {
  focused: 0.82,
  deep_focus: 0.9,
  looking_away: 0.76,
  head_down: 0.74,
  phone_detected: 0.88,
  absent: 0.92,
  staring_at_camera: 0.8,
  break_time: 1,
};

export function createMockDetection(state: UserState): DetectionSnapshot {
  return {
    state,
    confidence: confidenceByState[state],
    source: "mock",
    updatedAt: Date.now(),
  };
}

export function isDistractingState(state: UserState): boolean {
  return [
    "looking_away",
    "head_down",
    "phone_detected",
    "absent",
    "staring_at_camera",
  ].includes(state);
}

export function isLockedInState(state: UserState): boolean {
  return state === "focused" || state === "deep_focus";
}
