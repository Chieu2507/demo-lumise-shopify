import { setupSearch } from './lm-web-lumise-search.js?v=b663a2ebd182';
const story = document.querySelector('[data-lm-story]');
const featured = document.querySelector('[data-lm-featured]');
const comparison = document.querySelector('[data-lm-compare]');

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const stage = story.querySelector('.lm-story-stage');
const track = document.createElement('div');
stage.before(track);
track.append(stage);
const steps = [...story.querySelectorAll('.lm-step')];
let pin = 0;
let travel = 0;

function measureStory() {
  pin = parseFloat(getComputedStyle(stage).top);
  const height = stage.offsetHeight;
  const bottom = matchMedia('(max-width: 760px)').matches ? 84 : 24;
  // Let short screens and large text flow naturally instead of trapping content.
  travel = !reducedMotion.matches && innerWidth > 760 && height + pin + bottom <= innerHeight
    ? Math.round(innerHeight * (innerWidth < 1024 ? .4 : .55)) : 0;
  story.toggleAttribute('data-pin', !!travel);
  track.style.height = travel ? height + travel + 'px' : '';
  updateStory();
}

function updateStory() {
  if (!travel) return;
  const bounds = track.getBoundingClientRect();
  const progress = clamp((pin - bounds.top) / travel);
  steps.forEach((step, index) => {
    const amount = index === 0 ? clamp((innerHeight - bounds.top - 90) / (innerHeight * .32)) : clamp((progress - (index === 1 ? .08 : .39)) / .44);
    step.style.setProperty('--visibility', amount.toFixed(3));
    step.style.setProperty('--lift', ((1 - amount) * (index || .35) * 50).toFixed(2) + '%');
  });
}

const filters = [...featured.querySelectorAll('[data-featured-filter]')];
const products = [...featured.querySelectorAll('[data-product-category]')];
const productCount = featured.querySelector('[data-featured-count]');
featured.querySelector('.lm-featured-toolbar').hidden = false;

const searchReset = featured.querySelector('.lm-search-reset');
function filterProducts(category, matches = null, query = '') {
  searchReset.hidden = !matches;
  searchReset.textContent = matches ? 'Clear search “' + query + '” ×' : '';
  let shown = 0;
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.featuredFilter === category));
  for (const product of products) {
    product.hidden = matches ? !matches.includes(product) : category !== 'all' && category !== product.dataset.productCategory;
    if (!product.hidden) shown++;
  }
  productCount.textContent = 'Showing ' + shown + ' products';
}

for (const filter of filters) {
  filter.addEventListener('click', () => filterProducts(filter.dataset.featuredFilter));
}

searchReset.addEventListener('click', () => {
  filterProducts('all');
  filters[0].focus();
});
setupSearch(products, (matches, query) => {
  filterProducts(null, matches, query);
  searchReset.focus({ preventScroll: true });
  featured.scrollIntoView({ block: 'start' });
});

// Scrub the same loop in either direction, including while hover pauses autoplay.
const holidayTrack = document.querySelector('.lm-holiday-track');
if (holidayTrack) {
  const pxPerSecond = 82;
  let duration = 0;
  let loop, tick, lastY, lastTime;
  let pending = 0;
  let visible = false;

  new ResizeObserver(([entry]) => {
    // Two equal groups make up one seamless track.
    duration = entry.contentRect.width / 2 / pxPerSecond * 1000;
    holidayTrack.style.setProperty('--lm-loop-time', duration + 'ms');
  }).observe(holidayTrack);

  function glide(now) {
    const dt = clamp(now - lastTime, 1, 64);
    lastTime = now;
    const delta = Math.abs(pending) < 0.5 ? pending : pending * (1 - Math.exp(-dt / 65));
    pending -= delta;
    const time = loop.currentTime + delta / pxPerSecond * 1000;
    loop.currentTime = ((time % duration) + duration) % duration;
    tick = pending ? requestAnimationFrame(glide) : 0;
    if (!tick) holidayTrack.removeAttribute('data-scrubbing');
  }

  function onScroll() {
    const y = window.scrollY;
    const delta = y - lastY;
    lastY = y;
    if (!delta || !duration) return;
    // Drop remaining momentum immediately on reversal.
    if (pending * delta < 0) pending = 0;
    pending += delta;
    if (!tick) {
      holidayTrack.setAttribute('data-scrubbing', '');
      lastTime = performance.now() - 16;
      tick = requestAnimationFrame(glide);
    }
  }

  function syncLoop() {
    cancelAnimationFrame(tick);
    tick = pending = 0;
    holidayTrack.removeAttribute('data-scrubbing');
    window.removeEventListener('scroll', onScroll);
    if (!visible || reducedMotion.matches) return;
    loop = holidayTrack.getAnimations().find(a => a.animationName === 'lm-holiday-loop');
    if (!loop) return;
    lastY = window.scrollY;
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncLoop();
  }).observe(holidayTrack.parentElement);
  reducedMotion.addEventListener('change', syncLoop);
}

const comparisonStage = comparison.querySelector('.lm-compare-stage');
const compareRange = comparison.querySelector('input[type="range"]');
const views = comparisonStage.querySelectorAll('[data-cut]');
for (const view of views) {
  view.hidden = false;
  view.addEventListener('click', () => {
    stopReveal();
    compareRange.value = compareRange.value === view.dataset.cut ? 50 : view.dataset.cut;
    updateComparison();
  });
}
compareRange.hidden = false;
function updateComparison(position = compareRange.valueAsNumber) {
  // Keep visual motion subpixel-precise while the keyboard uses 1% steps.
  comparisonStage.style.setProperty('--lm-compare-cut', position + '%');
  const flat = Math.round(position);
  compareRange.value = flat;
  for (const view of views) view.setAttribute('aria-pressed', String(compareRange.value === view.dataset.cut));
  compareRange.setAttribute('aria-valuetext', flat + '% before, ' + (100 - flat) + '% after');
}
const revealStart = 20;
const revealEnd = 50;
updateComparison(reducedMotion.matches ? revealEnd : revealStart);
let revealFrame;
const revealObserver = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .3)) return;
  revealObserver.disconnect();
  const start = performance.now() + 180;
  function reveal(now) {
    const t = clamp((now - start) / 1350);
    const eased = t * t * (3 - 2 * t);
    updateComparison(revealStart + (revealEnd - revealStart) * eased);
    if (t < 1) revealFrame = requestAnimationFrame(reveal);
  }
  revealFrame = requestAnimationFrame(reveal);
}, { threshold: .3 });
if (!reducedMotion.matches) revealObserver.observe(comparisonStage);
function stopReveal() {
  revealObserver.disconnect();
  cancelAnimationFrame(revealFrame);
  revealFrame = undefined;
}
for (const type of ['pointerdown', 'focus', 'keydown']) compareRange.addEventListener(type, stopReveal);
compareRange.addEventListener('input', () => {
  stopReveal();
  updateComparison();
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches && revealFrame !== undefined) updateComparison(revealEnd);
  stopReveal();
});

let frame = 0;
function draw() {
  frame = 0;
  updateStory();
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}
reducedMotion.addEventListener('change', measureStory);
window.addEventListener('scroll', schedule, { passive: true });
new ResizeObserver(measureStory).observe(stage);
window.addEventListener('resize', measureStory);
measureStory();
