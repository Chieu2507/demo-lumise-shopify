const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const easing = 'cubic-bezier(.2, .7, .3, 1)';
const hero = document.querySelector('[data-showcase-hero]');
const copies = [...hero.querySelectorAll('[data-hero-copy]')];
const visuals = [...hero.querySelectorAll('[data-hero-visual]')];
const dots = [...hero.querySelectorAll('[data-hero-dot]')];
const controls = hero.querySelector('[data-hero-controls]');
const heroStatus = hero.querySelector('[data-hero-status]');
let selected = 0;
let heroFade;
let queuedSlide;
let touchStart;

function animateSlideText(copy) {
  [...copy.children].forEach((line, index) => {
    line.getAnimations().forEach(animation => animation.cancel());
    line.animate(
      [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 440, easing, delay: index * 55, fill: 'backwards' }
    );
  });
}

function showSlide(target) {
  const next = (target + copies.length) % copies.length;
  if (heroFade?.playState === 'running' && !reducedMotion.matches) {
    queuedSlide = next;
    return;
  }
  queuedSlide = undefined;
  if (next === selected) return;

  const previous = selected;
  const outgoing = visuals[previous];
  const incoming = visuals[next];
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
  const fade = leavingCopy.animate([
    { opacity: 1, transform: 'translateY(0)' },
    { opacity: 0, transform: 'translateY(-10px)' }
  ], { duration: 180, easing, fill: 'forwards' });
  fade.finished.then(() => {
    leavingCopy.removeAttribute('data-leaving');
    fade.cancel();
  }, () => {});
  animateSlideText(copies[next]);

  outgoing.setAttribute('data-previous', '');
  // Fade the full-width layer itself when revealing a split slide underneath.
  const leavingCampaign = outgoing.classList.contains('lm-campaign');
  const imageFade = (leavingCampaign ? outgoing : incoming).animate({
    opacity: leavingCampaign ? [1, 0] : [0, 1]
  }, {
    duration: 480,
    easing,
  });
  heroFade = imageFade;
  imageFade.finished.then(() => {
    if (heroFade !== imageFade) return;
    outgoing.removeAttribute('data-previous');
    const queued = queuedSlide;
    queuedSlide = undefined;
    if (queued !== undefined) showSlide(queued);
  }, () => {});
}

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
  if (insideDots) dots[selected].focus();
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

const stack = document.querySelector('[data-showcase-stack]');
const deck = stack.querySelector('.lm-stack-deck');
const stackCards = [...deck.querySelectorAll('[data-stack-card]')];
const header = document.querySelector('.lm-storefront-header');
const stackEnabled = window.matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');
let headerHeight = 0;
let stackFrame = 0;
let stackVisible = false;

let stackGeometry;

function measureStack() {
  const styles = getComputedStyle(deck);
  const gap = parseFloat(styles.rowGap);
  const pinGap = parseFloat(styles.getPropertyValue('--lm-stack-pin-gap'));
  const step = parseFloat(styles.getPropertyValue('--lm-stack-step'));
  let offset = 0;
  stackGeometry = stackCards.map((card, index) => {
    const height = card.offsetHeight;
    const geometry = { offset, height, pin: headerHeight + pinGap + index * step };
    offset += height + gap;
    return geometry;
  });
  scheduleStack();
}

function stackProgress(value) {
  return Math.max(0, Math.min(1, value));
}

function updateStack() {
  stackFrame = 0;
  if (!stackEnabled.matches || !stackGeometry) return;

  // Use each card's normal-flow position. Sticky positioning and scale cannot feed back into the calculation.
  const deckTop = deck.getBoundingClientRect().top;
  for (const [index, card] of stackCards.entries()) {
    const { offset, height, pin } = stackGeometry[index];
    const next = stackGeometry[index + 1];
    const engagement = stackProgress((pin + 80 - deckTop - offset) / 80);
    const contact = pin + height;
    const lead = Math.min(180, height * .3);
    const nextTop = next ? deckTop + next.offset : 0;
    const depth = next
      ? engagement * stackProgress((contact + lead - nextTop) / (contact + lead - next.pin))
      : 0;
    const value = depth.toFixed(3);
    if (card.style.getPropertyValue('--lm-stack-depth') !== value) {
      card.style.setProperty('--lm-stack-depth', value);
    }
  }
}

function scheduleStack() {
  if (stackVisible && stackEnabled.matches && !stackFrame) {
    stackFrame = requestAnimationFrame(updateStack);
  }
}

function measureHeader() {
  headerHeight = header.offsetHeight;
  stack.style.setProperty('--lm-showcase-header', `${headerHeight}px`);
  document.documentElement.style.setProperty('--lm-header-height', `${headerHeight}px`);
  measureStack();
}

new ResizeObserver(measureHeader).observe(header);
const geometryObserver = new ResizeObserver(measureStack);
for (const card of stackCards) geometryObserver.observe(card);
new IntersectionObserver(([entry]) => {
  stackVisible = entry.isIntersecting;
  scheduleStack();
}, { rootMargin: '280px 0px' }).observe(stack);
window.addEventListener('scroll', scheduleStack, { passive: true });
window.addEventListener('resize', measureStack, { passive: true });
stackEnabled.addEventListener('change', measureStack);
