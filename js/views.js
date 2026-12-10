/* ============================================================
   views.js — шиты (операция / шаблон / группа),
   экраны «Шаблоны» и «Аналитика», настройки
   ============================================================ */

/* ══════════════════════════════════════════════════════════
   ШИТ: ОПЕРАЦИЯ
   ══════════════════════════════════════════════════════════ */
const ADD = { id: null, type: 'expense', buf: '0', templateId: null, groupId: null, projectId: null, cur: 'GEL' };
let addTypeSeg = null;

function fmtBuf(buf) {
  const [i, d] = buf.split('.');
  const ip = Number(i || 0).toLocaleString('ru-RU');
  return d !== undefined ? `${ip},${d}` : ip;
}

const bufValue = () => Number(ADD.buf) || 0;

function openAdd(preset = {}) {
  const tx = preset.tx || null;
  ADD.id = tx ? tx.id : null;
  ADD.type = tx ? tx.type : (preset.type || 'expense');
  ADD.templateId = tx ? tx.templateId : (preset.templateId || null);
  ADD.groupId = tx ? tx.groupId : (preset.groupId || null);
  ADD.projectId = tx ? (tx.projectId || null) : (preset.projectId !== undefined ? preset.projectId : null);
  ADD.cur = tx ? (tx.cur || 'USD') : (preset.cur || (ADD.projectId ? 'USD' : 'GEL'));
  ADD.buf = tx ? String(tx.orig ?? tx.amount) : '0';

  if (!tx && preset.templateId) {
    const t = tplById(preset.templateId);
    if (t) {
      ADD.type = t.type;
      ADD.groupId = t.groupId;
      const g = groupById(t.groupId);
      if (g && g.kind === 'biz' && !ADD.projectId) ADD.projectId = S.settings.lastProject;
      if (t.amount > 0) ADD.buf = String(t.amount);
    }
  }

  $('addTitle').textContent = tx ? 'Операция' : 'Новая операция';
  $('addDate').value = tx ? tx.date : today();
  $('addNote').value = tx ? (tx.note || '') : '';
  $('addDeleteWrap').hidden = !tx;

  if (addTypeSeg) addTypeSeg.set(ADD.type);
  addRefresh();
  openSheet('sheetAdd');
}

function addRefresh() {
  const isExp = ADD.type === 'expense';
  const color = isExp ? 'var(--red)' : 'var(--green)';

  $('addAmtNum').textContent = fmtBuf(ADD.buf);
  $('addAmt').style.color = bufValue() > 0 ? color : 'var(--label-3)';

  $('addCur').textContent = CURS[ADD.cur].sym;
  const kind = ADD.projectId ? 'biz' : 'life';
  const grpNow = ADD.groupId ? groupById(ADD.groupId) : null;
  if (grpNow && (grpNow.kind || 'life') !== kind) { ADD.groupId = null; ADD.templateId = null; }

  /* куда: личное или проект */
  const projChip = (id, name, color, ic) => `
    <button class="chip${(ADD.projectId || null) === id ? ' on' : ''}" data-aproj="${id || ''}"
      style="${(ADD.projectId || null) === id ? `background:${COLOR_VAR(color)}` : ''}">${icon(ic)}<span>${esc(name)}</span></button>`;
  $('addProjects').innerHTML = projChip(null, 'Личное', 'mint', 'user') +
    activeProjects().map(p => projChip(p.id, p.name, p.color, p.icon)).join('');

  const tpl = ADD.templateId ? tplById(ADD.templateId) : null;
  const grp = ADD.groupId ? groupById(ADD.groupId) : null;
  $('addHint').textContent = tpl ? tpl.name
    : grp ? grp.name
    : 'Выберите шаблон или введите сумму';

  /* шаблоны текущего типа */
  const tpls = S.templates.filter(t => t.type === ADD.type && ((groupById(t.groupId)?.kind || 'life') === kind));
  $('addTplWrap').hidden = !tpls.length;
  $('addTemplates').innerHTML = tpls.length ? tpls.map(t => `
    <button class="chip${t.id === ADD.templateId ? ' on' : ''}" data-tpl="${t.id}"
      style="${t.id === ADD.templateId ? `background:${COLOR_VAR(t.color)}` : ''}">
      ${icon(t.icon)}<span>${esc(t.name)}</span>
    </button>`).join('')
    : `<span style="font-size:.84rem;color:var(--label-3)">Нет шаблонов — создайте на вкладке «Шаблоны»</span>`;

  /* группы текущего типа */
  const grps = groupsOf(ADD.type, kind);
  $('addGroups').innerHTML = grps.map(g => `
    <button class="chip${g.id === ADD.groupId ? ' on' : ''}" data-grp="${g.id}"
      style="${g.id === ADD.groupId ? `background:${COLOR_VAR(g.color)}` : ''}">
      ${icon(g.icon)}<span>${esc(g.name)}</span>
    </button>`).join('');

  $('addSave').classList.toggle('dim', bufValue() <= 0);
  paintIcons();
}

function addKey(k) {
  if (k === 'del') {
    ADD.buf = ADD.buf.length > 1 ? ADD.buf.slice(0, -1) : '0';
    if (ADD.buf === '') ADD.buf = '0';
  } else if (k === '.') {
    if (!ADD.buf.includes('.')) ADD.buf += '.';
  } else {
    const [i, d] = ADD.buf.split('.');
    if (d !== undefined) { if (d.length >= 2) return; ADD.buf += k; }
    else {
      if (i.length >= 9) return;
      ADD.buf = i === '0' ? k : ADD.buf + k;
    }
  }
  haptic('light'); Audio_.key();
  const el = $('addAmt');
  el.classList.add('pulse');
  setTimeout(() => el.classList.remove('pulse'), 120);
  addRefresh();
}

let addBusy = false;
async function addSubmit() {
  const orig = bufValue();
  if (orig <= 0) { haptic('error'); Audio_.error(); toast('Введите сумму', 'close', 'var(--red)'); return; }
  if (addBusy) return;
  addBusy = true;
  const date = $('addDate').value || today();
  const conv = await convert(orig, ADD.cur, date);
  addBusy = false;
  const amount = conv.amount;

  const payload = {
    type: ADD.type, amount, orig, cur: ADD.cur, projectId: ADD.projectId || null,
    groupId: ADD.groupId, templateId: ADD.templateId, rq: conv.approx ? 1 : 0,
    note: $('addNote').value, date
  };
  if (ADD.projectId) S.settings.lastProject = ADD.projectId;

  if (ADD.id) {
    updateTx(ADD.id, payload);
    toast('Изменения сохранены', 'check', 'var(--green)');
  } else {
    addTx(payload);
    toast(`${ADD.type === 'income' ? 'Доход' : 'Расход'} ${ADD.cur === 'USD' ? money(amount) : moneyIn(orig, ADD.cur) + ' ≈ ' + money(amount)}`,
          ADD.type === 'income' ? 'arrowUp' : 'arrowDown',
          ADD.type === 'income' ? 'var(--green)' : 'var(--red)');
    fly((ADD.type === 'income' ? '+' : '−') + moneyIn(orig, ADD.cur),
        ADD.type === 'income' ? 'var(--green)' : 'var(--red)',
        innerWidth / 2, innerHeight * 0.42);
  }
  if (conv.approx) toast('Нет связи с НБГ — курс уточнится позже', 'clock', 'var(--orange)');
  haptic('success'); Audio_.save();
  closeSheet('sheetAdd');
  render();
}

/* Тап по значку валюты — следующая валюта */
function addCycleCur() {
  ADD.cur = CUR_ORDER[(CUR_ORDER.indexOf(ADD.cur) + 1) % CUR_ORDER.length];
  haptic('light'); Audio_.tap();
  addRefresh();
}

async function addDelete() {
  const ok = await confirmBox('Удалить операцию?', 'Действие нельзя отменить.');
  if (!ok) return;
  removeTx(ADD.id);
  haptic('heavy'); Audio_.del();
  closeSheet('sheetAdd');
  toast('Операция удалена', 'trash', 'var(--red)');
  render();
}

/* ══════════════════════════════════════════════════════════
   ШИТ: ШАБЛОН
   ══════════════════════════════════════════════════════════ */
const TPL = { id: null, type: 'expense', groupId: null, icon: 'cart', color: 'blue', fav: false };
let tplTypeSeg = null;

function openTpl(id = null, preset = {}) {
  const t = id ? tplById(id) : null;
  TPL.id = id;
  TPL.type = t ? t.type : (preset.type || 'expense');
  TPL.groupId = t ? t.groupId : (preset.groupId || null);
  TPL.icon = t ? t.icon : 'cart';
  TPL.color = t ? t.color : 'blue';
  TPL.fav = t ? !!t.fav : false;

  $('tplTitle').textContent = t ? 'Шаблон' : 'Новый шаблон';
  $('tplName').value = t ? t.name : '';
  $('tplAmount').value = t && t.amount ? t.amount : '';
  $('tplDeleteWrap').hidden = !t;
  if (tplTypeSeg) tplTypeSeg.set(TPL.type);
  $('swTplFav').classList.toggle('on', TPL.fav);

  tplRefresh();
  openSheet('sheetTpl');
  if (!t) setTimeout(() => $('tplName').focus(), 420);
}

function tplRefresh() {
  const grps = S.groups.filter(g => g.type === TPL.type);
  if (TPL.groupId && !grps.some(g => g.id === TPL.groupId)) TPL.groupId = null;

  $('tplGroups').innerHTML = grps.map(g => `
    <button class="chip${g.id === TPL.groupId ? ' on' : ''}" data-tgrp="${g.id}"
      style="${g.id === TPL.groupId ? `background:${COLOR_VAR(g.color)}` : ''}">
      ${icon(g.icon)}<span>${esc(g.name)}</span>
    </button>`).join('') || `<span style="font-size:.84rem;color:var(--label-3)">Сначала создайте группу</span>`;

  $('tplIcons').innerHTML = ICON_KEYS.map(k => `
    <button class="pick${k === TPL.icon ? ' on' : ''}" data-ticon="${k}" aria-label="${k}"
      ${k === TPL.icon ? `style="background:${COLOR_VAR(TPL.color)}"` : ''}>${icon(k)}</button>`).join('');

  $('tplColors').innerHTML = PALETTE.map(p => `
    <button class="pick color${p.key === TPL.color ? ' on' : ''}" data-tcolor="${p.key}"
      aria-label="${p.key}" style="background:${p.v}"></button>`).join('');

  $('tplSave').classList.toggle('dim', !$('tplName').value.trim());
  paintIcons();
}

function tplSubmit() {
  const name = $('tplName').value.trim();
  if (!name) { haptic('error'); Audio_.error(); toast('Введите название', 'close', 'var(--red)'); return; }
  const amount = parseFloat($('tplAmount').value);
  saveTemplate({
    name, type: TPL.type, groupId: TPL.groupId,
    amount: isFinite(amount) && amount > 0 ? amount : null,
    icon: TPL.icon, color: TPL.color, fav: TPL.fav
  }, TPL.id);
  haptic('success'); Audio_.save();
  closeSheet('sheetTpl');
  toast(TPL.id ? 'Шаблон обновлён' : 'Шаблон создан', 'check', 'var(--green)');
  render();
}

async function tplDelete() {
  const t = tplById(TPL.id);
  const ok = await confirmBox('Удалить шаблон?', `«${t ? t.name : ''}» — операции сохранятся.`);
  if (!ok) return;
  removeTemplate(TPL.id);
  haptic('heavy'); Audio_.del();
  closeSheet('sheetTpl');
  toast('Шаблон удалён', 'trash', 'var(--red)');
  render();
}

/* ══════════════════════════════════════════════════════════
   ШИТ: ГРУППА
   ══════════════════════════════════════════════════════════ */
const GRP = { id: null, type: 'expense', icon: 'folder', color: 'blue', kind: 'life', daily: false };
let grpTypeSeg = null;

function openGroup(id = null, preset = {}) {
  const g = id ? groupById(id) : null;
  GRP.id = id;
  GRP.type = g ? g.type : (preset.type || 'expense');
  GRP.icon = g ? g.icon : 'folder';
  GRP.color = g ? g.color : 'blue';
  GRP.kind = g ? (g.kind || 'life') : (preset.kind || 'life');
  GRP.daily = g ? !!g.daily : false;
  $('swGrpBiz').classList.toggle('on', GRP.kind === 'biz');
  $('swGrpDaily').classList.toggle('on', GRP.daily);

  $('grpTitle').textContent = g ? 'Группа' : 'Новая группа';
  $('grpName').value = g ? g.name : '';
  $('grpLimit').value = g && g.limit ? g.limit : '';
  $('grpDeleteWrap').hidden = !g;
  if (grpTypeSeg) grpTypeSeg.set(GRP.type);

  grpRefresh();
  openSheet('sheetGroup');
  if (!g) setTimeout(() => $('grpName').focus(), 420);
}

function grpRefresh() {
  $('grpLimitField').style.display = GRP.type === 'expense' ? '' : 'none';
  $('rowGrpDaily').style.display = GRP.kind === 'biz' ? '' : 'none';

  $('grpIcons').innerHTML = ICON_KEYS.map(k => `
    <button class="pick${k === GRP.icon ? ' on' : ''}" data-gicon="${k}" aria-label="${k}"
      ${k === GRP.icon ? `style="background:${COLOR_VAR(GRP.color)}"` : ''}>${icon(k)}</button>`).join('');

  $('grpColors').innerHTML = PALETTE.map(p => `
    <button class="pick color${p.key === GRP.color ? ' on' : ''}" data-gcolor="${p.key}"
      aria-label="${p.key}" style="background:${p.v}"></button>`).join('');

  $('grpSave').classList.toggle('dim', !$('grpName').value.trim());
  paintIcons();
}

function grpSubmit() {
  const name = $('grpName').value.trim();
  if (!name) { haptic('error'); Audio_.error(); toast('Введите название', 'close', 'var(--red)'); return; }
  const limit = parseFloat($('grpLimit').value);
  saveGroup({
    name, type: GRP.type, icon: GRP.icon, color: GRP.color,
    kind: GRP.kind, daily: GRP.kind === 'biz' && GRP.daily,
    limit: GRP.type === 'expense' && isFinite(limit) && limit > 0 ? limit : null
  }, GRP.id);
  haptic('success'); Audio_.save();
  closeSheet('sheetGroup');
  toast(GRP.id ? 'Группа обновлена' : 'Группа создана', 'check', 'var(--green)');
  render();
}

async function grpDelete() {
  const g = groupById(GRP.id);
  const ok = await confirmBox('Удалить группу?', `«${g ? g.name : ''}» — шаблоны и операции останутся без группы.`);
  if (!ok) return;
  removeGroup(GRP.id);
  haptic('heavy'); Audio_.del();
  closeSheet('sheetGroup');
  toast('Группа удалена', 'trash', 'var(--red)');
  render();
}

/* ══════════════════════════════════════════════════════════
   ЭКРАН: ШАБЛОНЫ
   ══════════════════════════════════════════════════════════ */
function renderTemplates() {
  const type = UI.tplType;
  const groups = S.groups.filter(g => g.type === type);
  const all = S.templates.filter(t => t.type === type);
  const usage = id => S.tx.filter(t => t.templateId === id).length;

  $('tplSummary').textContent =
    `${groups.length} ${plural(groups.length, 'группа', 'группы', 'групп')} · ${all.length} ${plural(all.length, 'шаблон', 'шаблона', 'шаблонов')}`;

  const rowTpl = t => `
    <div class="row tappable" data-edittpl="${t.id}">
      <div class="row-ic" style="background:${COLOR_VAR(t.color)}">${icon(t.icon)}</div>
      <div class="row-body">
        <div class="row-title">${esc(t.name)}${t.fav ? ' <span style="color:var(--yellow)">★</span>' : ''}</div>
        <div class="row-sub">${t.amount ? money(t.amount) + ' по умолчанию' : 'сумма при вводе'} · ${usage(t.id)} ${plural(usage(t.id), 'операция', 'операции', 'операций')}</div>
      </div>
      <i class="chevron" data-lucide="chevron-right" aria-hidden="true"></i>
    </div>`;

  const addRow = gid => `
    <div class="row tappable" data-newtpl="${gid || ''}">
      <div class="row-ic" style="background:var(--fill-2);color:var(--blue)">${icon('plus')}</div>
      <div class="row-body"><div class="row-title" style="color:var(--blue)">Новый шаблон</div></div>
    </div>`;

  let html = groups.map(g => {
    const list = all.filter(t => t.groupId === g.id);
    return `
    <div class="section stagger">
      <div class="section-hdr">
        <span class="section-title" style="font-size:1.06rem;display:flex;align-items:center;gap:9px">
          <span class="row-ic" style="background:${COLOR_VAR(g.color)};width:27px;height:27px;border-radius:7px">${icon(g.icon)}</span>
          ${esc(g.name)}${g.kind === 'biz' ? '<span class="tag">проекты</span>' : ''}
        </span>
        <button class="section-link" data-editgrp="${g.id}">Изменить</button>
      </div>
      <div class="list">${list.map(rowTpl).join('')}${addRow(g.id)}</div>
      ${g.limit ? `<div class="section-foot">Лимит ${money(g.limit)} в месяц</div>` : ''}
    </div>`;
  }).join('');

  const orphans = all.filter(t => !t.groupId || !groupById(t.groupId));
  if (orphans.length) {
    html += `
    <div class="section stagger">
      <div class="section-hdr"><span class="section-title" style="font-size:1.06rem">Без группы</span></div>
      <div class="list">${orphans.map(rowTpl).join('')}</div>
    </div>`;
  }

  if (!groups.length && !orphans.length) {
    html += `
    <div class="empty stagger">
      <div class="empty-ic">${icon('grid')}</div>
      <div class="empty-t">Пока пусто</div>
      <div class="empty-s">Создайте группу, а затем шаблоны внутри неё —<br>так удобнее считать метрики</div>
    </div>`;
  }

  html += `
    <div class="section stagger">
      <div class="list">
        <div class="row tappable" id="newGroupRow">
          <div class="row-ic" style="background:var(--blue)">${icon('folder')}</div>
          <div class="row-body"><div class="row-title" style="color:var(--blue)">Новая категория</div></div>
        </div>
      </div>
      <div class="section-foot">Категории с пометкой «проекты» используются для проектов, остальные — для личных трат.</div>
    </div>`;

  $('tplList').innerHTML = html;
  paintIcons();
}

/* ══════════════════════════════════════════════════════════
   ЭКРАН: АНАЛИТИКА
   ══════════════════════════════════════════════════════════ */
function renderStats() {
  const p = UI.statsPeriod;
  const sc = UI.statsScope;
  const m = metrics(p, new Date(), sc);
  const scChip = (v, label, color) => `<button class="chip${sc === v ? ' on' : ''}" data-sscope="${v}"
      style="${sc === v ? `background:${color}` : ''}">${esc(label)}</button>`;
  $('statsScope').innerHTML = scChip('all', 'Всё', 'var(--blue)') + scChip('biz', 'Проекты', 'var(--indigo)') +
    scChip('life', 'Личное', 'var(--mint)') +
    activeProjects().map(pr => scChip(pr.id, pr.name, COLOR_VAR(pr.color))).join('');
  $('statsDate').textContent = rangeLabel(m.range);

  if (!m.list.length) {
    $('statsBody').innerHTML = `
      <div class="empty stagger">
        <div class="empty-ic">${icon('chart')}</div>
        <div class="empty-t">Нет данных за период</div>
        <div class="empty-s">Добавьте операции — здесь появятся<br>графики, доли и сравнения</div>
        <button class="empty-btn" data-add="1">${icon('plus')}Добавить операцию</button>
      </div>`;
    paintIcons();
    return;
  }

  const bucket = (p === 'year' || p === 'all') ? 'month' : 'day';
  const ser = series(m.range, bucket, sc);
  const projRows = sc === 'all' || sc === 'biz' ? byProject(m.range).filter(r => r.count) : [];
  const projMax = Math.max(1, ...projRows.map(r => Math.abs(r.net)));
  const groupsExp = byGroup(m.list, 'expense');
  const top = byTemplate(m.list, 'expense').slice(0, 5);

  /* донат: топ-5 + «Другое» */
  let donutItems = groupsExp.slice(0, 5);
  if (groupsExp.length > 5) {
    const rest = groupsExp.slice(5);
    donutItems = donutItems.concat([{
      id: '_rest', name: 'Другое', color: 'gray',
      sum: rest.reduce((a, x) => a + x.sum, 0),
      share: rest.reduce((a, x) => a + x.share, 0)
    }]);
  }

  const dTag = (v, invert = false) => {
    if (v == null) return '';
    const good = invert ? v < 0 : v > 0;
    const cls = v === 0 ? '' : good ? 'trend-up' : 'trend-down';
    return `<span class="kpi-d ${cls}">${icon(v >= 0 ? 'trendUp' : 'trendDown')}${pct(v)} к ${PERIOD_PREV[p] || 'прошлому'}</span>`;
  };

  $('statsBody').innerHTML = `
    <div class="section stagger">
      <div class="kpi-grid">
        <div class="kpi">
          <div class="kpi-top"><span class="kpi-ic" style="background:var(--green)">${icon('arrowUp')}</span><span class="kpi-l">Доходы</span></div>
          <div class="kpi-v" style="color:var(--green)">${money(m.income, { compact: true })}</div>
          ${dTag(m.dIncome)}
        </div>
        <div class="kpi">
          <div class="kpi-top"><span class="kpi-ic" style="background:var(--red)">${icon('arrowDown')}</span><span class="kpi-l">Расходы</span></div>
          <div class="kpi-v" style="color:var(--red)">${money(m.expense, { compact: true })}</div>
          ${dTag(m.dExpense, true)}
        </div>
        <div class="kpi">
          <div class="kpi-top"><span class="kpi-ic" style="background:var(--blue)">${icon('scale')}</span><span class="kpi-l">Итог</span></div>
          <div class="kpi-v" style="color:${m.net >= 0 ? 'var(--green)' : 'var(--red)'}">${money(m.net, { sign: true, compact: true })}</div>
          <div class="kpi-d">${m.count} ${plural(m.count, 'операция', 'операции', 'операций')}</div>
        </div>
        <div class="kpi">
          <div class="kpi-top"><span class="kpi-ic" style="background:var(--indigo)">${icon('piggy')}</span><span class="kpi-l">${sc === 'life' ? 'Отложено' : 'Маржа'}</span></div>
          <div class="kpi-v">${m.savingRate == null ? '—' : Math.round(m.savingRate) + '%'}</div>
          <div class="kpi-d">от доходов</div>
        </div>
      </div>
    </div>

    <div class="section stagger">
      <div class="chart-card">
        <div class="chart-hdr">
          <span class="chart-t">Доходы и расходы</span>
          <span class="chart-s">
            <span style="color:var(--green)">●</span> доход
            <span style="color:var(--red);margin-left:7px">●</span> расход
          </span>
        </div>
        ${chartBars(ser, { height: 152 })}
      </div>
    </div>

    <div class="section stagger">
      <div class="chart-card">
        <div class="chart-hdr">
          <span class="chart-t">Накопленный итог</span>
          <span class="chart-s" style="color:${m.net >= 0 ? 'var(--green)' : 'var(--red)'};font-weight:600">${money(m.net, { sign: true })}</span>
        </div>
        ${chartLine(ser)}
      </div>
    </div>

    <div class="section stagger">
      <div class="chart-card">
        <div class="chart-hdr"><span class="chart-t">Структура расходов</span>
          <span class="chart-s">${groupsExp.length} ${plural(groupsExp.length, 'группа', 'группы', 'групп')}</span></div>
        ${chartDonut(donutItems, money(m.expense, { compact: true, cur: false }), 'расходы')}
        <div class="legend">
          ${donutItems.map(it => `
            <div class="legend-item">
              <span class="legend-dot" style="background:${COLOR_VAR(it.color)}"></span>
              <span class="legend-n">${esc(it.name)}</span>
              <span class="legend-p">${(it.share * 100).toFixed(0)}%</span>
              <span class="legend-v">${money(it.sum, { compact: true })}</span>
            </div>`).join('')}
        </div>
      </div>
    </div>

    ${projRows.length ? `
    <div class="section stagger">
      <div class="section-hdr"><span class="section-title">Прибыль по проектам</span></div>
      <div class="list">
        ${projRows.sort((a, b) => b.net - a.net).map(r => `
          <div class="rank tappable" data-sscope="${r.project.id}">
            <div class="rank-top">
              <span class="row-ic" style="background:${COLOR_VAR(r.project.color)};width:24px;height:24px;border-radius:6px">${icon(r.project.icon)}</span>
              <span class="rank-n">${esc(r.project.name)}</span>
              <span class="rank-v" style="color:${r.net >= 0 ? 'var(--green)' : 'var(--red)'}">${money(r.net, { sign: true, compact: true })}</span>
            </div>
            <div class="rank-track"><div class="rank-fill" style="width:${(Math.abs(r.net) / projMax * 100).toFixed(1)}%;background:${r.net >= 0 ? COLOR_VAR(r.project.color) : 'var(--red)'}"></div></div>
            <div class="rank-sub">выручка ${money(r.income, { compact: true })} · расходы ${money(r.expense, { compact: true })}${r.margin != null ? ' · маржа ' + Math.round(r.margin) + '%' : ''}</div>
          </div>`).join('')}
      </div>
    </div>` : ''}

    ${top.length ? `
    <div class="section stagger">
      <div class="section-hdr"><span class="section-title">Топ расходов</span></div>
      <div class="list">
        ${top.map(t => `
          <div class="rank">
            <div class="rank-top">
              <span class="row-ic" style="background:${COLOR_VAR(t.color)};width:24px;height:24px;border-radius:6px">${icon(t.icon)}</span>
              <span class="rank-n">${esc(t.name)}</span>
              <span class="rank-v">${money(t.sum, { compact: true })}</span>
            </div>
            <div class="rank-track"><div class="rank-fill" style="width:${(t.share * 100).toFixed(1)}%;background:${COLOR_VAR(t.color)}"></div></div>
            <div class="rank-sub">${(t.share * 100).toFixed(0)}% расходов · ${t.count} ${plural(t.count, 'раз', 'раза', 'раз')} · в среднем ${money(t.sum / t.count, { compact: true })}</div>
          </div>`).join('')}
      </div>
    </div>` : ''}

    <div class="section stagger">
      <div class="chart-card">
        <div class="chart-hdr"><span class="chart-t">Соотношение</span></div>
        ${chartCompare(m.income, m.expense)}
        <div class="list" style="margin-top:6px;background:transparent">
          <div class="row" style="background:transparent;padding-left:0;padding-right:0">
            <div class="row-body"><div class="row-title" style="font-size:.86rem">В среднем расход в день</div></div>
            <span class="row-amt">${money(m.avgExpense)}</span>
          </div>
          ${m.biggest ? `
          <div class="row" style="background:transparent;padding-left:0;padding-right:0">
            <div class="row-body"><div class="row-title" style="font-size:.86rem">Крупнейший расход</div>
              <div class="row-sub">${esc(txLabel(m.biggest))} · ${dateLabel(m.biggest.date)}</div></div>
            <span class="row-amt" style="color:var(--red)">${money(m.biggest.amount)}</span>
          </div>` : ''}
          ${m.prevTotals ? `
          <div class="row" style="background:transparent;padding-left:0;padding-right:0">
            <div class="row-body"><div class="row-title" style="font-size:.86rem">Итог за прошлый период</div>
              <div class="row-sub">${rangeLabel(m.prev)}</div></div>
            <span class="row-amt" style="color:${m.prevTotals.net >= 0 ? 'var(--green)' : 'var(--red)'}">${money(m.prevTotals.net, { sign: true, compact: true })}</span>
          </div>` : ''}
        </div>
      </div>
    </div>`;

  paintIcons();
}

/* ══════════════════════════════════════════════════════════
   НАСТРОЙКИ
   ══════════════════════════════════════════════════════════ */
const THEME_NAME = { auto: 'Системная', light: 'Светлая', dark: 'Тёмная' };

function chooseTheme() {
  actionSheet('Тема оформления', [
    { label: 'Системная', fn: () => setTheme('auto') },
    { label: 'Светлая',   fn: () => setTheme('light') },
    { label: 'Тёмная',    fn: () => setTheme('dark') }
  ]);
}

/* Строка «Курс НБГ» в настройках */
async function refreshRates(showToast = false) {
  try {
    const r = await fetchRate(today());
    $('rateVal').textContent = `$1 = ${r.USD.toFixed(2).replace('.', ',')} ₾`;
    $('rateSub').textContent = `100 ₽ = ${(r.RUB * 100).toFixed(2).replace('.', ',')} ₾ · $1 = ${(r.USD / r.RUB).toFixed(1).replace('.', ',')} ₽`;
    const n = await fixPendingRates();
    if (n) render();
    if (showToast) toast(n ? `Курс обновлён, пересчитано ${n}` : 'Курс НБГ обновлён', 'check', 'var(--green)');
  } catch {
    $('rateSub').textContent = 'Нет связи с НБГ — используется последний курс';
    if (showToast) toast('НБГ не отвечает', 'close', 'var(--red)');
  }
}

function exportData() {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `finance-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  haptic('success'); toast('Файл сохранён', 'download', 'var(--blue)');
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data.tx)) throw new Error('bad');
      const ok = await confirmBox(
        'Заменить данные?',
        `В файле ${data.tx.length} ${plural(data.tx.length, 'операция', 'операции', 'операций')}. Текущие данные будут перезаписаны.`,
        'Заменить'
      );
      if (!ok) return;
      localStorage.setItem(KEY, JSON.stringify(data));
      load(); applyTheme(); syncSettings(); render();
      haptic('success'); toast('Данные загружены', 'check', 'var(--green)');
    } catch {
      haptic('error'); Audio_.error();
      alertBox({ title: 'Не удалось прочитать файл', message: 'Выберите JSON, созданный этим приложением.', buttons: [{ label: 'Ок', value: 1, bold: true }] });
    }
  };
  reader.readAsText(file);
}

async function applyDemo() {
  const ok = await confirmBox('Добавить демо-данные?',
    'Будут созданы итоги по всем проектам и личные траты за последние 30 дней.', 'Добавить', false);
  if (!ok) return;
  const n = seedDemo();
  render();
  haptic('success'); Audio_.save();
  toast(`Добавлено ${n} ${plural(n, 'операция', 'операции', 'операций')}`, 'sparkles', 'var(--purple)');
}

async function forgetMerchants() {
  const n = Object.keys(S.merchants).length;
  if (!n) return toast('Пока ничего не запомнено', 'scan', 'var(--label-2)');
  const ok = await confirmBox('Забыть магазины?',
    `${n} ${plural(n, 'магазин', 'магазина', 'магазинов')} снова будут распознаваться только по правилам.`, 'Забыть');
  if (!ok) return;
  S.merchants = {}; save(); syncSettings();
  toast('Готово', 'check', 'var(--green)');
}

async function resetAll() {
  const ok = await confirmBox('Удалить все данные?',
    'Операции, проекты, шаблоны и категории будут стёрты без возможности восстановления.');
  if (!ok) return;
  localStorage.removeItem(KEY);
  haptic('heavy'); Audio_.del();
  location.reload();
}

/* ---------- Мелкие хелперы ---------- */
function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

function txLabel(t) {
  const tpl = t.templateId ? tplById(t.templateId) : null;
  if (t.merchant) return t.merchant;
  if (tpl) return tpl.name;
  if (t.note) return t.note;
  const g = t.groupId ? groupById(t.groupId) : null;
  return g ? g.name : (t.type === 'income' ? 'Доход' : 'Расход');
}

function txIcon(t) {
  const pr = t.projectId ? projById(t.projectId) : null;
  if (pr && !t.merchant) return { icon: pr.icon, color: pr.color };
  const tpl = t.templateId ? tplById(t.templateId) : null;
  if (tpl) return { icon: tpl.icon, color: tpl.color };
  const g = t.groupId ? groupById(t.groupId) : null;
  if (g) return { icon: g.icon, color: g.color };
  return { icon: t.type === 'income' ? 'cash' : 'wallet', color: t.type === 'income' ? 'green' : 'gray' };
}
