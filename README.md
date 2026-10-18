# ctrim-cli

Conversation JSON in, smaller conversation JSON out. Drops the oldest non-system messages until the estimated token count fits.

## Quick start

```sh
git clone https://github.com/rojankick/ctrim-cli
cd ctrim-cli
node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000 --out trimmed.json
```

Token estimate is characters / 4, rounded up. It is cheap, deterministic, and good enough for budget checks.

## Flags

| Flag | Required | Meaning |
| --- | --- | --- |
| `--max-tokens <n>` | yes | Token ceiling. Positive integer. |
| `--out <path>` | no | Write trimmed JSON to a file. Default is stdout. |
| `--quiet` | no | Skip the token summary on stderr. |
| `-h`, `--help` | no | Print usage. |

## Input

```json
{
  "messages": [
    { "role": "system", "content": "Be brief." },
    { "role": "user", "content": "old question" },
    { "role": "assistant", "content": "old answer" },
    { "role": "user", "content": "latest question" }
  ]
}
```

## Output

```sh
$ ctrim chat.json --max-tokens 24 --out trimmed.json
input 34 tokens, output 20 tokens, dropped 2 messages
```

The output file keeps the original shape and only replaces `messages`. System messages are never dropped. If system messages alone exceed the ceiling, ctrim returns them unchanged and reports the overage.

## Exit codes

- `0` trimmed or already under budget
- `2` usage error
- `3` read, parse, or conversation shape error

## Tests

```sh
node --test --experimental-strip-types test/*.test.ts
```
