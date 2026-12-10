/* ============================================================
   tbc.js — импорт трат со скриншота приложения TBC
   Распознавание текста — Tesseract.js прямо в браузере
   (без сервера и нейросетей по API, скриншот никуда не уходит).
   Дальше: разбор строк → операции → категория по названию
   магазина (правила + то, чему приложение научилось).
   ============================================================ */

const TESS_SRC = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
const OCR_LANGS = ['eng', 'rus', 'kat'];

/* ---------- Правила категорий (подстрока в названии → категория) ---------- */
const TBC_RULES = [
  ['g_deliv',   ['glovo', 'wolt', 'bolt food', 'boltfood', 'yandex eda', 'яндекс еда', 'delivery']],
  ['g_trans',   ['bolt', 'yandex', 'яндекс', 'yandex go', 'yandex.go', 'yango', 'uber', 'maxim', 'taxi', 'такси', 'ტაქსი', 'metro', 'метро',
                 'transport', 'ttc', 'metromoney', 'parking', 'паркинг', 'gulf', 'wissol', 'socar', 'rompetrol',
                 'lukoil', 'fuel', 'азс', 'airline', 'airways', 'georgian bus', 'railway']],
  ['g_groc',    ['carrefour', 'spar', 'nikora', 'ნიკორა', 'goodwill', 'гудвил', 'agrohub', 'nabiji', 'ნაბიჯი', 'fresco',
                 'ფრესკო', 'smart', 'სმარტი', 'europroduct', 'ევროპროდუქტი', 'magniti', 'market', 'маркет', 'მარკეტი',
                 'supermarket', 'супермаркет', 'zgapari', 'libre', 'daily', 'ori nabiji', 'foodmart', 'ფუდმარტი']],
  ['g_cafe',    ['cafe', 'café', 'coffee', 'кафе', 'кофе', 'კაფე', 'restaurant', 'ресторан', 'რესტორანი', 'mcdonald',
                 'kfc', 'wendy', 'burger', 'pizza', 'пицц', 'dunkin', 'starbucks', 'entree', 'shawarma', 'шаурм',
                 'khinkali', 'хинкал', 'bar ', ' bar', 'pub', 'бар', 'bakery', 'пекарн', 'dominos', 'subway',
                 'coffeesta', 'mama terra', 'barbarestan', 'machakhela', 'мачахела']],
  ['g_travel',  ['hotel', 'hostel', 'airbnb', 'booking.com', 'otel', 'отель', 'სასტუმრო',
                 'airlines', 'pegasus', 'wizz', 'turkish air']],
  ['g_subs',    ['magti', 'მაგთი', 'silknet', 'სილქნეტი', 'cellfie', 'beeline', 'telegram', 'apple.com', 'itunes',
                 'google', 'youtube', 'netflix', 'spotify', 'openai', 'chatgpt', 'anthropic', 'claude', 'github',
                 'icloud', 'microsoft', 'adobe', 'notion', 'figma', 'vpn']],
  ['g_home',    ['telasi', 'თელასი', 'gwp', 'energo', 'ენერგო', 'water', 'коммунал', 'te-gaz', 'sakorgas', 'gas',
                 'rent', 'аренда', 'ikea', 'home', 'дом', 'house', 'domino', 'nova', 'hypermarket']],
  ['g_heal',    ['aversi', 'ავერსი', 'psp', 'pharmadepot', 'farmadepo', 'gpc', 'pharmacy', 'аптек', 'აფთიაქი', 'clinic',
                 'клиник', 'კლინიკა', 'dental', 'стомат', 'hospital', 'fitness', 'gym', 'фитнес']],
  ['g_shop',    ['zara', 'h&m', 'waikiki', 'defacto', 'alta', 'zoommer', 'ზუმერი', 'elit', 'temu', 'aliexpress', 'amazon',
                 'ozon', 'wildberries', 'east point', 'mall', 'молл', 'galleria', 'გალერეა', 'decathlon', 'nike',
                 'adidas', 'lcw', 'pull&bear', 'bershka', 'mango', 'ebay', 'store', 'shop', 'магазин']],
  ['g_fun',     ['cinema', 'кино', 'კინო', 'cavea', 'steam', 'playstation', 'xbox', 'club', 'клуб', 'ticket', 'билет',
                 'tkt.ge', 'biletebi', 'concert', 'bowling', 'karaoke', 'hookah', 'кальян']],
  ['g_cashout', ['atm', 'банкомат', 'ბანკომატი', 'withdraw', 'снятие', 'cash', 'наличн', 'transfer', 'перевод',
                 'გადარიცხვა', 'p2p', 'to card', 'на карту']]
];

/* Сервисы, которые обычно оплачиваются за проекты */
const TBC_BIZ_RULES = [
  ['g_srv', ['hetzner', 'digitalocean', 'vultr', 'aws', 'amazon web', 'linode', 'ovh', 'contabo', 'timeweb',
             'namecheap', 'cloudflare', 'godaddy', 'reg.ru', 'vast.ai', 'runpod', 'scaleway', 'aeza', 'vdsina']],
  ['g_ads',  ['facebk', 'facebook', 'meta ads', 'google ads', 'tiktok ads', 'telegram ads']]
];

/* Категория, которую показывает сам TBC (строка под названием) → наша */
const TBC_LABELS = [
  ['g_cafe',    ['eating out', 'restaurant', 'cafe', 'рестораны', 'кафе', 'კაფე', 'რესტორ']],
  ['g_groc',    ['grocer', 'supermarket', 'продукты', 'супермаркет', 'სურსათ', 'მარკეტ']],
  ['g_trans',   ['transport', 'taxi', 'fuel', 'car', 'транспорт', 'такси', 'ტრანსპორტ']],
  ['g_travel',  ['hotel', 'travel', 'flight', 'отел', 'путешеств', 'სასტუმრო', 'მოგზაურ']],
  ['g_subs',    ['internet', 'mobile', 'subscription', 'связь', 'подписк', 'ინტერნეტ']],
  ['g_home',    ['utilit', 'home', 'rent', 'коммунал', 'კომუნალ']],
  ['g_heal',    ['health', 'pharma', 'beauty', 'medic', 'здоров', 'аптек', 'ჯანმრთ']],
  ['g_shop',    ['shopping', 'clothes', 'electronics', 'покупк', 'одежд', 'შოპინგ']],
  ['g_fun',     ['entertain', 'leisure', 'развлеч', 'გართობ']],
  ['g_cashout', ['transfer', 'cash', 'atm', 'перевод', 'налич', 'გადარიცხ']]
];

/* Переводы между своими счетами и конвертации — не траты */
const INTERNAL_WORDS = ['კონვერტაცია', 'საკუთარ ანგარიშ', 'between your accounts', 'conversion', 'конвертац',
                        'между своими', 'own accounts'];

/* «POS wallet - FLT*Glovoapp, 80.7...» → «Glovoapp»; «LTD KEEPZ.ME*YandexGo>Tbilisi...» → «YandexGo» */
function prettyMerchant(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^POS(\s+wallet)?\s*[-–—]\s*/i, '');
  if (s.includes('*')) s = s.slice(s.lastIndexOf('*') + 1);
  s = s.replace(/\s*>.*$/, '');                     /* «>Tbilisi GE» — город и страна */
  s = s.replace(/,.*$/, '');                         /* «, 348.64 TRY,...» — сумма в валюте покупки */
  s = s.replace(/(\.{2,}|…)$/, '');
  s = s.replace(/^(p\/e|i\/e|ი\/მ|ltd|llc|шпс|ооо)\s+/i, '').replace(/\s+([lI]td|llc)\.?$/i, '');
  s = cleanMerchant(s);
  return s || cleanMerchant(raw);
}

const BALANCE_WORDS = ['balance', 'available', 'баланс', 'доступно', 'ბალანსი', 'ხელმისაწვდომი', 'total', 'итого', 'სულ'];

const MONTHS = [
  ['jan', 'янв', 'იანვ'], ['feb', 'фев', 'თებ'], ['mar', 'мар', 'მარტ'], ['apr', 'апр', 'აპრ'],
  ['may', 'мая', 'май', 'მაის'], ['jun', 'июн', 'ივნ'], ['jul', 'июл', 'ივლ'], ['aug', 'авг', 'აგვ'],
  ['sep', 'сен', 'სექტ'], ['oct', 'окт', 'ოქტ'], ['nov', 'ноя', 'ნოემ'], ['dec', 'дек', 'დეკ']
];

/* ---------- Разбор текста ---------- */
const AMT_RE = /(?<![\d.,])([+\-−–—]\s?)?(\d{1,3}(?:[  ',]\d{3})+|\d+)([.,]\d{2})(?![.,]?\d)\s*(₾|GEL|ლ|\$|USD|€|EUR|₽|RUB)?/gi;

function curFromSym(sym) {
  if (!sym) return null;
  const s = sym.toUpperCase();
  if (s === '$' || s === 'USD') return 'USD';
  if (s === '₽' || s === 'RUB') return 'RUB';
  if (s === '€' || s === 'EUR') return 'EUR';
  return 'GEL';
}

/* Строка-заголовок с датой → 'YYYY-MM-DD' или null */
function parseDateLine(line, ref) {
  const l = line.toLowerCase().trim();
  if (l.length > 32) return null;
  const base = new Date(ref); base.setHours(0, 0, 0, 0);
  if (/^(today|сегодня|დღეს)(?!\p{L})/u.test(l)) return dstr(base);
  if (/^(yesterday|вчера|გუშინ)(?!\p{L})/u.test(l)) return dstr(addDays(base, -1));

  const fix = (y, m, d) => {
    if (m < 0 || m > 11 || d < 1 || d > 31) return null;
    let dt = new Date(y, m, d);
    if (dt > base && y === base.getFullYear()) dt = new Date(y - 1, m, d);   /* «28 декабря» в январе — прошлый год */
    return dstr(dt);
  };

  let mm = l.match(/^(\d{1,2})\s+([a-zа-яёႠ-ჿ]{3,})\.?(?:,?\s+(\d{4}))?/i);
  if (mm) {
    const mi = MONTHS.findIndex(names => names.some(n => mm[2].startsWith(n)));
    if (mi >= 0) return fix(mm[3] ? +mm[3] : base.getFullYear(), mi, +mm[1]);
  }
  mm = l.match(/^([a-z]{3,})\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?\b/i);   /* «December 8» */
  if (mm) {
    const mi = MONTHS.findIndex(names => names.some(n => mm[1].startsWith(n)));
    if (mi >= 0) return fix(mm[3] ? +mm[3] : base.getFullYear(), mi, +mm[2]);
  }
  mm = l.match(/^(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?(?:,?\s+\d{1,2}:\d{2})?$/);
  if (mm) {
    const y = mm[3] ? (mm[3].length === 2 ? 2000 + +mm[3] : +mm[3]) : base.getFullYear();
    return fix(y, +mm[2] - 1, +mm[1]);
  }
  return null;
}

function cleanMerchant(s) {
  let t = String(s || '')
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ')                 /* время */
    .replace(/[^\p{L}\p{N}&'.\-+ ]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
  /* мусор от иконок слева: одиночные символы в начале */
  t = t.replace(/^(?:[^\p{N}\s]\s)+/u, '').replace(/^[.\-+'\s]+|[.\-+'\s]+$/g, '');
  return t.slice(0, 42);
}

const letters = s => (String(s).match(/\p{L}/gu) || []).length;

/* Текст со скриншота → [{date, merchant, orig, cur, type, context}] */
function parseTbcText(text, ref = new Date()) {
  const lines = text.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const out = [];
  let curDate = dstr(ref);
  let pending = [];

  for (const line of lines) {
    const d = parseDateLine(line, ref);
    if (d) { curDate = d; pending = []; continue; }

    const low = line.toLowerCase();
    const matches = [...line.matchAll(AMT_RE)];
    if (!matches.length) {
      if (letters(line) >= 2 && !/^\d{1,2}:\d{2}$/.test(line)) pending.push(line);
      if (pending.length > 4) pending.shift();
      continue;
    }
    if (BALANCE_WORDS.some(w => low.includes(w))) { pending = []; continue; }

    const m = matches[matches.length - 1];
    const sign = (m[1] || '').trim();
    const intPart = m[2].replace(/[  ',]/g, '');
    const value = Number(intPart + '.' + m[3].slice(1));
    if (!(value > 0) || value > 1e7) continue;

    const before = cleanMerchant(line.slice(0, m.index));
    const fromPending = pending.map(cleanMerchant).filter(x => letters(x) >= 2);
    const merchant = letters(before) >= 2 ? before : (fromPending[0] || '');
    const cur = curFromSym(m[4]) || 'GEL';

    out.push({
      date: curDate,
      merchant: merchant || 'Без названия',
      orig: value,
      cur: cur === 'EUR' ? 'GEL' : cur,
      eur: cur === 'EUR',
      type: sign === '+' ? 'income' : 'expense',
      context: [line, ...pending].join(' ')
    });
    pending = [];
  }
  return out;
}

/* ---------- Категория ---------- */
const merchantKey = s => prettyMerchant(s).toLowerCase()
  .replace(/[^\p{L} ]/gu, ' ').split(/\s+/).filter(w => w.length > 1).slice(0, 2).join(' ');

function guessCategory(row) {
  const all = ((row.raw || '') + ' ' + row.merchant + ' ' + (row.label || '') + ' ' + (row.context || '')).toLowerCase();
  if (INTERNAL_WORDS.some(w => all.includes(w)))
    return { groupId: row.type === 'income' ? 'g_lin' : 'g_cashout', projectId: null, how: 'internal' };
  const learned = S.merchants[merchantKey(row.merchant)];
  if (learned && groupById(learned.groupId)) {
    if (!learned.projectId || projById(learned.projectId)) return { ...learned, how: 'learned' };
  }
  const hay = ' ' + (row.merchant + ' ' + (row.raw || '') + ' ' + (row.context || '')).toLowerCase() + ' ';
  if (row.type === 'income') return { groupId: 'g_lin', projectId: null, how: 'income' };
  for (const [gid, words] of TBC_BIZ_RULES) {
    if (words.some(w => hay.includes(w)) && groupById(gid))
      return { groupId: gid, projectId: S.settings.lastProject && projById(S.settings.lastProject) ? S.settings.lastProject : activeProjects()[0]?.id || null, how: 'rule' };
  }
  for (const [gid, words] of TBC_RULES) {
    if (words.some(w => hay.includes(w)) && groupById(gid)) return { groupId: gid, projectId: null, how: 'rule' };
  }
  const label = (row.label || '').toLowerCase();
  for (const [gid, words] of TBC_LABELS) {
    if (words.some(w => label.includes(w)) && groupById(gid)) return { groupId: gid, projectId: null, how: 'tbc' };
  }
  const other = groupById('g_lother') ? 'g_lother' : (groupsOf('expense', 'life')[0]?.id || null);
  return { groupId: other, projectId: null, how: 'none' };
}

/* ---------- Распознавание ---------- */
let tessWorker = null;
let tessLoading = null;
let ocrProgress = () => {};

function loadTesseract() {
  if (window.Tesseract) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = TESS_SRC; s.onload = res; s.onerror = () => rej(new Error('Не загрузился модуль распознавания'));
    document.head.appendChild(s);
  });
}

async function getWorker() {
  if (tessWorker) return tessWorker;
  if (!tessLoading) {
    tessLoading = (async () => {
      await loadTesseract();
      const w = await Tesseract.createWorker(OCR_LANGS, 1, {
        logger: m => ocrProgress(m)
      });
      await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
      tessWorker = w;
      return w;
    })().catch(e => { tessLoading = null; throw e; });
  }
  return tessLoading;
}

/* Подготовка картинки: увеличить, в серое, тёмную тему инвертировать */
async function prepImage(file) {
  const bmp = await createImageBitmap(file);
  const scale = bmp.width < 1100 ? 2 : bmp.width < 1600 ? 1.4 : 1;
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const px = img.data;
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) {
    const y = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    px[i] = px[i + 1] = px[i + 2] = y;
    sum += y;
  }
  const dark = sum / (px.length / 4) < 110;
  if (dark) for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = 255 - px[i];
  ctx.putImageData(img, 0, 0);
  return c;
}

/* ---------- Разбор экрана TBC по геометрии ----------
   1) правая колонка — суммы (крупно, чёрно-белое, разреженный текст);
   2) центральная колонка — названия, категории TBC и даты (иконки и суммы закрашены);
   3) сумма + ближайшая строка над ней (название) и под ней (категория TBC).
   Знак — по цвету суммы: в TBC доходы зелёные. */

/* Кусок картинки → увеличенный ч/б холст. Тёмный и светлый фон приводятся к «чёрный текст на белом». */
function binCanvas(bmp, x0f, x1f, scale, masks = [], dark = true) {
  const sx = Math.round(bmp.width * x0f), sw = Math.round(bmp.width * x1f) - sx, h = bmp.height;
  const c = document.createElement('canvas');
  c.width = Math.round(sw * scale); c.height = Math.round(h * scale);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, sx, 0, sw, h, 0, 0, c.width, c.height);
  const img = ctx.getImageData(0, 0, c.width, c.height), p = img.data;
  for (let i = 0; i < p.length; i += 4) {
    const v = dark ? Math.max(p[i], p[i + 1], p[i + 2]) : Math.min(p[i], p[i + 1], p[i + 2]);
    const ink = dark ? v > 110 : v < 150;
    p[i] = p[i + 1] = p[i + 2] = ink ? 0 : 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = '#fff';
  masks.forEach(([x0, y0, x1, y1]) => ctx.fillRect((x0 - sx) * scale, y0 * scale, (x1 - x0) * scale, (y1 - y0) * scale));
  return { c, sx, scale };
}

function ocrLines(data, crop) {
  return (data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.map(l => ({
    t: l.text.replace(/\s+/g, ' ').trim(),
    x0: l.bbox.x0 / crop.scale + crop.sx, x1: l.bbox.x1 / crop.scale + crop.sx,
    y0: l.bbox.y0 / crop.scale, y1: l.bbox.y1 / crop.scale,
    yc: (l.bbox.y0 + l.bbox.y1) / 2 / crop.scale
  })))).filter(l => l.t);
}

/* Строка из колонки сумм: «-107.59 ¢», «TT =80.74 ©», «-31.633%», «2.02 §» */
function parseColAmount(t) {
  const m = t.match(/([+\-−–—=~])?\s*(\d{1,3}(?:[ ,]\d{3})+|\d{1,7})[.,](\d{2})(\d?)\s*(.*)$/);
  if (!m) return null;
  const value = Number(m[2].replace(/[ ,]/g, '') + '.' + m[3]);
  if (!(value > 0)) return null;
  const suf = (m[4] + m[5]).trim();
  let cur = 'GEL';
  if (/\$|§|%|^[Ss]\b|^\d+\s*$|USD/.test(suf)) cur = 'USD';
  else if (/₽|RUB|руб/i.test(suf)) cur = 'RUB';
  return { value, cur, sign: m[1] || '' };
}

/* Доля зелёного среди «чернильных» пикселей суммы (белый/чёрный текст vs зелёный) */
function greenShare(px, W, box) {
  let ink = 0, green = 0;
  const x0 = Math.max(0, Math.floor(box.x0)), x1 = Math.min(W - 1, Math.ceil(box.x1));
  const y0 = Math.max(0, Math.floor(box.y0)), y1 = Math.ceil(box.y1);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * W + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2];
    if (g > r + 50 && g > b + 20) { green++; ink++; }
    else if (Math.min(r, g, b) > 170 || Math.max(r, g, b) < 60) ink++;
  }
  return ink ? green / ink : 0;
}

/* Скриншот → { rows, text } или null, если это не похоже на список TBC */
async function recognizeTbc(worker, file, fallbackDate) {
  const bmp = await createImageBitmap(file);
  const W = bmp.width, H = bmp.height;
  const scale = W < 900 ? 3 : 2;

  const full = document.createElement('canvas');
  full.width = W; full.height = H;
  const fctx = full.getContext('2d', { willReadFrequently: true });
  fctx.drawImage(bmp, 0, 0);
  const px = fctx.getImageData(0, 0, W, H).data;
  let lum = 0, n = 0;
  for (let i = 0; i < px.length; i += 4 * 97) { lum += px[i] + px[i + 1] + px[i + 2]; n++; }
  const dark = lum / n / 3 < 110;

  await worker.setParameters({ tessedit_pageseg_mode: '11' });
  const A = binCanvas(bmp, 0.70, 1, scale, [], dark);
  const ra = await worker.recognize(A.c, {}, { blocks: true });
  const amts = [];
  for (const l of ocrLines(ra.data, A)) {
    if (l.yc < H * 0.1 || l.yc > H * 0.905) continue;     /* статус-бар, шапка, нижнее меню */
    const a = parseColAmount(l.t);
    if (a) amts.push({ ...a, box: l, yc: l.yc });
  }
  if (!amts.length) return null;

  const band = H * 0.036;
  const masks = amts.flatMap(a => [
    [W * 0.02, a.yc - band, W * 0.175, a.yc + band],      /* иконка слева */
    [a.box.x0 - 4, a.box.y0 - 4, W, a.box.y1 + 4]          /* сама сумма */
  ]);
  await worker.setParameters({ tessedit_pageseg_mode: '6' });
  const T = binCanvas(bmp, 0.03, 0.80, scale, masks, dark);
  const rt = await worker.recognize(T.c, {}, { blocks: true });
  const txt = ocrLines(rt.data, T).filter(l => l.yc > H * 0.06 && l.yc < H * 0.905);

  const dates = txt.map(l => ({ yc: l.yc, d: parseDateLine(l.t.replace(/^[^\p{L}\p{N}]+/u, ''), new Date()) })).filter(x => x.d);
  /* дата могла попасть под маску иконки: «10 Dec, 2026» → «TT 2026» — такие строки не названия */
  const headerish = l => /\b20\d\d\b/.test(l.t) && l.t.length <= 18;
  const textRows = txt.filter(l => !dates.some(d => d.yc === l.yc) && !headerish(l));
  const win = H * 0.042;

  const rows = amts.map(a => {
    const date = (dates.filter(d => d.yc < a.yc).pop() || {}).d || fallbackDate;
    const above = textRows.filter(l => l.yc < a.yc && a.yc - l.yc < win).pop();
    const below = textRows.find(l => l.yc > a.yc && l.yc - a.yc < win);
    const raw = above ? above.t.replace(/[|_]+\s*$/, '').trim() : '';
    const label = below ? below.t.replace(/[|_]+\s*$/, '').trim() : '';
    const g = greenShare(px, W, a.box);
    const type = g > 0.25 || a.sign === '+' ? 'income' : 'expense';
    return {
      date, raw, label,
      merchant: prettyMerchant(raw) || 'Без названия',
      orig: a.value, cur: a.cur, type,
      pending: /blocked|заблок|დაბლოკ/i.test(label),
      cut: !above,
      context: label
    };
  });
  return { rows, text: txt.map(l => l.t).join('\n') + '\n—\n' + amts.map(a => a.box.t).join('\n') };
}

/* ══════════════════════════════════════════════════════════
   ШИТ: ИМПОРТ ИЗ TBC
   ══════════════════════════════════════════════════════════ */
const IMP = { rows: [], raw: [], busy: false, showInternal: false };

function startTbcImport() {
  $('tbcFile').click();
}

async function tbcFilesChosen(files) {
  if (!files.length) return;
  if (!$('sheetTbc').classList.contains('show')) {
    IMP.rows = []; IMP.raw = []; IMP.showInternal = false;
    openSheet('sheetTbc');
  }
  IMP.busy = true;
  tbcRender();

  const total = files.length;
  for (let i = 0; i < total; i++) {
    const label = total > 1 ? `Скриншот ${i + 1} из ${total}: ` : '';
    ocrProgress = m => {
      if (m.status === 'recognizing text') tbcStatus(`${label}распознаю текст… ${Math.round(m.progress * 100)}%`);
      else if (/load|initializ/i.test(m.status)) tbcStatus('Загружаю распознавание — только в первый раз, около 15 МБ…');
    };
    try {
      tbcStatus(`${label}готовлю картинку…`);
      const worker = await getWorker();
      const lastDate = IMP.rows.length ? IMP.rows[IMP.rows.length - 1].date : today();
      let res = await recognizeTbc(worker, files[i], lastDate);
      if (!res || !res.rows.length) {                   /* не TBC — общий разбор текста */
        await worker.setParameters({ tessedit_pageseg_mode: '6' });
        const { data } = await worker.recognize(await prepImage(files[i]));
        res = { rows: parseTbcText(data.text), text: data.text };
      }
      IMP.raw.push(res.text);

      /* соседние скриншоты перекрываются: строка, совпавшая со строкой
         с прошлых скринов (дата, сумма, валюта, магазин), — повтор */
      const pool = IMP.rows.filter(x => !x.batchDup);
      res.rows.forEach(r => {
        const k = merchantKey(r.merchant);
        const j = pool.findIndex(x => x.date === r.date && x.cur === r.cur && x.orig === r.orig && x.type === r.type &&
          (r.cut || x.cut || merchantKey(x.merchant) === k));
        if (j >= 0) {
          /* на одном скрине строка могла быть обрезана — дополнить тем, что видно на другом */
          const prev = pool.splice(j, 1)[0];
          let changed = false;
          if (prev.cut && !r.cut) { Object.assign(prev, { merchant: r.merchant, raw: r.raw, cut: false }); changed = true; }
          if (!prev.label && r.label) { Object.assign(prev, { label: r.label, context: r.context, pending: r.pending }); changed = true; }
          if (changed && prev.how !== 'user') {
            const g = guessCategory(prev);
            Object.assign(prev, g, { internal: g.how === 'internal', on: !prev.dup && g.how !== 'internal' });
          }
          return;
        }
        const g = guessCategory(r);
        const dup = isDuplicate(r);
        const internal = g.how === 'internal';
        IMP.rows.push({ ...r, ...g, on: !dup && !internal, dup, internal, fileIdx: i });
      });
    } catch (e) {
      console.warn(e);
      toast(e.message || 'Не удалось распознать', 'close', 'var(--red)');
    }
  }
  IMP.busy = false;
  tbcStatus('');
  tbcRender();
  haptic(IMP.rows.length ? 'success' : 'error');
}

/* Такая же трата уже есть: та же дата, сумма и магазин */
function isDuplicate(r) {
  const k = merchantKey(r.merchant);
  return S.tx.some(t => t.cur === r.cur && Math.abs((t.orig ?? t.amount) - r.orig) < 0.005 && t.type === r.type &&
    (t.source === 'tbc'
      ? Math.abs(parseD(t.date) - parseD(r.date)) <= 6 * 864e5 && (r.cut || merchantKey(t.merchant) === k)   /* холд → проводка */
      : t.date === r.date));
}

function tbcStatus(text) {
  $('tbcStatus').hidden = !text;
  $('tbcStatusT').textContent = text;
}

function tbcRender() {
  const on = IMP.rows.filter(r => r.on);
  $('tbcSave').classList.toggle('dim', !on.length || IMP.busy);
  $('tbcSave').textContent = on.length ? `Добавить ${on.length}` : 'Добавить';

  if (!IMP.rows.length) {
    $('tbcList').innerHTML = IMP.busy ? '' : `
      <div class="empty" style="padding:30px 18px">
        <div class="empty-ic">${icon('scan')}</div>
        <div class="empty-t">${IMP.raw.length ? 'Операций не нашёл' : 'Скриншот выписки TBC'}</div>
        <div class="empty-s">${IMP.raw.length
          ? 'Нужен скрин списка операций, где видны названия и суммы. Ниже — что удалось прочитать.'
          : 'Откройте в TBC список операций по карте и сделайте скриншот'}</div>
      </div>`;
  } else {
    /* переводы между своими счетами и конвертации свёрнуты в одну строку */
    const nInt = IMP.rows.filter(r => r.internal).length;
    const byDate = new Map();
    IMP.rows.forEach((r, i) => {
      if (r.internal && !IMP.showInternal) return;
      if (!byDate.has(r.date)) byDate.set(r.date, []);
      byDate.get(r.date).push(i);
    });
    $('tbcList').innerHTML = [...byDate.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([date, idx]) => `
      <div class="day-hdr"><span class="day-d">${dateLabel(date)}</span></div>
      <div class="list">${idx.map(i => tbcRowHtml(IMP.rows[i], i)).join('')}</div>`).join('') +
      (nInt ? `
      <div class="list" style="margin-top:14px">
        <div class="row tappable" data-impint="1">
          <div class="row-ic" style="background:var(--gray)">${icon('swap')}</div>
          <div class="row-body">
            <div class="row-title">Между своими счетами: ${nInt}</div>
            <div class="row-sub">Конвертации и переводы — не траты, поэтому не учитываются</div>
          </div>
          <span class="row-val" style="color:var(--blue)">${IMP.showInternal ? 'скрыть' : 'показать'}</span>
        </div>
      </div>` : '');
  }

  const sum = on.reduce((a, r) => a + (r.type === 'income' ? 1 : -1) * toUSD(r.orig, r.cur, lastKnownRate()), 0);
  $('tbcFoot').textContent = on.length
    ? `Выбрано ${on.length} ${plural(on.length, 'операция', 'операции', 'операций')} ≈ ${money(sum, { sign: true })}. Категории запоминаются: в следующий раз этот магазин попадёт куда вы выбрали.`
    : '';
  $('tbcRawWrap').hidden = !IMP.raw.length;
  $('tbcRaw').textContent = IMP.raw.join('\n\n———\n\n');
  $('tbcMore').hidden = IMP.busy;
  paintIcons();
}

function tbcRowHtml(r, i) {
  const g = groupById(r.groupId);
  const p = r.projectId ? projById(r.projectId) : null;
  return `
    <div class="imp-row${r.on ? '' : ' off'}">
      <button class="imp-check${r.on ? ' on' : ''}" data-imptoggle="${i}" aria-label="Учитывать">${icon('check')}</button>
      <div class="row-body">
        <input class="imp-name" data-impname="${i}" value="${esc(r.merchant)}" maxlength="42" aria-label="Название">
        <div class="imp-meta">
          <button class="imp-tag" data-impcat="${i}" style="--c:${COLOR_VAR(g?.color || 'gray')}">${g ? icon(g.icon) : ''}${esc(g ? g.name : 'Категория')}</button>
          <button class="imp-tag" data-impproj="${i}" style="--c:${p ? COLOR_VAR(p.color) : 'var(--mint)'}">${esc(p ? p.name : 'Личное')}</button>
          ${r.dup ? '<span class="imp-dup">уже есть</span>' : ''}
          ${r.internal ? '<span class="imp-dup">между своими счетами</span>' : ''}
          ${r.pending ? '<span class="imp-note">холд</span>' : ''}
          ${r.how === 'none' && !r.internal ? '<span class="imp-dup">не узнал</span>' : ''}
          ${r.eur ? '<span class="imp-dup">€ → проверьте</span>' : ''}
        </div>
      </div>
      <button class="imp-amt ${r.type === 'income' ? 'amt-pos' : ''}" data-impsign="${i}" aria-label="Расход или доход">
        ${r.type === 'income' ? '+' : '−'}${moneyIn(r.orig, r.cur)}
      </button>
    </div>`;
}

function tbcPickCategory(i) {
  const r = IMP.rows[i];
  const kind = r.projectId ? 'biz' : 'life';
  actionSheet('Категория', groupsOf(r.type, kind).map(g => ({
    label: g.name, fn: () => { r.groupId = g.id; r.how = 'user'; tbcRender(); }
  })));
}

function tbcPickProject(i) {
  const r = IMP.rows[i];
  const setP = pid => {
    r.projectId = pid;
    const kind = pid ? 'biz' : 'life';
    if ((groupById(r.groupId)?.kind || 'life') !== kind) {
      r.groupId = kind === 'biz'
        ? (r.type === 'income' ? 'g_rev' : 'g_bizoth')
        : guessCategory({ ...r, projectId: null }).groupId;
    }
    r.how = 'user';
    tbcRender();
  };
  actionSheet('Чья трата', [{ label: 'Личное', fn: () => setP(null) },
    ...activeProjects().map(p => ({ label: p.name, fn: () => setP(p.id) }))]);
}

function tbcPickAmount(i) {
  const r = IMP.rows[i];
  const setType = type => {
    r.type = type;
    if (groupById(r.groupId)?.type !== r.type) {
      const kind = r.projectId ? 'biz' : 'life';
      r.groupId = r.type === 'income' ? (kind === 'biz' ? 'g_rev' : 'g_lin') : guessCategory({ ...r, type: 'expense' }).groupId;
    }
    tbcRender();
  };
  actionSheet(moneyIn(r.orig, r.cur), [
    { label: r.type === 'income' ? 'Это расход' : 'Это доход', fn: () => setType(r.type === 'income' ? 'expense' : 'income') },
    ...CUR_ORDER.filter(c => c !== r.cur).map(c => ({ label: 'Валюта: ' + CURS[c].name.toLowerCase(), fn: () => { r.cur = c; tbcRender(); } }))
  ]);
}

let tbcBusySave = false;
async function tbcSubmit() {
  const rows = IMP.rows.filter(r => r.on);
  if (!rows.length || tbcBusySave) return;
  tbcBusySave = true;
  $('tbcSave').textContent = '…';
  let approx = false;
  for (const r of rows) {
    const conv = await convert(r.orig, r.cur, r.date);
    approx = approx || conv.approx;
    const groupId = groupById(r.groupId) ? r.groupId : null;
    addTx({
      type: r.type, amount: conv.amount, orig: r.orig, cur: r.cur,
      groupId, projectId: r.projectId || null, merchant: r.merchant.trim() || 'Без названия',
      source: 'tbc', date: r.date, rq: conv.approx ? 1 : 0, note: r.pending ? 'холд' : ''
    });
    const k = merchantKey(r.merchant);
    if (k && groupId && r.type === 'expense') S.merchants[k] = { groupId, projectId: r.projectId || null };
  }
  save();
  tbcBusySave = false;
  haptic('success'); Audio_.save();
  closeSheet('sheetTbc');
  toast(`Добавлено ${rows.length} ${plural(rows.length, 'операция', 'операции', 'операций')} из TBC`, 'check', 'var(--green)');
  if (approx) toast('Нет связи с НБГ — курс уточнится позже', 'clock', 'var(--orange)');
  IMP.rows = []; IMP.raw = [];
  render();
}

function bindTbc() {
  $('tbcFile').addEventListener('change', e => {
    const files = [...e.target.files];
    e.target.value = '';
    tbcFilesChosen(files);
  });
  $('tbcSave').addEventListener('click', tbcSubmit);
  $('tbcMore').addEventListener('click', startTbcImport);
  $('tbcList').addEventListener('click', e => {
    const el = e.target.closest('[data-imptoggle],[data-impcat],[data-impproj],[data-impsign],[data-impint]');
    if (!el) return;
    const d = el.dataset;
    haptic('light'); Audio_.tap();
    if (d.impint) { IMP.showInternal = !IMP.showInternal; return tbcRender(); }
    if (d.imptoggle !== undefined) { const r = IMP.rows[+d.imptoggle]; r.on = !r.on; return tbcRender(); }
    if (d.impcat !== undefined) return tbcPickCategory(+d.impcat);
    if (d.impproj !== undefined) return tbcPickProject(+d.impproj);
    if (d.impsign !== undefined) return tbcPickAmount(+d.impsign);
  });
  $('tbcList').addEventListener('input', e => {
    const i = e.target.dataset.impname;
    if (i !== undefined) IMP.rows[+i].merchant = e.target.value;
  });
}
