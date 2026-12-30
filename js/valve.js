// Scroll-driven control valve: each step moves and highlights the part it describes.
import * as THREE from 'three';
import { stage, mat, mesh, box, cyl, bolts, calm, themed } from './kit.js';

const STEEL = new THREE.Color('#c3ccdf'), HOT = new THREE.Color();
themed(v => HOT.set(v('--hot')));

export function valve(host, steps) {
  const s = stage(host, { fov: 24, target: [0, 0.35, 0], fit: [5.6, 6.7], dir: [0.55, 0.28, 1], frame });
  const dark = mat('#3a4250', 0.5, 0.5), rod = mat('#eef2fb', 0.18, 0.9);
  const parts = {};
  const part = (name, fn) => {
    const g = new THREE.Group(), m = mat(STEEL.clone(), 0.32, 0.55);
    fn(g, m);
    s.root.add(g);
    parts[name] = { g, m, heat: 0 };
  };
  const lathe = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 72), m);

  part('body', (g, m) => {
    const b = mesh(new THREE.SphereGeometry(0.92, 56, 36), m);
    b.scale.set(1.1, 0.88, 0.92);
    g.add(b, cyl(0.62, 0.7, m, 0, 0.6, 0), cyl(0.86, 0.17, m, 0, 0.95, 0));
    bolts(g, 8, 0.73, 1.03, dark, 0.06);
    for (const d of [-1, 1]) {
      const neck = cyl(0.56, 0.7, m, d * 1.05, 0, 0), fl = cyl(0.9, 0.2, m, d * 1.45, 0, 0), bore = cyl(0.42, 0.02, dark, d * 1.56, 0, 0);
      for (const c of [neck, fl, bore]) c.rotation.z = Math.PI / 2;
      g.add(neck, fl, bore);
      bolts(g, 8, 0.73, d * 1.45, dark, 0.07, 'x');
    }
  });
  part('trim', (g, m) => {                     // stem, plug and seat ring
    const seat = mesh(new THREE.TorusGeometry(0.36, 0.09, 16, 48), m, 0, -0.42, 0);
    seat.rotation.x = Math.PI / 2;
    g.add(cyl(0.075, 2.5, rod, 0, 1.35, 0), lathe([[0, -0.5], [0.12, -0.46], [0.28, -0.2], [0.34, -0.12], [0.34, 0.12], [0.1, 0.2], [0, 0.2]], m), seat);
  });
  part('bonnet', (g, m) => {
    g.add(lathe([[0.1, 1.05], [0.86, 1.05], [0.86, 1.2], [0.42, 1.24], [0.32, 1.5], [0.32, 1.66], [0.1, 1.66]], m));
    bolts(g, 8, 0.73, 1.22, dark, 0.075);
  });
  part('yoke', (g, m) => {
    g.add(cyl(0.42, 0.12, m, 0, 1.72, 0), box(0.13, 1.1, 0.26, m, -0.4, 2.25, 0), box(0.13, 1.1, 0.26, m, 0.4, 2.25, 0), cyl(0.55, 0.12, m, 0, 2.82, 0));
    for (let i = 0; i < 6; i++) g.add(box(0.1, 0.02, 0.02, dark, -0.4, 2 + i * 0.09, 0.14));
  });
  part('travel', (g, m) => {
    g.add(box(0.62, 0.09, 0.12, m, 0, 2.22, 0.12), cyl(0.13, 0.22, m, 0, 2.22, 0));
  });
  part('positioner', (g, m) => {
    const dial = cyl(0.17, 0.05, rod, 0.86, 2.38, 0.33), gl = cyl(0.13, 0.06, dark, 0.86, 2.38, 0.335);
    dial.rotation.x = gl.rotation.x = Math.PI / 2;
    g.add(box(0.62, 0.8, 0.6, m, 0.86, 2.25, 0), dial, gl, box(0.3, 0.12, 0.03, dark, 0.86, 2.03, 0.31), cyl(0.05, 0.2, rod, 0.86, 1.76, 0));
  });
  part('actuator', (g, m) => {
    g.add(lathe([[0.1, 2.88], [0.4, 2.9], [1.22, 3.22], [1.4, 3.24], [1.4, 3.32], [0.1, 3.32]], m),
      lathe([[1.4, 3.34], [1.4, 3.42], [1.22, 3.44], [0.75, 3.85], [0.32, 3.95], [0.32, 4.1], [0, 4.1]], m));
    bolts(g, 20, 1.31, 3.33, dark, 0.045);
  });
  s.root.position.y = -1.6;

  // Offsets [x, y] and highlighted parts for each step
  const STATES = [
    { hot: ['body'], at: {} },
    { hot: ['positioner'], at: { positioner: [1.05, 0] } },
    { hot: ['trim', 'travel'], at: {}, stroke: 1 },
    { hot: ['actuator'], at: { actuator: [0, 0.55] } },
    { hot: ['trim'], scale: 0.68, at: { body: [0, -1.2], bonnet: [0, 1.15], yoke: [0, 1.55], travel: [0, 1.55], positioner: [0.9, 1.55], actuator: [0, 2.05], trim: [0, 0.5] } },
  ];
  let on = 0, stroke = 0, zoom = 1;

  function pick() {
    const line = innerHeight * (innerWidth > 900 ? 0.62 : 0.78);
    let n = 0;
    steps.forEach((el, i) => { if (el.getBoundingClientRect().top < line - (innerWidth > 900 ? innerHeight * 0.15 : 0)) n = i; });
    steps.forEach((el, i) => el.classList.toggle('on', i === n));
    on = n;
  }
  addEventListener('scroll', pick, { passive: true });
  pick();

  function frame({ dt, time, spin, root }) {
    const st = STATES[on], k = calm.matches ? 1 : 1 - Math.exp(-dt * 5);
    stroke += ((st.stroke || 0) - stroke) * k;
    zoom += ((st.scale || 1) - zoom) * k;
    const travel = calm.matches ? 0 : stroke * (Math.sin(time * 1.6) * 0.5 + 0.5) * 0.3;
    for (const [name, p] of Object.entries(parts)) {
      const [x, y] = st.at[name] || [0, 0], moves = name === 'trim' || name === 'travel';
      p.x = (p.x || 0) + (x - (p.x || 0)) * k;
      p.y = (p.y || 0) + (y - (p.y || 0)) * k;
      p.g.position.set(p.x, p.y + (moves ? travel : 0), 0);
      p.heat += ((st.hot.includes(name) ? 1 : 0) - p.heat) * k;
      p.m.color.lerpColors(STEEL, HOT, p.heat);
      p.m.metalness = 0.55 - 0.45 * p.heat;
    }
    root.scale.setScalar(zoom);
    root.position.y = -1.6 * zoom + 0.35 * (1 - zoom);
    root.rotation.y = spin + (calm.matches ? 0 : Math.sin(time * 0.3) * 0.3);
  }
  s.start();
}
