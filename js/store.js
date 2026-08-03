/* ============================================================
   store.js — состояние, хранилище, агрегации
   ============================================================ */

const KEY = 'fin.v1';

/* ---------- Стартовые данные ---------- */
const SEED_GROUPS = [
  { id: 'g_food',  name: 'Еда',          type: 'expense', icon: 'food',      color: 'orange', limit: null },
  { id: 'g_trans', name: 'Транспорт',    type: 'expense', icon: 'car',       color: 'blue',   limit: null },
  { id: 'g_home',  name: 'Дом',          type: 'expense', icon: 'home',      color: 'teal',   limit: null },
  { id: 'g_heal',  name: 'Здоровье',     type: 'expense', icon: 'health',    color: 'red',    limit: null },
  { id: 'g_fun',   name: 'Развлечения',  type: 'expense', icon: 'game',      color: 'purple', limit: null },
  { id: 'g_shop',  name: 'Покупки',      type: 'expense', icon: 'bag',       color: 'pink',   limit: null },
  { id: 'g_work',  name: 'Работа',       type: 'income',  icon: 'briefcase', color: 'green',  limit: null },
  { id: 'g_side',  name: 'Подработка',   type: 'income',  icon: 'bolt',      color: 'mint',   limit: null },
  { id: 'g_other', name: 'Прочий доход', type: 'income',  icon: 'piggy',     color: 'indigo', limit: null }
];

const SEED_TEMPLATES = [
  { id: 't_groc', name: 'Продукты',  type: 'expense', amount: null, groupId: 'g_food',  icon: 'cart',   color: 'orange', fav: true  },
  { id: 't_cafe', name: 'Кафе',      type: 'expense', amount: null, groupId: 'g_food',  icon: 'coffee', color: 'brown',  fav: true  },
  { id: 't_taxi', name: 'Такси',     type: 'expense', amount: null, groupId: 'g_trans', icon: 'car',    color: 'yellow', fav: true  },
  { id: 't_fuel', name: 'Бензин',    type: 'expense', amount: null, groupId: 'g_trans', icon: 'fuel',   color: 'blue',   fav: false },
  { id: 't_rent', name: 'Аренда',    type: 'expense', amount: null, groupId: 'g_home',  icon: 'home',   color: 'teal',   fav: false },
  { id: 't_conn', name: 'Связь',     type: 'expense', amount: null, groupId: 'g_home',  icon: 'phone',  color: 'indigo', fav: false },
  { id: 't_phar', name: 'Аптека',    type: 'expense', amount: null, groupId: 'g_heal',  icon: 'pill',   color: 'red',    fav: false },
  { id: 't_subs', name: 'Подписки',  type: 'expense', amount: null, groupId: 'g_fun',   icon: 'repeat', color: 'purple', fav: false },
  { id: 't_cloth',name: 'Одежда',    type: 'expense', amount: null, groupId: 'g_shop',  icon: 'shirt',  color: 'pink',   fav: false },
  { id: 't_sal',  name: 'Зарплата',  type: 'income',  amount: null, groupId: 'g_work',  icon: 'cash',   color: 'green',  fav: true  },
  { id: 't_adv',  name: 'Аванс',     type: 'income',  amount: null, groupId: 'g_work',  icon: 'card',   color: 'mint',   fav: false },
  { id: 't_free', name: 'Фриланс',   type: 'income',  amount: null, groupId: 'g_side',  icon: 'laptop', color: 'blue',   fav: true  }
];

const DEFAULTS = {
  v: 1,
  settings: { theme: 'auto', currency: '₽', haptic: true, sound: true },
  groups: SEED_GROUPS,
  templates: SEED_TEMPLATES,
  tx: []
};

let S = structuredClone(DEFAULTS);

/* ---------- Хранилище ---------- */
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) { S = structuredClone(DEFAULTS); return; }
    const parsed = JSON.parse(raw);
    S = {
      ...structuredClone(DEFAULTS),
      ...parsed,
      settings: { ...DEFAULTS.settings, ...(parsed.settings || {}) }
    };
    if (!Array.isArray(S.groups))    S.groups    = structuredClone(SEED_GROUPS);
    if (!Array.isArray(S.templates)) S.templates = structuredClone(SEED_TEMPLATES);
    if (!Array.isArray(S.tx))        S.tx        = [];
    S.tx = S.tx.filter(t => t && typeof t.amount === 'number' && isFinite(t.amount) && t.date);
  } catch {
    S = structuredClone(DEFAULTS);
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { console.warn('Не удалось сохранить', e); }
}

const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- Даты ---------- */
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfWeek = d => { const x = new Date(d); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); x.setHours(0,0,0,0); return x; };
const startOfMonth = d => new Date(d.getFullYear(), d.getMonth(), 1);
const startOfYear = d => new Date(d.getFullYear(), 0, 1);
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000) + 1;

/* Диапазон периода: {from, to} — строки YYYY-MM-DD включительно */
function periodRange(period, ref = new Date()) {
  const d = new Date(ref); d.setHours(0, 0, 0, 0);
  switch (period) {
    case 'day':   return { from: dstr(d), to: dstr(d) };
    case 'week': { const s = startOfWeek(d); return { from: dstr(s), to: dstr(addDays(s, 6)) }; }
    case 'year': { const s = startOfYear(d); return { from: dstr(s), to: dstr(new Date(d.getFullYear(), 11, 31)) }; }
    case 'all': {
      if (!S.tx.length) return { from: dstr(startOfMonth(d)), to: dstr(d) };
      const dates = S.tx.map(t => t.date).sort();
      return { from: dates[0], to: dates[dates.length - 1] > dstr(d) ? dates[dates.length - 1] : dstr(d) };
    }
    case 'month':
    default: { const s = startOfMonth(d); return { from: dstr(s), to: dstr(new Date(d.getFullYear(), d.getMonth() + 1, 0)) }; }
  }
}

/* Предыдущий сопоставимый период */
function prevRange(period, ref = new Date()) {
  const d = new Date(ref); d.setHours(0, 0, 0, 0);
  switch (period) {
    case 'day':   return periodRange('day', addDays(d, -1));
    case 'week':  return periodRange('week', addDays(startOfWeek(d), -7));
    case 'year':  return periodRange('year', new Date(d.getFullYear() - 1, 0, 1));
    case 'all':   return null;
    case 'month':
    default:      return periodRange('month', new Date(d.getFullYear(), d.getMonth() - 1, 1));
  }
}

const PERIOD_NAME = { day: 'сегодня', week: 'на этой неделе', month: 'в этом месяце', year: 'в этом году', all: 'за всё время' };
const PERIOD_SHORT = { day: 'день', week: 'неделю', month: 'месяц', year: 'год', all: 'всё время' };
/* дательный падеж — для конструкции «к …» */
const PERIOD_PREV = { day: 'вчерашнему дню', week: 'прошлой неделе', month: 'прошлому месяцу', year: 'прошлому году', all: '' };

/* ---------- Выборки ---------- */
const inRange = (t, r) => t.date >= r.from && t.date <= r.to;
const txIn = r => S.tx.filter(t => inRange(t, r));

function totals(list) {
  let income = 0, expense = 0;
  for (const t of list) (t.type === 'income' ? (income += t.amount) : (expense += t.amount));
  return { income, expense, net: income - expense, count: list.length };
}

const groupById = id => S.groups.find(g => g.id === id) || null;
const tplById = id => S.templates.find(t => t.id === id) || null;

/* Разбивка по группам: [{group, sum, share, count}] */
function byGroup(list, type) {
  const map = new Map();
  let total = 0;
  for (const t of list) {
    if (t.type !== type) continue;
    const key = t.groupId || '_none';
    const cur = map.get(key) || { sum: 0, count: 0 };
    cur.sum += t.amount; cur.count++;
    map.set(key, cur);
    total += t.amount;
  }
  const out = [];
  for (const [gid, val] of map) {
    const g = groupById(gid);
    out.push({
      id: gid,
      name: g ? g.name : 'Без группы',
      icon: g ? g.icon : 'folder',
      color: g ? g.color : 'gray',
      sum: val.sum, count: val.count,
      share: total ? val.sum / total : 0
    });
  }
  return out.sort((a, b) => b.sum - a.sum);
}

/* Разбивка по шаблонам (топ-категории) */
function byTemplate(list, type) {
  const map = new Map();
  let total = 0;
  for (const t of list) {
    if (t.type !== type) continue;
    const key = t.templateId || ('note:' + (t.note || 'Без шаблона'));
    const cur = map.get(key) || { sum: 0, count: 0, t };
    cur.sum += t.amount; cur.count++;
    map.set(key, cur);
    total += t.amount;
  }
  const out = [];
  for (const [key, val] of map) {
    const tpl = key.startsWith('note:') ? null : tplById(key);
    const g = groupById(val.t.groupId);
    out.push({
      name: tpl ? tpl.name : (val.t.note || 'Без шаблона'),
      icon: tpl ? tpl.icon : (g ? g.icon : 'folder'),
      color: tpl ? tpl.color : (g ? g.color : 'gray'),
      sum: val.sum, count: val.count,
      share: total ? val.sum / total : 0
    });
  }
  return out.sort((a, b) => b.sum - a.sum);
}

/* Временной ряд. bucket: 'day' | 'month' */
function series(range, bucket) {
  const out = [];
  if (bucket === 'month') {
    const s = parseD(range.from), e = parseD(range.to);
    let cur = new Date(s.getFullYear(), s.getMonth(), 1);
    while (cur <= e) {
      const from = dstr(cur);
      const to = dstr(new Date(cur.getFullYear(), cur.getMonth() + 1, 0));
      const t = totals(S.tx.filter(x => x.date >= from && x.date <= to));
      out.push({ key: from, label: cur.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', ''), ...t });
      cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    }
  } else {
    const s = parseD(range.from), e = parseD(range.to);
    const map = new Map();
    for (const t of S.tx) {
      if (!inRange(t, range)) continue;
      const cur = map.get(t.date) || { income: 0, expense: 0 };
      t.type === 'income' ? (cur.income += t.amount) : (cur.expense += t.amount);
      map.set(t.date, cur);
    }
    for (let d = new Date(s); d <= e; d = addDays(d, 1)) {
      const k = dstr(d);
      const v = map.get(k) || { income: 0, expense: 0 };
      out.push({ key: k, label: String(d.getDate()), income: v.income, expense: v.expense, net: v.income - v.expense });
    }
  }
  return out;
}

/* Последние N дней (для мини-графика) */
function lastDaysSeries(n) {
  const to = new Date(); to.setHours(0, 0, 0, 0);
  const from = addDays(to, -(n - 1));
  return series({ from: dstr(from), to: dstr(to) }, 'day');
}

/* Бюджеты по группам за текущий месяц */
function budgets(ref = new Date()) {
  const r = periodRange('month', ref);
  const list = txIn(r);
  return S.groups
    .filter(g => g.type === 'expense' && g.limit > 0)
    .map(g => {
      const spent = list.filter(t => t.type === 'expense' && t.groupId === g.id)
                        .reduce((a, t) => a + t.amount, 0);
      return { ...g, spent, ratio: g.limit ? spent / g.limit : 0, left: g.limit - spent };
    })
    .sort((a, b) => b.ratio - a.ratio);
}

/* Ключевые метрики за период + сравнение с предыдущим */
function metrics(period, ref = new Date()) {
  const range = periodRange(period, ref);
  const list = txIn(range);
  const t = totals(list);

  const prev = prevRange(period, ref);
  const pt = prev ? totals(txIn(prev)) : null;

  const days = Math.max(1, daysBetween(range.from, range.to));
  const elapsed = (() => {
    const now = today();
    if (now < range.from) return 1;
    if (now > range.to) return days;
    return Math.max(1, daysBetween(range.from, now));
  })();

  const pct = (cur, old) => (old > 0 ? ((cur - old) / old) * 100 : null);

  return {
    range, prev, list, days, elapsed,
    ...t,
    avgExpense: t.expense / elapsed,
    avgIncome: t.income / elapsed,
    savingRate: t.income > 0 ? (t.net / t.income) * 100 : null,
    biggest: list.filter(x => x.type === 'expense').sort((a, b) => b.amount - a.amount)[0] || null,
    dExpense: pt ? pct(t.expense, pt.expense) : null,
    dIncome:  pt ? pct(t.income, pt.income) : null,
    prevTotals: pt
  };
}

/* ---------- Мутации ---------- */
function addTx({ type, amount, groupId, templateId, note, date }) {
  const t = {
    id: uid('x_'), type, amount: Math.round(amount * 100) / 100,
    groupId: groupId || null, templateId: templateId || null,
    note: (note || '').trim(), date: date || today(), ts: Date.now()
  };
  S.tx.push(t); save(); return t;
}

function updateTx(id, patch) {
  const t = S.tx.find(x => x.id === id);
  if (!t) return null;
  Object.assign(t, patch);
  if (typeof t.amount === 'number') t.amount = Math.round(t.amount * 100) / 100;
  save(); return t;
}

function removeTx(id) { S.tx = S.tx.filter(t => t.id !== id); save(); }

function saveTemplate(data, id) {
  if (id) {
    const t = tplById(id); if (!t) return null;
    Object.assign(t, data); save(); return t;
  }
  const t = { id: uid('t_'), fav: false, ...data };
  S.templates.push(t); save(); return t;
}

function removeTemplate(id) {
  S.templates = S.templates.filter(t => t.id !== id);
  S.tx.forEach(t => { if (t.templateId === id) t.templateId = null; });
  save();
}

function saveGroup(data, id) {
  if (id) {
    const g = groupById(id); if (!g) return null;
    Object.assign(g, data); save(); return g;
  }
  const g = { id: uid('g_'), limit: null, ...data };
  S.groups.push(g); save(); return g;
}

/* Удаление группы: шаблоны и операции остаются, но теряют привязку */
function removeGroup(id) {
  S.groups = S.groups.filter(g => g.id !== id);
  S.templates.forEach(t => { if (t.groupId === id) t.groupId = null; });
  S.tx.forEach(t => { if (t.groupId === id) t.groupId = null; });
  save();
}

/* ---------- Демо-данные ---------- */
function seedDemo() {
  const exp = S.templates.filter(t => t.type === 'expense');
  const inc = S.templates.filter(t => t.type === 'income');
  if (!exp.length || !inc.length) return 0;

  const ranges = {
    t_groc: [400, 3200], t_cafe: [180, 900], t_taxi: [200, 750], t_fuel: [1200, 3000],
    t_rent: [25000, 25000], t_conn: [400, 900], t_phar: [300, 1800],
    t_subs: [199, 999], t_cloth: [1500, 7000]
  };
  const rnd = (a, b) => Math.round(a + Math.random() * (b - a));
  let n = 0;

  for (let i = 59; i >= 0; i--) {
    const d = dstr(addDays(new Date(), -i));
    const count = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < count; k++) {
      const tpl = exp[Math.floor(Math.random() * exp.length)];
      if (tpl.id === 't_rent' && new Date(d).getDate() !== 5) continue;
      const [a, b] = ranges[tpl.id] || [200, 2000];
      S.tx.push({
        id: uid('x_'), type: 'expense', amount: rnd(a, b),
        groupId: tpl.groupId, templateId: tpl.id, note: '', date: d, ts: Date.now() - i * 86400000
      });
      n++;
    }
    const day = new Date(d).getDate();
    if (day === 10 || day === 25) {
      const tpl = inc[0];
      S.tx.push({
        id: uid('x_'), type: 'income', amount: day === 10 ? 95000 : 60000,
        groupId: tpl.groupId, templateId: tpl.id, note: '', date: d, ts: Date.now() - i * 86400000
      });
      n++;
    }
    if (Math.random() < 0.08 && inc.length > 1) {
      const tpl = inc[inc.length - 1];
      S.tx.push({
        id: uid('x_'), type: 'income', amount: rnd(5000, 40000),
        groupId: tpl.groupId, templateId: tpl.id, note: '', date: d, ts: Date.now() - i * 86400000
      });
      n++;
    }
  }
  const food = groupById('g_food'); if (food) food.limit = 35000;
  const trans = groupById('g_trans'); if (trans) trans.limit = 12000;
  const fun = groupById('g_fun'); if (fun) fun.limit = 8000;
  save();
  return n;
}
