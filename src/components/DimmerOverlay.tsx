import { Moon } from 'lucide-react';

interface DimmerOverlayProps {
  visible: boolean;
  isAudioPlaying: boolean;
  onDismiss: () => void;
}

export function DimmerOverlay({ visible, isAudioPlaying, onDismiss }: DimmerOverlayProps) {
  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={onDismiss}
      aria-label="Tik om het scherm weer zacht aan te zetten"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07050C] p-8 text-center transition-opacity"
    >
      <Moon className="h-10 w-10 text-[#6F627D]" aria-hidden="true" />
      <p className="mt-4 text-base font-medium text-[#7C6F8C]">
        Slaap lekker, Amy.
      </p>
      <p className="mt-1 text-sm text-[#5D526B]">
        {isAudioPlaying
          ? 'Het geluid speelt zachtjes door. Tik ergens om het scherm aan te zetten.'
          : 'Tik ergens op het scherm om het weer zacht aan te zetten.'}
      </p>
    </button>
  );
}
