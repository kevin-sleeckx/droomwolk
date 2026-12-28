import { useEffect, useState } from 'react';
import {
  Home,
  ListChecks,
  Lock,
  Moon,
  Music,
  SmilePlus,
} from 'lucide-react';
import { CheckInView } from './components/CheckInView';
import { DimmerOverlay } from './components/DimmerOverlay';
import { EveningCardFlow } from './components/EveningCardFlow';
import { HomeView } from './components/HomeView';
import { PanicOverlay } from './components/PanicOverlay';
import { ParentView } from './components/ParentView';
import { RitualView } from './components/RitualView';
import { SoundView } from './components/SoundView';
import { StarfieldBackground } from './components/StarfieldBackground';
import { AppState, ActivityKind, BodySignalId, FeelingId, PanicToolId, TabId } from './types';
import { SoundChannelId, sleepAudio } from './utils/audioEngine';
import {
  addChatCard,
  addRitualStep,
  addWorry,
  clearAllWorries,
  deleteChatCard,
  deleteRitualStep,
  fullResetPreserveSettings,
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

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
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

  // Persist localStorage whenever state updates
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Auto-reset evening progress when local calendar date rolls over (YYYY-MM-DD, no UTC)
  useEffect(() => {
    const checkDateRollover = () => {
      setState((prev) => {
        const synced = syncStateToLocalDate(prev, new Date());
        if (synced !== prev) {
          setFlowResetKey((k) => k + 1);
          setEveningFlowOpen(false);
        }
        return synced;
      });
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
  }, []);

  // Always bring step counter into view when opening the card flow
  useEffect(() => {
    if (eveningFlowOpen) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [eveningFlowOpen]);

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

  const visibleSteps = getVisibleRitualSteps(state.settings.ritualSteps, state.currentShift);
  const completedIds = state.completedStepIdsByDate[state.activeDate] ?? [];
  const completedCount = visibleSteps.filter((s) => completedIds.includes(s.id)).length;
  const todayLog = state.logs.find((l) => l.date === state.activeDate);
  const hasEveningProgress =
    completedCount > 0 ||
    state.currentCardIndex > 0 ||
    Object.keys(todayLog?.stepFeelings ?? {}).length > 0;

  const handleConfirmNewEvening = () => {
    setState((prev) => resetTodayEvening(prev, new Date()));
    setFlowResetKey((k) => k + 1);
    setConfirmNewEveningOpen(false);
    setEveningFlowOpen(false);
    setActiveTab('ritueel');
  };

  const handleResetTodayParent = () => {
    setState((prev) => resetTodayAll(prev, new Date()));
    setFlowResetKey((k) => k + 1);
    setEveningFlowOpen(false);
  };

  const handleFullResetParent = () => {
    setState((prev) => fullResetPreserveSettings(prev, new Date()));
    setFlowResetKey((k) => k + 1);
    setEveningFlowOpen(false);
  };

  const handleOpenPanic = () => {
    setState((prev) => recordPanicPress(prev));
    setPanicOpen(true);
  };

  const handleSelectPanicTool = (tool: PanicToolId) => {
    setState((prev) => recordPanicToolUse(prev, tool));
  };

  const handleLogActivity = (
    kind: ActivityKind,
    durationSeconds: number,
    startedAtISO: string
  ) => {
    setState((prev) => recordActivitySession(prev, kind, durationSeconds, startedAtISO));
  };

  const handleSaveCheckIn = (
    stressScore: 1 | 2 | 3 | 4 | 5,
    feelings: FeelingId[],
    bodySignals: BodySignalId[]
  ) => {
    setState((prev) => recordCheckIn(prev, stressScore, feelings, bodySignals));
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
        <div className="mx-auto flex h-[56px] max-w-6xl items-center justify-between gap-4 px-4 md:h-[64px] md:gap-8 md:px-6">
          <button
            type="button"
            onClick={() => {
              setEveningFlowOpen(false);
              setActiveTab('home');
            }}
            className="text-base font-bold tracking-tight text-[#EFE6DF] whitespace-nowrap shrink-0 md:text-lg"
          >
            Amy&apos;s Droomwolkje
          </button>

          <nav
            aria-label="Hoofdnavigatie"
            className="hidden items-center gap-6 md:flex"
          >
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
            <span className="hidden sm:inline">Help, ik heb stress!</span>
            <span className="sm:hidden">Help, stress!</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-5 pb-24 md:px-6 md:pt-7 md:pb-12">
        {eveningFlowOpen ? (
          <EveningCardFlow
            key={flowResetKey}
            steps={visibleSteps}
            completedIds={completedIds}
            initialCardIndex={state.currentCardIndex}
            initialStepFeelings={todayLog?.stepFeelings ?? {}}
            onCardIndexChange={(idx) => setState((prev) => setCurrentCardIndex(prev, idx))}
            onSaveStepFeelings={(stepId, selectedFeelings) => {
              setState((prev) => recordRitualStepFeelings(prev, stepId, selectedFeelings));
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
                onShiftChange={(shift) => setState((prev) => setShiftMode(prev, shift))}
                completedCount={completedCount}
                totalSteps={visibleSteps.length}
                hasEveningProgress={hasEveningProgress}
                lockedWorriesCount={state.worries.length}
                todayCheckInCount={todayLog?.checkIns.length ?? 0}
                isAudioPlaying={isAudioPlaying}
                onNavigate={(tab) => {
                  if (tab === 'geluiden') setSoundSubTab('geluiden');
                  setActiveTab(tab);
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
                onToggleStep={(stepId) => setState((prev) => toggleRitualStep(prev, stepId))}
                onStartEvening={() => setEveningFlowOpen(true)}
                onRequestNewEvening={() => setConfirmNewEveningOpen(true)}
                worries={state.worries}
                onAddWorry={(text, icon) => setState((prev) => addWorry(prev, text, icon))}
                onReleaseWorry={(worryId) => setState((prev) => releaseWorry(prev, worryId))}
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
                onUpdateParentFields={(date, patch) =>
                  setState((prev) => updateParentFields(prev, date, patch))
                }
                onAddRitualStep={(label, hint) =>
                  setState((prev) => addRitualStep(prev, label, hint))
                }
                onUpdateRitualStep={(id, label, hint) =>
                  setState((prev) => updateRitualStep(prev, id, label, hint))
                }
                onDeleteRitualStep={(id) => setState((prev) => deleteRitualStep(prev, id))}
                onMoveRitualStep={(id, dir) => setState((prev) => moveRitualStep(prev, id, dir))}
                onAddChatCard={(prompt) => setState((prev) => addChatCard(prev, prompt))}
                onDeleteChatCard={(id) => setState((prev) => deleteChatCard(prev, id))}
                onChangePin={(pin) => setState((prev) => updatePinCode(prev, pin))}
                onClearWorries={() => setState((prev) => clearAllWorries(prev))}
                onResetToday={handleResetTodayParent}
                onFullReset={handleFullResetParent}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (combined with compact top bar <= 15% of 844px height) */}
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
            <h2
              id="confirm-new-evening-title"
              className="text-xl font-bold text-[#EFE6DF]"
            >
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
