import { setupDrawer } from './lm-web-lumise-drawer.js?v=69474bdb6a74';

const sheet = document.getElementById('LumiseMenu');
const nav = sheet.querySelector('nav');
const desktop = document.querySelector('.lm-storefront-nav');
const main = nav.querySelector('[data-panel="main"]');
const categories = nav.querySelector('[data-panel="categories"]');
const promos = nav.querySelector('.lm-menu-promos');
const mobile = matchMedia('(max-width: 810px)');

function row(label, dataset, href) {
  const item = document.createElement(href ? 'a' : 'button');
  if (href) item.href = href;
  else item.type = 'button';
  Object.assign(item.dataset, dataset);
  item.textContent = label;
  return item;
}

// Read labels without the duplicate text used in desktop hover animations.
const support = main.lastElementChild;
for (const a of desktop.querySelectorAll(':scope > a')) {
  support.before(row((a.querySelector('.lm-roll-label') || a).textContent, {}, a.href));
}
for (const a of desktop.querySelectorAll('.lm-submenu li a')) {
  categories.append(row(a.textContent, {}, a.getAttribute('href')));
}
for (const group of desktop.querySelectorAll('[data-collection]')) {
  const key = group.dataset.collection;
  const label = group.textContent.trim();
  promos.before(row(label, {next: key}));
  const panel = document.createElement('div');
  panel.hidden = true;
  panel.dataset.panel = key;
  const list = document.createElement('div');
  list.className = 'lm-menu-products';
  panel.append(row(label, {back: ''}), list);
  for (const card of document.querySelectorAll('.lm-featured-grid [data-product-category="'+key+'"] .lm-featured-card')) {
    const link = row(card.querySelector('h3').textContent, {product:''}, card.href);
    const price = document.createElement('small');
    price.textContent = card.querySelector('.lm-featured-meta p').firstElementChild?.textContent || card.querySelector('.lm-featured-meta p').textContent;
    link.append(price);
    link.prepend(card.querySelector('img').cloneNode());
    list.append(link);
  }
  panel.append(row('View all ' + label.toLowerCase() + ' →', {viewGroup:key}, '#live-demos'));
  nav.append(panel);
}

for (const a of sheet.querySelectorAll('.lm-menu-account a:empty')) {
  const icon = document.querySelector('.announcement-socials [aria-label="'+a.ariaLabel+'"] svg');
  if (icon) a.append(icon.cloneNode(true));
}
const picker = document.getElementById('LumiseLocale');
const options = picker.querySelector('.lm-locale-options');
setupDrawer(picker);
for (const locale of document.querySelectorAll('.announcement-bar [data-localization]')) {
  const name = locale.querySelector('ul').getAttribute('aria-label');
  const trigger = row('', {});
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', picker.id);
  function syncChoice() {
    trigger.textContent = locale.querySelector('[data-localization-label]').textContent;
    trigger.setAttribute('aria-label', name + ', ' + trigger.textContent);
  }
  syncChoice();
  locale.addEventListener('click', syncChoice);
  trigger.addEventListener('click', () => {
    picker.querySelector('h2').textContent = name;
    options.replaceChildren();
    for (const choice of locale.querySelectorAll('.localization-option')) {
      const button = row(choice.dataset.value, {});
      button.setAttribute('aria-pressed', choice.getAttribute('aria-checked'));
      button.addEventListener('click', () => {
        choice.click();
        picker.close();
      });
      options.append(button);
    }
    picker.showModal();
    options.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  });
  sheet.querySelector('.lm-menu-locales').append(trigger);
}

const stack = [];
let active = main;
function show(panel, focus, reverse) {
  active.hidden = true;
  active = panel;
  active.hidden = false;
  focus.focus({preventScroll:true});
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = [...active.children].flatMap(item => item.matches('.lm-menu-promos, .lm-menu-products') ? [...item.children] : [item]);
  items.forEach((item,i) => {
    item.getAnimations().forEach(animation => animation.cancel());
    item.animate([{opacity:0,transform:'translateX('+(reverse?40:-40)+'px)'},{opacity:1,transform:'none'}],
      {duration:600,delay:Math.min(i,6)*40,easing:'cubic-bezier(.22,.72,.28,1)',fill:'backwards'});
  });
}
function back() {
  const previous = stack.pop();
  show(previous.panel, previous.trigger, true);
}
nav.addEventListener('click', event => {
  const link = event.target.closest('button,a');
  if (!link) return;
  if (link.hasAttribute('data-back')) return back();
  if (link.dataset.next) {
    stack.push({panel:active, trigger:link});
    const panel = nav.querySelector('[data-panel="'+link.dataset.next+'"]');
    show(panel, panel.firstElementChild, false);
    (panel.querySelector('.lm-menu-products') || panel).scrollTop = 0;
  }
  if (link.dataset.viewGroup) document.querySelector('[data-featured-filter="'+link.dataset.viewGroup+'"]').click();
});
sheet.addEventListener('cancel', event => {
  if (stack.length) { event.preventDefault(); back(); }
});
setupDrawer(sheet);
document.querySelector('.lm-mobile-menu').addEventListener('click', () => {
  active.hidden = true;
  active = main;
  main.hidden = false;
  stack.length = 0;
  sheet.showModal();
  main.scrollTop = 0;
});
mobile.addEventListener('change', () => {
  if (!mobile.matches) { picker.close(); sheet.close(); }
});

// A modal makes siblings inert. Move the original dock with its handlers and
// live cart count into the active sheet, then return it to the sticky header.
const dock = document.querySelector('.lm-storefront-mobile');
const home = dock.parentElement;
const drawers = [sheet, document.getElementById('LumiseSearch')];
function syncDock() {
  const current = mobile.matches && drawers.find(dialog => dialog.open);
  const target = current || home;
  if (dock.parentElement !== target) {
    const focused = dock.contains(document.activeElement) && document.activeElement;
    target.append(dock);
    if (focused) focused.focus({preventScroll:true});
  }
  for (const trigger of dock.querySelectorAll('[aria-controls]')) {
    trigger.setAttribute('aria-expanded', String(current?.id === trigger.getAttribute('aria-controls')));
  }
}
const observer = new MutationObserver(syncDock);
for (const dialog of drawers) observer.observe(dialog, {attributes:true, attributeFilter:['open']});
mobile.addEventListener('change', syncDock);
dock.addEventListener('click', event => {
  const trigger = event.target.closest('button');
  const current = dock.closest('dialog[open]');
  if (!current || !trigger) return;
  const next = document.getElementById(trigger.getAttribute('aria-controls'));
  if (next === current) {
    event.stopPropagation();
  } else if (next) {
    for (const panel of [current, next]) {
      panel.setAttribute('data-switching', '');
      requestAnimationFrame(() => {
        const animations = panel.getAnimations({subtree:true}).filter(a => a.animationName === 'lm-sheet-content');
        Promise.allSettled(animations.map(a => a.finished)).then(() => panel.removeAttribute('data-switching'));
      });
    }
  }
  current.close();
}, true);
