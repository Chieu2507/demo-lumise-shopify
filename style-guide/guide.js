const device = document.querySelector('#type-device');
const specimens = document.querySelector('#specimens');

device.addEventListener('change', () => {
  if (device.value === 'auto') {
    delete specimens.dataset.lmDevice;
  } else {
    specimens.dataset.lmDevice = device.value;
  }
});

const scheme = document.querySelector('#component-scheme');
const workbench = document.querySelector('#component-workbench');
const state = document.querySelector('#button-state');
const buttons = document.querySelectorAll('[data-example-button]');
const buttonFeedback = document.querySelector('#button-feedback');

scheme.addEventListener('change', () => {
  workbench.className = `component-workbench lm-scheme lm-scheme--scheme-lumise-${scheme.value}`;
});

state.addEventListener('change', () => {
  buttonFeedback.textContent = '';
  for (const button of buttons) {
    button.dataset.demoState = state.value;
    button.disabled = state.value === 'disabled';
  }
});

for (const button of buttons) {
  button.addEventListener('click', () => {
    buttonFeedback.textContent = `Đã bấm nút ${button.dataset.exampleButton}.`;
  });
}

const form = document.querySelector('#form-sample');
const nameInput = document.querySelector('#sample-name');
const nameError = document.querySelector('#name-error');
const formFeedback = document.querySelector('#form-feedback');

function setNameError(invalid) {
  nameError.hidden = !invalid;
  if (invalid) {
    nameInput.setAttribute('aria-invalid', 'true');
  } else {
    nameInput.removeAttribute('aria-invalid');
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const invalid = !nameInput.value.trim();
  setNameError(invalid);
  formFeedback.textContent = invalid ? '' : 'Thông tin nhập hợp lệ.';
  if (invalid) nameInput.focus();
});

form.addEventListener('input', () => {
  formFeedback.textContent = '';
  if (nameInput.value.trim()) setNameError(false);
});
