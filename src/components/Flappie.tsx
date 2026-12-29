import awakeImage from '../assets/flappie.webp';
import sleepingImage from '../assets/rust.webp';
import { useState, lazy, Suspense } from 'react';
const Model = lazy(() => import('./Model'));
import { Cat, Heart, Rabbit, X } from 'lucide-react';
import './flappie.css';
import { Stroke } from './Stroke';

export function Flappie({
  sleep = false,
  interactive = false,
}: {
  sleep?: boolean;
  interactive?: boolean;
}) {
  const [rest, setRest] = useState(false);
  const [model, show] = useState(false);
  const [pet, stroke] = useState(false);
  const [angle, turn] = useState(0);
  const [failed, fail] = useState(false);
  const asleep = sleep || rest || pet;
  const picture = (
    <img
      draggable={false}
      src={asleep ? sleepingImage : awakeImage}
      alt="Flappie op een wolkje"
    />
  );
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
      {model && !failed ? (
        <div className="stroke">
          <Suspense fallback={picture}>
            <Model
              angle={angle}
              asleep={asleep}
              pet={pet}
              onFail={fail}
              onPet={stroke}
              onTap={() => {
                if (!sleep) setRest((r) => !r);
              }}
            />
          </Suspense>
          {pet && (
            <span
              className="pet-heart"
              aria-hidden
              style={{ left: '70%', top: '15%' }}
            >
              ♥
            </span>
          )}
        </div>
      ) : (
        <Stroke
          onPet={stroke}
          onTap={() => {
            if (!sleep) setRest((r) => !r);
          }}
          label={
            sleep
              ? 'Aai Flappie'
              : rest
                ? 'Maak Flappie wakker'
                : 'Laat Flappie dutten'
          }
        >
          {picture}
        </Stroke>
      )}
      {model && !failed && (
        <input
          className="turn"
          aria-label="Draai Flappie"
          type="range"
          min="-180"
          max="180"
          value={angle}
          onChange={(e) => turn(+e.target.value)}
        />
      )}
      {failed && (
        <small role="status">3D is hier niet beschikbaar. Aaien kan wel.</small>
      )}
      {interactive && !failed && (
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
          onClick={() => {
            stroke(false);
            turn(0);
            show(!model);
          }}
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
        <div style={{ height: 90, fontSize: 62 }}>
          <Stroke label="Aai de poes" onPet={setPet} onTap={() => setPet(!pet)}>
            {pet ? '😻' : '🐱'}
          </Stroke>
        </div>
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

// A small companion in the header leaves the entire question and controls free.
export function CloudBuddy({ dim = false }: { dim?: boolean }) {
  const [pet, setPet] = useState(false);
  const [rest, setRest] = useState(false);
  const picture = (
    <img
      draggable={false}
      src={dim || rest || pet ? sleepingImage : awakeImage}
      alt=""
    />
  );
  return (
    <div className={'buddy' + (dim ? ' sleepy' : '')}>
      <span className="pillow" aria-hidden />
      {dim ? (
        picture
      ) : (
        <Stroke
          label="Aai Flappie op het wolkje"
          onTap={() => setRest((r) => !r)}
          onPet={setPet}
        >
          {picture}
        </Stroke>
      )}
    </div>
  );
}
