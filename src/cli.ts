#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { assertConversation, trimConversation } from './trim.ts';

const USAGE = 'Usage: ctrim <chat.json> --max-tokens <n> [--out <path>] [--quiet]';

type CliArgs = {
  file: string;
  maxTokens: number;
  out?: string;
  quiet: boolean;
};

class HelpRequest extends Error {}
class UsageError extends Error {}

export function parseArgs(argv: string[]): CliArgs {
  let file: string | undefined;
  let maxTokens: number | undefined;
  let out: string | undefined;
  let quiet = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      throw new HelpRequest();
    }
    if (arg === '--max-tokens') {
      const value = argv[index + 1];
      index += 1;
      if (!value) {
        throw new UsageError('--max-tokens needs a value');
      }
      maxTokens = Number.parseInt(value, 10);
      if (!Number.isInteger(maxTokens) || maxTokens <= 0) {
        throw new UsageError('--max-tokens must be a positive integer');
      }
      continue;
    }
    if (arg === '--out') {
      const value = argv[index + 1];
      index += 1;
      if (!value) {
        throw new UsageError('--out needs a path');
      }
      out = value;
      continue;
    }
    if (arg === '--quiet') {
      quiet = true;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new UsageError(`unknown option: ${arg}`);
    }
    if (file) {
      throw new UsageError(`unexpected argument: ${arg}`);
    }
    file = arg;
  }
  if (!file) {
    throw new UsageError('missing conversation file');
  }
  if (!maxTokens) {
    throw new UsageError('missing --max-tokens');
  }
  return { file, maxTokens, out, quiet };
}

async function run(args: CliArgs): Promise<number> {
  try {
    const raw = await readFile(args.file, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    assertConversation(parsed);
    const result = trimConversation(parsed, args.maxTokens);
    const output = `${JSON.stringify(result.conversation, null, 2)}\n`;
    if (args.out) {
      await writeFile(args.out, output, 'utf8');
    } else {
      process.stdout.write(output);
    }
    if (!args.quiet) {
      process.stderr.write(
        `input ${result.before} tokens, output ${result.after} tokens, dropped ${result.dropped} messages\n`,
      );
    }
    return 0;
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    return 3;
  }
}

async function main(argv: string[]): Promise<number> {
  let args: CliArgs;
  try {
    args = parseArgs(argv);
  } catch (error) {
    if (error instanceof HelpRequest) {
      process.stdout.write(`${USAGE}\n`);
      return 0;
    }
    process.stderr.write(`${(error as Error).message}\n${USAGE}\n`);
    return 2;
  }
  return run(args);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
