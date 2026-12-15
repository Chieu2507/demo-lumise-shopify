import { setupSearch } from './lm-web-lumise-search.js';

const catalog = document.querySelector('.lm-catalog');
const grid = catalog.querySelector('.lm-featured-grid');
const products = Array.from(grid.children);
const filters = [...catalog.querySelectorAll('[data-featured-filter]')];
const sort = catalog.querySelector('select');
const reset = catalog.querySelector('.lm-search-reset');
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

function reorder() {
  const ordered = [...details];
  if (orders[sort.value]) ordered.sort(orders[sort.value]);
  grid.append(...ordered.map(item => item.card));
}
function filter(category, matches, query) {
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.featuredFilter === category);
  reset.hidden = !matches;
  reset.textContent = matches ? 'Clear search “' + query + '” ×' : '';
  let count = 0;
  for (const card of products) {
    card.hidden = matches ? !matches.includes(card) : category !== 'all' && card.dataset.productCategory !== category;
    if (!card.hidden) count++;
  }
  catalog.querySelector('[role=status]').textContent = count + (count === 1 ? ' product' : ' products');
}
filters.forEach(button => button.addEventListener('click', () => filter(button.dataset.featuredFilter)));
sort.addEventListener('change', reorder);
reset.addEventListener('click', () => {
  filter('all');
  filters[0].focus();
});
setupSearch(products, (matches, query) => {
  filter(null, matches, query);
  reset.focus({preventScroll:true});
  catalog.scrollIntoView({block:'start'});
});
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
  const items = urls.map(url => {
    const card = cardsByUrl.get(url).cloneNode(true);
    card.removeAttribute('data-product-category');
    card.removeAttribute('data-lm-reveal-waiting');
    card.hidden = false;
    return card;
  });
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
