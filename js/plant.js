// Hero scene: a working level-control loop (transmitter -> controller -> valve).
import * as THREE from 'three';
import { stage, mat, mesh, box, cyl, pipe, route, bolts, calm, themed } from './kit.js';

export function plant(host, ui) {
  const white = mat('#f3f5fa', 0.4), steel = mat('#b9c3d8', 0.28, 0.75), dark = mat('#0b2468', 0.6);
  const hot = mat('#ff5a36', 0.42), slab = mat('#2b5fe0', 0.8), pad = mat('#dfe5f3', 0.8);
  let accent, panel;
  themed(v => {
    accent = v('--hot'); panel = v('--deep');
    hot.color.set(accent); slab.color.set(v('--slab')); dark.color.set(panel);
  });
  const H = 3, R = 1.45;                      // glass tank
  let level = 0.35, valve = 0.5, integral = 0;

  const tagData = [
    ['Control valve', [-1.3, 2.75, 1.3]], ['Level transmitter', [3.75, 2.5, 0.5]],
    ['Controller', [0.6, 1.8, 3.1]], ['Column', [-3.5, 6.1, -1.3]],
  ];
  const box3 = host.querySelector('.tags');
  const tags = tagData.map(([text, at]) => {
    const el = document.createElement('span');
    el.textContent = text;
    box3.append(el);
    return { el, at: new THREE.Vector3(...at), v: new THREE.Vector3() };
  });

  const s = stage(host, {
    fov: 26, target: [0, 1.75, 0], fit: [13.6, 9.8], dir: [0.42, 0.5, 1], side: 0.37, frame,
  });
  const g = s.root;

  // Ground
  const shape = new THREE.Shape();
  const X = 5.6, Z = 4.1, C = 0.5;
  shape.moveTo(-X + C, -Z).lineTo(X - C, -Z).quadraticCurveTo(X, -Z, X, -Z + C).lineTo(X, Z - C)
    .quadraticCurveTo(X, Z, X - C, Z).lineTo(-X + C, Z).quadraticCurveTo(-X, Z, -X, Z - C)
    .lineTo(-X, -Z + C).quadraticCurveTo(-X, -Z, -X + C, -Z);
  const ground = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelSize: 0.05, bevelThickness: 0.05 }), slab);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.4;
  g.add(ground);

  // Distillation column with platforms and ladder
  const col = new THREE.Group();
  col.position.set(-3.5, 0, -1.3);
  col.add(cyl(1, 0.25, pad, 0, 0.12, 0), cyl(0.72, 4.9, white, 0, 2.7, 0));
  const dome = mesh(new THREE.SphereGeometry(0.72, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), white, 0, 5.15, 0);
  dome.scale.y = 0.6;
  col.add(dome);
  for (const y of [1.6, 3, 4.4]) {
    col.add(cyl(1.08, 0.06, steel, 0, y, 0));
    for (const d of [0.22, 0.42]) {
      const rail = mesh(new THREE.TorusGeometry(1.05, 0.018, 8, 64), hot, 0, y + d, 0);
      rail.rotation.x = Math.PI / 2;
      col.add(rail);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      col.add(cyl(0.016, 0.42, hot, Math.cos(a) * 1.05, y + 0.21, Math.sin(a) * 1.05, 0.016, 8));
    }
  }
  for (const x of [-0.14, 0.14]) col.add(box(0.03, 4.4, 0.03, steel, x, 2.3, 0.86));
  for (let y = 0.3; y < 4.4; y += 0.2) col.add(box(0.28, 0.025, 0.025, steel, 0, y, 0.86));
  g.add(col, pipe([[-3.5, 5.5, -1.3], [-3.5, 5.85, -1.3], [-4.75, 5.85, -1.3], [-4.75, 0, -1.3]], 0.11, steel));

  // Tank farm behind
  for (const [x, z, r, h] of [[-0.7, -2.6, 1.15, 1.7], [2, -2.75, 1.05, 2.1], [4.35, -2.6, 0.95, 1.6]]) {
    g.add(cyl(r + 0.12, 0.12, pad, x, 0.06, z), cyl(r, h, white, x, h / 2 + 0.1, z),
      cyl(r + 0.03, 0.3, white, x, h + 0.25, z, 0.08), cyl(r + 0.02, 0.05, steel, x, h + 0.1, z));
    for (let i = 0; i < 18; i++) {             // spiral stair
      const a = 0.3 + i * 0.1, st = box(0.24, 0.03, 0.12, hot, x + Math.cos(a) * (r + 0.12), 0.2 + (i / 17) * (h - 0.1), z + Math.sin(a) * (r + 0.12));
      st.rotation.y = -a;
      g.add(st);
    }
  }

  // Glass tank and liquid
  const tx = 2, tz = 0.5, base = 0.3;
  g.add(cyl(R + 0.25, 0.3, pad, tx, 0.15, tz));
  const glass = mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true),
    new THREE.MeshStandardMaterial({ color: '#dfe9ff', transparent: true, opacity: 0.2, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), tx, base + H / 2, tz);
  glass.castShadow = false;
  glass.renderOrder = 2;
  const liquid = cyl(R - 0.05, 1, hot, tx, base, tz, R - 0.05, 64);
  const stream = cyl(0.11, 1, hot, tx - 0.5, 2, tz, 0.09, 16);
  g.add(glass, liquid, stream);
  for (const y of [base + 0.03, base + H]) {
    const ring = mesh(new THREE.TorusGeometry(R + 0.02, 0.06, 12, 80), steel, tx, y, tz);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    g.add(cyl(0.045, H, steel, tx + Math.cos(a) * (R + 0.04), base + H / 2, tz + Math.sin(a) * (R + 0.04), 0.045, 12));
  }
  for (let i = 1; i < 10; i++) {
    const a = 1.05, q = R + 0.02, t = box(i % 5 ? 0.14 : 0.28, 0.025, 0.02, white, tx + Math.cos(a) * q, base + (H * i) / 10, tz + Math.sin(a) * q);
    t.rotation.y = Math.PI / 2 - a;
    g.add(t);
  }
  // setpoint marker ring
  const marker = mesh(new THREE.TorusGeometry(R + 0.09, 0.025, 10, 80), white, tx, base, tz);
  marker.rotation.x = Math.PI / 2;
  marker.castShadow = false;
  g.add(marker);

  // Process pipe: column -> valve -> over the tank rim
  const vx = -1.15, vz = 1.3, py = 0.75;
  g.add(pipe([[-3.5, py, -0.7], [-3.5, py, vz], [vx - 0.45, py, vz]], 0.17, steel),
    pipe([[vx + 0.45, py, vz], [0.1, py, vz], [0.1, 3.75, vz], [0.1, 3.75, tz], [tx - 0.5, 3.75, tz], [tx - 0.5, 3.3, tz]], 0.17, steel),
    pipe([[tx + R, 0.6, tz + 0.2], [4.6, 0.6, tz + 0.2], [4.6, 0.6, 3.1], [5.1, 0.6, 3.1]], 0.14, steel));
  for (const x of [-2.6, -0.1]) g.add(box(0.12, py - 0.1, 0.3, pad, x, (py - 0.1) / 2, vz));

  // Control valve
  const v = new THREE.Group();
  v.position.set(vx, py, vz);
  const body = mesh(new THREE.SphereGeometry(0.34, 32, 24), hot);
  body.scale.set(1.15, 0.95, 0.95);
  v.add(body);
  for (const x of [-0.45, 0.45]) {
    const f = cyl(0.31, 0.1, steel, x, 0, 0);
    f.rotation.z = Math.PI / 2;
    v.add(f);
    bolts(v, 8, 0.25, x, dark, 0.03, 'x');
  }
  v.add(cyl(0.24, 0.1, steel, 0, 0.36, 0), box(0.06, 0.62, 0.1, white, -0.2, 0.7, 0), box(0.06, 0.62, 0.1, white, 0.2, 0.7, 0));
  const stem = new THREE.Group();
  stem.add(cyl(0.04, 0.75, steel, 0, 0.72, 0, 0.04, 16), box(0.34, 0.04, 0.06, hot, 0, 0.66, 0.06));
  v.add(stem);
  const cap = mesh(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.5, 0.18], [0.58, 0.19], [0.58, 0.25], [0.5, 0.26], [0.36, 0.42], [0, 0.5]]
    .map(a => new THREE.Vector2(...a)), 48), hot, 0, 0.98, 0);
  v.add(cap, box(0.2, 0.26, 0.2, white, 0.34, 0.72, 0.08));
  bolts(v, 14, 0.54, 1.2, steel, 0.022);
  g.add(v);

  // Level transmitter on the tank wall
  const lt = new THREE.Group();
  lt.position.set(tx + R + 0.32, 1.45, tz);
  const can = cyl(0.23, 0.32, white), face = cyl(0.17, 0.02, dark, 0, 0, 0.17);
  can.rotation.x = face.rotation.x = Math.PI / 2;
  const neck = cyl(0.07, 0.4, steel, -0.22, 0, 0);
  neck.rotation.z = Math.PI / 2;
  lt.add(can, face, neck, cyl(0.09, 0.14, hot, 0, 0.27, 0));
  g.add(lt);

  // Controller cabinet with live bars
  const cab = new THREE.Group();
  cab.position.set(0.6, 0, 3.1);
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 192;
  const c2 = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.58), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.set(0, 1.02, 0.262);
  cab.add(box(1.1, 0.1, 0.62, pad, 0, 0.05, 0), box(1, 1.4, 0.5, white, 0, 0.8, 0), screen, box(0.78, 0.04, 0.02, steel, 0, 0.55, 0.26), box(0.04, 0.2, 0.05, hot, 0.38, 0.35, 0.27));
  g.add(cab);

  // Road tanker at the loading point
  const truck = new THREE.Group();
  truck.position.set(3.6, 0, 3.15);
  const barrel = mesh(new THREE.CapsuleGeometry(0.4, 1.35, 12, 32), white, 0.15, 0.82, 0);
  barrel.rotation.z = Math.PI / 2;
  truck.add(barrel, box(2.7, 0.1, 0.5, dark, -0.1, 0.36, 0), box(0.5, 0.72, 0.74, hot, -1.25, 0.72, 0), box(0.03, 0.26, 0.6, dark, -1.51, 0.88, 0));
  for (const x of [-1.2, 0.45, 0.85]) for (const z of [-0.32, 0.32]) {
    const w = cyl(0.21, 0.14, dark, x, 0.21, z, 0.21, 24);
    w.rotation.x = Math.PI / 2;
    truck.add(w);
  }
  truck.scale.setScalar(0.9);
  g.add(truck);

  // Signal cables with travelling pulses
  const runs = [
    [[tx + R + 0.32, 1.22, tz], [tx + R + 0.32, 0.06, tz], [tx + R + 0.32, 0.06, 2.35], [0.6, 0.06, 2.35], [0.6, 0.06, 2.9]],
    [[0.15, 0.06, 3.1], [vx + 0.34, 0.06, 3.1], [vx + 0.34, 0.06, vz + 0.42], [vx + 0.34, 1.35, vz + 0.42], [vx + 0.34, 1.35, vz + 0.15]],
  ].map(p => route(p, 0.12));
  const glow = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const pulses = [];
  runs.forEach(r => {
    g.add(mesh(new THREE.TubeGeometry(r, 160, 0.028, 8), mat('#ffd9cf', 0.6)));
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), glow);
      g.add(p);
      pulses.push([p, r, i / 3]);
    }
  });

  let shown = 0;
  function readouts(sp) {
    const pct = x => Math.round(x * 100) + '%';
    ui.pv.textContent = pct(level);
    ui.mv.textContent = pct(valve);
    c2.fillStyle = panel; c2.fillRect(0, 0, 256, 192);
    c2.font = '600 24px Archivo, Arial, sans-serif'; c2.textAlign = 'center';
    [['SP', sp, '#fff'], ['PV', level, accent], ['MV', valve, '#b9c4d8']].forEach(([n, x, col], i) => {
      const cx = 50 + i * 78;
      c2.fillStyle = '#ffffff30'; c2.fillRect(cx - 18, 20, 36, 120);
      c2.fillStyle = col; c2.fillRect(cx - 18, 140 - 120 * x, 36, 120 * x);
      c2.fillStyle = '#fff'; c2.fillText(n, cx, 174);
    });
    tex.needsUpdate = true;
  }

  function step(dt, sp) {                      // PI control of an integrating tank
    const err = sp - level, want = 0.5 + 4 * err + integral;
    const out = Math.min(1, Math.max(0, want));
    if (want === out) integral += 0.8 * err * dt;
    valve += (out - valve) * Math.min(1, dt * 6);
    level = Math.min(0.98, Math.max(0.02, level + (0.4 * valve - 0.2) * dt));
  }

  function frame({ dt, time, spin, w, h, camera, root }) {
    const sp = ui.sp.value / 100;
    if (calm.matches) { level = sp; valve = 0.5; } else step(dt, sp);
    const top = base + H * level;
    liquid.scale.y = H * level;
    liquid.position.y = base + (H * level) / 2;
    marker.position.y = base + H * sp;
    stream.scale.set(0.15 + valve, 3.35 - top, 0.15 + valve);
    stream.position.y = (3.35 + top) / 2;
    stream.visible = valve > 0.02;
    stem.position.y = (valve - 0.5) * 0.22;
    for (const [p, r, o] of pulses) r.getPointAt((time * 0.16 + o) % 1, p.position);
    root.rotation.y = spin + (calm.matches ? 0 : Math.sin(time * 0.22) * 0.14);
    if ((shown -= dt) <= 0) { shown = 0.1; readouts(sp); }
    root.updateMatrixWorld();
    for (const t of tags) {
      t.v.copy(t.at).applyMatrix4(root.matrixWorld).project(camera);
      const half = t.el.offsetWidth / 2;
      const x = Math.min(w - half - 8, Math.max(half + 8, ((t.v.x + 1) / 2) * w));
      t.el.style.transform = `translate(${x}px,${Math.max(32, ((1 - t.v.y) / 2) * h)}px) translate(-50%,-100%)`;
    }
  }
  ui.sp.addEventListener('input', () => { ui.spv.textContent = ui.sp.value + '%'; shown = 0; });
  s.start();
}
