import { useState } from 'react';
import {
  Check,
  Cloud,
  Droplets,
  Heart,
  Lock,
  Moon,
  RotateCcw,
  Star,
  Unlock,
} from 'lucide-react';
import { WORRY_ICON_OPTIONS } from '../data/defaults';
import { RitualStep, WorryIconId, WorryItem } from '../types';
import { formatDutchTime } from '../utils/storage';

interface RitualViewProps {
  steps: RitualStep[];
  completedIds: string[];
  onToggleStep: (stepId: string) => void;
  onStartEvening: () => void;
  onRequestNewEvening: () => void;
  worries: WorryItem[];
  onAddWorry: (text: string, icon: WorryIconId) => void;
  onReleaseWorry: (worryId: string) => void;
}

function renderWorryIcon(icon: WorryIconId, className = 'h-5 w-5') {
  switch (icon) {
    case 'wolkje':
      return <Cloud className={className} aria-hidden="true" />;
    case 'hartje':
      return <Heart className={className} aria-hidden="true" />;
    case 'ster':
      return <Star className={className} aria-hidden="true" />;
    case 'maan':
      return <Moon className={className} aria-hidden="true" />;
    case 'druppel':
      return <Droplets className={className} aria-hidden="true" />;
  }
}

export function RitualView({
  steps,
  completedIds,
  onToggleStep,
  onStartEvening,
  onRequestNewEvening,
  worries,
  onAddWorry,
  onReleaseWorry,
}: RitualViewProps) {
  const [worryText, setWorryText] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<WorryIconId>('wolkje');
  const [justLocked, setJustLocked] = useState(false);

  const completedCount = steps.filter((s) => completedIds.includes(s.id)).length;
  const allDone = steps.length > 0 && completedCount === steps.length;
  const progressPct = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  const handleLockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const label = WORRY_ICON_OPTIONS.find((o) => o.id === selectedIcon)?.label ?? 'Gedachte';
    const textToSave = worryText.trim() || label;
    onAddWorry(textToSave, selectedIcon);
    setWorryText('');
    setJustLocked(true);
    window.setTimeout(() => setJustLocked(false), 3200);
  };

  return (
    <div className="grid grid-cols-1 gap-6 pb-4 lg:grid-cols-12">
      {/* Left: Visual Bedtime Ritual Checklist */}
      <section
        aria-label="Mijn avondritueel"
        className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#F4CBB2]">Stap voor stap</p>
            <h1 className="mt-1 text-2xl font-bold text-[#EFE6DF]">Mijn avondritueel</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-medium text-[#CEC3D7] tabular-nums">
              {completedCount} van {steps.length} klaar
            </p>
            <button
              type="button"
              onClick={onStartEvening}
              className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#E8B4BC]/92 px-4 py-2 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC] whitespace-nowrap"
            >
              Start mijn avond
            </button>
          </div>
        </div>

        {/* Soft calm progress bar */}
        <div
          className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#1F1B2E]"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#C8B6E2] via-[#E8B4BC] to-[#F4CBB2] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <ul className="mt-5 space-y-3">
          {steps.map((step, index) => {
            const done = completedIds.includes(step.id);
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  aria-pressed={done}
                  className={`flex min-h-[64px] w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                    done
                      ? 'border-[#F4CBB2]/40 bg-[#352C4C]'
                      : 'border-[#C8B6E2]/14 bg-[#1F1B2E]/75 hover:border-[#E8B4BC]/35 hover:bg-[#2E2744]'
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition ${
                      done
                        ? 'animate-star-pop bg-[#F4CBB2]/22 text-[#F4CBB2]'
                        : 'bg-[#2E2744] text-[#A99BB7]'
                    }`}
                  >
                    {done ? (
                      index % 2 === 0 ? (
                        <Star className="h-6 w-6 fill-[#F4CBB2]" aria-hidden="true" />
                      ) : (
                        <Heart className="h-6 w-6 fill-[#E8B4BC] text-[#E8B4BC]" aria-hidden="true" />
                      )
                    ) : (
                      <span className="text-sm font-semibold tabular-nums">{index + 1}</span>
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-base font-semibold ${
                        done ? 'text-[#F4CBB2]' : 'text-[#EFE6DF]'
                      }`}
                    >
                      {step.label}
                    </span>
                    {step.hint && (
                      <span className="mt-0.5 block text-sm text-[#CEC3D7]">{step.hint}</span>
                    )}
                  </span>

                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                      done
                        ? 'bg-[#E8B4BC]/90 text-[#1F1B2E]'
                        : 'border border-[#C8B6E2]/25 text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="h-4 w-4" strokeWidth={2.75} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {allDone && (
          <div className="mt-5 rounded-2xl border border-[#F4CBB2]/35 bg-[#352C4C]/90 p-4 text-center">
            <p className="text-base font-semibold text-[#F4CBB2]">
              Goed gedaan, Amy. Alle stappen zijn klaar.
            </p>
            <p className="mt-1 text-sm text-[#CEC3D7]">
              Je ligt fijn in bed. Tijd om rustig uit te rusten.
            </p>
          </div>
        )}

        <div className="mt-4 flex justify-end border-t border-[#C8B6E2]/10 pt-3">
          <button
            type="button"
            onClick={onRequestNewEvening}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#C8B6E2]/18 bg-[#1F1B2E]/70 px-3.5 py-2 text-xs font-medium text-[#CEC3D7] transition hover:bg-[#332C4A] hover:text-[#EFE6DF]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Nieuwe avond starten
          </button>
        </div>
      </section>

      {/* Right: Pieker- en Prikkeldoosje */}
      <section
        aria-label="Pieker- en Prikkeldoosje"
        className="flex flex-col rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6 lg:col-span-5"
      >
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#E8B4BC]/25 bg-[#1F1B2E]">
            <img
              src="/src/assets/images/worry_box_art_1798240675343.jpg"
              alt="Zacht roze en lavendel piekerdoosje met een hartjesslot"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
          <div>
            <p className="text-sm font-medium text-[#E8B4BC]">Veilig opbergen</p>
            <h2 className="mt-0.5 text-xl font-bold text-[#EFE6DF]">Pieker- en Prikkeldoosje</h2>
            <p className="mt-1 text-sm text-[#CEC3D7]">
              Stop drukke gedachten erin. Ze blijven op slot tot morgenochtend.
            </p>
          </div>
        </div>

        <form onSubmit={handleLockSubmit} className="mt-5 space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-[#CEC3D7]">Kies een plaatje:</p>
            <div className="grid grid-cols-5 gap-2">
              {WORRY_ICON_OPTIONS.map((opt) => {
                const active = selectedIcon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedIcon(opt.id)}
                    aria-pressed={active}
                    aria-label={opt.label}
                    className={`flex min-h-[48px] flex-col items-center justify-center rounded-2xl border p-2 transition ${
                      active
                        ? 'border-[#E8B4BC]/60 bg-[#E8B4BC]/20 text-[#EFE6DF]'
                        : 'border-[#C8B6E2]/15 bg-[#1F1B2E]/70 text-[#A99BB7] hover:bg-[#332C4A] hover:text-[#EFE6DF]'
                    }`}
                  >
                    {renderWorryIcon(opt.id, 'h-5 w-5')}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-[#A99BB7]">
              Gekozen: {WORRY_ICON_OPTIONS.find((o) => o.id === selectedIcon)?.label}
            </p>
          </div>

          <div>
            <label htmlFor="worry-input" className="mb-1.5 block text-sm font-medium text-[#CEC3D7]">
              Schrijf je gedachte of gevoel (mag ook leeg blijven):
            </label>
            <textarea
              id="worry-input"
              rows={3}
              value={worryText}
              onChange={(e) => setWorryText(e.target.value)}
              placeholder="Bijvoorbeeld: Ik vond iets spannend op school..."
              className="w-full rounded-2xl border border-[#C8B6E2]/20 bg-[#1F1B2E] px-4 py-3 text-base text-[#EFE6DF] placeholder-[#8E809E] focus:border-[#E8B4BC]/60"
            />
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/90 px-4 py-3 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            Stop in het doosje &amp; op slot
          </button>

          {justLocked && (
            <p
              role="status"
              className="rounded-2xl border border-[#B7C9BD]/35 bg-[#B7C9BD]/12 px-4 py-2.5 text-center text-sm font-medium text-[#EFE6DF]"
            >
              Het doosje zit op slot. Jij mag nu rustig slapen.
            </p>
          )}
        </form>

        {/* Locked thoughts list */}
        <div className="mt-6 flex-1 border-t border-[#C8B6E2]/14 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#CEC3D7]">
              In het doosje op slot ({worries.length})
            </h3>
            {worries.length > 0 && (
              <span className="inline-flex items-center gap-1 text-xs text-[#F4CBB2]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Tot morgenochtend
              </span>
            )}
          </div>

          {worries.length === 0 ? (
            <p className="mt-3 text-sm text-[#A99BB7]">
              Het doosje is nu leeg. Je kunt er altijd een drukke gedachte in stoppen.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {worries.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#C8B6E2]/14 bg-[#1F1B2E]/80 px-3.5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#332C4A] text-[#C8B6E2]">
                      {renderWorryIcon(item.icon, 'h-4 w-4')}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#EFE6DF]">{item.text}</p>
                      <p className="text-xs text-[#A99BB7] tabular-nums">
                        Op slot gezet om {formatDutchTime(item.createdAt)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onReleaseWorry(item.id)}
                    aria-label={`Haal '${item.text}' uit het doosje`}
                    className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-[#CEC3D7] transition hover:bg-[#332C4A] hover:text-[#F4CBB2]"
                  >
                    <Unlock className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
