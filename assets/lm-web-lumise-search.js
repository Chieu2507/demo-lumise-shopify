import { setupDrawer } from './lm-web-lumise-drawer.js?v=69474bdb6a74';
const aliases = {
  'personalized-t-shirt': 't-shirts tshirt tshirts tees áo thun áo phông',
  tshirt: 't-shirts tshirts tees áo thun áo phông',
  cup: 'mugs cups cốc ly',
  'everyday-cotton-tote': 'tote bags túi vải',
  'phone-case': 'phone cases iphone ốp điện thoại',
  'greeting-card': 'cards prints thiệp in',
  cap: 'caps hats mũ nón',
  'baby-shirt': 'baby shirt bodysuit áo trẻ em',
  bottle: 'bottles water bình nước'
};

function normalize(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

function createSearch(products) {
  const catalog = products.map(product => {
    const href = product.querySelector('a').href;
    const slug = new URL(href).pathname.split('/').filter(Boolean).pop();
    const name = product.querySelector('h3').textContent;
    const category = product.dataset.productCategory;
    const plural = /\bmug\b/i.test(name) ? 'mugs' : /\btote\b/i.test(name) ? 'tote bags' : '';
    const terms = normalize([name, aliases[slug], plural, category, category === 'accessories' ? 'gifts' : ''].join(' '));
    return { product, href, name, terms };
  });
  return query => {
    const words = normalize(query).split(' ').filter(Boolean);
    return words.length ? catalog.filter(entry => words.every(word => entry.terms.includes(word))) : [];
  };
}

export function setupSearch(products) {
  const dialog = document.querySelector('#LumiseSearch');
  const input = dialog.querySelector('input');
  const clear = dialog.querySelector('[data-search-clear]');
  const suggestions = dialog.querySelector('[data-search-suggestions]');
  const results = dialog.querySelector('[data-search-results]');
  const list = dialog.querySelector('[data-search-list]');
  const empty = dialog.querySelector('[data-search-empty]');
  const status = dialog.querySelector('[data-search-status]');
  const footer = dialog.querySelector('footer');
  const extras = document.querySelector('[data-cart-extras]')?.content;
  const search = createSearch([...products, ...(extras?.querySelectorAll('[data-product-category]') || [])]);
  function render() {
    const query = input.value.trim();
    const matches = search(query);
    suggestions.hidden = Boolean(query);
    results.hidden = !query;
    clear.hidden = !input.value;
    footer.hidden = matches.length === 0;
    empty.hidden = matches.length > 0;
    status.textContent = query ? matches.length + (matches.length === 1 ? ' result' : ' results') : '';
    list.replaceChildren();
    for (const { product, href, name } of matches.slice(0, 5)) {
      const row = document.createElement('a');
      row.href = href;
      const preview = [...document.querySelectorAll('.lm-mega-items a')].find(card => card.href === href);
      const image = (preview || product).querySelector('img').cloneNode();
      image.alt = '';
      const info = document.createElement('div');
      info.textContent = name;
      info.append(product.querySelector('.lm-featured-meta p').cloneNode(true));
      row.append(image, info);
      list.append(row);
    }
    dialog.querySelector('.lm-search-body').scrollTop = 0;
  }

  const hint = input.placeholder;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let typing;
  function stopHint() {
    clearInterval(typing);
    input.placeholder = hint;
  }
  function startHint() {
    stopHint();
    if (reduced.matches || input.value) return;
    let length = 0;
    input.placeholder = '';
    typing = setInterval(() => {
      input.placeholder = hint.slice(0, ++length);
      if (length >= hint.length) stopHint();
    }, 65);
  }
  dialog.addEventListener('close', stopHint);
  input.addEventListener('input', stopHint);
  reduced.addEventListener('change', stopHint);

  for (const trigger of document.querySelectorAll('[data-open-search]')) {
    trigger.addEventListener('click', () => {
      document.querySelectorAll('.lm-storefront-header details[open]').forEach(menu => menu.open = false);
      render();
      startHint();
      dialog.showModal();
      input.focus({ preventScroll: true });
      input.select();
    });
  }
  setupDrawer(dialog);
  function searchFor(value) {
    input.value = value;
    render();
    input.focus();
  }
  input.addEventListener('input', render);
  clear.addEventListener('click', () => searchFor(''));
  suggestions.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => searchFor(button.textContent));
  });
  dialog.querySelector('form').addEventListener('submit', event => {
    input.value = input.value.trim();
    if (!input.value) {
      event.preventDefault();
      input.focus();
      render();
    }
  });
  dialog.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const items = [...dialog.querySelectorAll('.lm-search-body :is(a,button)')].filter(item => item.offsetWidth);
    const index = items.indexOf(event.target);
    if (index < 0 && event.target !== input) return;
    event.preventDefault();
    const next = index + (event.key === 'ArrowDown' ? 1 : -1);
    (items[next] || input).focus();
  });
  return search;
}
