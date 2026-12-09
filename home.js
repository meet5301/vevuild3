/* VeVuild Technologies — Home Hero 3D Scroll Ride */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const q = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nogl = q.get('nogl') === '1';
if (calm || nogl) document.documentElement.classList.add('calm');

let scene = null;
let raf = 0;
let last = 0;
let vis = true;
let jump0 = 0;
let leg = -1;

const cross = $('.cross');
const stage = $('.stage');
const gl = $('#gl');
const heroCopy = $('.hero-copy');
const stepNum = $('#stepN');
const stepBar = $('#stepB');
const legs = $$('.legs li');
const jb = $$('.jump button');

const KEYS = {
  wide: [
    [0, -2.75, -1.3, 10.2, -2.9, -3.3, -10, 32],
    [0.1, -2.6, -1.1, 10.6, -2.7, -3.5, -10, 32],
    [0.27, -5.4, 0.9, 10.5, -0.6, -6, -6, 36],
    [0.46, 1.2, 15.5, 3.2, -1.6, -20, -1.2, 40],
    [0.6, 2, 14, 8, -3, -16, -6, 40],
    [0.78, 9.5, -3.4, 9.4, -2, -2, -2, 38],
    [0.97, -2.6, 3.4, 12.6, -2, -4.4, -12, 42],
    [1, -2.6, 3.6, 12.6, -2, -4.4, -12, 42]
  ],
  tall: [
    [0, -0.2, -1.6, 13.5, -0.2, -3.4, -10, 38],
    [0.1, -0.2, -1.5, 13.8, -0.2, -3.4, -10, 38],
    [0.27, -6.6, 2.4, 14, 1, -5.4, -6, 44],
    [0.46, 0.6, 19, 3.2, -0.6, -20, -1.2, 46],
    [0.6, 1, 18, 9, -2, -16, -6, 46],
    [0.78, 10, -2.6, 12.5, -1, -3, -2, 46],
    [0.97, 1.5, 6.4, 16, 2, -3.4, -12, 48],
    [1, 1.5, 6.6, 16, 2, -3.4, -12, 48]
  ]
};

const LEGP = [0, 0.2, 0.38, 0.62, 0.9];

function progress() {
  if (calm || nogl) return jump0;
  const r = cross.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight || 1), 0, 1);
}

function ui(p) {
  const k = clamp(p / 0.06, 0, 1);
  if (heroCopy) {
    heroCopy.style.opacity = String(1 - k);
    heroCopy.style.transform = `translateY(${-k * 48}px)`;
  }
  stage.classList.toggle('past', p > 0.055);

  let i = 0;
  LEGP.forEach((v, n) => {
    if (p >= v - 0.02) i = n;
  });

  if (i !== leg) {
    leg = i;
    legs.forEach((l, n) => l.classList.toggle('on', n === i));
    jb.forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  }

  if (stepNum) stepNum.textContent = `Step ${i + 1} / 5`;
  if (stepBar) stepBar.style.transform = `scaleX(${0.15 + p * 0.85})`;
}

jb.forEach((b, i) => {
  b.addEventListener('click', () => {
    const p = [0.08, 0.24, 0.46, 0.72, 1][i];
    if (calm || nogl) {
      jump0 = p;
      ui(p);
      return;
    }
    const r = cross.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + p * (r.height - innerHeight), behavior: 'smooth' });
  });
});

function loop(t) {
  raf = 0;
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  const p = progress();
  ui(p);
  if (scene && vis && !document.hidden) {
    scene.frame(dt, p);
    raf = requestAnimationFrame(loop);
  }
}

const kick = () => {
  if (!raf && !calm && !nogl && vis && !document.hidden) {
    raf = requestAnimationFrame(loop);
  }
};

addEventListener('scroll', () => {
  ui(progress());
  kick();
}, { passive: true });

addEventListener('pointermove', e => {
  if (scene && e.pointerType !== 'touch') {
    scene.ptr(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
  }
}, { passive: true });

document.addEventListener('visibilitychange', kick);
if (cross && 'IntersectionObserver' in window) {
  new IntersectionObserver(entries => {
    vis = entries[0].isIntersecting;
    if (vis) kick();
  }).observe(cross);
}

ui(progress());

async function initScene() {
  if (calm || nogl) return;
  try {
    const saveData = navigator.connection?.saveData === true;
    const { build } = await import('./scene.js');
    const s = await build(gl, {
      small: innerWidth < 800,
      light: innerWidth < 800 || saveData,
      keys: KEYS
    });
    const fit = () => s.size(stage.clientWidth, stage.clientHeight);
    fit();
    scene = s;
    s.frame(0, progress());
    gl.classList.add('on');

    let rt;
    addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fit, 120);
    });
    gl.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      scene = null;
      gl.classList.remove('on');
    });
    kick();
  } catch (e) {
    if (q.get('debug')) console.error(e);
    gl.classList.remove('on');
  }
}

/* Defer three.js import and WebGL setup until after first paint */
if (!calm && !nogl) {
  requestAnimationFrame(() => requestAnimationFrame(initScene));
}
