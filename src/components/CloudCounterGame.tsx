import { useEffect, useState } from 'react';
import { RefreshCw, Star } from 'lucide-react';

interface Floater {
  id: number;
  kind: 'cloud' | 'sheep';
  lane: number; // % top
  startPct: number; // % left initial
  durationSec: number;
  color: string;
  fading: boolean;
}

const COLORS = ['#E8B4BC', '#C8B6E2', '#F4CBB2', '#EFE6DF'];

function createInitialFloaters(): Floater[] {
  return [
    { id: 1, kind: 'cloud', lane: 18, startPct: 12, durationSec: 26, color: '#C8B6E2', fading: false },
    { id: 2, kind: 'sheep', lane: 44, startPct: 54, durationSec: 30, color: '#EFE6DF', fading: false },
    { id: 3, kind: 'cloud', lane: 70, startPct: 28, durationSec: 28, color: '#E8B4BC', fading: false },
    { id: 4, kind: 'sheep', lane: 30, startPct: 76, durationSec: 32, color: '#F4CBB2', fading: false },
    { id: 5, kind: 'cloud', lane: 58, startPct: 8, durationSec: 29, color: '#C8B6E2', fading: false },
  ];
}

function SheepSvg({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 96 64" className="h-14 w-20 sm:h-16 sm:w-24" aria-hidden="true">
      {/* Tiny sleepy legs */}
      <rect x="30" y="45" width="6" height="12" rx="3" fill="#463C5A" />
      <rect x="52" y="45" width="6" height="12" rx="3" fill="#463C5A" />
      {/* Fluffy body */}
      <circle cx="32" cy="34" r="14" fill={color} opacity="0.88" />
      <circle cx="46" cy="28" r="16" fill={color} opacity="0.92" />
      <circle cx="60" cy="34" r="14" fill={color} opacity="0.88" />
      <ellipse cx="46" cy="40" rx="22" ry="12" fill={color} opacity="0.9" />
      {/* Head */}
      <ellipse cx="74" cy="31" rx="11" ry="9" fill="#4A3E5D" />
      <ellipse cx="71" cy="23" rx="6" ry="3.5" transform="rotate(-25 71 23)" fill="#4A3E5D" />
      {/* Sleepy closed eye */}
      <path d="M74 30 Q77 33 80 30" fill="none" stroke="#EFE6DF" strokeWidth="1.8" strokeLinecap="round" />
      {/* Gentle blush */}
      <circle cx="77" cy="34" r="2.2" fill="#E8B4BC" opacity="0.55" />
    </svg>
  );
}

function CloudSvg({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 110 62" className="h-14 w-24 sm:h-16 sm:w-28" aria-hidden="true">
      <circle cx="36" cy="34" r="17" fill={color} opacity="0.82" />
      <circle cx="56" cy="24" r="20" fill={color} opacity="0.88" />
      <circle cx="76" cy="35" r="16" fill={color} opacity="0.8" />
      <rect x="26" y="34" width="60" height="17" rx="8.5" fill={color} opacity="0.85" />
      {/* Tiny calm smile */}
      <path d="M46 37 Q49 34 52 37" fill="none" stroke="#29233C" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
      <path d="M60 37 Q63 34 66 37" fill="none" stroke="#29233C" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
      <path d="M52 43 Q56 46 60 43" fill="none" stroke="#29233C" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}

export function CloudCounterGame() {
  const [floaters, setFloaters] = useState<Floater[]>(() => createInitialFloaters());
  const [count, setCount] = useState(0);
  const [mode, setMode] = useState<'ten' | 'endless'>('ten');
  const [nextId, setNextId] = useState(10);

  // Move floaters gently across the night sky (no sudden pops, zero flashing)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setFloaters((prev) =>
        prev.map((f) => {
          if (f.fading) return f;
          const step = 100 / (f.durationSec * 20);
          let nextLeft = f.startPct + step;
          if (nextLeft > 92) {
            nextLeft = -14;
          }
          return { ...f, startPct: nextLeft };
        })
      );
    }, 50);
    return () => window.clearInterval(interval);
  }, []);

  const reachedTen = mode === 'ten' && count >= 10;

  const handleTap = (id: number) => {
    if (reachedTen) return;
    setCount((prev) => prev + 1);
    setFloaters((prev) =>
      prev.map((f) => (f.id === id ? { ...f, fading: true } : f))
    );

    const spawnId = nextId;
    setNextId((n) => n + 1);

    window.setTimeout(() => {
      setFloaters((prev) => {
        const idx = prev.findIndex((f) => f.id === id);
        if (idx < 0) return prev;
        const old = prev[idx];
        const copy = prev.slice();
        copy[idx] = {
          id: spawnId,
          kind: old.kind === 'cloud' ? 'sheep' : 'cloud',
          lane: [16, 36, 56, 70][spawnId % 4],
          startPct: -12,
          durationSec: 26 + (spawnId % 7),
          color: COLORS[spawnId % COLORS.length],
          fading: false,
        };
        return copy;
      });
    }, 750);
  };

  const handleReset = () => {
    setCount(0);
    setFloaters(createInitialFloaters());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-2xl bg-[#1F1B2E] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('ten');
              if (count > 10) setCount(10);
            }}
            aria-pressed={mode === 'ten'}
            className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              mode === 'ten' ? 'bg-[#332C4A] text-[#EFE6DF]' : 'text-[#A99BB7] hover:text-[#EFE6DF]'
            }`}
          >
            Tot 10
          </button>
          <button
            type="button"
            onClick={() => setMode('endless')}
            aria-pressed={mode === 'endless'}
            className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              mode === 'endless' ? 'bg-[#332C4A] text-[#EFE6DF]' : 'text-[#A99BB7] hover:text-[#EFE6DF]'
            }`}
          >
            Onbeperkt
          </button>
        </div>

        <div className="flex items-center gap-3">
          <p data-testid="cloud-count" className="text-base font-bold text-[#F4CBB2] tabular-nums">
            Geteld: {mode === 'ten' ? `${count} / 10` : count}
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C8B6E2]/20 bg-[#29233C] px-3 py-1.5 text-xs font-medium text-[#CEC3D7] hover:bg-[#332C4A]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Opnieuw
          </button>
        </div>
      </div>

      <p className="text-sm text-[#CEC3D7]">
        Tik rustig een wolkje of schaapje aan. Het dooft dan zachtjes uit. Er is geen haast.
      </p>

      <div
        data-testid="cloud-counter-stage"
        className="relative h-[300px] w-full overflow-hidden rounded-3xl border border-[#C8B6E2]/20 bg-[#1F1B2E] sm:h-[330px]"
      >
        {reachedTen ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <Star className="h-12 w-12 fill-[#F4CBB2] text-[#F4CBB2]" aria-hidden="true" />
            <p className="mt-4 text-xl font-bold text-[#EFE6DF]">
              10 rustige wolkjes en schaapjes geteld.
            </p>
            <p className="mt-1.5 text-sm text-[#CEC3D7]">
              Je mag nu lekker uitrusten of nog een keer tellen.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 min-h-[46px] rounded-2xl bg-[#E8B4BC]/90 px-6 py-2.5 text-sm font-semibold text-[#1F1B2E] hover:bg-[#E8B4BC]"
            >
              Nog een keer tellen
            </button>
          </div>
        ) : (
          floaters.map((f) => (
            <button
              key={f.id}
              type="button"
              disabled={f.fading}
              onClick={() => handleTap(f.id)}
              aria-label={f.kind === 'cloud' ? 'Tik wolkje aan' : 'Tik schaapje aan'}
              className="absolute flex min-h-[64px] min-w-[84px] items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#E8B4BC]"
              style={{
                left: `${f.startPct}%`,
                top: `${f.lane}%`,
                transform: f.fading ? 'scale(0.88)' : 'scale(1)',
                opacity: f.fading ? 0 : 0.92,
                transition: f.fading ? 'opacity 680ms ease, transform 680ms ease' : 'none',
              }}
            >
              {f.kind === 'cloud' ? (
                <CloudSvg color={f.color} />
              ) : (
                <SheepSvg color={f.color} />
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
