import * as T from 'three';
const clamp = T.MathUtils.clamp;
export class Spring {
  value = 0;
  speed = 0;
  step(dt: number, target: number, k: number, damping: number, gravity = 0) {
    // Semi-implicit integration with bounded steps also works after a slow frame.
    const steps = Math.max(1, Math.ceil(dt * 120)),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.speed +=
        h *
        (k * (target - this.value) -
          damping * this.speed -
          gravity * Math.sin(this.value));
      this.value += h * this.speed;
    }
    return this.value;
  }
}
type Kind = 'ear' | 'arm' | 'foot' | 'head' | 'belly';
function joint(
  kind: Kind,
  side: number,
  parent: T.Object3D,
  origin: T.Vector3,
  parts: T.Object3D[],
) {
  const pivot = new T.Group();
  pivot.position.copy(origin);
  parent.add(pivot);
  parts.forEach((o) => pivot.attach(o));
  return {
    kind,
    side,
    pivot,
    swing: new Spring(),
    depth: new Spring(),
    x: 0,
    y: 0,
  };
}

export function createRig(model: T.Object3D) {
  const head = model.getObjectByName('Kop')!,
    belly = model.getObjectByName('Buik')!;
  const initial = head.quaternion.clone(),
    scale = belly.scale.clone();
  const meshes: T.Mesh[] = [];
  model.traverse((o) => {
    if (o instanceof T.Mesh) meshes.push(o);
  });
  const joints: ReturnType<typeof joint>[] = [];
  const sides = new Map<T.Object3D, ReturnType<typeof joint>>();
  for (const side of [-1, 1]) {
    const parts = (prefix: RegExp) =>
      meshes.filter(
        (o) => prefix.test(o.name) && Math.sign(o.position.x) === side,
      );
    const ear = parts(/^(Hangoor|Binnenoor)/),
      paw = parts(/^Pootje/),
      foot = parts(/^(Voet|Zool)/);
    // Ear seams, shoulders and heel centres stay fixed as the parts swing.
    joints.push(
      joint('ear', side, head, new T.Vector3(side * 0.77, 0.42, -0.04), ear),
      joint('arm', side, model, new T.Vector3(side * 0.65, 1.49, 0.23), paw),
      joint(
        'foot',
        side,
        model,
        foot.find((o) => o.name.startsWith('Voet'))!.position.clone(),
        foot,
      ),
    );
    for (const item of joints)
      for (const o of item.pivot.children) sides.set(o, item);
    sides.set(parts(/^Been/)[0], joints[joints.length - 1]);
  }
  const skull = joint('head', 0, model, new T.Vector3(0, 1.68, 0), [head]);
  const tummy = joint('belly', 0, model, belly.position.clone(), [belly]);
  joints.push(skull, tummy);
  for (const o of meshes)
    if (!sides.has(o)) sides.set(o, o.parent === head ? skull : tummy);
  const eyes = meshes
    .filter((o) => /^(Oog|Licht)/.test(o.name))
    .map((o) => ({ o, size: o.scale.clone() }));
  const ray = new T.Raycaster();
  function pick(camera: T.Camera, x: number, y: number) {
    model.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2(x, y), camera);
    const hit = ray
      .intersectObjects(meshes, false)
      .find((h) => h.object.visible);
    return hit ? sides.get(hit.object) : undefined;
  }
  let held: typeof skull | undefined;
  let pressed = 0,
    tilt = 0,
    prevRoll = 0,
    prevYaw = 0;
  function down(item: typeof skull) {
    held = item;
    pressed = 0.52;
    const force = { ear: 2.1, arm: 5.6, foot: 7.8, belly: 2.4, head: 1.1 }[
      item.kind
    ];
    item.swing.speed = force * (item.side || 1);
    item.depth.speed = item.kind === 'arm' ? -3.8 : 1.2;
  }
  function drag(dx: number, dy: number) {
    if (!held) return;
    held.x = clamp(dx, -1, 1);
    held.y = clamp(dy, -1, 1);
    pressed = 0.55;
  }
  function up() {
    if (held) {
      held.x = held.y = 0;
      held = undefined;
    }
  }
  function step(
    dt: number,
    t: number,
    asleep: boolean,
    pet: boolean,
    still: boolean,
    angle: number,
  ) {
    const wave = (rate: number, delay = 0) =>
      still ? 0 : Math.sin(t * rate - delay);
    const yaw = (angle * Math.PI) / 180;
    model.rotation.y = yaw;
    pressed = Math.max(0, pressed - dt);
    const target = pet ? 1 : asleep ? 0.78 : 0;
    tilt = still ? target : tilt + (target - tilt) * (1 - Math.exp(-7 * dt));
    const roll = -0.16 * tilt + 0.035 * wave(0.82);
    const breath = wave(1.05);
    const grab = (part: typeof skull) => held === part;
    const squash = still
      ? 0
      : tummy.swing.step(dt, grab(tummy) ? 0.17 : 0, 80, 8);
    belly.scale.copy(scale);
    belly.scale.y *= 1 + 0.017 * breath - 0.17 * squash;
    belly.scale.x *= 1 + 0.12 * squash;
    belly.scale.z *= 1 - 0.32 * squash;
    const nod = still
      ? 0
      : skull.swing.step(dt, grab(skull) ? 0.07 - skull.y * 0.08 : 0, 56, 8);
    skull.pivot.rotation.set(nod * 0.5, skull.x * 0.12, 0);
    head.quaternion.copy(initial);
    head.rotateX(0.14 * tilt + 0.018 * breath);
    head.rotateY(0.048 * wave(0.63));
    head.rotateZ(roll);
    const velocity = clamp((roll - prevRoll) / Math.max(dt, 0.016), -1, 1);
    const spin = clamp((yaw - prevYaw) / Math.max(dt, 0.016), -3, 3);
    prevRoll = roll;
    prevYaw = yaw;
    for (const j of joints) {
      const { pivot, side, swing, depth, x, y, kind } = j;
      if (!side) continue;
      const pull = grab(j) ? side : 0;
      if (still) {
        pivot.rotation.set(0, 0, kind === 'foot' ? x * 0.7 : 0);
        continue;
      }
      if (kind === 'ear') {
        const rest = -roll * 1.35 - velocity * 0.14 + spin * 0.014;
        const a = swing.step(
          dt,
          rest + pull * 0.09 + x * 0.36 + side * Math.max(0, y) * 0.22,
          29,
          5.6,
          13,
        );
        const b = depth.step(
          dt,
          0.025 * wave(0.63, 0.5) - 0.08 * spin * side + y * 0.22 + nod,
          32,
          6,
          11,
        );
        pivot.rotation.set(
          clamp(b, -0.29, 0.29),
          0,
          side * clamp(a * side, -0.16, 0.19),
        );
      } else if (kind === 'arm') {
        const a = swing.step(
          dt,
          pull * 0.32 + x * 0.55 + side * 0.046 * breath,
          48,
          6,
        );
        const b = depth.step(
          dt,
          -0.06 -
            0.65 * Math.max(0, y) -
            0.25 * Math.abs(pull) +
            0.04 * wave(1.05, 1),
          28,
          5,
        );
        pivot.rotation.set(
          clamp(b, -1, 0.1),
          -0.15 * a,
          side * clamp(a * side, -0.28, 0.72),
        );
      } else {
        const a = swing.step(dt, pull * 0.26 + x * 3.1 - y * 0.95, 58, 7.5);
        pivot.rotation.set(0.16 * Math.sin(a), 0.12 * Math.sin(a), a);
      }
    }
    const blink = still ? 0 : Math.pow(Math.max(0, wave(0.86)), 140);
    for (const { o, size } of eyes) {
      o.scale.copy(size);
      if (o.name.startsWith('Licht')) o.visible = !asleep && blink < 0.25;
      else if (asleep) {
        o.scale.y *= 0.21;
        o.scale.x *= 1.6;
      } else o.scale.y *= 1 - 0.88 * blink;
    }
    return pressed > 0 || joints.some((j) => Math.abs(j.swing.speed) > 0.22);
  }
  return { pick, down, drag, up, step, meshes };
}
