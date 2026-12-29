import { useState, lazy, Suspense } from 'react';
const Model = lazy(() => import('./Model'));
import { Cat, Heart, Rabbit, X } from 'lucide-react';
import './flappie.css';

export function Flappie({
  sleep = false,
  interactive = false,
}: {
  sleep?: boolean;
  interactive?: boolean;
}) {
  const [rest, setRest] = useState(false);
  const [model, show] = useState(false);
  const asleep = sleep || rest;
  return (
    <div className="sky">
      <span aria-hidden="true" className="crescent" />
      {Array.from({ length: 24 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{
            position: 'absolute',
            color: '#ffe0ad',
            left: ((i * 37) % 98) + '%',
            top: ((i * i * 11) % 83) + '%',
            fontSize: i % 4 === 0 ? 18 : 9,
            opacity: 0.5 + (i % 3) * 0.2,
          }}
        >
          ✦
        </span>
      ))}
      <div className="pillow" />
      {model ? (
        <Suspense fallback={null}>
          <Model />
        </Suspense>
      ) : (
        <button
          type="button"
          disabled={sleep}
          aria-label={asleep ? 'Flappie slaapt' : 'Laat Flappie dutten'}
          onClick={() => setRest(!rest)}
        >
          <img
            src={asleep ? '/rust.webp' : '/flappie.webp'}
            alt="Flappie op een wolkje"
          />
        </button>
      )}
      {interactive && (
        <button
          type="button"
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            height: 44,
            animation: 'none',
          }}
          className="rounded-full bg-[#43385e] px-3 text-sm"
          onClick={() => show(!model)}
        >
          {model ? 'Terug' : '3D'}
        </button>
      )}
    </div>
  );
}

export function Comfort({
  onClose,
  more,
}: {
  onClose: () => void;
  more?: () => void;
}) {
  const [choice, pick] = useState(0);
  const [pet, setPet] = useState(false);
  return (
    <div className="mx-auto max-w-md text-center space-y-4">
      <Flappie sleep={choice === 1} />
      <h2 className="text-2xl font-semibold">Ik ben bij je, Amy</h2>
      <p className="min-h-14 text-lg" aria-live="polite">
        {
          [
            'Je hoeft nu even niets te doen.',
            'Pak Flappie maar vast. Voel je hoe zacht de oortjes zijn?',
            pet
              ? 'Prrrr… de poes ligt lekker bij je.'
              : 'Wil je de poes aaien?',
            'Laat dit zien aan mama of papa. “Wil je even bij me zitten?”',
          ][choice]
        }
      </p>
      {choice === 2 && (
        <button
          aria-label="Aai de poes"
          className="text-6xl"
          onClick={() => setPet(!pet)}
        >
          {pet ? '😻' : '🐱'}
        </button>
      )}
      {['Knuffel Flappie', 'Aai de poes', 'Even samen'].map((title, i) => {
        const Icon = [Rabbit, Cat, Heart][i];
        return (
          <button
            key={title}
            className="soft"
            aria-pressed={choice === i + 1}
            onClick={() => pick(i + 1)}
          >
            <Icon />
            {title}
          </button>
        );
      })}
      {more && (
        <button className="p-3 underline" onClick={more}>
          Meer rustige spelletjes
        </button>
      )}
      <button className="soft" onClick={onClose}>
        <X />
        Sluiten
      </button>
    </div>
  );
}
