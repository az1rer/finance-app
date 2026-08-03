/* ============================================================
   app.js — состояние экрана, навигация, «Обзор» и «Операции»
   ============================================================ */

const UI = {
  tab: 'home',
  homePeriod: 'month',
  txPeriod: 'month',
  statsPeriod: 'month',
  tplType: 'expense',
  txFilter: 'all',
  txQuery: ''
};

const TAB_TITLE = { home: 'Обзор', tx: 'Операции', tpl: 'Шаблоны', stats: 'Аналитика', more: 'Ещё' };

/* ══════════════════════════════════════════════════════════
   ТЕМА
   ══════════════════════════════════════════════════════════ */
function applyTheme() {
  const pref = S.settings.theme || 'auto';
  const dark = pref === 'dark' ||
    (pref === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = $('metaTheme');
  if (meta) meta.content = dark ? '#000000' : '#F2F2F7';
}

function setTheme(v) {
  S.settings.theme = v; save();
  applyTheme(); syncSettings();
  toast('Тема: ' + THEME_NAME[v], v === 'dark' ? 'moon' : v === 'light' ? 'sun' : 'sparkles', 'var(--indigo)');
}

window.matchMedia('(prefers-color-scheme: dark)')
  .addEventListener('change', () => { if ((S.settings.theme || 'auto') === 'auto') applyTheme(); });

/* ══════════════════════════════════════════════════════════
   НАВИГАЦИЯ
   ══════════════════════════════════════════════════════════ */
function goTab(name) {
  if (UI.tab === name) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  UI.tab = name;
  $$('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + name));
  $$('.tab').forEach(t => {
    const on = t.dataset.tab === name;
    t.classList.toggle('on', on);
    t.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  $('navTitle').textContent = TAB_TITLE[name];
  $('navAction').style.display = (name === 'more' || name === 'stats') ? 'none' : '';
  $('navAction').setAttribute('aria-label', name === 'tpl' ? 'Новый шаблон' : 'Добавить операцию');
  window.scrollTo(0, 0);
  onScroll();
  haptic('light'); Audio_.tap();
  render();
  requestAnimationFrame(placeSegs);   // у только что показанной страницы появились размеры
}

function onScroll() {
  $('navbar').classList.toggle('solid', window.scrollY > 34);
}

/* ══════════════════════════════════════════════════════════
   РЕНДЕР
   ══════════════════════════════════════════════════════════ */
function render() {
  if (UI.tab === 'home') renderHome();
  else if (UI.tab === 'tx') renderTx();
  else if (UI.tab === 'tpl') renderTemplates();
  else if (UI.tab === 'stats') renderStats();
  else syncSettings();
  paintIcons();
}

/* ---------- ОБЗОР ---------- */
function renderHome() {
  const p = UI.homePeriod;
  const m = metrics(p);

  $('homeDate').textContent = new Date().toLocaleDateString('ru-RU',
    { weekday: 'long', day: 'numeric', month: 'long' });

  /* Герой */
  const dShow = m.dExpense != null || m.dIncome != null;
  $('homeHero').innerHTML = `
    <div class="hero${m.net < 0 ? ' neg' : ''}">
      <div class="hero-label">Итог за ${PERIOD_SHORT[p]}</div>
      <div class="hero-value">${money(m.net, { sign: true })}</div>
      <div class="hero-delta">
        ${dShow && m.dExpense != null
          ? `${icon(m.dExpense >= 0 ? 'trendUp' : 'trendDown')} расходы ${pct(m.dExpense)} к ${PERIOD_PREV[p]}`
          : `${m.count} ${plural(m.count, 'операция', 'операции', 'операций')} ${PERIOD_NAME[p]}`}
      </div>
      <div class="hero-split">
        <div class="hero-cell">
          <div class="hero-cell-l">${icon('arrowUp')} Доходы</div>
          <div class="hero-cell-v">${money(m.income, { compact: true })}</div>
        </div>
        <div class="hero-cell">
          <div class="hero-cell-l">${icon('arrowDown')} Расходы</div>
          <div class="hero-cell-v">${money(m.expense, { compact: true })}</div>
        </div>
      </div>
    </div>`;

  /* KPI */
  $('homeKpi').innerHTML = `
    <div class="kpi">
      <div class="kpi-top"><span class="kpi-ic" style="background:var(--orange)">${icon('clock')}</span><span class="kpi-l">Расход в день</span></div>
      <div class="kpi-v">${money(m.avgExpense, { compact: true })}</div>
      <div class="kpi-d">в среднем за ${m.elapsed} ${plural(m.elapsed, 'день', 'дня', 'дней')}</div>
    </div>
    <div class="kpi">
      <div class="kpi-top"><span class="kpi-ic" style="background:var(--indigo)">${icon('piggy')}</span><span class="kpi-l">Сбережения</span></div>
      <div class="kpi-v" style="color:${m.savingRate != null && m.savingRate >= 0 ? 'var(--green)' : 'var(--red)'}">${m.savingRate == null ? '—' : Math.round(m.savingRate) + '%'}</div>
      <div class="kpi-d">от доходов</div>
    </div>
    <div class="kpi">
      <div class="kpi-top"><span class="kpi-ic" style="background:var(--red)">${icon('flag')}</span><span class="kpi-l">Крупнейший расход</span></div>
      <div class="kpi-v">${m.biggest ? money(m.biggest.amount, { compact: true }) : '—'}</div>
      <div class="kpi-d">${m.biggest ? esc(txLabel(m.biggest)) : 'нет расходов'}</div>
    </div>
    <div class="kpi">
      <div class="kpi-top"><span class="kpi-ic" style="background:var(--blue)">${icon('swap')}</span><span class="kpi-l">Операций</span></div>
      <div class="kpi-v">${m.count}</div>
      <div class="kpi-d">${PERIOD_NAME[p]}</div>
    </div>`;

  /* Быстрый ввод */
  let quick = S.templates.filter(t => t.fav);
  if (quick.length < 4) {
    const rest = S.templates.filter(t => !t.fav);
    quick = quick.concat(rest.slice(0, 6 - quick.length));
  }
  $('homeQuick').innerHTML = quick.map(t => `
    <button class="qchip" data-quick="${t.id}">
      <span class="qchip-ic" style="background:${COLOR_VAR(t.color)}">${icon(t.icon)}</span>
      <span class="qchip-n">${esc(t.name)}</span>
      <span class="qchip-a">${t.amount ? money(t.amount, { compact: true }) : (t.type === 'income' ? 'доход' : 'расход')}</span>
    </button>`).join('') +
    `<button class="qchip add" data-newtpl="" aria-label="Новый шаблон">${icon('plus')}</button>`;

  /* Динамика */
  let ser, sub;
  if (p === 'day' || p === 'week') { ser = lastDaysSeries(14); sub = 'за 14 дней'; }
  else if (p === 'month') { ser = series(m.range, 'day'); sub = 'по дням'; }
  else { ser = series(m.range, 'month'); sub = 'по месяцам'; }
  $('homeTrendSub').textContent = sub;
  $('homeTrend').innerHTML = chartBars(ser, { height: 130 });

  /* Бюджеты */
  const bud = budgets();
  $('homeBudgetWrap').hidden = !bud.length;
  if (bud.length) {
    $('homeBudgets').innerHTML = bud.map(b => {
      const r = Math.min(1, b.ratio);
      const col = b.ratio >= 1 ? 'var(--red)' : b.ratio >= .8 ? 'var(--orange)' : COLOR_VAR(b.color);
      return `
      <div class="budget">
        <div class="budget-top">
          <span class="row-ic" style="background:${COLOR_VAR(b.color)};width:26px;height:26px;border-radius:7px">${icon(b.icon)}</span>
          <span class="budget-n">${esc(b.name)}</span>
          <span class="budget-v">${Math.round(b.ratio * 100)}%</span>
        </div>
        <div class="budget-track"><div class="budget-fill" style="width:${(r * 100).toFixed(1)}%;background:${col}"></div></div>
        <div class="budget-foot">
          <span>${money(b.spent, { compact: true })} из ${money(b.limit, { compact: true })}</span>
          <span style="color:${b.left < 0 ? 'var(--red)' : 'var(--label-2)'}">
            ${b.left < 0 ? 'перерасход ' + money(-b.left, { compact: true }) : 'осталось ' + money(b.left, { compact: true })}
          </span>
        </div>
      </div>`;
    }).join('');
  }

  /* Последние операции */
  const recent = [...S.tx].sort((a, b) => (b.date === a.date ? (b.ts || 0) - (a.ts || 0) : b.date < a.date ? -1 : 1)).slice(0, 5);
  $('homeRecentWrap').hidden = false;
  $('homeRecent').innerHTML = recent.length
    ? recent.map(t => txRow(t, true)).join('')
    : `<div class="empty" style="padding:34px 20px">
         <div class="empty-ic">${icon('inbox')}</div>
         <div class="empty-t">Пока нет операций</div>
         <div class="empty-s">Нажмите «+» вверху или выберите шаблон</div>
         <button class="empty-btn" data-add="1">${icon('plus')}Добавить</button>
       </div>`;
}

/* Строка операции. compact = без свайпа (для «Обзора») */
function txRow(t, compact = false) {
  const ic = txIcon(t);
  const inc = t.type === 'income';
  const g = t.groupId ? groupById(t.groupId) : null;
  const label = txLabel(t);
  /* на «Обзоре» важна дата, в списке операций дата уже в заголовке дня */
  const sub = compact
    ? (t.note && label !== t.note ? esc(t.note) + ' · ' : '') + dateLabel(t.date)
    : [t.note && label !== t.note ? esc(t.note) : '', g ? esc(g.name) : '']
        .filter(Boolean).join(' · ') || (inc ? 'доход' : 'расход');
  const body = `
    <div class="row-ic" style="background:${COLOR_VAR(ic.color)}">${icon(ic.icon)}</div>
    <div class="row-body">
      <div class="row-title">${esc(label)}</div>
      <div class="row-sub">${sub}</div>
    </div>
    <span class="row-amt ${inc ? 'amt-pos' : 'amt-neg'}">${inc ? '+' : '−'}${money(t.amount, { cur: true })}</span>`;

  if (compact) return `<div class="row tappable" data-tx="${t.id}">${body}</div>`;

  return `
    <div class="swipe" data-swipe="${t.id}">
      <button class="swipe-action" aria-label="Удалить">${icon('trash')}</button>
      <div class="row tappable swipe-content" data-tx="${t.id}">${body}</div>
    </div>`;
}

/* ---------- ОПЕРАЦИИ ---------- */
function renderTx() {
  const range = periodRange(UI.txPeriod);
  let list = txIn(range);

  if (UI.txFilter === 'expense' || UI.txFilter === 'income') list = list.filter(t => t.type === UI.txFilter);
  else if (UI.txFilter.startsWith('g:')) list = list.filter(t => t.groupId === UI.txFilter.slice(2));

  const q = UI.txQuery.trim().toLowerCase();
  if (q) list = list.filter(t =>
    txLabel(t).toLowerCase().includes(q) ||
    (t.note || '').toLowerCase().includes(q) ||
    String(t.amount).includes(q));

  const tot = totals(list);
  $('txSummary').textContent = list.length
    ? `${rangeLabel(range)} · ${money(tot.net, { sign: true, compact: true })}`
    : rangeLabel(range);

  /* фильтры */
  const usedGroups = [...new Set(txIn(range).map(t => t.groupId))].map(groupById).filter(Boolean);
  const chip = (val, label, color) => `
    <button class="chip${UI.txFilter === val ? ' on' : ''}" data-filter="${val}"
      style="${UI.txFilter === val ? `background:${color || 'var(--blue)'}` : ''}">${esc(label)}</button>`;
  $('txFilters').innerHTML =
    chip('all', 'Все') +
    chip('expense', 'Расходы', 'var(--red)') +
    chip('income', 'Доходы', 'var(--green)') +
    usedGroups.map(g => chip('g:' + g.id, g.name, COLOR_VAR(g.color))).join('');

  if (!list.length) {
    $('txList').innerHTML = `
      <div class="empty">
        <div class="empty-ic">${icon(q ? 'search' : 'inbox')}</div>
        <div class="empty-t">${q ? 'Ничего не найдено' : 'Нет операций за период'}</div>
        <div class="empty-s">${q ? 'Попробуйте изменить запрос' : 'Добавьте первую операцию — она появится здесь'}</div>
        ${q ? '' : `<button class="empty-btn" data-add="1">${icon('plus')}Добавить операцию</button>`}
      </div>`;
    return;
  }

  /* группировка по дням */
  const byDate = new Map();
  list.sort((a, b) => (b.date === a.date ? (b.ts || 0) - (a.ts || 0) : (b.date < a.date ? -1 : 1)));
  list.forEach(t => { if (!byDate.has(t.date)) byDate.set(t.date, []); byDate.get(t.date).push(t); });

  let html = '';
  for (const [date, items] of byDate) {
    const d = totals(items);
    html += `
      <div class="day-hdr">
        <span class="day-d">${dateLabel(date)}</span>
        <span class="day-t">${money(d.net, { sign: true, compact: true })}</span>
      </div>
      <div class="list">${items.map(t => txRow(t)).join('')}</div>`;
  }
  $('txList').innerHTML = html;

  $$('#txList .swipe').forEach(row => {
    bindSwipe(row, async () => {
      const id = row.dataset.swipe;
      const ok = await confirmBox('Удалить операцию?', 'Действие нельзя отменить.');
      if (!ok) return;
      removeTx(id);
      haptic('heavy'); Audio_.del();
      toast('Операция удалена', 'trash', 'var(--red)');
      render();
    });
  });
}

/* ---------- НАСТРОЙКИ (синхронизация) ---------- */
function syncSettings() {
  $('themeVal').textContent = THEME_NAME[S.settings.theme || 'auto'];
  $('curVal').textContent = CUR();
  $('swHaptic').classList.toggle('on', !!S.settings.haptic);
  $('swSound').classList.toggle('on', !!S.settings.sound);
  $('expSub').textContent =
    `${S.tx.length} ${plural(S.tx.length, 'операция', 'операции', 'операций')}, ${S.templates.length} ${plural(S.templates.length, 'шаблон', 'шаблона', 'шаблонов')}`;
}

/* ══════════════════════════════════════════════════════════
   СОБЫТИЯ
   ══════════════════════════════════════════════════════════ */
function bind() {
  /* вкладки */
  $$('.tab').forEach(t => t.addEventListener('click', () => goTab(t.dataset.tab)));

  /* кнопка «+» в навбаре */
  $('navAction').addEventListener('click', () => {
    if (UI.tab === 'tpl') openTpl(null, { type: UI.tplType });
    else openAdd();
  });

  /* сегменты */
  initSeg('homeSeg', 'homeSegThumb', p => { UI.homePeriod = p; renderHome(); paintIcons(); });
  initSeg('txSeg', 'txSegThumb', p => { UI.txPeriod = p; UI.txFilter = 'all'; renderTx(); paintIcons(); });
  initSeg('statsSeg', 'statsSegThumb', p => { UI.statsPeriod = p; renderStats(); });
  initSeg('tplPageSeg', 'tplPageSegThumb', p => { UI.tplType = p; renderTemplates(); });
  addTypeSeg = initSeg('addType', 'addTypeThumb', t => { ADD.type = t; ADD.templateId = null; ADD.groupId = null; addRefresh(); });
  tplTypeSeg = initSeg('tplType', 'tplTypeThumb', t => { TPL.type = t; tplRefresh(); });
  grpTypeSeg = initSeg('grpType', 'grpTypeThumb', t => { GRP.type = t; grpRefresh(); });

  /* поиск */
  let searchTimer;
  $('txSearch').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { UI.txQuery = e.target.value; renderTx(); paintIcons(); }, 180);
  });

  /* клавиатура сумм */
  $('keypad').addEventListener('click', e => {
    const k = e.target.closest('.key');
    if (k) addKey(k.dataset.k);
  });

  /* шиты */
  $$('[data-close]').forEach(b => b.addEventListener('click', () => closeSheet(b.dataset.close)));
  $('addSave').addEventListener('click', addSubmit);
  $('addDelete').addEventListener('click', addDelete);
  $('tplSave').addEventListener('click', tplSubmit);
  $('tplDelete').addEventListener('click', tplDelete);
  $('grpSave').addEventListener('click', grpSubmit);
  $('grpDelete').addEventListener('click', grpDelete);
  $('tplName').addEventListener('input', () => $('tplSave').classList.toggle('dim', !$('tplName').value.trim()));
  $('grpName').addEventListener('input', () => $('grpSave').classList.toggle('dim', !$('grpName').value.trim()));
  bindSwitch($('swTplFav'), () => TPL.fav, v => { TPL.fav = v; });

  ['sheetAdd', 'sheetTpl', 'sheetGroup'].forEach(makeDismissable);
  $('scrim').addEventListener('click', closeAllSheets);
  $('asCancel').addEventListener('click', hideActionSheet);

  /* настройки */
  $('rowTheme').addEventListener('click', chooseTheme);
  $('rowCur').addEventListener('click', chooseCurrency);
  bindSwitch($('swHaptic'), () => S.settings.haptic, v => { S.settings.haptic = v; save(); });
  bindSwitch($('swSound'), () => S.settings.sound, v => { S.settings.sound = v; save(); });
  $('rowExport').addEventListener('click', exportData);
  $('rowImport').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', e => {
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = '';
  });
  $('rowDemo').addEventListener('click', applyDemo);
  $('rowReset').addEventListener('click', resetAll);

  /* делегирование кликов */
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-go],[data-add],[data-quick],[data-tx],[data-filter],' +
      '[data-edittpl],[data-newtpl],[data-editgrp],[data-tpl],[data-grp],[data-tgrp],' +
      '[data-ticon],[data-tcolor],[data-gicon],[data-gcolor],#newGroupRow');
    if (!el) return;
    const d = el.dataset;

    if (d.go) return goTab(d.go);
    if (d.add) return openAdd();
    if (d.quick) { haptic('light'); return openAdd({ templateId: d.quick }); }
    if (d.tx) {
      if (el.closest('.swipe.open')) return;
      const t = S.tx.find(x => x.id === d.tx);
      if (t) { haptic('light'); openAdd({ tx: t }); }
      return;
    }
    if (d.filter !== undefined) { UI.txFilter = d.filter; haptic('light'); Audio_.tap(); renderTx(); paintIcons(); return; }
    if (d.edittpl) return openTpl(d.edittpl);
    if (d.newtpl !== undefined) return openTpl(null, { type: UI.tplType, groupId: d.newtpl || null });
    if (d.editgrp) return openGroup(d.editgrp);
    if (el.id === 'newGroupRow') return openGroup(null, { type: UI.tplType });

    /* чипы внутри шитов */
    if (d.tpl) {
      const t = tplById(d.tpl);
      ADD.templateId = ADD.templateId === d.tpl ? null : d.tpl;
      if (ADD.templateId && t) {
        ADD.groupId = t.groupId;
        if (t.amount > 0 && bufValue() === 0) ADD.buf = String(t.amount);
      }
      haptic('light'); Audio_.tap(); return addRefresh();
    }
    if (d.grp)    { ADD.groupId = ADD.groupId === d.grp ? null : d.grp; haptic('light'); Audio_.tap(); return addRefresh(); }
    if (d.tgrp)   { TPL.groupId = TPL.groupId === d.tgrp ? null : d.tgrp; haptic('light'); return tplRefresh(); }
    if (d.ticon)  { TPL.icon = d.ticon; haptic('light'); return tplRefresh(); }
    if (d.tcolor) { TPL.color = d.tcolor; haptic('light'); return tplRefresh(); }
    if (d.gicon)  { GRP.icon = d.gicon; haptic('light'); return grpRefresh(); }
    if (d.gcolor) { GRP.color = d.gcolor; haptic('light'); return grpRefresh(); }
  });

  /* клавиатура (десктоп) */
  document.addEventListener('keydown', e => {
    if ($('sheetAdd').classList.contains('show')) {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); return addKey(e.key); }
      if (e.key === ',' || e.key === '.') { e.preventDefault(); return addKey('.'); }
      if (e.key === 'Backspace' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault(); return addKey('del');
      }
      if (e.key === 'Enter') { e.preventDefault(); return addSubmit(); }
    }
    if (e.key === 'Escape') closeAllSheets();
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('pointerdown', () => Audio_.unlock(), { once: true });
}

/* ══════════════════════════════════════════════════════════
   СТАРТ
   ══════════════════════════════════════════════════════════ */
load();
applyTheme();
bind();
syncSettings();
render();
paintIcons();

/* если Lucide подгрузился позже — перерисовать иконки */
if (!hasLucide()) window.addEventListener('load', paintIcons);

/* Service worker — только на боевом хосте: локально он мешает видеть правки */
const IS_LOCAL = ['localhost', '127.0.0.1', ''].includes(location.hostname);
if ('serviceWorker' in navigator && !IS_LOCAL) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
} else if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations?.().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
}
