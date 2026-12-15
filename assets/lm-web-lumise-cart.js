import { setupDrawer } from './lm-web-lumise-drawer.js?v=69474bdb6a74';

const dialog = document.querySelector('#LumiseCart');
setupDrawer(dialog);
const find = selector => dialog.querySelector(selector);
const tabs = [...dialog.querySelectorAll('[role=tab]')];
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const price = cents => money.format(cents / 100);
const catalog = new Map();
const storageKey = 'lumise.demo.cart.v1';
const note = find('textarea');
const page = document.querySelector('.lm-basket');
const pageNote = page?.querySelector('textarea');
const pageLines = page?.querySelector('[data-page-lines]');
const extras = document.querySelector('[data-cart-extras]')?.content;
const productSelector = '.lm-featured-product[data-product-category]';
let suggestion = 0;
let review = false;

function button(label, action, name = label) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  el.setAttribute('aria-label', name);
  el.addEventListener('click', action);
  return el;
}

for (const item of [...document.querySelectorAll(productSelector), ...extras?.querySelectorAll(productSelector) || []]) {
  const link = item.querySelector('a');
  const name = item.querySelector('h3').textContent;
  const amount = item.querySelector('.lm-featured-meta p').textContent.match(/\$([\d.]+)/);
  if (!amount) continue;
  const id = link.href;
  catalog.set(id, { name, cents: Math.round(Number(amount[1]) * 100), image: item.querySelector('img') });
}

function load() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Session only. */ }
  const quantities = new Map();
  for (const id of catalog.keys()) {
    const qty = saved?.items?.[id];
    if (Number.isInteger(qty) && qty > 0 && qty <= 99) quantities.set(id, qty);
  }
  const recent = Array.isArray(saved?.recent) ? saved.recent.filter(id => catalog.has(id)) : [];
  note.value = typeof saved?.note === 'string' ? saved.note : '';
  return { quantities, recent };
}
let state = load();
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({items: Object.fromEntries(state.quantities), recent: state.recent, note: note.value}));
  } catch { /* Keep the in-memory cart available. */ }
}
window.addEventListener('storage', event => {
  if (event.key === storageKey) { state = load(); render(); }
});
note.addEventListener('input', () => {
  if (pageNote) pageNote.value = note.value;
  save();
});
pageNote?.addEventListener('input', () => {
  note.value = pageNote.value;
  save();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) { state = load(); render(); }
});
function remember(id) {
  state.recent = [id, ...state.recent.filter(url => url !== id)].slice(0, 8);
  save();
}
document.addEventListener('click', event => {
  const id = event.target.closest('a')?.href;
  if (catalog.has(id)) remember(id);
}, true);

function selectTab(tab) {
  for (const button of tabs) {
    button.setAttribute('aria-selected', String(button === tab));
    button.tabIndex = button === tab ? 0 : -1;
    document.getElementById(button.getAttribute('aria-controls')).hidden = button !== tab;
  }
}
tabs.forEach((tab, index) => {
  tab.onclick = () => selectTab(tab);
  tab.onkeydown = event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    selectTab(tabs[1-index]);
    tabs[1-index].focus();
  };
});
function openCart(preview = false) {
  document.querySelectorAll('.lm-storefront-header details[open]').forEach(menu => menu.open = false);
  review = preview;
  selectTab(tabs[0]);
  render();
  dialog.showModal();
  find('.lm-cart-scroll').scrollTop = 0;
}
document.querySelectorAll('[data-open-cart]').forEach(el => el.onclick = () => openCart());
for (const group of document.querySelectorAll('.lm-mega-side [data-collection]')) {
  const link = document.createElement('a');
  link.href = '#live-demos';
  link.append(group.querySelector('img').cloneNode(), group.textContent);
  link.dataset.viewGroup = group.dataset.collection;
  link.onclick = () => document.querySelector('[data-featured-filter="' + group.dataset.collection + '"]')?.click();
  find('[data-cart-collections]').append(link);
}

function change(id, delta) {
  const qty = Math.min(99, (state.quantities.get(id) || 0) + delta);
  if (qty > 0) state.quantities.set(id, qty);
  else state.quantities.delete(id);
  if (!state.quantities.size) { note.value = ''; review = false; }
  if (delta > 0) remember(id);
  else save();
  render();
}

function line(id, qty, onPage = false) {
  const { name, image, cents } = catalog.get(id);
  const row = document.createElement('div');
  row.className = 'lm-cart-line';
  const product = document.createElement('a');
  product.href = id;
  const preview = [...document.querySelectorAll('.lm-mega-items a')].find(card => card.href === id);
  const photo = (preview || image.parentElement).querySelector('img').cloneNode();
  const label = document.createElement('span');
  const cost = document.createElement('small');
  cost.textContent = qty > 1 ? qty + ' × ' + price(cents) + ' = ' + price(cents * qty) : price(cents);
  label.append(name, cost);
  product.append(photo, label);
  row.append(product);
  if (!qty) {
    row.append(button('+ Add', () => {
      change(id, 1);
      selectTab(tabs[0]);
      review = false;
      tabs[0].focus();
    }, 'Add ' + name + ' to cart'));
  } else if (onPage || !review) {
    const controls = document.createElement('div');
    controls.className = 'lm-qty';
    const adjust = delta => {
      change(id, delta);
      const list = onPage ? pageLines : find('[data-lines]');
      const replacement = [...list.children].find(el => el.querySelector('a').href === id);
      const target = replacement?.querySelectorAll('button')[delta < 0 ? 0 : 1];
      const fallback = onPage ? page.querySelector('h1') : tabs[0];
      (target && !target.disabled ? target : replacement?.querySelector('button:enabled') || fallback).focus({preventScroll:true});
    };
    const minus = button('−', () => adjust(-1), 'Decrease ' + name);
    const plus = button('+', () => adjust(1), 'Increase ' + name);
    minus.disabled = qty === 1;
    plus.disabled = qty === 99;
    controls.append(minus, String(qty), plus, button('Remove', () => adjust(-qty), 'Remove ' + name));
    row.append(controls);
  }
  return row;
}

function suggest() {
  const options = [...catalog.keys()].filter(id => !state.quantities.has(id));
  find('.lm-cart-related').hidden = !options.length || review;
  if (!options.length) return;
  suggestion = (suggestion + options.length) % options.length;
  find('[data-prev]').disabled = find('[data-next]').disabled = options.length < 2;
  find('[data-recommendation]').replaceChildren(line(options[suggestion]));
}
find('[data-prev]').onclick = () => { suggestion--; suggest(); };
find('[data-next]').onclick = () => { suggestion++; suggest(); };

function render() {
  const entries = [...state.quantities];
  const count = entries.reduce((sum,[,qty]) => sum + qty, 0);
  const total = entries.reduce((sum,[id,qty]) => sum + catalog.get(id).cents * qty, 0);
  document.querySelectorAll('[data-cart-count]').forEach(badge => {
    badge.hidden = !count;
    badge.textContent = count;
    badge.parentElement.setAttribute('aria-label', 'Cart, ' + count + ' items');
  });
  find('sup').textContent = count || '';
  find('.lm-cart-empty').hidden = !!count;
  find('.lm-cart-content').hidden = !count;
  find('[data-lines]').replaceChildren(...entries.map(([id,qty]) => line(id,qty)));
  find('[data-total]').textContent = price(total);
  find('[role=status]').textContent = count + ' items, subtotal ' + price(total);
  find('.lm-shipping p').textContent = total >= 4000 ? 'You qualify for free shipping.' : 'Add ' + price(4000-total) + ' more for free shipping.';
  find('progress').value = Math.min(total, 4000);
  find('#CartHistory').replaceChildren(...state.recent.map(id => line(id)));
  if (!state.recent.length) find('#CartHistory').textContent = 'Products you open will appear here.';
  find('details').hidden = review;
  const reviewButton = find('[data-review]');
  reviewButton.firstChild.textContent = review ? 'Back to cart' : 'Review order →';
  const caption = reviewButton.querySelector('.lm-fill-caption');
  if (caption) caption.textContent = reviewButton.firstChild.textContent;
  find('footer p').textContent = review ? 'Order preview only. No order has been placed.' : 'Demo cart · No payment will be taken.';
  if (page) {
    page.querySelector('[data-empty]').hidden = !!count;
    page.querySelector('.lm-basket-body').hidden = !count;
    pageLines.replaceChildren(...entries.map(([id, qty]) => line(id, qty, true)));
    pageNote.value = note.value;
    page.querySelector('.lm-shipping p').textContent = find('.lm-shipping p').textContent;
    page.querySelector('progress').value = find('progress').value;
    page.querySelector('[role=status] span').textContent = 'Subtotal (' + count + (count === 1 ? ' item)' : ' items)');
    page.querySelector('[role=status] strong').textContent = price(total);
  }
  suggest();
}
find('[data-review]').onclick = () => {
  review = !review;
  render();
  find('.lm-cart-scroll').scrollTop = 0;
};
render();

if (page) {
  page.querySelector('aside button').onclick = () => openCart(true);
  dialog.querySelectorAll('.lm-view-cart').forEach(link => link.hidden = true);
  const picks = document.querySelector('.lm-basket-picks');
  const cards = [...picks.querySelectorAll(productSelector)];
  const heading = picks.querySelector('h2');
  function display(matches, title) {
    const shown = new Set(matches);
    cards.forEach(card => card.hidden = !shown.has(card));
    heading.textContent = title;
    heading.focus({preventScroll: true});
    picks.scrollIntoView();
  }
  for (const [index, card] of cards.entries()) {
    card.hidden = index >= 5;
    const id = card.querySelector('a').href;
    card.append(button('Add to cart', () => {
      change(id, 1);
      page.querySelector('h1').focus({preventScroll: true});
      page.scrollIntoView();
    }, 'Add ' + catalog.get(id).name + ' to cart'));
  }
  document.querySelectorAll('[data-view-group]').forEach(link => {
    link.addEventListener('click', () => {
      const matches = cards.filter(card => card.dataset.productCategory === link.dataset.viewGroup);
      if (matches.length) display(matches, link.textContent.replace('→', '').trim());
    });
  });
  import('./lm-web-lumise-search.js').then(({setupSearch}) => {
    setupSearch(cards, matches => display(matches, 'Search results'));
  });
}
