(() => {
  const page = document.querySelector('#MainContent');
  const linkedSection = document.getElementById(location.hash.slice(1))?.closest('#MainContent > .shopify-section > section');
  window.addEventListener('load', () => {
    requestAnimationFrame(() => {
      document.documentElement.classList.add('lm-scroll-ready');
    });
  }, { once: true });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!page || reduced.matches || !window.IntersectionObserver || !Element.prototype.animate) return;

  // Match the Affiliates entrance cadence from Lumise.com v2/docs/ui/motion.md.
  const presets = {
    title: { duration: 700, distance: 18, stagger: 80, threshold: .2 },
    hero: { duration: 700, distance: 24, stagger: 80, threshold: .2 },
    rise: { duration: 800, distance: 32, threshold: .15 },
    card: { duration: 800, distance: 40, threshold: .15 },
    visual: { duration: 1000, distance: 48, scale: .96, threshold: .15 },
  };
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  const pending = new Map();
  const active = new Map();
  const targets = [];
  let stopped = false;

  function add(element, preset, delay = 0) {
    if (element) targets.push({ element, preset, delay });
  }

  function headingWords(heading) {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    const parts = [];
    for (const node of textNodes) {
      const accent = node.parentElement.closest('.lm-hero-accent');
      // The hero accent owns a continuous background-clip gradient.
      if (accent) {
        if (!parts.includes(accent)) parts.push(accent);
        continue;
      }

      const fragment = document.createDocumentFragment();
      for (const token of node.data.match(/\s+|\S+/g) ?? []) {
        if (/^\s+$/.test(token)) {
          fragment.append(token);
        } else {
          const word = document.createElement('span');
          word.className = 'lm-entrance-word';
          word.textContent = token;
          fragment.append(word);
          parts.push(word);
        }
      }
      node.replaceWith(fragment);
    }
    return parts;
  }

  function reveal(element, presetName, delay) {
    const preset = presets[presetName];
    const words = presetName === 'title' || presetName === 'hero';
    const distance = presetName === 'rise' && matchMedia('(width <= 767px)').matches
      ? 24 : preset.distance;
    const frames = [
      {
        opacity: 0,
        translate: `0 ${distance}px`,
        ...(words ? { filter: 'blur(8px)' } : {}),
        ...(preset.scale ? { scale: preset.scale } : {}),
      },
      {
        opacity: 1,
        translate: '0 0',
        ...(words ? { filter: 'blur(0px)' } : {}),
        ...(preset.scale ? { scale: 1 } : {}),
      },
    ];
    const parts = words ? headingWords(element) : [element];
    const animations = parts.map((part, index) => part.animate(frames, {
      duration: preset.duration,
      delay: delay + index * (preset.stagger ?? 0),
      easing,
      fill: 'backwards',
    }));
    active.set(element, animations);
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      active.delete(element);
    });
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const { target } = entry;
      const item = pending.get(target);
      if (!item || entry.intersectionRatio < presets[item.preset].threshold) continue;
      observer.unobserve(target);
      pending.delete(target);
      target.removeAttribute('data-lm-entrance-pending');
      reveal(target, item.preset, item.delay);
    }
  }, { threshold: [.15, .2] });

  function settle() {
    stopped = true;
    observer.disconnect();
    for (const element of pending.keys()) element.removeAttribute('data-lm-entrance-pending');
    pending.clear();
    for (const animations of active.values()) animations.forEach(animation => animation.cancel());
    active.clear();
  }

  for (const section of page.querySelectorAll(':scope > .shopify-section > section[aria-labelledby]')) {
    const title = document.getElementById(section.getAttribute('aria-labelledby'));
    if (!title) continue;
    const hero = title.tagName === 'H1';
    add(title, hero ? 'hero' : 'title', hero ? 150 : 0);
    const copy = title.parentElement;
    add(copy.querySelector(':scope > .lm-section-eyebrow'), 'rise');
    add(copy.querySelector(':scope > .lm-type-p'), 'rise', hero ? 500 : 90);
  }

  add(page.querySelector('.lm-actions'), 'rise', 850);
  add(page.querySelector('.lm-faqs-heading > .lm-button'), 'rise', 180);
  add(page.querySelector('.lm-brand-grid'), 'rise', 90);
  page.querySelectorAll('.lm-install-actions > a').forEach((button, index) => {
    add(button, 'rise', 180 + index * 90);
  });
  document.querySelectorAll('.lm-footer-brand, .lm-footer-group, .lm-footer-wordmark, .lm-footer-bottom')
    .forEach((item, index) => add(item, 'rise', Math.min(index, 3) * 90));
  page.querySelectorAll('.lm-studio, .lm-options-panel, .lm-ai-mockup-detail, .lm-rotate-viewer')
    .forEach(visual => add(visual, 'visual'));
  page.querySelectorAll(
    '.lm-brands-stats, .lm-how-steps, .lm-live-grid, .lm-features-grid, .lm-rotate-steps, .lm-testimonials-grid, .lm-faqs-list'
  )
    .forEach(group => [...group.children].forEach((item, index) => {
      add(item, 'card', 100 + Math.min(index, 3) * 80);
    }));

  // Category cards, logo track and floating mockups already own their motion.
  requestAnimationFrame(() => {
    if (stopped || reduced.matches) return;
    const visibleTargets = targets.filter(({ element }) =>
      !linkedSection?.contains(element) && element.getBoundingClientRect().bottom > 0
    );
    for (const item of visibleTargets) {
      if (item.element.contains(document.activeElement)) continue;
      item.element.setAttribute('data-lm-entrance-pending', '');
      pending.set(item.element, item);
      observer.observe(item.element);
    }
  });

  function handleTab(event) {
    if (event.key === 'Tab') settle();
  }

  document.addEventListener('keydown', handleTab);
  document.addEventListener('focusin', event => {
    for (const element of pending.keys()) {
      if (!element.contains(event.target)) continue;
      observer.unobserve(element);
      pending.delete(element);
      element.removeAttribute('data-lm-entrance-pending');
    }
    for (const [element, animations] of active) {
      if (element.contains(event.target)) animations.forEach(animation => animation.cancel());
    }
  });
  reduced.addEventListener('change', settle, { once: true });
  window.addEventListener('pagehide', settle, { once: true });
})();
