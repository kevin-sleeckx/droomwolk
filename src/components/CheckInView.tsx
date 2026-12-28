import { useState } from 'react';
import { Check, Moon } from 'lucide-react';
import { BODY_SIGNAL_OPTIONS, FEELING_OPTIONS, STRESS_LEVELS } from '../data/defaults';
import { BodySignalId, FeelingId } from '../types';

interface CheckInViewProps {
  onSaveCheckIn: (
    stressScore: 1 | 2 | 3 | 4 | 5,
    feelings: FeelingId[],
    bodySignals: BodySignalId[]
  ) => void;
  onOpenPanic: () => void;
}

function GentleFace({ score, color }: { score: 1 | 2 | 3 | 4 | 5; color: string }) {
  return (
    <svg viewBox="0 0 48 48" className="h-10 w-10 sm:h-11 sm:w-11" aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill={color} opacity="0.2" stroke={color} strokeWidth="2.2" />
      {/* Eyes */}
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
      {/* Mouth */}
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

export function CheckInView({ onSaveCheckIn, onOpenPanic }: CheckInViewProps) {
  const [stressScore, setStressScore] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [feelings, setFeelings] = useState<FeelingId[]>([]);
  const [bodySignals, setBodySignals] = useState<BodySignalId[]>([]);
  const [savedScore, setSavedScore] = useState<number | null>(null);

  const toggleFeeling = (id: FeelingId) => {
    setFeelings((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
    setSavedScore(null);
  };

  const toggleSignal = (id: BodySignalId) => {
    setBodySignals((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
    setSavedScore(null);
  };

  const handleSave = () => {
    onSaveCheckIn(stressScore, feelings, bodySignals);
    setSavedScore(stressScore);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-4">
      <section className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-7">
        <p className="text-sm font-medium text-[#E8B4BC]">Even voelen</p>
        <h1 className="mt-1 text-2xl font-bold text-[#EFE6DF]">Hoe voel ik mij nu?</h1>
        <p className="mt-2 text-base text-[#CEC3D7]">
          Elk gevoel is goed. Jij hoeft niets fout te vinden.
        </p>

        {/* 1-5 Visual Stressmeter */}
        <div className="mt-6">
          <p className="mb-3 text-sm font-semibold text-[#EFE6DF]">
            1. Hoe rustig of druk voelt mijn lijf?
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {STRESS_LEVELS.map((level) => {
              const active = stressScore === level.score;
              return (
                <button
                  key={level.score}
                  type="button"
                  onClick={() => {
                    setStressScore(level.score);
                    setSavedScore(null);
                  }}
                  aria-pressed={active}
                  className={`flex min-h-[118px] flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center transition ${
                    active
                      ? 'border-[#E8B4BC]/65 bg-[#352C4C]'
                      : 'border-[#C8B6E2]/14 bg-[#1F1B2E]/75 hover:bg-[#332C4A]/75'
                  }`}
                >
                  <GentleFace score={level.score} color={level.color} />
                  <span className="text-sm font-bold text-[#EFE6DF] tabular-nums">
                    {level.score}
                  </span>
                  <span className="text-xs leading-tight text-[#CEC3D7]">
                    {level.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Feelings */}
        <div className="mt-7">
          <p className="mb-3 text-sm font-semibold text-[#EFE6DF]">
            2. Welke gevoelens zijn er? (kies er een of meer)
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {FEELING_OPTIONS.map((item) => {
              const active = feelings.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleFeeling(item.id)}
                  aria-pressed={active}
                  className={`flex min-h-[50px] items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${
                    active
                      ? 'border-[#C8B6E2]/60 bg-[#C8B6E2]/22 text-[#EFE6DF]'
                      : 'border-[#C8B6E2]/14 bg-[#1F1B2E]/75 text-[#CEC3D7] hover:bg-[#332C4A]/75 hover:text-[#EFE6DF]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <Check className="h-4 w-4 shrink-0 text-[#C8B6E2]" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body signals */}
        <div className="mt-7">
          <p className="mb-3 text-sm font-semibold text-[#EFE6DF]">
            3. Wat merk ik in mijn lijf?
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {BODY_SIGNAL_OPTIONS.map((item) => {
              const active = bodySignals.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleSignal(item.id)}
                  aria-pressed={active}
                  className={`flex min-h-[50px] items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${
                    active
                      ? 'border-[#F4CBB2]/55 bg-[#F4CBB2]/18 text-[#EFE6DF]'
                      : 'border-[#C8B6E2]/14 bg-[#1F1B2E]/75 text-[#CEC3D7] hover:bg-[#332C4A]/75 hover:text-[#EFE6DF]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <Check className="h-4 w-4 shrink-0 text-[#F4CBB2]" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Save button */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-6 py-3 text-base font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
          >
            <Check className="h-5 w-5" aria-hidden="true" />
            Sla mijn check-in op
          </button>

          {stressScore >= 4 && (
            <button
              type="button"
              onClick={onOpenPanic}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#C8B6E2]/35 bg-[#332C4A] px-5 py-3 text-sm font-semibold text-[#EFE6DF] transition hover:bg-[#3E3559]"
            >
              <Moon className="h-4 w-4 text-[#C8B6E2]" aria-hidden="true" />
              Naar het rustige hulpscherm
            </button>
          )}
        </div>

        {savedScore !== null && (
          <div
            role="status"
            className="mt-5 rounded-2xl border border-[#B7C9BD]/35 bg-[#B7C9BD]/14 p-4"
          >
            <p className="text-base font-semibold text-[#EFE6DF]">
              Dankjewel, Amy. Ik heb het opgeslagen.
            </p>
            <p className="mt-1 text-sm text-[#CEC3D7]">
              {savedScore >= 4
                ? 'Het is oké om stress te voelen. Wil je samen even naar het hulpscherm gaan?'
                : 'Fijn dat je even hebt gekeken hoe je je voelt.'}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
