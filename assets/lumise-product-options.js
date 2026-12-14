(() => {
  const section = document.getElementById('try-product-options');
  if (!section) return;
  const tablist = section.querySelector('[role="tablist"]');
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const highlight = tablist.querySelector('.lm-options-tab-highlight');
  const panel = section.querySelector('[role="tabpanel"]');
  const product = section.querySelector('.lm-options-product');
  const mockup = section.querySelector('.lm-options-mockup');
  const artwork = section.querySelector('[data-options-art]');
  const defaultArt = section.querySelector('.lm-options-print svg');
  const remove = section.querySelector('[data-options-remove]');
  const title = document.getElementById('LumiseOptionsProductTitle');
  const text = section.querySelector('[data-options-text]');
  const form = document.getElementById('LumiseOptionsForm');
  const fields = form.elements;
  const status = document.getElementById('LumiseOptionsUploadStatus');
  const sizeOutput = form.querySelector('output');
  const catalog = {
    tee: ['T-shirt', 'Outside is calling'],
    bag: ['tote bag', 'The slow club'],
    mug: ['mug', 'Morning ritual'],
    phone: ['phone case', 'Go explore'],
    card: ['card', 'Wish you were here']
  };
  const designs = Object.fromEntries(Object.entries(catalog).map(([id, [, customText]]) => [id, {
    customText, font: 'sans', fontSize: '30', productColor: 'original',
    textColor: '#193831', printSize: 'medium', artworkUrl: '', artworkName: ''
  }]));
  const fonts = { sans: 'var(--lm-font)', serif: 'Georgia, serif', mono: 'monospace' };
  const tints = {
    original: 'brightness(1)',
    sage: 'sepia(.55) hue-rotate(64deg) saturate(.75) brightness(.80)',
    blue: 'sepia(.72) hue-rotate(155deg) saturate(1) brightness(.79)',
    rose: 'sepia(.62) hue-rotate(283deg) saturate(1.1) brightness(.88)'
  };
  const scales = { small: .76, medium: 1, large: 1.15 };
  let active = 'tee';

  function render() {
    const design = designs[active];
    text.textContent = design.customText;
    sizeOutput.value = design.fontSize;
    product.style.setProperty('--print-font', fonts[design.font]);
    product.style.setProperty('--font-size', design.fontSize);
    product.style.setProperty('--ink', design.textColor);
    product.style.setProperty('--product-tint', tints[design.productColor]);
    product.style.setProperty('--print-scale', scales[design.printSize]);
    artwork.hidden = !design.artworkUrl;
    defaultArt.toggleAttribute('hidden', Boolean(design.artworkUrl));
    remove.hidden = !design.artworkUrl;
    if (design.artworkUrl) {
      if (artwork.getAttribute('src') !== design.artworkUrl) artwork.src = design.artworkUrl;
    } else {
      artwork.removeAttribute('src');
    }
  }

  function moveHighlight(tab) {
    const { offsetWidth, offsetHeight, offsetLeft, offsetTop } = tab;
    if (!offsetWidth || !offsetHeight) return;

    highlight.style.width = `${offsetWidth}px`;
    highlight.style.height = `${offsetHeight}px`;
    highlight.style.translate = `${offsetLeft}px ${offsetTop}px`;
    tablist.setAttribute('data-highlight-ready', '');
  }

  function alignHighlight() {
    moveHighlight(tablist.querySelector('[aria-selected="true"]'));
  }

  alignHighlight();
  if (typeof ResizeObserver === 'function') {
    const tablistObserver = new ResizeObserver(alignHighlight);
    tablistObserver.observe(tablist);
  } else {
    window.addEventListener('resize', alignHighlight);
  }

  function activate(tab) {
    moveHighlight(tab);
    active = tab.dataset.product;
    for (const item of tabs) {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby', tab.id);
    const [label] = catalog[active];
    product.dataset.product = active;
    mockup.src = tab.dataset.mockupUrl;
    mockup.alt = label + ' mockup';
    title.textContent = 'Customize your ' + label;
    const { artworkUrl, artworkName, ...values } = designs[active];
    for (const [field, value] of Object.entries(values)) fields[field].value = value;
    fields.artwork.value = '';
    status.textContent = artworkUrl ? artworkName + ' added to preview.' : '';
    render();
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      const positions = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!(event.key in positions)) return;
      event.preventDefault();
      const next = tabs[positions[event.key]];
      activate(next);
      next.focus();
    });
  }

  form.addEventListener('input', (event) => {
    if (event.target === fields.artwork) return;
    designs[active][event.target.name] = event.target.value;
    render();
  });

  fields.artwork.addEventListener('change', async () => {
    const file = fields.artwork.files[0];
    if (!file) return;
    const selectedProduct = active;
    const design = designs[selectedProduct];
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      if (active !== selectedProduct || fields.artwork.files[0] !== file) {
        URL.revokeObjectURL(url);
        return;
      }
      if (design.artworkUrl) URL.revokeObjectURL(design.artworkUrl);
      design.artworkUrl = url;
      design.artworkName = file.name;
      status.textContent = file.name + ' added to preview.';
      render();
    } catch {
      URL.revokeObjectURL(url);
      if (active !== selectedProduct || fields.artwork.files[0] !== file) return;
      fields.artwork.value = '';
      status.textContent = 'Choose a readable PNG, JPEG, WebP, or GIF image.';
    }
  });

  remove.addEventListener('click', () => {
    const design = designs[active];
    URL.revokeObjectURL(design.artworkUrl);
    design.artworkUrl = '';
    design.artworkName = '';
    fields.artwork.value = '';
    status.textContent = 'Image removed.';
    fields.artwork.focus();
    render();
  });

  form.addEventListener('submit', (event) => event.preventDefault());
  render();
})();
