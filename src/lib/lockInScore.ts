import type { AttentionState, CoachPresence, SessionPhase, UserState } from "../types";
import { attentionToScoreDelta } from "../cv/attentionClassifier";

const scoreDeltas: Record<UserState, number> = {
  deep_focus: 3.6,
  focused: 1.15,
  looking_away: -1.2,
  head_down: -2.8,
  staring_at_camera: -2.55,
  phone_detected: -7,
  absent: -7.4,
  break_time: 0,
};

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function getScoreDelta(state: UserState): number {
  return scoreDeltas[state];
}

export function calculateNextLockInScore(
  currentScore: number,
  state: UserState,
  phase: SessionPhase,
  elapsedMs = 1000,
): number {
  const seconds = elapsedMs / 1000;

  if (phase === "break" || state === "break_time") {
    const recoveryTarget = currentScore < 72 ? currentScore + 0.45 * seconds : currentScore;
    return Number(clampScore(recoveryTarget).toFixed(1));
  }

  const targetScore = currentScore + scoreDeltas[state] * seconds;
  const smoothing = 0.38;
  const smoothed = currentScore + (targetScore - currentScore) * smoothing;

  return Number(clampScore(smoothed).toFixed(1));
}

export function calculateNextLockInScoreFromAttention(
  currentScore: number,
  attentionState: AttentionState,
  phase: SessionPhase,
  elapsedMs = 1000,
): number {
  const seconds = elapsedMs / 1000;

  if (phase === "break") {
    const recoveryTarget = currentScore < 72 ? currentScore + 0.4 * seconds : currentScore;
    return Number(clampScore(recoveryTarget).toFixed(1));
  }

  const targetScore = currentScore + attentionToScoreDelta(attentionState) * seconds;
  const smoothing = 0.34;
  const smoothed = currentScore + (targetScore - currentScore) * smoothing;

  return Number(clampScore(smoothed).toFixed(1));
}

export function getCoachPresence(
  score: number,
  state: UserState,
  phase: SessionPhase,
): CoachPresence {
  if (state === "phone_detected" || state === "absent") {
    return "intervene";
  }

  if (phase === "break" || state === "break_time") {
    return "doorway";
  }

  if (state === "deep_focus") {
    return score >= 76 ? "hidden" : "leave";
  }

  if (state === "looking_away") {
    return score >= 58 ? "peek" : "doorway";
  }

  if (state === "head_down" || state === "staring_at_camera") {
    return score >= 34 ? "doorway" : "intervene";
  }

  if (score < 20) {
    return "intervene";
  }

  if (score < 45) {
    return "doorway";
  }

  if (score < 70) {
    return "peek";
  }

  return "hidden";
}

export function getScoreTone(score: number): "great" | "steady" | "wobble" | "danger" {
  if (score >= 80) {
    return "great";
  }

  if (score >= 60) {
    return "steady";
  }

  if (score >= 30) {
    return "wobble";
  }

  return "danger";
}
