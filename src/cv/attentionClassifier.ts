import type { AttentionState, CVSignals } from "../types";

export const initialCVSignals: CVSignals = {
  faceVisible: false,
  poseVisible: false,
  headPitch: null,
  headYaw: null,
  headStability: 1,
  postureStability: 1,
  secondsFaceMissing: 0,
  secondsLookingAway: 0,
  secondsHeadDown: 0,
  confidence: 0,
};

export function classifyAttention(
  signals: CVSignals,
  stableFocusedSeconds: number,
): AttentionState {
  if (signals.secondsFaceMissing >= 9) {
    return "absent";
  }

  if (signals.secondsHeadDown >= 8 || signals.secondsLookingAway >= 6) {
    return "possibly_distracted";
  }

  if (
    signals.faceVisible &&
    (signals.headStability < 0.42 || signals.postureStability < 0.38) &&
    signals.confidence >= 0.35
  ) {
    return "uncertain";
  }

  if (
    signals.faceVisible &&
    signals.poseVisible &&
    stableFocusedSeconds >= 120 &&
    signals.confidence >= 0.68
  ) {
    return "locked_in";
  }

  if (signals.faceVisible || signals.poseVisible) {
    return "probably_focused";
  }

  return "uncertain";
}

export function attentionToScoreDelta(attentionState: AttentionState): number {
  const deltas: Record<AttentionState, number> = {
    locked_in: 2.6,
    probably_focused: 0.9,
    uncertain: -0.5,
    possibly_distracted: -2.7,
    absent: -4.8,
  };

  return deltas[attentionState];
}
