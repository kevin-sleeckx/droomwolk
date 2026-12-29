import { useEffect, useRef, useState } from 'react';
import { openDB } from 'idb';
import { Mic, Heart, Square } from 'lucide-react';

const parents = ['mama', 'papa'] as const;
type Parent = (typeof parents)[number];
const database = () =>
  openDB('droomwolk-berichten', 1, {
    upgrade(db) {
      db.createObjectStore('stem');
    },
  });
function stopTracks(stream: MediaStream) {
  stream.getTracks().forEach((t) => t.stop());
}

export function VoiceNotes({ edit = false }: { edit?: boolean }) {
  const [saved, update] = useState<Partial<Record<Parent, Blob>>>({});
  const [active, select] = useState<Parent | null>(null);
  const [draft, setDraft] = useState<Blob | null>(null);
  const [error, warn] = useState('');
  const [seconds, count] = useState(0);
  const recording = useRef<MediaRecorder | null>(null);
  const alive = useRef(false);
  const timer = useRef<number>(0);
  const [url, setURL] = useState('');
  const source = draft || (active && !edit ? saved[active] : undefined);
  useEffect(() => {
    alive.current = true;
    database()
      .then(async (db) => {
        try {
          const [mama, papa] = await Promise.all(
            parents.map((p) => db.get('stem', p)),
          );
          if (alive.current) update({ mama, papa });
        } finally {
          db.close();
        }
      })
      .catch(() => warn('Dit toestel kan geen berichten openen.'));
    return () => {
      alive.current = false;
      clearInterval(timer.current);
      if (recording.current) {
        recording.current.onstop = null;
        stopTracks(recording.current.stream);
      }
    };
  }, []);
  useEffect(() => {
    if (!source) {
      setURL('');
      return;
    }
    const link = URL.createObjectURL(source);
    setURL(link);
    return () => URL.revokeObjectURL(link);
  }, [source]);
  async function record(parent: Parent) {
    select(parent);
    warn('');
    count(0);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stopTracks(stream);
        return;
      }
      const recorder = new MediaRecorder(stream);
      const parts: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      recorder.onstop = () => {
        clearInterval(timer.current);
        stopTracks(recorder.stream);
        recording.current = null;
        if (!alive.current) return;
        if (parts.length)
          setDraft(new Blob(parts, { type: recorder.mimeType }));
        else {
          select(null);
          warn('Geen geluid opgenomen. Probeer opnieuw.');
        }
      };
      recorder.start();
      recording.current = recorder;
      const start = Date.now();
      timer.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - start) / 1000);
        count(elapsed);
        if (elapsed >= 60 && recorder.state === 'recording') recorder.stop();
      }, 250);
    } catch {
      if (stream) stopTracks(stream);
      warn('Opnemen lukt niet. Controleer de microfoontoegang in je browser.');
      select(null);
    }
  }
  async function save(parent: Parent, blob?: Blob) {
    try {
      const db = await database();
      try {
        if (blob) await db.put('stem', blob, parent);
        else await db.delete('stem', parent);
      } finally {
        db.close();
      }
      update((prev) => ({ ...prev, [parent]: blob }));
      setDraft(null);
      select(null);
      warn('');
    } catch {
      warn('Opslaan lukt niet. Controleer de vrije ruimte op dit toestel.');
    }
  }
  if (!edit && !parents.some((p) => saved[p])) return null;
  return (
    <section className="space-y-3 rounded-3xl bg-white/5 p-4 lg:col-span-12">
      {edit && (
        <>
          <h2 className="text-xl font-semibold">Een knuffel inspreken</h2>
          <p>
            Maximaal één minuut per ouder. Het bericht blijft op dit toestel en
            is hier te beluisteren op het startscherm na aanmelden. Bij het
            wissen van sitegegevens verdwijnt het.
          </p>
        </>
      )}
      {(!edit || !active) &&
        parents.map((parent) =>
          !edit && !saved[parent] ? null : (
            <div key={parent} className="space-y-2">
              <button
                className="soft"
                onClick={() =>
                  edit
                    ? void record(parent)
                    : select(active === parent ? null : parent)
                }
              >
                {edit ? (
                  <>
                    <Mic />
                    {saved[parent]
                      ? 'Opnieuw inspreken'
                      : 'Inspreken'} voor {parent}
                  </>
                ) : (
                  <>
                    <Heart />
                    Een knuffel van {parent}
                  </>
                )}
              </button>
              {edit && saved[parent] && (
                <button
                  className="underline p-2"
                  onClick={() => {
                    if (confirm('Bericht van ' + parent + ' verwijderen?'))
                      void save(parent);
                  }}
                >
                  Bericht van {parent} verwijderen
                </button>
              )}
            </div>
          ),
        )}
      {edit && active && !draft && (
        <button
          className="soft help"
          onClick={() => {
            if (recording.current?.state === 'recording')
              recording.current.stop();
          }}
        >
          <Square />
          Stop opname · {seconds} s
        </button>
      )}
      {source && url && (
        <audio
          key={url}
          className="w-full"
          aria-label={'Boodschap van ' + active}
          src={url}
          autoPlay={!edit}
          controls
        />
      )}
      {edit && draft && active && (
        <>
          <button
            className="soft main"
            onClick={() => void save(active, draft)}
          >
            Bewaren voor Amy
          </button>
          <button
            className="soft"
            onClick={() => {
              setDraft(null);
              select(null);
            }}
          >
            Annuleren
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
