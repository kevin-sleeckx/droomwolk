import {VoiceNotes} from "./VoiceNotes";
import { useState } from 'react';
import {
  Heart,
  MoonStar,
  Music,
  PackageOpen,
  Sparkles,
  Smile,
  RotateCcw,
} from 'lucide-react';
import { Flappie } from './Flappie';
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
  const [choose, setChoose] = useState(false);
  const done = totalSteps > 0 && completedCount === totalSteps;
  return (
    <div className="mx-auto max-w-lg text-center space-y-4">
      <Flappie interactive sleep={done} />
      <h1 className="text-3xl font-semibold tracking-tight">
        {done ? 'Slaap zacht, Amy' : 'Goedenavond, Amy'}
      </h1>
      <p className="text-[#e7d9f9]">
        {done
          ? 'Flappie doet de oogjes al dicht.'
          : 'Zullen we samen de dag afsluiten?'}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {choose && !hasEveningProgress ? (
          <div className="col-span-2 space-y-3">
            <h2>Wie brengt mij vanavond naar bed?</h2>
            {(['mama', 'papa'] as const).map((s) => (
              <button
                key={s}
                className="soft"
                onClick={() => {
                  onShiftChange(s);
                  onStartEvening();
                }}
              >
                {s === 'mama' ? 'Mama · papa werkt' : 'Papa · papa is thuis'}
              </button>
            ))}
            <button className="p-3" onClick={() => setChoose(false)}>
              Terug
            </button>
          </div>
        ) : (
          <button
            className="soft main col-span-2"
            onClick={() =>
              hasEveningProgress ? onStartEvening() : setChoose(true)
            }
          >
            <MoonStar />
            {hasEveningProgress
              ? 'Mijn avond verderzetten'
              : 'Mijn avond beginnen'}
            <span className="ml-auto text-sm">
              {completedCount} / {totalSteps}
            </span>
          </button>
        )}
        <button className="soft" onClick={() => onNavigate('ritueel')}>
          <PackageOpen />
          Piekerdoosje
        </button>
        <button className="soft" onClick={() => onNavigate('geluiden')}>
          <Music />
          {isAudioPlaying ? 'Nu aan' : 'Geluiden'}
        </button>
        <button className="soft" onClick={() => onNavigate('checkin')}>
          <Smile />
          Mijn gevoel
        </button>
        <button className="soft" onClick={onOpenGames}>
          <Sparkles />
          Spelletjes
        </button>
        <button className="soft help col-span-2" onClick={onOpenPanic}>
          <Heart />
          Ik wil wat hulp
        </button>
      </div>
      <VoiceNotes/>
      <details className="text-left rounded-2xl bg-white/5 p-4">
        <summary className="cursor-pointer">
          Vanavond met {shift} · aanpassen
        </summary>
        <div className="mt-3 space-y-2">
          {(['mama', 'papa'] as const).map((s) => (
            <button
              className="soft"
              key={s}
              onClick={() => onShiftChange(s)}
              aria-pressed={s === shift}
            >
              {s === 'mama' ? 'Mama · papa werkt' : 'Papa · papa is thuis'}
            </button>
          ))}
        </div>
        {hasEveningProgress && (
          <button className="mt-3 flex gap-2 p-2" onClick={onRequestNewEvening}>
            <RotateCcw />
            Opnieuw beginnen
          </button>
        )}
      </details>
    </div>
  );
}
