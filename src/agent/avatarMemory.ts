import type { AvatarAgentAction, ConversationMessage, ConversationRole } from "../types";

const MAX_CONVERSATION_MESSAGES = 18;

export function createConversationMessage(
  role: ConversationRole,
  text: string,
  action?: AvatarAgentAction,
): ConversationMessage {
  return {
    id: `${Date.now()}-${role}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    text,
    timestamp: Date.now(),
    action,
  };
}

export function appendConversationMessages(
  history: ConversationMessage[],
  ...messages: ConversationMessage[]
): ConversationMessage[] {
  return [...history, ...messages].slice(-MAX_CONVERSATION_MESSAGES);
}

export function getRecentCoachMessages(
  history: ConversationMessage[],
  limit = 8,
): string[] {
  return history
    .filter((message) => message.role === "coach")
    .slice(-limit)
    .map((message) => message.text);
}
