import { useState } from 'react';
import { RefreshCw } from 'lucide-react';

const PASTEL_PALETTE = [
  { id: 'rose', label: 'Stofroze', hex: '#E8B4BC' },
  { id: 'lavender', label: 'Lavendel', hex: '#C8B6E2' },
  { id: 'peach', label: 'Perzik', hex: '#F4CBB2' },
  { id: 'sage', label: 'Salie', hex: '#B7C9BD' },
];

const DEFAULT_PART_COLOR = '#2C2540';

export function TapColorGame() {
  const [shape, setShape] = useState<'hartje' | 'parel'>('hartje');
  const [selectedColor, setSelectedColor] = useState(PASTEL_PALETTE[0].hex);
  const [heartParts, setHeartParts] = useState<string[]>([
    DEFAULT_PART_COLOR,
    DEFAULT_PART_COLOR,
    DEFAULT_PART_COLOR,
    DEFAULT_PART_COLOR,
  ]);
  const [pearlParts, setPearlParts] = useState<string[]>([
    DEFAULT_PART_COLOR,
    DEFAULT_PART_COLOR,
    DEFAULT_PART_COLOR,
    DEFAULT_PART_COLOR,
    DEFAULT_PART_COLOR,
  ]);

  const colorHeartPart = (idx: number) => {
    setHeartParts((prev) => prev.map((c, i) => (i === idx ? selectedColor : c)));
  };

  const colorPearlPart = (idx: number) => {
    setPearlParts((prev) => prev.map((c, i) => (i === idx ? selectedColor : c)));
  };

  const handleReset = () => {
    setHeartParts([
      DEFAULT_PART_COLOR,
      DEFAULT_PART_COLOR,
      DEFAULT_PART_COLOR,
      DEFAULT_PART_COLOR,
    ]);
    setPearlParts([
      DEFAULT_PART_COLOR,
      DEFAULT_PART_COLOR,
      DEFAULT_PART_COLOR,
      DEFAULT_PART_COLOR,
      DEFAULT_PART_COLOR,
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-2xl bg-[#1F1B2E] p-1">
          <button
            type="button"
            onClick={() => setShape('hartje')}
            aria-pressed={shape === 'hartje'}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              shape === 'hartje' ? 'bg-[#332C4A] text-[#EFE6DF]' : 'text-[#A99BB7] hover:text-[#EFE6DF]'
            }`}
          >
            Hartje
          </button>
          <button
            type="button"
            onClick={() => setShape('parel')}
            aria-pressed={shape === 'parel'}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              shape === 'parel' ? 'bg-[#332C4A] text-[#EFE6DF]' : 'text-[#A99BB7] hover:text-[#EFE6DF]'
            }`}
          >
            Parel
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C8B6E2]/20 bg-[#29233C] px-3 py-1.5 text-xs font-medium text-[#CEC3D7] hover:bg-[#332C4A]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Begin opnieuw
        </button>
      </div>

      <p className="text-sm text-[#CEC3D7]">
        Kies eerst een zachte kleur. Tik daarna 1 keer op een stukje van{' '}
        {shape === 'hartje' ? 'het hartje' : 'de parel'}.
      </p>

      {/* Big forgiving figure canvas */}
      <div className="flex flex-col items-center justify-center rounded-3xl border border-[#C8B6E2]/20 bg-[#1F1B2E] p-5 sm:p-7">
        {shape === 'hartje' ? (
          <svg
            viewBox="0 0 260 230"
            className="h-56 w-64 sm:h-64 sm:w-72"
            role="group"
            aria-label="Groot hartje om in te kleuren"
          >
            {/* Outer heart band */}
            <path
              role="button"
              tabIndex={0}
              aria-label="Kleur de buitenrand van het hartje"
              onClick={() => colorHeartPart(0)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') colorHeartPart(0);
              }}
              d="M130 210 C55 158 18 112 18 68 C18 32 46 10 80 10 C102 10 120 22 130 39 C140 22 158 10 180 10 C214 10 242 32 242 68 C242 112 205 158 130 210 Z"
              fill={heartParts[0]}
              stroke="#C8B6E2"
              strokeWidth="3"
              className="cursor-pointer transition-colors duration-300"
            />
            {/* Left lobe */}
            <circle
              role="button"
              tabIndex={0}
              aria-label="Kleur de linkerkant van het hartje"
              onClick={() => colorHeartPart(1)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') colorHeartPart(1);
              }}
              cx="88"
              cy="76"
              r="34"
              fill={heartParts[1]}
              stroke="#1F1B2E"
              strokeWidth="3"
              className="cursor-pointer transition-colors duration-300"
            />
            {/* Right lobe */}
            <circle
              role="button"
              tabIndex={0}
              aria-label="Kleur de rechterkant van het hartje"
              onClick={() => colorHeartPart(2)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') colorHeartPart(2);
              }}
              cx="172"
              cy="76"
              r="34"
              fill={heartParts[2]}
              stroke="#1F1B2E"
              strokeWidth="3"
              className="cursor-pointer transition-colors duration-300"
            />
            {/* Center mini heart */}
            <path
              role="button"
              tabIndex={0}
              aria-label="Kleur het midden van het hartje"
              onClick={() => colorHeartPart(3)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') colorHeartPart(3);
              }}
              d="M130 170 C95 145 78 122 78 102 C78 86 92 75 107 75 C117 75 125 81 130 89 C135 81 143 75 153 75 C168 75 182 86 182 102 C182 122 165 145 130 170 Z"
              fill={heartParts[3]}
              stroke="#1F1B2E"
              strokeWidth="3"
              className="cursor-pointer transition-colors duration-300"
            />
          </svg>
        ) : (
          <svg
            viewBox="0 0 260 230"
            className="h-56 w-64 sm:h-64 sm:w-72"
            role="group"
            aria-label="Grote parel om in te kleuren"
          >
            {/* Outer shell petals */}
            <ellipse
              role="button"
              tabIndex={0}
              aria-label="Kleur het linker schelpblad"
              onClick={() => colorPearlPart(0)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') colorPearlPart(0);
              }}
              cx="68"
              cy="126"
              rx="38"
              ry="68"
              transform="rotate(-24 68 126)"
              fill={pearlParts[0]}
              stroke="#C8B6E2"
              strokeWidth="2.5"
              className="cursor-pointer transition-colors duration-300"
            />
            <ellipse
              role="button"
              tabIndex={0}
              aria-label="Kleur het rechter schelpblad"
              onClick={() => colorPearlPart(1)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') colorPearlPart(1);
              }}
              cx="192"
              cy="126"
              rx="38"
              ry="68"
              transform="rotate(24 192 126)"
              fill={pearlParts[1]}
              stroke="#C8B6E2"
              strokeWidth="2.5"
              className="cursor-pointer transition-colors duration-300"
            />
            <ellipse
              role="button"
              tabIndex={0}
              aria-label="Kleur het bovenste schelpblad"
              onClick={() => colorPearlPart(2)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') colorPearlPart(2);
              }}
              cx="130"
              cy="104"
              rx="48"
              ry="78"
              fill={pearlParts[2]}
              stroke="#C8B6E2"
              strokeWidth="2.5"
              className="cursor-pointer transition-colors duration-300"
            />
            {/* Glowing pearl ring */}
            <circle
              role="button"
              tabIndex={0}
              aria-label="Kleur de buitenrand van de parel"
              onClick={() => colorPearlPart(3)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') colorPearlPart(3);
              }}
              cx="130"
              cy="128"
              r="52"
              fill={pearlParts[3]}
              stroke="#1F1B2E"
              strokeWidth="3"
              className="cursor-pointer transition-colors duration-300"
            />
            {/* Inner pearl core */}
            <circle
              role="button"
              tabIndex={0}
              aria-label="Kleur het midden van de parel"
              onClick={() => colorPearlPart(4)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') colorPearlPart(4);
              }}
              cx="130"
              cy="128"
              r="28"
              fill={pearlParts[4]}
              stroke="#1F1B2E"
              strokeWidth="3"
              className="cursor-pointer transition-colors duration-300"
            />
          </svg>
        )}

        {/* 4 muted pastel color buttons */}
        <div
          role="group"
          aria-label="Kies een zachte kleur"
          className="mt-6 grid w-full max-w-xl grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          {PASTEL_PALETTE.map((swatch) => {
            const active = selectedColor === swatch.hex;
            return (
              <button
                key={swatch.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedColor(swatch.hex)}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2 text-sm font-semibold whitespace-nowrap transition ${
                  active
                    ? 'border-[#EFE6DF] bg-[#332C4A] text-[#EFE6DF]'
                    : 'border-[#C8B6E2]/16 bg-[#29233C] text-[#CEC3D7] hover:bg-[#332C4A]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 rounded-full border border-[#1F1B2E]/40"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span>{swatch.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
