/* ============================================================
   store.js — состояние, хранилище, агрегации
   ============================================================ */

const KEY = 'fin.v1';

/* ---------- Стартовые данные ---------- */
/* Проекты: заработок и расходы по бизнесу. projectId = null — личное. */
const SEED_PROJECTS = [
  { id: 'p_kaz',   name: 'Каз',     icon: 'dice',   color: 'red'    },
  { id: 'p_proxy', name: 'Прокси',  icon: 'globe',  color: 'blue'   },
  { id: 'p_sms',   name: 'СМС',     icon: 'sms',    color: 'green'  },
  { id: 'p_vpn',   name: 'ВПН',     icon: 'shield', color: 'indigo' },
  { id: 'p_mob',   name: 'Мобилки', icon: 'phone',  color: 'orange' },
  { id: 'p_trk',   name: 'Трики',   icon: 'wand',   color: 'purple' }
];

/* kind: 'biz' — категории проектов, 'life' — личные траты.
   daily: поле в «Итогах дня» по проекту. */
const SEED_GROUPS = [
  { id: 'g_rev',     name: 'Выручка',            type: 'income',  kind: 'biz',  icon: 'cash',      color: 'green',  limit: null, daily: true },
  { id: 'g_prov',    name: 'Провайдеры',         type: 'expense', kind: 'biz',  icon: 'server',    color: 'blue',   limit: null, daily: true },
  { id: 'g_ads',     name: 'Реклама',            type: 'expense', kind: 'biz',  icon: 'megaphone', color: 'orange', limit: null, daily: true },
  { id: 'g_srv',     name: 'Серверы и сервисы',  type: 'expense', kind: 'biz',  icon: 'cloud',     color: 'teal',   limit: null },
  { id: 'g_team',    name: 'Команда',            type: 'expense', kind: 'biz',  icon: 'users',     color: 'purple', limit: null },
  { id: 'g_fee',     name: 'Комиссии',           type: 'expense', kind: 'biz',  icon: 'percent',   color: 'brown',  limit: null },
  { id: 'g_bizoth',  name: 'Прочее',             type: 'expense', kind: 'biz',  icon: 'folder',    color: 'gray',   limit: null, daily: true },

  { id: 'g_groc',    name: 'Продукты',           type: 'expense', kind: 'life', icon: 'cart',      color: 'green',  limit: null },
  { id: 'g_cafe',    name: 'Кафе и рестораны',   type: 'expense', kind: 'life', icon: 'coffee',    color: 'brown',  limit: null },
  { id: 'g_deliv',   name: 'Доставка',           type: 'expense', kind: 'life', icon: 'bike',      color: 'yellow', limit: null },
  { id: 'g_trans',   name: 'Такси и транспорт',  type: 'expense', kind: 'life', icon: 'car',       color: 'blue',   limit: null },
  { id: 'g_home',    name: 'Дом и коммуналка',   type: 'expense', kind: 'life', icon: 'home',      color: 'teal',   limit: null },
  { id: 'g_subs',    name: 'Связь и подписки',   type: 'expense', kind: 'life', icon: 'repeat',    color: 'indigo', limit: null },
  { id: 'g_heal',    name: 'Здоровье',           type: 'expense', kind: 'life', icon: 'health',    color: 'red',    limit: null },
  { id: 'g_shop',    name: 'Покупки',            type: 'expense', kind: 'life', icon: 'bag',       color: 'pink',   limit: null },
  { id: 'g_fun',     name: 'Развлечения',        type: 'expense', kind: 'life', icon: 'game',      color: 'purple', limit: null },
  { id: 'g_travel',  name: 'Путешествия',        type: 'expense', kind: 'life', icon: 'plane',     color: 'teal',   limit: null },
  { id: 'g_cashout', name: 'Переводы и наличные',type: 'expense', kind: 'life', icon: 'swap',      color: 'gray',   limit: null },
  { id: 'g_lother',  name: 'Прочие траты',       type: 'expense', kind: 'life', icon: 'wallet',    color: 'mint',   limit: null },

  { id: 'g_lin',     name: 'Поступления',        type: 'income',  kind: 'life', icon: 'card',      color: 'mint',   limit: null }
];

const SEED_TEMPLATES = [
  { id: 't_groc', name: 'Продукты', type: 'expense', amount: null, groupId: 'g_groc',  icon: 'cart',   color: 'green',  fav: true },
  { id: 't_cafe', name: 'Кафе',     type: 'expense', amount: null, groupId: 'g_cafe',  icon: 'coffee', color: 'brown',  fav: true },
  { id: 't_taxi', name: 'Такси',    type: 'expense', amount: null, groupId: 'g_trans', icon: 'car',    color: 'blue',   fav: true },
  { id: 't_glov', name: 'Доставка', type: 'expense', amount: null, groupId: 'g_deliv', icon: 'bike',   color: 'yellow', fav: true }
];

const DEFAULTS = {
  v: 3,
  settings: { theme: 'auto', haptic: true, sound: true, lastProject: 'p_kaz' },
  projects: SEED_PROJECTS,
  groups: SEED_GROUPS,
  templates: SEED_TEMPLATES,
  tx: [],
  rates: {},      /* 'YYYY-MM-DD' → { USD, RUB } — сколько лари за 1 единицу (НБГ) */
  merchants: {}   /* ключ мерчанта → { groupId, projectId } — чему научилось приложение */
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
    if (!Array.isArray(S.projects))  S.projects  = structuredClone(SEED_PROJECTS);
    if (!Array.isArray(S.groups))    S.groups    = structuredClone(SEED_GROUPS);
    if (!Array.isArray(S.templates)) S.templates = structuredClone(SEED_TEMPLATES);
    if (!Array.isArray(S.tx))        S.tx        = [];
    if (!S.rates || typeof S.rates !== 'object') S.rates = {};
    if (!S.merchants || typeof S.merchants !== 'object') S.merchants = {};
    if ((parsed.v || 1) < 2) migrateV1(parsed);
    if (S.v < 3) {   /* v3: категория «Путешествия» для Hotel/Travel из TBC */
      const have = new Set(S.groups.map(g => g.id));
      SEED_GROUPS.filter(g => g.id === 'g_travel' && !have.has(g.id)).forEach(g => S.groups.push(structuredClone(g)));
      S.v = 3; save();
    }
    S.tx = S.tx.filter(t => t && typeof t.amount === 'number' && isFinite(t.amount) && t.date);
  } catch {
    S = structuredClone(DEFAULTS);
  }
}

/* v1 → v2: одна валюта и только личные группы.
   Старые группы становятся личными, добавляются проекты и бизнес-категории,
   суммы пересчитываются в $ по курсу на дату (см. fixPendingRates). */
function migrateV1(parsed) {
  const cur = { '₽': 'RUB', '$': 'USD' }[parsed.settings?.currency] || 'USD';
  S.groups.forEach(g => { if (!g.kind) g.kind = 'life'; });
  const have = new Set(S.groups.map(g => g.id));
  /* старые группы остаются, недостающие новые (проектные и для TBC-правил) добавляются */
  SEED_GROUPS.filter(g => !have.has(g.id)).forEach(g => S.groups.push(structuredClone(g)));
  S.projects = structuredClone(SEED_PROJECTS);
  S.tx.forEach(t => {
    if (t.cur) return;
    t.cur = cur; t.orig = t.amount; t.projectId = null;
    if (cur !== 'USD') t.rq = 1;      /* курс ещё не подтянут */
  });
  delete S.settings.currency;
  S.v = 2;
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
const projById = id => S.projects.find(p => p.id === id) || null;
const activeProjects = () => S.projects.filter(p => !p.archived);
const groupsOf = (type, kind) => S.groups.filter(g => g.type === type && (g.kind || 'life') === kind);

/* Фильтр «области»: all — всё, biz — проекты, life — личное, p_xxx — один проект */
function scopeFn(scope) {
  if (!scope || scope === 'all') return () => true;
  if (scope === 'biz') return t => !!t.projectId;
  if (scope === 'life') return t => !t.projectId;
  return t => t.projectId === scope;
}

/* Итоги по проектам за диапазон: [{project, income, expense, net, margin, list}] */
function byProject(range) {
  const list = txIn(range);
  return activeProjects().map(p => {
    const own = list.filter(t => t.projectId === p.id);
    const t = totals(own);
    return { project: p, ...t, list: own, margin: t.income > 0 ? (t.net / t.income) * 100 : null };
  });
}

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
function series(range, bucket, scope = 'all') {
  const sf = scopeFn(scope);
  const out = [];
  if (bucket === 'month') {
    const s = parseD(range.from), e = parseD(range.to);
    let cur = new Date(s.getFullYear(), s.getMonth(), 1);
    while (cur <= e) {
      const from = dstr(cur);
      const to = dstr(new Date(cur.getFullYear(), cur.getMonth() + 1, 0));
      const t = totals(S.tx.filter(x => x.date >= from && x.date <= to && sf(x)));
      out.push({ key: from, label: cur.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', ''), ...t });
      cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    }
  } else {
    const s = parseD(range.from), e = parseD(range.to);
    const map = new Map();
    for (const t of S.tx) {
      if (!inRange(t, range) || !sf(t)) continue;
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
function lastDaysSeries(n, scope = 'all') {
  const to = new Date(); to.setHours(0, 0, 0, 0);
  const from = addDays(to, -(n - 1));
  return series({ from: dstr(from), to: dstr(to) }, 'day', scope);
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
function metrics(period, ref = new Date(), scope = 'all') {
  const range = periodRange(period, ref);
  const sf = scopeFn(scope);
  const list = txIn(range).filter(sf);
  const t = totals(list);

  const prev = prevRange(period, ref);
  const pt = prev ? totals(txIn(prev).filter(sf)) : null;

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
/* amount — всегда в $ (для итогов), orig/cur — как ввели (₾, ₽ или $) */
function addTx({ type, amount, orig, cur, groupId, templateId, projectId, note, merchant, source, daily, rq, date }) {
  const t = {
    id: uid('x_'), type, amount: Math.round(amount * 100) / 100,
    orig: Math.round((orig ?? amount) * 100) / 100, cur: cur || 'USD',
    groupId: groupId || null, templateId: templateId || null, projectId: projectId || null,
    note: (note || '').trim(), date: date || today(), ts: Date.now()
  };
  if (merchant) t.merchant = merchant;
  if (source) t.source = source;
  if (daily) t.daily = daily;
  if (rq) t.rq = 1;
  S.tx.push(t); save(); return t;
}

function updateTx(id, patch) {
  const t = S.tx.find(x => x.id === id);
  if (!t) return null;
  Object.assign(t, patch);
  if (typeof t.amount === 'number') t.amount = Math.round(t.amount * 100) / 100;
  if (!patch.rq) delete t.rq;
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

function saveProject(data, id) {
  if (id) {
    const p = projById(id); if (!p) return null;
    Object.assign(p, data); save(); return p;
  }
  const p = { id: uid('p_'), ...data };
  S.projects.push(p); save(); return p;
}

/* Удаление проекта: его операции тоже удаляются — без проекта
   бизнес-категории потеряли бы смысл и смешались бы с личными тратами. */
function removeProject(id) {
  S.projects = S.projects.filter(p => p.id !== id);
  S.tx = S.tx.filter(t => t.projectId !== id);
  Object.keys(S.merchants).forEach(k => { if (S.merchants[k].projectId === id) delete S.merchants[k]; });
  if (S.settings.lastProject === id) S.settings.lastProject = S.projects[0]?.id || null;
  save();
}

/* ---------- Демо-данные ---------- */
function seedDemo() {
  const rnd = (a, b) => Math.round(a + Math.random() * (b - a));
  const PLAN = {   /* выручка, провайдеры, реклама в $ за день */
    p_kaz: [400, 1400, 120, 380, 60, 220], p_proxy: [150, 500, 70, 260, 10, 60],
    p_sms: [40, 160, 20, 90, 0, 25],      p_vpn: [30, 120, 8, 30, 0, 30],
    p_mob: [60, 220, 30, 120, 0, 40],     p_trk: [20, 140, 0, 30, 0, 40]
  };
  const LIFE = [['g_groc', 15, 90], ['g_cafe', 20, 70], ['g_trans', 6, 25], ['g_deliv', 18, 45]];
  let n = 0;
  for (let i = 29; i >= 0; i--) {
    const d = dstr(addDays(new Date(), -i));
    const ts = Date.now() - i * 86400000;
    for (const p of activeProjects()) {
      const pl = PLAN[p.id] || [50, 200, 10, 80, 0, 30];
      const rows = [['income', 'g_rev', rnd(pl[0], pl[1])], ['expense', 'g_prov', rnd(pl[2], pl[3])], ['expense', 'g_ads', rnd(pl[4], pl[5])]];
      for (const [type, groupId, usd] of rows) {
        if (usd <= 0) continue;
        S.tx.push({ id: uid('x_'), type, amount: usd, orig: usd, cur: 'USD', groupId, templateId: null,
                    projectId: p.id, note: '', date: d, ts, daily: d });
        n++;
      }
    }
    const cnt = rnd(1, 3);
    for (let k = 0; k < cnt; k++) {
      const [groupId, a, b] = LIFE[rnd(0, LIFE.length - 1)];
      const gel = rnd(a, b);
      S.tx.push({ id: uid('x_'), type: 'expense', amount: Math.round(gel / 2.7 * 100) / 100, orig: gel, cur: 'GEL',
                  groupId, templateId: null, projectId: null, note: '', date: d, ts, rq: 1 });
      n++;
    }
  }
  save();
  return n;
}
