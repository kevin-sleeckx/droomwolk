import { useState } from 'react';
import { CloudRain, Moon, Music, Play, Square, Volume2, Wind } from 'lucide-react';
import { ActivityKind, ChatCard } from '../types';
import { SoundChannelId } from '../utils/audioEngine';
import { GentleGames } from './GentleGames';

interface SoundViewProps {
  activeChannels: Record<SoundChannelId, boolean>;
  volumes: Record<SoundChannelId, number>;
  timerMinutes: number | null;
  remainingSeconds: number | null;
  chatCards: ChatCard[];
  onLogActivity: (kind: ActivityKind, durationSeconds: number, startedAtISO: string) => void;
  defaultSubTab?: 'geluiden' | 'spelletjes';
  onToggleChannel: (channel: SoundChannelId) => void;
  onVolumeChange: (channel: SoundChannelId, value: number) => void;
  onSelectTimer: (minutes: number | null) => void;
  onStopAll: () => void;
  onEnableDimmer: () => void;
}

const CHANNELS: {
  id: SoundChannelId;
  title: string;
  description: string;
  icon: typeof Wind;
  accent: string;
}[] = [
  {
    id: 'brown',
    title: 'Warme ruis',
    description: 'Vult de stilte rustig op. Zo hoor je je buik en hartslag minder.',
    icon: Wind,
    accent: '#F4CBB2',
  },
  {
    id: 'rain',
    title: 'Zachte regen',
    description: 'Rustige druppels op een raam.',
    icon: CloudRain,
    accent: '#C8B6E2',
  },
  {
    id: 'lullaby',
    title: 'Dromerig slaapliedje',
    description: 'Zachte muziekdoosje-tonen voor een kalme avond.',
    icon: Music,
    accent: '#E8B4BC',
  },
];

function formatCountdown(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function SoundView({
  activeChannels,
  volumes,
  timerMinutes,
  remainingSeconds,
  chatCards,
  onLogActivity,
  defaultSubTab = 'geluiden',
  onToggleChannel,
  onVolumeChange,
  onSelectTimer,
  onStopAll,
  onEnableDimmer,
}: SoundViewProps) {
  const [subTab, setSubTab] = useState<'geluiden' | 'spelletjes'>(defaultSubTab);
  const anyPlaying = activeChannels.brown || activeChannels.rain || activeChannels.lullaby;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-4">
      {/* Switch between Slaapgeluiden and Kleine zachte spelletjes */}
      <div
        role="group"
        aria-label="Kies rust of afleiding"
        className="grid grid-cols-2 gap-2 rounded-2xl bg-[#1F1B2E] p-1.5"
      >
        <button
          type="button"
          onClick={() => setSubTab('geluiden')}
          aria-pressed={subTab === 'geluiden'}
          className={`min-h-[46px] rounded-xl px-4 py-2 text-sm font-semibold transition whitespace-nowrap ${
            subTab === 'geluiden'
              ? 'bg-[#332C4A] text-[#EFE6DF]'
              : 'text-[#A99BB7] hover:text-[#EFE6DF]'
          }`}
        >
          Slaapgeluiden
        </button>
        <button
          type="button"
          onClick={() => setSubTab('spelletjes')}
          aria-pressed={subTab === 'spelletjes'}
          className={`min-h-[46px] rounded-xl px-3 py-2 text-sm font-semibold transition whitespace-nowrap sm:px-4 ${
            subTab === 'spelletjes'
              ? 'bg-[#E8B4BC]/90 text-[#1F1B2E]'
              : 'text-[#A99BB7] hover:text-[#EFE6DF]'
          }`}
        >
          <span className="hidden sm:inline">Kleine zachte spelletjes</span>
          <span className="sm:hidden">Spelletjes</span>
        </button>
      </div>

      {subTab === 'spelletjes' ? (
        <GentleGames chatCards={chatCards} onLogActivity={onLogActivity} />
      ) : (
        <>
          <section className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#C8B6E2]">Zachte geluiden</p>
            <h1 className="mt-1 text-2xl font-bold text-[#EFE6DF]">Slaapgeluiden</h1>
            <p className="mt-2 text-base text-[#CEC3D7]">
              Kies een geluid dat fijn voelt. Je mag er ook meerdere samen aanzetten.
            </p>
          </div>
          {anyPlaying && (
            <button
              type="button"
              onClick={onStopAll}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#C8B6E2]/25 bg-[#332C4A] px-4 py-2 text-sm font-medium text-[#EFE6DF] transition hover:bg-[#3E3559]"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Stop alles
            </button>
          )}
        </div>

        <div className="mt-6 space-y-4">
          {CHANNELS.map((ch) => {
            const Icon = ch.icon;
            const isActive = activeChannels[ch.id];
            const volPct = Math.round(volumes[ch.id] * 100);
            return (
              <div
                key={ch.id}
                className={`rounded-2xl border p-4 sm:p-5 transition ${
                  isActive
                    ? 'border-[#E8B4BC]/40 bg-[#332C4A]/90'
                    : 'border-[#C8B6E2]/14 bg-[#1F1B2E]/75'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: `${ch.accent}22`, color: ch.accent }}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-base font-semibold text-[#EFE6DF]">{ch.title}</h2>
                      <p className="mt-0.5 text-sm text-[#CEC3D7]">{ch.description}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleChannel(ch.id)}
                    aria-pressed={isActive}
                    className={`inline-flex min-h-[46px] min-w-[120px] shrink-0 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition whitespace-nowrap ${
                      isActive
                        ? 'bg-[#E8B4BC]/92 text-[#1F1B2E]'
                        : 'border border-[#C8B6E2]/25 bg-[#29233C] text-[#EFE6DF] hover:bg-[#3A3252]'
                    }`}
                  >
                    {isActive ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        Aan
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        Zet aan
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <Volume2 className="h-4 w-4 shrink-0 text-[#A99BB7]" aria-hidden="true" />
                  <label htmlFor={`vol-${ch.id}`} className="sr-only">
                    Volume voor {ch.title}
                  </label>
                  <input
                    id={`vol-${ch.id}`}
                    type="range"
                    min={0}
                    max={100}
                    value={volPct}
                    onChange={(e) => onVolumeChange(ch.id, Number(e.target.value) / 100)}
                    className="sleep-slider"
                  />
                  <span className="w-11 shrink-0 text-right text-sm font-medium text-[#CEC3D7] tabular-nums">
                    {volPct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sleep Timer & Melatonin-safe Dimmer */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-[#EFE6DF]">Slaaptimer</h2>
          <p className="mt-1 text-sm text-[#CEC3D7]">
            Het geluid stopt vanzelf wanneer de tijd op is.
          </p>

          <div className="mt-4 grid grid-cols-4 gap-2">
            {[15, 30, 45].map((min) => {
              const active = timerMinutes === min;
              return (
                <button
                  key={min}
                  type="button"
                  onClick={() => onSelectTimer(min)}
                  aria-pressed={active}
                  className={`min-h-[46px] rounded-2xl border px-2 text-sm font-semibold transition tabular-nums ${
                    active
                      ? 'border-[#F4CBB2]/55 bg-[#F4CBB2]/22 text-[#F4CBB2]'
                      : 'border-[#C8B6E2]/14 bg-[#1F1B2E] text-[#CEC3D7] hover:bg-[#332C4A]'
                  }`}
                >
                  {min} min
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onSelectTimer(null)}
              aria-pressed={timerMinutes === null}
              className={`min-h-[46px] rounded-2xl border px-2 text-sm font-semibold transition ${
                timerMinutes === null
                  ? 'border-[#C8B6E2]/55 bg-[#C8B6E2]/20 text-[#EFE6DF]'
                  : 'border-[#C8B6E2]/14 bg-[#1F1B2E] text-[#CEC3D7] hover:bg-[#332C4A]'
              }`}
            >
              Uit
            </button>
          </div>

          {remainingSeconds !== null && (
            <p className="mt-3 text-sm font-medium text-[#F4CBB2] tabular-nums">
              Stopt over {formatCountdown(remainingSeconds)}
            </p>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6">
          <div>
            <h2 className="text-base font-semibold text-[#EFE6DF]">Scherm dimmen</h2>
            <p className="mt-1 text-sm text-[#CEC3D7]">
              Het scherm wordt bijna helemaal donker. Het geluid speelt zachtjes door.
            </p>
          </div>
          <button
            type="button"
            onClick={onEnableDimmer}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#332C4A] px-5 py-3 text-sm font-semibold text-[#EFE6DF] transition hover:bg-[#3F365A]"
          >
            <Moon className="h-4 w-4 text-[#C8B6E2]" aria-hidden="true" />
            Maak het scherm donker (Dimmer)
          </button>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
