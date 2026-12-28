import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Cloud,
  Hand,
  Heart,
  MessageCircleHeart,
  Moon,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { ACT_REASSURANCE_TEXT, ACTIVITY_LABELS, PANIC_TOOL_LABELS, SENSORY_STEPS } from '../data/defaults';
import { ActivityKind, ChatCard, PanicToolId } from '../types';
import { CloudCounterGame } from './CloudCounterGame';
import { StardustCanvas } from './StardustCanvas';
import { TapColorGame } from './TapColorGame';

interface PanicOverlayProps {
  visible: boolean;
  chatCards: ChatCard[];
  onClose: () => void;
  onSelectTool: (tool: PanicToolId) => void;
  onLogActivity: (kind: ActivityKind, durationSeconds: number, startedAtISO: string) => void;
}

type BreathPhase = 'in' | 'hold' | 'out';
type OverlayTool = PanicToolId | 'wolkjes' | 'kleuren';

const TOOL_TITLES: Record<OverlayTool, string> = {
  kletskaartjes: PANIC_TOOL_LABELS.kletskaartjes,
  zintuigen: PANIC_TOOL_LABELS.zintuigen,
  ademwolkje: PANIC_TOOL_LABELS.ademwolkje,
  sterrenstof: ACTIVITY_LABELS.sterrenstof,
  wolkjes: ACTIVITY_LABELS.wolkjes,
  kleuren: ACTIVITY_LABELS.kleuren,
};

function toolToActivityKind(tool: OverlayTool): ActivityKind | null {
  switch (tool) {
    case 'kletskaartjes':
      return 'kletskaartje';
    case 'sterrenstof':
      return 'sterrenstof';
    case 'wolkjes':
      return 'wolkjes';
    case 'kleuren':
      return 'kleuren';
    default:
      return null;
  }
}

export function PanicOverlay({
  visible,
  chatCards,
  onClose,
  onSelectTool,
  onLogActivity,
}: PanicOverlayProps) {
  const [activeTool, setActiveTool] = useState<OverlayTool | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [sensoryIndex, setSensoryIndex] = useState(0);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('in');
  const [breathSeconds, setBreathSeconds] = useState(4);

  const sessionRef = useRef<{ kind: ActivityKind; startedMs: number; startedISO: string } | null>(
    null
  );
  const onLogRef = useRef(onLogActivity);
  onLogRef.current = onLogActivity;

  const flushSession = () => {
    const s = sessionRef.current;
    if (!s) return;
    sessionRef.current = null;
    const elapsedSec = Math.round((Date.now() - s.startedMs) / 1000);
    if (elapsedSec >= 1) {
      onLogRef.current(s.kind, elapsedSec, s.startedISO);
    }
  };

  useEffect(() => {
    if (!visible) {
      flushSession();
      setActiveTool(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        flushSession();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
    };
  }, [visible, onClose]);

  useEffect(() => {
    return () => {
      flushSession();
    };
  }, []);

  // Breathing cloud timer (4s in, 4s hold, 6s out)
  useEffect(() => {
    if (!visible || activeTool !== 'ademwolkje') return;
    setBreathPhase('in');
    setBreathSeconds(4);

    const interval = window.setInterval(() => {
      setBreathSeconds((prev) => {
        if (prev > 1) return prev - 1;
        setBreathPhase((phase) => {
          if (phase === 'in') {
            setBreathSeconds(4);
            return 'hold';
          }
          if (phase === 'hold') {
            setBreathSeconds(6);
            return 'out';
          }
          setBreathSeconds(4);
          return 'in';
        });
        return 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [visible, activeTool]);

  if (!visible) return null;

  const openTool = (tool: OverlayTool) => {
    flushSession();
    setActiveTool(tool);
    if (
      tool === 'kletskaartjes' ||
      tool === 'zintuigen' ||
      tool === 'ademwolkje' ||
      tool === 'sterrenstof'
    ) {
      onSelectTool(tool);
    }
    const actKind = toolToActivityKind(tool);
    if (actKind) {
      sessionRef.current = {
        kind: actKind,
        startedMs: Date.now(),
        startedISO: new Date().toISOString(),
      };
    }
  };

  const backToList = () => {
    flushSession();
    setActiveTool(null);
  };

  const handleCloseOverlay = () => {
    flushSession();
    onClose();
  };

  const currentCard = chatCards[cardIndex % chatCards.length] ?? chatCards[0];
  const currentSensory = SENSORY_STEPS[sensoryIndex % SENSORY_STEPS.length];

  const breathLabel =
    breathPhase === 'in'
      ? 'Adem rustig in'
      : breathPhase === 'hold'
        ? 'Houd even vast'
        : 'Adem langzaam uit';

  const breathScale =
    breathPhase === 'in'
      ? 'scale-[1.16]'
      : breathPhase === 'hold'
        ? 'scale-[1.16]'
        : 'scale-[0.84]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rustig hulpscherm"
      className="fixed inset-0 z-50 overflow-y-auto bg-[#181426] px-4 py-5 sm:px-6 sm:py-8"
    >
      <div className="mx-auto max-w-3xl space-y-5">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          {activeTool ? (
            <button
              type="button"
              onClick={backToList}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#C8B6E2]/25 bg-[#29233C] px-4 py-2 text-sm font-medium text-[#EFE6DF] transition hover:bg-[#332C4A]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Andere keuze
            </button>
          ) : (
            <p className="text-base font-semibold text-[#E8B4BC]">Rustig hulpscherm</p>
          )}

          <button
            type="button"
            onClick={handleCloseOverlay}
            aria-label="Sluit hulpscherm"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#C8B6E2]/25 bg-[#29233C] px-4 py-2 text-sm font-medium text-[#EFE6DF] transition hover:bg-[#332C4A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Terug
          </button>
        </div>

        {/* Step 1: ACT reassurance */}
        <section className="rounded-3xl border border-[#E8B4BC]/28 bg-[#29233C] p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E8B4BC]/18 text-[#E8B4BC]">
              <Heart className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-[#F4CBB2]">Stap 1 · Even stilstaan</p>
              <p className="mt-1.5 text-lg leading-relaxed font-medium text-[#EFE6DF]">
                {ACT_REASSURANCE_TEXT}
              </p>
            </div>
          </div>
        </section>

        {/* Step 2: ONE unified list of unique calming tools & gentle games */}
        {!activeTool ? (
          <section className="space-y-3">
            <p className="px-1 text-sm font-semibold text-[#CEC3D7]">
              Stap 2 · Kies wat nu helpt (jij mag kiezen):
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => openTool('kletskaartjes')}
                className="flex min-h-[120px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/20 bg-[#29233C] p-5 text-left transition hover:border-[#E8B4BC]/45 hover:bg-[#332C4A]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8B4BC]/18 text-[#E8B4BC]">
                  <MessageCircleHeart className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="mt-3">
                  <h2 className="text-base font-bold text-[#EFE6DF]">Kletskaartjes</h2>
                  <p className="mt-0.5 text-sm text-[#CEC3D7]">
                    Samen praten of zachtjes fluisteren met mama of papa
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openTool('zintuigen')}
                className="flex min-h-[120px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/20 bg-[#29233C] p-5 text-left transition hover:border-[#C8B6E2]/45 hover:bg-[#332C4A]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C8B6E2]/18 text-[#C8B6E2]">
                  <Hand className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="mt-3">
                  <h2 className="text-base font-bold text-[#EFE6DF]">Zintuigen-spelletje</h2>
                  <p className="mt-0.5 text-sm text-[#CEC3D7]">
                    Rustige 5-4-3-2-1 opdrachtjes in jouw bed
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openTool('ademwolkje')}
                className="flex min-h-[120px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/20 bg-[#29233C] p-5 text-left transition hover:border-[#F4CBB2]/45 hover:bg-[#332C4A]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4CBB2]/18 text-[#F4CBB2]">
                  <Cloud className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="mt-3">
                  <h2 className="text-base font-bold text-[#EFE6DF]">Ademhalingswolkje</h2>
                  <p className="mt-0.5 text-sm text-[#CEC3D7]">
                    Optioneel: kijk naar het zachte wolkje dat groter en kleiner wordt
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openTool('sterrenstof')}
                className="flex min-h-[120px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/20 bg-[#29233C] p-5 text-left transition hover:border-[#F4CBB2]/45 hover:bg-[#332C4A]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4CBB2]/16 text-[#F4CBB2]">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="mt-3">
                  <h2 className="text-base font-bold text-[#EFE6DF]">Sterrenstof tekenen</h2>
                  <p className="mt-0.5 text-sm text-[#CEC3D7]">
                    Teken hartjes en sterretjes met zachte muziekdoos-nootjes
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openTool('wolkjes')}
                className="flex min-h-[120px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/20 bg-[#29233C] p-5 text-left transition hover:border-[#C8B6E2]/45 hover:bg-[#332C4A]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C8B6E2]/16 text-[#C8B6E2]">
                  <Moon className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="mt-3">
                  <h2 className="text-base font-bold text-[#EFE6DF]">Tel de wolkjes / schaapjes</h2>
                  <p className="mt-0.5 text-sm text-[#CEC3D7]">
                    Tik traag voorbijglijdende wolkjes en schaapjes zacht uit
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openTool('kleuren')}
                className="flex min-h-[120px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/20 bg-[#29233C] p-5 text-left transition hover:border-[#B7C9BD]/45 hover:bg-[#332C4A]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B7C9BD]/18 text-[#B7C9BD]">
                  <Heart className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="mt-3">
                  <h2 className="text-base font-bold text-[#EFE6DF]">Kleur de parel / het hartje</h2>
                  <p className="mt-0.5 text-sm text-[#CEC3D7]">
                    Kleur rustig in met 1 tik en 4 zachte pastelkleuren
                  </p>
                </div>
              </button>
            </div>
          </section>
        ) : (
          <section className="rounded-3xl border border-[#C8B6E2]/20 bg-[#29233C] p-5 sm:p-7">
            <h2 className="text-xl font-bold text-[#EFE6DF]">{TOOL_TITLES[activeTool]}</h2>

            {activeTool === 'kletskaartjes' && currentCard && (
              <div className="mt-5 space-y-5">
                <p className="text-sm text-[#CEC3D7]">
                  Mama of papa mag deze vraag zachtjes fluisteren. Je mag rustig antwoorden.
                </p>
                <div className="flex min-h-[170px] flex-col items-center justify-center rounded-3xl border border-[#E8B4BC]/28 bg-[#1F1B2E] p-6 text-center">
                  <p className="text-xs font-medium text-[#F4CBB2] tabular-nums">
                    Kaartje {(cardIndex % chatCards.length) + 1} van {chatCards.length}
                  </p>
                  <p className="mt-3 text-xl leading-relaxed font-semibold text-[#EFE6DF] sm:text-2xl">
                    {currentCard.prompt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCardIndex((prev) => (prev + 1) % chatCards.length)}
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-5 py-3 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Volgend kletskaartje
                </button>
              </div>
            )}

            {activeTool === 'zintuigen' && (
              <div className="mt-5 space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-[#CEC3D7]">
                    Doe deze opdrachtjes rustig op jouw eigen tempo.
                  </p>
                  <div className="flex gap-1.5" aria-hidden="true">
                    {SENSORY_STEPS.map((st, idx) => (
                      <span
                        key={st.number}
                        className={`h-2 w-6 rounded-full transition ${
                          idx === sensoryIndex ? 'bg-[#E8B4BC]' : 'bg-[#3A3252]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex min-h-[175px] flex-col items-center justify-center rounded-3xl border border-[#C8B6E2]/25 bg-[#1F1B2E] p-6 text-center">
                  <span className="text-sm font-semibold text-[#C8B6E2]">
                    {currentSensory.number} · {currentSensory.sense}
                  </span>
                  <p className="mt-3 text-xl font-semibold text-[#EFE6DF] sm:text-2xl">
                    {currentSensory.prompt}
                  </p>
                  <p className="mt-2 text-sm text-[#CEC3D7]">{currentSensory.detail}</p>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSensoryIndex(
                        (prev) => (prev - 1 + SENSORY_STEPS.length) % SENSORY_STEPS.length
                      )
                    }
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-2xl border border-[#C8B6E2]/25 bg-[#1F1B2E] px-4 py-3 text-sm font-medium text-[#EFE6DF] hover:bg-[#332C4A]"
                  >
                    Vorige
                  </button>
                  <button
                    type="button"
                    onClick={() => setSensoryIndex((prev) => (prev + 1) % SENSORY_STEPS.length)}
                    className="inline-flex min-h-[48px] flex-[2] items-center justify-center gap-2 rounded-2xl bg-[#C8B6E2]/90 px-4 py-3 text-sm font-semibold text-[#1F1B2E] hover:bg-[#C8B6E2]"
                  >
                    Volgende opdracht
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {activeTool === 'ademwolkje' && (
              <div className="mt-5 flex flex-col items-center space-y-6 text-center">
                <p className="max-w-md text-sm text-[#CEC3D7]">
                  Dit hoeft niet. Als het niet fijn voelt, kies dan gerust iets anders.
                </p>

                <div className="flex h-56 w-56 items-center justify-center">
                  <div
                    className={`flex h-44 w-44 flex-col items-center justify-center rounded-full border border-[#E8B4BC]/40 bg-[radial-gradient(circle_at_35%_35%,#E8B4BC_0%,#C8B6E2_65%,#6D5C8A_100%)] text-[#1F1B2E] shadow-[0_0_50px_rgba(232,180,188,0.22)] transition-transform ease-in-out ${breathScale}`}
                    style={{
                      transitionDuration: breathPhase === 'out' ? '5500ms' : '3800ms',
                    }}
                  >
                    <Cloud className="h-9 w-9 text-[#1F1B2E]/85" aria-hidden="true" />
                    <span className="mt-2 text-2xl font-bold tabular-nums">{breathSeconds}</span>
                  </div>
                </div>

                <div>
                  <p className="text-xl font-semibold text-[#EFE6DF]">{breathLabel}</p>
                  <p className="mt-1 text-sm text-[#A99BB7]">
                    4 sec in · 4 sec vasthouden · 6 sec uit
                  </p>
                </div>
              </div>
            )}

            {activeTool === 'sterrenstof' && (
              <div className="mt-4">
                <StardustCanvas />
              </div>
            )}

            {activeTool === 'wolkjes' && (
              <div className="mt-4">
                <CloudCounterGame />
              </div>
            )}

            {activeTool === 'kleuren' && (
              <div className="mt-4">
                <TapColorGame />
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
