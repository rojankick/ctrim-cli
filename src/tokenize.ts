export type Message = {
  role: string;
  content: string;
  name?: string;
};

export type Conversation = {
  messages: Message[];
  [key: string]: unknown;
};

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function messageTokens(message: Message): number {
  const name = message.name ? `:${message.name}` : '';
  return estimateTokens(`${message.role}${name}`) + estimateTokens(message.content) + 4;
}

export function conversationTokens(conversation: Conversation): number {
  return conversation.messages.reduce((total, message) => total + messageTokens(message), 0);
}
