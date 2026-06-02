import assert from 'node:assert/strict';
import test from 'node:test';
import { planShards, serializeShard, shardFileName, toLineRecords } from '../src/plan.ts';

test('toLineRecords counts UTF-8 bytes plus newline', () => {
  const lines = toLineRecords('a\nbb\n');
  assert.equal(lines.length, 2);
  assert.equal(lines[0]?.text, 'a');
  assert.equal(lines[0]?.bytes, 2);
  assert.equal(lines[1]?.bytes, 3);
});

test('toLineRecords handles a final line without newline', () => {
  const lines = toLineRecords('x\ny');
  assert.deepEqual(lines.map((line) => line.text), ['x', 'y']);
});

test('planShards keeps every line exactly once', () => {
  const lines = toLineRecords('a\nbb\nccc\ndddd\n');
  const plans = planShards(lines, 2);
  const flat = plans.flatMap((plan) => plan.lines.map((line) => line.text));
  assert.deepEqual(flat, ['a', 'bb', 'ccc', 'dddd']);
  assert.equal(plans.length, 2);
});

test('planShards clamps shard count to line count', () => {
  const lines = toLineRecords('a\nb\n');
  const plans = planShards(lines, 5);
  assert.equal(plans.length, 2);
  assert.equal(plans[0]?.lines.length, 1);
  assert.equal(plans[1]?.lines.length, 1);
});

test('serializeShard joins lines with a trailing newline', () => {
  const plans = planShards(toLineRecords('a\nb\n'), 1);
  const plan = plans[0];
  if (!plan) throw new Error('expected one shard');
  assert.equal(serializeShard(plan), 'a\nb\n');
});

test('shardFileName pads the shard number', () => {
  assert.equal(shardFileName(0), 'part-0001.jsonl');
  assert.equal(shardFileName(41), 'part-0042.jsonl');
});
