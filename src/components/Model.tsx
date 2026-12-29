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
}: Pose & { onFail: (failed: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const draw = useRef<(pose: Pose) => void>(() => {});
  useEffect(() => {
    let stopped = false,
      frame = 0;
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
    camera.position.set(0.45, 3.8, 10);
    camera.lookAt(0, 1.68, 0);
    const key = new T.DirectionalLight(0xfff2ea, 1.75);
    key.position.set(-3, 6, 4);
    const rim = new T.DirectionalLight(0xffe6ec, 2.1);
    rim.position.set(3, 5, -1);
    scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xffe7f2, 2.15));
    let renderer: T.WebGLRenderer | undefined;
    const texture = plush();
    function release(root: T.Object3D) {
      root.traverse((o) => {
        if (o instanceof T.Mesh) {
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
          const size = Math.min(576, Math.max(256, Math.round(canvas.current.clientWidth * devicePixelRatio)));
          renderer.setSize(size, size, false);
          renderer.toneMapping = T.AgXToneMapping;
          renderer.toneMappingExposure = 1.38;
          const head = model.getObjectByName('Kop')!;
          const initial = head.quaternion.clone();
          const ears: T.Object3D[] = [];
          const eyes: T.Object3D[] = [];
          model.traverse((o) => {
            if (o instanceof T.Mesh && o.material.name !== 'Garen') {
              o.material.map = texture;
              o.material.bumpMap = texture;
              o.material.bumpScale = 0.003;
              o.material.roughness = 1;
            }
            if (/^(Hangoor|Binnenoor)/.test(o.name)) ears.push(o);
            if (/^(Oog|Licht)/.test(o.name)) eyes.push(o);
          });
          const earRest = ears.map((o) => o.quaternion.clone());
          const eyeSize = eyes.map((o) => o.scale.clone());
          const belly = model.getObjectByName('Buik')!;
          const scale = belly.scale.clone();
          let tilt = 0,
            angle = 0,
            asleep = false,
            pet = false,
            last = 0,
            elapsed = 0;
          const animate = (now: number) => {
            if (stopped || !visible || document.hidden) return;
            const still = reduced.matches;
            if (!still) frame = requestAnimationFrame(animate);
            if (now - last < 65 && last) return;
            if (!still && last) elapsed += Math.min(100, now - last) / 1000;
            last = now;
            const target = pet ? 1 : asleep ? 0.78 : 0;
            tilt = still ? target : tilt + (target - tilt) * 0.32;
            const wave = (rate: number, delay = 0) =>
              still ? 0 : Math.sin(elapsed * rate - delay);
            const breath = wave(1.05);
            belly.scale.copy(scale);
            belly.scale.y *= 1 + 0.017 * breath;
            model.rotation.y = (angle * Math.PI) / 180;
            head.quaternion.copy(initial);
            head.rotateX(0.18 * tilt + 0.018 * breath);
            head.rotateY(0.048 * wave(0.63));
            head.rotateZ(-0.28 * tilt + 0.039 * wave(0.82));
            ears.forEach((o, i) => {
              o.quaternion.copy(earRest[i]);
              o.rotateZ(0.2 * tilt - 0.033 * wave(0.82, 0.33));
              o.rotateX(0.025 * wave(0.63, 0.5));
            });
            const blink = still ? 0 : Math.pow(Math.max(0, wave(0.86)), 140);
            eyes.forEach((o, i) => {
              o.scale.copy(eyeSize[i]);
              if (o.name.startsWith('Licht'))
                o.visible = !asleep && blink < 0.25;
              else if (asleep) {
                o.scale.y *= 0.21;
                o.scale.x *= 1.6;
              } else o.scale.y *= 1 - 0.88 * blink;
            });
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
      {!ready && <img src="/flappie.webp" alt="Flappie" />}
      <canvas
        style={{ position: 'absolute', inset: 0 }}
        ref={canvas}
        aria-label="Flappie in 3D"
      />
    </>
  );
}
