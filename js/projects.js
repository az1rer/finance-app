/* ============================================================
   projects.js — экран «Проекты», шит «Итоги дня», шит проекта
   ============================================================ */

/* ══════════════════════════════════════════════════════════
   ЭКРАН: ПРОЕКТЫ
   ══════════════════════════════════════════════════════════ */
function renderProjects() {
  const p = UI.projPeriod;
  const range = periodRange(p);
  const rows = byProject(range);
  const tot = rows.reduce((a, r) => ({ income: a.income + r.income, expense: a.expense + r.expense }), { income: 0, expense: 0 });
  const net = tot.income - tot.expense;

  $('projDate').textContent = rangeLabel(range);

  const bucket = (p === 'year' || p === 'all') ? 'month' : 'day';
  const spark = id => {
    const ser = (p === 'day' ? lastDaysSeries(14, id) : series(range, bucket, id));
    return sparkline(ser.map(x => x.net));
  };

  let html = `
    <div class="hero${net < 0 ? ' neg' : ''} stagger">
      <div class="hero-label">Прибыль проектов · ${PERIOD_SHORT[p]}</div>
      <div class="hero-value">${money(net, { sign: true })}</div>
      <div class="hero-delta">${tot.income > 0 ? 'маржа ' + Math.round(net / tot.income * 100) + '%' : 'нет выручки за период'}</div>
      <div class="hero-split">
        <div class="hero-cell"><div class="hero-cell-l">${icon('arrowUp')} Выручка</div><div class="hero-cell-v">${money(tot.income, { compact: true })}</div></div>
        <div class="hero-cell"><div class="hero-cell-l">${icon('arrowDown')} Расходы</div><div class="hero-cell-v">${money(tot.expense, { compact: true })}</div></div>
      </div>
    </div>

    <div class="section stagger">
      <button class="big-action" data-day="1">
        <span class="big-action-ic" style="background:var(--indigo)">${icon('calendarCheck')}</span>
        <span class="big-action-body"><span class="big-action-t">Заполнить итоги дня</span>
          <span class="big-action-s">${dayFilled(today()) ? 'Сегодня уже заполнено — можно поправить' : 'Сегодня ещё не заполнено'}</span></span>
        ${icon('chevron', 'chevron')}
      </button>
    </div>`;

  html += rows.map(r => {
    const pr = r.project;
    const exp = byGroup(r.list, 'expense').slice(0, 4);
    return `
    <div class="section stagger">
      <div class="proj-card" data-projopen="${pr.id}">
        <div class="proj-top">
          <span class="row-ic lg" style="background:${COLOR_VAR(pr.color)}">${icon(pr.icon)}</span>
          <div class="row-body">
            <div class="proj-n">${esc(pr.name)}</div>
            <div class="row-sub">${r.count ? `выручка ${money(r.income, { compact: true })} · расходы ${money(r.expense, { compact: true })}` : 'нет операций за период'}</div>
          </div>
          <div class="proj-net" style="color:${r.net > 0 ? 'var(--green)' : r.net < 0 ? 'var(--red)' : 'var(--label-3)'}">
            ${money(r.net, { sign: true, compact: true })}
            ${r.margin != null ? `<span>маржа ${Math.round(r.margin)}%</span>` : ''}
          </div>
        </div>
        ${r.count ? `
        <div class="proj-spark">${spark(pr.id)}</div>
        ${exp.length ? `
        <div class="proj-bar">${exp.map(e => `<span style="flex:${e.sum};background:${COLOR_VAR(e.color)}"></span>`).join('')}</div>
        <div class="proj-legend">${exp.map(e => `
          <span><i style="background:${COLOR_VAR(e.color)}"></i>${esc(e.name)} ${money(e.sum, { compact: true })}</span>`).join('')}
        </div>` : ''}` : ''}
        <div class="proj-actions">
          <button class="proj-btn" data-projadd="${pr.id}">${icon('plus')}Операция</button>
          <button class="proj-btn" data-projtx="${pr.id}">${icon('swap')}Все операции</button>
          <button class="proj-btn icon-only" data-editproj="${pr.id}" aria-label="Настроить проект">${icon('pencil')}</button>
        </div>
      </div>
    </div>`;
  }).join('');

  html += `
    <div class="section stagger">
      <div class="list">
        <div class="row tappable" data-newproj="1">
          <div class="row-ic" style="background:var(--blue)">${icon('plus')}</div>
          <div class="row-body"><div class="row-title" style="color:var(--blue)">Новый проект</div></div>
        </div>
      </div>
    </div>`;

  $('projList').innerHTML = html;
  paintIcons();
}

/* Мини-график прибыли: столбики вверх/вниз от нуля */
function sparkline(vals) {
  if (!vals.length || !vals.some(v => v)) return '';
  const W = 320, H = 34, n = vals.length;
  const max = Math.max(1, ...vals.map(Math.abs));
  const mid = H / 2, bw = W / n;
  const bars = vals.map((v, i) => {
    const h = Math.max(v ? 1.5 : 0, Math.abs(v) / max * (mid - 1));
    const y = v >= 0 ? mid - h : mid;
    return `<rect x="${(i * bw + bw * .18).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${h.toFixed(1)}" rx="1.2"
      fill="${v >= 0 ? 'var(--green)' : 'var(--red)'}" opacity="${v ? .85 : 0}"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="spark">
    <line x1="0" x2="${W}" y1="${mid}" y2="${mid}" stroke="var(--sep)" stroke-width="1"/>${bars}</svg>`;
}

/* ══════════════════════════════════════════════════════════
   ШИТ: ИТОГИ ДНЯ
   По каждому проекту: заработал + расходы по категориям с пометкой daily.
   Сохранение заменяет прошлые итоги за эту дату (tx.daily === дата).
   ══════════════════════════════════════════════════════════ */
const DAY = { date: null, cur: 'USD' };
let dayCurSeg = null;

const dayFields = () => [
  ...S.groups.filter(g => g.kind === 'biz' && g.daily && g.type === 'income'),
  ...S.groups.filter(g => g.kind === 'biz' && g.daily && g.type === 'expense')
];
const dayFilled = date => S.tx.some(t => t.daily === date);

function openDay(date = today()) {
  DAY.date = date;
  $('dayDate').value = date;
  dayLoad();
  openSheet('sheetDay');
}

/* Заполнить поля из уже сохранённых итогов за дату */
function dayLoad() {
  const existing = S.tx.filter(t => t.daily === DAY.date);
  const curs = [...new Set(existing.map(t => t.cur || 'USD'))];
  DAY.cur = curs.length === 1 ? curs[0] : 'USD';
  if (dayCurSeg) dayCurSeg.set(DAY.cur);

  const fields = dayFields();
  $('dayProjects').innerHTML = activeProjects().map(p => `
    <div class="day-card" data-dproj="${p.id}">
      <div class="day-card-hdr">
        <span class="row-ic" style="background:${COLOR_VAR(p.color)};width:26px;height:26px;border-radius:7px">${icon(p.icon)}</span>
        <span class="day-card-n">${esc(p.name)}</span>
        <span class="day-card-net" id="dnet_${p.id}"></span>
      </div>
      <div class="day-grid">
        ${fields.map(g => {
          const val = existing.filter(t => t.projectId === p.id && t.groupId === g.id)
            .reduce((a, t) => a + (curs.length === 1 ? (t.orig ?? t.amount) : t.amount), 0);
          return `
          <label class="day-f${g.type === 'income' ? ' inc' : ''}">
            <span>${g.type === 'income' ? 'Заработал' : esc(g.name)}</span>
            <input type="text" inputmode="decimal" autocomplete="off" placeholder="0"
              data-dp="${p.id}" data-dg="${g.id}" value="${val ? String(Math.round(val * 100) / 100).replace('.', ',') : ''}">
          </label>`;
        }).join('')}
      </div>
    </div>`).join('');

  $('dayHint').textContent = existing.length
    ? 'За этот день итоги уже есть — при сохранении они заменятся.'
    : 'Можно складывать: 120+35. Пустые поля не сохраняются.';
  dayRecalc();
  paintIcons();
}

function dayRecalc() {
  const sym = CURS[DAY.cur].sym;
  let total = 0, bad = false;
  activeProjects().forEach(p => {
    let net = 0;
    $$(`#dayProjects input[data-dp="${p.id}"]`).forEach(inp => {
      const v = parseAmount(inp.value);
      inp.classList.toggle('bad', isNaN(v));
      if (isNaN(v)) { bad = true; return; }
      net += groupById(inp.dataset.dg)?.type === 'income' ? v : -v;
    });
    total += net;
    const el = $('dnet_' + p.id);
    if (el) {
      el.textContent = net ? `${net > 0 ? '+' : '−'}${Math.abs(Math.round(net * 100) / 100).toLocaleString('ru-RU')} ${sym}` : '';
      el.style.color = net > 0 ? 'var(--green)' : 'var(--red)';
    }
  });
  $('daySave').classList.toggle('dim', bad);
  $('dayTotal').textContent = total
    ? `Итого за день: ${total > 0 ? '+' : '−'}${Math.abs(Math.round(total * 100) / 100).toLocaleString('ru-RU')} ${sym}`
    : '';
}

let dayBusy = false;
async function daySubmit() {
  if (dayBusy) return;
  const date = $('dayDate').value || today();
  const rows = [];
  for (const inp of $$('#dayProjects input[data-dp]')) {
    const v = parseAmount(inp.value);
    if (isNaN(v)) { haptic('error'); Audio_.error(); toast('Проверьте сумму', 'close', 'var(--red)'); inp.focus(); return; }
    if (v > 0) rows.push({ projectId: inp.dataset.dp, groupId: inp.dataset.dg, orig: v });
  }
  dayBusy = true;
  $('daySave').textContent = '…';
  const conv = await convert(1, DAY.cur, date);   /* курс на дату, один запрос */
  dayBusy = false;
  $('daySave').textContent = 'Готово';

  S.tx = S.tx.filter(t => t.daily !== date);
  rows.forEach(r => {
    const g = groupById(r.groupId);
    addTx({
      type: g.type, orig: r.orig, cur: DAY.cur, amount: r.orig * conv.amount,
      projectId: r.projectId, groupId: r.groupId, date, daily: date, rq: conv.approx ? 1 : 0
    });
  });
  save();

  const net = rows.reduce((a, r) => a + (groupById(r.groupId).type === 'income' ? 1 : -1) * r.orig * conv.amount, 0);
  haptic('success'); Audio_.save();
  closeSheet('sheetDay');
  toast(rows.length ? `${dateLabel(date)}: ${money(net, { sign: true })}` : 'Итоги за день очищены',
        'calendarCheck', net >= 0 ? 'var(--green)' : 'var(--red)');
  if (conv.approx) toast('Нет связи с НБГ — курс уточнится позже', 'clock', 'var(--orange)');
  render();
}

/* ══════════════════════════════════════════════════════════
   ШИТ: ПРОЕКТ
   ══════════════════════════════════════════════════════════ */
const PRJ = { id: null, icon: 'briefcase', color: 'blue' };
const PROJ_ICONS = ['dice', 'globe', 'sms', 'shield', 'phone', 'wand', 'briefcase', 'bolt', 'game', 'server',
                    'cloud', 'users', 'megaphone', 'card', 'cart', 'star', 'chart', 'laptop'];

function openProject(id = null) {
  const p = id ? projById(id) : null;
  PRJ.id = id;
  PRJ.icon = p ? p.icon : 'briefcase';
  PRJ.color = p ? p.color : 'blue';
  $('prjTitle').textContent = p ? 'Проект' : 'Новый проект';
  $('prjName').value = p ? p.name : '';
  $('prjDeleteWrap').hidden = !p;
  prjRefresh();
  openSheet('sheetProj');
  if (!p) setTimeout(() => $('prjName').focus(), 420);
}

function prjRefresh() {
  $('prjIcons').innerHTML = PROJ_ICONS.map(k => `
    <button class="pick${k === PRJ.icon ? ' on' : ''}" data-picon="${k}" aria-label="${k}"
      ${k === PRJ.icon ? `style="background:${COLOR_VAR(PRJ.color)}"` : ''}>${icon(k)}</button>`).join('');
  $('prjColors').innerHTML = PALETTE.map(c => `
    <button class="pick color${c.key === PRJ.color ? ' on' : ''}" data-pcolor="${c.key}"
      aria-label="${c.key}" style="background:${c.v}"></button>`).join('');
  $('prjSave').classList.toggle('dim', !$('prjName').value.trim());
  paintIcons();
}

function prjSubmit() {
  const name = $('prjName').value.trim();
  if (!name) { haptic('error'); Audio_.error(); toast('Введите название', 'close', 'var(--red)'); return; }
  saveProject({ name, icon: PRJ.icon, color: PRJ.color }, PRJ.id);
  haptic('success'); Audio_.save();
  closeSheet('sheetProj');
  toast(PRJ.id ? 'Проект обновлён' : 'Проект создан', 'check', 'var(--green)');
  render();
}

async function prjDelete() {
  const p = projById(PRJ.id);
  const n = S.tx.filter(t => t.projectId === PRJ.id).length;
  const ok = await confirmBox('Удалить проект?',
    `«${p ? p.name : ''}» и ${n} ${plural(n, 'операция', 'операции', 'операций')} по нему будут удалены.`);
  if (!ok) return;
  removeProject(PRJ.id);
  haptic('heavy'); Audio_.del();
  closeSheet('sheetProj');
  toast('Проект удалён', 'trash', 'var(--red)');
  render();
}
