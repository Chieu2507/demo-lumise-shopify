function displayArtwork(studio) {
  const input = studio.querySelector('[data-lumise-text]');
  const ink = studio.querySelector('[data-lumise-ink]:checked');
  const text = input.value.trim() || 'Your text here';

  for (const artwork of studio.querySelectorAll('[data-lumise-art]')) {
    artwork.textContent = text;
  }
  studio.dataset.ink = ink.value;
}

document.addEventListener('input', (event) => {
  if (!event.target.matches('[data-lumise-text], [data-lumise-ink]')) return;
  const studio = event.target.closest('[data-lumise-studio]');
  if (studio) displayArtwork(studio);
});

document.addEventListener('change', (event) => {
  if (!event.target.matches('[data-lumise-template], [data-lumise-product]')) return;
  const studio = event.target.closest('[data-lumise-studio]');
  if (!studio) return;
  if (event.target.matches('[data-lumise-product]')) {
    studio.dataset.product = event.target.value;
    return;
  }

  const option = event.target.selectedOptions[0];
  if (!option) return;

  studio.querySelector('[data-lumise-text]').value = option.value;
  const ink = studio.querySelector(`[data-lumise-ink][value="${option.dataset.ink}"]`);
  if (ink) ink.checked = true;
  displayArtwork(studio);
});

const desktopDemos = '.lm-header-nav [data-lumise-demos]';
const openMenus = '[data-lumise-menu][open], [data-lumise-demos][open]';

document.addEventListener('pointerenter', (event) => {
  const menu = event.target;
  if (event.pointerType === 'mouse' && menu instanceof HTMLDetailsElement && menu.matches(desktopDemos)) {
    menu.open = true;
  }
}, true);

document.addEventListener('pointerleave', (event) => {
  const menu = event.target;
  if (event.pointerType !== 'mouse' || !(menu instanceof HTMLDetailsElement) || !menu.matches(desktopDemos)) return;
  if (!menu.querySelector('.lm-demo-flyout').contains(document.activeElement)) menu.open = false;
}, true);

document.addEventListener('focusout', (event) => {
  const menu = event.target.closest(desktopDemos);
  if (menu && !menu.contains(event.relatedTarget) && !menu.matches(':hover')) menu.open = false;
});

document.addEventListener('click', (event) => {
  const tool = event.target.closest('[data-lumise-tool]');
  if (tool) {
    const target = document.getElementById(tool.getAttribute('aria-controls'));
    const field = target.matches('fieldset') ? target.querySelector('input:checked') : target;
    field?.focus();
  }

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
  const menu = event.target.closest(openMenus) || document.querySelector(`${desktopDemos}[open]:hover`);
  if (!menu) return;
  event.preventDefault();
  menu.open = false;
  menu.firstElementChild.focus();
});
