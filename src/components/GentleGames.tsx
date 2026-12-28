import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  Heart,
  MessageCircleHeart,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { ACTIVITY_LABELS } from '../data/defaults';
import { ActivityKind, ChatCard } from '../types';
import { CloudCounterGame } from './CloudCounterGame';
import { StardustCanvas } from './StardustCanvas';
import { TapColorGame } from './TapColorGame';

interface GentleGamesProps {
  chatCards: ChatCard[];
  onLogActivity: (kind: ActivityKind, durationSeconds: number, startedAtISO: string) => void;
  initialActivity?: ActivityKind | null;
  compactHeader?: boolean;
}

export function GentleGames({
  chatCards,
  onLogActivity,
  initialActivity = null,
  compactHeader = false,
}: GentleGamesProps) {
  const [active, setActive] = useState<ActivityKind | null>(initialActivity);
  const [cardIndex, setCardIndex] = useState(0);

  const sessionRef = useRef<{ kind: ActivityKind; startedMs: number; startedISO: string } | null>(
    initialActivity
      ? { kind: initialActivity, startedMs: Date.now(), startedISO: new Date().toISOString() }
      : null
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

  // Flush session duration automatically when component unmounts
  useEffect(() => {
    return () => {
      flushSession();
    };
  }, []);

  const openActivity = (kind: ActivityKind) => {
    flushSession();
    sessionRef.current = {
      kind,
      startedMs: Date.now(),
      startedISO: new Date().toISOString(),
    };
    setActive(kind);
  };

  const closeActivity = () => {
    flushSession();
    setActive(null);
  };

  const currentCard = chatCards[cardIndex % chatCards.length] ?? chatCards[0];

  if (active) {
    return (
      <div className="rounded-3xl border border-[#C8B6E2]/20 bg-[#29233C] p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={closeActivity}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-[#C8B6E2]/22 bg-[#1F1B2E] px-3.5 py-2 text-sm font-medium text-[#CEC3D7] hover:bg-[#332C4A] hover:text-[#EFE6DF]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Alle spelletjes
            </button>
            <h2 className="text-lg font-bold text-[#EFE6DF]">{ACTIVITY_LABELS[active]}</h2>
          </div>
        </div>

        {active === 'sterrenstof' && <StardustCanvas />}
        {active === 'wolkjes' && <CloudCounterGame />}
        {active === 'kleuren' && <TapColorGame />}
        {active === 'kletskaartje' && currentCard && (
          <div className="space-y-5">
            <p className="text-sm text-[#CEC3D7]">
              Mama of papa mag deze vraag zachtjes fluisteren over de dag of morgen.
            </p>
            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-3xl border border-[#E8B4BC]/28 bg-[#1F1B2E] p-6 text-center sm:p-10">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8B4BC]/16 text-[#E8B4BC]">
                <MessageCircleHeart className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="mt-4 text-xs font-medium text-[#F4CBB2] tabular-nums">
                Kaartje {(cardIndex % chatCards.length) + 1} van {chatCards.length}
              </p>
              <p className="mt-3 max-w-xl text-2xl leading-relaxed font-semibold text-[#EFE6DF] sm:text-3xl">
                {currentCard.prompt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCardIndex((prev) => (prev + 1) % chatCards.length)}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-5 py-3 text-base font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Volgend kletskaartje
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="Kleine zachte spelletjes"
      className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6"
    >
      {!compactHeader && (
        <div className="mb-5">
          <p className="text-sm font-medium text-[#F4CBB2]">Rust &amp; afleiding</p>
          <h2 className="mt-1 text-xl font-bold text-[#EFE6DF]">Kleine zachte spelletjes</h2>
          <p className="mt-1 text-sm text-[#CEC3D7]">
            Zonder scores, zonder timers en met zachte kleuren voor de avond.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => openActivity('sterrenstof')}
          className="flex min-h-[118px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/18 bg-[#1F1B2E]/85 p-5 text-left transition hover:border-[#F4CBB2]/45 hover:bg-[#332C4A]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4CBB2]/16 text-[#F4CBB2]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="mt-3">
            <h3 className="text-base font-bold text-[#EFE6DF]">Sterrenstof tekenen</h3>
            <p className="mt-0.5 text-sm text-[#CEC3D7]">
              Teken hartjes en sterretjes met zachte muziekdoos-nootjes
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openActivity('wolkjes')}
          className="flex min-h-[118px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/18 bg-[#1F1B2E]/85 p-5 text-left transition hover:border-[#C8B6E2]/45 hover:bg-[#332C4A]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C8B6E2]/16 text-[#C8B6E2]">
            <Cloud className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="mt-3">
            <h3 className="text-base font-bold text-[#EFE6DF]">Tel de wolkjes / schaapjes</h3>
            <p className="mt-0.5 text-sm text-[#CEC3D7]">
              Tik traag voorbijglijdende wolkjes en schaapjes zacht uit
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openActivity('kleuren')}
          className="flex min-h-[118px] flex-col justify-between rounded-3xl border border-[#C8B6E2]/18 bg-[#1F1B2E]/85 p-5 text-left transition hover:border-[#B7C9BD]/45 hover:bg-[#332C4A]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B7C9BD]/18 text-[#B7C9BD]">
            <Heart className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="mt-3">
            <h3 className="text-base font-bold text-[#EFE6DF]">Kleur de parel / het hartje</h3>
            <p className="mt-0.5 text-sm text-[#CEC3D7]">
              Kleur rustig in met 1 tik en 4 zachte kleuren
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openActivity('kletskaartje')}
          className="flex min-h-[118px] flex-col justify-between rounded-3xl border border-[#E8B4BC]/28 bg-[#1F1B2E]/85 p-5 text-left transition hover:border-[#E8B4BC]/55 hover:bg-[#332C4A]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8B4BC]/18 text-[#E8B4BC]">
            <MessageCircleHeart className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="mt-3">
            <h3 className="text-base font-bold text-[#EFE6DF]">Kletskaartje</h3>
            <p className="mt-0.5 text-sm text-[#CEC3D7]">
              Eén grote vraag om samen zachtjes te fluisteren
            </p>
          </div>
        </button>
      </div>
    </section>
  );
}
