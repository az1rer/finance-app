/* ============================================================
   app.js — состояние экрана, навигация, «Обзор» и «Операции»
   ============================================================ */

const UI = {
  tab: 'home',
  homePeriod: 'month',
  txPeriod: 'month',
  statsPeriod: 'month',
  tplType: 'expense',
  projPeriod: 'month',
  statsScope: 'all',
  txFilter: 'all',
  txQuery: ''
};

const TAB_TITLE = { home: 'Обзор', tx: 'Операции', proj: 'Проекты', tpl: 'Категории', stats: 'Аналитика', more: 'Ещё' };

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
  $('navAction').setAttribute('aria-label', name === 'tpl' ? 'Новый шаблон' : 'Добавить');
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
  else if (UI.tab === 'proj') renderProjects();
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

  const biz = metrics(p, new Date(), 'biz');
  const life = metrics(p, new Date(), 'life');

  /* Герой */
  $('homeHero').innerHTML = `
    <div class="hero${m.net < 0 ? ' neg' : ''}">
      <div class="hero-label">Итог за ${PERIOD_SHORT[p]}</div>
      <div class="hero-value">${money(m.net, { sign: true })}</div>
      <div class="hero-delta">
        ${m.dExpense != null
          ? `${icon(m.dExpense >= 0 ? 'trendUp' : 'trendDown')} расходы ${pct(m.dExpense)} к ${PERIOD_PREV[p]}`
          : `${m.count} ${plural(m.count, 'операция', 'операции', 'операций')} ${PERIOD_NAME[p]}`}
      </div>
      <div class="hero-split">
        <div class="hero-cell">
          <div class="hero-cell-l">${icon('briefcase')} Проекты</div>
          <div class="hero-cell-v">${money(biz.net, { sign: true, compact: true })}</div>
        </div>
        <div class="hero-cell">
          <div class="hero-cell-l">${icon('user')} Личные траты</div>
          <div class="hero-cell-v">${money(life.expense, { compact: true })}</div>
        </div>
      </div>
    </div>`;

  const filled = dayFilled(today());
  $('homeDayState').textContent = filled ? 'сегодня заполнено' : 'сегодня не заполнено';
  $('homeDayState').style.color = filled ? 'var(--green)' : 'var(--orange)';

  /* Проекты */
  const pr = byProject(m.range);
  $('homeProj').innerHTML = pr.map(r => `
    <div class="row tappable" data-projopen="${r.project.id}">
      <div class="row-ic" style="background:${COLOR_VAR(r.project.color)}">${icon(r.project.icon)}</div>
      <div class="row-body">
        <div class="row-title">${esc(r.project.name)}</div>
        <div class="row-sub">${r.count ? `выручка ${money(r.income, { compact: true })} · расходы ${money(r.expense, { compact: true })}` : 'нет данных'}</div>
      </div>
      <span class="row-amt" style="color:${r.net > 0 ? 'var(--green)' : r.net < 0 ? 'var(--red)' : 'var(--label-3)'}">${money(r.net, { sign: true, compact: true })}</span>
    </div>`).join('') + `
    <div class="row tappable" data-sscope="life">
      <div class="row-ic" style="background:var(--mint)">${icon('user')}</div>
      <div class="row-body">
        <div class="row-title">Личные траты</div>
        <div class="row-sub">${life.count ? `${life.count} ${plural(life.count, 'операция', 'операции', 'операций')} · ${money(life.avgExpense, { compact: true })} в день` : 'нет данных'}</div>
      </div>
      <span class="row-amt">${life.expense ? '−' + money(life.expense, { compact: true }) : money(0)}</span>
    </div>`;

  /* KPI */
  const bigLife = life.biggest;
  $('homeKpi').innerHTML = `
    <div class="kpi">
      <div class="kpi-top"><span class="kpi-ic" style="background:var(--indigo)">${icon('briefcase')}</span><span class="kpi-l">Маржа проектов</span></div>
      <div class="kpi-v" style="color:${biz.savingRate != null && biz.savingRate >= 0 ? 'var(--green)' : 'var(--red)'}">${biz.savingRate == null ? '—' : Math.round(biz.savingRate) + '%'}</div>
      <div class="kpi-d">${biz.income ? 'выручка ' + money(biz.income, { compact: true }) : 'нет выручки'}</div>
    </div>
    <div class="kpi">
      <div class="kpi-top"><span class="kpi-ic" style="background:var(--orange)">${icon('megaphone')}</span><span class="kpi-l">Реклама и провайдеры</span></div>
      <div class="kpi-v">${money(biz.list.filter(t => t.groupId === 'g_ads' || t.groupId === 'g_prov').reduce((a, t) => a + t.amount, 0), { compact: true })}</div>
      <div class="kpi-d">${PERIOD_NAME[p]}</div>
    </div>
    <div class="kpi">
      <div class="kpi-top"><span class="kpi-ic" style="background:var(--mint)">${icon('clock')}</span><span class="kpi-l">Трачу в день</span></div>
      <div class="kpi-v">${money(life.avgExpense, { compact: true })}</div>
      <div class="kpi-d">личное, за ${life.elapsed} ${plural(life.elapsed, 'день', 'дня', 'дней')}</div>
    </div>
    <div class="kpi">
      <div class="kpi-top"><span class="kpi-ic" style="background:var(--red)">${icon('flag')}</span><span class="kpi-l">Крупная трата</span></div>
      <div class="kpi-v">${bigLife ? money(bigLife.amount, { compact: true }) : '—'}</div>
      <div class="kpi-d">${bigLife ? esc(txLabel(bigLife)) : 'нет трат'}</div>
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
  const pr = t.projectId ? projById(t.projectId) : null;
  const label = pr && !t.merchant && !t.note ? `${pr.name} · ${g ? g.name : (inc ? 'доход' : 'расход')}` : txLabel(t);
  const origTxt = t.cur && t.cur !== 'USD' ? moneyIn(t.orig, t.cur) + (t.rq ? ' · курс уточнится' : '') : '';
  const where = pr && (t.merchant || t.note) ? esc(pr.name) : '';
  const sub = compact
    ? [origTxt, where, dateLabel(t.date)].filter(Boolean).join(' · ')
    : [origTxt, where, t.note && label !== t.note ? esc(t.note) : '', !pr && g && label !== g.name ? esc(g.name) : '']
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
  else if (UI.txFilter.startsWith('p:')) list = list.filter(scopeFn(UI.txFilter.slice(2)));

  const q = UI.txQuery.trim().toLowerCase();
  if (q) list = list.filter(t =>
    txLabel(t).toLowerCase().includes(q) ||
    (t.note || '').toLowerCase().includes(q) ||
    (t.merchant || '').toLowerCase().includes(q) ||
    (projById(t.projectId)?.name || '').toLowerCase().includes(q) ||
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
    chip('p:life', 'Личное', 'var(--mint)') +
    activeProjects().map(p => chip('p:' + p.id, p.name, COLOR_VAR(p.color))).join('') +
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
  const ap = activeProjects();
  $('projSub').textContent = ap.map(p => p.name).join(', ') || 'нет проектов';
  $('catSub').textContent = `${S.groups.length} ${plural(S.groups.length, 'категория', 'категории', 'категорий')}, ${S.templates.length} ${plural(S.templates.length, 'шаблон', 'шаблона', 'шаблонов')}`;
  const nm = Object.keys(S.merchants).length;
  $('learnSub').textContent = nm ? `${nm} — приложение помнит, куда их относить` : 'пока нет: появятся после импорта из TBC';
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
    if (UI.tab === 'tpl') return openTpl(null, { type: UI.tplType });
    actionSheet(null, [
      { label: 'Итоги дня по проектам', fn: () => openDay() },
      { label: 'Скриншот из TBC', fn: startTbcImport },
      { label: 'Операция вручную', fn: () => openAdd() }
    ]);
  });

  /* сегменты */
  initSeg('homeSeg', 'homeSegThumb', p => { UI.homePeriod = p; renderHome(); paintIcons(); });
  initSeg('txSeg', 'txSegThumb', p => { UI.txPeriod = p; UI.txFilter = 'all'; renderTx(); paintIcons(); });
  initSeg('statsSeg', 'statsSegThumb', p => { UI.statsPeriod = p; renderStats(); });
  initSeg('tplPageSeg', 'tplPageSegThumb', p => { UI.tplType = p; renderTemplates(); });
  initSeg('projSeg', 'projSegThumb', p => { UI.projPeriod = p; renderProjects(); });
  dayCurSeg = initSeg('dayCur', 'dayCurThumb', c => { DAY.cur = c; dayRecalc(); });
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
  bindSwitch($('swGrpBiz'), () => GRP.kind === 'biz', v => { GRP.kind = v ? 'biz' : 'life'; grpRefresh(); });
  bindSwitch($('swGrpDaily'), () => GRP.daily, v => { GRP.daily = v; });
  $('addCur').addEventListener('click', addCycleCur);

  $('daySave').addEventListener('click', daySubmit);
  $('dayDate').addEventListener('change', () => { DAY.date = $('dayDate').value || today(); dayLoad(); });
  $('dayProjects').addEventListener('input', dayRecalc);
  $('prjSave').addEventListener('click', prjSubmit);
  $('prjDelete').addEventListener('click', prjDelete);
  $('prjName').addEventListener('input', () => $('prjSave').classList.toggle('dim', !$('prjName').value.trim()));
  bindTbc();

  ['sheetAdd', 'sheetTpl', 'sheetGroup', 'sheetDay', 'sheetProj', 'sheetTbc'].forEach(makeDismissable);
  $('scrim').addEventListener('click', closeAllSheets);
  $('asCancel').addEventListener('click', hideActionSheet);

  /* настройки */
  $('rowTheme').addEventListener('click', chooseTheme);
  $('rowRate').addEventListener('click', () => refreshRates(true));
  $('rowLearned').addEventListener('click', forgetMerchants);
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
      '[data-ticon],[data-tcolor],[data-gicon],[data-gcolor],#newGroupRow,' +
      '[data-day],[data-tbc],[data-projopen],[data-projadd],[data-projtx],[data-editproj],[data-newproj],' +
      '[data-picon],[data-pcolor],[data-aproj],[data-sscope]');
    if (!el) return;
    const d = el.dataset;

    if (d.go) return goTab(d.go);
    if (d.day) return openDay();
    if (d.tbc) return startTbcImport();
    if (d.projadd) return openAdd({ projectId: d.projadd, cur: 'USD' });
    if (d.projtx) { UI.txFilter = 'p:' + d.projtx; UI.txQuery = ''; $('txSearch').value = ''; return goTab('tx'); }
    if (d.editproj) return openProject(d.editproj);
    if (d.newproj) return openProject(null);
    if (d.projopen || d.sscope) {
      UI.statsScope = d.projopen || d.sscope;
      if (UI.tab === 'stats') { haptic('light'); Audio_.tap(); renderStats(); return; }
      return goTab('stats');
    }
    if (d.picon)  { PRJ.icon = d.picon; haptic('light'); return prjRefresh(); }
    if (d.pcolor) { PRJ.color = d.pcolor; haptic('light'); return prjRefresh(); }
    if (d.aproj !== undefined) {
      ADD.projectId = d.aproj || null;
      if (ADD.projectId) S.settings.lastProject = ADD.projectId;
      haptic('light'); Audio_.tap(); return addRefresh();
    }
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
refreshRates();
window.addEventListener('online', () => refreshRates());

/* если Lucide подгрузился позже — перерисовать иконки */
if (!hasLucide()) window.addEventListener('load', paintIcons);

/* Service worker — только на боевом хосте: локально он мешает видеть правки */
const IS_LOCAL = ['localhost', '127.0.0.1', ''].includes(location.hostname);
if ('serviceWorker' in navigator && !IS_LOCAL) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
} else if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations?.().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
}
