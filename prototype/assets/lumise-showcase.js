const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('[data-showcase-hero]');
const copies = [...hero.querySelectorAll('[data-hero-copy]')];
const visuals = [...hero.querySelectorAll('[data-hero-visual]')];
const dots = [...hero.querySelectorAll('[data-hero-dot]')];
const controls = hero.querySelector('[data-hero-controls]');
const heroStatus = hero.querySelector('[data-hero-status]');
let selected = 0;
const textExitMs = 160;
const dissolveMs = 780;
let transition = [];
let queuedSlide;
let touchStart;

function finishTransition() {
  for (const animation of transition) animation.cancel();
  transition = [];
  for (const visual of visuals) visual.removeAttribute('data-previous');
  for (const copy of copies) copy.removeAttribute('data-leaving');
  const queued = queuedSlide;
  queuedSlide = undefined;
  if (queued !== undefined) showSlide(queued);
}

function showSlide(target) {
  const next = (target + copies.length) % copies.length;
  if (transition.length) {
    queuedSlide = next;
    return;
  }
  queuedSlide = undefined;
  if (next === selected) return;

  const previous = selected;
  const outgoing = visuals[previous];
  for (const [index, visual] of visuals.entries()) {
    const current = index === next;
    copies[index].toggleAttribute('data-current', current);
    copies[index].removeAttribute('data-leaving');
    copies[index].inert = !current;
    visual.toggleAttribute('data-current', current);
    visual.removeAttribute('data-previous');
    visual.inert = !current;
    dots[index].setAttribute('aria-pressed', String(current));
  }

  selected = next;
  heroStatus.textContent = dots[next].getAttribute('aria-label');

  if (reducedMotion.matches) return;

  const leavingCopy = copies[previous];
  leavingCopy.setAttribute('data-leaving', '');
  outgoing.setAttribute('data-previous', '');
  // Keep the outgoing photo above an opaque incoming layer throughout the dissolve.
  const dissolve = outgoing.animate([{ opacity: 1 }, { opacity: 0 }],
    { duration: dissolveMs, easing: 'ease-in-out', fill: 'forwards' });
  transition = [
    dissolve,
    leavingCopy.animate([{ opacity: 1 }, { opacity: 0 }],
      { duration: textExitMs, easing: 'ease-out', fill: 'forwards' })
  ];
  dissolve.finished.then(finishTransition, () => {});
}

const toggle = controls.querySelector('[data-hero-toggle]');
let stopped = reducedMotion.matches;
let touching = false;

function syncPlayback() {
  const paused = stopped || touching || document.hidden || hero.matches(':has(:focus-visible)');
  controls.toggleAttribute('data-paused', paused);
  toggle.toggleAttribute('data-stopped', stopped);
  toggle.setAttribute('aria-label', stopped ? 'Play slideshow' : 'Pause slideshow');
  heroStatus.setAttribute('aria-live', paused ? 'polite' : 'off');
}

toggle.addEventListener('click', () => {
  stopped = !stopped;
  syncPlayback();
});
reducedMotion.addEventListener('change', () => {
  stopped = reducedMotion.matches;
  if (stopped && transition.length) finishTransition();
  syncPlayback();
});
for (const type of ['touchstart', 'touchend', 'touchcancel']) {
  hero.addEventListener(type, event => {
    touching = event.touches.length > 0;
    syncPlayback();
  }, { passive: true });
}
hero.addEventListener('focusin', syncPlayback);
hero.addEventListener('focusout', () => queueMicrotask(syncPlayback));
document.addEventListener('visibilitychange', syncPlayback);
controls.addEventListener('animationend', event => {
  if (event.animationName === 'lm-slide-progress' && dots[selected].contains(event.target)) {
    showSlide(selected + 1);
  }
});
syncPlayback();
controls.hidden = false;
for (const [selector, direction] of [['[data-hero-prev]', -1], ['[data-hero-next]', 1]]) {
  const button = controls.querySelector(selector);
  button.addEventListener('click', () => showSlide((queuedSlide ?? selected) + direction));
  button.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && event.isPrimary) button.setAttribute('data-hero-touch-pressed', '');
  });
  button.addEventListener('lostpointercapture', () => button.removeAttribute('data-hero-touch-pressed'));
}
for (const [index, dot] of dots.entries()) {
  dot.addEventListener('click', () => showSlide(index));
}
hero.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const direction = event.key === 'ArrowLeft' ? -1 : 1;
  const insideDots = dots.includes(event.target);
  showSlide((queuedSlide ?? selected) + direction);
  if (insideDots) dots[queuedSlide ?? selected].focus();
});

hero.addEventListener('touchstart', event => {
  const touch = event.touches[0];
  touchStart = event.touches.length === 1 ? [touch.clientX, touch.clientY] : undefined;
}, { passive: true });
hero.addEventListener('touchend', event => {
  if (!touchStart || event.touches.length) return;
  const touch = event.changedTouches[0];
  const x = touch.clientX - touchStart[0];
  const y = touch.clientY - touchStart[1];
  touchStart = undefined;
  if (Math.abs(x) > 52 && Math.abs(x) > 1.5 * Math.abs(y)) {
    const direction = x > 0 ? -1 : 1;
    showSlide((queuedSlide ?? selected) + direction);
  }
}, { passive: true });
hero.addEventListener('touchcancel', () => { touchStart = undefined; });

const proof = document.querySelector('[data-showcase-proof]');
const counters = [...proof.querySelectorAll('[data-proof-count]')];
const proofMark = proof.querySelector('.lm-proof-mark');
const counterFrames = new Map();

function countUp(button) {
  cancelAnimationFrame(counterFrames.get(button));
  const value = Number(button.dataset.proofCount);
  const number = button.querySelector('span');
  const fraction = Number.isInteger(value) ? 0 : 1;
  const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: fraction, minimumFractionDigits: fraction });
  if (reducedMotion.matches) {
    number.textContent = formatter.format(value);
    return;
  }
  const start = performance.now();
  function draw(time) {
    const progress = Math.min(1, Math.max(0, time - start) / 1050);
    number.textContent = formatter.format(value * (1 - (1 - progress) ** 3));
    if (progress < 1) counterFrames.set(button, requestAnimationFrame(draw));
    else counterFrames.delete(button);
  }
  counterFrames.set(button, requestAnimationFrame(draw));
}

for (const counter of counters) {
  counter.hidden = false;
  counter.nextElementSibling.hidden = true;
  counter.addEventListener('click', () => countUp(counter));
}

const proofObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.target === proofMark) {
      proofMark.toggleAttribute('data-in-view', entry.isIntersecting);
    } else if (entry.isIntersecting) {
      counters.forEach(countUp);
      proofObserver.unobserve(proof);
    }
  }
}, { threshold: .35 });
proofObserver.observe(proof);
proofObserver.observe(proofMark);

const header = document.querySelector('.lm-storefront-header');
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--lm-header-height', `${header.offsetHeight}px`);
}).observe(header);
