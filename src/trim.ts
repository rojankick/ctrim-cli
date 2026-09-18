import type { Conversation, Message } from './tokenize.ts';
import { conversationTokens } from './tokenize.ts';

export type TrimResult = {
  conversation: Conversation;
  before: number;
  after: number;
  dropped: number;
};

export function assertConversation(value: unknown): asserts value is Conversation {
  if (!value || typeof value !== 'object') {
    throw new Error('conversation must be an object');
  }
  const messages = (value as { messages?: unknown }).messages;
  if (!Array.isArray(messages)) {
    throw new Error('conversation.messages must be an array');
  }
  for (const item of messages) {
    if (!item || typeof item !== 'object') {
      throw new Error('each message must be an object');
    }
    const message = item as Partial<Message>;
    if (typeof message.role !== 'string' || typeof message.content !== 'string') {
      throw new Error('each message needs string role and content');
    }
  }
}

function nextDroppableIndex(messages: Message[]): number {
  for (let index = 0; index < messages.length; index += 1) {
    if (messages[index].role !== 'system') {
      return index;
    }
  }
  return -1;
}

export function trimConversation(conversation: Conversation, maxTokens: number): TrimResult {
  if (!Number.isInteger(maxTokens) || maxTokens <= 0) {
    throw new RangeError('maxTokens must be a positive integer');
  }
  const messages = conversation.messages.slice();
  const before = conversationTokens(conversation);
  let dropped = 0;
  while (conversationTokens({ ...conversation, messages }) > maxTokens) {
    const index = nextDroppableIndex(messages);
    if (index === -1) {
      break;
    }
    messages.splice(index, 1);
    dropped += 1;
  }
  const trimmed: Conversation = { ...conversation, messages };
  return {
    conversation: trimmed,
    before,
    after: conversationTokens(trimmed),
    dropped,
  };
}
