export interface LineRecord {
  readonly text: string;
  readonly bytes: number;
}

export interface ShardPlan {
  readonly index: number;
  readonly lines: LineRecord[];
  readonly bytes: number;
}

export function toLineRecords(text: string): LineRecord[] {
  if (text.length === 0) return [];
  const body = text.endsWith('\n') ? text.slice(0, -1) : text;
  if (body.length === 0) return [];
  return body.split('\n').map((line) => ({
    text: line,
    bytes: Buffer.byteLength(line, 'utf8') + 1,
  }));
}

export function planShards(lines: readonly LineRecord[], requestedShards: number): ShardPlan[] {
  if (lines.length === 0) return [];
  if (!Number.isInteger(requestedShards) || requestedShards < 1) {
    throw new RangeError('shards must be a positive integer');
  }

  const shardCount = Math.min(requestedShards, lines.length);
  const totalBytes = lines.reduce((sum, line) => sum + line.bytes, 0);
  const targetBytes = totalBytes / shardCount;
  const plans: ShardPlan[] = [];
  let currentLines: LineRecord[] = [];
  let currentBytes = 0;
  let shardIndex = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    currentLines.push(line);
    currentBytes += line.bytes;

    const remainingLines = lines.length - index - 1;
    const remainingShards = shardCount - shardIndex - 1;
    const hasNextShard = shardIndex < shardCount - 1;

    if (hasNextShard && currentLines.length > 0) {
      const targetReached = currentBytes >= targetBytes && remainingLines >= remainingShards;
      const mustReserveLines = remainingLines === remainingShards;

      if (targetReached || mustReserveLines) {
        plans.push({ index: shardIndex, lines: currentLines, bytes: currentBytes });
        currentLines = [];
        currentBytes = 0;
        shardIndex += 1;
      }
    }
  }

  if (currentLines.length > 0) {
    plans.push({ index: shardIndex, lines: currentLines, bytes: currentBytes });
  }

  return plans;
}

export function shardFileName(index: number): string {
  if (!Number.isInteger(index) || index < 0) {
    throw new RangeError('shard index must be a non-negative integer');
  }
  return `part-${String(index + 1).padStart(4, '0')}.jsonl`;
}

export function serializeShard(plan: ShardPlan): string {
  return `${plan.lines.map((line) => line.text).join('\n')}\n`;
}
