import test from 'node:test';
import assert from 'node:assert/strict';
import { conversationTokens, estimateTokens, messageTokens } from '../src/tokenize.ts';
import { assertConversation, trimConversation } from '../src/trim.ts';
import { parseArgs } from '../src/cli.ts';

test('estimateTokens rounds up by four characters', () => {
  assert.equal(estimateTokens(''), 0);
  assert.equal(estimateTokens('abc'), 1);
  assert.equal(estimateTokens('abcd'), 1);
  assert.equal(estimateTokens('abcde'), 2);
});

test('messageTokens includes role and overhead', () => {
  const plain = messageTokens({ role: 'user', content: 'hello' });
  const named = messageTokens({ role: 'user', name: 'sam', content: 'hello' });
  assert.equal(plain, 7);
  assert.equal(named, 8);
});

test('trimConversation drops oldest non-system messages', () => {
  const conversation = {
    messages: [
      { role: 'system', content: 'stay' },
      { role: 'user', content: 'a'.repeat(40) },
      { role: 'assistant', content: 'b'.repeat(40) },
      { role: 'user', content: 'c'.repeat(40) },
    ],
  };
  const before = conversationTokens(conversation);
  const result = trimConversation(conversation, before - 1);
  assert.equal(result.before, before);
  assert.equal(result.dropped, 1);
  assert.equal(result.conversation.messages[0].role, 'system');
  assert.equal(result.conversation.messages.length, 3);
  assert.ok(result.after <= before);
});

test('trimConversation leaves a fitting conversation alone', () => {
  const conversation = {
    messages: [
      { role: 'user', content: 'short' },
      { role: 'assistant', content: 'reply' },
    ],
  };
  const result = trimConversation(conversation, 100);
  assert.equal(result.dropped, 0);
  assert.equal(result.after, result.before);
});

test('trimConversation does not drop system messages', () => {
  const conversation = {
    messages: [
      { role: 'system', content: 'x'.repeat(200) },
      { role: 'user', content: 'y'.repeat(80) },
    ],
  };
  const result = trimConversation(conversation, 1);
  assert.equal(result.conversation.messages.length, 1);
  assert.equal(result.conversation.messages[0].role, 'system');
});

test('trimConversation rejects a zero ceiling', () => {
  const conversation = { messages: [{ role: 'user', content: 'hi' }] };
  assert.throws(() => trimConversation(conversation, 0), RangeError);
});

test('assertConversation rejects malformed messages', () => {
  assert.throws(() => assertConversation({ messages: [{ role: 'user' }] }), /role and content/);
  assert.throws(() => assertConversation({ messages: 'nope' }), /array/);
});

test('parseArgs reads file and flags', () => {
  const args = parseArgs(['chat.json', '--max-tokens', '3000', '--out', 'trimmed.json', '--quiet']);
  assert.equal(args.file, 'chat.json');
  assert.equal(args.maxTokens, 3000);
  assert.equal(args.out, 'trimmed.json');
  assert.equal(args.quiet, true);
});

test('parseArgs rejects a missing ceiling', () => {
  assert.throws(() => parseArgs(['chat.json']), /max-tokens/);
});
