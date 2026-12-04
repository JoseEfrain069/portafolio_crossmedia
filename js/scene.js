import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as MODELS from './models.js';

// One WebGL renderer for the whole notebook. Each .model3d slot on the
// current sheet gets its own scene + camera, drawn into the slot's rectangle
// of a fixed full-window canvas (scissor rendering).
export async function initScene({ print, isFlipping }) {
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: print });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const cache = new Map();
  const tex = (url) => {
    if (!cache.has(url)) {
      cache.set(url, new Promise((resolve, reject) => loader.load(url, (t) => {
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; resolve(t);
      }, undefined, () => reject(new Error('No se pudo cargar ' + url)))));
    }
    return cache.get(url);
  };
  const ctx = { THREE, tex, print };

  const views = new Map();
  let active = [];

  function makeView(el) {
    const scene = new THREE.Scene();
    scene.environment = envTex;
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(3, 5, 4);
    const fill = new THREE.DirectionalLight(0xe4ecff, 0.45); fill.position.set(-4, 2, -3);
    scene.add(key, fill, new THREE.AmbientLight(0xffffff, 0.2));
    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
    const controls = new OrbitControls(camera, el);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.zoomSpeed = 0.6;
    controls.rotateSpeed = 0.8;
    const view = { el, scene, camera, controls, model: null, timer: 0 };
    el.classList.add('loading');
    const build = MODELS[el.dataset.model];
    view.ready = build(ctx, el).then((model) => {
      scene.add(model.object);
      const [px, py, pz] = model.camera.pos, [tx, ty, tz] = model.camera.target;
      camera.position.set(px, py, pz);
      camera.fov = model.camera.fov || 30;
      controls.target.set(tx, ty, tz);
      const d = camera.position.distanceTo(controls.target);
      controls.minDistance = d * 0.55;
      controls.maxDistance = d * 1.5;
      view.baseDist = d; view.factor = 1;
      if (model.limits) Object.assign(controls, model.limits);
      controls.autoRotate = !print && model.autoRotate !== false;
      controls.autoRotateSpeed = model.autoRotateSpeed || 1.4;
      controls.update();
      view.model = model;
      el.classList.remove('loading');
      wireUI(view);
    }).catch((err) => { console.error(err); el.classList.remove('loading'); });
    controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(view.timer); });
    controls.addEventListener('end', () => {
      clearTimeout(view.timer);
      view.timer = setTimeout(() => { controls.autoRotate = !print && view.model?.autoRotate !== false; }, 3500);
    });
    // tocar o hacer clic sin arrastrar abre el enlace (videos, invitación, presentación)
    if (el.dataset.href && !print) {
      let down = null;
      el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
      el.addEventListener('pointerup', (e) => {
        if (!down) return;
        const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
        down = null;
        if (moved < 6 && dt < 400) window.open(el.dataset.href, '_blank', 'noopener');
      });
      el.addEventListener('pointercancel', () => { down = null; });
    }
    views.set(el, view);
    return view;
  }

  function wireUI(view) {
    const ui = view.el.querySelector('.model-ui');
    if (!ui || !view.model.next) return;
    const label = ui.querySelector('[data-role="count"]');
    const refresh = () => { if (label) label.textContent = view.model.label(); };
    ui.querySelector('[data-act="next"]').addEventListener('click', () => { view.model.next(); refresh(); });
    ui.querySelector('[data-act="prev"]').addEventListener('click', () => { view.model.prev(); refresh(); });
    ui.addEventListener('pointerdown', (e) => e.stopPropagation());
    refresh();
  }

  function viewsOf(sheet) {
    return sheet ? [...sheet.querySelectorAll('.model3d')].map((el) => views.get(el) || makeView(el)) : [];
  }

  function activate(sheet) {
    active = viewsOf(sheet);
    // warm up the next sheet so its models are ready when the page turns
    const next = sheet.nextElementSibling;
    if (next?.classList.contains('sheet')) setTimeout(() => viewsOf(next), 600);
  }

  async function ready(sheet) {
    await Promise.all(viewsOf(sheet).map((v) => v.ready));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => setTimeout(r, 120));
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const pr = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(W * pr) || canvas.height !== Math.floor(H * pr)) renderer.setSize(W, H, false);
    renderer.setScissorTest(false);
    renderer.clear();
    if (isFlipping()) return;
    renderer.setScissorTest(true);
    for (const v of active) {
      if (!v.model) continue;
      const r = v.el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > H) continue;
      v.camera.aspect = r.width / r.height;
      v.camera.updateProjectionMatrix();
      const factor = Math.max(1, (v.model.camera.minAspect || 0) / v.camera.aspect);
      if (Math.abs(factor - v.factor) > 0.01) {
        const dir = v.camera.position.clone().sub(v.controls.target);
        dir.setLength(dir.length() * factor / v.factor);
        v.camera.position.copy(v.controls.target).add(dir);
        v.controls.minDistance = v.baseDist * factor * 0.55;
        v.controls.maxDistance = v.baseDist * factor * 1.5;
        v.factor = factor;
      }
      v.controls.update();
      v.model.update?.(dt);
      const y = H - r.bottom;
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setScissor(r.left, y, r.width, r.height);
      renderer.render(v.scene, v.camera);
    }
  }
  requestAnimationFrame(frame);

  return { activate, ready };
}
