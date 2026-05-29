import type { AttentionState } from "../types";

export interface AttentionSmoothingState {
  candidate: AttentionState;
  candidateSince: number;
  current: AttentionState;
}

const transitionDelayMs: Record<AttentionState, number> = {
  locked_in: 4_000,
  probably_focused: 2_000,
  uncertain: 2_400,
  possibly_distracted: 2_800,
  absent: 1_800,
};

export function createAttentionSmoothingState(
  timestamp = performance.now(),
): AttentionSmoothingState {
  return {
    candidate: "probably_focused",
    candidateSince: timestamp,
    current: "probably_focused",
  };
}

export function smoothAttentionState(
  previous: AttentionSmoothingState,
  nextCandidate: AttentionState,
  timestamp: number,
): AttentionSmoothingState {
  if (nextCandidate !== previous.candidate) {
    return {
      ...previous,
      candidate: nextCandidate,
      candidateSince: timestamp,
    };
  }

  const requiredDelay = transitionDelayMs[nextCandidate];

  if (
    nextCandidate !== previous.current &&
    timestamp - previous.candidateSince >= requiredDelay
  ) {
    return {
      ...previous,
      current: nextCandidate,
    };
  }

  return previous;
}
