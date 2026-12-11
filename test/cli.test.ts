import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs } from '../src/cli.ts';

test('parseArgs rejects non-numeric ceiling', () => {
  assert.throws(() => parseArgs(['chat.json', '--max-tokens', 'nope']), /positive integer/);
});

test('parseArgs rejects unknown flags', () => {
  assert.throws(() => parseArgs(['chat.json', '--max-tokens', '10', '--wat']), /unknown option/);
});

test('parseArgs keeps stdout mode when out is absent', () => {
  const args = parseArgs(['chat.json', '--max-tokens', '10']);
  assert.equal(args.out, undefined);
  assert.equal(args.quiet, false);
});
