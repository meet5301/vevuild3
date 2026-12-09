/* VeVuild Technologies — Home Hero 3D Sector Network Ride */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const q = new URLSearchParams(location.search);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nogl = q.get('nogl') === '1';
if (calm || nogl) document.documentElement.classList.add('calm');

/* Desktop-only 1-second VeVuild intro splash */
const splash = $('#introSplash');
if (splash) {
  if (calm || innerWidth < 901) {
    splash.remove();
  } else {
    setTimeout(() => {
      splash.classList.add('is-done');
      setTimeout(() => splash.remove(), 450);
    }, 950);
  }
}

let scene = null;
let raf = 0;
let last = 0;
let vis = true;
let jump0 = 0;
let leg = -1;
let lastUiP = -1;

const cross = $('.cross');
const stage = $('.stage');
const gl = $('#gl');
const heroCopy = $('.hero-copy');
const stepNum = $('#stepN');
const stepBar = $('#stepB');
const legs = $$('.legs li');
const jb = $$('.jump button');

const LEGP = [0, 0.26, 0.47, 0.68, 0.89];

function progress() {
  if (calm || nogl) return jump0;
  const r = cross.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight || 1), 0, 1);
}

function ui(p) {
  if (Math.abs(p - lastUiP) < 0.0004) return;
  lastUiP = p;

  const k = clamp(p / 0.06, 0, 1);
  if (heroCopy) {
    heroCopy.style.opacity = String(1 - k);
    heroCopy.style.transform = `translateY(${-k * 48}px)`;
  }
  stage.classList.toggle('past', p > 0.055);

  let i = 0;
  LEGP.forEach((v, n) => {
    if (p >= v) i = n;
  });

  if (i !== leg) {
    leg = i;
    legs.forEach((l, n) => l.classList.toggle('on', n === i));
    jb.forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    if (stepNum) stepNum.textContent = `Step ${i + 1} / 5`;
  }

  if (stepBar) stepBar.style.transform = `scaleX(${0.15 + p * 0.85})`;
}

jb.forEach((b, i) => {
  b.addEventListener('click', () => {
    const p = [0.16, 0.36, 0.58, 0.78, 1][i];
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
    const { build } = await import('./scene.js?v=7');
    const s = await build(gl, {
      small: innerWidth < 800,
      light: innerWidth < 800 || saveData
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

/* Import three.js and build scene immediately after first paint */
if (!calm && !nogl) {
  requestAnimationFrame(initScene);
}
