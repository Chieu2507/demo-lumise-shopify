import { setupSearch } from './lm-web-lumise-search.js';

const section = document.querySelector('.lm-missing-products');
const heading = section.querySelector('h2');
const products = [...section.querySelectorAll('[data-product-category]')];

function showResults(matches, title) {
  const selected = new Set(matches);
  for (const product of products) product.hidden = !selected.has(product);
  section.dataset.results = '';
  heading.textContent = title;
  section.querySelector('ul').scrollLeft = 0;
  heading.focus({ preventScroll: true });
  section.scrollIntoView();
}

setupSearch(products, matches => showResults(matches, 'Search results'));

document.querySelectorAll('[data-view-group]').forEach(link => {
  link.addEventListener('click', () => {
    const matches = products.filter(product => product.dataset.productCategory === link.dataset.viewGroup);
    if (matches.length) showResults(matches, link.textContent.replace('→', '').trim());
  });
});
