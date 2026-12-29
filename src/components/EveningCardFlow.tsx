import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Check,
  Cloud,
  Droplets,
  Hand,
  Heart,
  Moon,
  Music,
  RotateCcw,
  Shirt,
  Smile,
  SmilePlus,
  Sparkles,
  Star,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import {
  BODY_SIGNAL_OPTIONS,
  FEELING_OPTIONS,
  STRESS_LEVELS,
} from '../data/defaults';
import { BodySignalId, FeelingId, RitualStep, TabId } from '../types';

interface EveningCardFlowProps {
  steps: RitualStep[];
  completedIds: string[];
  initialCardIndex: number;
  initialStepFeelings: Record<string, FeelingId[]>;
  onCardIndexChange: (index: number) => void;
  onSaveStepFeelings: (stepId: string, selectedFeelings: FeelingId[]) => void;
  onSaveCheckIn: (
    stressScore: 1 | 2 | 3 | 4 | 5,
    feelings: FeelingId[],
    bodySignals: BodySignalId[]
  ) => void;
  onRequestNewEvening: () => void;
  onExit: (targetTab?: TabId) => void;
  onOpenPanic: () => void;
}

const CARD_FEELING_BUTTONS: {
  id: FeelingId;
  label: string;
  idleBg: string;
  activeBg: string;
  activeBorder: string;
  activeGlow: string;
  textClass: string;
  checkBg: string;
  icon: typeof Smile;
}[] = [
  {
    id: 'blij',
    label: 'Blij',
    idleBg: 'bg-[#1F1B2E]/75 hover:bg-[#F4CBB2]/15 border-[#F4CBB2]/22',
    activeBg: 'bg-[#F4CBB2]/24',
    activeBorder: 'border-[#F4CBB2]',
    activeGlow: 'shadow-[0_0_18px_rgba(244,203,178,0.28)]',
    textClass: 'text-[#F4CBB2]',
    checkBg: 'bg-[#F4CBB2] text-[#1F1B2E]',
    icon: Smile,
  },
  {
    id: 'rustig',
    label: 'Rustig',
    idleBg: 'bg-[#1F1B2E]/75 hover:bg-[#B7C9BD]/15 border-[#B7C9BD]/22',
    activeBg: 'bg-[#B7C9BD]/24',
    activeBorder: 'border-[#B7C9BD]',
    activeGlow: 'shadow-[0_0_18px_rgba(183,201,189,0.28)]',
    textClass: 'text-[#B7C9BD]',
    checkBg: 'bg-[#B7C9BD] text-[#1F1B2E]',
    icon: Star,
  },
  {
    id: 'zenuwachtig',
    label: 'Zenuwachtig',
    idleBg: 'bg-[#1F1B2E]/75 hover:bg-[#C8B6E2]/15 border-[#C8B6E2]/22',
    activeBg: 'bg-[#C8B6E2]/24',
    activeBorder: 'border-[#C8B6E2]',
    activeGlow: 'shadow-[0_0_18px_rgba(200,182,226,0.28)]',
    textClass: 'text-[#C8B6E2]',
    checkBg: 'bg-[#C8B6E2] text-[#1F1B2E]',
    icon: Cloud,
  },
  {
    id: 'bang',
    label: 'Bang / druk',
    idleBg: 'bg-[#1F1B2E]/75 hover:bg-[#E8B4BC]/15 border-[#E8B4BC]/22',
    activeBg: 'bg-[#E8B4BC]/24',
    activeBorder: 'border-[#E8B4BC]',
    activeGlow: 'shadow-[0_0_18px_rgba(232,180,188,0.28)]',
    textClass: 'text-[#E8B4BC]',
    checkBg: 'bg-[#E8B4BC] text-[#1F1B2E]',
    icon: Wind,
  },
  {
    id: 'verdrietig',
    label: 'Verdrietig',
    idleBg: 'bg-[#1F1B2E]/75 hover:bg-[#B8A8D6]/15 border-[#B8A8D6]/22',
    activeBg: 'bg-[#B8A8D6]/24',
    activeBorder: 'border-[#B8A8D6]',
    activeGlow: 'shadow-[0_0_18px_rgba(184,168,214,0.28)]',
    textClass: 'text-[#C6B8E0]',
    checkBg: 'bg-[#C6B8E0] text-[#1F1B2E]',
    icon: Droplets,
  },
  {
    id: 'geliefd',
    label: 'Geliefd',
    idleBg: 'bg-[#1F1B2E]/75 hover:bg-[#E5A7BA]/15 border-[#E5A7BA]/22',
    activeBg: 'bg-[#E5A7BA]/24',
    activeBorder: 'border-[#E5A7BA]',
    activeGlow: 'shadow-[0_0_18px_rgba(229,167,186,0.28)]',
    textClass: 'text-[#F0BAC9]',
    checkBg: 'bg-[#F0BAC9] text-[#1F1B2E]',
    icon: Heart,
  },
];

function getStepIcon(step: RitualStep) {
  const key = `${step.id} ${step.label}`.toLowerCase();
  if (key.includes('pyjama') || key.includes('kleer') || key.includes('kleren')) {
    return { Icon: Shirt, color: '#E8B4BC' };
  }
  if (key.includes('tand') || key.includes('poets')) {
    return { Icon: Sparkles, color: '#C8B6E2' };
  }
  if (key.includes('plas') || key.includes('toilet') || key.includes('water') || key.includes('drink')) {
    return { Icon: Droplets, color: '#B7C9BD' };
  }
  if (key.includes('knuffel') || key.includes('kus')) {
    return { Icon: Heart, color: '#E8B4BC' };
  }
  if (key.includes('bed') || key.includes('slaap') || key.includes('deken')) {
    return { Icon: BedDouble, color: '#F4CBB2' };
  }
  return { Icon: Star, color: '#F4CBB2' };
}

function GentleFace({ score, color, size = 'sm' }: { score: 1 | 2 | 3 | 4 | 5; color: string; size?: 'sm' | 'lg' }) {
  const cls = size === 'lg' ? 'h-16 w-16 sm:h-20 sm:w-20' : 'h-10 w-10 sm:h-11 sm:w-11';
  return (
    <svg viewBox="0 0 48 48" className={cls} aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill={color} opacity="0.2" stroke={color} strokeWidth="2.2" />
      {score === 1 ? (
        <>
          <path d="M14 21 Q17 18 20 21" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 21 Q31 18 34 21" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="17" cy="20" r="2.2" fill={color} />
          <circle cx="31" cy="20" r="2.2" fill={color} />
        </>
      )}
      {score === 1 && (
        <path d="M15 28 Q24 35 33 28" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      )}
      {score === 2 && (
        <path d="M16 29 Q24 33 32 29" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      )}
      {score === 3 && (
        <line x1="17" y1="30" x2="31" y2="30" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      )}
      {score === 4 && (
        <path d="M16 32 Q24 27 32 32" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      )}
      {score === 5 && (
        <path d="M15 33 Q19 28 24 31 Q29 28 33 33" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function EveningCardFlow({
  steps,
  initialCardIndex,
  initialStepFeelings,
  onCardIndexChange,
  onSaveStepFeelings,
  onSaveCheckIn,
  onRequestNewEvening,
  onExit,
  onOpenPanic,
}: EveningCardFlowProps) {
  const ritualCount = steps.length;
  // Total cards before done screen: ritualCount + 3 feeling cards
  const totalCheckInCards = 3;
  const maxCardIndex = ritualCount + totalCheckInCards - 1;

  // Start at saved same-day card position (clamped to valid range, 0 on every new local day)
  const safeInitialIndex = useMemo(() => {
    if (initialCardIndex >= 0 && initialCardIndex <= maxCardIndex) {
      return initialCardIndex;
    }
    return 0;
  }, []);

  const [cardIndex, setCardIndex] = useState(safeInitialIndex);
  const [stepFeelings, setStepFeelings] = useState<Record<string, FeelingId[]>>(() => {
    const copy: Record<string, FeelingId[]> = {};
    for (const [k, v] of Object.entries(initialStepFeelings)) {
      copy[k] = [...v];
    }
    return copy;
  });
  const [stressScore, setStressScore] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [feelings, setFeelings] = useState<FeelingId[]>(() =>
    Array.from(new Set(Object.values(initialStepFeelings).flat()))
  );
  const [bodySignals, setBodySignals] = useState<BodySignalId[]>([]);
  const [savedDone, setSavedDone] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [cardIndex, savedDone]);

  const goToCard = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(maxCardIndex, nextIndex));
    setCardIndex(clamped);
    onCardIndexChange(clamped);
  };

  const isRitualCard = cardIndex < ritualCount;
  const checkInStage = cardIndex - ritualCount; // 0 = Stress, 1 = Gevoel, 2 = Buikje & lichaam
  const currentStep = isRitualCard ? steps[cardIndex] : null;
  const currentStepSelected = currentStep ? (stepFeelings[currentStep.id] ?? []) : [];

  const counterLabel = savedDone
    ? 'Klaar voor vanavond'
    : isRitualCard
      ? `Kaart ${cardIndex + 1} van ${ritualCount} – Ritueel`
      : checkInStage === 0
        ? `Kaart 1 van ${totalCheckInCards} – Stress-thermometer`
        : checkInStage === 1
          ? `Kaart 2 van ${totalCheckInCards} – Gevoel`
          : `Kaart 3 van ${totalCheckInCards} – Buikje & lichaam`;

  const progressPct = savedDone
    ? 100
    : Math.round(((cardIndex + 1) / (ritualCount + totalCheckInCards)) * 100);

  const handleToggleStepFeeling = (feeling: FeelingId) => {
    if (!currentStep) return;
    setStepFeelings((prev) => {
      const existing = prev[currentStep.id] ?? [];
      const nextList = existing.includes(feeling)
        ? existing.filter((f) => f !== feeling)
        : [...existing, feeling];
      return { ...prev, [currentStep.id]: nextList };
    });
  };

  const handleAdvanceRitualCard = () => {
    if (!currentStep || currentStepSelected.length === 0) return;
    onSaveStepFeelings(currentStep.id, currentStepSelected);
    setFeelings((prev) => Array.from(new Set([...prev, ...currentStepSelected])));
    goToCard(cardIndex + 1);
  };

  const handleSkipRitualCard = () => {
    if (!currentStep) return;
    onSaveStepFeelings(currentStep.id, currentStepSelected);
    goToCard(cardIndex + 1);
  };

  const toggleFeeling = (id: FeelingId) => {
    setFeelings((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  };

  const toggleBodySignal = (id: BodySignalId) => {
    setBodySignals((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const handleFinishCheckIn = () => {
    onSaveCheckIn(stressScore, feelings, bodySignals);
    onCardIndexChange(0);
    setSavedDone(true);
  };

  const activeStress = STRESS_LEVELS.find((l) => l.score === stressScore) ?? STRESS_LEVELS[1];

  return (
    <div
      data-testid="evening-card-flow"
      className="mx-auto flex w-full flex-col items-center justify-start py-1 sm:min-h-[calc(100vh-140px)] sm:justify-center sm:py-4"
    >
      {/* Top step counter + progress + exit */}
      <div className="mb-4 w-full max-w-4xl sm:mb-5 lg:w-[78%]">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            {cardIndex > 0 && !savedDone && (
              <button
                type="button"
                onClick={() => goToCard(cardIndex - 1)}
                aria-label="Vorige kaart"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#C8B6E2]/20 bg-[#29233C] px-3 py-1.5 text-sm font-medium text-[#CEC3D7] transition hover:bg-[#332C4A] hover:text-[#EFE6DF] sm:min-h-[42px] sm:px-3.5 sm:py-2"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Vorige
              </button>
            )}
            <p
              data-testid="card-step-counter"
              className="text-sm font-bold text-[#F4CBB2] tabular-nums sm:text-lg"
            >
              {counterLabel}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRequestNewEvening}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#C8B6E2]/20 bg-[#29233C] px-3 py-1.5 text-xs font-medium text-[#CEC3D7] transition hover:bg-[#332C4A] hover:text-[#EFE6DF] sm:min-h-[42px] sm:px-3.5 sm:py-2 sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Nieuwe avond starten</span>
              <span className="sm:hidden">Opnieuw</span>
            </button>
            <button
              type="button"
              onClick={() => onExit('home')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-[#C8B6E2]/20 bg-[#29233C] px-3 py-1.5 text-xs font-medium text-[#CEC3D7] transition hover:bg-[#332C4A] hover:text-[#EFE6DF] sm:min-h-[42px] sm:px-3.5 sm:py-2 sm:text-sm"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Terug
            </button>
          </div>
        </div>

        <div
          className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#29233C] sm:mt-3"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#C8B6E2] via-[#E8B4BC] to-[#F4CBB2] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* EXACTLY ONE large centered card (70–80%+ width on desktop) */}
      <article
        key={savedDone ? 'done' : `card-${cardIndex}`}
        data-testid="active-evening-card"
        className="flex min-h-[420px] w-full max-w-4xl flex-col justify-between rounded-[2rem] border border-[#E8B4BC]/28 bg-[#29233C] p-5 shadow-[0_24px_60px_rgba(12,9,20,0.45)] sm:min-h-[510px] sm:p-10 lg:w-[78%]"
      >
        {savedDone ? (
          <>
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="flex h-28 w-28 items-center justify-center rounded-full border border-[#F4CBB2]/40 bg-[#F4CBB2]/15 text-[#F4CBB2]">
                <Star className="h-14 w-14 fill-[#F4CBB2]" aria-hidden="true" />
              </div>
              <h1 className="mt-7 text-3xl font-bold text-[#EFE6DF] sm:text-4xl">
                Goed gedaan, lieve Amy.
              </h1>
              <p className="mt-3 max-w-xl text-lg leading-relaxed text-[#CEC3D7]">
                Alle ritueelkaartjes en gevoelenskaarten zijn klaar. Je mag nu rustig in bed liggen.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => onExit('geluiden')}
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-5 py-3 text-base font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
              >
                <Music className="h-5 w-5" aria-hidden="true" />
                Slaapgeluiden
              </button>
              <button
                type="button"
                onClick={() => onExit('ritueel')}
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-[#C8B6E2]/30 bg-[#332C4A] px-5 py-3 text-base font-semibold text-[#EFE6DF] transition hover:bg-[#3E3559]"
              >
                <Moon className="h-5 w-5 text-[#C8B6E2]" aria-hidden="true" />
                Piekerdoosje
              </button>
              {stressScore >= 4 ? (
                <button
                  type="button"
                  onClick={onOpenPanic}
                  className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-[#E8B4BC]/40 bg-[#332C4A] px-5 py-3 text-base font-semibold text-[#E8B4BC] transition hover:bg-[#3E3559]"
                >
                  <Heart className="h-5 w-5" aria-hidden="true" />
                  Hulpscherm
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onExit('home')}
                  className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-[#C8B6E2]/25 bg-[#1F1B2E] px-5 py-3 text-base font-semibold text-[#EFE6DF] transition hover:bg-[#332C4A]"
                >
                  Overzicht
                </button>
              )}
            </div>
          </>
        ) : isRitualCard && currentStep ? (
          (() => {
            const { Icon, color } = getStepIcon(currentStep);
            const hasSelection = currentStepSelected.length > 0;
            return (
              <>
                <div className="flex flex-1 flex-col items-center justify-center py-2 text-center sm:py-4">
                  <div
                    className="flex h-22 w-22 items-center justify-center rounded-[2rem] border sm:h-28 sm:w-28"
                    style={{
                      backgroundColor: `${color}1F`,
                      borderColor: `${color}45`,
                      color,
                    }}
                  >
                    <Icon className="h-11 w-11 sm:h-14 sm:w-14" strokeWidth={1.8} aria-hidden="true" />
                  </div>

                  <h1 className="mt-4 text-2xl font-bold text-[#EFE6DF] sm:mt-6 sm:text-4xl">
                    {currentStep.label}
                  </h1>
                  {currentStep.hint && (
                    <p className="mt-1.5 max-w-lg text-base text-[#CEC3D7] sm:mt-2.5 sm:text-lg">
                      {currentStep.hint}
                    </p>
                  )}
                </div>

                {/* 6 multi-select feeling buttons + explicit Next button */}
                <div className="mt-5 border-t border-[#C8B6E2]/14 pt-5 sm:mt-7 sm:pt-6">
                  <p className="mb-3 text-center text-sm font-medium text-[#CEC3D7] sm:mb-3.5">
                    Hoe voelde dit? Je mag meerdere gevoelens kiezen.
                  </p>
                  <div
                    role="group"
                    aria-label="Kies een of meer gevoelens bij deze stap"
                    className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3"
                  >
                    {CARD_FEELING_BUTTONS.map((btn) => {
                      const MoodIcon = btn.icon;
                      const active = currentStepSelected.includes(btn.id);
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleToggleStepFeeling(btn.id)}
                          className={`relative flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-sm font-semibold transition sm:min-h-[76px] sm:py-3 sm:text-base ${btn.textClass} ${
                            active
                              ? `${btn.activeBg} ${btn.activeBorder} ${btn.activeGlow}`
                              : btn.idleBg
                          }`}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className={`absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full ${btn.checkBg}`}
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
                            </span>
                          )}
                          <MoodIcon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                          <span>{btn.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 flex flex-col-reverse items-center justify-between gap-3 sm:mt-6 sm:flex-row">
                    <button
                      type="button"
                      onClick={handleSkipRitualCard}
                      className="inline-flex min-h-[46px] items-center justify-center rounded-2xl px-4 py-2 text-sm font-medium text-[#A99BB7] transition hover:bg-[#332C4A] hover:text-[#EFE6DF]"
                    >
                      Overslaan
                    </button>

                    <button
                      type="button"
                      disabled={!hasSelection}
                      onClick={handleAdvanceRitualCard}
                      className={`inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-8 py-3 text-base font-semibold transition sm:w-auto ${
                        hasSelection
                          ? 'bg-[#E8B4BC]/92 text-[#1F1B2E] hover:bg-[#E8B4BC]'
                          : 'cursor-not-allowed border border-[#C8B6E2]/15 bg-[#332C4A]/60 text-[#8F81A0]'
                      }`}
                    >
                      Volgende kaart
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </>
            );
          })()
        ) : checkInStage === 0 ? (
          /* Feeling Card 1 of 3: Stress-thermometer */
          <>
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-[2rem] border border-[#E8B4BC]/35 bg-[#E8B4BC]/12 sm:h-28 sm:w-28">
                <GentleFace score={stressScore} color={activeStress.color} size="lg" />
              </div>

              <div className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#E8B4BC]">
                <Thermometer className="h-4 w-4" aria-hidden="true" />
                Stress-thermometer
              </div>
              <h1 className="mt-1.5 text-3xl font-bold text-[#EFE6DF] sm:text-4xl">
                Hoe rustig of druk voelt mijn lijf?
              </h1>
              <p className="mt-2 text-base text-[#CEC3D7]">
                Gekozen: <strong className="text-[#EFE6DF]">{stressScore} – {activeStress.label}</strong>
              </p>

              <div className="mt-7 grid w-full grid-cols-2 gap-3 sm:grid-cols-5">
                {STRESS_LEVELS.map((level) => {
                  const active = stressScore === level.score;
                  return (
                    <button
                      key={level.score}
                      type="button"
                      onClick={() => setStressScore(level.score)}
                      aria-pressed={active}
                      className={`flex min-h-[116px] flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center transition ${
                        active
                          ? 'border-[#E8B4BC]/70 bg-[#352C4C]'
                          : 'border-[#C8B6E2]/16 bg-[#1F1B2E]/80 hover:bg-[#332C4A]/75'
                      }`}
                    >
                      <GentleFace score={level.score} color={level.color} />
                      <span className="text-base font-bold text-[#EFE6DF] tabular-nums">
                        {level.score}
                      </span>
                      <span className="text-xs leading-tight text-[#CEC3D7]">
                        {level.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex justify-end border-t border-[#C8B6E2]/14 pt-6">
              <button
                type="button"
                onClick={() => goToCard(cardIndex + 1)}
                className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-8 py-3 text-base font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC] sm:w-auto"
              >
                Volgende kaart
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : checkInStage === 1 ? (
          /* Feeling Card 2 of 3: Gevoel */
          <>
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-[2rem] border border-[#C8B6E2]/40 bg-[#C8B6E2]/15 text-[#C8B6E2] sm:h-28 sm:w-28">
                <SmilePlus className="h-12 w-12 sm:h-14 sm:w-14" strokeWidth={1.8} aria-hidden="true" />
              </div>

              <h1 className="mt-6 text-3xl font-bold text-[#EFE6DF] sm:text-4xl">
                Welke gevoelens zijn er nu?
              </h1>
              <p className="mt-2 text-base text-[#CEC3D7]">
                Je mag een of meer gevoelens aanklikken.
              </p>

              <div className="mt-7 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {FEELING_OPTIONS.map((item) => {
                  const active = feelings.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleFeeling(item.id)}
                      aria-pressed={active}
                      className={`flex min-h-[62px] items-center justify-between gap-2 rounded-2xl border px-5 py-3.5 text-left text-base font-semibold transition ${
                        active
                          ? 'border-[#C8B6E2]/70 bg-[#C8B6E2]/24 text-[#EFE6DF]'
                          : 'border-[#C8B6E2]/16 bg-[#1F1B2E]/80 text-[#CEC3D7] hover:bg-[#332C4A] hover:text-[#EFE6DF]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && <Check className="h-5 w-5 shrink-0 text-[#C8B6E2]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex justify-end border-t border-[#C8B6E2]/14 pt-6">
              <button
                type="button"
                onClick={() => goToCard(cardIndex + 1)}
                className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-8 py-3 text-base font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC] sm:w-auto"
              >
                Volgende kaart
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          /* Feeling Card 3 of 3: Buikje & lichaam */
          <>
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-[2rem] border border-[#F4CBB2]/40 bg-[#F4CBB2]/15 text-[#F4CBB2] sm:h-28 sm:w-28">
                <Hand className="h-12 w-12 sm:h-14 sm:w-14" strokeWidth={1.8} aria-hidden="true" />
              </div>

              <h1 className="mt-6 text-3xl font-bold text-[#EFE6DF] sm:text-4xl">
                Wat merk ik in mijn buikje en lichaam?
              </h1>
              <p className="mt-2 text-base text-[#CEC3D7]">
                Niets aanklikken is ook helemaal goed.
              </p>

              <div className="mt-7 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                {BODY_SIGNAL_OPTIONS.map((item) => {
                  const active = bodySignals.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleBodySignal(item.id)}
                      aria-pressed={active}
                      className={`flex min-h-[64px] items-center justify-between gap-2 rounded-2xl border px-5 py-3.5 text-left text-base font-semibold transition ${
                        active
                          ? 'border-[#F4CBB2]/65 bg-[#F4CBB2]/22 text-[#EFE6DF]'
                          : 'border-[#C8B6E2]/16 bg-[#1F1B2E]/80 text-[#CEC3D7] hover:bg-[#332C4A] hover:text-[#EFE6DF]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && <Check className="h-5 w-5 shrink-0 text-[#F4CBB2]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 border-t border-[#C8B6E2]/14 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onOpenPanic}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-[#C8B6E2]/30 bg-[#332C4A] px-5 py-3 text-sm font-semibold text-[#EFE6DF] transition hover:bg-[#3E3559]"
              >
                <Moon className="h-4 w-4 text-[#C8B6E2]" aria-hidden="true" />
                Help, ik heb stress!
              </button>

              <button
                type="button"
                onClick={handleFinishCheckIn}
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-8 py-3 text-base font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
              >
                <Check className="h-5 w-5" aria-hidden="true" />
                Sla mijn avond op
              </button>
            </div>
          </>
        )}
      </article>
    </div>
  );
}
