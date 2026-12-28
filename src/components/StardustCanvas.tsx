import { useEffect, useRef, useState } from 'react';
import { Music, Trash2, VolumeX } from 'lucide-react';
import { sleepAudio } from '../utils/audioEngine';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'star' | 'heart' | 'dot';
}

const PALETTE = ['#E8B4BC', '#F4CBB2', '#C8B6E2', '#EFE6DF'];

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  const topCurveHeight = size * 0.3;
  ctx.moveTo(x, y + topCurveHeight);
  ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + topCurveHeight);
  ctx.bezierCurveTo(
    x - size / 2,
    y + (size + topCurveHeight) / 2,
    x,
    y + (size + topCurveHeight) / 1.35,
    x,
    y + size
  );
  ctx.bezierCurveTo(
    x,
    y + (size + topCurveHeight) / 1.35,
    x + size / 2,
    y + (size + topCurveHeight) / 2,
    x + size / 2,
    y + topCurveHeight
  );
  ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
  ctx.closePath();
  ctx.fill();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size : size * 0.36;
    const angle = (Math.PI / 4) * i;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function StardustCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const drawingRef = useRef(false);
  const countRef = useRef(0);
  const [notesEnabled, setNotesEnabled] = useState(true);
  const notesEnabledRef = useRef(notesEnabled);
  notesEnabledRef.current = notesEnabled;

  const spawnBurst = (x: number, y: number, count = 4) => {
    for (let i = 0; i < count; i++) {
      const rand = Math.random();
      const shape: Particle['shape'] =
        rand < 0.25 ? 'heart' : rand < 0.62 ? 'star' : 'dot';
      const maxLife = 160 + Math.random() * 110;
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.25 - Math.random() * 0.45,
        size: shape === 'dot' ? 2 + Math.random() * 3.5 : 8 + Math.random() * 9,
        alpha: 0.9,
        life: 0,
        maxLife,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        shape,
      });
    }
    if (particlesRef.current.length > 260) {
      particlesRef.current.splice(0, particlesRef.current.length - 260);
    }
    countRef.current = particlesRef.current.length;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Seed a few gentle welcome sparkles so the canvas feels alive immediately
    const rect = canvas.getBoundingClientRect();
    spawnBurst(rect.width * 0.5, rect.height * 0.5, 8);

    let rafId = 0;
    const render = () => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      ctx.fillStyle = 'rgba(21, 17, 34, 0.14)';
      ctx.fillRect(0, 0, w, h);

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        const t = p.life / p.maxLife;
        const opacity = Math.max(0, (1 - t) * 0.85);
        if (p.life >= p.maxLife) {
          list.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.fillStyle = p.color;
        if (p.shape === 'heart') {
          drawHeart(ctx, p.x, p.y - p.size * 0.4, p.size);
        } else if (p.shape === 'star') {
          drawFourPointStar(ctx, p.x, p.y, p.size * 0.65);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleClear = () => {
    particlesRef.current = [];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.fillStyle = '#151122';
    ctx.fillRect(0, 0, rect.width, rect.height);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#CEC3D7]">
          Teken met je vinger zachte sterretjes en hartjes. Ze vervagen langzaam weer.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNotesEnabled((prev) => !prev)}
            aria-pressed={notesEnabled}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              notesEnabled
                ? 'border-[#E8B4BC]/40 bg-[#E8B4BC]/16 text-[#EFE6DF]'
                : 'border-[#C8B6E2]/20 bg-[#29233C] text-[#A99BB7] hover:bg-[#332C4A]'
            }`}
          >
            {notesEnabled ? (
              <Music className="h-3.5 w-3.5 text-[#E8B4BC]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {notesEnabled ? 'Nootjes aan' : 'Nootjes uit'}
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C8B6E2]/20 bg-[#29233C] px-3 py-1.5 text-xs font-medium text-[#CEC3D7] transition hover:bg-[#332C4A] hover:text-[#EFE6DF]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Veeg schoon
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#E8B4BC]/25 bg-[#151122]">
        <canvas
          ref={canvasRef}
          data-testid="stardust-canvas"
          onPointerDown={(e) => {
            drawingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            const pt = getLocalPoint(e);
            spawnBurst(pt.x, pt.y, 5);
            if (notesEnabledRef.current) {
              const h = Math.max(1, e.currentTarget.getBoundingClientRect().height);
              sleepAudio.playSoftChime(pt.y / h);
            }
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            const pt = getLocalPoint(e);
            spawnBurst(pt.x, pt.y, 3);
            if (notesEnabledRef.current) {
              const h = Math.max(1, e.currentTarget.getBoundingClientRect().height);
              sleepAudio.playSoftChime(pt.y / h);
            }
          }}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
          }}
          className="block h-[290px] w-full cursor-crosshair touch-none sm:h-[330px]"
          aria-label="Teken met sterrenstof canvas"
        />
      </div>
    </div>
  );
}
