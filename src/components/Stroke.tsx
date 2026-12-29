import { useEffect, useRef, useState, type ReactNode } from 'react';

// Separate a tap from a stroke. Rotation uses the slider below the toy.
export function Stroke({
  children,
  onPet,
  onTap,
  label,
}: {
  children: ReactNode;
  onPet: (active: boolean) => void;
  onTap: () => void;
  label: string;
}) {
  const start = useRef<{
    id: number;
    x: number;
    y: number;
    drag: boolean;
  } | null>(null);
  const timer = useRef<number>(0);
  const [heart, mark] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  function finish() {
    start.current = null;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      onPet(false);
      mark(null);
    }, 900);
  }
  return (
    <div
      role="button"
      className="stroke"
      tabIndex={0}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTap();
        }
      }}
      onClick={(e) => {
        if (e.detail === 0) onTap();
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          drag: false,
        };
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (
          !s ||
          s.id !== e.pointerId ||
          Math.hypot(e.clientX - s.x, e.clientY - s.y) < 9
        )
          return;
        clearTimeout(timer.current);
        s.drag = true;
        s.x = e.clientX;
        s.y = e.clientY;
        const box = e.currentTarget.getBoundingClientRect();
        mark({
          x: Math.min(box.width - 15, Math.max(14, s.x - box.left)),
          y: Math.max(15, Math.min(box.height, s.y - box.top) - 24),
        });
        onPet(true);
      }}
      onPointerUp={(e) => {
        if (start.current?.id === e.pointerId) {
          if (!start.current.drag) onTap();
          finish();
        }
      }}
      onPointerCancel={(e) => { if (start.current?.id === e.pointerId) finish() }}
      onLostPointerCapture={(e) => {
        if (start.current?.id === e.pointerId) finish();
      }}
    >
      {children}
      {heart && (
        <span
          className="pet-heart"
          aria-hidden
          style={{ left: heart.x, top: heart.y }}
        >
          ♥
        </span>
      )}
    </div>
  );
}
