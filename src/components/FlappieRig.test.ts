import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrthographicCamera } from 'three';
import { createRig, Spring } from './FlappieRig';

test('springs settle at different frame rates', () => {
  for (const fps of [15, 30, 60]) {
    const a = new Spring();
    a.speed = 2;
    for (let i = 0; i < fps * 4; i++) a.step(1 / fps, 0, 29, 5.6, 13);
    assert.ok(Math.abs(a.value) + Math.abs(a.speed) < 0.001);
  }
});
test('visible head, body, ears, paws and soles respond separately at the front and after rotating', async () => {
  const bytes = readFileSync('public/Flappie.glb');
  const { scene } = await new GLTFLoader().parseAsync(
    new Uint8Array(bytes).buffer,
    '',
  );
  const rig = createRig(scene);
  const cam = new OrthographicCamera(-2.16, 2.16, 2.16, -2.16, 0.1, 30);
  cam.position.set(0.45, 3.8, 10);
  cam.lookAt(0, 1.68, 0);
  const ids = new Set<string>();
  const leftEar = rig.meshes.find((o) => o.name === 'Hangoor')!;
  for (const angle of [0, 140, -95, 180]) {
    ids.clear();
    rig.step(0.02, 0, false, false, false, angle);
    scene.updateMatrixWorld(true);
    cam.updateMatrixWorld();
    for (const o of rig.meshes) {
      const point = o.position
        .clone()
        .set(0, 0, 0)
        .applyMatrix4(o.matrixWorld)
        .project(cam);
      const part = rig.pick(cam, point.x, point.y);
      if (!part) continue;
      ids.add(part.kind + part.side);
    }
    if (!angle) assert.equal(ids.size, 8, [...ids].join(','));
    if (angle === 180) {
      const point = leftEar.position
        .clone()
        .set(0, 0, 0)
        .applyMatrix4(leftEar.matrixWorld)
        .project(cam);
      assert.ok(point.x > 0);
      const part = rig.pick(cam, point.x, point.y)!;
      assert.equal(part.kind, 'ear');
      assert.equal(part.side, -1);
      rig.down(part);
      rig.drag(-0.32, 0.1);
      for (let i = 0; i < 12; i++)
        rig.step(1 / 60, 0, false, false, false, angle);
      assert.ok(Math.abs(part.pivot.rotation.z) > 0.05);
      rig.up();
      for (let i = 0; i < 240; i++)
        rig.step(1 / 60, 0, false, false, false, angle);
      assert.ok(Math.abs(part.pivot.rotation.z) < 0.001);
    }
  }
  assert.equal(rig.pick(cam, -0.99, 0.99), undefined);
});
