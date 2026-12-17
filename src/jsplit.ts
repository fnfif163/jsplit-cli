#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { planShards, serializeShard, shardFileName, toLineRecords } from './plan.ts';

interface CliOptions {
  readonly input: string;
  readonly shards: number;
  readonly outDir: string;
  readonly dryRun: boolean;
}

function parseCli(argv: readonly string[]): CliOptions {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: {
      shards: { type: 'string', short: 's', default: '4' },
      out: { type: 'string', short: 'o', default: 'parts' },
      dryRun: { type: 'boolean', default: false },
    },
  });

  const input = positionals[0];
  if (!input) {
    throw new Error('usage: jsplit <input.jsonl> --shards 4 --out parts/');
  }

  const shards = Number.parseInt(String(values.shards), 10);
  if (!Number.isInteger(shards) || shards < 1) {
    throw new Error('--shards must be a positive integer');
  }

  return {
    input,
    shards,
    outDir: String(values.out),
    dryRun: Boolean(values.dryRun),
  };
}

async function main(): Promise<void> {
  try {
    const options = parseCli(process.argv.slice(2));
    const raw = await readFile(options.input, 'utf8');
    const lines = toLineRecords(raw);
    if (lines.length === 0) {
      throw new Error('input contains no JSONL records');
    }

    const plans = planShards(lines, options.shards);

    if (options.dryRun) {
      for (const plan of plans) {
        console.log(`${shardFileName(plan.index)} ${plan.lines.length} lines ${plan.bytes} bytes`);
      }
      return;
    }

    await mkdir(options.outDir, { recursive: true });

    for (const plan of plans) {
      const target = join(options.outDir, shardFileName(plan.index));
      await writeFile(target, serializeShard(plan), 'utf8');
    }

    const totalBytes = plans.reduce((sum, plan) => sum + plan.bytes, 0);
    console.log(`wrote ${plans.length} shard(s) to ${options.outDir} (${totalBytes} bytes)`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`jsplit: ${message}`);
    process.exitCode = 1;
  }
}

await main();
