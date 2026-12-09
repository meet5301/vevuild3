/* VeVuild Technologies — Shared Site Logic (navigation, reveals, forms) */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (calm) root.classList.add('calm');

/* 1. Header solid backdrop + top scroll progress bar */
const wire = $('.wire');
const cross = $('.cross');
const progressEl = !calm ? document.createElement('div') : null;
if (progressEl) {
  progressEl.className = 'scroll-progress';
  progressEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progressEl);
}

const syncScrollUI = () => {
  if (wire) {
    if (cross) {
      wire.classList.toggle('solid', cross.getBoundingClientRect().bottom < 120);
    } else {
      wire.classList.toggle('solid', scrollY > 24);
    }
  }
  if (progressEl) {
    const max = document.documentElement.scrollHeight - innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    progressEl.style.transform = `scaleX(${ratio})`;
  }
};
addEventListener('scroll', syncScrollUI, { passive: true });
addEventListener('resize', syncScrollUI, { passive: true });
syncScrollUI();

/* 2. Mobile drawer navigation */
const menuBtn = $('#menuToggle');
const drawer = $('#mobileDrawer');
if (menuBtn && drawer) {
  const setOpen = open => {
    menuBtn.setAttribute('aria-expanded', String(open));
    drawer.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      const firstLink = $('a', drawer);
      if (firstLink) firstLink.focus();
    } else if (getComputedStyle(menuBtn).display !== 'none') {
      menuBtn.focus();
    }
  };

  menuBtn.addEventListener('click', () => {
    const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
    setOpen(!isOpen);
  });

  drawer.addEventListener('click', e => {
    if (e.target.closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !drawer.hidden) setOpen(false);
  });

  matchMedia('(min-width: 901px)').addEventListener('change', e => {
    if (e.matches && !drawer.hidden) setOpen(false);
  });
}

/* 3. Smooth anchor scrolling */
$$('a[href^="#"]').forEach(link => {
  link.addEventListener('click', e => {
    const href = link.getAttribute('href');
    if (!href || href === '#' || link.classList.contains('skip')) return;
    const target = $(href);
    if (!target || calm) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth' });
  });
});

/* 3b. Smooth cross-page transitions (fallback when native @view-transition isn't active) */
const hasNativeVT = 'onpagereveal' in window;
if (!calm && !hasNativeVT) {
  window.addEventListener('pageshow', () => {
    document.body.classList.remove('is-leaving');
  });

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return;

    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(() => {
      location.href = url.href;
    }, 180);
  });
}

/* 4. Scroll reveal observer with subtle grid stagger */
const reveals = $$('.reveal');
if (reveals.length) {
  if (calm || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('is-in'));
  } else {
    $$('.grid-2, .grid-3, .grid-4').forEach(grid => {
      $$('.reveal', grid).forEach((card, idx) => {
        card.style.transitionDelay = `${Math.min(idx * 65, 260)}ms`;
      });
    });

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.06 });
    reveals.forEach(el => io.observe(el));
  }
}

/* 4b. 21st.dev / ReactBits-inspired pointer spotlight tracking on cards */
if (!calm) {
  let activeSpot = null;
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const card = e.target.closest('.card, .role-card, .cta-box');
    if (!card) {
      if (activeSpot) {
        activeSpot.style.removeProperty('--mx');
        activeSpot.style.removeProperty('--my');
        activeSpot = null;
      }
      return;
    }
    if (activeSpot && activeSpot !== card) {
      activeSpot.style.removeProperty('--mx');
      activeSpot.style.removeProperty('--my');
    }
    activeSpot = card;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
    card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
  }, { passive: true });
}

/* 5. Shared form validation & submission helper (used on contact & careers) */
export const FORM_ENDPOINT = ''; // TODO: Set production form endpoint URL when backend is connected

export function initForm(formEl, options) {
  if (!formEl) return;
  const { fields, statusEl, submitBtn, successMsg, onReset } = options;

  const validateField = cfg => {
    const input = $('#' + cfg.id, formEl);
    const errEl = $('#err-' + cfg.id, formEl);
    if (!input) return '';
    const msg = cfg.validate(input);
    if (errEl) errEl.textContent = msg;
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.removeAttribute('aria-invalid');
    }
    return msg;
  };

  fields.forEach(cfg => {
    const input = $('#' + cfg.id, formEl);
    if (!input) return;
    const eventName = input.type === 'checkbox' || input.tagName === 'SELECT' || input.type === 'file' ? 'change' : 'blur';
    input.addEventListener(eventName, () => {
      if (input.value || input.type === 'checkbox') validateField(cfg);
    });
    input.addEventListener('input', () => {
      const errEl = $('#err-' + cfg.id, formEl);
      if (errEl && errEl.textContent) validateField(cfg);
    });
  });

  formEl.addEventListener('submit', async e => {
    e.preventDefault();
    const hp = $('[name="website"]', formEl);
    if (hp && hp.value.trim()) return;

    const invalidList = [];
    for (const cfg of fields) {
      const msg = validateField(cfg);
      if (msg) invalidList.push({ id: cfg.id, label: cfg.label || cfg.id, msg });
    }

    if (invalidList.length) {
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'form-status is-error';
        statusEl.textContent = `Please fix ${invalidList.length} field${invalidList.length > 1 ? 's' : ''}: ${invalidList.map(x => x.label).join(', ')}.`;
      }
      const firstInput = $('#' + invalidList[0].id, formEl);
      if (firstInput) firstInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');
    if (statusEl) {
      statusEl.hidden = false;
      statusEl.className = 'form-status';
      statusEl.textContent = 'Sending...';
    }

    try {
      if (FORM_ENDPOINT) {
        const res = await fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(formEl) });
        if (!res.ok) throw new Error('Submission failed');
      } else {
        await new Promise(r => setTimeout(r, 700));
      }

      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'form-status is-success';
        statusEl.textContent = successMsg;
      }
      formEl.reset();
      fields.forEach(cfg => {
        const input = $('#' + cfg.id, formEl);
        const errEl = $('#err-' + cfg.id, formEl);
        if (input) input.removeAttribute('aria-invalid');
        if (errEl) errEl.textContent = '';
      });
      if (onReset) onReset();
    } catch {
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'form-status is-error';
        statusEl.textContent = 'Something went wrong while sending your submission. Please try again.';
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.removeAttribute('aria-busy');
    }
  });
}
