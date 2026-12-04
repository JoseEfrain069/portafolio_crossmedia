import { initScene } from './scene.js';

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const PRINT = params.has('print');
if (PRINT) root.classList.add('print');
// en el PDF, ?print&url=usuario.github.io/portafolio muestra la dirección de la versión 3D
const webUrl = params.get('url');
if (PRINT && webUrl) { const p = document.querySelector('.web3d'); if (p) { p.querySelector('b').textContent = webUrl; p.hidden = false; } }

const book = document.getElementById('book');
const sheets = [...book.querySelectorAll('.sheet')];
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const counter = document.getElementById('counter');
const tabsNav = document.getElementById('tabs');
const N = sheets.length;
let current = 0;
let flipping = false;
let flipTimer = 0;

/* ---------- sizing ---------- */
function layout() {
  const vw = innerWidth, vh = innerHeight;
  let pw, ph, portrait;
  if (PRINT) {
    pw = vw; ph = vh; portrait = vw < vh;
  } else {
    portrait = vw < 760 && vh > vw;
    const availW = vw - 32 - (portrait ? 0 : 70);
    const availH = vh - 28 - 80;
    const ratio = portrait ? 0.64 : 11 / 8.5;
    pw = Math.min(availW, availH * ratio, 1320);
    ph = pw / ratio;
  }
  root.classList.toggle('portrait', portrait);
  root.style.setProperty('--pw', pw + 'px');
  root.style.setProperty('--ph', ph + 'px');
  root.style.setProperty('--u', (portrait ? pw / 80 : pw / 100) + 'px');
}
addEventListener('resize', layout);
layout();

/* ---------- tabs ---------- */
const TAB_NAMES = { inicio: 'Inicio', sajama: 'Sajama', redes: 'Publicidad', merch: 'Merch', corp: 'Credencial', web: 'Web', video: 'Video', contacto: 'Contacto' };
const tabFirst = {};
sheets.forEach((s, i) => { const t = s.dataset.tab; if (!(t in tabFirst)) tabFirst[t] = i; });
for (const [t, i] of Object.entries(tabFirst)) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = TAB_NAMES[t] || t; b.dataset.tab = t;
  b.style.setProperty('--c', `var(--tab-${t})`);
  b.addEventListener('click', () => go(i));
  tabsNav.append(b);
}

/* ---------- navigation ---------- */
function apply(animate = true) {
  sheets.forEach((s, i) => {
    s.classList.toggle('flipped', i < current);
    s.classList.toggle('current', i === current);
    s.classList.toggle('below', i > current + 1);
    s.style.zIndex = String(N - i);
    s.setAttribute('aria-hidden', i === current ? 'false' : 'true');
    s.inert = i !== current;
  });
  counter.textContent = `${current + 1} / ${N}`;
  prevBtn.disabled = current === 0;
  nextBtn.disabled = current === N - 1;
  const tab = sheets[current].dataset.tab;
  for (const b of tabsNav.children) b.setAttribute('aria-current', String(b.dataset.tab === tab));
  const hash = current === 0 ? '' : `#pagina-${current + 1}`;
  if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname + location.search);
  flipping = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  clearTimeout(flipTimer);
  flipTimer = setTimeout(() => { flipping = false; }, flipping ? 900 : 0);
  scene?.activate(sheets[current]);
}
function go(i) {
  i = Math.max(0, Math.min(N - 1, i));
  if (i === current) return;
  // flip intermediate pages quickly by stepping
  current = i;
  apply(true);
}
prevBtn.addEventListener('click', () => go(current - 1));
nextBtn.addEventListener('click', () => go(current + 1));
addEventListener('keydown', (e) => {
  if (e.target.closest('input,textarea')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { go(current + 1); e.preventDefault(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { go(current - 1); e.preventDefault(); }
  if (e.key === 'Home') go(0);
  if (e.key === 'End') go(N - 1);
});
book.addEventListener('click', (e) => {
  const a = e.target.closest('[data-go]');
  if (a) { e.preventDefault(); go(Number(a.dataset.go)); }
});
// swipe (ignored when the gesture starts on a 3D model)
let sx = 0, sy = 0, st = 0, swiping = false;
book.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.model3d, button, a')) return;
  swiping = true; sx = e.clientX; sy = e.clientY; st = performance.now();
});
addEventListener('pointerup', (e) => {
  if (!swiping) return; swiping = false;
  const dx = e.clientX - sx, dy = e.clientY - sy;
  if (performance.now() - st > 800) return;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1));
  else if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx)) go(current + (dy < 0 ? 1 : -1));
});
function fromHash() {
  const m = location.hash.match(/^#pagina-(\d+)$/);
  return m ? Math.max(0, Math.min(N - 1, Number(m[1]) - 1)) : 0;
}
addEventListener('hashchange', () => go(fromHash()));

/* ---------- 3D ---------- */
let scene = null;
current = fromHash();
apply(false);
try {
  scene = await initScene({ print: PRINT, isFlipping: () => flipping });
  scene.activate(sheets[current]);
} catch (err) {
  console.error(err);
  document.querySelectorAll('.model3d').forEach((el) => { el.classList.remove('loading'); el.dataset.error = '1'; });
}
document.getElementById('loading').classList.add('done');

// for the PDF export script
window.__goto = async (i) => { current = i; apply(false); await scene?.ready(sheets[i]); };
window.__count = N;
