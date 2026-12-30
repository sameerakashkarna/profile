// Shared three.js helpers used by both scenes.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Run fn with a CSS-variable reader now and whenever the theme changes.
export function themed(fn) {
  const run = () => {
    const css = getComputedStyle(document.documentElement);
    fn(name => css.getPropertyValue(name).trim());
  };
  run();
  addEventListener('themechange', run);
}

export const mat = (color, rough = 0.45, metal = 0.1) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

export function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (r, h, m, x, y, z, r2 = r, seg = 48) =>
  mesh(new THREE.CylinderGeometry(r2, r, h, seg), m, x, y, z);

// A pipe through the given points with rounded elbows.
export function route(points, bend = 0.3) {
  const p = points.map(a => new THREE.Vector3(...a));
  const path = new THREE.CurvePath();
  let from = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i].clone().add(p[i - 1].clone().sub(p[i]).setLength(bend));
    const b = p[i].clone().add(p[i + 1].clone().sub(p[i]).setLength(bend));
    path.add(new THREE.LineCurve3(from, a));
    path.add(new THREE.QuadraticBezierCurve3(a, p[i], b));
    from = b;
  }
  path.add(new THREE.LineCurve3(from, p[p.length - 1]));
  return path;
}
export const pipe = (points, r, m, bend) =>
  mesh(new THREE.TubeGeometry(route(points, bend), 160, r, 20), m);

export function bolts(parent, n, radius, y, m, size = 0.05, axis = 'y') {
  const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(size, size, size * 3, 6), m, n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a) * radius, s = Math.sin(a) * radius;
    if (axis === 'y') o.position.set(c, y, s);
    else { o.position.set(y, c, s); o.rotation.z = Math.PI / 2; }
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
  }
  inst.castShadow = true;
  parent.add(inst);
}

// Renderer, lights, sizing, drag-to-rotate, and a loop that only runs on screen.
export function stage(host, { fov, target, fit, dir, frame, side = 0 }) {
  const canvas = host.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pm.dispose();

  const sun = new THREE.DirectionalLight('#fff4e6', 2.6);
  sun.position.set(-6, 11, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 35 });
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  const look = new THREE.Vector3(...target);
  const root = new THREE.Group();
  scene.add(root);

  let w = 1, h = 1;
  function size() {
    w = host.clientWidth; h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // On wide screens keep the model in the right-hand part, clear of the text.
    const off = w > 900 ? side : 0;
    if (off) camera.setViewOffset(w, h, (-w * off) / 2, 0, w, h); else camera.clearViewOffset();
    const half = Math.tan((fov * Math.PI) / 360);
    const dist = Math.max(fit[1] / 2 / half, fit[0] / 2 / (half * camera.aspect * (1 - off)));
    camera.position.set(...dir).setLength(dist).add(look);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    if (!running) draw(0);
  }

  let drag = 0, spin = 0, last = null;
  canvas.addEventListener('pointerdown', e => { last = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (last === null) return;
    drag += (e.clientX - last) * 0.008;
    last = e.clientX;
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => (last = null));

  let running = false, then = 0, time = 0;
  function draw(dt) {
    time += dt;
    spin += (drag - spin) * (calm.matches ? 1 : 0.12);
    frame?.({ dt, time, spin, w, h, camera, root });
    renderer.render(scene, camera);
  }
  function tick(now) {
    if (!running) return;
    draw(Math.min((now - then) / 1000, 0.05));
    then = now;
    requestAnimationFrame(tick);
  }
  const seen = new IntersectionObserver(([e]) => {
    if (e.isIntersecting === running) return;
    running = e.isIntersecting;
    if (running) { then = performance.now(); requestAnimationFrame(tick); }
  });
  const start = () => { new ResizeObserver(size).observe(host); size(); seen.observe(host); };
  return { scene, root, start };
}
