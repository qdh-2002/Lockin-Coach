import type {
  AttentionState,
  AvatarAgentAction,
  AvatarAgentInput,
  CoachPresence,
  LanguageCode,
} from "../types";
import { generateConversationReply } from "./conversationEngine";

const checkInPrompts: Record<LanguageCode, string[]> = {
  en: [
    "Still working? What are you working on right now?",
    "You drifted a little. Tell me what task you are on.",
    "Quick check. Are you still studying?",
  ],
  "zh-CN": [
    "还在学习吗？你现在具体在做什么？",
    "你刚才有点走神。告诉我你正在做哪个任务。",
    "快速确认一下，你还在学习吗？",
  ],
  ja: [
    "まだ作業中ですか？今何をしていますか？",
    "少しそれました。今の課題を言ってください。",
    "確認です。まだ勉強していますか？",
  ],
  de: [
    "Arbeitest du noch? Woran genau?",
    "Du bist kurz abgedriftet. Welche Aufgabe machst du?",
    "Kurzer Check. Lernst du noch?",
  ],
};

const repeatedPrompts: Record<LanguageCode, string[]> = {
  en: [
    "This is the third check-in. You need to decide: work or break.",
    "You keep drifting. Set one concrete goal for the next ten minutes.",
    "Tell me the exact task. Then do only that.",
  ],
  "zh-CN": [
    "这是第三次提醒。现在决定：学习，还是休息。",
    "你一直在漂移。给接下来十分钟定一个具体目标。",
    "说出准确任务，然后只做那一件。",
  ],
  ja: [
    "三回目の確認です。勉強か休憩か、決めましょう。",
    "何度もそれています。次の十分の具体目標を一つ決めて。",
    "正確な課題を言って。それだけをやりましょう。",
  ],
  de: [
    "Das ist der dritte Check-in. Entscheide: Arbeit oder Pause.",
    "Du driftest wiederholt. Setze ein konkretes Ziel für zehn Minuten.",
    "Sag die genaue Aufgabe. Dann nur diese.",
  ],
};

const returnPrompts: Record<LanguageCode, string[]> = {
  en: [
    "You are back. Ready to continue?",
    "Welcome back. Are you returning to the task?",
    "Back in the room. What is the next step?",
  ],
  "zh-CN": [
    "你回来了。准备继续吗？",
    "欢迎回来。现在回到任务吗？",
    "回到学习区了。下一步是什么？",
  ],
  ja: [
    "戻りましたね。続ける準備はできていますか？",
    "おかえりなさい。課題に戻りますか？",
    "部屋に戻りました。次の一歩は何ですか？",
  ],
  de: [
    "Du bist zurück. Bereit weiterzumachen?",
    "Willkommen zurück. Gehst du zur Aufgabe zurück?",
    "Zurück im Raum. Was ist der nächste Schritt?",
  ],
};

const manualCallPrompts: Record<LanguageCode, string[]> = {
  en: [
    "I am at the door. Tell me what you need.",
    "I am listening. What should we fix?",
    "Speak. What is blocking the work?",
  ],
  "zh-CN": [
    "我在门口。告诉我你需要什么。",
    "我在听。我们要解决什么？",
    "说吧。是什么卡住了学习？",
  ],
  ja: [
    "ドアにいます。何が必要ですか？",
    "聞いています。何を直しましょう？",
    "話してください。何が作業を止めていますか？",
  ],
  de: [
    "Ich bin an der Tür. Was brauchst du?",
    "Ich höre zu. Was sollen wir lösen?",
    "Sprich. Was blockiert die Arbeit?",
  ],
};

const calmPrompts: Record<LanguageCode, string[]> = {
  en: [
    "Good. I will stay out of your way.",
    "You are locked in. I am leaving you alone.",
    "Steady. I will keep quiet.",
  ],
  "zh-CN": [
    "很好。我先不打扰。",
    "你进入状态了。我会保持安静。",
    "很稳。我先离开。",
  ],
  ja: [
    "いい集中です。邪魔しません。",
    "集中に入っています。静かにします。",
    "安定しています。私は離れます。",
  ],
  de: [
    "Gut. Ich halte mich raus.",
    "Du bist drin. Ich lasse dich arbeiten.",
    "Stabil. Ich bleibe ruhig.",
  ],
};

function chooseVariant(input: AvatarAgentInput, variants: string[]): string {
  const recentCoachMessages = input.recentCoachMessages ?? [];

  return (
    variants.find((variant) => !recentCoachMessages.includes(variant)) ??
    variants[(recentCoachMessages.length + 1) % variants.length]
  );
}

function wasRecentlyInterrupted(lastInterventionAt?: number): boolean {
  return typeof lastInterventionAt === "number" && Date.now() - lastInterventionAt < 45_000;
}

function presenceFromAttention(
  attentionState: AttentionState,
  input: AvatarAgentInput,
): CoachPresence {
  if (input.sessionPhase === "break") {
    return "doorway";
  }

  if (attentionState === "absent") {
    return "hidden";
  }

  if (attentionState === "possibly_distracted") {
    return input.recentInterruptions >= 2 ? "intervene" : "doorway";
  }

  if (attentionState === "uncertain") {
    return "peek";
  }

  return "hidden";
}

export function getAvatarAgentAction(input: AvatarAgentInput): AvatarAgentAction {
  const language = input.language.code;

  if (input.userMessage?.trim()) {
    const reply = generateConversationReply(input);

    return {
      shouldAppear: true,
      presence: "converse",
      emotion: reply.emotion,
      message: reply.message,
      animation: reply.animation,
      speak: true,
      listen: !reply.shouldEndConversation,
      shouldEndConversation: reply.shouldEndConversation,
    };
  }

  if (input.manualCall) {
    return {
      shouldAppear: true,
      presence: "converse",
      emotion: "neutral",
      message: chooseVariant(input, manualCallPrompts[language]),
      animation: "step_in",
      speak: true,
      listen: true,
    };
  }

  if (input.recoveringFocus) {
    return {
      shouldAppear: true,
      presence: "converse",
      emotion: "encouraging",
      message: chooseVariant(input, returnPrompts[language]),
      animation: "step_in",
      speak: true,
      listen: true,
    };
  }

  const presence = presenceFromAttention(input.attentionState, input);

  if (
    presence === "hidden" &&
    (input.attentionState === "locked_in" || input.attentionState === "probably_focused")
  ) {
    return {
      shouldAppear: false,
      presence: input.recoveringFocus ? "leave" : "hidden",
      emotion: input.attentionState === "locked_in" ? "proud" : "neutral",
      message: chooseVariant(input, calmPrompts[language]),
      animation: "idle",
      speak: false,
    };
  }

  if (presence === "hidden") {
    return {
      shouldAppear: false,
      presence,
      emotion: "neutral",
      message: "",
      animation: "idle",
      speak: false,
    };
  }

  if (presence === "peek") {
    return {
      shouldAppear: true,
      presence,
      emotion: "neutral",
      message: "",
      animation: "peek_in",
      speak: false,
    };
  }

  if (wasRecentlyInterrupted(input.lastInterventionAt)) {
    return {
      shouldAppear: false,
      presence: "hidden",
      emotion: "neutral",
      message: "",
      animation: "idle",
      speak: false,
    };
  }

  const variants =
    input.recentInterruptions >= 2
      ? repeatedPrompts[language]
      : checkInPrompts[language];

  return {
    shouldAppear: true,
    presence,
    emotion: input.recentInterruptions >= 2 ? "strict" : "concerned",
    message: chooseVariant(input, variants),
    animation: input.recentInterruptions >= 2 ? "point" : "step_in",
    speak: true,
    listen: true,
  };
}
