/* ============================================================
   charts.js — SVG-графики без библиотек
   ============================================================ */

(function injectChartCSS() {
  const css = `
  @keyframes barGrow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
  @keyframes dashIn  { from { stroke-dashoffset: var(--len); } to { stroke-dashoffset: 0; } }
  @keyframes fadeIn  { from { opacity: 0; } to { opacity: 1; } }
  .bar-rect { transform-box: fill-box; transform-origin: bottom;
              animation: barGrow .55s cubic-bezier(.32,.72,0,1) both; }
  .donut-seg { transition: opacity .2s; }
  .donut-seg.dim { opacity: .35; }
  .line-path { animation: dashIn 1s cubic-bezier(.32,.72,0,1) both; }
  .line-area { animation: fadeIn .8s .2s both; }
  @media (prefers-reduced-motion: reduce) {
    .bar-rect, .line-path, .line-area { animation: none !important; }
  }`;
  const el = document.createElement('style');
  el.textContent = css;
  document.head.appendChild(el);
})();

const CH_W = 340;

const chartEmpty = (text = 'Пока нет данных') =>
  `<div style="padding:26px 8px;text-align:center;color:var(--label-3);font-size:.84rem">${esc(text)}</div>`;

/* ------------------------------------------------------------
   Столбчатый график: доходы/расходы по периодам
   data: [{ key, label, income, expense }]
   ------------------------------------------------------------ */
function chartBars(data, opts = {}) {
  const { height = 148, showIncome = true, showExpense = true } = opts;
  if (!data.length) return chartEmpty();

  const max = Math.max(
    ...data.map(d => Math.max(showIncome ? d.income : 0, showExpense ? d.expense : 0)), 1
  );
  if (max <= 1 && !data.some(d => d.income || d.expense)) return chartEmpty();

  const padB = 18, padT = 6;
  const plotH = height - padB - padT;
  const gw = CH_W / data.length;
  const both = showIncome && showExpense;
  const bw = Math.max(3, Math.min(11, gw * (both ? 0.32 : 0.55)));
  const gap = both ? 2 : 0;
  const tdy = today();

  let bars = '', labels = '';
  const step = Math.max(1, Math.ceil(data.length / 7));

  data.forEach((d, i) => {
    const cx = gw * i + gw / 2;
    const isToday = d.key === tdy;
    const mk = (val, color, xoff) => {
      if (!val) return '';
      const h = Math.max(2, (val / max) * plotH);
      const x = cx + xoff - bw / 2;
      const y = padT + plotH - h;
      return `<rect class="bar-rect" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}"
        height="${h.toFixed(1)}" rx="${Math.min(2.5, bw / 2).toFixed(1)}" fill="${color}"
        opacity="${isToday ? 1 : .92}" style="animation-delay:${Math.min(i * 22, 400)}ms"><title>${esc(d.label)}: ${money(val)}</title></rect>`;
    };
    if (showExpense) bars += mk(d.expense, 'var(--red)', both ? (bw / 2 + gap / 2) : 0);
    if (showIncome)  bars += mk(d.income,  'var(--green)', both ? -(bw / 2 + gap / 2) : 0);

    if (i % step === 0 || i === data.length - 1) {
      labels += `<text class="axis-lbl" x="${cx.toFixed(1)}" y="${height - 4}" text-anchor="middle"
        ${isToday ? 'style="fill:var(--blue);font-weight:700"' : ''}>${esc(d.label)}</text>`;
    }
  });

  const grid = [0, .5, 1].map(f => {
    const y = padT + plotH - plotH * f;
    return `<line class="grid-line" x1="0" y1="${y.toFixed(1)}" x2="${CH_W}" y2="${y.toFixed(1)}"/>`;
  }).join('');

  return `<svg class="chart-svg" viewBox="0 0 ${CH_W} ${height}" role="img"
    aria-label="График доходов и расходов, максимум ${money(max)}">
    ${grid}${bars}${labels}</svg>`;
}

/* ------------------------------------------------------------
   Кольцевая диаграмма
   items: [{ name, sum, share, color }]
   ------------------------------------------------------------ */
function chartDonut(items, centerTop, centerBottom) {
  if (!items.length) return chartEmpty('Нет расходов за период');

  const size = 168, cx = size / 2, cy = size / 2, r = 62, sw = 22;
  const C = 2 * Math.PI * r;
  const GAP = items.length > 1 ? 2.5 : 0;

  let off = 0, segs = '';
  items.forEach((it, i) => {
    const len = Math.max(0, it.share * C - GAP);
    segs += `<circle class="donut-seg" cx="${cx}" cy="${cy}" r="${r}" fill="none"
      stroke="${COLOR_VAR(it.color)}" stroke-width="${sw}" stroke-linecap="round"
      stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}"
      stroke-dashoffset="${(-off).toFixed(2)}"
      style="animation:fadeIn .5s ${i * 60}ms both"><title>${esc(it.name)}: ${money(it.sum)} (${(it.share * 100).toFixed(0)}%)</title></circle>`;
    off += it.share * C;
  });

  return `<svg class="chart-svg" viewBox="0 0 ${size} ${size}" style="max-width:200px;margin:0 auto"
    role="img" aria-label="Распределение по группам">
    <g transform="rotate(-90 ${cx} ${cy})">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--fill)" stroke-width="${sw}"/>
      ${segs}
    </g>
    <text x="${cx}" y="${cy - 4}" text-anchor="middle"
      style="font-size:19px;font-weight:700;fill:var(--label);letter-spacing:-.5px">${esc(centerTop)}</text>
    <text x="${cx}" y="${cy + 15}" text-anchor="middle"
      style="font-size:10.5px;fill:var(--label-2)">${esc(centerBottom)}</text>
  </svg>`;
}

/* ------------------------------------------------------------
   Линия накопленного баланса
   data: [{ key, label, net }]
   ------------------------------------------------------------ */
function chartLine(data) {
  if (data.length < 2) return chartEmpty('Нужно минимум два дня данных');

  const height = 130, padT = 10, padB = 18;
  const plotH = height - padT - padB;

  let acc = 0;
  const pts = data.map((d, i) => { acc += d.net; return { x: (CH_W / (data.length - 1)) * i, v: acc, label: d.label }; });
  const vals = pts.map(p => p.v);
  const min = Math.min(...vals, 0), max = Math.max(...vals, 0);
  const span = (max - min) || 1;
  const y = v => padT + plotH - ((v - min) / span) * plotH;

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  const zeroY = y(0);
  const area = `${line} L${CH_W} ${zeroY.toFixed(1)} L0 ${zeroY.toFixed(1)} Z`;
  const positive = acc >= 0;
  const col = positive ? 'var(--green)' : 'var(--red)';
  const last = pts[pts.length - 1];

  return `<svg class="chart-svg" viewBox="0 0 ${CH_W} ${height}" role="img"
    aria-label="Накопленный баланс, итог ${money(acc)}">
    <defs>
      <linearGradient id="lgArea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${col}" stop-opacity=".28"/>
        <stop offset="100%" stop-color="${col}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <line class="grid-line" x1="0" y1="${zeroY.toFixed(1)}" x2="${CH_W}" y2="${zeroY.toFixed(1)}" stroke-dasharray="3 3"/>
    <path class="line-area" d="${area}" fill="url(#lgArea)"/>
    <path class="line-path" d="${line}" fill="none" stroke="${col}" stroke-width="2.4"
      stroke-linecap="round" stroke-linejoin="round" pathLength="1" style="--len:1;stroke-dasharray:1"/>
    <circle cx="${last.x.toFixed(1)}" cy="${y(last.v).toFixed(1)}" r="4" fill="${col}"
      stroke="var(--card)" stroke-width="2.5" style="animation:fadeIn .4s .9s both"/>
    <text class="axis-lbl" x="0" y="${height - 4}" text-anchor="start">${esc(data[0].label)}</text>
    <text class="axis-lbl" x="${CH_W}" y="${height - 4}" text-anchor="end">${esc(data[data.length - 1].label)}</text>
  </svg>`;
}

/* ------------------------------------------------------------
   Сравнение доход/расход — горизонтальные полосы
   ------------------------------------------------------------ */
function chartCompare(income, expense) {
  const max = Math.max(income, expense, 1);
  const bar = (label, val, color) => {
    const w = (val / max) * 100;
    return `
    <div style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;font-size:.82rem;margin-bottom:5px">
        <span style="color:var(--label-2)">${label}</span>
        <span style="font-weight:600;color:${color};font-variant-numeric:tabular-nums">${money(val)}</span>
      </div>
      <div class="rank-track" style="height:9px">
        <div class="rank-fill" style="width:${w.toFixed(1)}%;background:${color}"></div>
      </div>
    </div>`;
  };
  return bar('Доходы', income, 'var(--green)') + bar('Расходы', expense, 'var(--red)');
}
