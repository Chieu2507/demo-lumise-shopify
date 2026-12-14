const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const sweepMotion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');
const buttons = document.querySelectorAll('.lm-button--primary, .lm-button--secondary, [data-featured-filter], .lm-options-tab');

function resetFills() {
  for (const button of buttons) button.dataset.lmFill = 'idle';
}

resetFills();
finePointer.addEventListener('change', resetFills);
sweepMotion.addEventListener('change', resetFills);
window.addEventListener('pageshow', event => { if (event.persisted) resetFills(); });

for (const button of buttons) {
  const mask = document.createElement('span');
  const caption = document.createElement('span');
  mask.className = 'lm-fill-mask';
  mask.setAttribute('aria-hidden', 'true');
  caption.className = 'lm-fill-caption';
  caption.append(...Array.from(button.childNodes, node => node.cloneNode(true)));
  mask.append(caption);
  button.append(mask);

  button.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch' && finePointer.matches && !button.matches(':disabled, [aria-disabled="true"]')) {
      button.dataset.lmFill = 'in';
    }
  });
  const leave = () => {
    if (button.dataset.lmFill === 'in') button.dataset.lmFill = sweepMotion.matches && !button.matches(':focus-visible') ? 'out' : 'idle';
  };
  button.addEventListener('pointerleave', leave);
  button.addEventListener('pointercancel', leave);
  // Once the ellipse clears the top edge, park it below for the next entry.
  button.addEventListener('transitionend', event => {
    if (event.target === mask && event.propertyName === 'transform' && button.dataset.lmFill === 'out') {
      button.dataset.lmFill = 'idle';
    }
  });
}

for (const button of document.querySelectorAll('.lm-storefront-nav > a, .lm-storefront-demo > summary, .lm-stack-pills a')) {
  const label = document.createElement('span');
  label.className = 'lm-roll-label';
  label.append(...button.childNodes);
  const over = label.cloneNode(true);
  over.className = 'lm-roll-over';
  over.setAttribute('aria-hidden', 'true');
  button.append(label, over);
  button.classList.add('lm-roll-button');
}

// Keep the hit area still while the utility icon follows a fine pointer by up to 5px.
for (const tool of document.querySelectorAll('.lm-storefront-tool')) {
  const icon = tool.querySelector('svg');
  const clear = () => {
    icon.style.removeProperty('--lm-tool-x');
    icon.style.removeProperty('--lm-tool-y');
  };
  tool.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || !finePointer.matches || !sweepMotion.matches) return;
    const x = (event.offsetX / tool.clientWidth - .5) * 10;
    const y = (event.offsetY / tool.clientHeight - .5) * 10;
    icon.style.setProperty('--lm-tool-x', x.toFixed(2) + 'px');
    icon.style.setProperty('--lm-tool-y', y.toFixed(2) + 'px');
  });
  tool.addEventListener('pointerleave', clear);
  tool.addEventListener('pointercancel', clear);
  finePointer.addEventListener('change', clear);
  sweepMotion.addEventListener('change', clear);
}
