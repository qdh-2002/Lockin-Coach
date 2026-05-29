import type {
  AvatarAgentInput,
  AvatarAnimation,
  AvatarEmotion,
  LanguageCode,
  PersonaId,
} from "../types";

type ConversationIntent =
  | "studying"
  | "break"
  | "motivation"
  | "tired"
  | "quiz"
  | "progress"
  | "confused"
  | "distracted"
  | "check_in";

export interface ConversationReply {
  animation: AvatarAnimation;
  emotion: AvatarEmotion;
  message: string;
  shouldEndConversation?: boolean;
}

const personaOpeners: Record<PersonaId, Record<LanguageCode, string>> = {
  strict_german: {
    en: "Briefly.",
    "zh-CN": "简短说。",
    ja: "短く。",
    de: "Kurz.",
  },
  high_expectation_parent: {
    en: "I am listening.",
    "zh-CN": "我在听。",
    ja: "聞いています。",
    de: "Ich höre zu.",
  },
  homeroom_teacher: {
    en: "Let's sort it out.",
    "zh-CN": "我们来理清楚。",
    ja: "整理しましょう。",
    de: "Wir ordnen das.",
  },
  gentle_mentor: {
    en: "I'm here.",
    "zh-CN": "我在。",
    ja: "ここにいます。",
    de: "Ich bin da.",
  },
  cold_professor: {
    en: "State the issue.",
    "zh-CN": "陈述问题。",
    ja: "問題を述べなさい。",
    de: "Problem benennen.",
  },
};

function classifyIntent(message: string): ConversationIntent {
  const normalized = message.toLowerCase();

  if (/\byes\b|\byeah\b|\bok\b|\bokay\b|\bja\b|studying|working|reading|notes|homework|学习|继续|做题|看书|勉強|読ん|はい|arbeiten|lernen/.test(normalized)) {
    return "studying";
  }

  if (/break|pause|rest|休息|休憩|休み|pausieren/.test(normalized)) {
    return "break";
  }

  if (/phone|scroll|youtube|tiktok|instagram|message|texting|手机|刷|视频|携帯|スマホ|scrollen|handy/.test(normalized)) {
    return "distracted";
  }

  if (/tired|sleepy|exhausted|burned|累|困|疲れ|眠い|müde|erschöpft/.test(normalized)) {
    return "tired";
  }

  if (/motivat|encourage|hype|加油|鼓励|やる気|励ま|motivier/.test(normalized)) {
    return "motivation";
  }

  if (/quiz|test me|问我|提问|小测|クイズ|質問して|abfragen/.test(normalized)) {
    return "quiz";
  }

  if (/how am i|how.*doing|progress|score|怎么样|做得如何|どう|進捗|fortschritt|wie.*laufe/.test(normalized)) {
    return "progress";
  }

  if (/stuck|confused|don't know|dont know|lost|卡住|不懂|迷茫|詰ま|わから|迷子|fest|verwirrt/.test(normalized)) {
    return "confused";
  }

  return "check_in";
}

function chooseVariant(
  variants: string[],
  recentCoachMessages: string[] = [],
): string {
  return (
    variants.find((variant) => !recentCoachMessages.includes(variant)) ??
    variants[(recentCoachMessages.length + 1) % variants.length]
  );
}

function getProgressLine(input: AvatarAgentInput): Record<LanguageCode, string> {
  const score = Math.round(input.lockInScore);
  const minutes = input.minutesFocused;
  const streak = Math.floor(input.focusStreak / 60);

  return {
    en: `You are at ${score}/100, with ${minutes} focused minutes and a ${streak} minute streak.`,
    "zh-CN": `你现在是 ${score}/100，已专注 ${minutes} 分钟，连续专注 ${streak} 分钟。`,
    ja: `現在は ${score}/100、集中 ${minutes} 分、連続 ${streak} 分です。`,
    de: `Du stehst bei ${score}/100, mit ${minutes} Fokusminuten und ${streak} Minuten Serie.`,
  };
}

export function generateConversationReply(input: AvatarAgentInput): ConversationReply {
  const language = input.language.code;
  const persona = input.persona.id;
  const opener = personaOpeners[persona][language];
  const intent = classifyIntent(input.userMessage ?? "");
  const progressLine = getProgressLine(input)[language];
  const recentCoachMessages = input.recentCoachMessages ?? [];

  const messages: Record<ConversationIntent, Record<LanguageCode, string[]>> = {
    studying: {
      en: [
        "Good. Continue for ten more minutes. I will stay out of your way.",
        "Alright. I will leave you alone. Stay with it.",
        "Fair enough. Back to work.",
      ],
      "zh-CN": [
        "很好。继续十分钟，我先不打扰。",
        "可以。我离开一下，你继续保持。",
        "那就回到任务，只做这一件事。",
      ],
      ja: [
        "いいです。あと十分続けて。私は邪魔しません。",
        "わかりました。私は離れます。そのまま続けて。",
        "では作業へ戻りましょう。それだけです。",
      ],
      de: [
        "Gut. Zehn Minuten weiter. Ich halte mich raus.",
        "In Ordnung. Ich lasse dich arbeiten. Bleib dabei.",
        "Einverstanden. Zurück zur Arbeit.",
      ],
    },
    break: {
      en: [
        "Take a short reset, then come back.",
        "Stand up, breathe, and return in two minutes.",
        "You can pause, but do not disappear.",
      ],
      "zh-CN": [
        "短暂重置一下，然后回来。",
        "站起来，呼吸，两分钟后回来。",
        "可以暂停，但不要消失。",
      ],
      ja: [
        "短くリセットして、戻りましょう。",
        "立って、呼吸して、二分後に戻って。",
        "休んでもいい。ただし消えないこと。",
      ],
      de: [
        "Kurzer Reset, dann zurück.",
        "Aufstehen, atmen, in zwei Minuten zurück.",
        "Du darfst pausieren, aber nicht verschwinden.",
      ],
    },
    tired: {
      en: [
        "Lower the target: two focused minutes, then reassess.",
        "Do a short reset. Water, posture, one small task.",
        "You are tired, not finished. Choose the next small step.",
      ],
      "zh-CN": [
        "先降低目标：专注两分钟，再判断。",
        "短暂重置：喝水、调整姿势、做一个小步骤。",
        "你是累了，不是结束了。选下一小步。",
      ],
      ja: [
        "目標を下げて。まず二分集中して、それから判断。",
        "短くリセット。水、姿勢、小さな一歩。",
        "疲れているだけで、終わりではありません。次の小さな一歩を選んで。",
      ],
      de: [
        "Ziel senken: zwei Minuten Fokus, dann neu prüfen.",
        "Kurzer Reset: Wasser, Haltung, eine kleine Aufgabe.",
        "Du bist müde, nicht fertig. Wähle den nächsten kleinen Schritt.",
      ],
    },
    motivation: {
      en: [
        "Momentum comes after action. Start the next visible step.",
        "One concrete goal for ten minutes. Begin now.",
        "Make the task smaller until it becomes impossible to avoid.",
      ],
      "zh-CN": [
        "动力是在行动之后出现的。从眼前下一步开始。",
        "接下来十分钟只定一个具体目标。现在开始。",
        "把任务缩小，小到无法逃避。",
      ],
      ja: [
        "勢いは行動の後に来ます。目の前の一歩から。",
        "十分間、一つだけ具体的な目標。今始めて。",
        "避けられないほど課題を小さくしましょう。",
      ],
      de: [
        "Schwung kommt nach Handlung. Starte den nächsten sichtbaren Schritt.",
        "Ein konkretes Ziel für zehn Minuten. Jetzt beginnen.",
        "Mach die Aufgabe so klein, dass Ausweichen schwerer wird.",
      ],
    },
    quiz: {
      en: [
        "Quick quiz: explain the main idea you just studied in one sentence.",
        "Question: what is the next concept you need to prove you understand?",
        "Teach it back to me in one clear sentence.",
      ],
      "zh-CN": [
        "快速提问：用一句话解释你刚学的核心概念。",
        "问题：下一个你需要证明自己理解的概念是什么？",
        "用一句清楚的话讲给我听。",
      ],
      ja: [
        "小テストです。今学んだ要点を一文で説明して。",
        "質問です。次に理解を確認すべき概念は何ですか？",
        "一文で私に教え返してください。",
      ],
      de: [
        "Kurztest: Erkläre die Hauptidee von eben in einem Satz.",
        "Frage: Welches Konzept musst du als nächstes wirklich verstehen?",
        "Lehre es mir in einem klaren Satz zurück.",
      ],
    },
    progress: {
      en: [
        `${progressLine} Keep the next ten minutes clean.`,
        `${progressLine} Your next move matters more than the number.`,
        `${progressLine} Set one concrete task and continue.`,
      ],
      "zh-CN": [
        `${progressLine} 接下来十分钟保持干净专注。`,
        `${progressLine} 下一步行动比数字更重要。`,
        `${progressLine} 定一个具体任务，然后继续。`,
      ],
      ja: [
        `${progressLine} 次の十分をきれいに集中しましょう。`,
        `${progressLine} 数字より次の行動が大事です。`,
        `${progressLine} 具体的な課題を一つ決めて続けて。`,
      ],
      de: [
        `${progressLine} Halte die nächsten zehn Minuten sauber.`,
        `${progressLine} Der nächste Schritt zählt mehr als die Zahl.`,
        `${progressLine} Setze eine konkrete Aufgabe und weiter.`,
      ],
    },
    confused: {
      en: [
        "Good, name the smallest unclear part. Solve only that.",
        "Write the problem in one sentence, then check the first missing step.",
        "Do not wrestle the whole topic. Pick the first confused line.",
      ],
      "zh-CN": [
        "好，说出最不清楚的那一小块。只解决那一块。",
        "用一句话写下问题，然后找第一个缺失步骤。",
        "不要和整个主题硬扛。先选第一行不懂的地方。",
      ],
      ja: [
        "いいです。一番わからない小さい部分を言って。そこだけ解きましょう。",
        "問題を一文で書いて、最初に抜けている手順を確認して。",
        "全体と戦わないで。最初に迷った一行を選んで。",
      ],
      de: [
        "Gut. Benenne den kleinsten unklaren Teil. Nur den lösen.",
        "Schreibe das Problem in einem Satz, dann prüfe den ersten fehlenden Schritt.",
        "Nicht mit dem ganzen Thema ringen. Nimm die erste verwirrende Zeile.",
      ],
    },
    distracted: {
      en: [
        "Close the distraction. Say the exact task, then return to it.",
        "Put it away. One task, ten clean minutes.",
        "Good catch. Remove the trigger and continue.",
      ],
      "zh-CN": [
        "关掉干扰。说出准确任务，然后回去做。",
        "先放下。一个任务，干净专注十分钟。",
        "发现得好。移开诱因，然后继续。",
      ],
      ja: [
        "気をそらすものを閉じて。正確な課題を言って、戻りましょう。",
        "それを置いて。一つの課題、きれいに十分。",
        "気づけました。原因を消して続けて。",
      ],
      de: [
        "Ablenkung schließen. Sag die genaue Aufgabe, dann zurück.",
        "Weg damit. Eine Aufgabe, zehn saubere Minuten.",
        "Gut erkannt. Auslöser entfernen und weiter.",
      ],
    },
    check_in: {
      en: [
        "Tell me the exact task. Then do only that.",
        "Pick one task, one tab, one next action.",
        "Name the blocker in one sentence.",
      ],
      "zh-CN": [
        "说出准确任务，然后只做那一件。",
        "选一个任务、一个页面、一个下一步。",
        "用一句话说出卡点。",
      ],
      ja: [
        "正確な課題を言って。それだけをやりましょう。",
        "課題を一つ、画面を一つ、次の行動を一つ。",
        "詰まりを一文で言って。",
      ],
      de: [
        "Sag die genaue Aufgabe. Dann nur diese.",
        "Eine Aufgabe, ein Tab, ein nächster Schritt.",
        "Benenne den Blocker in einem Satz.",
      ],
    },
  };

  const emotionByIntent: Record<ConversationIntent, AvatarEmotion> = {
    break: "encouraging",
    check_in: "neutral",
    confused: "concerned",
    distracted: input.recentInterruptions >= 2 ? "strict" : "concerned",
    motivation: "encouraging",
    progress: input.lockInScore >= 75 ? "proud" : "strict",
    quiz: "encouraging",
    studying: "encouraging",
    tired: "concerned",
  };
  const animationByIntent: Record<ConversationIntent, AvatarAnimation> = {
    break: "nod",
    check_in: "nod",
    confused: "nod",
    distracted: input.recentInterruptions >= 2 ? "point" : "shake_head",
    motivation: "point",
    progress: input.lockInScore >= 75 ? "nod" : "point",
    quiz: "point",
    studying: "nod",
    tired: "nod",
  };
  const body = chooseVariant(messages[intent][language], recentCoachMessages);
  const shouldUseOpener = persona === "strict_german" || persona === "cold_professor";

  return {
    animation: animationByIntent[intent],
    emotion: emotionByIntent[intent],
    message: shouldUseOpener ? `${opener} ${body}` : body,
    shouldEndConversation: intent === "studying" || intent === "break",
  };
}
