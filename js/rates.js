/* ============================================================
   rates.js — валюты и курсы Нацбанка Грузии (НБГ)
   Итоги считаются в $. Операция хранит исходную сумму (orig, cur)
   и пересчёт в $ (amount) по курсу НБГ на свою дату.
   ============================================================ */

const CURS = {
  USD: { sym: '$', name: 'Доллары' },
  GEL: { sym: '₾', name: 'Лари' },
  RUB: { sym: '₽', name: 'Рубли' }
};
const CUR_ORDER = ['USD', 'GEL', 'RUB'];

/* Запасной курс, пока НБГ не ответил (лари за 1 единицу) */
const RATE_FALLBACK = { USD: 2.7, RUB: 0.031 };

const NBG_URL = 'https://nbg.gov.ge/gw/api/ct/monetarypolicy/currencies/en/json/?date=';
const rateInflight = new Map();

/* Курс на дату: { USD, RUB } — лари за 1 $ и за 1 ₽. Кэш в S.rates. */
function fetchRate(date) {
  const d = date > today() ? today() : date;
  if (S.rates[d]) return Promise.resolve(S.rates[d]);
  if (rateInflight.has(d)) return rateInflight.get(d);
  const p = (async () => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    try {
      const res = await fetch(NBG_URL + d, { signal: ctl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const list = data?.[0]?.currencies || [];
      const get = code => {
        const c = list.find(x => x.code === code);
        return c && c.rate > 0 ? c.rate / (c.quantity || 1) : null;
      };
      const r = { USD: get('USD'), RUB: get('RUB') };
      if (!r.USD || !r.RUB) throw new Error('нет курса');
      S.rates[d] = r;
      save();
      return r;
    } finally {
      clearTimeout(timer);
      rateInflight.delete(d);
    }
  })();
  rateInflight.set(d, p);
  return p;
}

/* Самый свежий известный курс — если сети нет */
function lastKnownRate() {
  const keys = Object.keys(S.rates).sort();
  return keys.length ? S.rates[keys[keys.length - 1]] : RATE_FALLBACK;
}

/* Лари за 1 единицу валюты */
const gelPer = (cur, r) => (cur === 'GEL' ? 1 : r[cur]);

function toUSD(orig, cur, r) {
  if (cur === 'USD') return orig;
  return (orig * gelPer(cur, r)) / r.USD;
}

/* Пересчитать сумму в $ на дату. approx = курс не с даты операции */
async function convert(orig, cur, date) {
  if (cur === 'USD') return { amount: orig, approx: false };
  try {
    const r = await fetchRate(date);
    return { amount: toUSD(orig, cur, r), approx: false };
  } catch {
    return { amount: toUSD(orig, cur, lastKnownRate()), approx: true };
  }
}

/* Дотянуть курсы для операций, сохранённых без сети (rq = 1) */
async function fixPendingRates() {
  const pend = S.tx.filter(t => t.rq && t.cur !== 'USD');
  if (!pend.length) return 0;
  let fixed = 0;
  for (const date of [...new Set(pend.map(t => t.date))]) {
    let r;
    try { r = await fetchRate(date); } catch { return fixed; }
    pend.filter(t => t.date === date).forEach(t => {
      t.amount = Math.round(toUSD(t.orig, t.cur, r) * 100) / 100;
      delete t.rq; fixed++;
    });
  }
  if (fixed) save();
  return fixed;
}

/* Сумма в исходной валюте: «24,50 ₾» */
function moneyIn(n, cur) {
  const v = Math.abs(n);
  const body = v.toLocaleString('ru-RU', {
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2
  });
  return `${n < 0 ? '−' : ''}${body} ${CURS[cur]?.sym || cur}`;
}

/* «Ввод»: «120+35,5» → 155.5. Пустая строка → 0, мусор → NaN */
function parseAmount(s) {
  const str = String(s || '').replace(/\s| /g, '').replace(/,/g, '.');
  if (!str) return 0;
  if (!/^[0-9.+]+$/.test(str)) return NaN;
  return str.split('+').filter(Boolean).reduce((a, x) => a + Number(x), 0);
}
