import { Flappie, Comfort } from "./Flappie";
import {useState} from "react";
import { Lock, LogOut, Moon, ShieldCheck } from 'lucide-react';
import { ADMIN_EMAIL } from '../lib/firebase';
import { StarfieldBackground } from './StarfieldBackground';

interface AuthGateProps {
  mode: 'loading' | 'signed_out' | 'unauthorized';
  userEmail?: string | null;
  errorMessage?: string;
  isBusy?: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function AuthGate({
  mode,
  userEmail,
  errorMessage,
  isBusy = false,
  onSignIn,
  onSignOut,
}: AuthGateProps) {
  const [help,setHelp]=useState(false);
  if(help)return <div className="min-h-screen bg-[#1F1B2E] text-white px-4 py-8"><Comfort onClose={()=>setHelp(false)}/></div>;
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#1F1B2E] px-4 py-10 text-[#EFE6DF]">
      <StarfieldBackground />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#C8B6E2]/22 bg-[#29233C]/95 p-7 text-center shadow-2xl backdrop-blur-md sm:p-9">
        <Flappie/>
        <button className="soft help mt-4" onClick={()=>setHelp(true)}>Ik wil wat hulp</button>

        <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#EFE6DF]">
          Amy&apos;s Droomwolkje
        </h1>

        {mode === 'loading' && (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-[#CEC3D7]">Even rustig aanmelden...</p>
            <div className="mx-auto mt-4 h-1.5 w-32 overflow-hidden rounded-full bg-[#1F1B2E]">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-[#C8B6E2]/70" />
            </div>
          </div>
        )}

        {mode === 'signed_out' && (
          <>
            <p className="mt-3 text-sm leading-relaxed text-[#CEC3D7]">
              Een veilige privé-omgeving voor Amy, mama en papa. Log in met je uitgenodigde
              Google-account om het avondritueel en het logboek te openen.
            </p>

            {errorMessage && (
              <p
                role="alert"
                className="mt-4 rounded-2xl border border-[#E8B4BC]/35 bg-[#E8B4BC]/12 px-4 py-2.5 text-sm text-[#E8B4BC]"
              >
                {errorMessage}
              </p>
            )}

            <button
              type="button"
              disabled={isBusy}
              onClick={onSignIn}
              className="mt-6 inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#E8B4BC]/92 px-6 py-3 text-base font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC] disabled:opacity-60"
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              {isBusy ? 'Even geduld...' : 'Inloggen met Google'}
            </button>

            <p className="mt-5 text-xs leading-relaxed text-[#A99BB7]">
              Het logboek wordt gedeeld via Firebase. Stemberichten blijven op dit toestel. Alleen accounts die
              door de beheerder zijn uitgenodigd hebben toegang.
            </p>
          </>
        )}

        {mode === 'unauthorized' && (
          <>
            <h2 className="mt-3 text-lg font-semibold text-[#F4CBB2]">Nog geen toegang</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#CEC3D7]">
              Je bent aangemeld als{' '}
              <strong className="text-[#EFE6DF]">{userEmail || 'onbekend account'}</strong>, maar
              dit e-mailadres staat nog niet op de privé-lijst van Amy&apos;s Droomwolkje.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#A99BB7]">
              Vraag de beheerder ({ADMIN_EMAIL}) om dit e-mailadres toe te voegen onder{' '}
              <span className="text-[#CEC3D7]">Ouders → Instellingen → Toegang beheren</span>.
            </p>

            <button
              type="button"
              onClick={onSignOut}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#C8B6E2]/28 bg-[#1F1B2E] px-5 py-2.5 text-sm font-semibold text-[#EFE6DF] transition hover:bg-[#332C4A]"
            >
              <LogOut className="h-4 w-4 text-[#E8B4BC]" aria-hidden="true" />
              Ander Google-account kiezen
            </button>
          </>
        )}
      </div>
    </div>
  );
}
