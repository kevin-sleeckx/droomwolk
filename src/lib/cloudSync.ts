import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_SETTINGS } from '../data/defaults';
import { AppSettings, AppState, EveningLog, ShiftMode, WorryItem } from '../types';
import { getTodayISO } from '../utils/storage';
import {
  isValidEmailAddress,
  mergeLogsByDate,
  normalizeEmail,
  pickNewLocalWorries,
  stripUndefined,
} from './cloudUtils';
import {
  ADMIN_EMAIL,
  InvitableRole,
  OperationType,
  WORKSPACE_ID,
  WorkspaceMember,
  WorkspaceRole,
  auth,
  db,
  handleFirestoreError,
} from './firebase';

const workspaceRef = () => doc(db, 'workspaces', WORKSPACE_ID);
const settingsRef = () => doc(db, 'workspaces', WORKSPACE_ID, 'config', 'settings');
const parentLockRef = () => doc(db, 'workspaces', WORKSPACE_ID, 'config', 'parentLock');
const dailyStateRef = () => doc(db, 'workspaces', WORKSPACE_ID, 'state', 'current');
const logsColRef = () => collection(db, 'workspaces', WORKSPACE_ID, 'logs');
const logDocRef = (date: string) => doc(db, 'workspaces', WORKSPACE_ID, 'logs', date);
const worriesColRef = () => collection(db, 'workspaces', WORKSPACE_ID, 'worries');
const worryDocRef = (id: string) => doc(db, 'workspaces', WORKSPACE_ID, 'worries', id);
const membersColRef = () => collection(db, 'workspaces', WORKSPACE_ID, 'members');
const memberDocRef = (emailKey: string) =>
  doc(db, 'workspaces', WORKSPACE_ID, 'members', emailKey);

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Niet aangemeld.');
  }
  return uid;
}

export interface RemoteDailyState {
  currentShift: ShiftMode;
  activeDate: string;
  currentCardIndex: number;
  completedStepIds: string[];
}

export async function ensureWorkspaceRoot(): Promise<void> {
  const email = auth.currentUser?.email ? normalizeEmail(auth.currentUser.email) : '';
  if (email !== ADMIN_EMAIL) return;
  const path = `workspaces/${WORKSPACE_ID}`;
  try {
    const snap = await getDoc(workspaceRef());
    if (!snap.exists()) {
      await setDoc(workspaceRef(), {
        name: "Amy's Droomwolkje",
        ownerEmail: ADMIN_EMAIL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resolveUserRole(user: User): Promise<WorkspaceRole> {
  if (!user.email || !user.emailVerified) {
    return 'unauthorized';
  }
  const emailKey = normalizeEmail(user.email);
  if (emailKey === ADMIN_EMAIL) {
    await ensureWorkspaceRoot();
    return 'admin';
  }
  const path = `workspaces/${WORKSPACE_ID}/members/${emailKey}`;
  try {
    const snap = await getDoc(memberDocRef(emailKey));
    if (!snap.exists()) return 'unauthorized';
    const data = snap.data() as Partial<WorkspaceMember>;
    if (data.role === 'parent') return 'parent';
    if (data.role === 'therapist') return 'therapist';
    return 'unauthorized';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSettingsToCloud(settings: AppSettings): Promise<void> {
  const uid = requireUid();
  const path = `workspaces/${WORKSPACE_ID}/config/settings`;
  try {
    await setDoc(
      settingsRef(),
      stripUndefined({
        ritualSteps: settings.ritualSteps.slice(0, 40),
        chatCards: settings.chatCards.slice(0, 80),
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveParentLockToCloud(pinCode: string): Promise<void> {
  const uid = requireUid();
  const path = `workspaces/${WORKSPACE_ID}/config/parentLock`;
  try {
    await setDoc(parentLockRef(), {
      pinCode,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveDailyStateToCloud(daily: RemoteDailyState): Promise<void> {
  const uid = requireUid();
  const path = `workspaces/${WORKSPACE_ID}/state/current`;
  try {
    await setDoc(dailyStateRef(), {
      currentShift: daily.currentShift,
      activeDate: daily.activeDate,
      currentCardIndex: Math.min(50, Math.max(0, Math.floor(daily.currentCardIndex))),
      completedStepIds: daily.completedStepIds.slice(0, 50),
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function toCloudLogPayload(log: EveningLog, uid: string) {
  const base: Record<string, unknown> = {
    id: (log.id || `log-${log.date}`).slice(0, 64),
    date: log.date,
    lastUpdatedAt: (log.lastUpdatedAt || new Date().toISOString()).slice(0, 40),
    shiftMode: log.shiftMode === 'papa' ? 'papa' : 'mama',
    ritualCompletedIds: (log.ritualCompletedIds ?? []).slice(0, 50),
    checkIns: (log.checkIns ?? []).slice(-100),
    panicCount: Math.min(500, Math.max(0, Math.floor(log.panicCount ?? 0))),
    panicEvents: (log.panicEvents ?? []).slice(-200),
    toolsUsed: (log.toolsUsed ?? []).slice(0, 20),
    worryCount: Math.min(500, Math.max(0, Math.floor(log.worryCount ?? 0))),
    parentNote: (log.parentNote ?? '').slice(0, 3000),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };
  if (log.stepFeelings && Object.keys(log.stepFeelings).length > 0) {
    base.stepFeelings = stripUndefined(log.stepFeelings);
  }
  if (log.activityLogs && log.activityLogs.length > 0) {
    base.activityLogs = stripUndefined(log.activityLogs.slice(-200));
  }
  if (typeof log.estimatedSleepTime === 'string' && log.estimatedSleepTime.length > 0) {
    base.estimatedSleepTime = log.estimatedSleepTime.slice(0, 60);
  }
  if (typeof log.wakeCount === 'number' && Number.isFinite(log.wakeCount)) {
    base.wakeCount = Math.min(100, Math.max(0, Math.floor(log.wakeCount)));
  }
  if (log.morningMood) {
    base.morningMood = log.morningMood;
  }
  return stripUndefined(base);
}

export async function saveEveningLogToCloud(log: EveningLog): Promise<void> {
  const uid = requireUid();
  const path = `workspaces/${WORKSPACE_ID}/logs/${log.date}`;
  try {
    await setDoc(logDocRef(log.date), toCloudLogPayload(log, uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteEveningLogFromCloud(date: string): Promise<void> {
  requireUid();
  const path = `workspaces/${WORKSPACE_ID}/logs/${date}`;
  try {
    await deleteDoc(logDocRef(date));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveWorryToCloud(worry: WorryItem): Promise<void> {
  const uid = requireUid();
  const path = `workspaces/${WORKSPACE_ID}/worries/${worry.id}`;
  try {
    await setDoc(worryDocRef(worry.id), {
      id: worry.id,
      text: worry.text.slice(0, 500),
      icon: worry.icon,
      createdAt: worry.createdAt.slice(0, 40),
      locked: Boolean(worry.locked),
      ownerUid: uid,
      serverCreatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWorryFromCloud(worryId: string): Promise<void> {
  requireUid();
  const path = `workspaces/${WORKSPACE_ID}/worries/${worryId}`;
  try {
    await deleteDoc(worryDocRef(worryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllWorriesInCloud(worries: WorryItem[]): Promise<void> {
  requireUid();
  if (worries.length === 0) return;
  const path = `workspaces/${WORKSPACE_ID}/worries`;
  try {
    const batch = writeBatch(db);
    for (const w of worries.slice(0, 400)) {
      batch.delete(worryDocRef(w.id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllLogsInCloud(logs: EveningLog[]): Promise<void> {
  requireUid();
  if (logs.length === 0) return;
  const path = `workspaces/${WORKSPACE_ID}/logs`;
  try {
    const batch = writeBatch(db);
    for (const l of logs.slice(0, 400)) {
      batch.delete(logDocRef(l.date));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertMemberInCloud(
  rawEmail: string,
  displayName: string,
  role: InvitableRole
): Promise<void> {
  const uid = requireUid();
  const emailKey = normalizeEmail(rawEmail);
  if (!isValidEmailAddress(emailKey)) {
    throw new Error('Voer een geldig e-mailadres in.');
  }
  if (emailKey === ADMIN_EMAIL) {
    throw new Error('De beheerder heeft altijd toegang.');
  }
  const path = `workspaces/${WORKSPACE_ID}/members/${emailKey}`;
  try {
    const existing = await getDoc(memberDocRef(emailKey));
    const trimmedName = displayName.trim().slice(0, 80);
    if (existing.exists()) {
      const updatePayload: Record<string, unknown> = {
        role,
        addedByUid: uid,
        updatedAt: serverTimestamp(),
      };
      if (trimmedName) {
        updatePayload.displayName = trimmedName;
      }
      await updateDoc(memberDocRef(emailKey), updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        email: emailKey,
        role,
        addedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (trimmedName) {
        createPayload.displayName = trimmedName;
      }
      await setDoc(memberDocRef(emailKey), createPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateMemberRoleInCloud(
  emailKey: string,
  role: InvitableRole
): Promise<void> {
  const uid = requireUid();
  const path = `workspaces/${WORKSPACE_ID}/members/${emailKey}`;
  try {
    await updateDoc(memberDocRef(emailKey), {
      role,
      addedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMemberFromCloud(emailKey: string): Promise<void> {
  requireUid();
  const path = `workspaces/${WORKSPACE_ID}/members/${emailKey}`;
  try {
    await deleteDoc(memberDocRef(emailKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function ensureInitialCloudDocs(): Promise<void> {
  const uid = requireUid();
  const today = getTodayISO();
  try {
    const [settingsSnap, lockSnap, stateSnap] = await Promise.all([
      getDoc(settingsRef()),
      getDoc(parentLockRef()),
      getDoc(dailyStateRef()),
    ]);
    const batch = writeBatch(db);
    let dirty = false;
    if (!settingsSnap.exists()) {
      batch.set(
        settingsRef(),
        stripUndefined({
          ritualSteps: DEFAULT_SETTINGS.ritualSteps,
          chatCards: DEFAULT_SETTINGS.chatCards,
          updatedByUid: uid,
          updatedAt: serverTimestamp(),
        })
      );
      dirty = true;
    }
    if (!lockSnap.exists()) {
      batch.set(parentLockRef(), {
        pinCode: DEFAULT_SETTINGS.pinCode,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
      dirty = true;
    }
    if (!stateSnap.exists()) {
      batch.set(dailyStateRef(), {
        currentShift: 'mama',
        activeDate: today,
        currentCardIndex: 0,
        completedStepIds: [],
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
      dirty = true;
    }
    if (dirty) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${WORKSPACE_ID}`);
  }
}

export async function migrateLocalDataToCloud(
  localState: AppState,
  cloudLogs: EveningLog[],
  cloudWorries: WorryItem[]
): Promise<{ logsUploaded: number; worriesUploaded: number }> {
  const uid = requireUid();
  const mergedLogs = mergeLogsByDate(cloudLogs, localState.logs);
  const cloudDateSet = new Map(cloudLogs.map((l) => [l.date, l.lastUpdatedAt]));
  const logsToWrite = mergedLogs.filter((l) => {
    const prev = cloudDateSet.get(l.date);
    return !prev || prev !== l.lastUpdatedAt;
  });
  const worriesToWrite = pickNewLocalWorries(cloudWorries, localState.worries);

  try {
    // Upload settings & PIN first
    await saveSettingsToCloud(localState.settings);
    await saveParentLockToCloud(localState.settings.pinCode);

    // Upload logs in chunks well under Firestore's 500-op batch limit
    for (let i = 0; i < logsToWrite.length; i += 200) {
      const chunk = logsToWrite.slice(i, i + 200);
      const batch = writeBatch(db);
      for (const log of chunk) {
        batch.set(logDocRef(log.date), toCloudLogPayload(log, uid));
      }
      await batch.commit();
    }

    // Upload new worries
    for (let i = 0; i < worriesToWrite.length; i += 200) {
      const chunk = worriesToWrite.slice(i, i + 200);
      const batch = writeBatch(db);
      for (const w of chunk) {
        batch.set(worryDocRef(w.id), {
          id: w.id,
          text: w.text.slice(0, 500),
          icon: w.icon,
          createdAt: w.createdAt.slice(0, 40),
          locked: Boolean(w.locked),
          ownerUid: uid,
          serverCreatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    return { logsUploaded: logsToWrite.length, worriesUploaded: worriesToWrite.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${WORKSPACE_ID}`);
  }
}

export async function fetchInitialLogsOnce(): Promise<EveningLog[]> {
  const path = `workspaces/${WORKSPACE_ID}/logs`;
  try {
    const q = query(logsColRef(), orderBy('date', 'desc'), limit(365));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EveningLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeLogs(onData: (logs: EveningLog[]) => void): () => void {
  const path = `workspaces/${WORKSPACE_ID}/logs`;
  const q = query(logsColRef(), orderBy('date', 'desc'), limit(365));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id ?? `log-${d.id}`),
          date: String(data.date ?? d.id),
          lastUpdatedAt: String(data.lastUpdatedAt ?? ''),
          shiftMode: data.shiftMode === 'papa' ? 'papa' : 'mama',
          ritualCompletedIds: Array.isArray(data.ritualCompletedIds)
            ? (data.ritualCompletedIds as string[])
            : [],
          stepFeelings:
            data.stepFeelings && typeof data.stepFeelings === 'object'
              ? (data.stepFeelings as EveningLog['stepFeelings'])
              : undefined,
          checkIns: Array.isArray(data.checkIns) ? (data.checkIns as EveningLog['checkIns']) : [],
          panicCount: typeof data.panicCount === 'number' ? data.panicCount : 0,
          panicEvents: Array.isArray(data.panicEvents)
            ? (data.panicEvents as EveningLog['panicEvents'])
            : [],
          toolsUsed: Array.isArray(data.toolsUsed)
            ? (data.toolsUsed as EveningLog['toolsUsed'])
            : [],
          activityLogs: Array.isArray(data.activityLogs)
            ? (data.activityLogs as EveningLog['activityLogs'])
            : undefined,
          worryCount: typeof data.worryCount === 'number' ? data.worryCount : 0,
          estimatedSleepTime:
            typeof data.estimatedSleepTime === 'string' ? data.estimatedSleepTime : undefined,
          wakeCount: typeof data.wakeCount === 'number' ? data.wakeCount : undefined,
          morningMood:
            typeof data.morningMood === 'string'
              ? (data.morningMood as EveningLog['morningMood'])
              : undefined,
          parentNote: typeof data.parentNote === 'string' ? data.parentNote : '',
        } as EveningLog;
      });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeSettings(
  onData: (settings: { ritualSteps: AppSettings['ritualSteps']; chatCards: AppSettings['chatCards'] }) => void
): () => void {
  const path = `workspaces/${WORKSPACE_ID}/config/settings`;
  return onSnapshot(
    settingsRef(),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as Partial<AppSettings>;
      onData({
        ritualSteps: Array.isArray(data.ritualSteps)
          ? data.ritualSteps
          : DEFAULT_SETTINGS.ritualSteps,
        chatCards:
          Array.isArray(data.chatCards) && data.chatCards.length > 0
            ? data.chatCards
            : DEFAULT_SETTINGS.chatCards,
      });
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeParentLock(onData: (pinCode: string) => void): () => void {
  const path = `workspaces/${WORKSPACE_ID}/config/parentLock`;
  return onSnapshot(
    parentLockRef(),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as { pinCode?: unknown };
      if (typeof data.pinCode === 'string' && /^\d{4}$/.test(data.pinCode)) {
        onData(data.pinCode);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeDailyState(onData: (daily: RemoteDailyState) => void): () => void {
  const path = `workspaces/${WORKSPACE_ID}/state/current`;
  return onSnapshot(
    dailyStateRef(),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as Partial<RemoteDailyState>;
      onData({
        currentShift: data.currentShift === 'papa' ? 'papa' : 'mama',
        activeDate: typeof data.activeDate === 'string' ? data.activeDate : getTodayISO(),
        currentCardIndex:
          typeof data.currentCardIndex === 'number' && data.currentCardIndex >= 0
            ? Math.floor(data.currentCardIndex)
            : 0,
        completedStepIds: Array.isArray(data.completedStepIds)
          ? (data.completedStepIds as string[])
          : [],
      });
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeWorries(onData: (worries: WorryItem[]) => void): () => void {
  const path = `workspaces/${WORKSPACE_ID}/worries`;
  const q = query(worriesColRef(), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id ?? d.id),
          text: String(data.text ?? ''),
          icon: (data.icon as WorryItem['icon']) || 'wolkje',
          createdAt: String(data.createdAt ?? ''),
          locked: Boolean(data.locked ?? true),
        } as WorryItem;
      });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeMembers(onData: (members: WorkspaceMember[]) => void): () => void {
  const path = `workspaces/${WORKSPACE_ID}/members`;
  const q = query(membersColRef(), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as WorkspaceMember)
        .sort((a, b) => a.email.localeCompare(b.email));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}
