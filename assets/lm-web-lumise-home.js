document.addEventListener('change', (event) => {
  const product = event.target;
  if (!product.matches('[data-lumise-product]')) return;

  const studio = product.closest('[data-lumise-studio]');
  studio.dataset.product = product.value;
  studio.querySelector('[data-lumise-product-name]').textContent = product.labels[0].textContent.trim();
});

function initScrollMotion() {
  if (typeof ViewTimeline !== 'function' ||
      !CSS.supports('animation-range', 'entry 0px entry 72vh')) return;

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(width > 760px)');
  const tracks = [];

  function addTrack(subject, elements, property, attribute, range, duration, from, to, wide) {
    tracks.push({
      timeline: new ViewTimeline({ subject }),
      elements, property, attribute, range, duration, from, to, wide,
      progress: undefined,
      target: undefined,
    });
  }

  for (const panel of document.querySelectorAll('.lm-category-panel')) {
    const start = Number(getComputedStyle(panel).getPropertyValue('--lm-category-start-scale'));
    addTrack(panel.parentElement, [panel], 'scale', 'data-smooth-scale', .72, 145, start, 1);
  }

  const grid = document.querySelector('.lm-category-grid');
  if (grid) {
    const cards = Array.from(grid.children);
    addTrack(grid, cards, '--lm-card-fold', 'data-smooth-fold', .56, 115, 1, 0, true);
    for (const card of cards) {
      addTrack(card, [card.firstElementChild], '--lm-card-fold', 'data-smooth-fold',
        .17, 115, 1, 0, false);
    }
  }

  let frame;
  let lastTime;
  let needsSample = true;

  function reset(track) {
    track.progress = track.target = undefined;
    for (const element of track.elements) {
      element.style.removeProperty(track.property);
      element.removeAttribute(track.attribute);
    }
  }

  function update(time) {
    frame = undefined;

    if (needsSample) {
      needsSample = false;
      const height = window.innerHeight;
      for (const track of tracks) {
        if (track.wide !== undefined && track.wide !== desktop.matches) continue;
        const { currentTime, startOffset, endOffset } = track.timeline;
        if (!currentTime || !startOffset || !endOffset) continue;

        const span = endOffset.value - startOffset.value;
        const travel = height * track.range;
        if (travel <= 0) continue;
        track.target = Math.max(0, Math.min(1, currentTime.value / 100 * span / travel));
      }
    }

    const elapsed = Math.min(time - (lastTime ?? time - 16), 50);
    lastTime = time;
    let settling = false;
    for (const track of tracks) {
      if (track.target === undefined || track.progress === track.target) continue;

      const starting = track.progress === undefined;
      const previous = track.progress ?? track.target;
      const next = previous + (track.target - previous) * (1 - Math.exp(-elapsed / track.duration));
      track.progress = Math.abs(track.target - next) < .001 ? track.target : next;
      const value = track.from + (track.to - track.from) * track.progress;
      for (const element of track.elements) {
        element.style.setProperty(track.property, value.toFixed(5));
        if (starting) element.setAttribute(track.attribute, '');
      }
      settling ||= track.progress !== track.target;
    }

    if (settling) frame = requestAnimationFrame(update);
    else lastTime = undefined;
  }

  function schedule() {
    needsSample = true;
    frame ??= requestAnimationFrame(update);
  }

  function syncLayout() {
    for (const track of tracks) {
      if (track.wide !== undefined && track.wide !== desktop.matches) reset(track);
    }
    if (!preference.matches) schedule();
  }

  function syncPreference() {
    if (preference.matches) {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      frame = lastTime = undefined;
      tracks.forEach(reset);
      return;
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
  }

  desktop.addEventListener('change', syncLayout);
  preference.addEventListener('change', syncPreference);
  syncPreference();
}

initScrollMotion();

const studioMobileLayout = window.matchMedia('(max-width: 760px)');

function setProductPicker(studio, open) {
  studio.toggleAttribute('data-product-picker-open', open && studioMobileLayout.matches);
  studio.querySelector('[data-lumise-product-tool]').setAttribute('aria-expanded', String(open));
}

function closeProductPicker(studio) {
  studio.querySelector('[data-lumise-product-tool]').focus({ preventScroll: true });
  setProductPicker(studio, false);
}

function syncStudioLayout() {
  for (const studio of document.querySelectorAll('[data-lumise-studio]')) {
    setProductPicker(studio, !studioMobileLayout.matches);
  }
}

syncStudioLayout();
studioMobileLayout.addEventListener('change', syncStudioLayout);

const openMenus = '[data-lumise-menu][open], [data-lumise-demos][open]';
const navigation = document.querySelector('.lm-storefront-nav');
const disclosures = navigation.querySelectorAll('[data-lumise-demos]');
const megaItems = navigation.querySelector('.lm-mega-items');
const collectionLink = navigation.querySelector('.lm-mega-heading a');
const groups = navigation.querySelectorAll('[data-collection]');
// Keep the menu preview in sync with the catalog, independently of its active filter.
for (const product of document.querySelectorAll('.lm-featured-grid [data-product-category]')) {
  const item = document.createElement('div');
  item.className = 'lm-mega-item';
  item.dataset.group = product.dataset.productCategory;
  item.append(product.querySelector('.lm-featured-card').cloneNode(true));
  megaItems.append(item);
}

function showCollection(group) {
  for (const button of groups) button.setAttribute('aria-pressed', String(group === button));
  let visible = 0;
  for (const card of megaItems.children) {
    card.hidden = card.dataset.group !== group.dataset.collection || visible >= 3;
    if (!card.hidden) visible++;
  }
  collectionLink.dataset.viewGroup = group.dataset.collection;
  collectionLink.textContent = 'All ' + group.textContent.toLowerCase() + ' →';
}
showCollection(groups[0]);
for (const group of groups) {
  group.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !megaItems.contains(document.activeElement)) showCollection(group);
  });
  group.addEventListener('click', () => showCollection(group));
}
for (const link of navigation.querySelectorAll('[data-view-group]')) {
  link.addEventListener('click', () => document.querySelector('[data-featured-filter="' + link.dataset.viewGroup + '"]')?.click());
}

let closeTimer;
for (const menu of disclosures) {
  const trigger = menu.querySelector('summary');
  let switchTimer;
  function openMenu() {
    clearTimeout(closeTimer);
    for (const other of document.querySelectorAll(openMenus)) if (other !== menu) other.open = false;
    menu.open = true;
  }
  menu.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    if (navigation.querySelector('details[open]') && !menu.open) {
      switchTimer = setTimeout(openMenu, 90);
    } else openMenu();
  });
  menu.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(switchTimer);
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      if (!menu.matches(':hover') && !menu.querySelector('.lm-nav-panel :focus-visible')) menu.open = false;
    }, 160);
  });
  menu.addEventListener('focusout', event => {
    if (!menu.contains(event.relatedTarget) && !menu.matches(':hover')) menu.open = false;
  });
  trigger.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    openMenu();
    menu.querySelector('.lm-nav-panel :is(button,a)').focus();
  });
  trigger.addEventListener('click', event => {
    clearTimeout(switchTimer);
    if (event.pointerType === 'mouse' && (menu.open || menu.classList.contains('lm-submenu'))) {
      event.preventDefault();
      if (menu.classList.contains('lm-submenu')) menu.querySelector('li:last-child a').click();
    }
  });
}
matchMedia('(max-width: 810px)').addEventListener('change', () => {
  for (const menu of disclosures) menu.open = false;
});

document.addEventListener('click', (event) => {
  const productTool = event.target.closest('[data-lumise-product-tool]');
  if (productTool) {
    const studio = productTool.closest('[data-lumise-studio]');
    if (!studioMobileLayout.matches) {
      studio.querySelector('[data-lumise-product]:checked').focus({ preventScroll: true });
    } else if (studio.hasAttribute('data-product-picker-open')) {
      closeProductPicker(studio);
    } else {
      setProductPicker(studio, true);
      studio.querySelector('[data-lumise-close-tool]').focus({ preventScroll: true });
    }
  }

  const closeTool = event.target.closest('[data-lumise-close-tool]');
  if (closeTool) closeProductPicker(closeTool.closest('[data-lumise-studio]'));

  const viewButton = event.target.closest('[data-lumise-view]');
  if (viewButton) {
    const studio = viewButton.closest('[data-lumise-studio]');
    studio.dataset.view = viewButton.dataset.lumiseView;
    for (const button of studio.querySelectorAll('[data-lumise-view]')) {
      button.setAttribute('aria-pressed', String(button === viewButton));
    }
  }

  for (const menu of document.querySelectorAll(openMenus)) {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const studio = event.target.closest('[data-lumise-studio][data-product-picker-open]');
  if (studioMobileLayout.matches && studio) {
    event.preventDefault();
    closeProductPicker(studio);
    return;
  }
  const menu = event.target.closest(openMenus) || document.querySelector(openMenus);
  if (!menu) return;
  event.preventDefault();
  const restoreFocus = menu.contains(document.activeElement);
  menu.open = false;
  if (restoreFocus) menu.firstElementChild.focus();
});

for (const steps of document.querySelectorAll('.lm-how-steps')) {
  const triggers = Array.from(steps.querySelectorAll('.lm-how-step-trigger'));
  const desktopHover = window.matchMedia('(width > 760px) and (hover: hover)');
  let selected = triggers[0];
  let active = selected;

  function showStep(trigger) {
    if (trigger === active) return;
    active = trigger;

    for (const button of triggers) {
      button.setAttribute('aria-expanded', String(button === trigger));
    }
  }

  for (const trigger of triggers) {
    trigger.hidden = false;
    trigger.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' && desktopHover.matches && !steps.matches(':has(:focus-visible)')) {
        showStep(trigger);
      }
    });
    trigger.addEventListener('focus', () => {
      if (trigger.matches(':focus-visible') && desktopHover.matches) showStep(trigger);
    });
    trigger.addEventListener('click', () => {
      selected = trigger;
      showStep(selected);
    });
  }

  steps.addEventListener('pointerleave', () => {
    if (!steps.matches(':has(:focus-visible)')) showStep(selected);
  });
  steps.addEventListener('focusout', (event) => {
    if (!steps.contains(event.relatedTarget)) showStep(selected);
  });
}

const aiMockup = document.querySelector('#ai-mockup');
if (aiMockup) {
  const steps = aiMockup.querySelector('.lm-ai-mockup-steps');

  function alignStepIndicator() {
    const selected = steps.querySelector(':checked').closest('.lm-ai-mockup-step');
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = selected;
    if (!offsetWidth || !offsetHeight) return;

    steps.style.setProperty('--lm-ai-indicator-x', `${offsetLeft}px`);
    steps.style.setProperty('--lm-ai-indicator-y', `${offsetTop}px`);
    steps.style.setProperty('--lm-ai-indicator-width', `${offsetWidth}px`);
    steps.style.setProperty('--lm-ai-indicator-height', `${offsetHeight}px`);
    steps.setAttribute('data-ai-indicator-ready', '');
  }

  steps.addEventListener('change', alignStepIndicator);
  alignStepIndicator();
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(alignStepIndicator).observe(steps);
  } else {
    window.addEventListener('resize', alignStepIndicator);
  }

  const product = aiMockup.querySelector('.lm-ai-mockup-product');
  const width = aiMockup.querySelector('[data-ai-width]');
  const height = aiMockup.querySelector('[data-ai-height]');
  const widthLabel = aiMockup.querySelector('[data-ai-width-label]');
  const heightLabel = aiMockup.querySelector('[data-ai-height-label]');
  const sizePreview = aiMockup.querySelector('[data-ai-preview="size"]');
  const original = aiMockup.querySelector('[data-ai-original]');
  const overlay = aiMockup.querySelector('.lm-ai-mockup-overlay');
  const replay = aiMockup.querySelector('[data-ai-replay]');
  const startScan = aiMockup.querySelector('[data-ai-start-scan]');
  const maskStep = aiMockup.querySelector('#LumiseAiMaskStep');

  startScan.hidden = false;
  startScan.addEventListener('click', () => {
    maskStep.click();
    maskStep.focus({ preventScroll: true });
  });

  function updateDimensions() {
    if (!width.value || !height.value || !width.validity.valid || !height.validity.valid) return;

    const w = width.valueAsNumber;
    const h = height.valueAsNumber;
    // Keep the full input range inside the usable torso of the sample shirt.
    product.style.setProperty('--lm-ai-surface-inline', `${34 + (w - 300) * .07}%`);
    product.style.setProperty('--lm-ai-surface-block', `${55 + (h - 400) * .10}%`);
    widthLabel.textContent = `${w} mm`;
    heightLabel.textContent = `${h} mm`;
    sizePreview.setAttribute('aria-label', `Sample surface guides on the shirt front mark ${w} millimetres across and ${h} millimetres down.`);
  }

  for (const [input, label] of [[width, widthLabel], [height, heightLabel]]) {
    input.addEventListener('input', updateDimensions);
    input.addEventListener('change', () => {
      const value = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : parseInt(label.textContent, 10);
      input.value = String(Math.max(Number(input.min), Math.min(Number(input.max), Math.round(value))));
      updateDimensions();
    });
  }
  aiMockup.querySelector('[data-ai-dimensions]').hidden = false;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scanStatus = aiMockup.querySelector('[data-ai-scan-status]');
  const canvas = scanStatus.closest('.lm-ai-mockup-canvas');
  let scanTimer;

  function setScanStatus(message, ready = false) {
    canvas.toggleAttribute('data-ai-scan-ready', ready);
    scanStatus.textContent = message;
  }

  function updateScanStatus() {
    clearTimeout(scanTimer);
    if (!maskStep.checked) {
      setScanStatus('');
    } else if (original.checked) {
      setScanStatus('Original photo');
    } else if (motion.matches) {
      setScanStatus('Product area selected', true);
    } else {
      setScanStatus('Preparing the sample photo…');
      scanTimer = setTimeout(() => {
        setScanStatus('Tracing the shirt outline…');
      }, 460);
    }
  }

  function syncScanMotion() {
    replay.hidden = motion.matches || typeof overlay.getAnimations !== 'function';
    updateScanStatus();
  }

  aiMockup.addEventListener('change', ({ target }) => {
    if (target === maskStep) original.checked = false;
    if (target === original || target.name === 'ai-mockup-step') updateScanStatus();
  });
  overlay.addEventListener('animationend', (event) => {
    if (event.animationName !== 'lm-ai-mask-scan' || !maskStep.checked || original.checked) return;
    clearTimeout(scanTimer);
    setScanStatus('Product area selected', true);
  });
  motion.addEventListener('change', syncScanMotion);
  syncScanMotion();

  replay.addEventListener('click', () => {
    original.checked = false;
    for (const animation of overlay.getAnimations({ subtree: true })) {
      animation.currentTime = 0;
      animation.play();
    }
    updateScanStatus();
  });
}

const brandSection = document.querySelector('.lm-brands');
if (brandSection && 'IntersectionObserver' in window && Element.prototype.animate) {
  const tiles = [...brandSection.querySelectorAll('.lm-brand-tile')];
  const sources = [...new Set(tiles.map(tile => tile.firstElementChild.src))];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let timer;
  let active;
  let lastTile;

  function canRotate() {
    return inView && !reducedMotion.matches && !document.hidden;
  }

  function scheduleSlide() {
    if (!canRotate() || timer || active) return;
    timer = setTimeout(slideLogo, 580 + Math.random() * 1000);
  }

  async function slideLogo() {
    timer = undefined;
    const available = tiles.filter(tile => tile !== lastTile && tile.getClientRects().length);
    if (!canRotate() || !available.length) return;

    const tile = available[Math.floor(Math.random() * available.length)];
    const current = tile.firstElementChild;
    const choices = sources.filter(source => source !== current.src);
    const incoming = current.cloneNode();
    incoming.loading = 'eager';
    incoming.src = choices[Math.floor(Math.random() * choices.length)];
    const slide = { incoming, animations: [] };
    active = slide;

    try {
      await incoming.decode();
      if (active !== slide) return;
      tile.append(incoming);
      const options = { duration: 560, easing: 'cubic-bezier(.22,.75,.25,1)', fill: 'both' };
      slide.animations = [
        current.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-85%)', opacity: 0 }], options),
        incoming.animate([{ transform: 'translateY(85%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], options),
      ];
      await Promise.all(slide.animations.map(animation => animation.finished));
      current.remove();
      slide.animations.forEach(animation => animation.cancel());
      lastTile = tile;
    } catch {
      incoming.remove();
    } finally {
      if (active === slide) {
        active = undefined;
        scheduleSlide();
      }
    }
  }

  function syncMotion() {
    if (canRotate()) {
      scheduleSlide();
    } else {
      clearTimeout(timer);
      timer = undefined;
      if (active) {
        const slide = active;
        active = undefined;
        slide.animations.forEach(animation => animation.cancel());
        slide.incoming.remove();
      }
    }
  }

  reducedMotion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncMotion();
  }).observe(brandSection.querySelector('.lm-brand-grid'));
  syncMotion();
}

for (const section of document.querySelectorAll('[data-lumise-rotate]')) {
  const viewer = section.querySelector('.lm-rotate-viewer');
  const stage = viewer.querySelector('.lm-rotate-stage');
  const video = stage.querySelector('video');
  const origin = viewer.querySelector('[data-rotate-origin]');
  const result = viewer.querySelector('[data-rotate-result]');
  const controls = viewer.querySelector('.lm-rotate-playback');
  const toggle = viewer.querySelector('[data-rotate-toggle]');
  const replay = viewer.querySelector('[data-rotate-replay]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let wantsPlayback = !reducedMotion.matches;
  let introduced = false;
  let animations = [];

  function stopIntro() {
    for (const animation of animations) animation.cancel();
    animations = [];
  }

  function playIntro() {
    stopIntro();
    if (reducedMotion.matches || typeof origin.animate !== 'function') return;

    const { clientWidth, clientHeight } = stage;
    const { offsetWidth, offsetHeight, offsetLeft, offsetTop } = origin;
    const scale = Math.min(clientWidth * .6 / offsetWidth, clientHeight * .82 / offsetHeight);
    const x = (clientWidth - offsetWidth) / 2 - offsetLeft;
    const y = (clientHeight - offsetHeight) / 2 - offsetTop;
    const start = `translate(${x}px, ${y}px) rotate(-2deg) scale(${scale})`;
    const timing = { duration: 1450, easing: 'cubic-bezier(.22,.75,.25,1)' };

    animations = [
      origin.animate([{ transform: start }, { transform: start, offset: .29 }, { transform: 'rotate(-5deg)' }], timing),
      video.animate([{ opacity: .24 }, { opacity: .24, offset: .24 }, { opacity: 1 }], timing),
      result.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], timing),
    ];
  }

  function play() {
    video.play().catch(() => {});
  }

  function syncPlayback() {
    if (!inView || document.hidden || !wantsPlayback) {
      stopIntro();
      video.pause();
      return;
    }
    if (!introduced) {
      introduced = true;
      playIntro();
    }
    play();
  }

  toggle.addEventListener('click', () => {
    wantsPlayback = video.paused;
    if (wantsPlayback) {
      introduced = true;
      play();
    } else {
      stopIntro();
      video.pause();
    }
  });
  replay.addEventListener('click', () => {
    introduced = true;
    wantsPlayback = true;
    video.currentTime = 0;
    playIntro();
    play();
  });
  video.addEventListener('play', () => { toggle.textContent = 'Pause'; });
  video.addEventListener('pause', () => { toggle.textContent = 'Play'; });
  video.addEventListener('error', () => {
    stopIntro();
    controls.hidden = true;
  });

  if (typeof IntersectionObserver === 'function') {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }, { threshold: .25 }).observe(viewer);
  }
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) wantsPlayback = false;
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  video.controls = false;
  controls.hidden = false;
}

(() => {
  const compact = matchMedia('(max-width: 810px)');
  document.querySelectorAll('.lm-storefront-footer-links').forEach(nav => {
    const button = nav.querySelector('button');
    const list = nav.querySelector('ul');
    const setOpen = open => {
      list.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    };
    const syncLayout = () => {
      nav.querySelector('h2').hidden = compact.matches;
      button.hidden = !compact.matches;
      setOpen(!compact.matches);
    };
    button.addEventListener('click', () => setOpen(list.hidden));
    compact.addEventListener('change', syncLayout);
    syncLayout();
  });
})();
