const story = document.querySelector('[data-lm-story]');
const featured = document.querySelector('[data-lm-featured]');
const statement = document.querySelector('[data-what-statement]');
const marquee = document.querySelector('[data-lm-marquee]');
const comparison = document.querySelector('[data-lm-compare]');

const storyMotion = matchMedia('(min-height: 340px) and (prefers-reduced-motion: no-preference)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const stage = story.querySelector('.lm-story-stage');
const storyTabs = [...story.querySelectorAll('[role="tab"]')];
const chapters = [...story.querySelectorAll('.lm-story-chapter')];
const storyTabsGroup = story.querySelector('.lm-story-tabs');
const count = story.querySelector('.lm-story-count');
const mobileFrames = [...story.querySelectorAll('[data-story-mobile-frame]')];
const photoFrames = [...story.querySelectorAll('.lm-story-frame')];
const nativePhotoDrift = CSS.supports('animation-timeline: --lm-photo-scene') &&
  CSS.supports('view-timeline-inset: 1px 0px');
let activeChapter = -1;
let storyLayout;
let introPlayed = false;
let modeChange = 0;

// Keep the heading and its outlined line intact. Each word slides inside its own mask.
for (const chapter of chapters) {
  let order = 0;
  for (const line of chapter.querySelectorAll('h3 > span')) {
    const content = document.createDocumentFragment();
    for (const text of line.textContent.split(/(\s+)/)) {
      if (!text.trim()) {
        content.append(text);
        continue;
      }
      const mask = document.createElement('span');
      const word = document.createElement('span');
      mask.className = 'lm-story-word';
      word.style.setProperty('--lm-word-order', order++);
      word.textContent = text;
      mask.append(word);
      content.append(mask);
    }
    line.replaceChildren(content);
  }
}

const chapterWords = chapters.map(chapter => [...chapter.querySelectorAll('.lm-story-word > span')]);
const firstWords = chapterWords[0];
const desktopStory = matchMedia('(min-width: 1024px)');
const turnEasing = getComputedStyle(story).getPropertyValue('--lm-story-turn').trim();
const introObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const word = entry.target.firstElementChild;
    if (word.dataset.intro === 'waiting') word.dataset.intro = 'shown';
    introObserver.unobserve(entry.target);
  }
});

function finishIntro() {
  introObserver.disconnect();
  for (const word of firstWords) word.removeAttribute('data-intro');
  introPlayed = true;
}

// Read interrupted poses before changing chapters. Explicit durations also apply
// when the reader reverses a scroll in the middle of a word or a photo transition.
function chapterTurn(from, to) {
  const forward = to > from;
  const returning = chapterWords[to].some(word =>
    word.getAnimations().some(animation => animation.id === 'lm-story-word-exit'));
  const moves = [];
  for (const chapter of [from, to]) {
    const entering = chapter === to;
    const away = entering === forward ? 'translateY(120%)' : 'translateY(-120%)';
    for (const [order, word] of chapterWords[chapter].entries()) {
      const start = entering && !returning ? away : getComputedStyle(word).transform;
      moves.push({
        node: word,
        frames: [{ transform: start }, { transform: entering ? 'translateY(0)' : away }],
        timing: {
          id: entering ? 'lm-story-word-enter' : 'lm-story-word-exit',
          duration: entering || !forward ? 750 : 500,
          delay: entering ? (returning ? 0 : 160) + order * 55 : 0,
          easing: turnEasing
        }
      });
    }
  }
  if (!desktopStory.matches) {
    for (const [i, card] of mobileFrames.entries()) {
      const next = i > to;
      if ((i > from) === next) continue;
      const style = getComputedStyle(card);
      const tilt = parseFloat(style.getPropertyValue('--lm-card-tilt')) || -2.5;
      const end = next ? 'translateY(135%) rotate(' + (tilt + 10) + 'deg)' : 'rotate(' + tilt + 'deg)';
      moves.push({
        node: card, frames: [{ transform: style.transform }, { transform: end }],
        timing: { id: 'lm-story-card-position', duration: 850, easing: turnEasing }
      }, {
        node: card, frames: [{ opacity: style.opacity }, { opacity: next ? 0 : 1 }],
        timing: { id: 'lm-story-card-opacity', duration: 500, easing: 'linear' }
      });
    }
  }
  return moves;
}

function selectChapter(index) {
  if (index === activeChapter) return;
  const previous = activeChapter;
  const moves = previous < 0 ? [] : chapterTurn(previous, index);
  if (previous === 0) finishIntro();
  activeChapter = index;
  story.style.setProperty('--lm-story-count-index', index);
  for (const [i, chapter] of chapters.entries()) {
    const selected = i === index;
    const side = selected ? 'current' : i < index ? 'past' : 'next';
    chapter.dataset.storySide = side;
    chapter.toggleAttribute('data-leaving', i === previous);
    chapter.toggleAttribute('data-active', selected);
    chapter.inert = !selected;
    mobileFrames[i].dataset.storySide = side;
    storyTabs[i].setAttribute('aria-selected', String(selected));
    storyTabs[i].toggleAttribute('data-story-past', i < index);
    storyTabs[i].tabIndex = selected ? 0 : -1;
  }
  for (const node of new Set(moves.map(move => move.node))) {
    for (const animation of node.getAnimations()) {
      if (animation.id.startsWith('lm-story-')) animation.cancel();
    }
  }
  for (const { node, frames, timing } of moves) {
    node.animate(frames, { ...timing, fill: 'backwards' });
  }
}

function measureStory(rect) {
  const pin = parseFloat(getComputedStyle(stage).top) || 0;
  const height = stage.offsetHeight;
  const viewport = document.documentElement.clientHeight;
  const pinCenter = pin + height / 2;
  const photos = [];
  for (const frame of photoFrames) {
    const box = frame.getBoundingClientRect();
    if (!box.height) continue;
    photos.push({
      image: frame.firstElementChild,
      center: box.top - rect.top + box.height / 2,
      rate: Number(getComputedStyle(frame).getPropertyValue('--lm-photo-rate'))
    });
  }
  if (nativePhotoDrift) {
    // Endpoints of the section's view timeline correspond to its first and last visible pixel.
    for (const { image, center, rate } of photos) {
      image.style.setProperty('--lm-drift-start', (pinCenter - viewport - center) * rate + 'px');
      image.style.setProperty('--lm-drift-end', (pinCenter - pin + rect.height - center) * rate + 'px');
    }
  }
  return { pin, pinCenter, travel: Math.max(1, rect.height - height), photos };
}

function updateStory() {
  const rect = story.getBoundingClientRect();
  storyLayout ??= measureStory(rect);
  const { pin, pinCenter, travel, photos } = storyLayout;
  const progress = clamp((pin - rect.top) / travel) * chapters.length;
  selectChapter(Math.min(chapters.length - 1, Math.floor(progress)));
  for (const [index, tab] of storyTabs.entries()) {
    tab.style.setProperty('--lm-lap', clamp(progress - index).toFixed(4));
  }
  if (!nativePhotoDrift && rect.bottom >= pin && rect.top <= innerHeight) {
    for (const { image, center, rate } of photos) {
      image.style.translate = '0 ' + ((pinCenter - rect.top - center) * rate).toFixed(2) + 'px';
    }
  }
}

function invalidateStoryLayout() {
  storyLayout = null;
  schedule();
}

function scrollToChapter(index) {
  const rect = story.getBoundingClientRect();
  storyLayout ??= measureStory(rect);
  const start = rect.top + scrollY - storyLayout.pin;
  window.scrollTo({ top: start + storyLayout.travel * (index + .5) / chapters.length, behavior: 'smooth' });
}

for (const [index, tab] of storyTabs.entries()) {
  tab.addEventListener('click', () => scrollToChapter(index));
  tab.addEventListener('keydown', event => {
    const positions = {
      ArrowLeft: (index + chapters.length - 1) % chapters.length,
      ArrowRight: (index + 1) % chapters.length,
      Home: 0,
      End: chapters.length - 1
    };
    if (!(event.key in positions)) return;
    event.preventDefault();
    const next = positions[event.key];
    storyTabs[next].focus({ preventScroll: true });
    scrollToChapter(next);
  });
}

function configureStory() {
  const enabled = storyMotion.matches;
  const version = ++modeChange;
  introObserver.disconnect();
  activeChapter = -1;
  storyLayout = null;
  story.toggleAttribute('data-story-ready', enabled);
  story.toggleAttribute('data-story-instant', enabled);
  storyTabsGroup.hidden = count.hidden = !enabled;
  for (const [index, chapter] of chapters.entries()) {
    if (enabled) {
      chapter.setAttribute('role', 'tabpanel');
      chapter.setAttribute('aria-labelledby', storyTabs[index].id);
    } else {
      chapter.inert = false;
      chapter.removeAttribute('role');
      chapter.removeAttribute('aria-labelledby');
      chapter.removeAttribute('data-active');
      chapter.removeAttribute('data-leaving');
    }
  }
  if (!enabled) {
    for (const animation of stage.getAnimations({ subtree: true })) {
      if (animation.id.startsWith('lm-story-')) animation.cancel();
    }
    return;
  }
  updateStory();
  if (!introPlayed && activeChapter === 0) {
    for (const word of firstWords) word.dataset.intro = 'waiting';
  } else {
    finishIntro();
  }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (version !== modeChange) return;
    story.removeAttribute('data-story-instant');
    for (const word of firstWords) {
      if (word.dataset.intro === 'waiting') introObserver.observe(word.parentElement);
    }
  }));
}

const filters = [...featured.querySelectorAll('[data-featured-filter]')];
const products = [...featured.querySelectorAll('[data-product-category]')];
const productCount = featured.querySelector('[data-featured-count]');
featured.querySelector('.lm-featured-toolbar').hidden = false;

function filterProducts(category) {
  let shown = 0;
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.featuredFilter === category));
  for (const product of products) {
    product.hidden = category !== 'all' && category !== product.dataset.productCategory;
    if (!product.hidden) shown++;
  }
  productCount.textContent = 'Showing ' + shown + ' products';
}

for (const filter of filters) {
  filter.addEventListener('click', () => filterProducts(filter.dataset.featuredFilter));
}
for (const link of statement.querySelectorAll('[data-featured-jump]')) {
  const category = link.dataset.featuredJump;
  const count = link.querySelector('[data-what-count]');
  count.textContent = products.filter(product => product.dataset.productCategory === category).length;
  count.hidden = false;
  link.dataset.whatWord = '';
  link.addEventListener('click', () => filterProducts(category));
}

const words = [];
for (const container of [statement, statement.querySelector('.lm-what-result')]) {
  for (const node of [...container.childNodes]) {
    if (node.nodeType !== Node.TEXT_NODE) {
      if (node.hasAttribute('data-what-word')) words.push(node);
      continue;
    }
    const fragment = document.createDocumentFragment();
    for (const text of node.textContent.split(/(\s+)/)) {
      if (!text.trim()) {
        fragment.append(text);
        continue;
      }
      const word = document.createElement('span');
      word.dataset.whatWord = '';
      word.textContent = text;
      words.push(word);
      fragment.append(word);
    }
    node.replaceWith(fragment);
  }
}

const tracks = [...marquee.querySelectorAll('.lm-samples-track')];
const marqueeSizeObserver = new ResizeObserver(entries => {
  for (const { target: group, contentRect } of entries) {
    const track = group.parentElement;
    const width = contentRect.width;
    if (!width) continue;
    const copies = Math.max(2, Math.ceil(track.parentElement.clientWidth / width) + 1);
    while (track.children.length < copies) track.append(group.cloneNode(true));
    while (track.children.length > copies) track.lastElementChild.remove();
    track.style.setProperty('--lm-marquee-distance', `-${width}px`);
  }
});
for (const track of tracks) marqueeSizeObserver.observe(track.firstElementChild);

let marqueeVisible = false;
let marqueeRate = 1;
let marqueeAnimations = [];

function syncMarquee() {
  const running = marqueeVisible && !reducedMotion.matches;
  marquee.toggleAttribute('data-marquee-running', running);
  marqueeAnimations = running ? tracks.flatMap(track => track.getAnimations()) : [];
  marqueeRate = 1;
  for (const animation of marqueeAnimations) animation.updatePlaybackRate(1);
}

new IntersectionObserver(([entry]) => {
  marqueeVisible = entry.isIntersecting;
  syncMarquee();
}).observe(marquee);
new ResizeObserver(() => {
  for (const track of tracks) {
    marqueeSizeObserver.unobserve(track.firstElementChild);
    marqueeSizeObserver.observe(track.firstElementChild);
  }
}).observe(marquee);

const comparisonStage = comparison.querySelector('.lm-compare-stage');
const compareRange = comparison.querySelector('input[type="range"]');
compareRange.hidden = false;
function updateComparison() {
  const blank = compareRange.valueAsNumber;
  comparisonStage.style.setProperty('--lm-compare-cut', blank + '%');
  compareRange.setAttribute('aria-valuetext', blank + '% blank, ' + (100 - blank) + '% personalized');
}
compareRange.addEventListener('input', updateComparison);

let frame = 0;
let previousScroll = scrollY;
let previousTime = performance.now();
function draw(time) {
  frame = 0;
  const statementTop = statement.getBoundingClientRect().top;
  if (storyMotion.matches) updateStory();

  const progress = reducedMotion.matches ? 1 : clamp((innerHeight * .90 - statementTop) / (innerHeight * .48));
  words.forEach((word, index) => word.style.setProperty('--lm-word-fill', clamp(progress * words.length - index).toFixed(2)));

  if (marqueeAnimations.length) {
    const speed = Math.abs(scrollY - previousScroll) / clamp(time - previousTime, 16, 40);
    marqueeRate += (1 + Math.min(speed * 1.8, 2.2) - marqueeRate) * .18;
    if (marqueeRate < 1.015) marqueeRate = 1;
    for (const animation of marqueeAnimations) animation.updatePlaybackRate(marqueeRate);
    if (marqueeRate > 1) schedule();
  }
  previousScroll = scrollY;
  previousTime = time;
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}
storyMotion.addEventListener('change', configureStory);
reducedMotion.addEventListener('change', () => {
  syncMarquee();
  schedule();
});
window.addEventListener('scroll', schedule, { passive: true });
const storySizeObserver = new ResizeObserver(invalidateStoryLayout);
storySizeObserver.observe(story);
storySizeObserver.observe(stage);
window.addEventListener('resize', invalidateStoryLayout);
configureStory();
