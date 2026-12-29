import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export default function Model() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [angle, turn] = useState(0);
  const draw = useRef<(n: number) => void>(() => {});
  useEffect(() => draw.current(angle), [angle]);
  useEffect(() => {
    let stopped = false;
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
    camera.position.set(0, 3.8, 10);
    camera.lookAt(0, 1.68, 0);
    const light = new T.DirectionalLight(0xffeedc, 2.1);
    light.position.set(-3, 5, 4);
    scene.add(light, new T.HemisphereLight(0xfffaff, 0xffded8, 1.85));
    const release = (root: T.Object3D) =>
      root.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    let renderer: T.WebGLRenderer;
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
          renderer.setSize(640, 640, false);
          draw.current = (n) => {
            model.rotation.y = (n * Math.PI) / 180;
            renderer.render(scene, camera);
          };
          draw.current(0);
          setReady(true);
        } catch {
          setReady(false);
        }
      },
      undefined,
      () => {},
    );
    return () => {
      stopped = true;
      release(scene);
      renderer?.dispose();
    };
  }, []);
  return (
    <div className="relative h-full mx-auto aspect-square">
      {!ready && <img src="/flappie.webp" alt="Flappie" />}
      <canvas
        className="w-full h-full absolute inset-0"
        ref={canvas}
        aria-label="Flappie in 3D"
      />
      {ready && (
        <input
          aria-label="Draai Flappie"
          className="absolute bottom-0 left-[10%] w-4/5 accent-pink-300"
          type="range"
          min="-180"
          max="180"
          value={angle}
          onChange={(e) => turn(+e.target.value)}
        />
      )}
    </div>
  );
}
