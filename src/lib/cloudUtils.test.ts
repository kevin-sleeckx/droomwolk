import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidEmailAddress,
  mergeLogsByDate,
  normalizeEmail,
  pickNewLocalWorries,
  stripUndefined,
} from './cloudUtils';
import { EveningLog, WorryItem } from '../types';

function makeLog(date: string, lastUpdatedAt: string, parentNote: string): EveningLog {
  return {
    id: `log-${date}`,
    date,
    lastUpdatedAt,
    shiftMode: 'mama',
    ritualCompletedIds: [],
    checkIns: [],
    panicCount: 0,
    panicEvents: [],
    toolsUsed: [],
    worryCount: 0,
    parentNote,
  };
}

test('normalizeEmail and isValidEmailAddress validate invited emails cleanly', () => {
  assert.equal(normalizeEmail('  Mama@Sleeckx.BE '), 'mama@sleeckx.be');
  assert.equal(isValidEmailAddress('mama@sleeckx.be'), true);
  assert.equal(isValidEmailAddress('therapeut+amy@praktijk.be'), true);
  assert.equal(isValidEmailAddress('geen-email'), false);
  assert.equal(isValidEmailAddress('a@b'), false);
  assert.equal(isValidEmailAddress(''), false);
});

test('stripUndefined removes nested undefined values while keeping nulls, numbers, and strings', () => {
  const input = {
    a: 'ok',
    b: undefined,
    c: 0,
    d: false,
    nested: { x: 1, y: undefined, list: [{ p: 'hi', q: undefined }] },
  };
  assert.deepEqual(stripUndefined(input), {
    a: 'ok',
    c: 0,
    d: false,
    nested: { x: 1, list: [{ p: 'hi' }] },
  });
});

test('mergeLogsByDate prefers newer timestamps and combines unique dates', () => {
  const cloud = [
    makeLog('2026-12-25', '2026-12-25T21:00:00.000Z', 'cloud older'),
    makeLog('2026-12-24', '2026-12-24T21:00:00.000Z', 'cloud only'),
  ];
  const local = [
    makeLog('2026-12-25', '2026-12-25T22:00:00.000Z', 'local newer'),
    makeLog('2026-12-26', '2026-12-26T20:00:00.000Z', 'local only'),
  ];
  const merged = mergeLogsByDate(cloud, local);
  assert.equal(merged.length, 3);
  assert.equal(merged[0].date, '2026-12-26');
  assert.equal(merged[1].parentNote, 'local newer');
  assert.equal(merged[2].parentNote, 'cloud only');
});

test('pickNewLocalWorries excludes worries already stored in cloud', () => {
  const w1: WorryItem = { id: 'w-1', text: 'a', icon: 'wolkje', createdAt: '2026-12-25', locked: true };
  const w2: WorryItem = { id: 'w-2', text: 'b', icon: 'hartje', createdAt: '2026-12-26', locked: true };
  assert.deepEqual(pickNewLocalWorries([w1], [w1, w2]), [w2]);
});
