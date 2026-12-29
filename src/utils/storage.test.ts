import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addChatCard,
  addRitualStep,
  addWorry,
  createInitialState,
  deleteChatCard,
  deleteRitualStep,
  formatDurationDutch,
  formatLogsAsCSV,
  fullResetPreserveSettings,
  getAverageStress,
  getTodayISO,
  getVisibleRitualSteps,
  moveRitualStep,
  recordActivitySession,
  recordCheckIn,
  recordPanicPress,
  recordPanicToolUse,
  recordRitualStepFeelings,
  releaseWorry,
  resetTodayAll,
  resetTodayEvening,
  setCurrentCardIndex,
  setShiftMode,
  syncStateToLocalDate,
  toggleRitualStep,
  updateParentFields,
  updateParentNote,
  updatePinCode,
  updateRitualStep,
  validatePinFormat,
} from './storage';
import { eveningGroups, filterLogsForPeriod } from './pdfReport';

test('shift mode switches and updates today log automatically', () => {
  const base = createInitialState(new Date('2026-12-25T20:00:00'));
  const afterPapa = setShiftMode(base, 'papa', '2026-12-25T20:05:00.000Z');
  assert.equal(afterPapa.currentShift, 'papa');
  const todayLog = afterPapa.logs.find((l) => l.date === '2026-12-25');
  assert.ok(todayLog);
  assert.equal(todayLog.shiftMode, 'papa');

  const papaSteps = getVisibleRitualSteps(afterPapa.settings.ritualSteps, 'papa');
  assert.equal(papaSteps.some((s) => s.id === 'kusje_papa'), false);
  const mamaSteps = getVisibleRitualSteps(afterPapa.settings.ritualSteps, 'mama');
  assert.equal(mamaSteps.some((s) => s.id === 'kusje_papa'), true);
});

test('ritual step toggle, add, edit, move, and delete work cleanly', () => {
  let state = createInitialState(new Date('2026-12-25T20:00:00'));
  state = toggleRitualStep(state, 'pyjama', '2026-12-25T20:01:00.000Z');
  assert.deepEqual(state.completedStepIdsByDate['2026-12-25'], ['pyjama']);

  state = toggleRitualStep(state, 'pyjama', '2026-12-25T20:02:00.000Z');
  assert.deepEqual(state.completedStepIdsByDate['2026-12-25'], []);

  const beforeLen = state.settings.ritualSteps.length;
  state = addRitualStep(state, 'Slokje water', 'Klein slokje');
  assert.equal(state.settings.ritualSteps.length, beforeLen + 1);
  const addedId = state.settings.ritualSteps[state.settings.ritualSteps.length - 1].id;

  state = updateRitualStep(state, addedId, 'Twee slokjes water', 'Rustig drinken');
  assert.equal(
    state.settings.ritualSteps.find((s) => s.id === addedId)?.label,
    'Twee slokjes water'
  );

  state = moveRitualStep(state, addedId, 'up');
  assert.equal(state.settings.ritualSteps[state.settings.ritualSteps.length - 2].id, addedId);

  state = deleteRitualStep(state, addedId);
  assert.equal(state.settings.ritualSteps.length, beforeLen);
});

test('worry box locks thoughts and logs count', () => {
  let state = createInitialState(new Date('2026-12-25T20:00:00'));
  state = addWorry(state, 'Bang dat mijn buikje rommelt', 'wolkje', '2026-12-25T20:10:00.000Z');
  assert.equal(state.worries.length, 1);
  assert.equal(state.worries[0].locked, true);
  assert.equal(state.logs.find((l) => l.date === '2026-12-25')?.worryCount, 1);

  state = releaseWorry(state, state.worries[0].id);
  assert.equal(state.worries.length, 0);
});

test('check-in and panic button events are tracked accurately', () => {
  let state = createInitialState(new Date('2026-12-25T20:00:00'));
  state = recordCheckIn(
    state,
    4,
    ['bang', 'overprikkeld'],
    ['buikje_rommelt', 'hartje_snel'],
    '2026-12-25T20:15:00.000Z'
  );
  state = recordCheckIn(state, 2, ['rustig'], [], '2026-12-25T20:40:00.000Z');
  state = recordPanicPress(state, '2026-12-25T20:16:00.000Z');
  state = recordPanicToolUse(state, 'kletskaartjes', '2026-12-25T20:17:00.000Z');
  state = recordPanicToolUse(state, 'sterrenstof', '2026-12-25T20:22:00.000Z');
  state = updateParentNote(state, '2026-12-25', 'Fluisterkaartjes hielpen direct.');

  const log = state.logs.find((l) => l.date === '2026-12-25');
  assert.ok(log);
  assert.equal(getAverageStress(log), 3);
  assert.equal(log.panicCount, 1);
  assert.deepEqual(log.toolsUsed, ['kletskaartjes', 'sterrenstof']);
  assert.equal(log.parentNote, 'Fluisterkaartjes hielpen direct.');
});

test('chat cards, PIN validation, and CSV export behave correctly', () => {
  let state = createInitialState(new Date('2026-12-25T20:00:00'));
  const countBefore = state.settings.chatCards.length;
  state = addChatCard(state, 'Wat was je fijnste knuffel vandaag?');
  assert.equal(state.settings.chatCards.length, countBefore + 1);
  const customId = state.settings.chatCards[state.settings.chatCards.length - 1].id;
  state = deleteChatCard(state, customId);
  assert.equal(state.settings.chatCards.length, countBefore);

  assert.equal(validatePinFormat('1234'), true);
  assert.equal(validatePinFormat('12ab'), false);
  assert.equal(validatePinFormat('123'), false);
  state = updatePinCode(state, '5678');
  assert.equal(state.settings.pinCode, '5678');
  state = updatePinCode(state, '99');
  assert.equal(state.settings.pinCode, '5678');

  const csv = formatLogsAsCSV(state.logs);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.ok(csv.includes('Datum;Laatste tijdstip;Naar bed gebracht door'));
  assert.ok(csv.includes('Mama (nachtshift papa)'));
});

test('multi-select ritual step feelings save as lists and appear in CSV export', () => {
  let state = createInitialState(new Date('2026-12-25T20:00:00'));
  state = recordRitualStepFeelings(
    state,
    'kusje_papa',
    ['verdrietig', 'geliefd', 'verdrietig'],
    '2026-12-25T20:15:00.000Z'
  );

  assert.equal(state.completedStepIdsByDate['2026-12-25'].includes('kusje_papa'), true);
  const log = state.logs.find((l) => l.date === '2026-12-25');
  assert.ok(log);
  assert.deepEqual(log.stepFeelings?.kusje_papa, ['verdrietig', 'geliefd']);

  const csv = formatLogsAsCSV(state.logs);
  assert.ok(csv.includes('Gevoelens per ritueelstap'));
  assert.ok(csv.includes('Geliefd'));
  assert.ok(csv.includes('Verdrietig (afscheid)'));
});

test('gentle game activity duration logs and Dutch formatting work accurately', () => {
  assert.equal(formatDurationDutch(42), '42 sec');
  assert.equal(formatDurationDutch(60), '1 min');
  assert.equal(formatDurationDutch(135), '2 min 15 sec');

  let state = createInitialState(new Date('2026-12-25T20:00:00'));
  state = recordActivitySession(state, 'wolkjes', 75, '2026-12-25T20:20:00.000Z');
  state = recordActivitySession(state, 'kleuren', 120, '2026-12-25T20:22:00.000Z');

  const log = state.logs.find((l) => l.date === '2026-12-25');
  assert.ok(log);
  assert.equal(log.activityLogs?.length, 2);
  assert.equal(log.activityLogs?.[0].kind, 'wolkjes');
  assert.equal(log.activityLogs?.[0].durationSeconds, 75);

  const csv = formatLogsAsCSV(state.logs);
  assert.ok(csv.includes('Spelletjes & kletskaartjes'));
  assert.ok(csv.includes('Tel de wolkjes / schaapjes (1 min 15 sec)'));
});

test('daily local-date reset clears active progress and card position while archiving yesterday', () => {
  const day1 = new Date(2026, 11, 25, 20, 15);
  const day2 = new Date(2026, 11, 26, 8, 5);
  assert.equal(getTodayISO(day1), '2026-12-25');
  assert.equal(getTodayISO(day2), '2026-12-26');

  let state = createInitialState(day1);
  state = recordRitualStepFeelings(state, 'pyjama', ['blij'], day1.toISOString());
  state = setCurrentCardIndex(state, 3);
  assert.equal(state.currentCardIndex, 3);
  assert.deepEqual(state.completedStepIdsByDate['2026-12-25'], ['pyjama']);

  // Next local day: active progress and card position reset to 0, log archive kept intact
  const nextDay = syncStateToLocalDate(state, day2);
  assert.equal(nextDay.activeDate, '2026-12-26');
  assert.equal(nextDay.currentCardIndex, 0);
  assert.deepEqual(nextDay.completedStepIdsByDate, {});
  const archived = nextDay.logs.find((l) => l.date === '2026-12-25');
  assert.ok(archived);
  assert.deepEqual(archived.stepFeelings?.pyjama, ['blij']);
});

test('resetTodayEvening, resetTodayAll, and fullResetPreserveSettings behave as specified', () => {
  const today = new Date(2026, 11, 26, 20, 0);
  let state = createInitialState(today);
  state = updatePinCode(state, '4321');
  state = addRitualStep(state, 'Extra knuffel', 'Voor het slapen');
  state = addChatCard(state, 'Wat was het liefste vandaag?');
  state = recordRitualStepFeelings(state, 'pyjama', ['rustig'], today.toISOString());
  state = recordCheckIn(state, 3, ['zenuwachtig'], ['buikje_rommelt'], today.toISOString());
  state = addWorry(state, 'Spannend morgen', 'wolkje', today.toISOString());
  state = setCurrentCardIndex(state, 2);

  // Kid-mode "Nieuwe avond starten": resets ritual progress, feelings & card index, keeps check-ins & past logs
  const restarted = resetTodayEvening(state, today);
  assert.equal(restarted.currentCardIndex, 0);
  assert.deepEqual(restarted.completedStepIdsByDate['2026-12-26'], []);
  assert.deepEqual(restarted.logs.find((l) => l.date === '2026-12-26')?.stepFeelings, {});
  assert.equal(restarted.logs.find((l) => l.date === '2026-12-26')?.checkIns.length, 1);

  // Parent "Enkel vandaag resetten": removes today's log and today's worries, preserves earlier logs
  const pastCount = state.logs.filter((l) => l.date !== '2026-12-26').length;
  const todayCleared = resetTodayAll(state, today);
  assert.equal(todayCleared.currentCardIndex, 0);
  assert.equal(todayCleared.completedStepIdsByDate['2026-12-26'], undefined);
  assert.equal(todayCleared.logs.find((l) => l.date === '2026-12-26'), undefined);
  assert.equal(todayCleared.logs.length, pastCount);
  assert.equal(todayCleared.worries.length, 0);

  // Parent "Volledige reset": clears ALL logs/sessions/worries, preserves steps, chat cards & PIN
  const fullCleared = fullResetPreserveSettings(state, today);
  assert.equal(fullCleared.logs.length, 0);
  assert.equal(fullCleared.worries.length, 0);
  assert.equal(fullCleared.currentCardIndex, 0);
  assert.deepEqual(fullCleared.completedStepIdsByDate, {});
  assert.equal(fullCleared.settings.pinCode, '4321');
  assert.ok(fullCleared.settings.ritualSteps.some((s) => s.label === 'Extra knuffel'));
  assert.ok(fullCleared.settings.chatCards.some((c) => c.prompt === 'Wat was het liefste vandaag?'));
});

test('parent extra sleep log fields persist, create empty day entries, appear in CSV, and filter for PDF', () => {
  const today = new Date(2026, 11, 26, 20, 0);
  let state = createInitialState(today);

  state = updateParentFields(state, '2026-12-26', {
    estimatedSleepTime: '30 min',
    wakeCount: 2,
    morningMood: 'moe',
    parentNote: 'Twee keer geroepen voor buikje.',
  });

  const saved = state.logs.find((l) => l.date === '2026-12-26');
  assert.ok(saved);
  assert.equal(saved.estimatedSleepTime, '30 min');
  assert.equal(saved.wakeCount, 2);
  assert.equal(saved.morningMood, 'moe');
  assert.equal(saved.parentNote, 'Twee keer geroepen voor buikje.');

  const csv = formatLogsAsCSV(state.logs);
  assert.ok(csv.includes('Geschatte inslaaptijd'));
  assert.ok(csv.includes('Wakker / geroepen'));
  assert.ok(csv.includes('Ochtendgevoel'));
  assert.ok(csv.includes('30 min'));
  assert.ok(csv.includes('Nog moe'));

  const selected = filterLogsForPeriod(state.logs, 'selected', '2026-12-26', ['2026-12-26']);
  assert.equal(selected.filtered.length, 1);
  assert.equal(selected.filtered[0].date, '2026-12-26');

  const last7 = filterLogsForPeriod(state.logs, '7d', '2026-12-26', []);
  assert.ok(last7.filtered.length >= 6);
});

test('parent overview counts help per night and excludes unscored nights from averages', () => {
  const state = createInitialState(new Date('2026-12-25T20:00:00'));
  const log = setShiftMode(state, 'mama').logs.find(l => l.date === state.activeDate)!;
  const entry = { id: 'a', timestamp: log.lastUpdatedAt, feelings: [], bodySignals: [] };
  const [mama,papa] = eveningGroups([
    { ...log, panicCount: 3, checkIns: [{...entry, stressScore: 2}, {...entry, stressScore: 4}] },
    { ...log, date:'2026-12-24', panicCount: 0, checkIns: [] },
  ]);
  assert.deepEqual(mama, {parent:'Mama',count:2,withHelp:1,measured:1,average:'3,0'});
  assert.equal(papa.average,'—');
});
