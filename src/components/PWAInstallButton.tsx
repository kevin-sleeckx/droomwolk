import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#E8B4BC]/35 bg-[#332C4A] px-4 py-2 text-sm font-medium text-[#EFE6DF] transition hover:bg-[#3E3559] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 text-[#E8B4BC]" aria-hidden="true" />
        Zet op beginscherm
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#C8B6E2]/25 bg-[#332C4A] px-4 py-2 text-sm font-medium text-[#EFE6DF] transition hover:bg-[#3E3559] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 text-[#C8B6E2]" aria-hidden="true" />
          Zet op iPhone / iPad
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Zet app op beginscherm"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#07050C]/80 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-3xl border border-[#C8B6E2]/25 bg-[#29233C] p-6 text-[#EFE6DF]">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-lg font-semibold">Zet op iPhone of iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Sluit uitleg"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#CEC3D7] hover:bg-[#332C4A]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm leading-relaxed text-[#CEC3D7]">
                <li>1. Tik onderaan in Safari op de knop Deel.</li>
                <li>2. Scroll naar beneden.</li>
                <li>3. Tik op Zet op beginscherm.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-2xl bg-[#E8B4BC]/90 px-4 py-2.5 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
              >
                Begrepen
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
