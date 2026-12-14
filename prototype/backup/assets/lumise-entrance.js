(() => {
  window.addEventListener('load', () => {
    requestAnimationFrame(() => document.documentElement.classList.add('lm-scroll-ready'));
  }, { once: true });

  const page = document.querySelector('#MainContent');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!page || reducedMotion.matches || !window.IntersectionObserver || !Element.prototype.animate) return;

  const mobile = matchMedia('(max-width: 767px)');
  const presets = {
    title: { duration: 700, distance: 18, stagger: 100 },
    rise: { duration: 800, distance: 32, mobileDistance: 24, stagger: 100 },
    item: { duration: 800, distance: 40, stagger: 140 },
    visual: { duration: 1000, distance: 48, scale: .96, stagger: 100 },
    fade: { duration: 800, distance: 0, stagger: 140 },
  };
  const waiting = new Map();
  const playing = new Map();
  const nextStart = new WeakMap();
  const viewport = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) playing.get(target)?.cancel();
    }
  });

  const entrance = new IntersectionObserver(entries => {
    const visible = entries.filter(({ target, isIntersecting }) =>
      isIntersecting && waiting.has(target) && !target.closest('[hidden], [inert]')
    ).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

    // Align items in the same visual row before sequencing by horizontal position.
    const rows = [];
    for (const entry of visible) {
      const row = rows.at(-1);
      const { top, bottom } = entry.boundingClientRect;
      if (row && top <= row.top + 24 && top < row.bottom && bottom > row.top) {
        row.entries.push(entry);
      } else {
        rows.push({ top, bottom, entries: [entry] });
      }
    }

    const now = performance.now();
    let nextInBatch = now + 60;
    for (const row of rows) {
      row.entries.sort((a, b) => a.boundingClientRect.left - b.boundingClientRect.left);
      for (const { target } of row.entries) {
        const { preset, owner } = waiting.get(target);
        release(target);
        if (target.contains(document.activeElement)) continue;

        const start = Math.max(nextInBatch, nextStart.get(owner) ?? 0);
        nextInBatch = start + preset.stagger;
        nextStart.set(owner, nextInBatch);
        const distance = (mobile.matches && preset.mobileDistance) || preset.distance;
        const frames = [{ opacity: 0 }, { opacity: 1 }];
        if (distance) {
          frames[0].translate = '0 ' + distance + 'px';
          frames[1].translate = '0 0';
        }
        if (preset.scale) {
          frames[0].scale = preset.scale;
          frames[1].scale = 1;
        }
        const animation = target.animate(frames, {
          id: 'lm-entrance',
          duration: preset.duration,
          delay: start - now,
          easing: 'cubic-bezier(.22, 1, .36, 1)',
          fill: 'backwards',
        });
        playing.set(target, animation);
        viewport.observe(target);
        const finish = () => {
          viewport.unobserve(target);
          playing.delete(target);
        };
        animation.finished.then(finish, finish);
      }
    }
  }, { rootMargin: '-48px 0px' });

  function register(preset, selector, scope = page) {
    for (const target of scope.querySelectorAll(selector)) {
      waiting.set(target, {
        preset: presets[preset],
        owner: target.closest('section, footer, .lm-samples') || target.parentElement,
      });
      target.setAttribute('data-lm-reveal-waiting', '');
      entrance.observe(target);
    }
  }

  function release(target) {
    target.removeAttribute('data-lm-reveal-waiting');
    waiting.delete(target);
    entrance.unobserve(target);
  }

  register('title', '.lm-split-hero-copy[data-current] h1, .lm-section-title, #LumiseOptionsProductTitle');
  register('rise', [
    '.lm-split-hero-copy[data-current] > p',
    '.lm-proof-intro > p',
    '.lm-showcase-eyebrow:not(.lm-split-hero-copy *)',
    '.lm-story-count',
    '.lm-what-statement',
    '.lm-options-heading > .lm-type-p',
    '.lm-options-controls > fieldset',
    '.lm-options-field-group > div, .lm-options-color-row > fieldset',
    '.lm-compare-heading > p:not(.lm-showcase-eyebrow)',
  ].join(', '));
  register('item', '.lm-proof-stat, .lm-featured-product');
  // Fade controls in place so their hit areas stay stable as they appear.
  register('fade', [
    '.lm-split-hero-copy[data-current] > a, .lm-split-hero-controls',
    '.lm-story-content > a, .lm-featured-heading > a, .lm-options-actions',
    '[data-featured-filter], .lm-story-tabs button, .lm-options-tab',
  ].join(', '));
  register('fade', '[data-hero-visual][data-current] .lm-split-hero-products');
  register('visual', '.lm-options-stage, .lm-compare-stage');
  // Preserve the positions driven by the sticky stack, parallax and marquee.
  register('fade', '.lm-stack-card, .lm-story-gallery, .lm-story-mobile-art, .lm-samples');
  register('title', '.lm-storefront-footer-action h2', document);
  register('rise', '.lm-storefront-footer-brand > p, .lm-storefront-footer-links h2', document);
  register('fade', '.lm-storefront-footer-brand > a, .lm-storefront-footer-action > a', document);
  register('item', '.lm-storefront-footer-links li, .lm-storefront-footer-bottom > *', document);

  document.addEventListener('focusin', event => {
    const keyboardFocus = event.target.matches(':focus-visible');
    for (let target = event.target; target; target = target.parentElement) {
      if (waiting.has(target)) release(target);
      if (keyboardFocus) playing.get(target)?.cancel();
    }
  });

  function settle() {
    entrance.disconnect();
    viewport.disconnect();
    for (const target of waiting.keys()) target.removeAttribute('data-lm-reveal-waiting');
    for (const animation of playing.values()) animation.cancel();
    waiting.clear();
    playing.clear();
  }

  reducedMotion.addEventListener('change', settle, { once: true });
  window.addEventListener('pagehide', settle, { once: true });
})();
