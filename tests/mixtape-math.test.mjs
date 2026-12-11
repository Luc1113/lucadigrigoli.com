import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sideCapacityMs, sideUsedMs, sideStatus, parseTapeMinutes, formatDuration, moveItem,
} from '../public/js/mixtape-math.js';

test('sideCapacityMs is half the tape', () => {
  assert.equal(sideCapacityMs(60), 1_800_000);
  assert.equal(sideCapacityMs(90), 2_700_000);
});

test('sideUsedMs adds gaps between tracks only', () => {
  assert.equal(sideUsedMs([], 5), 0);
  assert.equal(sideUsedMs([{ durationMs: 180000 }], 5), 180000);
  assert.equal(sideUsedMs([{ durationMs: 180000 }, { durationMs: 180000 }], 5), 365000);
});

test('sideStatus reports over-by for an oversized track', () => {
  const s = sideStatus([{ durationMs: 1_900_000 }], 60, 0);
  assert.equal(s.overMs, 100000);
  assert.equal(s.leftMs, 0);
  assert.equal(s.capacityMs, 1_800_000);
});

test('sideStatus reports time left', () => {
  const s = sideStatus([{ durationMs: 600000 }], 60, 0);
  assert.equal(s.leftMs, 1_200_000);
  assert.equal(s.overMs, 0);
});

test('parseTapeMinutes falls back on invalid input', () => {
  assert.equal(parseTapeMinutes('', 60), 60);
  assert.equal(parseTapeMinutes('0', 60), 60);
  assert.equal(parseTapeMinutes('-5', 60), 60);
  assert.equal(parseTapeMinutes('abc', 60), 60);
  assert.equal(parseTapeMinutes('45', 60), 45);
  assert.equal(parseTapeMinutes('241', 60), 60);
});

test('formatDuration', () => {
  assert.equal(formatDuration(65000), '1:05');
  assert.equal(formatDuration(3661000), '1:01:01');
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(-65000), '1:05');
});

test('moveItem across lists', () => {
  const r = moveItem({ pool: [1, 2], a: [], b: [] }, { list: 'pool', index: 0 }, { list: 'a', index: 0 });
  assert.deepEqual(r, { pool: [2], a: [1], b: [] });
});

test('moveItem within a list lands at the final index', () => {
  const r = moveItem({ pool: [], a: [1, 2, 3], b: [] }, { list: 'a', index: 0 }, { list: 'a', index: 2 });
  assert.deepEqual(r.a, [2, 3, 1]);
});

test('moveItem does not mutate and clamps index', () => {
  const input = { pool: [1, 2], a: [], b: [] };
  const snap = JSON.parse(JSON.stringify(input));
  const r = moveItem(input, { list: 'pool', index: 0 }, { list: 'b', index: 99 });
  assert.deepEqual(input, snap);
  assert.deepEqual(r.b, [1]);
});
