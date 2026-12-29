import awakeImage from '../assets/flappie.webp';
import { createRig } from './FlappieRig';
import { addFleece } from './Plush';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function plush() {
  const pixels = new Uint8Array(256 * 256 * 4);
  let seed = 547;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels.fill(150 + (seed >>> 24) * 0.41, i, i + 3);
    pixels[i + 3] = 255;
  }
  const tex = new T.DataTexture(pixels, 256, 256);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(3, 1.6);
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

type Pose = { angle: number; asleep: boolean; pet: boolean };
export default function Model({
  angle,
  asleep,
  pet,
  onFail,
  onPet,
  onTap,
}: Pose & {
  onFail: (failed: boolean) => void;
  onPet: (pet: boolean) => void;
  onTap: () => void;
}) {
  const handle = useRef({ onPet, onTap });
  handle.current = { onPet, onTap };
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const draw = useRef<(pose: Pose) => void>(() => {});
  useEffect(() => {
    let disconnect = () => {};
    let stopped = false,
      frame = 0;
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-2.16, 2.16, 2.16, -2.16, 0.1, 30);
    camera.position.set(0.45, 3.8, 10);
    camera.lookAt(0, 1.68, 0);
    const key = new T.DirectionalLight(0xfff2ea, 1.75);
    key.position.set(-3, 6, 4);
    const rim = new T.DirectionalLight(0xffe6ec, 2.55);
    rim.position.set(3, 5, -1);
    scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xffe7f2, 2.15));
    let renderer: T.WebGLRenderer | undefined;
    const texture = plush();
    function release(root: T.Object3D) {
      root.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineSegments) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    }
    const fail = () => {
      if (!stopped) onFail(true);
    };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    let wake = () => {};
    const refresh = () => wake();
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    observer.observe(canvas.current!);
    reduced.addEventListener('change', refresh);
    document.addEventListener('visibilitychange', refresh);
    const element = canvas.current;
    element?.addEventListener('webglcontextlost', fail);
    new GLTFLoader().load(
      '/Flappie.glb',
      ({ scene: model }) => {
        if (stopped || !canvas.current) {
          release(model);
          return;
        }
        scene.add(model);
        try {
          renderer = new T.WebGLRenderer({
            canvas: canvas.current,
            alpha: true,
            antialias: true,
          });
          const size = Math.min(
            640,
            Math.max(
              350,
              Math.round(canvas.current.clientWidth * devicePixelRatio),
            ),
          );
          renderer.setSize(size, size, false);
          renderer.toneMapping = T.AgXToneMapping;
          renderer.toneMappingExposure = 1.38;
          const rig = createRig(model);
          for (const o of rig.meshes) {
            if (
              !(o.material instanceof T.MeshStandardMaterial) ||
              o.material.name === 'Garen'
            )
              continue;
            o.material.map = texture;
            o.material.bumpMap = texture;
            o.material.bumpScale = 0.004;
            o.material.roughness = 1;
            addFleece(o, size < 400 ? 1750 : 2950);
          }
          let angle = 0,
            asleep = false,
            pet = false,
            last = 0,
            elapsed = 0,
            active = false;
          const animate = (now: number) => {
            if (stopped || !visible || document.hidden) return;
            const still = reduced.matches;
            if (!still) frame = requestAnimationFrame(animate);
            if (last && now - last < (active ? 30 : 62)) return;
            const dt = last ? Math.min(0.075, (now - last) / 1000) : 1 / 60;
            last = now;
            if (!still) elapsed += dt;
            active = rig.step(dt, elapsed, asleep, pet, still, angle);
            renderer?.render(scene, camera);
          };
          wake = () => {
            cancelAnimationFrame(frame);
            last = 0;
            animate(performance.now());
          };
          draw.current = (pose) => {
            ({ angle, asleep, pet } = pose);
            wake();
          };
          let grip:
            | { id: number; x: number; y: number; kind: string; drag: boolean }
            | undefined;
          const surface = element!;
          const events = new AbortController();
          const opts = { signal: events.signal };
          surface.addEventListener(
            'pointerdown',
            (e) => {
              if (!e.isPrimary || e.button !== 0 || grip) return;
              const box = surface.getBoundingClientRect();
              delete surface.dataset.part;
              const nx = (2 * (e.clientX - box.left)) / box.width - 1;
              const ny = 1 - (2 * (e.clientY - box.top)) / box.height;
              let hit = rig.pick(camera, nx, ny);
              // A fingertip touching just the furry outline can miss the underlying cloth.
              if (!hit && e.pointerType === 'touch') {
                const margin = 16 / box.width;
                for (const [x, y] of [
                  [1, 0],
                  [-1, 0],
                  [0, 1],
                  [0, -1],
                ]) {
                  hit = rig.pick(camera, nx + x * margin, ny + y * margin);
                  if (hit) break;
                }
              }
              if (!hit) return;
              surface.setPointerCapture(e.pointerId);
              surface.dataset.part = hit.kind + hit.side;
              grip = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                kind: hit.kind,
                drag: false,
              };
              rig.down(hit);
              active = true;
              if (reduced.matches) wake();
            },
            opts,
          );
          surface.addEventListener(
            'pointermove',
            (e) => {
              if (grip?.id !== e.pointerId) return;
              const x = e.clientX - grip.x,
                y = grip.y - e.clientY;
              if (!grip.drag && Math.hypot(x, y) < 6) return;
              grip.drag = true;
              const factor = 3 / surface.clientWidth;
              rig.drag(x * factor, y * factor);
              if (grip.kind === 'head' || grip.kind === 'belly')
                handle.current.onPet(true);
              if (reduced.matches) wake();
            },
            opts,
          );
          const releaseGrip = (e: PointerEvent) => {
            if (grip?.id !== e.pointerId) return;
            if (e.type === 'pointerup' && !grip.drag && grip.kind === 'head')
              handle.current.onTap();
            grip = undefined;
            rig.up();
            handle.current.onPet(false);
            if (reduced.matches) wake();
          };
          for (const name of [
            'pointerup',
            'pointercancel',
            'lostpointercapture',
          ] as const)
            surface.addEventListener(name, releaseGrip, opts);
          disconnect = () => events.abort();
          setReady(true);
        } catch {
          fail();
        }
      },
      undefined,
      fail,
    );
    return () => {
      stopped = true;
      disconnect();
      observer.disconnect();
      reduced.removeEventListener('change', refresh);
      document.removeEventListener('visibilitychange', refresh);
      element?.removeEventListener('webglcontextlost', fail);
      cancelAnimationFrame(frame);
      release(scene);
      texture.dispose();
      renderer?.dispose();
    };
  }, [onFail]);
  useEffect(() => {
    if (ready) draw.current({ angle, asleep, pet });
  }, [ready, angle, asleep, pet]);
  return (
    <>
      {!ready && <img src={awakeImage} alt="Flappie" />}
      <canvas
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'auto',
          touchAction: 'none',
        }}
        tabIndex={0}
        role="button"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onTap();
          }
        }}
        ref={canvas}
        aria-label="Flappie in 3D"
      />
    </>
  );
}
