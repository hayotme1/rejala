// Rejala — Kanban doskasi
// Ma'lumotlar brauzerning localStorage xotirasida saqlanadi.

const STORAGE_KEY = 'rejala-board-v1';

// Ustunlar. wip — bir vaqtda nechta vazifa bo'lishi mumkin (Kanban'dagi WIP limiti)
const COLUMNS = [
  { id: 'todo', title: 'Rejada', wip: null },
  { id: 'doing', title: 'Jarayonda', wip: 3 },
  { id: 'review', title: 'Tekshiruvda', wip: 2 },
  { id: 'done', title: 'Bajarildi', wip: null },
];

const PRIORITY = { high: 'Yuqori', medium: "O'rta", low: 'Past' };

// ---------- holat (state) ----------
let tasks = load();
let editingId = null;
const filters = { text: '', priority: '' };

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch { /* xotira bo'sh yoki buzilgan */ }
  return sampleTasks();
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); } catch { /* xotira yopiq */ }
}

function sampleTasks() {
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const t = (title, column, priority, points, assignee, deadline, description = '') =>
    ({ id: uid(), title, description, column, priority, points, assignee, deadline, created: Date.now() });
  return [
    t("Loyiha maqsadini yozish", 'done', 'high', 2, 'Ali', day(-6), "Muammo va yechimni bir sahifada yozish"),
    t("Backlog tuzish", 'done', 'high', 3, 'Malika', day(-4)),
    t("Bosh sahifa dizayni", 'review', 'medium', 5, 'Ali', day(1)),
    t("Ro'yxatdan o'tish formasi", 'doing', 'high', 5, 'Ali', day(-1), "Email va parol tekshiruvi bilan"),
    t("Ma'lumotlar bazasini ulash", 'doing', 'medium', 8, 'Malika', day(3)),
    t("Mobil versiyani tekshirish", 'todo', 'low', 2, 'Ali', day(6)),
    t("Taqdimot tayyorlash", 'todo', 'medium', 3, '', day(9)),
  ];
}

// ---------- yordamchilar ----------
const $ = (sel) => document.querySelector(sel);

// Noyob ID (eski brauzerlar va file:// uchun zaxira usul bilan)
function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function today() { return new Date().toISOString().slice(0, 10); }

function isOverdue(task) {
  return task.deadline && task.column !== 'done' && task.deadline < today();
}

function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  el.classList.remove('show');
  void el.offsetWidth; // animatsiyani qayta boshlash
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, 2400);
}

function matchesFilters(task) {
  const q = filters.text.toLowerCase();
  const textOk = !q || task.title.toLowerCase().includes(q) || (task.assignee || '').toLowerCase().includes(q);
  const prioOk = !filters.priority || task.priority === filters.priority;
  return textOk && prioOk;
}

// ---------- chizish (render) ----------
function render() {
  const board = $('#board');
  board.innerHTML = COLUMNS.map((col, index) => {
    const all = tasks.filter((t) => t.column === col.id);
    const visible = all.filter(matchesFilters);
    const over = col.wip && all.length > col.wip;
    return `
      <section class="column ${over ? 'over-limit' : ''}" data-column="${col.id}">
        <header class="column-head">
          <h2>${col.title}</h2>
          <span class="count" title="${col.wip ? 'WIP limiti: ' + col.wip : ''}">
            ${all.length}${col.wip ? ' / ' + col.wip : ''}
          </span>
        </header>
        ${over ? `<p class="wip-warning">WIP limiti oshdi! Yangisini boshlashdan oldin borini tugating.</p>` : ''}
        <div class="cards" data-column="${col.id}">
          ${visible.map((t) => card(t, index)).join('') || '<p class="empty">Vazifa yo\'q</p>'}
        </div>
      </section>`;
  }).join('');
  renderSummary();
}

function card(task, colIndex) {
  const overdue = isOverdue(task);
  return `
    <article class="card prio-${task.priority} ${overdue ? 'overdue' : ''}" draggable="true" data-id="${task.id}" tabindex="0">
      <div class="card-top">
        <span class="badge badge-${task.priority}">${PRIORITY[task.priority]}</span>
        <span class="points" title="Story point">${task.points} SP</span>
      </div>
      <h3>${escapeHtml(task.title)}</h3>
      ${task.description ? `<p class="desc">${escapeHtml(task.description)}</p>` : ''}
      <div class="card-meta">
        ${task.assignee ? `<span class="avatar" title="${escapeHtml(task.assignee)}">${escapeHtml(task.assignee[0].toUpperCase())}</span>` : ''}
        ${task.deadline ? `<span class="deadline">${overdue ? 'Kechikdi: ' : ''}${formatDate(task.deadline)}</span>` : ''}
        <span class="move">
          <button class="icon-btn" data-move="-1" aria-label="Chapga" ${colIndex === 0 ? 'disabled' : ''}>←</button>
          <button class="icon-btn" data-move="1" aria-label="O'ngga" ${colIndex === COLUMNS.length - 1 ? 'disabled' : ''}>→</button>
        </span>
      </div>
    </article>`;
}

function renderSummary() {
  const totalPoints = tasks.reduce((s, t) => s + Number(t.points), 0);
  const donePoints = tasks.filter((t) => t.column === 'done').reduce((s, t) => s + Number(t.points), 0);
  const percent = totalPoints ? Math.round((donePoints / totalPoints) * 100) : 0;
  $('#progressBar').style.width = percent + '%';
  $('#progressText').textContent = percent + '%';
  $('#pointsText').textContent = `${donePoints} / ${totalPoints} story point bajarildi`;
  $('#statTotal').textContent = tasks.length;
  $('#statOverdue').textContent = tasks.filter(isOverdue).length;
  $('#statHigh').textContent = tasks.filter((t) => t.priority === 'high' && t.column !== 'done').length;
}

// ---------- vazifani ko'chirish ----------
function moveTask(id, column, beforeId = null) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const from = task.column;
  tasks = tasks.filter((t) => t.id !== id);
  task.column = column;
  const index = beforeId ? tasks.findIndex((t) => t.id === beforeId) : -1;
  if (index >= 0) tasks.splice(index, 0, task); else tasks.push(task);
  save();
  render();
  if (from !== column) {
    const title = COLUMNS.find((c) => c.id === column).title;
    toast(column === 'done' ? `Barakalla! "${task.title}" bajarildi` : `"${task.title}" → ${title}`);
  }
}

// ---------- sudrab olib o'tish (drag & drop) ----------
let draggedId = null;

document.addEventListener('dragstart', (e) => {
  const el = e.target.closest('.card');
  if (!el) return;
  draggedId = el.dataset.id;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', draggedId);
  requestAnimationFrame(() => el.classList.add('dragging'));
});

document.addEventListener('dragend', (e) => {
  e.target.closest('.card')?.classList.remove('dragging');
  document.querySelectorAll('.drop-target').forEach((c) => c.classList.remove('drop-target'));
  draggedId = null;
});

document.addEventListener('dragover', (e) => {
  const zone = e.target.closest('.cards');
  if (!zone || !draggedId) return;
  e.preventDefault(); // tashlashga ruxsat beradi
  document.querySelectorAll('.drop-target').forEach((c) => c !== zone && c.classList.remove('drop-target'));
  zone.classList.add('drop-target');
});

document.addEventListener('drop', (e) => {
  const zone = e.target.closest('.cards');
  if (!zone || !draggedId) return;
  e.preventDefault();
  // Kursor ostidagi kartochkadan oldinga qo'yamiz
  const target = e.target.closest('.card');
  const beforeId = target && target.dataset.id !== draggedId ? target.dataset.id : null;
  moveTask(draggedId, zone.dataset.column, beforeId);
});

// ---------- tugmalar va kartochka bosilishi ----------
$('#board').addEventListener('click', (e) => {
  const cardEl = e.target.closest('.card');
  if (!cardEl) return;
  const moveBtn = e.target.closest('[data-move]');
  if (moveBtn) {
    const task = tasks.find((t) => t.id === cardEl.dataset.id);
    const i = COLUMNS.findIndex((c) => c.id === task.column) + Number(moveBtn.dataset.move);
    if (COLUMNS[i]) moveTask(task.id, COLUMNS[i].id);
    return;
  }
  openDialog(cardEl.dataset.id);
});

$('#board').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.classList.contains('card')) openDialog(e.target.dataset.id);
});

// ---------- qo'shish / tahrirlash oynasi ----------
const dialog = $('#taskDialog');
const form = $('#taskForm');
$('#columnSelect').innerHTML = COLUMNS.map((c) => `<option value="${c.id}">${c.title}</option>`).join('');

function openDialog(id = null) {
  editingId = id;
  const task = tasks.find((t) => t.id === id);
  form.reset();
  $('#formError').hidden = true;
  $('#dialogTitle').textContent = task ? 'Vazifani tahrirlash' : 'Yangi vazifa';
  $('#deleteBtn').hidden = !task;
  if (task) for (const name of ['title', 'description', 'assignee', 'deadline', 'priority', 'points', 'column']) {
    form.elements[name].value = task[name] ?? '';
  }
  dialog.showModal();
  form.elements.title.focus();
}

form.addEventListener('submit', (e) => {
  const data = Object.fromEntries(new FormData(form));
  data.title = data.title.trim();
  if (data.title.length < 2) {
    e.preventDefault();
    $('#formError').textContent = "Vazifa nomi kamida 2 ta belgidan iborat bo'lsin.";
    $('#formError').hidden = false;
    return;
  }
  data.points = Number(data.points);
  if (editingId) {
    Object.assign(tasks.find((t) => t.id === editingId), data);
    toast('Vazifa saqlandi');
  } else {
    tasks.push({ id: uid(), created: Date.now(), ...data });
    toast("Vazifa qo'shildi");
  }
  save();
  render();
});

form.elements.title.addEventListener('input', () => { $('#formError').hidden = true; });
$('#cancelBtn').addEventListener('click', () => dialog.close());
$('#deleteBtn').addEventListener('click', () => {
  if (!confirm("Bu vazifani o'chirmoqchimisiz?")) return;
  tasks = tasks.filter((t) => t.id !== editingId);
  save();
  render();
  dialog.close();
  toast("Vazifa o'chirildi");
});
$('#addBtn').addEventListener('click', () => openDialog());

// ---------- qidiruv va filtr ----------
$('#search').addEventListener('input', (e) => { filters.text = e.target.value.trim(); render(); });
$('#priorityFilter').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  filters.priority = b.dataset.p;
  document.querySelectorAll('#priorityFilter button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  render();
});

// ---------- eksport / import ----------
$('#exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `rejala-${today()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Doska faylga saqlandi');
});

$('#importInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data) || !data.every((t) => t.id && t.title && COLUMNS.some((c) => c.id === t.column))) throw new Error();
    tasks = data;
    save();
    render();
    toast(`${data.length} ta vazifa yuklandi`);
  } catch {
    toast("Fayl noto'g'ri formatda");
  }
  e.target.value = '';
});

render();
