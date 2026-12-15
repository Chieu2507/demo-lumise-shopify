import { setupDrawer } from './lm-web-lumise-drawer.js?v=69474bdb6a74';

const dialog = document.querySelector('#LumiseCart');
setupDrawer(dialog);
const find = selector => dialog.querySelector(selector);
const tabs = [...dialog.querySelectorAll('[role=tab]')];
const root = window.Shopify?.routes?.root || '/';
const price = (cents, currency = cart.currency) => new Intl.NumberFormat('en-US', {style:'currency', currency}).format(cents / 100);
const catalog = new Map();
const storageKey = 'lumise.demo.cart.v1';
const note = find('textarea');
const page = document.querySelector('.lm-basket');
const pageNote = page?.querySelector('textarea');
const pageLines = page?.querySelector('[data-page-lines]');
const extras = document.querySelector('[data-cart-extras]')?.content;
const productSelector = '.lm-featured-product[data-product-category]';
let suggestion = 0;
let cart = {items: [], item_count: 0, total_price: 0, currency: 'USD'};
const tee = document.querySelector('[data-tee]');
const checkout = [...document.querySelectorAll('[data-checkout]')];
let busy = false;
let noteDirty = false;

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

function readHistory() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; } catch { return {}; }
}
function remember(id) {
  const saved = readHistory();
  const recent = Array.isArray(saved.recent) ? saved.recent : [];
  saved.recent = [id, ...recent.filter(url => url !== id)].slice(0, 8);
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch { /* Storage unavailable. */ }
}
document.addEventListener('click', event => {
  const id = event.target.closest('a')?.href;
  if (catalog.has(id)) remember(id);
}, true);

async function request(path, body) {
  const response = await fetch(root + path + '.js', body ? {
    method: 'POST', ...(body instanceof FormData ? {body} : {headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)})
  } : {cache: 'no-store'});
  const data = await response.json();
  if (!response.ok || data.errors) throw new Error(data.description || data.message || 'Cart unavailable');
  return data;
}
function report(message) {
  const host = dialog.open ? find('#CartItems') : tee || page || find('#CartItems');
  let alert = host.querySelector('[role=alert]');
  if (!alert && message) {
    alert = document.createElement('p');
    alert.setAttribute('role','alert');
    host.prepend(alert);
  }
  if (alert) alert.textContent = message;
}
async function perform(action) {
  if (busy) return;
  busy = true;
  checkout.forEach(el => el.disabled = true);
  report('');
  try { await action(); }
  catch (error) { report(error.message || 'Please refresh the page and try again.'); }
  finally {
    busy = false;
    checkout.forEach(el => el.disabled = !cart.item_count);
  }
}
async function refresh() {
  cart = await request('cart');
  if (!noteDirty) note.value = cart.note || '';
  render();
}
let noteTimer;
async function saveNote() {
  clearTimeout(noteTimer);
  if (!noteDirty) return;
  const value = note.value;
  await request('cart/update', {note:value});
  noteDirty = note.value !== value;
}
for (const field of [note, pageNote].filter(Boolean)) {
  field.oninput = () => {
    note.value = field.value;
    if (pageNote) pageNote.value = field.value;
    noteDirty = true;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => perform(saveNote), 600);
  };
}
for (const el of checkout) el.onclick = () => perform(async () => {
  await saveNote();
  location.assign(root + 'checkout');
});
window.addEventListener('pageshow', event => { if (event.persisted) perform(async () => { await refresh(); if (tee) setupTee(); }); });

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
function openCart() {
  document.querySelectorAll('.lm-storefront-header details[open]').forEach(menu => menu.open = false);
  perform(refresh);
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

function applyPrint(el, properties) {
  el.textContent = properties.Message;
  el.dataset.ink = properties['Ink color'] || 'Cream';
  el.dataset.lettering = properties.Lettering || 'Modern';
  // Reserve the same printable width in the gallery and cart preview.
  if (el.hasAttribute('data-proof')) return;
  el.style.fontSize = '3cqw';
  if (el.scrollWidth > el.clientWidth && el.clientWidth) {
    el.style.fontSize = (2.95 * el.clientWidth / el.scrollWidth) + 'cqw';
  }
}

function shopPhoto(value) {
  if (!value) return '';
  try {
    const url = new URL(value, location.origin);
    if (url.protocol === 'https:' && (url.origin === location.origin || url.hostname === 'cdn.shopify.com' || url.hostname.endsWith('.shopifycdn.com'))) return url.href;
  } catch { /* Ignore malformed line properties. */ }
  return '';
}

function setPet(frame, src) {
  let pet = frame.querySelector('.lm-pet-print');
  if (!src) {
    frame.querySelector('.lm-fabric')?.remove();
    return pet?.remove();
  }
  if (!pet) {
    pet = new Image();
    pet.alt = 'Custom pet print';
    pet.className = 'lm-pet-print';
    // Sample the plain fabric below the existing print, preserving the shirt texture.
    const fabric = document.createElement('div');
    fabric.className = 'lm-fabric';
    fabric.style.backgroundImage = 'url("' + frame.querySelector('img').src + '")';
    frame.append(fabric, pet);
  }
  if (pet.src !== src) pet.src = src;
}

function previewDesign(item, view = 'front', localPhoto = '') {
  const modal = document.createElement('dialog');
  modal.className = 'lm-design-preview';
  modal.setAttribute('aria-label','Preview design');
  const frame = document.createElement('div');
  frame.className = 'lm-tee-photo';
  modal.dataset.view = view;
  const img = new Image();
  img.src = item.image;
  img.alt = item.product_title;
  const caption = document.createElement('span');

  frame.append(img, caption);
  setPet(frame, localPhoto || shopPhoto(item.properties['Pet photo']));
  modal.append(frame, button('×', () => modal.close(), 'Close preview'));
  modal.onclose = () => modal.remove();
  modal.onclick = e => { if (e.target === modal) modal.close(); };
  document.body.append(modal);
  modal.showModal();
  applyPrint(caption, item.properties);
}

function line(id, item, onPage = false) {
  const row = document.createElement('div');
  row.className = 'lm-cart-line';
  const product = document.createElement('a');
  product.href = id;
  const name = item ? item.title : catalog.get(id).name;
  const photo = new Image();
  photo.alt = '';
  photo.src = item ? item.image || '' : catalog.get(id).image.src;
  const label = document.createElement('span');
  const cost = document.createElement('small');
  cost.textContent = item ? price(item.final_price) : price(catalog.get(id).cents, 'USD');
  label.append(name, cost);
  product.append(photo, label);
  row.append(product);
  if (!item) return row;
  row.dataset.key = item.key;
  if (item.handle === 'personalized-t-shirt' && item.properties?.Message) {
    const pet = shopPhoto(item.properties['Pet photo']);
    if (pet) {
      const thumb = document.createElement('div');
      thumb.className = 'lm-pet-thumb';
      photo.replaceWith(thumb);
      thumb.append(photo);
      setPet(thumb, pet);
    }
    const info = document.createElement('div');
    info.className = 'lm-cart-design';
    const actions = document.createElement('div');
    const edit = document.createElement('a');
    const url = new URL(id, location.origin);
    url.searchParams.set('edit', item.key);
    edit.href = url.href;
    edit.textContent = 'Edit design';
    actions.append(edit, button('Preview design', () => previewDesign(item)));
    info.append(product, actions);
    row.replaceChildren(info);
    const message = document.createElement('small');
    message.textContent = [item.properties.Size && 'Size ' + item.properties.Size, item.properties.Message].filter(Boolean).join(' · ');
    label.append(message);
    if (item.properties.Lettering) {
      const print = document.createElement('small');
      print.textContent = [item.properties.Lettering, item.properties['Ink color']].filter(Boolean).join(' · ');
      label.append(print);
    }
  }
  const controls = document.createElement('div');
  controls.className = 'lm-qty';
  const adjust = quantity => perform(async () => {
    cart = await request('cart/change', {id:item.key, quantity});
    render();
    const list = onPage ? pageLines : find('[data-lines]');
    const replacement = [...list.children].find(el => el.dataset.key === item.key);
    const target = replacement?.querySelectorAll('.lm-qty button')[quantity < item.quantity ? 0 : 1];
    const fallback = onPage ? page.querySelector('h1') : tabs[0];
    (target && !target.disabled ? target : replacement?.querySelector('.lm-qty button:enabled') || fallback).focus({preventScroll:true});
  });
  const minus = button('−', () => adjust(item.quantity - 1), 'Decrease ' + name);
  const plus = button('+', () => adjust(item.quantity + 1), 'Increase ' + name);
  minus.disabled = item.quantity === 1;
  controls.append(minus, String(item.quantity), plus, button('Remove', () => adjust(0), 'Remove ' + name));
  row.append(controls);
  return row;
}

function suggest() {
  const options = [...catalog.keys()].filter(id => !cart.items.some(item => new URL(id).pathname === new URL(item.url, location.origin).pathname));
  find('.lm-cart-related').hidden = !options.length;
  if (!options.length) return;
  suggestion = (suggestion + options.length) % options.length;
  find('[data-prev]').disabled = find('[data-next]').disabled = options.length < 2;
  find('[data-recommendation]').replaceChildren(line(options[suggestion]));
}
find('[data-prev]').onclick = () => { suggestion--; suggest(); };
find('[data-next]').onclick = () => { suggestion++; suggest(); };

function render() {
  const {items:entries, item_count:count, total_price:total} = cart;
  const history = readHistory().recent;
  const recent = Array.isArray(history) ? history.filter(id => catalog.has(id)) : [];
  document.querySelectorAll('.lm-shipping').forEach(el => el.hidden = cart.currency !== 'USD');
  document.querySelectorAll('[data-cart-count]').forEach(badge => {
    badge.hidden = !count;
    badge.textContent = count;
    badge.parentElement.setAttribute('aria-label', 'Cart, ' + count + ' items');
  });
  find('sup').textContent = count || '';
  find('.lm-cart-empty').hidden = !!count;
  find('.lm-cart-content').hidden = !count;
  find('[data-lines]').replaceChildren(...entries.map(item => line(item.url,item)));
  find('[data-total]').textContent = price(total);
  find('[role=status]').textContent = count + ' items, subtotal ' + price(total);
  find('.lm-shipping p').textContent = total >= 4000 ? 'You qualify for free shipping.' : 'Add ' + price(4000-total) + ' more for free shipping.';
  find('progress').value = Math.min(total, 4000);
  find('#CartHistory').replaceChildren(...recent.map(id => line(id)));
  if (!recent.length) find('#CartHistory').textContent = 'Products you open will appear here.';
  if (page) {
    page.querySelector('[data-empty]').hidden = !!count;
    page.querySelector('.lm-basket-body').hidden = !count;
    pageLines.replaceChildren(...entries.map(item => line(item.url, item, true)));
    pageNote.value = note.value;
    page.querySelector('.lm-shipping p').textContent = find('.lm-shipping p').textContent;
    page.querySelector('progress').value = find('progress').value;
    page.querySelector('[role=status] span').textContent = 'Subtotal (' + count + (count === 1 ? ' item)' : ' items)');
    page.querySelector('[role=status] strong').textContent = price(total);
  }
  suggest();
}
function setupTee() {
  const input = tee.querySelector('#TeeMessage');
  const quantity = tee.elements.quantity;
  const submit = tee.querySelector('[type=submit]');
  const editKey = new URLSearchParams(location.search).get('edit');
  const item = cart.items.find(entry => entry.key === editKey && String(entry.variant_id) === tee.dataset.variant);
  const gallery = document.querySelector('.tee-gallery');
  const stage = gallery.querySelector('.tee-stage');
  const photo = stage.querySelector('.lm-tee-photo');
  const model = stage.querySelector(':scope > img');
  const uploader = tee.querySelector('.tee-upload');
  const picker = uploader.querySelector('input');
  const remove = uploader.querySelector('[data-remove-pet]');
  const sample = uploader.querySelector('[data-sample]');
  const thumb = uploader.querySelector('img');
  const hint = uploader.querySelector('small');
  const originalHint = hint.textContent;
  const processing = tee.querySelector('.tee-process');
  const status = processing.querySelector('span');
  const toggle = processing.querySelector('button');
  let original, transparent;
  function progress(text, action = '') {
    processing.hidden = !text;
    status.textContent = text;
    toggle.hidden = !action;
    toggle.textContent = action;
  }
  let savedPhoto = shopPhoto(item?.properties['Pet photo']);
  let file = null;
  let localPhoto = '';
  let version = 0;
  function displayPhoto() {
    const src = localPhoto || savedPhoto;
    setPet(photo, src);
    thumb.hidden = remove.hidden = !src;
    sample.hidden = !!src;
    uploader.querySelector('svg').toggleAttribute('hidden', !!src);
    uploader.querySelector('b').textContent = src ? 'Change photo' : 'Upload a pet photo';
    hint.textContent = src ? 'Check your print in Preview' : originalHint;
    if (src) thumb.src = src;
    else thumb.removeAttribute('src');
  }
  function replacePhoto(next, src) {
    URL.revokeObjectURL(localPhoto);
    localPhoto = src;
    file = next;
    savedPhoto = '';
    showView('front');
    displayPhoto();
  }
  picker.onchange = () => {
    const next = picker.files[0];
    picker.value = '';
    selectPet(next);
  };
  sample.onclick = async () => {
    sample.disabled = picker.disabled = submit.disabled = true;
    try {
      const result = await fetch(sample.dataset.sample);
      if (!result.ok) throw Error();
      await selectPet(await result.blob());
    } catch {
      report('Sample unavailable. Try uploading a photo.');
    } finally {
      sample.disabled = picker.disabled = false;
      submit.disabled = !item && tee.dataset.available !== 'true';
    }
  };
  function selectVersion(useCutout) {
    const chosen = useCutout ? transparent : original;
    replacePhoto(chosen, URL.createObjectURL(chosen));
    progress(useCutout ? 'Background removed' : 'Original photo', useCutout ? 'Use original' : 'Use cutout');
  }
  async function selectPet(next) {
    if (!next) return;
    const current = ++version;
    report('');
    submit.disabled = true;
    const src = URL.createObjectURL(next);
    try {
      if (!['image/jpeg','image/png','image/webp'].includes(next.type) || next.size > 5 * 1024 * 1024) throw Error();
      const check = new Image();
      check.src = src;
      await check.decode();
      if (current !== version) return;
      original = next;
      transparent = null;
      replacePhoto(next, URL.createObjectURL(next));
      progress('Removing background…', 'Use original');
      try {
        const {cutout} = await import(uploader.dataset.cutout);
        const png = await cutout(check, uploader.dataset.model);
        if (current !== version) return;
        transparent = png;
        selectVersion(true);
      } catch {
        if (current === version) progress('Could not isolate your pet. Original kept.', 'Retry');
      }
    } catch {
      if (version === current) report('Choose a readable JPG, PNG or WebP under 5 MB.');
    } finally {
      URL.revokeObjectURL(src);
      if (version === current) submit.disabled = !item && tee.dataset.available !== 'true';
    }
  }
  toggle.onclick = () => {
    if (transparent) return selectVersion(file !== transparent);
    if (submit.disabled) {
      version++;
      progress('Original photo', 'Remove background');
      submit.disabled = !item && tee.dataset.available !== 'true';
    } else selectPet(original);
  };
  remove.onclick = () => {
    version++;
    original = transparent = null;
    progress('');
    replacePhoto(null, '');
    report('');
    submit.disabled = !item && tee.dataset.available !== 'true';
    picker.focus();
  };
  progress('');
  displayPhoto();
  const views = [...gallery.querySelectorAll('.tee-thumbs button')];
  function showView(view) {
    stage.dataset.view = view;
    model.hidden = view !== 'model';
    photo.hidden = !model.hidden;
    if (!photo.hidden) applyPrint(photo.querySelector('[data-caption]'), design());
    for (const el of views) el.setAttribute('aria-pressed', String(el.dataset.view === view));
  }
  for (const el of views) el.onclick = () => showView(el.dataset.view);
  let touch;
  stage.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
  stage.addEventListener('touchend', e => {
    if (!touch || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) < Math.max(45, Math.abs(dy))) return;
    const index = views.findIndex(el => el.dataset.view === stage.dataset.view);
    showView(views[(index + views.length - Math.sign(dx)) % views.length].dataset.view);
  });
  function design() {
    return {
      Message: input.value.trim(),
      Size: tee.elements.size.value,
      Lettering: tee.elements.lettering.value,
      'Ink color': tee.elements.ink.value
    };
  }
  function enlarge(view) {
    const image = view === 'model' ? model : photo.querySelector('img');
    previewDesign({image:image.src, product_title:image.alt, properties:view === 'model' ? {Message:''} : design()}, view, view === 'model' ? '' : localPhoto || savedPhoto);
  }
  stage.querySelector('button').onclick = () => enlarge(stage.dataset.view);
  tee.querySelector('[data-preview-tee]').onclick = () => enlarge('front');
  const [minus, plus] = tee.querySelectorAll('.tee-stepper button');
  function sync() {
    minus.disabled = !(quantity.valueAsNumber > 1);
    const properties = design();
    applyPrint(photo.querySelector('[data-caption]'), properties);
    applyPrint(tee.querySelector('[data-proof]'), properties);
    tee.querySelector('[data-ink-label]').textContent = properties['Ink color'];
    tee.querySelector('#TeeCount').textContent = input.value.length + ' / ' + input.maxLength;
  }
  minus.onclick = () => { quantity.stepDown(); sync(); };
  plus.onclick = () => { quantity.stepUp(); sync(); };
  quantity.oninput = sync;
  tee.querySelector('.tee-custom').oninput = () => { showView('front'); sync(); };
  document.fonts.ready.then(sync);
  if (editKey && !item) {
    toggle.disabled = sample.disabled = picker.disabled = remove.disabled = submit.disabled = true;
    return report('This design has changed. Please reopen it from your cart.');
  }
  if (item) {
    input.value = item.properties.Message;
    if (item.properties.Size) tee.elements.size.value = item.properties.Size;
    tee.elements.lettering.value = item.properties.Lettering || 'Modern';
    tee.elements.ink.value = item.properties['Ink color'] || 'Cream';
    quantity.value = item.quantity;
    submit.firstChild.textContent = 'Update cart';
    const caption = submit.querySelector('.lm-fill-caption');
    if (caption) caption.firstChild.textContent = 'Update cart';
  }
  sync();
  submit.disabled = !item && tee.dataset.available !== 'true';
  tee.onsubmit = event => {
    event.preventDefault();
    if (submit.disabled || busy) return;
    perform(async () => {
      const properties = {...item?.properties, ...design()};
      delete properties['Pet photo'];
      if (savedPhoto) properties['Pet photo'] = savedPhoto;
      const count = quantity.valueAsNumber;
      toggle.disabled = sample.disabled = picker.disabled = remove.disabled = submit.disabled = true;
      tee.setAttribute('aria-busy', 'true');
      try {
        if (file) {
          const data = new FormData();
          data.append('id', item ? item.key : tee.dataset.variant);
          data.append('quantity', count);
          for (const [key,value] of Object.entries(properties)) data.append('properties[' + key + ']', value);
          data.append('properties[Pet photo]', file, 'pet.' + file.type.split('/')[1]);
          await request(item ? 'cart/change' : 'cart/add', data);
        } else if (item) {
          await request('cart/change', {id:item.key, quantity:count, properties});
        } else {
          await request('cart/add', {items:[{id:Number(tee.dataset.variant), quantity:count, properties}]});
        }
        location.assign(root + 'cart');
      } finally {
        tee.removeAttribute('aria-busy');
        toggle.disabled = sample.disabled = picker.disabled = remove.disabled = submit.disabled = false;
      }
    });
  };
}

render();
if (window.Shopify || page || tee) perform(async () => {
  await refresh();
  if (tee) setupTee();
});

if (page || tee) {
  const picks = document.querySelector('.lm-basket-picks, .lm-tee + section');
  const cards = [...picks.querySelectorAll(productSelector)];
  const heading = picks.querySelector('h2');
  function display(matches, title) {
    const shown = new Set(matches);
    cards.forEach(card => card.hidden = !shown.has(card));
    heading.textContent = title;
    heading.focus({preventScroll: true});
    picks.scrollIntoView();
  }
  const recommendations = tee ? cards.filter(card => card.querySelector('a').pathname !== location.pathname) : cards;
  const initial = recommendations.slice(0, 5);
  cards.forEach(card => card.hidden = !initial.includes(card));
  document.querySelectorAll('[data-view-group]').forEach(link => {
    link.addEventListener('click', () => {
      const matches = cards.filter(card => card.dataset.productCategory === link.dataset.viewGroup);
      if (matches.length) display(matches, link.textContent.replace('→', '').trim());
    });
  });
  import('./lm-web-lumise-search.js?v=search-page-1').then(({setupSearch}) => {
    setupSearch(cards);
  });
}
