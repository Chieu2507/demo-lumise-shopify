import { renderMug } from './mug-model.js';

const processImage = document.querySelector('#process-image');
const processDescription = document.querySelector('#process-description');
const processButtons = document.querySelectorAll('[data-process]');
const processStages = {
  proof: {
    source: 'section-process.webp',
    alt: 'Bàn làm việc với bản phác bút chì và mẫu in xanh cobalt',
    description: 'Bản thử để chọn hình, màu mực và tỷ lệ trước khi đưa thiết kế lên cốc.',
  },
  finished: {
    source: 'section-editorial.webp',
    alt: 'Cốc sứ men ngà đã in họa tiết xanh cobalt',
    description: 'Họa tiết xanh cobalt sau khi in lên men sứ. Độ cong và lớp men làm hình in thay đổi theo góc nhìn.',
  },
};

for (const button of processButtons) {
  button.addEventListener('click', () => {
    const stage = processStages[button.dataset.process];
    processImage.src = stage.source;
    processImage.alt = stage.alt;
    processDescription.textContent = stage.description;
    setPressed(processButtons, button);
  });
}

function setPressed(buttons, active) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button === active));
}

const templates = {
  morning: { text: 'Nắng sớm', ink: 'cobalt' },
  weekend: { text: 'Cuối tuần', ink: 'green' },
  home: { text: 'Ở nhà', ink: 'brick' },
};
const archivePreview = document.querySelector('#archive-preview');
const archiveArt = document.querySelector('#archive-art');
const templateButtons = document.querySelectorAll('button[data-template]');

for (const button of templateButtons) {
  button.addEventListener('click', () => {
    const key = button.dataset.template;
    archivePreview.dataset.template = key;
    archiveArt.textContent = templates[key].text;
    setPressed(templateButtons, button);
  });
}

const typeInput = document.querySelector('#type-input');
const typeArt = document.querySelector('#type-art');
const typeWeight = document.querySelector('#type-weight');
const typeWeightOutput = document.querySelector('#type-weight-output');

typeInput.addEventListener('input', () => {
  const text = typeInput.value.trim();
  typeArt.textContent = text || 'Nhập dòng chữ của bạn';
  if (text === typeInput.defaultValue) {
    typeArt.lang = 'en';
  } else {
    typeArt.removeAttribute('lang');
  }
});

typeWeight.addEventListener('input', () => {
  typeArt.style.setProperty('--art-weight', typeWeight.value);
  typeWeightOutput.value = typeWeight.value;
});

const colorways = [
  { id: 'yellow', name: 'Vàng ấm' },
  { id: 'mint', name: 'Xanh ngọc' },
  { id: 'pink', name: 'Hồng' },
];
const brutalistPanel = document.querySelector('#brutalist-panel');
const brutalistStatus = document.querySelector('#brutalist-status');
let colorway = 0;
document.querySelector('#brutalist-color').addEventListener('click', () => {
  colorway = (colorway + 1) % colorways.length;
  const color = colorways[colorway];
  brutalistPanel.dataset.color = color.id;
  brutalistStatus.textContent = `Màu nền ${color.name}`;
});

const canvasText = document.querySelector('#canvas-text');
const canvasArt = document.querySelector('#canvas-art');
const openStage = document.querySelector('#open-stage');
const inkInputs = document.querySelectorAll('input[name="ink"]');

function updateCanvas() {
  canvasArt.textContent = canvasText.value.trim() || 'Nhập chữ';
  openStage.dataset.ink = document.querySelector('input[name="ink"]:checked').value;
}

canvasText.addEventListener('input', updateCanvas);
for (const input of inkInputs) input.addEventListener('change', updateCanvas);
document.querySelector('#reset-canvas').addEventListener('click', () => {
  canvasText.value = canvasText.defaultValue;
  document.querySelector('input[name="ink"][value="cobalt"]').checked = true;
  updateCanvas();
});

document.querySelector('#apply-template').addEventListener('click', () => {
  const template = templates[archivePreview.dataset.template];
  canvasText.value = template.text;
  document.querySelector(`input[name="ink"][value="${template.ink}"]`).checked = true;
  updateCanvas();
});

const modelCanvas = document.querySelector('#mug-model');
const modelContext = modelCanvas.getContext('2d');
const rotation = document.querySelector('#rotation');
const rotationValue = document.querySelector('#rotation-value');

function showRotation() {
  const angle = Number(rotation.value);
  rotationValue.value = `${angle}°`;
  rotation.setAttribute('aria-valuetext', `${angle} độ`);
  if (modelContext) renderMug(modelContext, angle);
}

rotation.addEventListener('input', showRotation);
document.querySelector('#reset-rotation').addEventListener('click', () => {
  rotation.value = rotation.defaultValue;
  showRotation();
});

let drag;
modelCanvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  drag = { id: event.pointerId, x: event.clientX, angle: Number(rotation.value) };
  modelCanvas.setPointerCapture(event.pointerId);
});
modelCanvas.addEventListener('pointermove', (event) => {
  if (event.pointerId !== drag?.id) return;
  const degrees = Math.round(drag.angle + (event.clientX - drag.x) * .9);
  rotation.value = (degrees % 360 + 360) % 360;
  showRotation();
});
modelCanvas.addEventListener('lostpointercapture', () => { drag = undefined; });

const navigation = document.querySelectorAll('.gallery-nav a');
function markSection() {
  for (const link of navigation) {
    if (link.hash === location.hash) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}
window.addEventListener('hashchange', markSection);
markSection();
showRotation();
