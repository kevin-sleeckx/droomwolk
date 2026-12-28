import { Heart, ListChecks, Moon, Music, RotateCcw, SmilePlus, Sparkles, Star } from 'lucide-react';
import { SHIFT_INFO } from '../data/defaults';
import { ShiftMode, TabId } from '../types';

interface HomeViewProps {
  shift: ShiftMode;
  onShiftChange: (shift: ShiftMode) => void;
  completedCount: number;
  totalSteps: number;
  hasEveningProgress: boolean;
  lockedWorriesCount: number;
  todayCheckInCount: number;
  isAudioPlaying: boolean;
  onNavigate: (tab: TabId) => void;
  onStartEvening: () => void;
  onRequestNewEvening: () => void;
  onOpenGames: () => void;
  onOpenPanic: () => void;
}

export function HomeView({
  shift,
  onShiftChange,
  completedCount,
  totalSteps,
  hasEveningProgress,
  lockedWorriesCount,
  todayCheckInCount,
  isAudioPlaying,
  onNavigate,
  onStartEvening,
  onRequestNewEvening,
  onOpenGames,
  onOpenPanic,
}: HomeViewProps) {
  const info = SHIFT_INFO[shift];
  const allStepsDone = totalSteps > 0 && completedCount === totalSteps;

  return (
    <div className="space-y-6 pb-4">
      {/* Nightshift Predictability Toggle */}
      <section aria-label="Wie brengt mij naar bed" className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium text-[#C8B6E2]">Wie brengt mij naar bed?</p>
            <h2 className="mt-1 text-lg font-semibold text-[#EFE6DF]">{info.title}</h2>
          </div>

          <div
            role="group"
            aria-label="Kies wie jou naar bed brengt"
            className="grid grid-cols-1 gap-2 rounded-2xl bg-[#1F1B2E] p-1.5 sm:grid-cols-2"
          >
            {(['mama', 'papa'] as ShiftMode[]).map((option) => {
              const active = shift === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onShiftChange(option)}
                  aria-pressed={active}
                  className={`min-h-[46px] rounded-xl px-4 py-2.5 text-sm font-semibold transition whitespace-nowrap ${
                    active
                      ? 'bg-[#E8B4BC]/90 text-[#1F1B2E] shadow-sm'
                      : 'text-[#CEC3D7] hover:bg-[#332C4A] hover:text-[#EFE6DF]'
                  }`}
                >
                  {SHIFT_INFO[option].buttonLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Fixed comforting farewell card */}
        <div className="mt-4 rounded-2xl border border-[#E8B4BC]/22 bg-[#1F1B2E]/85 p-4 sm:p-5">
          <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#E8B4BC]/15 text-[#E8B4BC] sm:mt-0.5 sm:h-10 sm:w-10">
              <Heart className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base leading-relaxed font-medium text-[#EFE6DF]">
                {info.cardMessage}
              </p>
              <p className="mt-1.5 text-sm text-[#CEC3D7]">{info.subNote}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Hero Welcome Banner with Storybook Illustration */}
      <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-6 lg:col-span-6 lg:p-7">
          <div>
            <p className="text-sm font-medium text-[#F4CBB2]">Rustige avond</p>
            <h1 className="mt-2 text-2xl font-bold leading-snug text-[#EFE6DF] sm:text-3xl">
              Welterusten lieve Amy, tijd voor rustige dromen.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#CEC3D7]">
              We doen alles stap voor stap. Jij hoeft niets te haasten. Mama of papa is dichtbij.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onStartEvening}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-5 py-3 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC] whitespace-nowrap"
            >
              <ListChecks className="h-4 w-4" aria-hidden="true" />
              {allStepsDone ? 'Start mijn avond opnieuw' : 'Start mijn avond'}
            </button>
            <button
              type="button"
              onClick={onOpenPanic}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#C8B6E2]/30 bg-[#332C4A] px-5 py-3 text-sm font-semibold text-[#EFE6DF] transition hover:bg-[#3E3659] whitespace-nowrap"
            >
              <Moon className="h-4 w-4 text-[#C8B6E2]" aria-hidden="true" />
              Help, ik heb stress!
            </button>
          </div>
          {hasEveningProgress && (
            <div className="mt-3">
              <button
                type="button"
                onClick={onRequestNewEvening}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-medium text-[#A99BB7] transition hover:bg-[#332C4A]/70 hover:text-[#EFE6DF]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Nieuwe avond starten
              </button>
            </div>
          )}
        </div>

        <div className="relative min-h-[210px] overflow-hidden rounded-3xl border border-[#C8B6E2]/16 bg-[#241E35] lg:col-span-6">
          <img
            src="/src/assets/images/amy_dream_banner_1798240673561.jpg"
            alt="Zachte maansikkel op roze en lavendel wolkjes onder warme sterretjes"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-90"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1F1B2E]/65 via-transparent to-[#1F1B2E]/15" />
        </div>
      </section>

      {/* Quick predictable navigation cards */}
      <section aria-label="Wat wil je doen?" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('ritueel')}
          className="group flex min-h-[132px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 text-left transition hover:border-[#E8B4BC]/40 hover:bg-[#332C4A]/90"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4CBB2]/15 text-[#F4CBB2]">
              <Star className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-[#CEC3D7] tabular-nums">
              {completedCount}/{totalSteps} klaar
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-base font-semibold text-[#EFE6DF]">Avondritueel &amp; Doosje</h3>
            <p className="mt-1 text-sm text-[#CEC3D7]">
              {lockedWorriesCount > 0
                ? `${lockedWorriesCount} ${lockedWorriesCount === 1 ? 'gedachte' : 'gedachten'} veilig op slot`
                : 'Stappen afvinken en piekers opbergen'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('checkin')}
          className="group flex min-h-[132px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 text-left transition hover:border-[#E8B4BC]/40 hover:bg-[#332C4A]/90"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8B4BC]/15 text-[#E8B4BC]">
              <SmilePlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-[#CEC3D7] tabular-nums">
              {todayCheckInCount > 0 ? `${todayCheckInCount}x vanavond` : 'Nog niet gedaan'}
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-base font-semibold text-[#EFE6DF]">Hoe voel ik mij?</h3>
            <p className="mt-1 text-sm text-[#CEC3D7]">
              Kies een gezichtje en wat je voelt in je lijf
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('geluiden')}
          className="group flex min-h-[132px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 text-left transition hover:border-[#E8B4BC]/40 hover:bg-[#332C4A]/90"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C8B6E2]/15 text-[#C8B6E2]">
              <Music className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-[#CEC3D7]">
              {isAudioPlaying ? 'Speelt zachtjes' : 'Staat uit'}
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-base font-semibold text-[#EFE6DF]">Slaapgeluiden</h3>
            <p className="mt-1 text-sm text-[#CEC3D7]">
              Warme ruis, zachte regen of een slaapliedje
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenGames}
          className="group flex min-h-[132px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 text-left transition hover:border-[#F4CBB2]/45 hover:bg-[#332C4A]/90"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4CBB2]/15 text-[#F4CBB2]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-[#CEC3D7]">Rust &amp; spel</span>
          </div>
          <div className="mt-4">
            <h3 className="text-base font-semibold text-[#EFE6DF]">Kleine zachte spelletjes</h3>
            <p className="mt-1 text-sm text-[#CEC3D7]">
              Sterrenstof, wolkjes tellen, kleuren en kletskaartje
            </p>
          </div>
        </button>
      </section>
    </div>
  );
}
