import type { CoachMood, CoachPresence, PersonaId, SessionPhase, UserState } from "../types";

interface CoachAssetSet {
  folder: string;
  label: string;
}

export const coachAssetSets: Record<PersonaId, CoachAssetSet> = {
  strict_german: {
    folder: "strict_discipline_coach",
    label: "Strict Discipline Coach",
  },
  high_expectation_parent: {
    folder: "high_expectation_parent",
    label: "High Expectation Parent",
  },
  homeroom_teacher: {
    folder: "homeroom_teacher",
    label: "Homeroom Teacher",
  },
  gentle_mentor: {
    folder: "gentle_mentor",
    label: "Gentle Mentor",
  },
  cold_professor: {
    folder: "cold_professor",
    label: "Cold Professor",
  },
};

export function getCoachAssetSrc(persona: PersonaId, mood: CoachMood): string {
  return `/assets/coaches/${coachAssetSets[persona].folder}/${mood}.webp`;
}

interface CoachMoodInput {
  phase: SessionPhase;
  presence: CoachPresence;
  score: number;
  userState: UserState;
}

export function getCoachMood({
  phase,
  presence,
  score,
  userState,
}: CoachMoodInput): CoachMood {
  if (presence === "converse") {
    return "encouraging";
  }

  if (phase === "break" || userState === "break_time") {
    return "encouraging";
  }

  if (userState === "deep_focus" && score >= 84) {
    return "proud";
  }

  if (userState === "focused") {
    return score >= 86 ? "proud" : "encouraging";
  }

  if (userState === "phone_detected" || userState === "absent") {
    return "concerned";
  }

  if (presence === "intervene" || score < 30) {
    return "strict";
  }

  if (userState === "head_down") {
    return "concerned";
  }

  if (userState === "looking_away" || userState === "staring_at_camera") {
    return "strict";
  }

  return "neutral";
}
