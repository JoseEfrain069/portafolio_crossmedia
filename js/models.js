// Procedural product mockups. Each builder returns
// { object, camera: { pos, target, fov?, minAspect? }, autoRotate?, limits?, update?(dt), next?, prev?, label? }

/* ---------- helpers ---------- */
function roundedRect(T, w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function planarUV(geo, w, h) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  uv.needsUpdate = true;
}
function canvasTex(T, size, draw, repeat = [1, 1], srgb = false) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
}
function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function fabricTex(T, repeat) {
  return canvasTex(T, 256, (g, n) => {
    const r = rand(7);
    g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) {
      const v = 118 + ((x + y) % 4 === 0 ? 22 : -10) + r() * 24;
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2);
    }
  }, repeat);
}
function corkTex(T, repeat) {
  return canvasTex(T, 256, (g, n) => {
    const r = rand(11);
    g.fillStyle = '#b48650'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 2600; i++) {
      const d = r();
      g.fillStyle = d > .5 ? `rgba(120,80,40,${.25 + r() * .4})` : `rgba(230,190,140,${.2 + r() * .3})`;
      g.beginPath(); g.arc(r() * n, r() * n, .6 + r() * 1.8, 0, 7); g.fill();
    }
  }, repeat, true);
}
function shadow(T, w, d, opacity = .38) {
  const t = canvasTex(T, 128, (g, n) => {
    const grd = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(.55, 'rgba(0,0,0,.45)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, n, n);
  });
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = -1;
  return m;
}
function ribbon(T, curve, width, segs = 100) {
  const pos = [], uv = [], idx = [], up = new T.Vector3(0, 0, 1);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const side = new T.Vector3().crossVectors(tan, up).normalize().multiplyScalar(width / 2);
    pos.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z);
    uv.push(t, 0, t, 1);
    if (i < segs) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const metal = (T, color = 0xd5d8de, rough = .22) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: rough });

/* ---------- taza ---------- */
export async function mug({ THREE: T, tex }) {
  const t = await tex('assets/taza-a.webp');
  const g = new T.Group();
  const r = 1, h = 2.2;
  const ceramic = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .2, clearcoat: 1, clearcoatRoughness: .05 });
  g.add(new T.Mesh(new T.CylinderGeometry(r, r, h, 128, 1, true), ceramic));
  g.add(new T.Mesh(new T.CylinderGeometry(r - .08, r - .08, h, 128, 1, true),
    new T.MeshPhysicalMaterial({ color: 0xf1f1ee, roughness: .25, side: T.BackSide })));
  const rim = new T.Mesh(new T.TorusGeometry(r - .04, .04, 16, 128), ceramic);
  rim.rotation.x = Math.PI / 2; rim.position.y = h / 2; g.add(rim);
  const bottom = new T.Mesh(new T.CircleGeometry(r, 64), ceramic);
  bottom.rotation.x = Math.PI / 2; bottom.position.y = -h / 2; g.add(bottom);
  const coffee = new T.Mesh(new T.CircleGeometry(r - .08, 64), new T.MeshPhysicalMaterial({ color: 0x3a2113, roughness: .08, clearcoat: 1 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = h / 2 - .3; g.add(coffee);
  const aspect = t.image.width / t.image.height, ph = 1.25, len = aspect * ph / r;
  const print = new T.Mesh(new T.CylinderGeometry(r + .003, r + .003, ph, 128, 1, true, -len / 2, len),
    new T.MeshPhysicalMaterial({ map: t, transparent: true, roughness: .2, clearcoat: 1, clearcoatRoughness: .05 }));
  print.position.y = -.02; g.add(print);
  const handle = new T.Mesh(new T.TorusGeometry(.5, .12, 24, 64, Math.PI), ceramic);
  handle.rotation.z = -Math.PI / 2; handle.scale.set(1.15, 1, 1); handle.position.x = r - .07; g.add(handle);
  const sh = shadow(T, 3.6, 3.6); sh.position.y = -h / 2 - .001; g.add(sh);
  g.rotation.y = .15;
  return { object: g, camera: { pos: [0, 1.6, 8.2], target: [0, -.05, 0], minAspect: .9 }, autoRotateSpeed: 1.6,
    limits: { minPolarAngle: .5, maxPolarAngle: 1.75 } };
}

/* ---------- polera ---------- */
export async function tshirt({ THREE: T, tex }) {
  const t = await tex('assets/vicecity-a.webp');
  const g = new T.Group();
  const s = new T.Shape();
  s.moveTo(-.42, 1.62);
  s.quadraticCurveTo(0, 1.3, .42, 1.62);
  s.lineTo(1.0, 1.48); s.lineTo(1.8, .92); s.lineTo(1.48, .48); s.lineTo(1.02, .76);
  s.quadraticCurveTo(.97, -.3, 1.04, -1.62);
  s.quadraticCurveTo(0, -1.7, -1.04, -1.62);
  s.quadraticCurveTo(-.97, -.3, -1.02, .76);
  s.lineTo(-1.48, .48); s.lineTo(-1.8, .92); s.lineTo(-1.0, 1.48); s.lineTo(-.42, 1.62);
  const depth = .34;
  const geo = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .17, bevelSize: .12, bevelSegments: 10, curveSegments: 32 });
  geo.translate(0, 0, -depth / 2); geo.computeVertexNormals();
  const fab = fabricTex(T, [3, 3]);
  const cotton = new T.MeshStandardMaterial({ color: 0xf7f7f4, roughness: .95, bumpMap: fab, bumpScale: 1.2 });
  g.add(new T.Mesh(geo, cotton));
  const pw = 1.3, phh = pw * t.image.height / t.image.width;
  const print = new T.Mesh(new T.PlaneGeometry(pw, phh), new T.MeshStandardMaterial({
    map: t, transparent: true, roughness: .85, bumpMap: fab, bumpScale: .8, polygonOffset: true, polygonOffsetFactor: -2 }));
  print.position.set(0, .1, depth / 2 + .17 + .002); g.add(print);
  // rib collar
  const collar = new T.CatmullRomCurve3([
    new T.Vector3(-.42, 1.6, .26), new T.Vector3(-.24, 1.47, .33), new T.Vector3(0, 1.43, .34), new T.Vector3(.24, 1.47, .33),
    new T.Vector3(.42, 1.6, .26), new T.Vector3(.32, 1.66, -.2), new T.Vector3(0, 1.6, -.3), new T.Vector3(-.32, 1.66, -.2)], true);
  g.add(new T.Mesh(new T.TubeGeometry(collar, 120, .045, 10, true), new T.MeshStandardMaterial({ color: 0xebebe6, roughness: .95, bumpMap: fab, bumpScale: 1.5 })));
  // sleeve hems
  for (const sx of [-1, 1]) {
    const hem = new T.Mesh(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(sx * 1.83, .93, 0), new T.Vector3(sx * 1.5, .46, 0)), 4, .03, 6),
      new T.MeshStandardMaterial({ color: 0xe8e8e3, roughness: 1 }));
    hem.scale.z = 9; g.add(hem);
  }
  // wooden hanger
  const wood = new T.MeshStandardMaterial({ color: 0x9a6a3c, roughness: .45 });
  const bar = new T.CatmullRomCurve3([new T.Vector3(-1.1, 1.38, 0), new T.Vector3(-.5, 1.62, 0), new T.Vector3(0, 1.78, 0), new T.Vector3(.5, 1.62, 0), new T.Vector3(1.1, 1.38, 0)]);
  g.add(new T.Mesh(new T.TubeGeometry(bar, 60, .055, 12), wood));
  const hook = new T.CatmullRomCurve3([new T.Vector3(0, 1.78, 0), new T.Vector3(0, 2.05, 0), new T.Vector3(.08, 2.24, 0), new T.Vector3(.22, 2.3, 0), new T.Vector3(.33, 2.2, 0)]);
  g.add(new T.Mesh(new T.TubeGeometry(hook, 40, .022, 8), metal(T)));
  const sh = shadow(T, 3.6, 1.6, .25); sh.position.y = -2.1; g.add(sh);
  return { object: g, camera: { pos: [0, .5, 9.6], target: [0, .2, 0], minAspect: .9 }, autoRotateSpeed: 1.3 };
}

/* ---------- gorra ---------- */
export async function cap({ THREE: T, tex }) {
  const t = await tex('assets/gorra-a.webp');
  const g = new T.Group();
  const crown = new T.Group(); crown.scale.set(1, .86, 1.08); g.add(crown);
  const fab = fabricTex(T, [4, 2]);
  const white = new T.MeshStandardMaterial({ color: 0xf5f4f0, roughness: .95, bumpMap: fab, bumpScale: 1.2, side: T.DoubleSide });
  const black = new T.MeshStandardMaterial({ color: 0x15171b, roughness: .9, bumpMap: fabricTex(T, [14, 7]), bumpScale: 2, side: T.DoubleSide });
  const P = Math.PI;
  crown.add(new T.Mesh(new T.SphereGeometry(1, 72, 36, P / 2 - 1.6, 3.2, 0, P / 2), white));
  crown.add(new T.Mesh(new T.SphereGeometry(1, 72, 36, P / 2 + 1.6, 2 * P - 3.2, 0, P / 2), black));
  const logo = new T.Mesh(new T.SphereGeometry(1.006, 48, 24, P / 2 - .56, 1.12, .3, 1.05),
    new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }));
  crown.add(logo);
  const seamMat = new T.MeshStandardMaterial({ color: 0xc9c7c0, roughness: 1 });
  for (const phi of [P / 2 - .78, P / 2 + .78, P / 2 - 1.75, P / 2 + 1.75, P * 1.5]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const th = .03 + i / 24 * (P / 2 - .03); pts.push(new T.Vector3(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th)).multiplyScalar(1.004)); }
    crown.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .008, 5), phi > P ? black : seamMat));
  }
  const band = new T.Mesh(new T.TorusGeometry(1, .03, 10, 96), black); band.rotation.x = P / 2; crown.add(band);
  const button = new T.Mesh(new T.SphereGeometry(.075, 20, 12), white); button.position.y = 1; crown.add(button);
  // visor
  const vis = new T.BufferGeometry();
  {
    const A = 64, R = 10, pos = [], idx = [];
    for (let i = 0; i <= A; i++) {
      const a = -P / 2 + i / A * P, ca = Math.cos(a), sa = Math.sin(a);
      const reach = .95 * Math.pow(Math.max(ca, 0), .75);
      for (let j = 0; j <= R; j++) {
        const t = j / R;
        const x = sa * (1 + .12 * t * ca), z = ca * 1.08 * .98 + reach * t;
        const y = -.03 - .22 * t * t * ca - .06 * sa * sa * t;
        pos.push(x, y, z);
        if (i < A && j < R) { const q = i * (R + 1) + j; idx.push(q, q + 1, q + R + 1, q + 1, q + R + 2, q + R + 1); }
      }
    }
    vis.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); vis.setIndex(idx); vis.computeVertexNormals();
  }
  const visor = new T.Mesh(vis, new T.MeshStandardMaterial({ color: 0x15171b, roughness: .8, side: T.DoubleSide }));
  g.add(visor);
  const sh = shadow(T, 3.6, 3.8, .3); sh.position.y = -.42; g.add(sh);
  g.position.y = -.2;
  return { object: g, camera: { pos: [2.2, 1.9, 6.4], target: [0, .2, .3], minAspect: 1 }, autoRotateSpeed: 1.8 };
}

/* ---------- llavero ---------- */
export async function keychain({ THREE: T, tex }) {
  const t = await tex('assets/llavero.webp');
  const g = new T.Group();
  const w = 1.0, h = w * t.image.height / t.image.width;
  const shape = roundedRect(T, w, h, .1);
  const hole = new T.Path(); hole.absarc(0, h / 2 - .11, .055, 0, Math.PI * 2, true); shape.holes.push(hole);
  const geo = new T.ExtrudeGeometry(shape, { depth: .06, bevelEnabled: true, bevelThickness: .025, bevelSize: .02, bevelSegments: 4, curveSegments: 24 });
  geo.translate(0, 0, -.03); planarUV(geo, w, h);
  const plate = new T.Mesh(geo, [
    new T.MeshPhysicalMaterial({ map: t, roughness: .12, clearcoat: 1, clearcoatRoughness: .03 }),
    new T.MeshPhysicalMaterial({ color: 0xe9f1f4, roughness: .05, metalness: 0, clearcoat: 1, transparent: true, opacity: .75 })]);
  g.add(plate);
  const m = metal(T);
  const ring = new T.Mesh(new T.TorusGeometry(.2, .022, 14, 64), m);
  ring.rotation.y = Math.PI / 2; ring.position.y = h / 2 - .11 + .2 - .01; g.add(ring);
  let y = h / 2 - .11 + .4;
  for (let i = 0; i < 3; i++) {
    const link = new T.Mesh(new T.TorusGeometry(.06, .014, 10, 32), m);
    link.scale.set(1, 1.5, 1); link.position.y = y + .07; if (i % 2 === 0) link.rotation.y = Math.PI / 2;
    g.add(link); y += .14;
  }
  const big = new T.Mesh(new T.TorusGeometry(.3, .028, 16, 96), m);
  big.position.y = y + .28; big.rotation.y = .5; g.add(big);
  g.position.y = -.55;
  const sh = shadow(T, 1.8, 1.2, .25); sh.position.y = -h / 2 - .5; g.add(sh);
  return { object: g, camera: { pos: [0, .4, 5.9], target: [0, .3, 0], minAspect: .7 }, autoRotateSpeed: 2.2,
    update(dt) { g.rotation.z = Math.sin(performance.now() / 900) * .04; } };
}

/* ---------- mousepad ---------- */
export async function mousepad({ THREE: T, tex }) {
  const t = await tex('assets/mousepad.webp');
  const g = new T.Group();
  const w = 3.4, d = w * t.image.height / t.image.width, r = .2;
  const base = new T.ExtrudeGeometry(roundedRect(T, w, d, r), { depth: .05, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 16 });
  base.rotateX(-Math.PI / 2);
  g.add(new T.Mesh(base, new T.MeshStandardMaterial({ color: 0x141414, roughness: .85 })));
  const top = new T.ShapeGeometry(roundedRect(T, w, d, r), 24); planarUV(top, w, d); top.rotateX(-Math.PI / 2);
  const cloth = new T.Mesh(top, new T.MeshStandardMaterial({ map: t, roughness: .62, bumpMap: fabricTex(T, [20, 20]), bumpScale: .5 }));
  cloth.position.y = .064; g.add(cloth);
  const pts = roundedRect(T, w - .03, d - .03, r - .01).getSpacedPoints(320).map((p) => new T.Vector3(p.x, .062, -p.y));
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 640, .016, 6, true), new T.MeshStandardMaterial({ color: 0x1d1d1f, roughness: .9 })));
  // mouse
  const mouse = new T.Group();
  const shell = new T.Mesh(new T.SphereGeometry(1, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0x1a1c20, roughness: .3, clearcoat: 1 }));
  shell.scale.set(.24, .13, .4); mouse.add(shell);
  const wheel = new T.Mesh(new T.CylinderGeometry(.04, .04, .03, 20), new T.MeshStandardMaterial({ color: 0x777b83, roughness: .4 }));
  wheel.rotation.z = Math.PI / 2; wheel.position.set(0, .12, -.2); mouse.add(wheel);
  mouse.position.set(w / 2 - .35, .076, .45); mouse.rotation.y = -.25; g.add(mouse);
  const sh = shadow(T, w * 1.4, d * 1.4, .35); sh.position.y = -.002; g.add(sh);
  return { object: g, camera: { pos: [0, 4.0, 4.1], target: [0, -.1, 0], minAspect: .95 }, autoRotateSpeed: 1.1,
    limits: { maxPolarAngle: 1.35 } };
}

/* ---------- credencial ---------- */
export async function badge({ THREE: T, tex }) {
  const t = await tex('assets/credencial.webp');
  const g = new T.Group();
  const swing = new T.Group(); g.add(swing);
  const w = 1.3, h = w * t.image.height / t.image.width;
  const geo = new T.ExtrudeGeometry(roundedRect(T, w, h, .07), { depth: .02, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 12 });
  geo.translate(0, 0, -.01); planarUV(geo, w, h);
  swing.add(new T.Mesh(geo, [
    new T.MeshPhysicalMaterial({ map: t, roughness: .32, clearcoat: .7, clearcoatRoughness: .1 }),
    new T.MeshStandardMaterial({ color: 0xf2f2f0, roughness: .5 })]));
  const m = metal(T);
  const clip = new T.Mesh(new T.BoxGeometry(.24, .16, .05), m); clip.position.set(0, h / 2 + .03, 0); swing.add(clip);
  const ring = new T.Mesh(new T.TorusGeometry(.065, .014, 10, 32), m); ring.position.set(0, h / 2 + .17, 0); ring.rotation.y = Math.PI / 2; swing.add(ring);
  const strap = canvasTex(T, 512, (gc, n) => {
    gc.fillStyle = '#0b2847'; gc.fillRect(0, 0, n, n);
    gc.fillStyle = '#f0aa3b'; gc.fillRect(0, n * .08, n, n * .05); gc.fillRect(0, n * .87, n, n * .05);
    gc.fillStyle = '#fdf3df'; gc.font = `600 ${n * .42}px Inter, sans-serif`; gc.textBaseline = 'middle';
    gc.fillText('EFRAÍN · ', 8, n / 2);
  }, [1, 1], true);
  const strapMat = new T.MeshStandardMaterial({ map: strap, roughness: .8, side: T.DoubleSide });
  for (const sx of [-1, 1]) {
    const c = new T.CatmullRomCurve3([
      new T.Vector3(sx * .02, h / 2 + .22, 0), new T.Vector3(sx * .2, h / 2 + .8, -.04),
      new T.Vector3(sx * .5, h / 2 + 1.8, -.3), new T.Vector3(sx * .66, h / 2 + 3.2, -.6)]);
    const len = c.getLength();
    const mat = strapMat.clone(); mat.map = strap.clone(); mat.map.repeat.set(len / .7, 1); mat.map.needsUpdate = true;
    swing.add(new T.Mesh(ribbon(T, c, .19), mat));
  }
  swing.position.y = -.4;
  return { object: g, camera: { pos: [0, .5, 6.6], target: [0, .35, 0], minAspect: .6 }, autoRotateSpeed: 1.2,
    limits: { minPolarAngle: 1.1, maxPolarAngle: 1.9 },
    update() { swing.rotation.z = Math.sin(performance.now() / 1100) * .03; } };
}

/* ---------- posavasos ---------- */
export async function coaster({ THREE: T, tex }) {
  const t = await tex('assets/posavasos.webp');
  const g = new T.Group();
  const R = 1.3, H = .12;
  const geo = new T.CylinderGeometry(R, R, H, 96);
  // remap the top cap so the square print reads upright from the front
  const top = geo.groups[1], idx = geo.index, pos = geo.attributes.position, uv = geo.attributes.uv;
  const seen = new Set();
  for (let i = top.start; i < top.start + top.count; i++) {
    const v = idx.getX(i); if (seen.has(v)) continue; seen.add(v);
    uv.setXY(v, pos.getX(v) / (2 * R) * .94 + .5, -pos.getZ(v) / (2 * R) * .94 + .5);
  }
  uv.needsUpdate = true;
  const cork = corkTex(T, [6, 1]);
  const corkMat = new T.MeshStandardMaterial({ map: cork, roughness: .95 });
  const c = new T.Mesh(geo, [corkMat, new T.MeshPhysicalMaterial({ map: t, roughness: .35, clearcoat: .6 }), corkMat]);
  c.position.y = H / 2; g.add(c);
  // whisky glass beside it
  const prof = [[0, 0], [.6, 0], [.64, .05], [.68, 1.25], [.63, 1.25], [.59, .2], [0, .2]].map(([x, y]) => new T.Vector2(x, y));
  const glass = new T.Mesh(new T.LatheGeometry(prof, 64), new T.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0, metalness: 0, transparent: true, opacity: .28, clearcoat: 1, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false }));
  const drink = new T.Mesh(new T.CylinderGeometry(.585, .59, .55, 48), new T.MeshPhysicalMaterial({ color: 0xb4621f, roughness: .05, transparent: true, opacity: .82, clearcoat: 1 }));
  drink.position.y = .2 + .275;
  const cup = new T.Group(); cup.add(drink, glass); cup.position.set(1.15, 0, -1.75); cup.scale.setScalar(.85); g.add(cup);
  const sh = shadow(T, 4.6, 3.6, .35); sh.position.set(.5, -.002, -.2); g.add(sh);
  return { object: g, camera: { pos: [0, 3.9, 4.6], target: [.3, .2, -.45], minAspect: .85 }, autoRotateSpeed: 1.2,
    limits: { maxPolarAngle: 1.3 } };
}

/* ---------- valla ---------- */
export async function billboard({ THREE: T, tex }) {
  const t = await tex('assets/letrero.webp');
  const g = new T.Group();
  const w = 3.4, h = w * t.image.height / t.image.width, cy = .9;
  const frameMat = new T.MeshStandardMaterial({ color: 0x2a2e35, metalness: .6, roughness: .45 });
  const frame = new T.Mesh(new T.BoxGeometry(w + .2, h + .2, .16), frameMat); frame.position.y = cy; g.add(frame);
  const poster = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .28 }));
  poster.position.set(0, cy, .081); g.add(poster);
  const post = new T.CylinderGeometry(.085, .1, 1.8, 20);
  for (const x of [-1, 1]) { const p = new T.Mesh(post, frameMat); p.position.set(x * 1.0, cy - h / 2 - .9, -.02); g.add(p); }
  const walk = new T.Mesh(new T.BoxGeometry(w + .3, .04, .42), new T.MeshStandardMaterial({ color: 0x3b4048, metalness: .5, roughness: .6 }));
  walk.position.set(0, cy - h / 2 - .14, .22); g.add(walk);
  for (const x of [-1.1, 0, 1.1]) {
    const arm = new T.Mesh(new T.CylinderGeometry(.02, .02, .55, 8), frameMat);
    arm.rotation.x = Math.PI / 2; arm.position.set(x, cy + h / 2 + .12, .3); g.add(arm);
    const head = new T.Mesh(new T.BoxGeometry(.26, .07, .14), new T.MeshStandardMaterial({ color: 0x22262c, emissive: 0xffe2a8, emissiveIntensity: .6 }));
    head.position.set(x, cy + h / 2 + .1, .58); head.rotation.x = .5; g.add(head);
    const beam = new T.Mesh(new T.ConeGeometry(.75, 1.6, 24, 1, true), new T.MeshBasicMaterial({ color: 0xffe7b8, transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    beam.position.set(x, cy + h / 2 - .55, .38); beam.rotation.x = -.35; g.add(beam);
  }
  const sh = shadow(T, 4.8, 2, .35); sh.position.y = cy - h / 2 - 1.8; g.add(sh);
  g.rotation.y = -.3;
  return { object: g, camera: { pos: [0, .5, 8.4], target: [0, .35, 0], minAspect: 1.2 }, autoRotateSpeed: .9,
    limits: { minPolarAngle: 1.0, maxPolarAngle: 1.75 } };
}

/* ---------- manual anillado ---------- */
export async function notebook({ THREE: T, tex }) {
  const first = await tex('assets/manual-01.webp');
  const g = new T.Group();
  const book = new T.Group(); g.add(book);
  const w = 1.6, h = w * first.image.height / first.image.width, P = Math.PI;
  const navy = new T.MeshStandardMaterial({ color: 0x0b2847, roughness: .55 });
  const paper = new T.MeshStandardMaterial({ color: 0xf7f6f0, roughness: .9 });
  const back = new T.Mesh(new T.BoxGeometry(w, h, .03), navy); back.position.z = -.085; book.add(back);
  const block = new T.Mesh(new T.BoxGeometry(w - .04, h - .05, .08), paper); block.position.set(.01, 0, -.03); book.add(block);

  const leaves = [];
  // cover
  const coverPivot = new T.Group(); coverPivot.position.set(-w / 2, 0, .075);
  const coverMesh = new T.Mesh(new T.BoxGeometry(w, h, .028), [navy, navy, navy, navy,
    new T.MeshPhysicalMaterial({ map: first, roughness: .4, clearcoat: .6, clearcoatRoughness: .2 }), navy]);
  coverMesh.position.x = w / 2; coverPivot.add(coverMesh); book.add(coverPivot);
  leaves.push({ pivot: coverPivot, z0: .075, z1: .0, ry: 0, target: 0, zt: .075 });
  // pages = slides 2..21
  const pw = w - .05, ph = h - .06;
  for (let k = 1; k <= 20; k++) {
    const pivot = new T.Group();
    const z0 = .012 + (20 - k) * .0024;
    pivot.position.set(-w / 2, 0, z0);
    const frontMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .85 });
    const front = new T.Mesh(new T.PlaneGeometry(pw, ph), frontMat); front.position.x = pw / 2 + .03;
    const backPage = new T.Mesh(new T.PlaneGeometry(pw, ph), paper); backPage.position.x = pw / 2 + .03; backPage.rotation.y = P;
    pivot.add(front, backPage); book.add(pivot);
    leaves.push({ pivot, z0, z1: .03 + k * .0024, ry: 0, target: 0, zt: z0, mat: frontMat, slide: k + 1, loaded: false });
  }
  const ensure = (upto) => {
    for (const L of leaves) if (L.mat && !L.loaded && L.slide <= upto) {
      L.loaded = true;
      tex(`assets/manual-${String(L.slide).padStart(2, '0')}.webp`).then((tx) => { L.mat.map = tx; L.mat.needsUpdate = true; });
    }
  };
  ensure(4);
  // spiral
  const m = metal(T, 0xcfd3da, .25);
  const n = 15;
  for (let i = 0; i < n; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(.075, .011, 8, 28), m);
    ring.rotation.x = P / 2; ring.position.set(-w / 2 + .01, -h / 2 + .12 + i * (h - .24) / (n - 1), 0); book.add(ring);
  }
  const sh = shadow(T, w * 1.5, 1.2, .25); sh.position.set(0, -h / 2 - .2, 0); g.add(sh);
  let opened = 0;
  const set = () => {
    leaves.forEach((L, i) => { const f = i < opened; L.target = f ? -P * .985 : 0; L.zt = f ? L.z1 : L.z0; });
    ensure(opened + 4);
  };
  g.rotation.y = .18;
  return {
    object: g, autoRotate: false,
    camera: { pos: [.1, .25, 5.3], target: [0, -.12, 0], minAspect: 1.25 },
    limits: { minAzimuthAngle: -.7, maxAzimuthAngle: .7, minPolarAngle: 1.1, maxPolarAngle: 2.0 },
    update(dt) {
      const k = Math.min(1, dt * 5);
      for (const L of leaves) {
        L.ry += (L.target - L.ry) * k;
        L.pivot.rotation.y = L.ry;
        L.pivot.position.z += (L.zt - L.pivot.position.z) * k;
      }
      const bx = opened > 0 ? w / 2 : 0;
      book.position.x += (bx - book.position.x) * k;
      sh.scale.x += ((opened > 0 ? 2.1 : 1) - sh.scale.x) * k;
    },
    next() { opened = opened < leaves.length ? opened + 1 : 0; set(); },
    prev() { if (opened > 0) { opened--; set(); } },
    label() { return opened === 0 ? 'tapa' : `${opened + 1} / 21`; },
  };
}

/* ---------- dispositivos con video (miniatura + botón de play) ---------- */
async function screenTex(T, tex, url, { play = true, W = 1280, H = 720 } = {}) {
  const t = await tex(url);
  const im = t.image;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const s = Math.max(W / im.width, H / im.height);
  g.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s);
  if (!play) { const out = new T.CanvasTexture(c); out.colorSpace = T.SRGBColorSpace; out.anisotropy = 8; return out; }
  const v = g.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, H * .9);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  // botón de play
  g.beginPath(); g.arc(W / 2, H / 2, 74, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill();
  g.beginPath(); g.moveTo(W / 2 - 22, H / 2 - 36); g.lineTo(W / 2 + 40, H / 2); g.lineTo(W / 2 - 22, H / 2 + 36); g.closePath();
  g.fillStyle = '#e0533d'; g.fill();
  // barra de progreso
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(40, H - 34, W - 80, 6);
  g.fillStyle = '#e0533d'; g.fillRect(40, H - 34, (W - 80) * .32, 6);
  g.beginPath(); g.arc(40 + (W - 80) * .32, H - 31, 11, 0, Math.PI * 2); g.fill();
  const out = new T.CanvasTexture(c); out.colorSpace = T.SRGBColorSpace; out.anisotropy = 8;
  return out;
}
const screenMat = (T, map) => new T.MeshBasicMaterial({ map, toneMapped: false });
const glass = (T) => new T.MeshPhysicalMaterial({ color: 0x000000, roughness: .05, metalness: 0, transparent: true, opacity: .12, clearcoat: 1 });
function roundedSlab(T, w, h, r, depth, mat) {
  const geo = new T.ExtrudeGeometry(roundedRect(T, w, h, r), { depth, bevelEnabled: true, bevelThickness: depth * .25, bevelSize: Math.min(r * .3, .03), bevelSegments: 4, curveSegments: 16 });
  geo.translate(0, 0, -depth / 2);
  return new T.Mesh(geo, mat);
}
function sway(base, amp = .22, speed = .5) {
  let t = 0;
  return (g, dt) => { t += dt * speed; g.rotation.y = base + Math.sin(t) * amp; };
}
const deviceLimits = { minAzimuthAngle: -.7, maxAzimuthAngle: .7, minPolarAngle: 1.05, maxPolarAngle: 1.85 };

export async function laptop({ THREE: T, tex }, el) {
  const map = await screenTex(T, tex, el.dataset.img, { play: el.dataset.play !== 'no' });
  const g = new T.Group();
  const alu = new T.MeshStandardMaterial({ color: 0xc9cdd3, metalness: .7, roughness: .32 });
  const dark = new T.MeshStandardMaterial({ color: 0x1b1e23, roughness: .6 });
  const W = 3.4, D = 2.2;
  const base = roundedSlab(T, W, D, .14, .08, alu); base.rotation.x = -Math.PI / 2; base.position.y = .04; g.add(base);
  const kb = new T.Mesh(new T.PlaneGeometry(W * .82, D * .42), dark); kb.rotation.x = -Math.PI / 2; kb.position.set(0, .095, -.25); g.add(kb);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 13; k++) {
    const key = new T.Mesh(new T.BoxGeometry(.17, .02, .14), new T.MeshStandardMaterial({ color: 0x2a2e35, roughness: .5 }));
    key.position.set(-1.27 + k * .212, .1, -.62 + r * .18); g.add(key);
  }
  const pad = new T.Mesh(new T.PlaneGeometry(1.1, .62), new T.MeshStandardMaterial({ color: 0xb9bdc4, metalness: .6, roughness: .25 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, .096, .62); g.add(pad);
  const lid = new T.Group(); lid.position.set(0, .09, -D / 2 + .04); lid.rotation.x = -.22; g.add(lid);
  const LH = 2.15;
  const shell = roundedSlab(T, W, LH, .14, .06, alu); shell.position.set(0, LH / 2, -.04); lid.add(shell);
  const bezel = new T.Mesh(new T.PlaneGeometry(W - .08, LH - .08), new T.MeshStandardMaterial({ color: 0x0c0d10, roughness: .3 }));
  bezel.position.set(0, LH / 2, .005); lid.add(bezel);
  const sw = W - .3, sh = sw * 9 / 16;
  const screen = new T.Mesh(new T.PlaneGeometry(sw, sh), screenMat(T, map)); screen.position.set(0, LH / 2 + .02, .008); lid.add(screen);
  const gl = new T.Mesh(new T.PlaneGeometry(sw, sh), glass(T)); gl.position.set(0, LH / 2 + .02, .01); lid.add(gl);
  const s = shadow(T, 5.2, 3.4, .32); s.position.y = .001; g.add(s);
  const sw8 = sway(-.12);
  return { object: g, autoRotate: false, camera: { pos: [0, 2.1, 6.6], target: [0, .95, 0], minAspect: 1.15 }, limits: deviceLimits,
    update(dt) { sw8(g, dt); } };
}

async function handheld(T, tex, el, { W, H, R, sw, deep, color, ratio = 9 / 16 }) {
  const tall = ratio > 1;
  const map = await screenTex(T, tex, el.dataset.img, { play: el.dataset.play !== 'no', W: tall ? 720 : 1280, H: tall ? Math.round(720 * ratio) : 720 });
  const g = new T.Group(); const dev = new T.Group(); g.add(dev);
  const body = roundedSlab(T, W, H, R, deep, new T.MeshStandardMaterial({ color, metalness: .55, roughness: .3 }));
  dev.add(body);
  const front = new T.Mesh(new T.ShapeGeometry(roundedRect(T, W - .04, H - .04, R * .9), 16), new T.MeshStandardMaterial({ color: 0x050608, roughness: .15 }));
  front.position.z = deep / 2 + deep * .25 + .002; dev.add(front);
  const sh = sw * ratio;
  const screen = new T.Mesh(new T.PlaneGeometry(sw, sh), screenMat(T, map)); screen.position.z = front.position.z + .003; dev.add(screen);
  const gl = new T.Mesh(new T.PlaneGeometry(sw, sh), glass(T)); gl.position.z = screen.position.z + .002; dev.add(gl);
  const cam = new T.Mesh(new T.CircleGeometry(.035, 24), new T.MeshStandardMaterial({ color: 0x15171c, roughness: .2 }));
  if (tall) cam.position.set(0, H / 2 - .09, front.position.z + .003); else cam.position.set(-W / 2 + .1, 0, front.position.z + .003);
  dev.add(cam);
  dev.rotation.x = -.12;
  const s = shadow(T, W * 1.3, .9, .22); s.position.set(0, -H / 2 - .3, -.2); g.add(s);
  return { g, dev };
}
export async function phone({ THREE: T, tex }, el) {
  const { g } = await handheld(T, tex, el, { W: 3.3, H: 1.6, R: .26, sw: 2.92, deep: .1, color: 0x2b2f38 });
  const sw8 = sway(.14, .2);
  return { object: g, autoRotate: false, camera: { pos: [0, .5, 5.6], target: [0, -.05, 0], minAspect: 1.3 }, limits: deviceLimits,
    update(dt) { sw8(g, dt); } };
}
// celular vertical para mostrar webs en su versión móvil
export async function phoneTall({ THREE: T, tex }, el) {
  const { g } = await handheld(T, tex, el, { W: 1.62, H: 3.3, R: .24, sw: 1.48, deep: .1, color: 0x2b2f38, ratio: 2.08 });
  const sw8 = sway(.16, .22);
  return { object: g, autoRotate: false, camera: { pos: [0, .3, 8.2], target: [0, -.12, 0] }, limits: deviceLimits,
    update(dt) { sw8(g, dt); } };
}
export async function tablet({ THREE: T, tex }, el) {
  const { g } = await handheld(T, tex, el, { W: 3.6, H: 2.45, R: .2, sw: 3.3, deep: .08, color: 0xbfc4cb });
  const sw8 = sway(-.14, .2);
  return { object: g, autoRotate: false, camera: { pos: [0, .5, 6.4], target: [0, -.1, 0], minAspect: 1.2 }, limits: deviceLimits,
    update(dt) { sw8(g, dt); } };
}
export async function tv({ THREE: T, tex }, el) {
  const map = await screenTex(T, tex, el.dataset.img);
  const g = new T.Group();
  const black = new T.MeshStandardMaterial({ color: 0x14161a, metalness: .4, roughness: .35 });
  const W = 3.9, H = W * 9 / 16 + .16;
  const panel = roundedSlab(T, W, H, .05, .08, black); panel.position.y = 1.55; g.add(panel);
  const sw = W - .14, sh = sw * 9 / 16;
  const screen = new T.Mesh(new T.PlaneGeometry(sw, sh), screenMat(T, map)); screen.position.set(0, 1.55, .065); g.add(screen);
  const gl = new T.Mesh(new T.PlaneGeometry(sw, sh), glass(T)); gl.position.set(0, 1.55, .068); g.add(gl);
  const neck = new T.Mesh(new T.BoxGeometry(.18, .5, .1), black); neck.position.set(0, .3, -.05); g.add(neck);
  const foot = new T.Mesh(new T.CylinderGeometry(.75, .8, .05, 48), black); foot.scale.z = .45; foot.position.y = .025; g.add(foot);
  const s = shadow(T, 4.6, 2.2, .3); s.position.y = .001; g.add(s);
  const sw8 = sway(.12, .2);
  return { object: g, autoRotate: false, camera: { pos: [0, 1.75, 7.2], target: [0, 1.3, 0], minAspect: 1.3 }, limits: deviceLimits,
    update(dt) { sw8(g, dt); } };
}
