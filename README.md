# jsplit-cli

A small JSONL splitter for nginx access logs. I wrote it to learn how far Node's built-in TypeScript support can go without a build step, so the code stays close to plain JavaScript.

The problem: one large `access.jsonl` is awkward to grep or replay in parallel. This tool splits it by byte size while keeping every JSONL record on one line.

## What it does

- Reads a JSONL file and groups whole lines into shards.
- Tries to keep shard byte sizes close by using `total bytes / shard count` as a target.
- Writes files as `part-0001.jsonl`, `part-0002.jsonl`, and so on.
- Clamps the shard count when there are fewer lines than requested shards.
- Preserves line order inside each shard and across shards.
- Adds a trailing newline to each non-empty shard.

## Edge cases

- Blank lines are kept as records, so they count toward shard bytes.
- A very large first line can make the first shard heavier than the rest.
- The input is read as UTF-8; byte counts use UTF-8 length plus the newline.
- Existing files in the output directory are overwritten by matching shard names.

## Usage

```sh
git clone https://github.com/fnfif163/jsplit-cli.git
cd jsplit-cli
node --experimental-strip-types src/jsplit.ts access.jsonl --shards 4 --out parts/
```

Example output:

```text
wrote 4 shard(s) to parts/ (18342 bytes)
```

## Limits

This is a teaching-sized tool, not a streaming splitter. It reads the whole input into memory before writing shards. For multi-gigabyte logs, use a line-oriented tool that buffers to disk.

## Tests

```sh
npm test
```

The tests use `node:test` and cover byte accounting, shard planning, and filename padding.
