import { setupSearch } from './lm-web-lumise-search.js?v=search-page-1';

const catalog = document.querySelector('.lm-catalog');
const grid = catalog.querySelector('#CatalogGrid');
const products = Array.from(grid.children);
const filters = [...catalog.querySelectorAll('[data-featured-filter]')];
const sort = catalog.querySelector('select');
const search = setupSearch(products);
const input = catalog.querySelector('.lm-results-intro input');
const empty = catalog.querySelector('.lm-results-empty');
const query = input ? (new URLSearchParams(location.search).get('q') || '').trim() : '';
if (input) input.value = query;
const matching = new Set(query ? search(query).map(entry => entry.product) : products);
const details = products.map(card => ({
  card,
  title: card.querySelector('h3').textContent,
  price: Number(card.querySelector('.lm-featured-meta p').textContent.match(/\$([\d.]+)/)[1])
}));
const orders = {
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
  title: (a, b) => a.title.localeCompare(b.title, 'en')
};

const more = catalog.querySelector('.lm-catalog-more');
const loadMore = more.querySelector('button');
const progress = more.querySelector('progress');
const pageSize = 20;
let limit = pageSize;
let results = products;

function showPage() {
  const shown = Math.min(limit, results.length);
  const visible = new Set(results.slice(0, shown));
  for (const card of products) card.hidden = !visible.has(card);
  more.hidden = results.length <= pageSize;
  loadMore.hidden = shown === results.length;
  progress.max = results.length || 1;
  progress.value = shown;
  more.querySelector('p').textContent = `Showing ${shown} of ${results.length} products`;
}
loadMore.addEventListener('click', () => {
  const firstNew = results[limit];
  limit += pageSize;
  showPage();
  firstNew?.querySelector('a').focus({ preventScroll: true });
});

function reorder() {
  const ordered = [...details];
  if (orders[sort.value]) ordered.sort(orders[sort.value]);
  grid.append(...ordered.map(item => item.card));
  const selected = new Set(results);
  results = ordered.map(item => item.card).filter(card => selected.has(card));
  showPage();
}
function copyCard(product) {
  const card = product.cloneNode(true);
  card.removeAttribute('data-product-category');
  card.removeAttribute('data-lm-reveal-waiting');
  card.hidden = false;
  return card;
}

function filter(category) {
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.featuredFilter === category);
  limit = pageSize;
  results = Array.from(grid.children).filter(card =>
    matching.has(card) && (category === 'all' || card.dataset.productCategory === category));
  if (empty) {
    empty.hidden = results.length > 0;
    const picks = catalog.querySelector('.lm-results-picks');
    picks.hidden = empty.hidden;
    if (!picks.hidden) {
      const suggestions = products.filter(card => category === 'all' || card.dataset.productCategory === category);
      picks.querySelector('ul').replaceChildren(...suggestions.slice(0, 5).map(copyCard));
    }
    empty.querySelector('p').textContent = matching.size
      ? 'Try another category or select All to see every match.'
      : 'Try a different keyword or browse all product demos.';
  }
  showPage();
  const count = results.length;
  catalog.querySelector('[role=status]').textContent = count + (count === 1 ? ' product' : ' products');
}
filters.forEach(button => button.addEventListener('click', () => filter(button.dataset.featuredFilter)));
sort.addEventListener('change', reorder);
catalog.querySelector('.lm-catalog-tools').hidden = false;
filter('all');
reorder();

// Use the cart's history and keep copies out of the menu and filter datasets.
const recentSection = document.querySelector('[data-catalog-recent]');
const recentGrid = recentSection.querySelector('ul');
const cardsByUrl = new Map(products.map(card => [card.querySelector('a').href, card]));
function refreshRecent() {
  let history;
  try {
    history = JSON.parse(localStorage.getItem('lumise.demo.cart.v1'))?.recent;
  } catch { history = []; }
  const urls = [...new Set(Array.isArray(history) ? history : [])]
    .filter(url => cardsByUrl.has(url)).slice(0, 5);
  const items = urls.map(url => copyCard(cardsByUrl.get(url)));
  recentGrid.replaceChildren(...items);
  recentSection.hidden = !items.length;
}
window.addEventListener('pageshow', refreshRecent);
window.addEventListener('storage', event => {
  if (!event.key || event.key === 'lumise.demo.cart.v1') refreshRecent();
});
document.addEventListener('click', event => {
  if (cardsByUrl.has(event.target.closest('a')?.href)) setTimeout(refreshRecent, 0);
}, true);
refreshRecent();

// Keep the select as the source of labels, values and change events.
function setupSort(select) {
  const picker = document.createElement('div');
  picker.className = 'lm-sort-picker';
  picker.innerHTML = `
    <button type="button" class="lm-sort-trigger" aria-expanded="false" aria-controls="CatalogSortOptions">
      <svg aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="M3 7.5 7.5 3m0 0L12 7.5M7.5 3v18m13.5-4.5L16.5 21m0 0L12 16.5m4.5 4.5V3"/>
      </svg>
      <span></span>
      <svg aria-hidden="true" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
        <path d="m5 9 7 7 7-7"/>
      </svg>
    </button>
    <div id="CatalogSortOptions" role="group"></div>`;
  const trigger = picker.querySelector('button');
  const panel = picker.querySelector('[role=group]');
  const label = select.getAttribute('aria-label');
  panel.setAttribute('aria-label', label);
  const buttons = Array.from(select.options, option => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option.textContent;
    button.addEventListener('click', () => {
      select.value = option.value;
      select.dispatchEvent(new Event('change'));
      close();
      trigger.focus({preventScroll:true});
    });
    panel.append(button);
    return button;
  });
  function sync() {
    const text = select.selectedOptions[0].textContent;
    trigger.querySelector('span').textContent = text;
    trigger.setAttribute('aria-label', label + ', ' + text);
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === select.selectedIndex));
  }
  function close() {
    trigger.setAttribute('aria-expanded', 'false');
    panel.inert = true;
  }
  function open() {
    const rect = trigger.getBoundingClientRect();
    const space = innerHeight - rect.bottom - (innerWidth <= 810 ? 80 : 0);
    picker.toggleAttribute('data-above', space < panel.offsetHeight + 8 && rect.top > space);
    panel.inert = false;
    trigger.setAttribute('aria-expanded', 'true');
    buttons[select.selectedIndex].focus({preventScroll:true});
  }
  trigger.addEventListener('click', () => panel.inert ? open() : close());
  picker.addEventListener('keydown', event => {
    const key = event.key;
    if (key === 'Escape' && !panel.inert) {
      event.preventDefault();
      close();
      trigger.focus({preventScroll:true});
    }
    if (!['ArrowDown','ArrowUp','Home','End'].includes(key)) return;
    event.preventDefault();
    if (panel.inert) return open();
    const index = buttons.indexOf(document.activeElement);
    const next = key === 'Home' ? 0 : key === 'End' ? buttons.length - 1 :
      (index + (key === 'ArrowUp' ? -1 : 1) + buttons.length) % buttons.length;
    buttons[next].focus({preventScroll:true});
  });
  for (const type of ['pointerdown', 'focusin']) {
    document.addEventListener(type, event => {
      if (!panel.inert && !picker.contains(event.target)) close();
    });
  }
  select.addEventListener('change', sync);
  window.addEventListener('pageshow', sync);
  close();
  sync();
  select.hidden = true;
  select.after(picker);
}
setupSort(sort);
