import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { EveningLog } from '../types';
import { getAverageStress } from '../utils/storage';

interface ParentCalendarProps {
  year: number;
  month: number; // 0-indexed
  logs: EveningLog[];
  selectedDate: string;
  checkedDates: string[];
  onChangeMonth: (year: number, month: number) => void;
  onSelectDate: (dateISO: string) => void;
  onToggleCheckedDate: (dateISO: string) => void;
}

const WEEKDAYS = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function ParentCalendar({
  year,
  month,
  logs,
  selectedDate,
  checkedDates,
  onChangeMonth,
  onSelectDate,
  onToggleCheckedDate,
}: ParentCalendarProps) {
  const logByDate = useMemo(() => {
    const map = new Map<string, EveningLog>();
    logs.forEach((l) => map.set(l.date, l));
    return map;
  }, [logs]);

  const monthLabel = useMemo(() => {
    return new Date(year, month, 1).toLocaleDateString('nl-NL', {
      month: 'long',
      year: 'numeric',
    });
  }, [year, month]);

  const cells = useMemo(() => {
    const firstOfMonth = new Date(year, month, 1);
    // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const list: { dateISO: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < startOffset; i += 1) {
      list.push({ dateISO: null, dayNum: null });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      list.push({
        dateISO: `${year}-${pad2(month + 1)}-${pad2(day)}`,
        dayNum: day,
      });
    }
    while (list.length % 7 !== 0) {
      list.push({ dateISO: null, dayNum: null });
    }
    return list;
  }, [year, month]);

  const handlePrev = () => {
    if (month === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, month - 1);
  };

  const handleNext = () => {
    if (month === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, month + 1);
  };

  return (
    <div className="space-y-4">
      {/* Month header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Vorige maand"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C8B6E2]/20 bg-[#1F1B2E] text-[#CEC3D7] transition hover:bg-[#332C4A] hover:text-[#EFE6DF]"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <h3 className="text-base font-bold text-[#EFE6DF] capitalize sm:text-lg">{monthLabel}</h3>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Volgende maand"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C8B6E2]/20 bg-[#1F1B2E] text-[#CEC3D7] transition hover:bg-[#332C4A] hover:text-[#EFE6DF]"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="py-1 text-xs font-semibold text-[#A99BB7]">
            {wd}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell.dateISO || !cell.dayNum) {
            return <div key={`empty-${idx}`} className="h-14 rounded-2xl bg-transparent" />;
          }

          const dateISO = cell.dateISO;
          const log = logByDate.get(dateISO);
          const avg = log ? getAverageStress(log) : null;
          const isSelected = selectedDate === dateISO;
          const isCheckedForPdf = checkedDates.includes(dateISO);
          const hasPanic = !!log && log.panicCount > 0;

          let dotColor = '';
          let statusDesc = '';
          if (log) {
            if (hasPanic || (avg !== null && avg >= 4)) {
              dotColor = '#E8B4BC';
              statusDesc = hasPanic
                ? `paniekknop ${log.panicCount}x`
                : `hoge stress ${String(avg).replace('.', ',')}`;
            } else if (avg !== null && avg > 2) {
              dotColor = '#F4CBB2';
              statusDesc = `middel stress ${String(avg).replace('.', ',')}`;
            } else {
              dotColor = '#B7C9BD';
              statusDesc = 'rustige avond';
            }
          }

          return (
            <div key={dateISO} className="relative">
              <button
                type="button"
                onClick={() => onSelectDate(dateISO)}
                aria-label={`${cell.dayNum} ${monthLabel}${statusDesc ? `, ${statusDesc}` : ''}`}
                aria-pressed={isSelected}
                className={`flex h-14 w-full flex-col items-center justify-center gap-1 rounded-2xl border pt-1.5 text-sm font-semibold tabular-nums transition ${
                  isSelected
                    ? 'border-[#E8B4BC] bg-[#3A3152] text-[#EFE6DF] shadow-[0_0_12px_rgba(232,180,188,0.2)]'
                    : log
                      ? 'border-[#C8B6E2]/25 bg-[#1F1B2E]/90 text-[#EFE6DF] hover:border-[#C8B6E2]/55 hover:bg-[#332C4A]/70'
                      : 'border-transparent bg-[#1F1B2E]/40 text-[#8F81A0] hover:bg-[#2E2744]/60 hover:text-[#CEC3D7]'
                }`}
              >
                <span>{cell.dayNum}</span>
                {log ? (
                  <span className="flex items-center gap-1" aria-hidden="true">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                    {hasPanic && (
                      <span className="text-[9px] leading-none font-bold text-[#E8B4BC]">
                        !
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="h-2 w-2" aria-hidden="true" />
                )}
              </button>

              {log && (
                <input
                  type="checkbox"
                  checked={isCheckedForPdf}
                  onChange={() => onToggleCheckedDate(dateISO)}
                  title="Selecteer voor PDF-rapport"
                  aria-label={`Selecteer ${dateISO} voor PDF-rapport`}
                  className="absolute top-1 right-1 h-2.5 w-2.5 cursor-pointer accent-[#E8B4BC] opacity-65 hover:opacity-100 checked:opacity-100 sm:h-3 sm:w-3"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Calm legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#C8B6E2]/12 pt-3 text-xs text-[#CEC3D7]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#B7C9BD]" aria-hidden="true" />
          Rustig (stress 1–2)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F4CBB2]" aria-hidden="true" />
          Middel (stress 2–4)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#E8B4BC]" aria-hidden="true" />
          Hoge stress of paniekknop (!)
        </span>
        <span className="text-[#A99BB7]">Vink dagen aan voor PDF-selectie.</span>
      </div>
    </div>
  );
}
