const I = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
window.ICONS = {
  mic: I('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'),
  stop: I('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
  loader: I('<path d="M12 3a9 9 0 1 0 9 9"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  hourglass: I('<path d="M6 2h12M6 22h12M7 2c0 6 5 7 5 10s-5 4-5 10M17 2c0 6-5 7-5 10s5 4 5 10"/>'),
  calendar: I('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  pencil: I('<path d="M17 3l4 4L8 20l-5 1 1-5z"/>'),
  x: I('<path d="M6 6l12 12M18 6L6 18"/>'),
  trash: I('<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6"/>'),
  bell: I('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>'),
  bellOff: I('<path d="M6 8a6 6 0 0 1 9-5M18 8c0 3 .5 5 1.2 6.5M3 17s3-2 3-9M10 21a2 2 0 0 0 4 0M3 3l18 18"/>'),
  minus: I('<path d="M5 12h14"/>'),
  expand: I('<rect x="5" y="5" width="14" height="14" rx="2"/>')
};
const PRIOS = [
  { name: 'Urgente', color: '#ef4444' },
  { name: 'Alta', color: '#f97316' },
  { name: 'Média', color: '#eab308' },
  { name: 'Baixa', color: '#22c55e' }
];
const DAY = 86400000;
const $ = (id) => document.getElementById(id);
let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
let tab = 'todo', openId = null, editing = false;
const save = () => localStorage.setItem('tasks', JSON.stringify(tasks));

function dur(ms) {
  ms = Math.abs(ms);
  const d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}min`;
  if (m) return `${m}min`;
  return `${s} seg`;
}
const fdate = (t) => { const d = new Date(t); return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
const esc = (s) => { const e = document.createElement('div'); e.textContent = s; return e.innerHTML; };
const daysOf = (t) => Math.round((t.deadline - t.createdAt) / DAY * 100) / 100;

function metaHtml(t, now) {
  if (t.doneAt) {
    return `<span>${ICONS.clock} Concluído em ${fdate(t.doneAt)}</span><span></span>
      <span>${ICONS.hourglass} Levou ${dur(t.doneAt - t.createdAt)}</span>
      <span>${ICONS.calendar} ${fdate(t.deadline)}</span>`;
  }
  const left = t.deadline - now, late = left < 0;
  return `<span>${ICONS.clock} ${dur(now - t.createdAt)} em andamento</span><span></span>
    <span class="${late ? 'warn' : ''}">${ICONS.hourglass} ${late ? 'Atrasada há ' + dur(left) : 'Restam ' + dur(left)}</span>
    <span>${ICONS.calendar} ${fdate(t.deadline)}</span>`;
}

function card(t, now) {
  const late = !t.doneAt && t.deadline < now;
  return `<div class="card${late ? ' late' : ''}${t.doneAt ? ' finished' : ''}" style="--c:${PRIOS[t.prio].color}" data-id="${t.id}">
    <span class="badge">${PRIOS[t.prio].name}</span>
    <div class="head"><div class="name">${esc(t.title)}</div>
      <button class="check${t.doneAt ? ' on' : ''}" data-a="toggle" title="${t.doneAt ? 'Reabrir' : 'Marcar como concluído'}">${ICONS.check}</button></div>
    <div class="meta">${metaHtml(t, now)}</div></div>`;
}

function render() {
  const now = Date.now();
  const todo = tasks.filter(t => !t.doneAt).sort((a, b) => a.prio - b.prio || a.deadline - b.deadline);
  const done = tasks.filter(t => t.doneAt).sort((a, b) => b.doneAt - a.doneAt);
  const shown = tab === 'todo' ? todo : done;
  $('list').innerHTML = shown.length ? shown.map(t => card(t, now)).join('')
    : `<div class="empty">${tab === 'todo' ? 'Nenhuma tarefa pendente' : 'Nenhuma tarefa concluída'}</div>`;
  $('nTodo').textContent = todo.length ? `(${todo.length})` : '';
  $('nDone').textContent = done.length ? `(${done.length})` : '';
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  if (openId && !$('overlay').hidden && !editing) fillModal();
}

// ---- formulário de criação
const dotColor = (sel, dot) => dot.style.setProperty('--c', PRIOS[+sel.value].color);
$('prio').onchange = () => dotColor($('prio'), document.querySelector('#form .dot'));
dotColor($('prio'), document.querySelector('#form .dot'));

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = $('title').value.trim(), days = parseFloat($('days').value);
  if (!title || !(days > 0)) return;
  const now = Date.now();
  tasks.push({ id: now + Math.random().toString(36).slice(2, 6), title, description: '', prio: +$('prio').value, createdAt: now, deadline: now + days * DAY, doneAt: null });
  save(); $('title').value = ''; $('days').value = 7; tab = 'todo'; render(); $('title').focus();
});

// ---- lista
$('list').addEventListener('click', (e) => {
  const c = e.target.closest('.card'); if (!c) return;
  const t = tasks.find(x => x.id === c.dataset.id); if (!t) return;
  if (e.target.closest('[data-a="toggle"]')) { t.doneAt = t.doneAt ? null : Date.now(); save(); render(); return; }
  openModal(t.id);
});
document.querySelectorAll('.tab').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });

// ---- modal
const cur = () => tasks.find(x => x.id === openId);
function setEdit(on) {
  editing = on;
  $('modal').classList.toggle('editing', on);
  ['mTitle', 'mDesc', 'mPrio', 'mDays'].forEach(id => $(id).disabled = !on);
  $('mEdit').innerHTML = on ? ICONS.check : ICONS.pencil;
  $('mEdit').classList.toggle('save', on);
  $('mEdit').title = on ? 'Salvar' : 'Editar';
}
function fillModal() {
  const t = cur(); if (!t) return closeModal();
  $('mTitle').value = t.title; $('mDesc').value = t.description || '';
  $('mPrio').value = t.prio; $('mDays').value = daysOf(t);
  dotColor($('mPrio'), $('mDot'));
  $('mInfo').innerHTML = metaHtml(t, Date.now());
}
function openModal(id) {
  openId = id; fillModal(); setEdit(false); resetDel();
  $('overlay').hidden = false; $('overlay').scrollTop = 0;
}
function closeModal() { $('overlay').hidden = true; openId = null; setEdit(false); }
function resetDel() { $('mDel').classList.remove('confirm'); $('mDel').innerHTML = ICONS.trash + ' Excluir card'; }
$('mPrio').onchange = () => dotColor($('mPrio'), $('mDot'));
$('mClose').onclick = closeModal;
$('overlay').addEventListener('mousedown', (e) => { if (e.target === $('overlay')) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('overlay').hidden) closeModal(); });
$('mEdit').onclick = () => {
  const t = cur(); if (!t) return;
  if (!editing) { setEdit(true); $('mTitle').focus(); return; }
  const title = $('mTitle').value.trim(), days = parseFloat($('mDays').value);
  if (!title || !(days > 0)) { (!title ? $('mTitle') : $('mDays')).focus(); return; }
  const oldDl = t.deadline;
  t.title = title; t.description = $('mDesc').value.trim(); t.prio = +$('mPrio').value;
  if (Math.abs(days - daysOf(t)) > 0.001) { t.deadline = t.createdAt + days * DAY; t.alerted = {}; }
  alerts.delete(t.id);
  save(); setEdit(false); render(); fillModal();
};
$('mDel').onclick = () => {
  if (!$('mDel').classList.contains('confirm')) {
    $('mDel').classList.add('confirm'); $('mDel').innerHTML = ICONS.trash + ' Confirmar exclusão'; return;
  }
  tasks = tasks.filter(x => x.id !== openId); save(); closeModal(); render();
};

// ---- ícones estáticos e janela
$('mic').innerHTML = ICONS.mic; $('add').innerHTML = ICONS.plus;
$('mClose').innerHTML = ICONS.x; $('hide').innerHTML = ICONS.x; $('toggle').innerHTML = ICONS.minus;
$('hide').onclick = () => window.api.hide();
$('toggle').onclick = () => {
  const c = document.body.classList.toggle('collapsed');
  $('toggle').innerHTML = c ? ICONS.expand : ICONS.minus;
  window.api.setCollapsed(c);
};

// ---- alertas de prazo (1 hora, 30 min e 10 min antes)
const BANDS = [10, 30, 60]; // minutos, do mais urgente ao menos
const alerts = new Map();   // taskId -> { left, band }
let muted = localStorage.getItem('muted') === '1';
let actx = null;

function beep(freq, start, len) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = 'sine'; o.frequency.value = freq; o.connect(g); g.connect(actx.destination);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, start + len);
  o.start(start); o.stop(start + len + 0.05);
}
function playAlarm(band) {
  if (muted) return;
  try {
    actx = actx || new AudioContext(); actx.resume();
    const n = band === 10 ? 4 : band === 30 ? 3 : 2, f = band === 10 ? 1320 : band === 30 ? 1100 : 880;
    const t0 = actx.currentTime + 0.05;
    for (let i = 0; i < n; i++) { beep(f, t0 + i * 0.32, 0.22); }
  } catch {}
}
const bandColor = (b) => b === 10 ? '#f87171' : b === 30 ? '#fb923c' : '#facc15';

function checkDeadlines() {
  const now = Date.now(); let dirty = false, fired = null;
  for (const t of tasks) {
    if (t.doneAt) continue;
    const left = t.deadline - now; if (left <= 0) continue;
    const band = BANDS.find(m => left <= m * 60000); if (!band) continue;
    t.alerted = t.alerted || {};
    if (!t.alerted[band]) {
      BANDS.forEach(m => { if (left <= m * 60000) t.alerted[m] = true; });
      dirty = true; fired = { t, band, left };
      alerts.set(t.id, { left, band });
      window.api.notify('⏰ Prazo acabando', `${t.title} — restam ${dur(left)}`);
    }
  }
  if (dirty) save();
  if (fired) {
    playAlarm(fired.band);
    if (document.body.classList.contains('collapsed')) { document.body.classList.remove('collapsed'); $('toggle').innerHTML = ICONS.minus; }
    window.api.expand();
  }
  renderAlerts();
}
function renderAlerts() {
  for (const id of [...alerts.keys()]) { const t = tasks.find(x => x.id === id); if (!t || t.doneAt) alerts.delete(id); }
  $('alerts').innerHTML = [...alerts].map(([id, a]) => {
    const t = tasks.find(x => x.id === id);
    return `<div class="alert" style="--c:${bandColor(a.band)}" data-id="${id}">${ICONS.bell}
      <div class="txt"><b>${esc(t.title)}</b>Prazo acabando: restam ${dur(Math.max(0, t.deadline - Date.now()))}</div>
      <button data-a="view">Ver</button><button data-a="dismiss" title="Dispensar">${ICONS.x}</button></div>`;
  }).join('');
}
$('alerts').addEventListener('click', (e) => {
  const el = e.target.closest('.alert'), b = e.target.closest('button'); if (!el || !b) return;
  if (b.dataset.a === 'view') openModal(el.dataset.id);
  alerts.delete(el.dataset.id); renderAlerts();
});
const paintMute = () => { $('mute').innerHTML = muted ? ICONS.bellOff : ICONS.bell; $('mute').title = muted ? 'Som desligado (clique para ligar)' : 'Som ligado (clique para silenciar)'; };
$('mute').onclick = () => { muted = !muted; localStorage.setItem('muted', muted ? '1' : '0'); paintMute(); if (!muted) playAlarm(60); };
paintMute();

render(); setInterval(render, 30000);
checkDeadlines(); setInterval(checkDeadlines, 10000);
