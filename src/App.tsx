import {CloudBuddy} from './components/Flappie';
import { useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Home,
  ListChecks,
  Lock,
  Moon,
  Music,
  SmilePlus,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { CheckInView } from './components/CheckInView';
import { DimmerOverlay } from './components/DimmerOverlay';
import { EveningCardFlow } from './components/EveningCardFlow';
import { HomeView } from './components/HomeView';
import { PanicOverlay } from './components/PanicOverlay';
import { ParentView } from './components/ParentView';
import { RitualView } from './components/RitualView';
import { SoundView } from './components/SoundView';
import { StarfieldBackground } from './components/StarfieldBackground';
import {
  clearAllWorriesInCloud,
  deleteAllLogsInCloud,
  deleteEveningLogFromCloud,
  deleteMemberFromCloud,
  deleteWorryFromCloud,
  ensureInitialCloudDocs,
  migrateLocalDataToCloud,
  resolveUserRole,
  saveDailyStateToCloud,
  saveEveningLogToCloud,
  saveParentLockToCloud,
  saveSettingsToCloud,
  saveWorryToCloud,
  subscribeDailyState,
  subscribeLogs,
  subscribeMembers,
  subscribeParentLock,
  subscribeSettings,
  subscribeWorries,
  updateMemberRoleInCloud,
  upsertMemberInCloud,
} from './lib/cloudSync';
import {
  InvitableRole,
  WorkspaceMember,
  WorkspaceRole,
  auth,
  googleProvider,
} from './lib/firebase';
import {
  ActivityKind,
  AppState,
  BodySignalId,
  EveningLog,
  FeelingId,
  PanicToolId,
  TabId,
} from './types';
import { SoundChannelId, sleepAudio } from './utils/audioEngine';
import {
  SETTINGS_STORAGE_KEY,
  STORAGE_KEY,
  addChatCard,
  addRitualStep,
  addWorry,
  clearAllWorries,
  deleteChatCard,
  deleteRitualStep,
  fullResetPreserveSettings,
  getTodayISO,
  getVisibleRitualSteps,
  loadState,
  moveRitualStep,
  recordActivitySession,
  recordCheckIn,
  recordPanicPress,
  recordPanicToolUse,
  recordRitualStepFeelings,
  releaseWorry,
  resetTodayAll,
  resetTodayEvening,
  saveState,
  setCurrentCardIndex,
  setShiftMode,
  syncStateToLocalDate,
  toggleRitualStep,
  updateParentFields,
  updatePinCode,
  updateRitualStep,
} from './utils/storage';

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Overzicht', shortLabel: 'Thuis', icon: Home },
  { id: 'ritueel', label: 'Ritueel', shortLabel: 'Ritueel', icon: ListChecks },
  { id: 'checkin', label: 'Check-in', shortLabel: 'Gevoel', icon: SmilePlus },
  { id: 'geluiden', label: 'Rust & geluid', shortLabel: 'Rust', icon: Music },
  { id: 'ouders', label: 'Ouders', shortLabel: 'Ouders', icon: Lock },
];

type AuthPhase = 'loading' | 'signed_out' | 'unauthorized' | 'ready';

function checkHasLocalMigrationData(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const hasLogs = Array.isArray(parsed.logs) && parsed.logs.length > 0;
    const hasWorries = Array.isArray(parsed.worries) && parsed.worries.length > 0;
    return hasLogs || hasWorries;
  } catch {
    return false;
  }
}

export default function App() {
  // Authentication & workspace authorization state
  const [authPhase, setAuthPhase] = useState<AuthPhase>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<WorkspaceRole>('unauthorized');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);

  // Local migration UI state
  const [hasLocalDataToMigrate, setHasLocalDataToMigrate] = useState<boolean>(() =>
    checkHasLocalMigrationData()
  );
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationMessage, setMigrationMessage] = useState('');

  // App state (backed by Firestore once authenticated & authorized)
  const [state, setState] = useState<AppState>(() => {
    const initial = loadState();
    return { ...initial, logs: [], worries: [] };
  });
  const stateRef = useRef<AppState>(state);
  stateRef.current = state;

  const pendingLogTimersRef = useRef<Map<string, number>>(new Map());
  const pendingLogsRef = useRef<Map<string, EveningLog>>(new Map());

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [soundSubTab, setSoundSubTab] = useState<'geluiden' | 'spelletjes'>('geluiden');
  const [eveningFlowOpen, setEveningFlowOpen] = useState(false);
  const [flowResetKey, setFlowResetKey] = useState(0);
  const [confirmNewEveningOpen, setConfirmNewEveningOpen] = useState(false);
  const [panicOpen, setPanicOpen] = useState(false);
  const [dimmerOpen, setDimmerOpen] = useState(false);

  // Audio state
  const [activeChannels, setActiveChannels] = useState<Record<SoundChannelId, boolean>>({
    brown: false,
    rain: false,
    lullaby: false,
  });
  const [volumes, setVolumes] = useState<Record<SoundChannelId, number>>({
    brown: 0.45,
    rain: 0.35,
    lullaby: 0.35,
  });
  const [timerMinutes, setTimerMinutes] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  const isAudioPlaying =
    activeChannels.brown || activeChannels.rain || activeChannels.lullaby;
  const [loaded, setLoaded] = useState(false);
  const [writeFailed, setWriteFailed] = useState(false);
  const reportFailure = () => setWriteFailed(true);
  const canWrite = userRole === 'admin' || userRole === 'parent';

  // Flush any debounced parent-field log edits before page hide or unmount
  const flushPendingLogWrites = () => {
    pendingLogTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    pendingLogTimersRef.current.clear();
    const toFlush = Array.from(pendingLogsRef.current.values());
    pendingLogsRef.current.clear();
    if (canWrite && auth.currentUser) {
      toFlush.forEach((log) => {
        void saveEveningLogToCloud(log).catch(reportFailure);
      });
    }
  };

  const scheduleDebouncedLogWrite = (log: EveningLog) => {
    if (!canWrite) return;
    pendingLogsRef.current.set(log.date, log);
    const existingTimer = pendingLogTimersRef.current.get(log.date);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
    }
    const timerId = window.setTimeout(() => {
      pendingLogTimersRef.current.delete(log.date);
      const latest = pendingLogsRef.current.get(log.date);
      pendingLogsRef.current.delete(log.date);
      if (latest) {
        void saveEveningLogToCloud(latest).catch(reportFailure);
      }
    }, 1000);
    pendingLogTimersRef.current.set(log.date, timerId);
  };

  const pushDailyState = (next: AppState) => {
    if (!canWrite) return;
    void saveDailyStateToCloud({
      currentShift: next.currentShift,
      activeDate: next.activeDate,
      currentCardIndex: next.currentCardIndex,
      completedStepIds: next.completedStepIdsByDate[next.activeDate] ?? [],
    }).catch(reportFailure);
  };

  const applyAndSync = (
    updater: (prev: AppState) => AppState,
    options?: { syncDaily?: boolean; syncLogDate?: string; syncSettings?: boolean; syncPin?: boolean; debounceLog?: boolean }
  ) => {
    const prev = stateRef.current;
    const next = updater(prev);
    stateRef.current = next;
    setState(next);

    if (!canWrite) return next;

    if (options?.syncDaily) {
      pushDailyState(next);
    }
    if (options?.syncLogDate) {
      const targetLog = next.logs.find((l) => l.date === options.syncLogDate);
      if (targetLog) {
        if (options.debounceLog) {
          scheduleDebouncedLogWrite(targetLog);
        } else {
          // Cancel any queued debounced write for this date to avoid stale overwrite
          const queuedTimer = pendingLogTimersRef.current.get(targetLog.date);
          if (queuedTimer !== undefined) {
            window.clearTimeout(queuedTimer);
            pendingLogTimersRef.current.delete(targetLog.date);
            pendingLogsRef.current.delete(targetLog.date);
          }
          void saveEveningLogToCloud(targetLog).catch(reportFailure);
        }
      }
    }
    if (options?.syncSettings) {
      void saveSettingsToCloud(next.settings).catch(reportFailure);
    }
    if (options?.syncPin) {
      void saveParentLockToCloud(next.settings.pinCode).catch(reportFailure);
    }
    return next;
  };

  // Monitor Firebase Auth state & resolve workspace membership
  useEffect(() => {
    let active = true;
    let generation = 0;
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      void (async () => {
        if (!active) return;
        const current = ++generation;
        setLoaded(false);
        setWriteFailed(false);
        if (!firebaseUser) {
          setUser(null);
          setUserRole('unauthorized');
          setMembers([]);
          setAuthPhase('signed_out');
          return;
        }
        setAuthPhase('loading');
        setUser(firebaseUser);
        try {
          const role = await resolveUserRole(firebaseUser);
          if (!active || current !== generation) return;
          setUserRole(role);
          if (role !== 'admin' && role !== 'parent') {
            setAuthPhase('unauthorized');
            return;
          }
          if (role === 'admin' || role === 'parent') {
            await ensureInitialCloudDocs();
          }
          if (!active || current !== generation) return;
          setHasLocalDataToMigrate(checkHasLocalMigrationData());
          setAuthPhase('ready');
        } catch (err) {
          if (!active || current !== generation) return;
          console.error('Toegangscontrole fout:', err);
          setAuthError('Aanmelden of controleren van toegang lukte niet. Probeer opnieuw.');
          setAuthPhase('signed_out');
        }
      })();
    });
    return () => {
      active = false;
      unsubAuth();
    };
  }, []);

  // Attach scoped real-time Firestore subscriptions once authorized
  useEffect(() => {
    if (authPhase !== 'ready' || userRole === 'unauthorized') return;

    // Never open the dashboard with a temporary PIN or write over a still-loading log.
    const pending = new Set(['logs', 'settings', 'lock', 'daily', 'worries']);
    let live = true;
    const received = (name: string) => {
      if (live && pending.delete(name) && pending.size === 0) setLoaded(true);
    };
    const failed = () => {
      if (!live) return;
      live = false;
      setLoaded(false);
      setAuthError('Het logboek kon niet worden geladen. Controleer je verbinding en meld opnieuw aan.');
      setAuthPhase('signed_out');
    };

    const unsubs: (() => void)[] = [];

    unsubs.push(
      subscribeLogs((cloudLogs) => {
        received('logs');
        setState((prev) => ({ ...prev, logs: cloudLogs }));
      }, failed)
    );

    unsubs.push(
      subscribeSettings((remoteSettings) => {
        received('settings');
        setState((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            ritualSteps: remoteSettings.ritualSteps,
            chatCards: remoteSettings.chatCards,
          },
        }));
      }, failed)
    );

    if (userRole === 'admin' || userRole === 'parent') {
      unsubs.push(
        subscribeParentLock((remotePin) => {
          received('lock');
          setState((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              pinCode: remotePin,
            },
          }));
        }, failed)
      );

      unsubs.push(
        subscribeDailyState((remoteDaily) => {
          received('daily');
          const today = getTodayISO(new Date());
          const isSameDay = remoteDaily.activeDate === today;
          setState((prev) => ({
            ...prev,
            currentShift: remoteDaily.currentShift,
            activeDate: today,
            currentCardIndex: isSameDay ? remoteDaily.currentCardIndex : 0,
            completedStepIdsByDate: isSameDay ? { [today]: remoteDaily.completedStepIds } : {},
          }));
        }, failed)
      );

      unsubs.push(
        subscribeWorries((cloudWorries) => {
          received('worries');
          setState((prev) => ({ ...prev, worries: cloudWorries }));
        }, failed)
      );
    }

    if (userRole === 'admin') {
      unsubs.push(subscribeMembers((cloudMembers) => setMembers(cloudMembers), failed));
    }

    return () => {
      live = false;
      flushPendingLogWrites();
      unsubs.forEach((fn) => fn());
    };
  }, [authPhase, userRole]);

  // Flush debounced writes when switching away from tab
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingLogWrites();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  });

  // Auto-reset evening progress when local calendar date rolls over (YYYY-MM-DD, no UTC)
  useEffect(() => {
    if (authPhase !== 'ready' || !canWrite) return;
    const checkDateRollover = () => {
      const prev = stateRef.current;
      const synced = syncStateToLocalDate(prev, new Date());
      if (synced !== prev) {
        stateRef.current = synced;
        setState(synced);
        setFlowResetKey((k) => k + 1);
        setEveningFlowOpen(false);
        pushDailyState(synced);
      }
    };
    const intervalId = window.setInterval(checkDateRollover, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkDateRollover();
    };
    window.addEventListener('focus', checkDateRollover);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkDateRollover);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [authPhase, canWrite]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab, eveningFlowOpen]);

  // Sleep timer countdown
  useEffect(() => {
    if (remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      sleepAudio.stopAll();
      setActiveChannels({ brown: false, rain: false, lullaby: false });
      setTimerMinutes(null);
      setRemainingSeconds(null);
      return;
    }
    const id = window.setTimeout(() => {
      setRemainingSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [remainingSeconds]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      sleepAudio.stopAll();
    };
  }, []);

  const handleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
          ? err.code
          : '';
      const msg = err instanceof Error ? err.message : '';
      const host = window.location.hostname;

      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        setAuthError(
          `Het domein "${host}" staat nog niet op de lijst met geautoriseerde domeinen in Firebase. Voeg "${host}" toe in Firebase Console onder Authentication → Instellingen → Geautoriseerde domeinen.`
        );
      } else if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        setAuthError('Het inlogvenster werd gesloten. Probeer het gerust opnieuw.');
      } else if (code === 'auth/cancelled-popup-request') {
        setAuthError('Er stond al een inlogvenster open. Probeer het opnieuw.');
      } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        setAuthError('Je browser blokkeerde het inlogvenster. Sta pop-ups toe voor deze app.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('Google-inlog staat nog niet ingeschakeld in Firebase Authentication.');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Geen verbinding met de inlogserver. Controleer je internetverbinding.');
      } else {
        setAuthError(
          `Inloggen met Google lukte niet${code ? ` (${code})` : ''}. Controleer je verbinding en de domeininstelling in Firebase.`
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    flushPendingLogWrites();
    sleepAudio.stopAll();
    setActiveChannels({ brown: false, rain: false, lullaby: false });
    setEveningFlowOpen(false);
    setPanicOpen(false);
    setDimmerOpen(false);
    setActiveTab('home');
    await signOut(auth);
  };

  const handleMigrateLocalData = async () => {
    if (!canWrite) return;
    setIsMigrating(true);
    setMigrationMessage('');
    try {
      const localState = loadState(new Date());
      const result = await migrateLocalDataToCloud(localState, stateRef.current.logs, stateRef.current.worries);
      // Save latest migrated state reference cleanly and clear local session key so prompt disappears
      saveState(stateRef.current);
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      setHasLocalDataToMigrate(false);
      setMigrationMessage(
        `Overgezet naar de cloud (${result.logsUploaded} ${result.logsUploaded === 1 ? 'avond' : 'avonden'}, ${result.worriesUploaded} piekers).`
      );
      window.setTimeout(() => setMigrationMessage(''), 5000);
    } catch (err) {
      console.error('Migratiefout:', err);
      setMigrationMessage('Overzetten is niet gelukt. Controleer je verbinding en probeer opnieuw.');
    } finally {
      setIsMigrating(false);
    }
  };

  if (authPhase !== 'ready' || !loaded) {
    return (
      <AuthGate
        mode={authPhase === 'loading' || authPhase === 'ready' ? 'loading' : authPhase === 'unauthorized' ? 'unauthorized' : 'signed_out'}
        userEmail={user?.email}
        errorMessage={authError}
        isBusy={authBusy}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />
    );
  }


  const withBuddy = eveningFlowOpen || (activeTab !== 'home' && activeTab !== 'ouders');
  const visibleSteps = getVisibleRitualSteps(state.settings.ritualSteps, state.currentShift);
  const completedIds = state.completedStepIdsByDate[state.activeDate] ?? [];
  const completedCount = visibleSteps.filter((s) => completedIds.includes(s.id)).length;
  const todayLog = state.logs.find((l) => l.date === state.activeDate);
  const hasEveningProgress =
    completedCount > 0 ||
    state.currentCardIndex > 0 ||
    Object.keys(todayLog?.stepFeelings ?? {}).length > 0;

  const handleConfirmNewEvening = () => {
    const today = stateRef.current.activeDate;
    applyAndSync((prev) => resetTodayEvening(prev, new Date()), {
      syncDaily: true,
      syncLogDate: today,
    });
    setFlowResetKey((k) => k + 1);
    setConfirmNewEveningOpen(false);
    setEveningFlowOpen(false);
    setActiveTab('ritueel');
  };

  const handleResetTodayParent = () => {
    const today = stateRef.current.activeDate;
    const worriesToday = stateRef.current.worries.filter((w) => w.createdAt.startsWith(today));
    applyAndSync((prev) => resetTodayAll(prev, new Date()), { syncDaily: true });
    void deleteEveningLogFromCloud(today).catch(reportFailure);
    worriesToday.forEach((w) => void deleteWorryFromCloud(w.id).catch(reportFailure));
    setFlowResetKey((k) => k + 1);
    setEveningFlowOpen(false);
  };

  const handleFullResetParent = () => {
    flushPendingLogWrites();
    const logsToDelete = stateRef.current.logs.slice();
    const worriesToDelete = stateRef.current.worries.slice();
    applyAndSync((prev) => fullResetPreserveSettings(prev, new Date()), { syncDaily: true });
    void deleteAllLogsInCloud(logsToDelete).catch(reportFailure);
    void clearAllWorriesInCloud(worriesToDelete).catch(reportFailure);
    setFlowResetKey((k) => k + 1);
    setEveningFlowOpen(false);
  };

  const handleOpenPanic = () => {
    const today = stateRef.current.activeDate;
    applyAndSync((prev) => recordPanicPress(prev), { syncLogDate: today });
    setPanicOpen(true);
  };

  const handleSelectPanicTool = (tool: PanicToolId) => {
    const today = stateRef.current.activeDate;
    applyAndSync((prev) => recordPanicToolUse(prev, tool), { syncLogDate: today });
  };

  const handleLogActivity = (
    kind: ActivityKind,
    durationSeconds: number,
    startedAtISO: string
  ) => {
    const today = stateRef.current.activeDate;
    applyAndSync((prev) => recordActivitySession(prev, kind, durationSeconds, startedAtISO), {
      syncLogDate: today,
    });
  };

  const handleSaveCheckIn = (
    stressScore: 1 | 2 | 3 | 4 | 5,
    feelings: FeelingId[],
    bodySignals: BodySignalId[]
  ) => {
    const today = stateRef.current.activeDate;
    applyAndSync((prev) => recordCheckIn(prev, stressScore, feelings, bodySignals), {
      syncLogDate: today,
    });
  };

  const handleToggleChannel = (channel: SoundChannelId) => {
    setActiveChannels((prev) => {
      const nextVal = !prev[channel];
      sleepAudio.setChannelActive(channel, nextVal);
      return { ...prev, [channel]: nextVal };
    });
  };

  const handleVolumeChange = (channel: SoundChannelId, value: number) => {
    setVolumes((prev) => ({ ...prev, [channel]: value }));
    sleepAudio.setChannelVolume(channel, value);
  };

  const handleSelectTimer = (minutes: number | null) => {
    setTimerMinutes(minutes);
    setRemainingSeconds(minutes === null ? null : minutes * 60);
  };

  const handleStopAllAudio = () => {
    sleepAudio.stopAll();
    setActiveChannels({ brown: false, rain: false, lullaby: false });
    setTimerMinutes(null);
    setRemainingSeconds(null);
  };

  return (
    <div className="relative min-h-screen bg-[#1F1B2E] text-[#EFE6DF]">
      <StarfieldBackground />

      {/* Top Navigation Bar — clean 3-zone contract on desktop, compact on mobile */}
      <header className="no-print sticky top-0 z-30 border-b border-[#C8B6E2]/14 bg-[#1F1B2E]/90 backdrop-blur-md">
        <div className={`mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 md:px-5 lg:gap-5 ${withBuddy ? "with-buddy h-[66px]" : "h-[56px] md:h-[64px]"}`}>
          <button
            type="button"
            onClick={() => {
              setEveningFlowOpen(false);
              setActiveTab('home');
            }}
            className="text-base font-bold tracking-tight text-[#EFE6DF] whitespace-nowrap shrink-0 md:text-lg"
          >
            <span className="brand-long">Amy&apos;s </span>Droomwolkje
          </button>

          {withBuddy && <CloudBuddy/>}
          <nav aria-label="Hoofdnavigatie" className="hidden items-center gap-3 lg:gap-6 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = !eveningFlowOpen && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setEveningFlowOpen(false);
                    setActiveTab(item.id);
                  }}
                  className={`border-b-2 py-1 text-sm font-medium transition whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#E8B4BC] text-[#EFE6DF]'
                      : 'border-transparent text-[#CEC3D7] hover:text-[#EFE6DF]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleOpenPanic}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl bg-[#E8B4BC]/90 px-3.5 py-2 text-xs font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC] whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
          >
            <Moon className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline">Ik wil wat hulp</span>
            <span className="lg:hidden">Hulp</span>
          </button>
        </div>
      </header>

      {writeFailed && (
        <div role="alert" className="relative z-10 mx-auto max-w-lg rounded-xl bg-[#523549] p-4">
          Niet alles is opgeslagen. Controleer je verbinding en probeer de wijziging opnieuw.
          <button className="ml-3 underline" onClick={() => setWriteFailed(false)}>Sluiten</button>
        </div>
      )}
      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-5 pb-24 md:px-6 md:pt-7 md:pb-12">
        {eveningFlowOpen ? (
          <EveningCardFlow
            key={flowResetKey}
            steps={visibleSteps}
            completedIds={completedIds}
            initialCardIndex={state.currentCardIndex}
            initialStepFeelings={todayLog?.stepFeelings ?? {}}
            onCardIndexChange={(idx) =>
              applyAndSync((prev) => setCurrentCardIndex(prev, idx), { syncDaily: true })
            }
            onSaveStepFeelings={(stepId, selectedFeelings) => {
              const today = stateRef.current.activeDate;
              applyAndSync((prev) => recordRitualStepFeelings(prev, stepId, selectedFeelings), {
                syncDaily: true,
                syncLogDate: today,
              });
            }}
            onSaveCheckIn={handleSaveCheckIn}
            onRequestNewEvening={() => setConfirmNewEveningOpen(true)}
            onExit={(targetTab) => {
              setEveningFlowOpen(false);
              if (targetTab) setActiveTab(targetTab);
            }}
            onOpenPanic={handleOpenPanic}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeView
                shift={state.currentShift}
                onShiftChange={(shift) => {
                  const today = stateRef.current.activeDate;
                  applyAndSync((prev) => setShiftMode(prev, shift), {
                    syncDaily: true,
                    syncLogDate: today,
                  });
                }}
                completedCount={completedCount}
                totalSteps={visibleSteps.length}
                hasEveningProgress={hasEveningProgress}
                lockedWorriesCount={state.worries.length}
                todayCheckInCount={todayLog?.checkIns.length ?? 0}
                isAudioPlaying={isAudioPlaying}
                onNavigate={(tab) => {
                  if (tab === 'geluiden') setSoundSubTab('geluiden');
                  setActiveTab(tab);
                  if (tab === 'ritueel') requestAnimationFrame(() => requestAnimationFrame(() =>
                    document.getElementById('doosje')?.scrollIntoView()
                  ));
                }}
                onStartEvening={() => setEveningFlowOpen(true)}
                onRequestNewEvening={() => setConfirmNewEveningOpen(true)}
                onOpenGames={() => {
                  setSoundSubTab('spelletjes');
                  setActiveTab('geluiden');
                }}
                onOpenPanic={handleOpenPanic}
              />
            )}

            {activeTab === 'ritueel' && (
              <RitualView
                steps={visibleSteps}
                completedIds={completedIds}
                onToggleStep={(stepId) => {
                  const today = stateRef.current.activeDate;
                  applyAndSync((prev) => toggleRitualStep(prev, stepId), {
                    syncDaily: true,
                    syncLogDate: today,
                  });
                }}
                onStartEvening={() => setEveningFlowOpen(true)}
                onRequestNewEvening={() => setConfirmNewEveningOpen(true)}
                worries={state.worries}
                onAddWorry={(text, icon) => {
                  const today = stateRef.current.activeDate;
                  const next = applyAndSync((prev) => addWorry(prev, text, icon), {
                    syncLogDate: today,
                  });
                  const newest = next.worries[0];
                  if (newest) void saveWorryToCloud(newest).catch(reportFailure);
                }}
                onReleaseWorry={(worryId) => {
                  applyAndSync((prev) => releaseWorry(prev, worryId));
                  void deleteWorryFromCloud(worryId).catch(reportFailure);
                }}
              />
            )}

            {activeTab === 'checkin' && (
              <CheckInView
                onSaveCheckIn={handleSaveCheckIn}
                onOpenPanic={handleOpenPanic}
              />
            )}

            {activeTab === 'geluiden' && (
              <SoundView
                key={soundSubTab}
                defaultSubTab={soundSubTab}
                chatCards={state.settings.chatCards}
                onLogActivity={handleLogActivity}
                activeChannels={activeChannels}
                volumes={volumes}
                timerMinutes={timerMinutes}
                remainingSeconds={remainingSeconds}
                onToggleChannel={handleToggleChannel}
                onVolumeChange={handleVolumeChange}
                onSelectTimer={handleSelectTimer}
                onStopAll={handleStopAllAudio}
                onEnableDimmer={() => setDimmerOpen(true)}
              />
            )}

            {activeTab === 'ouders' && (
              <ParentView
                state={state}
                userEmail={user?.email}
                userRole={userRole}
                members={members}
                onSignOut={() => void handleSignOut()}
                onAddMember={async (email, displayName, role) => {
                  await upsertMemberInCloud(email, displayName, role);
                }}
                onUpdateMemberRole={async (email, role: InvitableRole) => {
                  await updateMemberRoleInCloud(email, role);
                }}
                onDeleteMember={async (email) => {
                  await deleteMemberFromCloud(email);
                }}
                hasLocalDataToMigrate={hasLocalDataToMigrate}
                onMigrateLocalData={handleMigrateLocalData}
                isMigrating={isMigrating}
                migrationMessage={migrationMessage}
                onUpdateParentFields={(date, patch) => {
                  const isTextField =
                    'parentNote' in patch || 'estimatedSleepTime' in patch;
                  applyAndSync((prev) => updateParentFields(prev, date, patch), {
                    syncLogDate: date,
                    debounceLog: isTextField,
                  });
                }}
                onAddRitualStep={(label, hint) =>
                  applyAndSync((prev) => addRitualStep(prev, label, hint), { syncSettings: true })
                }
                onUpdateRitualStep={(id, label, hint) =>
                  applyAndSync((prev) => updateRitualStep(prev, id, label, hint), {
                    syncSettings: true,
                  })
                }
                onDeleteRitualStep={(id) =>
                  applyAndSync((prev) => deleteRitualStep(prev, id), { syncSettings: true })
                }
                onMoveRitualStep={(id, dir) =>
                  applyAndSync((prev) => moveRitualStep(prev, id, dir), { syncSettings: true })
                }
                onAddChatCard={(prompt) =>
                  applyAndSync((prev) => addChatCard(prev, prompt), { syncSettings: true })
                }
                onDeleteChatCard={(id) =>
                  applyAndSync((prev) => deleteChatCard(prev, id), { syncSettings: true })
                }
                onChangePin={(pin) =>
                  applyAndSync((prev) => updatePinCode(prev, pin), { syncPin: true })
                }
                onClearWorries={() => {
                  const existing = stateRef.current.worries.slice();
                  applyAndSync((prev) => clearAllWorries(prev));
                  void clearAllWorriesInCloud(existing).catch(reportFailure);
                }}
                onResetToday={handleResetTodayParent}
                onFullReset={handleFullResetParent}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobiele navigatie"
        className="no-print fixed right-0 bottom-0 left-0 z-30 border-t border-[#C8B6E2]/16 bg-[#1F1B2E]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-[58px] grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = !eveningFlowOpen && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setEveningFlowOpen(false);
                  setActiveTab(item.id);
                }}
                className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
                  active ? 'text-[#E8B4BC]' : 'text-[#A99BB7]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Panic Helper Overlay */}
      <PanicOverlay
        visible={panicOpen}
        chatCards={state.settings.chatCards}
        onClose={() => setPanicOpen(false)}
        onSelectTool={handleSelectPanicTool}
        onLogActivity={handleLogActivity}
      />

      {/* Melatonin-safe Dimmer Overlay */}
      <DimmerOverlay
        visible={dimmerOpen}
        isAudioPlaying={isAudioPlaying}
        onDismiss={() => setDimmerOpen(false)}
      />

      {/* Melatonin-safe confirmation dialog for "Nieuwe avond starten" */}
      {confirmNewEveningOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-new-evening-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#120E1D]/88 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#C8B6E2]/25 bg-[#29233C] p-6 shadow-2xl">
            <CloudBuddy/>
            <h2 id="confirm-new-evening-title" className="text-xl font-bold text-[#EFE6DF]">
              Nieuwe avond starten?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#CEC3D7]">
              Wil je de afgevinkte stappen, gekozen gevoelens bij de kaarten en je kaartpositie
              van vandaag weer op 0 zetten? Eerdere avonden blijven veilig bewaard voor mama en papa.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmNewEveningOpen(false)}
                className="min-h-[46px] rounded-2xl border border-[#C8B6E2]/25 bg-[#1F1B2E] px-5 py-2.5 text-sm font-medium text-[#CEC3D7] transition hover:bg-[#332C4A]"
              >
                Annuleren
              </button>
              <button
                type="button"
                onClick={handleConfirmNewEvening}
                className="min-h-[46px] rounded-2xl bg-[#E8B4BC]/92 px-5 py-2.5 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
              >
                Ja, start opnieuw
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
