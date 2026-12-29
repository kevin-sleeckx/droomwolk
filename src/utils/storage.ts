import {
  ACTIVITY_LABELS,
  BODY_SIGNAL_OPTIONS,
  DEFAULT_SETTINGS,
  FEELING_OPTIONS,
  MORNING_MOOD_OPTIONS,
  PANIC_TOOL_LABELS,
  createSeedLogs,
} from '../data/defaults';
import {
  ActivityKind,
  AppSettings,
  AppState,
  BodySignalId,
  EveningLog,
  FeelingId,
  MorningMoodId,
  PanicToolId,
  RitualStep,
  ShiftMode,
  WorryIconId,
  WorryItem,
} from '../types';

export const STORAGE_KEY = 'amy-droomwolkje-state-v1';
export const SETTINGS_STORAGE_KEY = 'amy-droomwolkje-settings-v1';

interface StoredSessionState {
  currentShift: ShiftMode;
  activeDate: string;
  currentCardIndex: number;
  completedStepIdsByDate: Record<string, string[]>;
  worries: WorryItem[];
  logs: EveningLog[];
}

export function getTodayISO(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalDateFromISO(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return getTodayISO(date);
}

export function formatDutchDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('nl-NL', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatDutchTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('nl-NL', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function cloneDefaultSettings(): AppSettings {
  return {
    pinCode: DEFAULT_SETTINGS.pinCode,
    ritualSteps: DEFAULT_SETTINGS.ritualSteps.map((s) => ({ ...s })),
    chatCards: DEFAULT_SETTINGS.chatCards.map((c) => ({ ...c })),
  };
}

function sanitizeSettings(raw: Partial<AppSettings> | undefined | null): AppSettings {
  const fallback = cloneDefaultSettings();
  return {
    pinCode:
      typeof raw?.pinCode === 'string' && /^\d{4}$/.test(raw.pinCode)
        ? raw.pinCode
        : fallback.pinCode,
    ritualSteps:
      Array.isArray(raw?.ritualSteps) && raw.ritualSteps.length > 0
        ? raw.ritualSteps
        : fallback.ritualSteps,
    chatCards:
      Array.isArray(raw?.chatCards) && raw.chatCards.length > 0
        ? raw.chatCards
        : fallback.chatCards,
  };
}

export function createInitialState(now = new Date()): AppState {
  const today = getTodayISO(now);
  return {
    currentShift: 'mama',
    activeDate: today,
    currentCardIndex: 0,
    completedStepIdsByDate: {},
    worries: [],
    logs: createSeedLogs(now),
    settings: cloneDefaultSettings(),
  };
}

export function syncStateToLocalDate(state: AppState, now = new Date()): AppState {
  const today = getTodayISO(now);
  if (state.activeDate === today) {
    return state;
  }
  // New local calendar day: clear active ritual progress & card index from yesterday.
  // Historical days remain safely preserved inside state.logs for the parent archive.
  return {
    ...state,
    activeDate: today,
    currentCardIndex: 0,
    completedStepIdsByDate: {},
  };
}

export function setCurrentCardIndex(state: AppState, index: number): AppState {
  const safeIndex = Math.max(0, Math.floor(index));
  if (state.currentCardIndex === safeIndex) return state;
  return {
    ...state,
    currentCardIndex: safeIndex,
  };
}

export function resetTodayEvening(state: AppState, now = new Date()): AppState {
  const today = getTodayISO(now);
  const nextCompletedByDate = { ...state.completedStepIdsByDate, [today]: [] };
  const nextLogs = state.logs.map((log) =>
    log.date === today
      ? {
          ...log,
          ritualCompletedIds: [],
          stepFeelings: {},
          lastUpdatedAt: now.toISOString(),
        }
      : log
  );

  return {
    ...state,
    activeDate: today,
    currentCardIndex: 0,
    completedStepIdsByDate: nextCompletedByDate,
    logs: nextLogs,
  };
}

export function resetTodayAll(state: AppState, now = new Date()): AppState {
  const today = getTodayISO(now);
  const nextCompletedByDate = { ...state.completedStepIdsByDate };
  delete nextCompletedByDate[today];

  return {
    ...state,
    activeDate: today,
    currentCardIndex: 0,
    completedStepIdsByDate: nextCompletedByDate,
    worries: state.worries.filter((w) => getLocalDateFromISO(w.createdAt) !== today),
    logs: state.logs.filter((l) => l.date !== today),
  };
}

export function fullResetPreserveSettings(state: AppState, now = new Date()): AppState {
  const today = getTodayISO(now);
  return {
    currentShift: 'mama',
    activeDate: today,
    currentCardIndex: 0,
    completedStepIdsByDate: {},
    worries: [],
    logs: [],
    settings: {
      pinCode: state.settings.pinCode,
      ritualSteps: state.settings.ritualSteps.map((s) => ({ ...s })),
      chatCards: state.settings.chatCards.map((c) => ({ ...c })),
    },
  };
}

export function loadSettings(): AppSettings {
  try {
    const rawSettings = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (rawSettings) {
      return sanitizeSettings(JSON.parse(rawSettings) as Partial<AppSettings>);
    }
    // Seamless migration from older single-key storage format
    const rawLegacy = window.localStorage.getItem(STORAGE_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy) as Partial<AppState>;
      if (parsedLegacy.settings) {
        const migrated = sanitizeSettings(parsedLegacy.settings);
        saveSettings(migrated);
        return migrated;
      }
    }
    return cloneDefaultSettings();
  } catch {
    return cloneDefaultSettings();
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function loadState(now = new Date()): AppState {
  const today = getTodayISO(now);
  const settings = loadSettings();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState(now);
      return { ...initial, settings };
    }
    const parsed = JSON.parse(raw) as Partial<StoredSessionState & AppState>;
    const savedDate = typeof parsed.activeDate === 'string' ? parsed.activeDate : '';
    const isSameDay = savedDate === today;

    const loadedState: AppState = {
      currentShift: parsed.currentShift === 'papa' ? 'papa' : 'mama',
      activeDate: savedDate || today,
      currentCardIndex:
        isSameDay && typeof parsed.currentCardIndex === 'number' && parsed.currentCardIndex >= 0
          ? Math.floor(parsed.currentCardIndex)
          : 0,
      completedStepIdsByDate:
        isSameDay &&
        parsed.completedStepIdsByDate &&
        typeof parsed.completedStepIdsByDate === 'object'
          ? { [today]: Array.isArray(parsed.completedStepIdsByDate[today]) ? parsed.completedStepIdsByDate[today] : [] }
          : {},
      worries: Array.isArray(parsed.worries) ? parsed.worries : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : createSeedLogs(now),
      settings,
    };

    return syncStateToLocalDate(loadedState, now);
  } catch {
    return { ...createInitialState(now), settings };
  }
}

export function saveState(state: AppState): void {
  saveSettings(state.settings);
  try {
    const sessionData: StoredSessionState = {
      currentShift: state.currentShift,
      activeDate: state.activeDate,
      currentCardIndex: state.currentCardIndex,
      completedStepIdsByDate: state.completedStepIdsByDate,
      worries: state.worries,
      logs: state.logs,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function getOrCreateLog(
  logs: EveningLog[],
  date: string,
  shiftMode: ShiftMode,
  nowISO: string
): { logs: EveningLog[]; log: EveningLog } {
  const existingIndex = logs.findIndex((l) => l.date === date);
  if (existingIndex >= 0) {
    const updated = { ...logs[existingIndex], lastUpdatedAt: nowISO };
    const nextLogs = logs.slice();
    nextLogs[existingIndex] = updated;
    return { logs: nextLogs, log: updated };
  }
  const fresh: EveningLog = {
    id: `log-${date}`,
    date,
    lastUpdatedAt: nowISO,
    shiftMode,
    ritualCompletedIds: [],
    checkIns: [],
    panicCount: 0,
    panicEvents: [],
    toolsUsed: [],
    worryCount: 0,
    parentNote: '',
  };
  return { logs: [...logs, fresh], log: fresh };
}

function updateLog(logs: EveningLog[], updated: EveningLog): EveningLog[] {
  return logs.map((l) => (l.date === updated.date ? updated : l));
}

export function setShiftMode(
  state: AppState,
  shift: ShiftMode,
  nowISO = new Date().toISOString()
): AppState {
  const { logs, log } = getOrCreateLog(state.logs, state.activeDate, shift, nowISO);
  const updatedLog: EveningLog = { ...log, shiftMode: shift, lastUpdatedAt: nowISO };
  return {
    ...state,
    currentShift: shift,
    logs: updateLog(logs, updatedLog),
  };
}

export function getVisibleRitualSteps(steps: RitualStep[], shift: ShiftMode): RitualStep[] {
  return steps.filter((step) => !step.onlyShift || step.onlyShift === shift).map(step => step.id === 'kusje_papa' ? { ...step, label: step.label.replace(' (20:15)', ''), hint: step.hint?.replace(' om 20:15 ', ' ') } : step);
}

export function toggleRitualStep(
  state: AppState,
  stepId: string,
  nowISO = new Date().toISOString()
): AppState {
  const currentIds = state.completedStepIdsByDate[state.activeDate] ?? [];
  const exists = currentIds.includes(stepId);
  const nextIds = exists ? currentIds.filter((id) => id !== stepId) : [...currentIds, stepId];

  const { logs, log } = getOrCreateLog(state.logs, state.activeDate, state.currentShift, nowISO);
  const updatedLog: EveningLog = {
    ...log,
    ritualCompletedIds: nextIds,
    lastUpdatedAt: nowISO,
  };

  return {
    ...state,
    completedStepIdsByDate: {
      ...state.completedStepIdsByDate,
      [state.activeDate]: nextIds,
    },
    logs: updateLog(logs, updatedLog),
  };
}

export function recordRitualStepFeelings(
  state: AppState,
  stepId: string,
  selectedFeelings: FeelingId[],
  nowISO = new Date().toISOString()
): AppState {
  const currentIds = state.completedStepIdsByDate[state.activeDate] ?? [];
  const nextIds = currentIds.includes(stepId) ? currentIds : [...currentIds, stepId];
  const uniqueFeelings = Array.from(new Set(selectedFeelings));

  const { logs, log } = getOrCreateLog(state.logs, state.activeDate, state.currentShift, nowISO);
  const nextStepFeelings: Record<string, FeelingId[]> = {
    ...(log.stepFeelings ?? {}),
  };
  if (uniqueFeelings.length > 0) {
    nextStepFeelings[stepId] = uniqueFeelings;
  } else {
    delete nextStepFeelings[stepId];
  }

  const updatedLog: EveningLog = {
    ...log,
    ritualCompletedIds: nextIds,
    stepFeelings: nextStepFeelings,
    lastUpdatedAt: nowISO,
  };

  return {
    ...state,
    completedStepIdsByDate: {
      ...state.completedStepIdsByDate,
      [state.activeDate]: nextIds,
    },
    logs: updateLog(logs, updatedLog),
  };
}

export function addWorry(
  state: AppState,
  text: string,
  icon: WorryIconId,
  nowISO = new Date().toISOString()
): AppState {
  const trimmed = text.trim();
  if (!trimmed) return state;

  const newWorry: WorryItem = {
    id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    text: trimmed,
    icon,
    createdAt: nowISO,
    locked: true,
  };

  const { logs, log } = getOrCreateLog(state.logs, state.activeDate, state.currentShift, nowISO);
  const updatedLog: EveningLog = {
    ...log,
    worryCount: log.worryCount + 1,
    lastUpdatedAt: nowISO,
  };

  return {
    ...state,
    worries: [newWorry, ...state.worries],
    logs: updateLog(logs, updatedLog),
  };
}

export function releaseWorry(state: AppState, worryId: string): AppState {
  return {
    ...state,
    worries: state.worries.filter((w) => w.id !== worryId),
  };
}

export function clearAllWorries(state: AppState): AppState {
  return {
    ...state,
    worries: [],
  };
}

export function recordCheckIn(
  state: AppState,
  stressScore: 1 | 2 | 3 | 4 | 5,
  feelings: FeelingId[],
  bodySignals: BodySignalId[],
  nowISO = new Date().toISOString()
): AppState {
  const { logs, log } = getOrCreateLog(state.logs, state.activeDate, state.currentShift, nowISO);
  const entry = {
    id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowISO,
    stressScore,
    feelings: [...feelings],
    bodySignals: [...bodySignals],
  };

  const updatedLog: EveningLog = {
    ...log,
    checkIns: [...log.checkIns, entry],
    lastUpdatedAt: nowISO,
  };

  return {
    ...state,
    logs: updateLog(logs, updatedLog),
  };
}

export function recordPanicPress(
  state: AppState,
  nowISO = new Date().toISOString()
): AppState {
  const { logs, log } = getOrCreateLog(state.logs, state.activeDate, state.currentShift, nowISO);
  const updatedLog: EveningLog = {
    ...log,
    panicCount: log.panicCount + 1,
    panicEvents: [...log.panicEvents, { timestamp: nowISO }],
    lastUpdatedAt: nowISO,
  };

  return {
    ...state,
    logs: updateLog(logs, updatedLog),
  };
}

export function recordPanicToolUse(
  state: AppState,
  tool: PanicToolId,
  nowISO = new Date().toISOString()
): AppState {
  const { logs, log } = getOrCreateLog(state.logs, state.activeDate, state.currentShift, nowISO);
  const toolsUsed = log.toolsUsed.includes(tool) ? log.toolsUsed : [...log.toolsUsed, tool];
  const events = log.panicEvents.slice();
  if (events.length > 0 && !events[events.length - 1].tool) {
    events[events.length - 1] = { ...events[events.length - 1], tool };
  } else {
    events.push({ timestamp: nowISO, tool });
  }

  const updatedLog: EveningLog = {
    ...log,
    toolsUsed,
    panicEvents: events,
    lastUpdatedAt: nowISO,
  };

  return {
    ...state,
    logs: updateLog(logs, updatedLog),
  };
}

export function formatDurationDutch(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return `${safe} sec`;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${mins} min` : `${mins} min ${rem} sec`;
}

export function recordActivitySession(
  state: AppState,
  kind: ActivityKind,
  durationSeconds: number,
  startedAtISO = new Date().toISOString(),
  nowISO = new Date().toISOString()
): AppState {
  const safeDuration = Math.max(1, Math.round(durationSeconds));
  const { logs, log } = getOrCreateLog(state.logs, state.activeDate, state.currentShift, nowISO);
  const entry = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    startedAt: startedAtISO,
    durationSeconds: safeDuration,
  };
  const updatedLog: EveningLog = {
    ...log,
    activityLogs: [...(log.activityLogs ?? []), entry],
    lastUpdatedAt: nowISO,
  };
  return {
    ...state,
    logs: updateLog(logs, updatedLog),
  };
}

export function updateParentNote(state: AppState, date: string, note: string): AppState {
  return updateParentFields(state, date, { parentNote: note });
}

export interface ParentLogPatch {
  estimatedSleepTime?: string;
  wakeCount?: number | undefined;
  morningMood?: MorningMoodId | undefined;
  parentNote?: string;
}

export function updateParentFields(
  state: AppState,
  date: string,
  patch: ParentLogPatch
): AppState {
  const existing = state.logs.find((l) => l.date === date);
  if (!existing) {
    const fresh: EveningLog = {
      id: `log-${date}`,
      date,
      lastUpdatedAt: new Date().toISOString(),
      shiftMode: state.currentShift,
      ritualCompletedIds: [],
      checkIns: [],
      panicCount: 0,
      panicEvents: [],
      toolsUsed: [],
      worryCount: 0,
      parentNote: '',
      ...patch,
    };
    return {
      ...state,
      logs: [...state.logs, fresh],
    };
  }
  const updated: EveningLog = { ...existing, ...patch };
  return {
    ...state,
    logs: updateLog(state.logs, updated),
  };
}

export function addRitualStep(state: AppState, label: string, hint?: string): AppState {
  const trimmed = label.trim();
  if (!trimmed) return state;
  const newStep: RitualStep = {
    id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: trimmed,
    hint: hint?.trim() || undefined,
  };
  return {
    ...state,
    settings: {
      ...state.settings,
      ritualSteps: [...state.settings.ritualSteps, newStep],
    },
  };
}

export function updateRitualStep(
  state: AppState,
  stepId: string,
  label: string,
  hint?: string
): AppState {
  const trimmed = label.trim();
  if (!trimmed) return state;
  return {
    ...state,
    settings: {
      ...state.settings,
      ritualSteps: state.settings.ritualSteps.map((s) =>
        s.id === stepId ? { ...s, label: trimmed, hint: hint?.trim() || undefined } : s
      ),
    },
  };
}

export function deleteRitualStep(state: AppState, stepId: string): AppState {
  return {
    ...state,
    settings: {
      ...state.settings,
      ritualSteps: state.settings.ritualSteps.filter((s) => s.id !== stepId),
    },
  };
}

export function moveRitualStep(
  state: AppState,
  stepId: string,
  direction: 'up' | 'down'
): AppState {
  const steps = state.settings.ritualSteps.slice();
  const idx = steps.findIndex((s) => s.id === stepId);
  if (idx < 0) return state;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= steps.length) return state;
  const temp = steps[idx];
  steps[idx] = steps[targetIdx];
  steps[targetIdx] = temp;
  return {
    ...state,
    settings: {
      ...state.settings,
      ritualSteps: steps,
    },
  };
}

export function addChatCard(state: AppState, prompt: string): AppState {
  const trimmed = prompt.trim();
  if (!trimmed) return state;
  return {
    ...state,
    settings: {
      ...state.settings,
      chatCards: [
        ...state.settings.chatCards,
        {
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          prompt: trimmed,
          isCustom: true,
        },
      ],
    },
  };
}

export function deleteChatCard(state: AppState, cardId: string): AppState {
  if (state.settings.chatCards.length <= 1) return state;
  return {
    ...state,
    settings: {
      ...state.settings,
      chatCards: state.settings.chatCards.filter((c) => c.id !== cardId),
    },
  };
}

export function validatePinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export function updatePinCode(state: AppState, newPin: string): AppState {
  if (!validatePinFormat(newPin)) return state;
  return {
    ...state,
    settings: {
      ...state.settings,
      pinCode: newPin,
    },
  };
}

export function getAverageStress(log: EveningLog): number | null {
  if (log.checkIns.length === 0) return null;
  const sum = log.checkIns.reduce((acc, c) => acc + c.stressScore, 0);
  return Math.round((sum / log.checkIns.length) * 10) / 10;
}

export function getSortedLogs(logs: EveningLog[]): EveningLog[] {
  return logs.slice().sort((a, b) => b.date.localeCompare(a.date));
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[;"\n\r,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatLogsAsCSV(logs: EveningLog[]): string {
  const feelingLabelMap = new Map(FEELING_OPTIONS.map((o) => [o.id, o.label]));
  const bodyLabelMap = new Map(BODY_SIGNAL_OPTIONS.map((o) => [o.id, o.label]));
  const morningLabelMap = new Map(MORNING_MOOD_OPTIONS.map((o) => [o.id, o.label]));

  const headers = [
    'Datum',
    'Laatste tijdstip',
    'Naar bed gebracht door',
    'Stressscore (gem.)',
    'Gevoelens',
    'Gevoelens per ritueelstap',
    'Lichamelijke signalen',
    'Aantal paniekknop',
    'Gebruikte hulpmiddelen',
    'Spelletjes & kletskaartjes',
    'Aantal piekers in doosje',
    'Geschatte inslaaptijd',
    'Wakker / geroepen',
    'Ochtendgevoel',
    'Oudernotitie',
  ];

  const sorted = getSortedLogs(logs);
  const rows = sorted.map((log) => {
    const avg = getAverageStress(log);
    const feelings = Array.from(
      new Set([
        ...log.checkIns.flatMap((c) => c.feelings.map((f) => feelingLabelMap.get(f) ?? f)),
        ...Object.values(log.stepFeelings ?? {}).flatMap((list) =>
          list.map((f) => feelingLabelMap.get(f) ?? f)
        ),
      ])
    ).join(' / ');
    const ritualFeelingsText = Object.entries(log.stepFeelings ?? {})
      .filter(([, list]) => list.length > 0)
      .map(
        ([stepId, list]) =>
          `${stepId}: ${list.map((f) => feelingLabelMap.get(f) ?? f).join(', ')}`
      )
      .join(' | ');
    const signals = Array.from(
      new Set(log.checkIns.flatMap((c) => c.bodySignals.map((s) => bodyLabelMap.get(s) ?? s)))
    ).join(' / ');
    const tools = log.toolsUsed.map((t) => PANIC_TOOL_LABELS[t] ?? t).join(' / ');
    const activitiesText = (log.activityLogs ?? [])
      .map((a) => `${ACTIVITY_LABELS[a.kind] ?? a.kind} (${formatDurationDutch(a.durationSeconds)})`)
      .join(' / ');

    return [
      log.date,
      formatDutchTime(log.lastUpdatedAt),
      log.shiftMode === 'mama' ? 'Mama (nachtshift papa)' : 'Papa (weekend)',
      avg !== null ? String(avg).replace('.', ',') : '',
      feelings,
      ritualFeelingsText,
      signals,
      log.panicCount,
      tools,
      activitiesText,
      log.worryCount,
      log.estimatedSleepTime ?? '',
      typeof log.wakeCount === 'number' ? log.wakeCount : '',
      log.morningMood ? (morningLabelMap.get(log.morningMood) ?? log.morningMood) : '',
      log.parentNote,
    ]
      .map(escapeCsvCell)
      .join(';');
  });

  // Include UTF-8 BOM for clean Dutch Excel/Numbers opening
  return `\uFEFF${[headers.map(escapeCsvCell).join(';'), ...rows].join('\r\n')}`;
}
