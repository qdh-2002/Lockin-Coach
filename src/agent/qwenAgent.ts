import type {
  AvatarAgentAction,
  AvatarAgentInput,
  AvatarAnimation,
  AvatarEmotion,
  LanguageCode,
  PersonaId,
} from "../types";
import { generateConversationReply, type ConversationReply } from "./conversationEngine";

type QwenProvider = "ollama" | "openai-compatible" | "disabled";

interface QwenConfig {
  apiKey?: string;
  baseUrl: string;
  model: string;
  provider: QwenProvider;
}

interface ChatMessage {
  content: string;
  role: "system" | "user" | "assistant";
}

interface QwenAgentResult {
  action: AvatarAgentAction;
  error: string | null;
  model: string;
  source: "qwen" | "local_rules";
}

const DEFAULT_MODEL = "qwen16";
const DEFAULT_OLLAMA_URL = "http://localhost:11434";
const REQUEST_TIMEOUT_MS = 14_000;

const languageNames: Record<LanguageCode, string> = {
  de: "German",
  en: "English",
  ja: "Japanese",
  "zh-CN": "Simplified Chinese",
};

const personaGuidance: Record<PersonaId, string> = {
  cold_professor:
    "Sparse, analytical, and unsentimental. Be precise, not cruel.",
  gentle_mentor:
    "Calm, supportive, and grounded. Help the user take the next small step.",
  high_expectation_parent:
    "Warm high standards. Be firm and practical without stereotypes or insults.",
  homeroom_teacher:
    "Structured, watchful, and practical. Keep the session organized.",
  strict_german:
    "Disciplined and direct. Be concise and firm without harshness or political imagery.",
};

const validEmotions: AvatarEmotion[] = [
  "neutral",
  "encouraging",
  "strict",
  "concerned",
  "proud",
];
const validAnimations: AvatarAnimation[] = [
  "idle",
  "peek_in",
  "step_in",
  "nod",
  "shake_head",
  "point",
  "step_out",
];

function getQwenConfig(): QwenConfig {
  const rawProvider =
    import.meta.env.VITE_LOCKIN_QWEN_PROVIDER?.toLowerCase() ?? "ollama";
  const provider: QwenProvider =
    rawProvider === "openai-compatible" || rawProvider === "disabled"
      ? rawProvider
      : "ollama";
  const model = import.meta.env.VITE_LOCKIN_QWEN_MODEL ?? DEFAULT_MODEL;
  const baseUrl =
    import.meta.env.VITE_LOCKIN_QWEN_BASE_URL ??
    (provider === "openai-compatible" ? "" : DEFAULT_OLLAMA_URL);
  const apiKey = import.meta.env.VITE_LOCKIN_QWEN_API_KEY;

  return {
    apiKey,
    baseUrl: baseUrl.replace(/\/$/, ""),
    model,
    provider,
  };
}

export function getConfiguredAgentModelLabel(): string {
  const config = getQwenConfig();

  return config.provider === "disabled"
    ? "local rules"
    : `${config.model} (${config.provider})`;
}

function buildSystemPrompt(input: AvatarAgentInput): string {
  return [
    "You are LockIn Coach, a doorway-based AI study accountability coach.",
    "Product principle: minimize interruption during flow, maximize intervention during distraction.",
    `Persona: ${input.persona.name}. ${personaGuidance[input.persona.id]}`,
    `Reply language: ${languageNames[input.language.code]}.`,
    "Keep replies short enough for speech: one or two concise sentences.",
    "Avoid abusive, discriminatory, hateful, or extremist content. Do not use stereotypes.",
    "Do not mention that you are an LLM or reveal implementation details.",
    "Return valid JSON only with keys: message, emotion, animation, shouldEndConversation.",
    "Allowed emotions: neutral, encouraging, strict, concerned, proud.",
    "Allowed animations: nod, shake_head, point, step_in.",
  ].join("\n");
}

function buildUserPrompt(input: AvatarAgentInput): string {
  return JSON.stringify(
    {
      attentionState: input.attentionState,
      focusStreakSeconds: input.focusStreak,
      lockInScore: Math.round(input.lockInScore),
      minutesFocused: input.minutesFocused,
      recentCoachMessages: input.recentCoachMessages ?? [],
      recentDistractions: input.recentDistractions,
      recentInterruptions: input.recentInterruptions,
      sessionPhase: input.sessionPhase,
      userSaid: input.userMessage,
      visionSignals: {
        confidence: input.cvSignals.confidence,
        faceVisible: input.cvSignals.faceVisible,
        headDownSeconds: input.cvSignals.secondsHeadDown,
        lookingAwaySeconds: input.cvSignals.secondsLookingAway,
        poseVisible: input.cvSignals.poseVisible,
      },
    },
    null,
    2,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" ? value : null;
}

function readBoolean(
  record: Record<string, unknown>,
  key: string,
): boolean | null {
  const value = record[key];
  return typeof value === "boolean" ? value : null;
}

function isAvatarEmotion(value: unknown): value is AvatarEmotion {
  return (
    typeof value === "string" && validEmotions.includes(value as AvatarEmotion)
  );
}

function isAvatarAnimation(value: unknown): value is AvatarAnimation {
  return (
    typeof value === "string" &&
    validAnimations.includes(value as AvatarAnimation)
  );
}

function stripCodeFence(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
}

function cleanMessage(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, 320);
}

function parseModelReply(
  rawText: string,
  fallbackReply: ConversationReply,
): ConversationReply {
  const cleaned = stripCodeFence(rawText);

  try {
    const parsed: unknown = JSON.parse(cleaned);

    if (isRecord(parsed)) {
      const message =
        readString(parsed, "message") ??
        readString(parsed, "reply") ??
        readString(parsed, "text");
      const emotion = parsed.emotion;
      const animation = parsed.animation;
      const shouldEndConversation = readBoolean(parsed, "shouldEndConversation");

      return {
        animation: isAvatarAnimation(animation)
          ? animation
          : fallbackReply.animation,
        emotion: isAvatarEmotion(emotion) ? emotion : fallbackReply.emotion,
        message: message ? cleanMessage(message) : fallbackReply.message,
        shouldEndConversation:
          shouldEndConversation ?? fallbackReply.shouldEndConversation,
      };
    }
  } catch {
    return {
      ...fallbackReply,
      message: cleanMessage(cleaned) || fallbackReply.message,
    };
  }

  return fallbackReply;
}

async function postJson(
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      body: JSON.stringify(body),
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      method: "POST",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Qwen request failed with status ${response.status}.`);
    }

    return response.json();
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function extractOllamaText(response: unknown): string {
  if (!isRecord(response)) {
    return "";
  }

  const message = response.message;

  if (isRecord(message)) {
    return readString(message, "content") ?? "";
  }

  return readString(response, "response") ?? "";
}

function extractOpenAiText(response: unknown): string {
  if (!isRecord(response) || !Array.isArray(response.choices)) {
    return "";
  }

  const firstChoice = response.choices[0];

  if (!isRecord(firstChoice)) {
    return "";
  }

  const message = firstChoice.message;

  if (isRecord(message)) {
    return readString(message, "content") ?? "";
  }

  return "";
}

async function requestQwenCompletion(
  input: AvatarAgentInput,
  config: QwenConfig,
): Promise<string> {
  const messages: ChatMessage[] = [
    {
      content: buildSystemPrompt(input),
      role: "system",
    },
    {
      content: buildUserPrompt(input),
      role: "user",
    },
  ];

  if (config.provider === "ollama") {
    const response = await postJson(`${config.baseUrl}/api/chat`, {
      format: "json",
      messages,
      model: config.model,
      options: {
        num_predict: 140,
        temperature: 0.72,
      },
      stream: false,
    });

    return extractOllamaText(response);
  }

  const headers: Record<string, string> = {};

  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  const response = await postJson(
    `${config.baseUrl}/chat/completions`,
    {
      max_tokens: 140,
      messages,
      model: config.model,
      response_format: { type: "json_object" },
      temperature: 0.72,
    },
    headers,
  );

  return extractOpenAiText(response);
}

function actionFromReply(reply: ConversationReply): AvatarAgentAction {
  return {
    animation: reply.animation,
    emotion: reply.emotion,
    listen: !reply.shouldEndConversation,
    message: reply.message,
    presence: "converse",
    shouldAppear: true,
    shouldEndConversation: reply.shouldEndConversation,
    speak: true,
  };
}

function errorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === "AbortError") {
    return "Qwen request timed out.";
  }

  return error instanceof Error ? error.message : "Qwen request failed.";
}

export async function getQwenAvatarAgentAction(
  input: AvatarAgentInput,
): Promise<QwenAgentResult> {
  const fallbackReply = generateConversationReply(input);
  const config = getQwenConfig();

  if (config.provider === "disabled" || !config.baseUrl) {
    return {
      action: actionFromReply(fallbackReply),
      error: null,
      model: getConfiguredAgentModelLabel(),
      source: "local_rules",
    };
  }

  try {
    const modelText = await requestQwenCompletion(input, config);

    if (!modelText.trim()) {
      throw new Error("Qwen returned an empty response.");
    }

    const reply = parseModelReply(modelText, fallbackReply);

    return {
      action: actionFromReply(reply),
      error: null,
      model: getConfiguredAgentModelLabel(),
      source: "qwen",
    };
  } catch (error) {
    return {
      action: actionFromReply(fallbackReply),
      error: errorMessage(error),
      model: getConfiguredAgentModelLabel(),
      source: "local_rules",
    };
  }
}
