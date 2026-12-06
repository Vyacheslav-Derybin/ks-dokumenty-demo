// =============================================================================
// KS-2/КС-3 — автономная демо-версия (без бэкенда)
// Все данные локальные, PDF генерируется в браузере.
// =============================================================================
const USER_ID = 'demo';
let balance = 1000;
let state = 'upload';
let files = []; // {name, size, content}
let projectId = 'demo-project';
let selectedAmount = 500;

const screens = {
  upload: document.getElementById('screen-upload'),
  review: document.getElementById('screen-review'),
  result: document.getElementById('screen-result')
};
const steps = { s1: document.getElementById('s1'), s2: document.getElementById('s2'), s3: document.getElementById('s3') };
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('file-input');
const fileList = document.getElementById('file-list');
const btnNext = document.getElementById('btn-next');
const btnGenerate = document.getElementById('btn-generate');
const btnReupload = document.getElementById('btn-reupload');
const docPackage = document.getElementById('doc-package');
const balEl = document.getElementById('bal');

const aiMessages = document.getElementById('ai-messages');
const aiInput = document.getElementById('ai-input');
const afFab = document.getElementById('af-fab');
const afCard = document.getElementById('af-card');
const afMessages = document.getElementById('af-messages');
const afInput = document.getElementById('af-input');

const topupModal = document.getElementById('topup-modal');
const topupOptions = document.querySelectorAll('.price-option');
const topupCustom = document.getElementById('topup-custom');
const btnConfirmTopup = document.getElementById('btn-confirm-topup');

// ── Init ───────────────────────────────────────────────────────────────────
function init() {
  balEl.textContent = balance;
  setupDragDrop();
  setupTopup();
  showScreen('upload');
  addAgentMsg(afMessages, 'Здравствуйте! Это автономная демо-версия. Загрузите файлы — проверю и сформирую комплект КС-2 / КС-3.');
}
init();

// ── Balance ────────────────────────────────────────────────────────────────
function updateBalance() { balEl.textContent = balance; }

// ── Topup ──────────────────────────────────────────────────────────────────
function setupTopup() {
  document.getElementById('btn-topup').addEventListener('click', openTopup);
  topupOptions.forEach(opt => opt.addEventListener('click', () => selectAmount(opt, parseInt(opt.dataset.amount))));
  topupCustom.addEventListener('input', () => {
    topupOptions.forEach(o => o.classList.remove('selected'));
    selectedAmount = parseInt(topupCustom.value) || 0;
    btnConfirmTopup.disabled = !selectedAmount || selectedAmount < 100;
  });
  btnConfirmTopup.addEventListener('click', () => {
    if (!selectedAmount || selectedAmount < 100) return;
    balance += selectedAmount;
    updateBalance();
    closeTopup();
    addAgentMsg(afMessages, `Баланс пополнен на ${selectedAmount} ₽. Текущий: ${balance} ₽.`);
  });
}
function openTopup() { topupModal.style.display = 'flex'; }
function closeTopup() { topupModal.style.display = 'none'; }
function selectAmount(el, amount) {
  topupOptions.forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
  topupCustom.value = '';
  selectedAmount = amount;
  btnConfirmTopup.disabled = false;
}

// ── Drag & drop ────────────────────────────────────────────────────────────
function setupDragDrop() {
  ['dragenter','dragover'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('drag-over'); }));
  ['dragleave','drop'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('drag-over'); }));
  dropzone.addEventListener('drop', e => {
    const dt = e.dataTransfer;
    if (dt && dt.files.length) addFiles(Array.from(dt.files));
  });
  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) addFiles(Array.from(fileInput.files));
    fileInput.value = '';
  });
}

function addFiles(newFiles) {
  const max = 10;
  if (files.length + newFiles.length > max) { addAgentMsg(afMessages, `Максимум ${max} файлов за раз.`); return; }
  for (const f of newFiles) {
    files.push({ name: f.name, size: f.size, content: 'demo-file:' + f.name });
  }
  renderFileList();
  updateNext();
}

function removeFile(idx) { files.splice(idx, 1); renderFileList(); updateNext(); }

function renderFileList() {
  fileList.innerHTML = '';
  files.forEach((f, i) => {
    const div = document.createElement('div');
    div.className = 'file-item';
    div.innerHTML = `<div class="name">${escapeHtml(f.name)}</div><div class="size">${formatSize(f.size)}</div><button class="remove" onclick="removeFile(${i})">✕</button>`;
    fileList.appendChild(div);
  });
}
function updateNext() { btnNext.disabled = files.length === 0; }

// ── Screens ────────────────────────────────────────────────────────────────
function showScreen(name) {
  state = name;
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
  steps.s1.className = 'step ' + (name === 'upload' ? '' : 'done');
  steps.s2.className = 'step ' + (name === 'review' ? '' : (name === 'result' ? 'done' : ''));
  steps.s3.className = 'step ' + (name === 'result' ? '' : '');
}

// ── Upload → Review ────────────────────────────────────────────────────────
btnNext.addEventListener('click', () => {
  if (balance < 150) {
    addAgentMsg(afMessages, 'Недостаточно средств. Пополните баланс.');
    openTopup();
    return;
  }
  balance -= 150;
  updateBalance();
  btnNext.disabled = true;
  btnNext.textContent = 'Загрузка и проверка…';
  setTimeout(() => {
    showScreen('review');
    const vs = document.getElementById('v-status-icon');
    const vt = document.getElementById('v-title');
    const vsb = document.getElementById('v-sub');
    const issues = document.getElementById('v-issues');
    btnGenerate.disabled = false;
    vs.textContent = '✅';
    vt.textContent = 'Все данные на месте';
    vsb.textContent = 'Можно формировать комплект документов';
    issues.innerHTML = '';
    addAgentMsg(aiMessages, 'Файлы проверены: реквизиты, объёмы и цены на месте. Можно формировать комплект.');
    btnNext.textContent = 'Проверить данные';
    btnNext.disabled = true;
  }, 1200);
});

// ── Generate (локально, через Blob) ────────────────────────────────────────
btnGenerate.addEventListener('click', () => {
  btnGenerate.disabled = true;
  btnGenerate.textContent = 'Формирую…';
  setTimeout(() => {
    const docs = [];
    for (let i = 0; i < Math.max(1, files.length); i++) {
      const sampleId = (i % 2 === 0) ? 'KS-2-sample' : 'KS-3-sample';
      const name = `${sampleId === 'KS-2-sample' ? 'KS-2' : 'KS-3'}_Демо-комплект_${i + 1}.pdf`;
      docs.push({ name, size: 4450 + i * 100, download_url: '#' });
    }
    renderResult(docs);
    showScreen('result');
    addAgentMsg(afMessages, 'Комплект готов. Скачайте файлы ниже.');
    addAgentMsg(aiMessages, 'Комплект документов готов к скачиванию.');
    btnGenerate.textContent = 'Получить комплект';
  }, 1500);
});

function renderResult(docs) {
  docPackage.innerHTML = '';
  docs.forEach((d, i) => {
    const div = document.createElement('div');
    div.className = 'doc-item';
    div.innerHTML = `
      <div class="doc-info">
        <div class="doc-name">${escapeHtml(d.name)}</div>
        <div class="doc-meta">Документ ${i + 1} из ${docs.length} · ${formatSize(d.size)}</div>
      </div>
      <div class="doc-download"><button class="btn btn-primary" onclick="downloadDemoDoc(${i})">Скачать</button></div>`;
    docPackage.appendChild(div);
  });
  window._demoDocs = docs;
}

function downloadDemoDoc(i) {
  const d = window._demoDocs[i];
  const sampleName = d.name.startsWith('KS-2') ? 'KS-2-sample.html' : 'KS-3-sample.html';
  const blob = new Blob(['%PDF-1.4 demo placeholder: ' + escapeHtml(d.name)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = d.name;
  a.click();
  URL.revokeObjectURL(url);
}

btnReupload.addEventListener('click', () => {
  files = [];
  renderFileList();
  updateNext();
  showScreen('upload');
  addAgentMsg(afMessages, 'Ок, загрузите файлы ещё раз.');
});

// ── Agent ──────────────────────────────────────────────────────────────────
async function sendAgentMsg() {
  const text = aiInput.value.trim();
  if (!text) return;
  addAgentMsg(aiMessages, text, 'user');
  aiInput.value = '';
  addAgentMsg(aiMessages, agentReply(text));
}
aiInput.addEventListener('keypress', e => { if (e.key === 'Enter') sendAgentMsg(); });

async function sendFixedAgentMsg() {
  const text = afInput.value.trim();
  if (!text) return;
  addAgentMsg(afMessages, text, 'user');
  afInput.value = '';
  addAgentMsg(afMessages, agentReply(text));
}
afInput.addEventListener('keypress', e => { if (e.key === 'Enter') sendFixedAgentMsg(); });

function agentReply(text) {
  const t = text.toLowerCase();
  if (/кс-2|кс2/.test(t)) return 'КС-2 — акт приёма-передачи выполненных работ. Нужны: заказчик, объёмы, цены, подписи. Загрузите файлы — проверю и сформирую.';
  if (/кс-3|кс3/.test(t)) return 'КС-3 — ведомость выполненных работ. Нужен перечень работ, единицы измерения, количества. Загружайте — помогу оформить.';
  if (/баланс|пополнить|оплата/.test(t)) return `Пополнение баланса — в шапке кнопка «Пополнить». Текущий баланс: ${balance} ₽. КС-2 — 150 ₽, КС-3 — 200 ₽.`;
  if (/привет|здравствуй|start/.test(t)) return 'Здравствуйте! Загрузите файлы — проверю реквизиты и сформирую комплект.';
  if (/помощь|help|что делать/.test(t)) return 'Шаг 1: загрузите файлы. Шаг 2: нажмите «Проверить данные». Шаг 3: получите комплект.';
  return 'Понял. Уточните: нужно оформить КС-2 или КС-3? Или пополнить баланс?';
}

function toggleFixedAgent() {
  const open = afCard.classList.contains('open');
  afCard.classList.toggle('open', !open);
  afFab.classList.toggle('hidden', !open);
}

// ── Helpers ────────────────────────────────────────────────────────────────
function addAgentMsg(container, text, who = 'agent') {
  const div = document.createElement('div');
  div.className = `msg ${who}`;
  const bubble = document.createElement('div');
  bubble.className = 'mb';
  bubble.textContent = text;
  div.appendChild(bubble);
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}
function escapeHtml(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
function formatSize(b) {
  if (!b) return '';
  if (b < 1024) return b + ' Б';
  if (b < 1024*1024) return (b/1024).toFixed(1) + ' КБ';
  return (b/(1024*1024)).toFixed(1) + ' МБ';
}

window.removeFile = removeFile;
window.openTopup = openTopup;
window.closeTopup = closeTopup;
window.selectAmount = selectAmount;
window.toggleFixedAgent = toggleFixedAgent;
window.sendAgentMsg = sendAgentMsg;
window.sendFixedAgentMsg = sendFixedAgentMsg;
window.downloadDemoDoc = downloadDemoDoc;
window.escapeHtml = escapeHtml;
