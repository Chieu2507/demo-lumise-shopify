const story = document.querySelector('[data-lm-reviews]');
const storyMotion = matchMedia('(min-width: 1024px) and (min-height: 560px) and (prefers-reduced-motion: no-preference), (min-height: 760px) and (prefers-reduced-motion: no-preference)');
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const stage = story.querySelector('.lm-reviews-stage');
const storyTabs = [...story.querySelectorAll('[role="tab"]')];
const chapters = [...story.querySelectorAll('.lm-reviews-chapter')];
const storyTabsGroup = story.querySelector('.lm-reviews-tabs');
const count = story.querySelector('.lm-reviews-count');
const mobileFrames = [...story.querySelectorAll('[data-reviews-mobile-frame]')];
const photoFrames = [...story.querySelectorAll('.lm-reviews-frame')];
// Reuse the portrait reviews in the compact stack.
[0, 5, 2].forEach((index, i) => {
  mobileFrames[i].append(photoFrames[index].firstElementChild.cloneNode(true));
});
const nativePhotoDrift = CSS.supports('animation-timeline: --lm-photo-scene') &&
  CSS.supports('view-timeline-inset: 1px 0px');
const gallery = story.querySelector('.lm-reviews-gallery');
const more = document.createElement('button');
more.type = 'button';
more.className = 'lm-button lm-button--secondary lm-reviews-more';
more.setAttribute('aria-controls', gallery.id);
story.insertBefore(more, gallery);
function showGallery(visible) {
  gallery.hidden = !visible;
  more.setAttribute('aria-expanded', String(visible));
  more.textContent = visible ? 'Show fewer reviews' : 'Show more reviews';
}
more.addEventListener('click', () => showGallery(gallery.hidden));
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
      mask.className = 'lm-reviews-word';
      word.style.setProperty('--lm-word-order', order++);
      word.textContent = text;
      mask.append(word);
      content.append(mask);
    }
    line.replaceChildren(content);
  }
}

const chapterWords = chapters.map(chapter => [...chapter.querySelectorAll('.lm-reviews-word > span')]);
const firstWords = chapterWords[0];
const desktopStory = matchMedia('(min-width: 1024px)');
const turnEasing = getComputedStyle(story).getPropertyValue('--lm-reviews-turn').trim();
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
    word.getAnimations().some(animation => animation.id === 'lm-reviews-word-exit'));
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
          id: entering ? 'lm-reviews-word-enter' : 'lm-reviews-word-exit',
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
      if (i !== from && i !== to) continue;
      const style = getComputedStyle(card);
      const tilt = parseFloat(style.getPropertyValue('--lm-card-tilt')) || -2.5;
      const end = next ? 'translateY(14%) rotate(' + (tilt + 10) + 'deg)' : 'rotate(' + tilt + 'deg)';
      moves.push({
        node: card, frames: [{ transform: style.transform }, { transform: end }],
        timing: { id: 'lm-reviews-card-position', duration: 850, easing: turnEasing }
      }, {
        node: card, frames: [{ opacity: style.opacity }, { opacity: i === to ? 1 : 0 }],
        timing: { id: 'lm-reviews-card-opacity', duration: 500, easing: 'linear' }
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
  story.style.setProperty('--lm-reviews-count-index', index);
  for (const [i, chapter] of chapters.entries()) {
    const selected = i === index;
    const side = selected ? 'current' : i < index ? 'past' : 'next';
    chapter.dataset.reviewsSide = side;
    chapter.toggleAttribute('data-leaving', i === previous);
    chapter.toggleAttribute('data-active', selected);
    chapter.inert = !selected;
    mobileFrames[i].dataset.reviewsSide = side;
    mobileFrames[i].inert = !selected;
    storyTabs[i].setAttribute('aria-selected', String(selected));
    storyTabs[i].toggleAttribute('data-reviews-past', i < index);
    storyTabs[i].tabIndex = selected ? 0 : -1;
  }
  for (const node of new Set(moves.map(move => move.node))) {
    for (const animation of node.getAnimations()) {
      if (animation.id.startsWith('lm-reviews-')) animation.cancel();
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
  story.toggleAttribute('data-reviews-ready', enabled);
  more.hidden = enabled;
  showGallery(enabled);
  story.toggleAttribute('data-reviews-instant', enabled);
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
      if (animation.id.startsWith('lm-reviews-')) animation.cancel();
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
    story.removeAttribute('data-reviews-instant');
    for (const word of firstWords) {
      if (word.dataset.intro === 'waiting') introObserver.observe(word.parentElement);
    }
  }));
}


let frame = 0;
function schedule() {
  if (!storyMotion.matches || frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (storyMotion.matches) updateStory();
  });
}
storyMotion.addEventListener('change', configureStory);
window.addEventListener('scroll', schedule, { passive: true });
const observer = new ResizeObserver(invalidateStoryLayout);
observer.observe(story);
observer.observe(stage);
window.addEventListener('resize', invalidateStoryLayout);
configureStory();
