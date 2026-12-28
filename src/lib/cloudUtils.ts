import { EveningLog, WorryItem } from '../types';

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmailAddress(raw: string): boolean {
  const email = normalizeEmail(raw);
  return (
    email.length >= 5 &&
    email.length <= 200 &&
    /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)
  );
}

/**
 * Recursively removes object keys whose value is `undefined` so Firestore
 * writes never throw "Unsupported field value: undefined".
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Merge local evening logs into existing cloud logs, preferring whichever copy
 * has the newer `lastUpdatedAt` timestamp when the same date exists in both.
 */
export function mergeLogsByDate(
  cloudLogs: EveningLog[],
  localLogs: EveningLog[]
): EveningLog[] {
  const map = new Map<string, EveningLog>();
  for (const log of cloudLogs) {
    map.set(log.date, log);
  }
  for (const localLog of localLogs) {
    const existing = map.get(localLog.date);
    if (!existing) {
      map.set(localLog.date, localLog);
      continue;
    }
    const existingTime = Date.parse(existing.lastUpdatedAt || '') || 0;
    const localTime = Date.parse(localLog.lastUpdatedAt || '') || 0;
    if (localTime > existingTime) {
      map.set(localLog.date, localLog);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
}

export function pickNewLocalWorries(
  cloudWorries: WorryItem[],
  localWorries: WorryItem[]
): WorryItem[] {
  const existingIds = new Set(cloudWorries.map((w) => w.id));
  return localWorries.filter((w) => !existingIds.has(w.id));
}
