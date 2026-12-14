// A manual popover keeps the cursor above the modal without clipping it to the sheet.
function setupCloseCursor(dialog) {
  if (!('showPopover' in HTMLElement.prototype)) return;
  const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const cursor = document.createElement('span');
  cursor.className = 'lm-close-cursor';
  cursor.popover = 'manual';
  cursor.setAttribute('aria-hidden', 'true');
  dialog.append(cursor);

  function hide() {
    cursor.removeAttribute('data-active');
  }
  function reset() {
    hide();
    if (cursor.matches(':popover-open')) cursor.hidePopover();
  }
  dialog.addEventListener('pointermove', event => {
    if (!mouse.matches || event.pointerType !== 'mouse' || !dialog.open || event.target !== dialog) {
      if (cursor.hasAttribute('data-active')) hide();
      return;
    }
    const rect = dialog.getBoundingClientRect();
    if (event.clientX >= rect.left && event.clientY >= rect.top) return hide();
    cursor.style.transform = 'translate3d(' + (event.clientX - 32) + 'px,' + (event.clientY - 32) + 'px,0)';
    if (!cursor.matches(':popover-open')) cursor.showPopover();
    if (!cursor.hasAttribute('data-active')) cursor.setAttribute('data-active', '');
  });
  dialog.addEventListener('pointerleave', hide);
  dialog.addEventListener('close', reset);
  mouse.addEventListener('change', reset);
  window.addEventListener('blur', hide);
}

export function setupDrawer(dialog) {
  setupCloseCursor(dialog);
  dialog.querySelector('[data-drawer-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target.closest('a')) dialog.close();
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientY < bounds.top) dialog.close();
  });
  const handle = dialog.querySelector('header');
  const grip = document.createElement('button');
  grip.type = 'button';
  grip.className = 'lm-sheet-grip';
  grip.setAttribute('aria-label', 'Dismiss panel');
  grip.addEventListener('click', event => {
    if (event.detail === 0) dialog.close();
  });
  handle.prepend(grip);
  const mobile = matchMedia('(max-width: 810px)');
  let drag;
  function finish(dismiss = false) {
    if (!drag) return;
    drag = null;
    if (dismiss) dialog.close();
    dialog.removeAttribute('data-dragging');
    dialog.style.removeProperty('--drag-y');
  }
  handle.addEventListener('pointerdown', event => {
    if (!mobile.matches || !event.isPrimary || event.button !== 0 || (event.target !== grip && event.target.closest('button,a,input,select'))) return;
    handle.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, start: event.clientY, y: event.clientY, time: event.timeStamp, velocity: 0 };
  });
  handle.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const distance = Math.max(0, event.clientY - drag.start);
    if (distance < 3 && !dialog.hasAttribute('data-dragging')) return;
    const elapsed = event.timeStamp - drag.time;
    if (elapsed > 0) drag.velocity = (event.clientY - drag.y) / elapsed;
    drag.time = event.timeStamp;
    drag.y = event.clientY;
    dialog.style.setProperty('--drag-y', distance + 'px');
    dialog.setAttribute('data-dragging', '');
  });
  handle.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientY - drag.start;
    const flick = distance > 28 && event.timeStamp - drag.time < 90 && drag.velocity > .65;
    finish(flick || distance > Math.min(150, dialog.offsetHeight * .24));
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    handle.addEventListener(type, event => {
      if (drag?.id === event.pointerId) finish();
    });
  }
  dialog.addEventListener('close', () => finish());
  mobile.addEventListener('change', () => finish());
}
