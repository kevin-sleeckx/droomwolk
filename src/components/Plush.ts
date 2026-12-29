import * as T from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
// Three r180 implements seedable sampling, missing in its declaration package.
declare module 'three/examples/jsm/math/MeshSurfaceSampler.js' {
  interface MeshSurfaceSampler {
    setRandomGenerator(fn: () => number): this;
  }
}

// Each tuft inherits the surface colour and baked occlusion of its attachment point.
// Narrow fibres with darker roots and soft grazing highlights, batched per moving mesh.
export function addFleece(mesh: T.Mesh, density: number) {
  const fabric = mesh.material as T.MeshStandardMaterial;
  if (fabric.name === 'Garen' || /^(Licht|Stip)/.test(mesh.name)) return;
  const geo = mesh.geometry;
  const scale = mesh.scale.clone();
  const area =
    Math.PI *
    4 *
    ((scale.x * scale.y + scale.y * scale.z + scale.z * scale.x) / 3);
  const count = Math.ceil(area * density);
  // Lining and sole panels sit just above the base cloth. Keep their pile clear.
  const underPanel = /^(Hangoor|Voet)/.test(mesh.name);
  const underFace = mesh.name === 'Hoofd';
  const fine = /^(Binnenoor|Zool|Neus|Doekje|Rand|Snuit)/.test(mesh.name);
  const pile = fine
    ? 0.014
    : /^(Buik|Pootje|Hangoor)/.test(mesh.name)
      ? 0.038
      : 0.027;
  let seed = count + 31;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Sample in physically scaled coordinates so the long ears have even coverage.
  const scaled = geo.clone().scale(scale.x, scale.y, scale.z);
  const sample = new MeshSurfaceSampler(new T.Mesh(scaled, fabric))
    .setRandomGenerator(rand)
    .build();
  const root = new T.Vector3(),
    normal = new T.Vector3(),
    tip = new T.Vector3(),
    occlusion = new T.Color(),
    shade = new T.Color();
  const xyz = new Float32Array(count * 6),
    rgb = new Float32Array(count * 6),
    normals = new Float32Array(count * 6);
  for (let i = 0; i < xyz.length; i += 6) {
    sample.sample(root, normal, occlusion);
    const covered =
      (underPanel && normal.z > 0.28) ||
      (underFace && normal.z > 0.6 && root.y < 0.1);
    const length = (covered ? 0.003 : pile) * (0.46 + 0.76 * rand());
    tip
      .set(rand() - 0.5, rand() - 0.88, rand() - 0.5)
      .addScaledVector(normal, 0.88)
      .normalize()
      .multiplyScalar(length)
      .add(root);
    root.addScaledVector(normal, -0.0015);
    root.divide(scale).toArray(xyz, i);
    tip.divide(scale).toArray(xyz, i + 3);
    normal.multiply(scale).normalize().toArray(normals, i);
    normal.toArray(normals, i + 3);
    shade
      .copy(fabric.color)
      .multiply(occlusion)
      .multiplyScalar(0.52 + 0.54 * rand());
    shade.toArray(rgb, i);
    shade.multiplyScalar(1.34).toArray(rgb, i + 3);
  }
  scaled.dispose();
  const hair = new T.BufferGeometry();
  for (const [name, arr] of Object.entries({
    position: xyz,
    color: rgb,
    normal: normals,
  }))
    hair.setAttribute(name, new T.BufferAttribute(arr, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    vertexShader: `
    varying vec4 strand;
    void main(){
      vec3 n=normalize(normalMatrix*normal);
      float rim=pow(1.-clamp(n.z,0.,1.),2.);
      float key=max(0.,dot(n,normalize(vec3(-.5,.75,.6))));
      float edge=max(0.,dot(n,normalize(vec3(.65,.8,-.25))));
      vec3 lit=color*(.66+.78*key+.52*edge)+vec3(1.,.79,.65)*rim*(.065+.31*edge);
      strand=vec4(lit,smoothstep(-.28,.13,n.z)*.47);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec4 strand;
    void main(){
      gl_FragColor=strand;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const fibres = new T.LineSegments(hair, mat);
  fibres.raycast = () => {};
  mesh.add(fibres);
}
