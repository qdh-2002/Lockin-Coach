import { getCoachAssetSrc } from "../../lib/coachAssets";
import type { CSSProperties } from "react";
import type {
  AvatarAnimation,
  AvatarEmotion,
  CoachPresence,
  PersonaId,
} from "../../types";

interface CoachLayerProps {
  animation: AvatarAnimation;
  emotion: AvatarEmotion;
  isSpeaking: boolean;
  persona: PersonaId;
  presence: CoachPresence;
  shouldAppear: boolean;
}

const presenceStyles: Record<CoachPresence, string> = {
  hidden: "opacity-0 translate-x-[-40%] translate-y-8 scale-75",
  peek: "opacity-75 translate-x-[-22%] translate-y-2 scale-90",
  doorway: "opacity-95 translate-x-[-6%] translate-y-0 scale-100",
  intervene: "opacity-100 translate-x-[2%] -translate-y-2 scale-110",
  converse: "opacity-100 translate-x-[-2%] translate-y-0 scale-105",
  leave: "opacity-0 translate-x-[20%] translate-y-4 scale-90",
};

const emotionPoseTilt: Record<AvatarEmotion, string> = {
  neutral: "0deg",
  encouraging: "-1deg",
  strict: "1deg",
  concerned: "0deg",
  proud: "-2deg",
};

const animationClass: Record<AvatarAnimation, string> = {
  idle: "coach-animation-idle",
  peek_in: "coach-animation-peek_in",
  step_in: "coach-animation-step_in",
  nod: "coach-animation-nod",
  shake_head: "coach-animation-shake_head",
  point: "coach-animation-point",
  step_out: "coach-animation-step_out",
};

export function CoachLayer({
  animation,
  emotion,
  isSpeaking,
  persona,
  presence,
  shouldAppear,
}: CoachLayerProps) {
  const visible = shouldAppear && presence !== "hidden";

  return (
    <div
      className={`pointer-events-none absolute bottom-[22vh] left-[52%] z-20 flex w-[min(48vw,17rem)] min-w-[9rem] max-w-[24rem] -translate-x-1/2 items-end justify-center transition-all duration-700 ease-out sm:bottom-[12vh] sm:left-[56%] sm:w-[min(31vw,18rem)] md:left-[54%] lg:bottom-[4vh] lg:left-[52%] lg:w-[min(26vw,24rem)] ${presenceStyles[presence]}`}
      aria-hidden={!visible}
    >
      <div className="absolute bottom-4 left-1/2 h-16 w-[68%] -translate-x-1/2 rounded-full bg-black/45 blur-2xl" />
      <img
        key={`${persona}-${emotion}`}
        src={getCoachAssetSrc(persona, emotion)}
        alt=""
        style={{ "--coach-tilt": emotionPoseTilt[emotion] } as CSSProperties}
        className={`coach-portrait relative z-10 h-auto max-h-[74vh] w-full object-contain drop-shadow-[0_32px_38px_rgba(0,0,0,0.48)] transition duration-500 ${animationClass[animation]} ${
          isSpeaking ? "coach-portrait-speaking" : ""
        }`}
      />
      <div className="pointer-events-none absolute inset-x-[22%] bottom-[18%] z-0 h-[58%] rounded-full bg-amber-200/10 blur-3xl" />
    </div>
  );
}
