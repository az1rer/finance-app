/* ============================================================
   icons.js — Lucide (CDN jsDelivr) + локальный SVG-фолбэк
   Один визуальный язык: outline 24×24, stroke 1.8
   ============================================================ */

/* Ключ приложения → имя иконки в Lucide */
const LNAME = {
  /* категории */
  cart:'shopping-cart', food:'utensils',   coffee:'coffee',   home:'house',
  car:'car',            fuel:'fuel',       bus:'bus',         train:'train-front',
  plane:'plane',        health:'heart-pulse', pill:'pill',    gym:'dumbbell',
  shirt:'shirt',        gift:'gift',       phone:'smartphone', wifi:'wifi',
  tv:'tv',              game:'gamepad-2',  music:'music',     book:'book-open',
  pet:'paw-print',      baby:'baby',       tools:'wrench',    beauty:'sparkles',
  cinema:'clapperboard',ticket:'ticket',   bag:'shopping-bag', laptop:'laptop',
  bolt:'zap',           water:'droplet',   edu:'graduation-cap', repeat:'repeat',
  briefcase:'briefcase',cash:'banknote',   wallet:'wallet',   card:'credit-card',
  bank:'landmark',      piggy:'piggy-bank',chart:'chart-column', star:'star',
  tax:'receipt',        folder:'folder',
  dice:'dices',         globe:'globe',     sms:'message-square-text', shield:'shield-check',
  wand:'wand-sparkles', server:'server',   megaphone:'megaphone', cloud:'cloud',
  users:'users',        percent:'percent', bike:'bike',       user:'user',

  /* служебные */
  plus:'plus',          check:'check',     close:'x',         search:'search',
  trash:'trash-2',      pencil:'pencil',   calendar:'calendar', inbox:'inbox',
  flag:'flag',          target:'target',   clock:'clock',     scale:'scale',
  sparkles:'sparkles',  more:'ellipsis',   chevron:'chevron-right',
  arrowUp:'arrow-up-right', arrowDown:'arrow-down-right',
  trendUp:'trending-up',    trendDown:'trending-down',
  moon:'moon',          sun:'sun',         ruble:'russian-ruble',
  vibrate:'vibrate',    volume:'volume-2', download:'download', upload:'upload',
  swap:'arrow-left-right', grid:'layout-grid', circlePlus:'circle-plus',
  walletMini:'wallet-minimal', backspace:'delete',
  calendarCheck:'calendar-check', scan:'scan-text', landmark:'landmark'
};

/* Обратная карта: lucide-имя → ключ (для фолбэка статичной разметки) */
const LREV = Object.fromEntries(Object.entries(LNAME).map(([k, v]) => [v, k]));

/* ------------------------------------------------------------
   Локальный фолбэк — рисуется, если CDN недоступен
   ------------------------------------------------------------ */
const FALLBACK = {
  cart:    '<circle cx="9" cy="20" r="1.4"/><circle cx="17.5" cy="20" r="1.4"/><path d="M2.5 3.5h2.2l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L20 7.5H6"/>',
  food:    '<path d="M6 3v7a2.5 2.5 0 0 0 5 0V3M8.5 12.5V21M17.5 3c-1.4 1.2-2 3-2 5.2 0 1.6.7 2.6 2 2.9V21"/>',
  coffee:  '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8z"/><path d="M16 9.5h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M7 2.5v2M11 2.5v2"/>',
  home:    '<path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9.6V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.6"/><path d="M10 20.5v-5.2h4v5.2"/>',
  car:     '<path d="M3 16.5v-4l2-5.2A1.6 1.6 0 0 1 6.5 6h11a1.6 1.6 0 0 1 1.5 1.3l2 5.2v4a.9.9 0 0 1-.9.9H3.9a.9.9 0 0 1-.9-.9z"/><path d="M3.5 12.5h17M6.5 15h1.6M15.9 15h1.6M5.5 17.4v2M18.5 17.4v2"/>',
  fuel:    '<path d="M4 20.5V5a1.5 1.5 0 0 1 1.5-1.5h6A1.5 1.5 0 0 1 13 5v15.5M3 20.5h11"/><path d="M5.8 8.5h5.4"/><path d="M16 10h2a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 0 3 0V8.5L19.5 5.5"/>',
  bus:     '<rect x="4" y="3.5" width="16" height="14" rx="2.5"/><path d="M4 12h16M8.5 3.5v8.5M15.5 3.5v8.5"/><circle cx="8" cy="15" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="15" r="1.1" fill="currentColor" stroke="none"/><path d="M7 17.5v2.5M17 17.5v2.5"/>',
  train:   '<rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10.5h14M9 6.5h6"/><circle cx="8.5" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="13" r="1" fill="currentColor" stroke="none"/><path d="M8 16l-2.5 5M16 16l2.5 5"/>',
  plane:   '<path d="M10.5 2.8a1.5 1.5 0 0 1 3 0V9l7.5 4.4v2.3l-7.5-2.3v4.2l2.5 1.9v1.7L12 20.2l-4 1.2v-1.7l2.5-1.9v-4.2L3 15.9v-2.3L10.5 9V2.8z"/>',
  health:  '<path d="M12 20.5S3.5 15.4 3.5 9.4A4.9 4.9 0 0 1 8.4 4.5c1.6 0 3 .8 3.6 2 .6-1.2 2-2 3.6-2a4.9 4.9 0 0 1 4.9 4.9c0 6-8.5 11.1-8.5 11.1z"/>',
  pill:    '<rect x="2.6" y="8.5" width="18.8" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M8.5 8.5l7 7"/>',
  gym:     '<path d="M4 9v6M7 6.5v11M17 6.5v11M20 9v6M7 12h10"/>',
  shirt:   '<path d="M8.5 3.5L4 6l1.5 4 2-.7V20.5h9V9.3l2 .7L20 6l-4.5-2.5a3.5 3.5 0 0 1-7 0z"/>',
  gift:    '<rect x="3" y="8.5" width="18" height="4" rx="1"/><path d="M4.8 12.5v7a1.5 1.5 0 0 0 1.5 1.5h11.4a1.5 1.5 0 0 0 1.5-1.5v-7M12 8.5V21"/><path d="M12 8.5S10.5 3 8 3a2.5 2.5 0 0 0 0 5.5M12 8.5S13.5 3 16 3a2.5 2.5 0 0 1 0 5.5"/>',
  phone:   '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 5.5h3M10.8 18.5h2.4"/>',
  wifi:    '<path d="M2.8 8.8a13.5 13.5 0 0 1 18.4 0M6.2 12.4a8.6 8.6 0 0 1 11.6 0M9.6 15.9a3.8 3.8 0 0 1 4.8 0"/><circle cx="12" cy="19.3" r="1.2" fill="currentColor" stroke="none"/>',
  tv:      '<rect x="2.5" y="4.5" width="19" height="12.5" rx="2.5"/><path d="M8 21h8M12 17v4"/>',
  game:    '<path d="M8.5 8h7a5.5 5.5 0 0 1 5.4 4.5l.6 3.4A2.7 2.7 0 0 1 18.9 19c-1 0-1.9-.6-2.4-1.5L15.7 16H8.3l-.8 1.5C7 18.4 6.1 19 5.1 19a2.7 2.7 0 0 1-2.6-3.1l.6-3.4A5.5 5.5 0 0 1 8.5 8z"/><path d="M7 11.5v3M5.5 13h3M15.7 12h.01M17.7 14h.01"/>',
  music:   '<path d="M9 18V5.5l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="15.5" r="2.5"/>',
  book:    '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H10a2.5 2.5 0 0 1 2 1 2.5 2.5 0 0 1 2-1h4.5A1.5 1.5 0 0 1 20 4.5v13a1.5 1.5 0 0 1-1.5 1.5H14a2.5 2.5 0 0 0-2 1 2.5 2.5 0 0 0-2-1H5.5A1.5 1.5 0 0 1 4 17.5z"/><path d="M12 4v16"/>',
  pet:     '<ellipse cx="12" cy="16.5" rx="4.2" ry="3.4"/><ellipse cx="5.6" cy="11" rx="2.1" ry="2.7"/><ellipse cx="18.4" cy="11" rx="2.1" ry="2.7"/><ellipse cx="9.2" cy="6.4" rx="2" ry="2.6"/><ellipse cx="14.8" cy="6.4" rx="2" ry="2.6"/>',
  baby:    '<circle cx="12" cy="9" r="5.5"/><path d="M9.8 8.5h.01M14.2 8.5h.01M10.2 11.4a3 3 0 0 0 3.6 0"/><path d="M6.5 13.5L4.5 21M17.5 13.5l2 7.5"/>',
  tools:   '<path d="M14.5 6.5a4 4 0 0 1 5.4 5.2l-8 8a2.4 2.4 0 0 1-3.4-3.4l8-8z"/><path d="M9 4.2L4 9.2l3 3 5-5z"/><path d="M4.5 15.5l4 4"/>',
  beauty:  '<path d="M12 2.5l1.9 4.9 4.9 1.9-4.9 1.9L12 16.1l-1.9-4.9-4.9-1.9 4.9-1.9L12 2.5z"/><path d="M18.5 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  cinema:  '<rect x="2.5" y="7" width="19" height="13" rx="2.5"/><path d="M2.5 12h19M7 7L4.5 3.5M12 7L9.5 3.5M17 7l-2.5-3.5"/>',
  ticket:  '<path d="M3 8.5V6.5a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 6.5v2a2.5 2.5 0 0 0 0 7v2a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-2a2.5 2.5 0 0 0 0-7z"/><path d="M14 5.5v13" stroke-dasharray="2 2.4"/>',
  bag:     '<path d="M4 8h16l-1.2 11.2a1.7 1.7 0 0 1-1.7 1.5H6.9a1.7 1.7 0 0 1-1.7-1.5z"/><path d="M8.5 10V6.6a3.5 3.5 0 0 1 7 0V10"/>',
  laptop:  '<rect x="4" y="4.5" width="16" height="11" rx="2"/><path d="M2 19h20M9.5 19l.6-1.5h3.8l.6 1.5"/>',
  bolt:    '<path d="M13.2 2.5L5 13.2h6.1L10.8 21.5 19 10.8h-6.1z"/>',
  water:   '<path d="M12 3.2s6.2 6.3 6.2 10.3A6.2 6.2 0 0 1 12 20.5a6.2 6.2 0 0 1-6.2-7c0-4 6.2-10.3 6.2-10.3z"/>',
  edu:     '<path d="M2.5 8.6L12 4l9.5 4.6L12 13.2z"/><path d="M6.5 10.6v5.1c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-5.1M20.5 9.4v5.6"/>',
  repeat:  '<path d="M4 9.5A5.5 5.5 0 0 1 9.5 4H18l-3-3M20 14.5A5.5 5.5 0 0 1 14.5 20H6l3 3"/>',
  briefcase:'<rect x="2.5" y="7" width="19" height="13" rx="2.5"/><path d="M8.5 7V5.4A1.9 1.9 0 0 1 10.4 3.5h3.2A1.9 1.9 0 0 1 15.5 5.4V7M2.5 12.5h19"/><path d="M11 12v1.6h2V12"/>',
  cash:    '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M6 9.5v5M18 9.5v5"/>',
  wallet:  '<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H18a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><path d="M3 9V7a2 2 0 0 1 1.6-2L15 3.2"/><circle cx="16.5" cy="12.5" r="1.3" fill="currentColor" stroke="none"/>',
  card:    '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 9.8h19M6 15h3.5"/>',
  bank:    '<path d="M3 9.5L12 4l9 5.5"/><path d="M5 9.5v8M9.6 9.5v8M14.4 9.5v8M19 9.5v8M3 20.5h18"/>',
  piggy:   '<path d="M18.5 10.4a6.4 6.4 0 0 0-4.5-1.9h-3A6.5 6.5 0 0 0 4.5 15v.5a3 3 0 0 0 1.5 2.6V20h2.6v-1.5h4.8V20h2.6v-2.1a5 5 0 0 0 2-3.2h1.5v-3.5h-1.5a4 4 0 0 0-.5-1z"/><path d="M14 8.5c.4-1.4 1.6-2.6 3-3-.4 1-.4 2.2 0 3"/><circle cx="8.5" cy="13" r=".9" fill="currentColor" stroke="none"/>',
  chart:   '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  star:    '<path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/>',
  tax:     '<rect x="4" y="2.8" width="16" height="18.4" rx="2.5"/><path d="M8.5 7.5h7M8.5 11.5h7M8.5 15.5h4"/>',
  folder:  '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.2l2 2.5h7.8A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/>',

  plus:     '<path d="M12 5v14M5 12h14"/>',
  check:    '<path d="M20 6.5L9.4 17.5 4 12.2"/>',
  close:    '<path d="M6 6l12 12M18 6L6 18"/>',
  search:   '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
  trash:    '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m3 0v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7"/>',
  pencil:   '<path d="M16.5 3.5l4 4L8 20H4v-4z"/><path d="M14 6l4 4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  inbox:    '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 13.5h4l1.4 2.4h7.2L17 13.5h4"/>',
  flag:     '<path d="M5 21V4h11l-1.6 3.5L16 11H5"/>',
  target:   '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  clock:    '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.4 2"/>',
  scale:    '<path d="M12 3v18M7 21h10M12 6l-6.5 2M12 6l6.5 2"/><path d="M2.5 14.5L5.5 8l3 6.5a3 3 0 0 1-6 0zM15.5 14.5L18.5 8l3 6.5a3 3 0 0 1-6 0z"/>',
  sparkles: '<path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7z"/><path d="M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  more:     '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  chevron:  '<path d="M9 5l7 7-7 7"/>',
  arrowUp:  '<path d="M7 17L17 7M7 7h10v10"/>',
  arrowDown:'<path d="M7 7l10 10M17 7v10H7"/>',
  trendUp:  '<path d="M22 7l-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  trendDown:'<path d="M22 17l-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
  moon:     '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun:      '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  ruble:    '<path d="M7 4h6a4 4 0 0 1 0 8H7m0 0h9M5 16h11M7 4v16"/>',
  vibrate:  '<path d="M4 9v6M8 6v12M12 3v18M16 6v12M20 9v6"/>',
  volume:   '<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
  download: '<path d="M12 3v12m0-12l-4 4m4-4l4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  upload:   '<path d="M12 15V3m0 12l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  swap:     '<path d="M4 8h13m0 0l-3.2-3.2M17 8l-3.2 3.2M20 16H7m0 0l3.2-3.2M7 16l3.2 3.2"/>',
  grid:     '<rect x="3.2" y="3.2" width="7.6" height="7.6" rx="2.2"/><rect x="13.2" y="3.2" width="7.6" height="7.6" rx="2.2"/><rect x="3.2" y="13.2" width="7.6" height="7.6" rx="2.2"/><rect x="13.2" y="13.2" width="7.6" height="7.6" rx="2.2"/>',
  circlePlus:'<circle cx="12" cy="12" r="9.2"/><path d="M12 8v8M8 12h8"/>',
  walletMini:'<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H18a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><circle cx="16.5" cy="12.5" r="1.3" fill="currentColor" stroke="none"/>',
  backspace:'<path d="M20 5H9.5L3 12l6.5 7H20a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="M15 9.5l-4 5M11 9.5l4 5"/>'
};

const hasLucide = () => !!(window.lucide && window.lucide.createIcons);

/* Локальный SVG по ключу приложения */
function localSvg(key, cls = '') {
  const body = FALLBACK[key] || FALLBACK.folder;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round"${cls ? ` class="${cls}"` : ''} aria-hidden="true">${body}</svg>`;
}

/* Главный хелпер: вернуть разметку иконки */
function icon(key, cls = '') {
  if (!hasLucide()) return localSvg(key, cls);
  const ln = LNAME[key] || LNAME.folder;
  return `<i data-lucide="${ln}"${cls ? ` class="${cls}"` : ''} aria-hidden="true"></i>`;
}

/* Заменить все плейсхолдеры на настоящие иконки.
   Вызывается после каждого рендера. */
function paintIcons() {
  if (hasLucide()) {
    try {
      lucide.createIcons({ attrs: { 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } });
      return;
    } catch (e) { /* падаем в фолбэк ниже */ }
  }
  document.querySelectorAll('i[data-lucide]').forEach(el => {
    const key = LREV[el.dataset.lucide] || 'folder';
    const svg = document.createElement('div');
    svg.innerHTML = localSvg(key, el.className);
    el.replaceWith(svg.firstElementChild);
  });
}

/* Порядок иконок в пикере категорий */
const ICON_KEYS = [
  'cart','food','coffee','home','car','fuel','bus','train','plane','health','pill','gym',
  'shirt','gift','phone','wifi','tv','game','music','book','pet','baby','tools','beauty',
  'cinema','ticket','bag','laptop','bolt','water','edu','repeat','briefcase','cash','wallet','card',
  'bank','piggy','chart','star','tax','folder',
  'dice','globe','sms','shield','wand','server','megaphone','cloud','users','percent','bike','user'
];

/* Палитра — системные цвета iOS */
const PALETTE = [
  { key: 'blue',   v: 'var(--blue)'   }, { key: 'green',  v: 'var(--green)'  },
  { key: 'red',    v: 'var(--red)'    }, { key: 'orange', v: 'var(--orange)' },
  { key: 'yellow', v: 'var(--yellow)' }, { key: 'purple', v: 'var(--purple)' },
  { key: 'pink',   v: 'var(--pink)'   }, { key: 'indigo', v: 'var(--indigo)' },
  { key: 'teal',   v: 'var(--teal)'   }, { key: 'mint',   v: 'var(--mint)'   },
  { key: 'brown',  v: 'var(--brown)'  }, { key: 'gray',   v: 'var(--gray)'   }
];

const COLOR_VAR = k => `var(--${PALETTE.some(p => p.key === k) ? k : 'blue'})`;
