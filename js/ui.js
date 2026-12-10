/* ============================================================
   ui.js — примитивы интерфейса: формат, хаптика, звук,
   тосты, шиты, алерты, сегменты, свайпы
   ============================================================ */

const $  = id => document.getElementById(id);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s == null ? '' : String(s);
  return d.innerHTML;
}

/* ---------- Деньги и числа ---------- */
const CUR = () => '$';   /* все итоги — в долларах */

function money(n, opts = {}) {
  const { sign = false, cur = true, compact = false } = opts;
  const v = Math.abs(n);
  let body;
  if (compact && v >= 1e6) body = (v / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' млн';
  else if (compact && v >= 1e4) body = Math.round(v / 1e3).toLocaleString('ru-RU') + ' тыс';
  else body = v.toLocaleString('ru-RU', {
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2
  });
  const s = sign ? (n > 0 ? '+' : n < 0 ? '−' : '') : (n < 0 ? '−' : '');
  return `${s}${body}${cur ? ' ' + CUR() : ''}`;
}

const pct = n => (n == null ? '—' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(Math.abs(n) < 10 ? 1 : 0)}%`);

function dateLabel(dstr) {
  const d = parseD(dstr), t = new Date(); t.setHours(0, 0, 0, 0);
  const diff = Math.round((d - t) / 86400000);
  if (diff === 0) return 'Сегодня';
  if (diff === -1) return 'Вчера';
  if (diff === 1) return 'Завтра';
  const sameYear = d.getFullYear() === t.getFullYear();
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
    weekday: Math.abs(diff) < 7 ? 'short' : undefined
  });
}

function rangeLabel(r) {
  const a = parseD(r.from), b = parseD(r.to);
  const optM = { day: 'numeric', month: 'short' };
  if (r.from === r.to) return a.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
      && a.getDate() === 1 && b.getDate() === new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate())
    return a.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  return `${a.toLocaleDateString('ru-RU', optM)} — ${b.toLocaleDateString('ru-RU', optM)}`.replace(/\./g, '');
}

/* ---------- Хаптика ---------- */
const HAPTIC = {
  light:  10,
  medium: [14],
  heavy:  [22],
  success:[10, 40, 16],
  error:  [26, 50, 26]
};
function haptic(kind = 'light') {
  if (!S.settings.haptic) return;
  if (!navigator.vibrate) return;
  try { navigator.vibrate(HAPTIC[kind] || 10); } catch {}
}

/* ---------- Звук (WebAudio, мягкие клики) ---------- */
const Audio_ = (() => {
  let ctx = null;
  const get = () => {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  function tone(freq, dur, { type = 'sine', vol = .05, slide = 0 } = {}) {
    if (!S.settings.sound) return;
    const c = get(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(vol, c.currentTime + .008);
    g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + .02);
  }
  return {
    tap:    () => tone(1180, .045, { vol: .035 }),
    key:    () => tone(880,  .04,  { vol: .03, slide: 60 }),
    open:   () => tone(660,  .10,  { vol: .035, slide: 200 }),
    close:  () => tone(520,  .09,  { vol: .03, slide: -140 }),
    save:   () => { tone(784, .09, { vol: .045 }); setTimeout(() => tone(1175, .13, { vol: .04 }), 70); },
    del:    () => tone(320,  .13,  { type: 'triangle', vol: .05, slide: -120 }),
    error:  () => { tone(240, .1, { type: 'square', vol: .03 }); setTimeout(() => tone(190, .14, { type: 'square', vol: .028 }), 90); },
    unlock: () => { const c = get(); if (c && c.state === 'suspended') c.resume(); }
  };
})();

/* ---------- Тосты ---------- */
function toast(text, iconName = 'check', color = 'var(--green)') {
  const box = $('toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span style="color:${color};display:flex">${icon(iconName)}</span><span>${esc(text)}</span>`;
  box.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 2200);
}

/* Летящая сумма */
function fly(text, color, x, y) {
  const el = document.createElement('div');
  el.className = 'fly'; el.textContent = text;
  el.style.cssText += `left:${x}px;top:${y}px;color:${color}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

/* ---------- Шиты ---------- */
let sheetStack = [];

function openSheet(id) {
  const el = $(id); if (!el) return;
  sheetStack.push(id);
  $('scrim').classList.add('show');
  requestAnimationFrame(() => { el.classList.add('show'); placeSegs(); });
  Audio_.open(); haptic('light');
  document.body.style.overflow = 'hidden';
}

function closeSheet(id) {
  const target = id || sheetStack[sheetStack.length - 1];
  const el = $(target); if (!el) return;
  el.classList.remove('show');
  el.style.transform = '';
  sheetStack = sheetStack.filter(s => s !== target);
  if (!sheetStack.length) {
    $('scrim').classList.remove('show');
    document.body.style.overflow = '';
  }
  Audio_.close();
}

function closeAllSheets() {
  [...sheetStack].forEach(id => closeSheet(id));
  $('actionSheet').classList.remove('show');
  $('alertWrap').classList.remove('show');
  $('scrim').classList.remove('show');
  document.body.style.overflow = '';
  sheetStack = [];
}

/* Свайп вниз для закрытия шита */
function makeDismissable(sheetId) {
  const el = $(sheetId);
  const handle = el.querySelector('.sheet-nav');
  const grab = el.querySelector('.grabber');
  let y0 = 0, dy = 0, active = false;

  const start = e => {
    const body = el.querySelector('.sheet-body');
    if (body && body.scrollTop > 0 && !e.target.closest('.grabber, .sheet-nav')) return;
    active = true; dy = 0; y0 = e.touches ? e.touches[0].clientY : e.clientY;
    el.style.transition = 'none';
  };
  const move = e => {
    if (!active) return;
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    dy = Math.max(0, y - y0);
    el.style.transform = `translateY(${dy}px)`;
  };
  const end = () => {
    if (!active) return;
    active = false;
    el.style.transition = '';
    if (dy > 110) { el.style.transform = ''; closeSheet(sheetId); haptic('light'); }
    else el.style.transform = '';
  };

  [handle, grab].forEach(h => {
    if (!h) return;
    h.addEventListener('touchstart', start, { passive: true });
    h.addEventListener('touchmove', move, { passive: true });
    h.addEventListener('touchend', end);
  });
}

/* ---------- Алерты ---------- */
function alertBox({ title, message = '', buttons }) {
  return new Promise(resolve => {
    $('alertT').textContent = title;
    $('alertM').textContent = message;
    $('alertM').style.display = message ? '' : 'none';
    const box = $('alertBtns');
    box.className = 'alert-btns' + (buttons.length > 2 ? ' col' : '');
    box.innerHTML = '';
    buttons.forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'alert-b' + (b.bold ? ' bold' : '') + (b.danger ? ' danger' : '');
      btn.textContent = b.label;
      btn.onclick = () => {
        $('alertWrap').classList.remove('show');
        haptic('light'); Audio_.tap();
        resolve(b.value);
      };
      box.appendChild(btn);
    });
    $('alertWrap').classList.add('show');
    haptic('medium');
  });
}

const confirmBox = (title, message, okLabel = 'Удалить', danger = true) =>
  alertBox({
    title, message,
    buttons: [
      { label: 'Отмена', value: false, bold: true },
      { label: okLabel, value: true, danger }
    ]
  });

/* ---------- Action sheet ---------- */
function actionSheet(title, actions) {
  const box = $('asGroup');
  box.innerHTML = title ? `<div class="as-title">${esc(title)}</div>` : '';
  actions.forEach(a => {
    const b = document.createElement('button');
    b.className = 'as-btn' + (a.danger ? ' danger' : '');
    b.textContent = a.label;
    b.onclick = () => { hideActionSheet(); haptic('light'); setTimeout(a.fn, 180); };
    box.appendChild(b);
  });
  $('scrim').classList.add('show');
  requestAnimationFrame(() => $('actionSheet').classList.add('show'));
  haptic('light'); Audio_.open();
}

function hideActionSheet() {
  $('actionSheet').classList.remove('show');
  if (!sheetStack.length) $('scrim').classList.remove('show');
  Audio_.close();
}

/* ---------- Сегментированный контрол ---------- */
const SEGS = {};

/* Пересчитать положение ползунков у всех видимых сегментов.
   Нужно после показа страницы или шита: у скрытых элементов ширина = 0. */
function placeSegs() {
  Object.values(SEGS).forEach(c => c && c.place(false));
}

function initSeg(segId, thumbId, onChange) {
  const seg = $(segId), thumb = $(thumbId);
  if (!seg || !thumb) return;
  const btns = $$('.seg-btn', seg);

  const place = (animate = true) => {
    const on = seg.querySelector('.seg-btn.on') || btns[0];
    if (!on || !on.offsetWidth) return;   // элемент скрыт — размеры нулевые
    if (!animate) thumb.style.transition = 'none';
    thumb.style.width = on.offsetWidth + 'px';
    thumb.style.transform = `translateX(${on.offsetLeft - 2}px)`;
    if (!animate) requestAnimationFrame(() => (thumb.style.transition = ''));
  };

  btns.forEach(b => b.addEventListener('click', () => {
    if (b.classList.contains('on')) return;
    btns.forEach(x => x.classList.remove('on'));
    b.classList.add('on');
    place();
    haptic('light'); Audio_.tap();
    onChange && onChange(b.dataset.p || b.dataset.t, b);
  }));

  requestAnimationFrame(() => place(false));
  window.addEventListener('resize', () => place(false));

  const ctrl = { place, set: v => {
    const b = btns.find(x => (x.dataset.p || x.dataset.t) === v);
    if (!b) return;
    btns.forEach(x => x.classList.remove('on'));
    b.classList.add('on'); place(false);
  }};
  SEGS[segId] = ctrl;
  return ctrl;
}

/* ---------- Переключатель ---------- */
function bindSwitch(el, getVal, setVal) {
  const sync = () => el.classList.toggle('on', !!getVal());
  const fire = () => { setVal(!getVal()); sync(); haptic('light'); Audio_.tap(); };
  el.addEventListener('click', fire);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); } });
  sync();
  return sync;
}

/* ---------- Свайп-удаление строк ---------- */
let openSwipe = null;

function bindSwipe(row, onDelete) {
  const content = row.querySelector('.swipe-content');
  let x0 = 0, dx = 0, active = false, locked = null;

  row.addEventListener('touchstart', e => {
    if (openSwipe && openSwipe !== row) { openSwipe.classList.remove('open'); openSwipe = null; }
    x0 = e.touches[0].clientX; dx = 0; active = true; locked = null;
    content.style.transition = 'none';
  }, { passive: true });

  row.addEventListener('touchmove', e => {
    if (!active) return;
    const cx = e.touches[0].clientX;
    dx = cx - x0;
    if (locked === null && Math.abs(dx) > 6) locked = true;
    if (!locked) return;
    const base = row.classList.contains('open') ? -78 : 0;
    const t = Math.max(-100, Math.min(0, base + dx));
    content.style.transform = `translateX(${t}px)`;
  }, { passive: true });

  row.addEventListener('touchend', () => {
    if (!active) return;
    active = false;
    content.style.transition = '';
    content.style.transform = '';
    const wasOpen = row.classList.contains('open');
    if (!wasOpen && dx < -45) { row.classList.add('open'); openSwipe = row; haptic('light'); }
    else if (wasOpen && dx > 30) { row.classList.remove('open'); openSwipe = null; }
    else if (!wasOpen) row.classList.remove('open');
  });

  row.querySelector('.swipe-action').addEventListener('click', e => {
    e.stopPropagation();
    row.classList.remove('open'); openSwipe = null;
    onDelete();
  });
}
