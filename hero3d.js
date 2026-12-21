// 3D-модель PDC-долота для первого экрана. Собрана из примитивов Three.js, без внешних моделей.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function initHero(box) {
  const W = () => box.clientWidth, H = () => box.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(W(), H());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  box.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const cam = new THREE.PerspectiveCamera(30, W() / H(), 0.1, 100);
  cam.position.set(0, 0.05, 8.8);

  // свет: холодный ключевой и оранжевый контровой в цвет логотипа
  const key = new THREE.DirectionalLight(0xdfe8ff, 2.2); key.position.set(-4, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff6a2a, 2.4); rim.position.set(5, -2, -3); scene.add(rim);
  const fill = new THREE.PointLight(0xffffff, 3, 12); fill.position.set(2.5, -2.5, 3); scene.add(fill);

  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3ae, metalness: 1, roughness: 0.32 });
  const matrix = new THREE.MeshStandardMaterial({ color: 0x2b3240, metalness: 0.7, roughness: 0.55 });
  const carbide = new THREE.MeshStandardMaterial({ color: 0x5d6570, metalness: 0.9, roughness: 0.35 });
  const diamond = new THREE.MeshStandardMaterial({ color: 0xe9edf2, metalness: 1, roughness: 0.08 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x07090d, metalness: 0.3, roughness: 0.8 });
  const brand = new THREE.MeshStandardMaterial({ color: 0xdd5b22, metalness: 0.5, roughness: 0.4, emissive: 0x000000 });

  const bit = new THREE.Group();

  // корпус: профиль вращения (торец, калибрующая часть, шейка, хвостовик)
  const crown = [[0.1, -0.55], [0.35, -0.52], [0.7, -0.38], [0.92, -0.15], [1.0, 0.1], [1.0, 0.55]];
  const prof = [[0, -0.56], ...crown, [0.84, 0.78], [0.78, 1.45], [0.66, 1.62], [0.6, 1.7], [0.6, 2.75], [0.5, 2.82], [0, 2.82]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  bit.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 96), steel));

  // резьба хвостовика и фирменное кольцо
  for (let i = 0; i < 9; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.028, 8, 64), steel);
    t.rotation.x = Math.PI / 2; t.position.y = 1.85 + i * 0.1; bit.add(t);
  }
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.035, 12, 96), brand);
  band.rotation.x = Math.PI / 2; band.position.y = 1.1; bit.add(band);

  // кривая торца со смещением наружу: по ней идут лопасти и резцы
  const curve = [];
  for (let i = 0; i < crown.length - 1; i++) for (let s = 0; s < 8; s++) {
    const a = crown[i], b = crown[i + 1], k = s / 8;
    curve.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  }
  curve.push(crown[crown.length - 1]);
  const off = (d) => curve.map((p, i) => {
    const q = curve[Math.min(i + 1, curve.length - 1)], o = curve[Math.max(i - 1, 0)];
    let tx = q[0] - o[0], ty = q[1] - o[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    return [p[0] + ty * d, p[1] - tx * d];
  });
  const outer = off(0.16), inner = off(-0.04);

  function blade(angle, startR) {
    const g = new THREE.Group();
    const i0 = curve.findIndex(p => p[0] >= startR);
    const o = outer.slice(i0), n = inner.slice(i0).reverse();
    const sh = new THREE.Shape();
    sh.moveTo(o[0][0], o[0][1]); o.forEach(p => sh.lineTo(p[0], p[1])); n.forEach(p => sh.lineTo(p[0], p[1]));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.17, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -0.085);
    g.add(new THREE.Mesh(geo, matrix));
    // резцы PDC вдоль кромки
    const edge = off(0.12).slice(i0);
    const n2 = Math.max(4, Math.round(edge.length / 6));
    for (let k = 0; k < n2; k++) {
      const p = edge[Math.round(k * (edge.length - 1) / (n2 - 1))];
      const c = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 24), carbide);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.022, 24), diamond);
      face.position.y = 0.06; c.add(body, face);
      c.rotation.x = Math.PI / 2; c.position.set(p[0], p[1], 0.1);
      g.add(c);
    }
    g.rotation.y = angle;
    return g;
  }
  for (let i = 0; i < 6; i++) bit.add(blade(i * Math.PI / 3, i % 2 ? 0.42 : 0.1));

  // промывочные насадки между лопастями
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + Math.PI / 6, r = 0.55;
    const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 20), dark);
    const y = -0.45 + r * r * 0.25;
    nz.position.set(Math.cos(a) * r, y - 0.02, Math.sin(a) * r);
    nz.rotation.z = Math.cos(a) * 0.3; nz.rotation.x = -Math.sin(a) * 0.3;
    bit.add(nz);
  }

  bit.position.y = -0.9;
  const holder = new THREE.Group(); holder.add(bit);
  holder.rotation.set(-1.0, 0, -0.35);
  scene.add(holder);

  // взаимодействие: поворот за курсором и наклон при прокрутке
  let mx = 0, my = 0, tx = 0, ty = 0, sc = 0;
  box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  box.addEventListener('pointerleave', () => { mx = my = 0; });
  addEventListener('scroll', () => { sc = Math.min(scrollY / (innerHeight * 1.2), 1); }, { passive: true });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ro = new ResizeObserver(() => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); });
  ro.observe(box);

  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(box);

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime(), dt = Math.min(clock.getDelta(), 0.05);
    tx += (mx - tx) * 0.05; ty += (my - ty) * 0.05;
    bit.rotation.y = 0.6 + sc * Math.PI * 1.2;
    holder.rotation.x = -1.0 + ty * 0.35 + sc * 0.5;
    holder.rotation.z = -0.35 + tx * 0.4;
    holder.position.y = sc * 0.4;
    renderer.render(scene, cam);
  }
  frame();
  box.classList.add('ready');
  return { bit, renderer };
}
