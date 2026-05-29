import type {
  CoachPresence,
  LanguageCode,
  LanguageOption,
  Persona,
  PersonaId,
  SessionPhase,
  UserState,
} from "../types";

export const personas: Persona[] = [
  {
    id: "strict_german",
    name: "Strict Discipline Coach",
    description: "Precise, disciplined, and direct without being cruel.",
    accentColor: "bg-red-500",
  },
  {
    id: "high_expectation_parent",
    name: "High Expectation Parent",
    description: "Warm high standards with a firm, family-style nudge.",
    accentColor: "bg-amber-500",
  },
  {
    id: "homeroom_teacher",
    name: "Homeroom Teacher",
    description: "Structured, watchful, and practical.",
    accentColor: "bg-sky-500",
  },
  {
    id: "gentle_mentor",
    name: "Gentle Mentor",
    description: "Calm guidance with low pressure.",
    accentColor: "bg-emerald-500",
  },
  {
    id: "cold_professor",
    name: "Cold Professor",
    description: "Sparse, analytical, and unsentimental.",
    accentColor: "bg-zinc-700",
  },
];

export const languages: LanguageOption[] = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "zh-CN", label: "Simplified Chinese", nativeLabel: "简体中文" },
  { code: "ja", label: "Japanese", nativeLabel: "日本語" },
  { code: "de", label: "German", nativeLabel: "Deutsch" },
];

const stateMessages: Record<LanguageCode, Record<UserState, string>> = {
  en: {
    deep_focus: "Good. Stay in the zone. I'll stay quiet.",
    focused: "Nice. Keep going.",
    looking_away: "Eyes back on the task.",
    head_down: "Still with me? Reset your posture.",
    phone_detected: "Phone detected. Put it away and return to work.",
    absent: "You left the session. Come back and continue.",
    staring_at_camera: "Don't look at me. Look at your work.",
    break_time: "Break time. Stretch a little.",
  },
  "zh-CN": {
    deep_focus: "很好，你已经进入状态了。我先不打扰你。",
    focused: "不错，继续保持。",
    looking_away: "注意力回来，继续看任务。",
    head_down: "还在学习吗？调整一下姿势。",
    phone_detected: "检测到手机。先放下，回到学习。",
    absent: "你离开了学习区域。回来继续。",
    staring_at_camera: "别盯着我，看你的任务。",
    break_time: "休息时间到了，起来活动一下。",
  },
  ja: {
    deep_focus: "いい集中です。このまま続けて。私は静かにしています。",
    focused: "いい調子です。続けましょう。",
    looking_away: "視線を課題に戻しましょう。",
    head_down: "大丈夫ですか？姿勢を整えましょう。",
    phone_detected: "スマホを検知しました。置いて作業に戻りましょう。",
    absent: "席を離れています。戻って続けましょう。",
    staring_at_camera: "私ではなく、課題を見ましょう。",
    break_time: "休憩時間です。少し体を伸ばしましょう。",
  },
  de: {
    deep_focus: "Gut. Bleib im Fluss. Ich halte mich zurück.",
    focused: "Sauber. Weiter so.",
    looking_away: "Augen zurück zur Aufgabe.",
    head_down: "Noch dabei? Richte deine Haltung neu aus.",
    phone_detected: "Telefon erkannt. Weglegen und zurück an die Arbeit.",
    absent: "Du hast die Sitzung verlassen. Komm zurück und mach weiter.",
    staring_at_camera: "Nicht mich ansehen. Sieh auf deine Arbeit.",
    break_time: "Pause. Streck dich kurz.",
  },
};

type PersonaVoice = Record<
  LanguageCode,
  Record<"peek" | "doorway" | "intervene" | "converse" | "break", string>
>;

const personaVoices: Record<PersonaId, PersonaVoice> = {
  strict_german: {
    en: {
      peek: "Order and rhythm.",
      doorway: "Discipline now.",
      intervene: "No negotiation. Reset immediately.",
      converse: "Be brief. Then execute.",
      break: "Recover with purpose.",
    },
    "zh-CN": {
      peek: "保持节奏和秩序。",
      doorway: "现在拿出纪律。",
      intervene: "不要拖延，立刻回到任务。",
      converse: "说清楚，然后执行。",
      break: "有目的地休息。",
    },
    ja: {
      peek: "秩序とリズムを保って。",
      doorway: "今は規律です。",
      intervene: "言い訳なし。すぐ戻りましょう。",
      converse: "短く話して、実行へ。",
      break: "目的を持って休みましょう。",
    },
    de: {
      peek: "Ordnung und Rhythmus.",
      doorway: "Jetzt Disziplin.",
      intervene: "Keine Verhandlung. Sofort neu starten.",
      converse: "Kurz sprechen, dann ausführen.",
      break: "Erhole dich mit Absicht.",
    },
  },
  high_expectation_parent: {
    en: {
      peek: "High standards, steady heart.",
      doorway: "You can do better than this moment.",
      intervene: "Put the distraction down. Your future self is watching.",
      converse: "Tell me the blocker, then we solve it.",
      break: "Rest well, then come back strong.",
    },
    "zh-CN": {
      peek: "要求高一点，心态稳一点。",
      doorway: "你可以做得比这一刻更好。",
      intervene: "先放下分心的东西。未来的你会感谢现在的你。",
      converse: "说出卡点，我们马上解决。",
      break: "好好休息，等下继续加油。",
    },
    ja: {
      peek: "基準は高く、心は落ち着いて。",
      doorway: "今より良くできます。",
      intervene: "気を散らすものを置いて。未来の自分が見ています。",
      converse: "詰まっている所を言って。一緒に解きます。",
      break: "しっかり休んで、また戻りましょう。",
    },
    de: {
      peek: "Hoher Anspruch, ruhiger Kopf.",
      doorway: "Du kannst diesen Moment besser nutzen.",
      intervene: "Leg die Ablenkung weg. Dein zukünftiges Ich zählt auf dich.",
      converse: "Sag mir den Blocker, dann lösen wir ihn.",
      break: "Ruh dich gut aus, dann stark zurück.",
    },
  },
  homeroom_teacher: {
    en: {
      peek: "Stay with the assignment.",
      doorway: "Let's get back on track.",
      intervene: "Reset the room, reset the work.",
      converse: "Tell me what you need for the next step.",
      break: "Take five and return on time.",
    },
    "zh-CN": {
      peek: "继续跟住作业。",
      doorway: "我们回到正轨。",
      intervene: "整理环境，重新开始。",
      converse: "告诉我下一步需要什么。",
      break: "休息五分钟，按时回来。",
    },
    ja: {
      peek: "課題に集中しましょう。",
      doorway: "軌道に戻りましょう。",
      intervene: "環境を整えて、作業を再開。",
      converse: "次の一歩に必要なことを教えて。",
      break: "少し休んで、時間通りに戻りましょう。",
    },
    de: {
      peek: "Bleib bei der Aufgabe.",
      doorway: "Zurück auf Kurs.",
      intervene: "Raum ordnen, Arbeit neu starten.",
      converse: "Sag, was du für den nächsten Schritt brauchst.",
      break: "Fünf Minuten Pause, dann pünktlich zurück.",
    },
  },
  gentle_mentor: {
    en: {
      peek: "One breath, one task.",
      doorway: "Gently return to the next step.",
      intervene: "Pause, breathe, and choose the work again.",
      converse: "I'm here. Name the next tiny step.",
      break: "Let your mind loosen for a minute.",
    },
    "zh-CN": {
      peek: "一次呼吸，一个任务。",
      doorway: "温和地回到下一步。",
      intervene: "停一下，呼吸，再选择回到学习。",
      converse: "我在。说出下一小步。",
      break: "让大脑放松一分钟。",
    },
    ja: {
      peek: "ひと呼吸、ひとつの課題。",
      doorway: "ゆっくり次の一歩へ戻りましょう。",
      intervene: "止まって、呼吸して、もう一度学習を選びましょう。",
      converse: "ここにいます。次の小さな一歩を言って。",
      break: "少し心をゆるめましょう。",
    },
    de: {
      peek: "Ein Atemzug, eine Aufgabe.",
      doorway: "Sanft zurück zum nächsten Schritt.",
      intervene: "Kurz atmen und die Arbeit wieder wählen.",
      converse: "Ich bin da. Nenne den nächsten kleinen Schritt.",
      break: "Lass den Kopf kurz locker.",
    },
  },
  cold_professor: {
    en: {
      peek: "Adequate. Continue.",
      doorway: "Attention has degraded. Correct it.",
      intervene: "The session is failing. Restore conditions.",
      converse: "State the problem. Remove ambiguity.",
      break: "Recovery period. Use it efficiently.",
    },
    "zh-CN": {
      peek: "可以。继续。",
      doorway: "注意力下降。请修正。",
      intervene: "本轮学习正在失效。恢复学习条件。",
      converse: "陈述问题，消除模糊。",
      break: "恢复时间。高效使用。",
    },
    ja: {
      peek: "十分です。続行。",
      doorway: "注意が低下しています。修正してください。",
      intervene: "セッションが崩れています。条件を戻してください。",
      converse: "問題を述べなさい。曖昧さを消す。",
      break: "回復時間です。効率よく使いなさい。",
    },
    de: {
      peek: "Ausreichend. Fortfahren.",
      doorway: "Aufmerksamkeit sinkt. Korrigieren.",
      intervene: "Die Sitzung scheitert. Bedingungen wiederherstellen.",
      converse: "Problem benennen. Unklarheit entfernen.",
      break: "Erholungsphase. Effizient nutzen.",
    },
  },
};

interface CoachMessageInput {
  persona: PersonaId;
  language: LanguageCode;
  state: UserState;
  score: number;
  phase: SessionPhase;
  presence: CoachPresence;
}

export function getCoachMessage({
  persona,
  language,
  state,
  score,
  phase,
  presence,
}: CoachMessageInput): string {
  const baseMessage = stateMessages[language][state];
  const voice = personaVoices[persona][language];

  if (phase === "break" || state === "break_time") {
    return `${baseMessage} ${voice.break}`;
  }

  if (state === "deep_focus" && score >= 90) {
    return baseMessage;
  }

  if (presence === "intervene") {
    return `${baseMessage} ${voice.intervene}`;
  }

  if (presence === "doorway" || presence === "leave") {
    return `${baseMessage} ${voice.doorway}`;
  }

  if (presence === "peek") {
    return `${baseMessage} ${voice.peek}`;
  }

  if (presence === "converse") {
    return `${baseMessage} ${voice.converse}`;
  }

  return baseMessage;
}

export function getPersonaById(personaId: PersonaId): Persona {
  return personas.find((persona) => persona.id === personaId) ?? personas[0];
}

export function getLanguageByCode(languageCode: LanguageCode): LanguageOption {
  return languages.find((language) => language.code === languageCode) ?? languages[0];
}
