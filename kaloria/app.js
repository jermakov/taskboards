import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const VERSION = '1.1.0';
const ZXING = 'https://cdn.jsdelivr.net/npm/@zxing/browser@0.1/+esm';
const OFF = 'https://world.openfoodfacts.org';

const $app = document.getElementById('app');
const $sheet = document.getElementById('sheet');
const configured = SUPABASE_URL.startsWith('https://') && !SUPABASE_ANON_KEY.includes('PASTE');
const sb = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

/* ================= helpers ================= */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('ru-RU');
const r1 = (n) => { const v = Math.round((Number(n) || 0) * 10) / 10; return String(v).replace('.', ','); };
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
const $ = (sel, root = document) => root.querySelector(sel);

const MEALS = {
  breakfast: { name: 'Завтрак', short: 'Завтрак', to: 'в завтрак', l: 'З', bg: 'rgba(255,149,0,.16)', ink: '#C46A00' },
  lunch:     { name: 'Обед', short: 'Обед', to: 'в обед', l: 'О', bg: 'rgba(52,199,89,.16)', ink: '#1F9D49' },
  dinner:    { name: 'Ужин', short: 'Ужин', to: 'в ужин', l: 'У', bg: 'rgba(0,122,255,.14)', ink: '#2F6FE0' },
  snack:     { name: 'Перекусы', short: 'Перекус', to: 'в перекусы', l: 'П', bg: 'rgba(175,82,222,.16)', ink: '#9B4DCA' },
};
const guessMeal = () => { const h = new Date().getHours(); return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 21 ? 'dinner' : 'snack'; };

const I = {
  left: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  right: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
  plusW: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  plusC: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 8v8M8 12h8"/></svg>',
  minus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="color:var(--text2)"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  barcode: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>',
  star: (on) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>`,
  flame: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 3s0-4 0-7z"/></svg>',
  steps: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4c-2 0-3 2-3 5s1 5 3 5 2-2 2-5-1-5-2-5zM15 10c-2 0-2 2-2 5s1 5 3 5 2-2 2-5-1-5-3-5z"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  spark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
  today: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  stats: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/></svg>',
  weight: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 10a5 5 0 0 1 8 0l-3 3"/></svg>',
  user: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
};

let toastTimer;
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
  document.body.appendChild(t);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 2200);
}
function fail(err) { console.error(err); toast(err?.message ? `Ошибка: ${err.message}` : 'Что-то пошло не так'); }

/* ================= state ================= */
const S = {
  user: null, settings: null, tab: 'today', day: dayKey(), followToday: true,
  entries: [], activity: null, stack: [], stats: { range: 7 }, weights: [], token: null,
};

/* ================= data ================= */
async function loadSettings() {
  let { data, error } = await sb.from('kaloria_settings').select('*').maybeSingle();
  if (error) throw error;
  if (!data) {
    ({ data, error } = await sb.from('kaloria_settings').insert({ user_id: S.user.id }).select().single());
    if (error) throw error;
  }
  S.settings = data;
}
async function loadDay() {
  const [e, a] = await Promise.all([
    sb.from('kaloria_entries').select('*').eq('day', S.day).order('created_at'),
    sb.from('kaloria_activity').select('*').eq('day', S.day).maybeSingle(),
  ]);
  if (e.error) throw e.error;
  S.entries = e.data; S.activity = a.data || null;
  if (S.day === dayKey()) {
    const [f, lm] = await Promise.all([
      sb.from('kaloria_fasts').select('*').is('ended_at', null).maybeSingle(),
      sb.from('kaloria_entries').select('created_at').gte('day', addDays(dayKey(), -1)).order('created_at', { ascending: false }).limit(1),
    ]);
    S.fast = f.data || null;
    S.lastMeal = lm.data?.[0] ? new Date(lm.data[0].created_at).getTime() : null;
  }
}
function budget() {
  const s = S.settings;
  const raw = Number(S.activity?.active_kcal) || 0;
  const act = Math.round(raw * s.activity_pct / 100);
  const sum = (k) => S.entries.reduce((t, e) => t + Number(e[k]), 0);
  const eaten = sum('kcal');
  return { limit: s.kcal_limit, raw, act, eaten, p: sum('protein'), f: sum('fat'), c: sum('carbs'), remaining: s.kcal_limit + act - eaten };
}
const per = (food, grams) => ({
  kcal: food.kcal * grams / 100, protein: food.protein * grams / 100, fat: food.fat * grams / 100, carbs: food.carbs * grams / 100,
});
const defaultGrams = (f) => Number(f._lastGrams || f.serving_g || 100);

async function addEntry(food, grams, meal) {
  const v = per(food, grams);
  const { error } = await sb.from('kaloria_entries').insert({
    user_id: S.user.id, day: S.day, meal, food_id: food.id ?? null, name: food.name, grams,
    kcal: round1(v.kcal), protein: round1(v.protein), fat: round1(v.fat), carbs: round1(v.carbs),
  });
  if (error) throw error;
  await loadDay();
  return v.kcal;
}
const round1 = (n) => Math.round(n * 10) / 10;

/* ================= Open Food Facts ================= */
function parseOff(p, code) {
  const n = p.nutriments || {};
  let kcal = n['energy-kcal_100g'];
  if (kcal == null && n.energy_100g != null) kcal = n.energy_100g / 4.184;
  const name = p.product_name_ru || p.product_name_lv || p.product_name || p.product_name_en;
  if (kcal == null || !name) return null;
  return {
    name: name.trim(), brand: (p.brands || '').split(',')[0].trim() || null, barcode: code || p.code || null,
    kcal: round1(kcal), protein: round1(n.proteins_100g || 0), fat: round1(n.fat_100g || 0), carbs: round1(n.carbohydrates_100g || 0),
    serving_g: Number(p.serving_quantity) > 0 ? Number(p.serving_quantity) : null, serving_label: null, source: 'off',
  };
}
async function offByBarcode(code) {
  const fields = 'code,product_name,product_name_ru,product_name_lv,product_name_en,brands,nutriments,serving_quantity';
  const r = await fetch(`${OFF}/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`);
  if (!r.ok) return null;
  const j = await r.json();
  return j.status === 1 ? parseOff(j.product, code) : null;
}
async function offSearch(q) {
  const fields = 'code,product_name,product_name_ru,product_name_lv,product_name_en,brands,nutriments,serving_quantity';
  const r = await fetch(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=25&fields=${fields}`);
  if (!r.ok) throw new Error('Open Food Facts не отвечает');
  const j = await r.json();
  return (j.products || []).map((p) => parseOff(p, p.code)).filter(Boolean);
}
async function cacheFood(f) {
  if (f.barcode) {
    const { data } = await sb.from('kaloria_foods').select('*').eq('owner', S.user.id).eq('barcode', f.barcode).maybeSingle();
    if (data) return data;
  }
  const { data, error } = await sb.from('kaloria_foods').insert({ ...f, owner: S.user.id }).select().single();
  if (error) throw error;
  return data;
}

/* ================= fasting ================= */
const PROTOCOLS = [[14, '14:10'], [16, '16:8'], [18, '18:6'], [20, '20:4'], [23, '23:1']];
const protoName = (h) => (PROTOCOLS.find((p) => p[0] === h) || [h, `${h}:${24 - h}`])[1];
const hm = (ms) => { const m = Math.max(0, Math.floor(ms / 60000)); return `${Math.floor(m / 60)}:${pad(m % 60)}`; };
const dur = (ms) => { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h} ч ${pad(m % 60)} мин` : `${m} мин`; };
const clock = (ts) => new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const whenStr = (ts) => { const k = dayKey(new Date(ts)); return (k === dayKey() ? '' : k === addDays(dayKey(), -1) ? 'вчера ' : parseDay(k).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) + ' ') + clock(ts); };
function fastState() {
  const c = S.fast; if (!c) return null;
  const start = new Date(c.started_at).getTime(), el = Date.now() - start, tgt = c.target_h * 3600e3;
  return { start, el, tgt, pct: Math.min(1, el / tgt), endAt: start + tgt, done: el >= tgt, target: c.target_h };
}
function fastSub(f) { return f.done ? `Цель ${f.target} ч достигнута · +${dur(f.el - f.tgt)}` : `Осталось ${dur(f.tgt - f.el)} · окончание в ${clock(f.endAt)}`; }
function tickFast() {
  const f = fastState(); if (!f) return;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('fEl', hm(f.el)); set('fSub', fastSub(f)); set('fsEl', hm(f.el)); set('fsLbl', f.done ? 'цель достигнута' : `из ${f.target} ч`);
  const bar = document.getElementById('fBar'); if (bar) bar.style.width = (f.pct * 100).toFixed(1) + '%';
  const arc = document.getElementById('fsArc'); if (arc) arc.setAttribute('stroke-dasharray', `${(f.pct * 2 * Math.PI * 92).toFixed(1)} 1000`);
}
setInterval(tickFast, 20000);
function fastCard() {
  if (S.day !== dayKey()) return '';
  const f = fastState(), target = S.settings.fast_target || 16, lm = S.lastMeal;
  if (f) return `<button class="card fast" data-act="fasting" aria-label="Голодание: открыть таймер">
      <span class="fh"><span class="k" style="color:var(--indigo)">${I.moon}Голодание · ${protoName(f.target)}</span><span class="s">с ${whenStr(f.start)}</span></span>
      <span class="fbig num" id="fEl">${hm(f.el)}</span>
      <span class="bar"><i id="fBar" style="width:${(f.pct * 100).toFixed(1)}%;background:${f.done ? 'var(--green)' : 'var(--indigo)'}"></i></span>
      <span class="s" id="fSub">${fastSub(f)}</span></button>`;
  return `<button class="card fast" data-act="fasting" aria-label="Голодание: открыть">
      <span class="fh"><span class="k" style="color:var(--indigo)">${I.moon}Голодание · ${protoName(target)}</span><span class="fgo">Начать</span></span>
      <span class="s">Окно питания открыто${lm ? ` · последний приём пищи в ${clock(lm)}` : ''}</span></button>`;
}
async function startFast(ts) {
  const { data, error } = await sb.from('kaloria_fasts').insert({ user_id: S.user.id, started_at: new Date(ts).toISOString(), target_h: S.settings.fast_target || 16 }).select().single();
  if (error) throw error;
  S.fast = data;
}
async function endFast() {
  const f = fastState(); if (!f) return 0;
  const ms = Date.now() - f.start;
  const r = ms < 60000 ? await sb.from('kaloria_fasts').delete().eq('id', S.fast.id)
    : await sb.from('kaloria_fasts').update({ ended_at: new Date().toISOString() }).eq('id', S.fast.id);
  if (r.error) throw r.error;
  S.fast = null; return ms;
}
async function loadFastHistory() {
  const { data } = await sb.from('kaloria_fasts').select('*').not('ended_at', 'is', null).order('started_at', { ascending: false }).limit(30);
  S.fastHist = (data || []).map((x) => ({ start: new Date(x.started_at).getTime(), end: new Date(x.ended_at).getTime(), target: x.target_h }));
}
function sheetFasting() {
  const f = fastState(), target = S.settings.fast_target || 16, lm = S.lastMeal, C = 2 * Math.PI * 92;
  const chips = PROTOCOLS.map(([h, l]) => `<button class="chip ${target === h ? 'on' : ''}" data-act="proto" data-h="${h}">${l}</button>`).join('');
  const toLocal = (ts) => { const d = new Date(ts); return `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const H = S.fastHist || [], hist = H.slice(0, 7), week = H.filter((x) => x.end >= Date.now() - 7 * 864e5);
  const ok = week.filter((x) => x.end - x.start >= x.target * 3600e3).length;
  const avg = week.length ? week.reduce((t, x) => t + (x.end - x.start), 0) / week.length : 0;
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="close">Закрыть</button><div class="ttl">Голодание</div><span></span></div>
    <section class="card" style="display:flex;flex-direction:column;align-items:center;gap:10px">
      <div class="ring" style="width:220px;height:220px"><svg width="220" height="220" viewBox="0 0 220 220" role="img" aria-label="Прогресс голодания">
        <circle cx="110" cy="110" r="92" fill="none" stroke="var(--fill2)" stroke-width="18"/>
        <circle id="fsArc" cx="110" cy="110" r="92" fill="none" stroke="${f?.done ? 'var(--green)' : 'var(--indigo)'}" stroke-width="18" stroke-linecap="round" stroke-dasharray="${f ? (f.pct * C).toFixed(1) : 0} 1000" transform="rotate(-90 110 110)"/></svg>
        <div class="c"><span class="big num" id="fsEl" style="font-size:44px">${f ? hm(f.el) : '0:00'}</span><span class="lbl" id="fsLbl">${f ? (f.done ? 'цель достигнута' : `из ${f.target} ч`) : `цель ${target} ч`}</span></div></div>
      ${f ? `<span class="muted" style="font-size:15px">Окончание в ${clock(f.endAt)}${dayKey(new Date(f.endAt)) !== dayKey() ? ' завтра' : ''}</span>` : ''}
    </section>
    ${f ? `<div class="list form"><div class="row"><label for="fStart">Начало</label><input id="fStart" type="datetime-local" data-ch="fstart" value="${toLocal(f.start)}" max="${toLocal(Date.now())}"></div></div>` : ''}
    <div class="caption">Схема${f ? ' — для следующего голодания' : ''}</div>
    <div class="chips" style="margin-top:0">${chips}</div>
    ${f ? `<button class="primary" data-act="fastend">Закончить голодание</button><button class="link red" data-act="fastcancel" style="align-self:center">Отменить без сохранения</button>`
        : `<button class="primary" data-act="faststart">Начать сейчас</button>${lm ? `<button class="secondary" data-act="faststart" data-at="${lm}">Начать с последнего приёма пищи · ${clock(lm)}</button>` : ''}`}
    ${hist.length ? `<div class="caption">История</div>
      <p class="foot" style="margin:0">За 7 дней: ${ok} из ${week.length} до цели · в среднем ${dur(avg)}</p>
      <div class="list">${hist.map((x) => { const okx = x.end - x.start >= x.target * 3600e3; return `<div class="row"><span class="grow"><span class="t">${new Date(x.end).toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' })}</span><span class="s">${clock(x.start)} → ${clock(x.end)} · ${protoName(x.target)}</span></span><span class="num" style="color:${okx ? 'var(--green)' : 'var(--text2)'}">${dur(x.end - x.start)}</span></div>`; }).join('')}</div>` : ''}
    <p class="foot">Вода, чай и чёрный кофе без сахара голодание не прерывают. Если записываешь еду во время голодания, Kaloria спросит: начать заново, закончить или не прерывать.</p>
  </div>`;
}
function askFast(food, kcal) {
  const f = fastState();
  return new Promise((resolve) => {
    const box = document.createElement('div');
    box.className = 'ask';
    box.innerHTML = `<div class="askbg" data-ask="cancel"></div>
      <div class="askpanel" role="alertdialog" aria-modal="true" aria-labelledby="askT">
        <div class="askgroup">
          <div class="askhead"><b id="askT">Идёт голодание · ${hm(f.el)} из ${f.target} ч</b><span>${esc(food)} · ${fmt(kcal)} ккал. Что сделать с голоданием?</span></div>
          <button data-ask="restart">Прервать и начать заново</button>
          <button data-ask="end">Закончить — открыть окно питания</button>
          <button data-ask="keep">Не прерывать — записываю задним числом</button>
        </div>
        <div class="askgroup"><button data-ask="cancel" class="b">Отмена</button></div>
      </div>`;
    const done = (v) => { box.remove(); resolve(v); };
    box.addEventListener('click', (ev) => { const b = ev.target.closest('[data-ask]'); if (b) { ev.stopPropagation(); ev.preventDefault(); done(b.dataset.ask); } });
    document.body.appendChild(box);
    box.querySelector('[data-ask="restart"]').focus();
  });
}
async function addWithFast(food, grams, meal) {
  let choice = 'none';
  if (S.day === dayKey() && fastState()) { choice = await askFast(food.name, per(food, grams).kcal); if (choice === 'cancel') return null; }
  const k = await addEntry(food, grams, meal);
  let note = '';
  if (choice === 'restart') { const ms = await endFast(); await startFast(Date.now()); note = ` · голодание заново (было ${dur(ms)})`; }
  else if (choice === 'end') { const ms = await endFast(); note = ` · голодание закончено: ${dur(ms)}`; }
  return { k, note };
}

/* ================= missed calories ================= */
const MEAL_HOUR = { breakfast: [8, 30], lunch: [13, 30], snack: [16, 30], dinner: [19, 30] };
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };
function sheetMissed(sh) {
  if (sh.stage === 'result') return sheetMissedResult(sh);
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="close">Отмена</button><div class="ttl">Пропущенные калории<small>${dayTitle()}</small></div><span></span></div>
    <p class="foot" style="margin:0">Опиши, что ел. Количество — как помнишь: штуки, тарелки, ложки. Граммы и калории Kaloria оценит по средним значениям.</p>
    <div class="card" style="padding:12px">
      <label class="sr" for="mText">Что ты ел</label>
      <textarea id="mText" class="mtext" data-in="mtext" placeholder="Например: на завтрак два круассана и капучино, на обед тарелка борща со сметаной и кусок хлеба, на ужин макароны с сыром">${esc(sh.text || '')}</textarea>
      <div class="mrow"><span style="font-size:13px;color:var(--text2)">Чтобы надиктовать, нажми микрофон на клавиатуре iPhone.</span></div>
    </div>
    <div id="mErr"></div>
  </div>
  <div class="bottom"><button class="primary" data-act="estimate">Посчитать</button></div>`;
}
function sheetMissedResult(sh) {
  const total = sh.items.reduce((t, x) => t + x.kcal * x.grams / 100, 0);
  const groups = Object.entries(MEALS).map(([k, m]) => {
    const rows = sh.items.map((x, i) => ({ x, i })).filter(({ x }) => x.meal === k);
    if (!rows.length) return '';
    return `<div class="caption">${m.name}</div><div class="list">${rows.map(({ x, i }) => `<div class="row" style="align-items:flex-start;padding-right:4px">
      <span class="grow"><span class="t" style="white-space:normal">${esc(x.name)}</span><span class="s" style="white-space:normal">${esc(x.assumption || '')}</span></span>
      <span class="gedit"><label class="sr" for="mg${i}">Граммы: ${esc(x.name)}</label><input id="mg${i}" type="text" inputmode="numeric" value="${Math.round(x.grams)}" data-in="mgrams" data-i="${i}"><span>г</span></span>
      <b class="num" id="mk${i}" style="min-width:44px;text-align:right;padding-top:8px">${fmt(x.kcal * x.grams / 100)}</b>
      <button class="addq" data-act="mdel" data-i="${i}" aria-label="Убрать: ${esc(x.name)}" style="color:var(--text2)">${I.minus}</button></div>`).join('')}</div>`;
  }).join('');
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="mback" style="display:flex;align-items:center;gap:2px">${I.left}Описание</button><div class="ttl">Проверь оценку<small>${dayTitle()}</small></div><span></span></div>
    ${sh.unclear ? `<p class="foot" style="margin:0;color:var(--orange)">${esc(sh.unclear)}</p>` : ''}
    ${sh.items.length ? groups : '<div class="empty">Все позиции убраны.</div>'}
    <p class="foot">Оценка по средним рецептам и порциям, точность ±20–30%. Поправь граммы, если помнишь лучше. В дневнике такие записи помечены «≈».</p>
  </div>
  <div class="bottom"><span class="muted num" id="mTotal" style="font-size:13px;text-align:center">Итого ≈ ${fmt(total)} ккал</span>
    <button class="primary" data-act="madd" ${sh.items.length ? '' : 'disabled'}>Добавить ${sh.items.length} ${plural(sh.items.length, 'запись', 'записи', 'записей')}</button></div>`;
}

/* ================= views ================= */
function render() {
  if (!configured) return renderSetup();
  if (!S.user) return renderLogin();
  const views = { today: viewToday, stats: viewStats, weight: viewWeight, profile: viewProfile };
  $app.innerHTML = views[S.tab]() + tabbar();
}
function tabbar() {
  const t = (id, label) => `<button data-act="tab" data-tab="${id}" class="${S.tab === id ? 'on' : ''}" ${S.tab === id ? 'aria-current="page"' : ''}>${I[id === 'profile' ? 'user' : id]}<span>${label}</span></button>`;
  return `<nav class="tabbar">${t('today', 'Сегодня')}${t('stats', 'Статистика')}${t('weight', 'Вес')}${t('profile', 'Профиль')}</nav>`;
}
function renderSetup() {
  $app.innerHTML = `<div class="login"><h1>Почти готово</h1><p class="muted">Открой <b>config.js</b> и вставь URL и anon key своего проекта Supabase. Подробно — в README.</p></div>`;
}
function renderLogin() {
  $app.innerHTML = `<form class="login" data-form="login">
    <h1>Kaloria</h1><p class="muted" style="margin:0">Тот же аккаунт, что в Таски-Доски и Editorix.</p>
    <label class="sr" for="em">Email</label><input id="em" class="field" type="email" name="email" placeholder="Email" autocomplete="username" required>
    <label class="sr" for="pw">Пароль</label><input id="pw" class="field" type="password" name="password" placeholder="Пароль" autocomplete="current-password" required>
    <button class="primary" type="submit">Войти</button></form>`;
}

function dayTitle() {
  const t = dayKey();
  if (S.day === t) return 'Сегодня';
  if (S.day === addDays(t, -1)) return 'Вчера';
  return parseDay(S.day).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}
function viewToday() {
  const b = budget(), s = S.settings;
  const total = b.limit + b.act, over = b.remaining < 0;
  const C = 2 * Math.PI * 64, pct = Math.min(1, total ? b.eaten / total : 0);
  const ring = over ? 'var(--red)' : 'var(--green)';
  const bar = (v, goal, color) => `<div class="bar"><i style="width:${Math.min(100, goal ? v / goal * 100 : 0)}%;background:${color}"></i></div>`;
  const mac = (name, v, goal, color) => `<div><span class="muted">${name}</span>${bar(v, goal, color)}<b class="num">${fmt(v)} / ${goal} г</b></div>`;
  const synced = S.activity ? `Apple Health · ${new Date(S.activity.updated_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : 'Нажми — синхронизировать';
  const wd = parseDay(S.day).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  const isToday = S.day === dayKey();
  const meals = Object.entries(MEALS).map(([k, m]) => {
    const list = S.entries.filter((e) => e.meal === k);
    const kc = list.reduce((t, e) => t + Number(e.kcal), 0);
    const summary = list.length ? list.map((e) => e.name).join(', ') : 'Пока пусто';
    return `<section class="meal">
      <div class="mh"><div class="badge" style="background:${m.bg};color:${m.ink}">${m.l}</div>
        <div class="grow" style="flex:1;min-width:0"><b style="font-weight:600">${m.name}</b><span class="s" style="font-size:13px;color:var(--text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">${esc(summary)}</span></div>
        <span class="num" style="font-weight:600;font-size:15px">${list.length ? fmt(kc) : '—'}</span>
        <button class="plus" data-act="add" data-meal="${k}" aria-label="Добавить: ${m.name}"><span>${I.plusW}</span></button></div>
      ${list.map((e) => `<button class="row" data-act="edit" data-id="${e.id}"><span class="grow"><span class="t">${e.est ? '≈ ' : ''}${esc(e.name)}</span><span class="s num">${fmt(e.grams)} г${e.est ? ' · оценка' : ''}</span></span><span class="num muted">${fmt(e.kcal)}</span></button>`).join('')}
    </section>`;
  }).join('');
  return `<main class="view">
    <header class="head"><div><div class="eyebrow">${esc(wd)}</div><h1>${dayTitle()}</h1></div>
      <div class="btns"><button class="round" data-act="prev" aria-label="Предыдущий день">${I.left}</button>
      <button class="round" data-act="next" aria-label="Следующий день" ${isToday ? 'disabled' : ''}>${I.right}</button></div></header>
    <section class="card">
      <div class="summary">
        <div class="ring"><svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label="Съедено ${Math.round(pct * 100)}% бюджета">
          <circle cx="75" cy="75" r="64" fill="none" stroke="var(--green-soft)" stroke-width="16"/>
          <circle cx="75" cy="75" r="64" fill="none" stroke="${ring}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 75 75)"/></svg>
          <div class="c"><span class="big num">${fmt(Math.abs(b.remaining))}</span><span class="lbl">${over ? 'сверх нормы' : 'осталось'}</span></div></div>
        <div class="eq">
          <div><span>Лимит</span><b class="num">${fmt(b.limit)}</b></div><hr>
          <div><span>Активность · ${s.activity_pct}%</span><b class="num" style="color:var(--orange)">+ ${fmt(b.act)}</b></div><hr>
          <div><span>Съедено</span><b class="num">− ${fmt(b.eaten)}</b></div>
        </div>
      </div>
      <div class="macros">${mac('Белки', b.p, s.protein_g, 'var(--p)')}${mac('Жиры', b.f, s.fat_g, 'var(--f)')}${mac('Углеводы', b.c, s.carbs_g, 'var(--c)')}</div>
    </section>
    ${fastCard()}
    <div class="tiles">
      <button class="tile" data-act="sync" aria-label="Синхронизировать с Apple Health"><span class="k" style="color:var(--orange)">${I.flame}Активные ккал</span><span class="v num">${fmt(b.raw)}</span><span class="s">${synced}</span></button>
      <button class="tile" data-act="sync" aria-label="Синхронизировать шаги"><span class="k" style="color:var(--blue)">${I.steps}Шаги</span><span class="v num">${S.activity?.steps != null ? fmt(S.activity.steps) : '—'}</span><span class="s">Цель ${fmt(s.steps_goal)}</span></button>
    </div>
    <div class="sec"><h2>Питание</h2><span class="muted num" style="font-size:15px">${fmt(b.eaten)} ккал</span></div>
    ${meals}
    <button class="card missed" data-act="missed"><span class="k">${I.spark}Пропущенные калории</span><span class="s">Забыл записать? Опиши словами, что ел — Kaloria оценит граммы и калории.</span></button>
  </main>`;
}

/* ---------- stats ---------- */
async function loadStats() {
  const n = S.stats.range, from = addDays(dayKey(), -(n - 1));
  const [e, a] = await Promise.all([
    sb.from('kaloria_entries').select('day,kcal,protein').gte('day', from),
    sb.from('kaloria_activity').select('day,active_kcal').gte('day', from),
  ]);
  if (e.error) throw e.error;
  const days = [];
  for (let i = 0; i < n; i++) {
    const k = addDays(from, i);
    const eaten = e.data.filter((x) => x.day === k).reduce((t, x) => t + Number(x.kcal), 0);
    const protein = e.data.filter((x) => x.day === k).reduce((t, x) => t + Number(x.protein), 0);
    const act = Math.round((Number(a.data?.find((x) => x.day === k)?.active_kcal) || 0) * S.settings.activity_pct / 100);
    days.push({ k, eaten, protein, act, budget: S.settings.kcal_limit + act });
  }
  S.stats.days = days;
}
function viewStats() {
  const days = S.stats.days;
  const seg = `<div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))"><button data-act="range" data-n="7" class="${S.stats.range === 7 ? 'on' : ''}">7 дней</button><button data-act="range" data-n="30" class="${S.stats.range === 30 ? 'on' : ''}">30 дней</button></div>`;
  if (!days) return `<main class="view"><header class="head"><h1>Статистика</h1></header>${seg}<div class="spin"></div></main>`;
  const logged = days.filter((d) => d.eaten > 0);
  const avg = (arr, f) => arr.length ? arr.reduce((t, d) => t + f(d), 0) / arr.length : 0;
  const balance = logged.reduce((t, d) => t + (d.budget - d.eaten), 0);
  const inNorm = logged.filter((d) => d.eaten <= d.budget).length;
  const max = Math.max(1, ...days.map((d) => Math.max(d.eaten, d.budget))) * 1.08;
  const showLbl = (i) => S.stats.range === 7 || i % 5 === 0 || i === days.length - 1;
  const bars = days.map((d) => {
    const cls = d.eaten === 0 ? 'empty' : d.eaten > d.budget ? 'over' : '';
    return `<i class="${cls}" style="height:${d.eaten ? Math.max(2, d.eaten / max * 100) : 2}%"></i>`;
  }).join('');
  const lbls = days.map((d, i) => `<small>${showLbl(i) ? (S.stats.range === 7 ? parseDay(d.k).toLocaleDateString('ru-RU', { weekday: 'short' }) : parseDay(d.k).getDate()) : ''}</small>`).join('');
  return `<main class="view"><header class="head"><h1>Статистика</h1></header>${seg}
    <section class="card"><div class="bars" role="img" aria-label="Калории по дням"><div class="budget" style="bottom:${(S.settings.kcal_limit / max * 100).toFixed(1)}%"></div>${bars}</div>
      <div class="lbls">${lbls}</div>
      <p class="foot" style="padding:8px 0 0">Пунктир — базовый лимит ${fmt(S.settings.kcal_limit)}. Красный — день сверх бюджета с учётом активности.</p></section>
    <div class="statgrid">
      <div class="tile"><span class="s">Среднее потребление</span><span class="v num">${fmt(avg(logged, (d) => d.eaten))}</span><span class="s">ккал/день</span></div>
      <div class="tile"><span class="s">Средний баланс</span><span class="v num" style="color:${balance >= 0 ? 'var(--green)' : 'var(--red)'}">${balance >= 0 ? '−' : '+'}${fmt(Math.abs(logged.length ? balance / logged.length : 0))}</span><span class="s">ккал/день к бюджету</span></div>
      <div class="tile"><span class="s">Дней в бюджете</span><span class="v num">${inNorm} из ${logged.length}</span><span class="s">с записями</span></div>
      <div class="tile"><span class="s">Белок в среднем</span><span class="v num">${fmt(avg(logged, (d) => d.protein))} г</span><span class="s">цель ${S.settings.protein_g} г</span></div>
    </div>
    <p class="foot">Суммарный дефицит ${fmt(Math.max(0, balance))} ккал ≈ ${r1(Math.max(0, balance) / 7700)} кг жира в теории. Реальность покажет вкладка «Вес».</p></main>`;
}

/* ---------- weight ---------- */
async function loadWeights() {
  const { data, error } = await sb.from('kaloria_weights').select('*').order('day', { ascending: false }).limit(90);
  if (error) throw error;
  S.weights = data;
}
function viewWeight() {
  const w = S.weights;
  const last = w[0];
  const weekAgo = w.find((x) => x.day <= addDays(dayKey(), -7));
  const diff = last && weekAgo ? Number(last.kg) - Number(weekAgo.kg) : null;
  const pts = w.slice(0, 60).reverse();
  let chart = '<div class="empty">Добавь первое взвешивание</div>';
  if (pts.length > 1) {
    const ks = pts.map((p) => Number(p.kg)), mn = Math.min(...ks) - 0.5, mx = Math.max(...ks) + 0.5;
    const t0 = parseDay(pts[0].day).getTime(), t1 = parseDay(pts.at(-1).day).getTime() || t0 + 1;
    const xy = pts.map((p) => [8 + (parseDay(p.day).getTime() - t0) / Math.max(1, t1 - t0) * 324, 8 + (1 - (Number(p.kg) - mn) / (mx - mn)) * 124]);
    chart = `<svg viewBox="0 0 340 140" width="100%" role="img" aria-label="График веса"><polyline points="${xy.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${xy.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="var(--blue)"/>`).join('')}</svg>
      <div style="display:flex;justify-content:space-between;font-size:12px" class="muted num"><span>${r1(mx - 0.5)} кг макс.</span><span>${r1(mn + 0.5)} кг мин.</span></div>`;
  }
  return `<main class="view"><header class="head"><h1>Вес</h1></header>
    <section class="card" style="display:flex;justify-content:space-between;align-items:flex-end">
      <div><div class="muted" style="font-size:13px">Последний</div><div class="num" style="font-size:34px;font-weight:700">${last ? r1(last.kg) : '—'} <span class="muted" style="font-size:20px">кг</span></div></div>
      <div style="text-align:right"><div class="muted" style="font-size:13px">За 7 дней</div><div class="num" style="font-size:20px;font-weight:600;color:${diff == null ? 'inherit' : diff <= 0 ? 'var(--green)' : 'var(--red)'}">${diff == null ? '—' : (diff > 0 ? '+' : '') + r1(diff) + ' кг'}</div></div></section>
    <form class="list form" data-form="weight"><div class="row"><label for="wkg">Вес сегодня, кг</label><input id="wkg" name="kg" type="number" inputmode="decimal" step="0.1" min="20" max="400" placeholder="${last ? r1(last.kg).replace(',', '.') : '80.0'}" required></div>
      <div class="row"><span></span><button class="link b" type="submit">Сохранить</button></div></form>
    <section class="card">${chart}</section>
    ${w.length ? `<div class="caption">История</div><div class="list">${w.slice(0, 14).map((x) => `<div class="row"><span class="grow"><span class="t">${parseDay(x.day).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' })}</span></span><span class="num">${r1(x.kg)} кг</span></div>`).join('')}</div>` : ''}
  </main>`;
}

/* ---------- profile ---------- */
async function loadToken() {
  const { data } = await sb.from('kaloria_tokens').select('token').order('created_at', { ascending: false }).limit(1);
  S.token = data?.[0]?.token || null;
}
function viewProfile() {
  const s = S.settings;
  const num = (name, label, v, unit) => `<div class="row"><label for="s_${name}">${label}</label><input id="s_${name}" data-ch="setting" name="${name}" type="number" inputmode="numeric" value="${v}"><span class="muted">${unit}</span></div>`;
  const copyRow = (label, value, key) => `<div class="row"><span class="grow"><span class="t">${label}</span><span class="s">${esc(value)}</span></span><button class="link b" data-act="copy" data-key="${key}">Копировать</button></div>`;
  return `<main class="view"><header class="head"><h1>Профиль</h1></header>
    <div class="caption">Цели на день</div>
    <div class="list form">${num('kcal_limit', 'Лимит калорий', s.kcal_limit, 'ккал')}${num('protein_g', 'Белки', s.protein_g, 'г')}${num('fat_g', 'Жиры', s.fat_g, 'г')}${num('carbs_g', 'Углеводы', s.carbs_g, 'г')}${num('steps_goal', 'Шаги', s.steps_goal, '')}</div>
    <div class="caption">Учёт активности</div>
    <div class="card" style="display:flex;flex-direction:column;gap:8px">
      <div style="display:flex;justify-content:space-between"><label for="s_pct">Возвращать сожжённое</label><b class="num" id="pctv">${s.activity_pct}%</b></div>
      <input id="s_pct" type="range" min="0" max="100" step="5" value="${s.activity_pct}" data-in="pct" data-ch="setting" name="activity_pct">
      <span class="muted" style="font-size:13px">Часы завышают расход. 50–70% — разумный запас.</span></div>
    <div class="caption">Apple Health · «Команды»</div>
    <div class="list form">
      <div class="row"><label for="s_sc">Имя команды</label><input id="s_sc" data-ch="setting" name="shortcut_name" type="text" value="${esc(s.shortcut_name)}"></div>
      ${S.token ? copyRow('Токен', S.token.slice(0, 10) + '…', 'token') + copyRow('Адрес', SUPABASE_URL + '/rest/v1/rpc/kaloria_ingest_activity', 'url') + copyRow('Ключ apikey', SUPABASE_ANON_KEY.slice(0, 16) + '…', 'anon') : ''}
      <div class="row"><button class="link b" data-act="token">${S.token ? 'Создать новый токен' : 'Создать токен'}</button></div></div>
    <p class="foot">Эти три значения вставь в «Команду». Новый токен отключает старый.</p>
    <div class="list"><button class="row" data-act="logout"><span class="t" style="color:var(--red)">Выйти</span></button></div>
    <p class="foot">${esc(S.user.email)} · Kaloria ${VERSION}</p></main>`;
}

/* ================= sheets ================= */
function push(sh) { S.stack.push(sh); renderSheet(true); }
function replaceTop(sh) { S.stack[S.stack.length - 1] = sh; renderSheet(true); }
function pop() { stopScan(); S.stack.pop(); renderSheet(false); }
function closeAll() { stopScan(); S.stack = []; renderSheet(false); render(); }
const top = () => S.stack[S.stack.length - 1];

function renderSheet(animate) {
  const sh = top();
  if (!sh) { $sheet.innerHTML = ''; document.body.style.overflow = ''; return; }
  document.body.style.overflow = 'hidden';
  const html = { add: sheetAdd, product: sheetProduct, scan: sheetScan, custom: sheetCustom, fasting: sheetFasting, missed: sheetMissed }[sh.type](sh);
  $sheet.innerHTML = `<div class="sheet ${sh.type === 'scan' ? '' : ''}" ${animate ? '' : 'style="animation:none"'} role="dialog" aria-modal="true">${html}</div>`;
  if (sh.type === 'add') { renderAddList(); if (animate && sh.focus) setTimeout(() => $('#q')?.focus(), 300); }
  if (sh.type === 'scan') startScan();
}

/* ---------- add ---------- */
function sheetAdd(sh) {
  const kc = S.entries.filter((e) => e.meal === sh.meal).reduce((t, e) => t + Number(e.kcal), 0);
  const tab = (id, l) => `<button role="tab" aria-selected="${sh.tab === id}" class="${sh.tab === id ? 'on' : ''}" data-act="addtab" data-tab="${id}">${l}</button>`;
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="close">Отмена</button><div class="ttl">${MEALS[sh.meal].name}<small class="num">${fmt(kc)} ккал добавлено</small></div><button class="link b r" data-act="close">Готово</button></div>
    <div class="search"><label>${I.search}<span class="sr">Поиск продукта</span><input id="q" type="search" placeholder="Продукт или блюдо" value="${esc(sh.q)}" data-in="q" autocomplete="off" enterkeyhint="search"></label>
      <button class="scanbtn" data-act="scan" aria-label="Сканировать штрихкод">${I.barcode}</button></div>
    <div class="seg ${sh.q ? 'hidden' : ''}" id="addseg" role="tablist" style="grid-template-columns:repeat(3,minmax(0,1fr))">${tab('recent', 'Недавние')}${tab('fav', 'Избранное')}${tab('mine', 'Мои')}</div>
    <div id="addList"></div></div>`;
}
let qTimer;
async function renderAddList() {
  const sh = top(); if (!sh || sh.type !== 'add') return;
  const box = $('#addList'); if (!box) return;
  $('#addseg')?.classList.toggle('hidden', !!sh.q);
  box.innerHTML = '<div class="spin"></div>';
  try {
    let foods = [], caption = '', footer = '';
    const q = sh.q.trim();
    if (q) {
      let req = sb.from('kaloria_foods').select('*');
      for (const w of q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4)) {
        req = req.ilike('name', `%${w.replace(/[%_\\]/g, '').replace(/[её]/g, '_')}%`);
      }
      const { data, error } = await req.order('source', { ascending: false }).order('name').limit(40);
      if (error) throw error;
      foods = data; caption = data.length ? 'В твоей базе' : '';
      footer = sh.off ? '' : `<button class="secondary" data-act="offsearch" style="margin-top:12px">Искать «${esc(q)}» в Open Food Facts</button>`;
    } else if (sh.tab === 'recent') {
      const { data, error } = await sb.from('kaloria_entries').select('food_id,grams').not('food_id', 'is', null).order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      const last = new Map();
      for (const e of data) if (!last.has(e.food_id)) last.set(e.food_id, e.grams);
      const ids = [...last.keys()].slice(0, 40);
      if (ids.length) {
        const r = await sb.from('kaloria_foods').select('*').in('id', ids);
        foods = ids.map((id) => r.data.find((f) => f.id === id)).filter(Boolean).map((f) => ({ ...f, _lastGrams: last.get(f.id) }));
      }
      caption = foods.length ? 'Недавние' : '';
    } else if (sh.tab === 'fav') {
      const { data, error } = await sb.from('kaloria_favorites').select('food_id, kaloria_foods(*)');
      if (error) throw error;
      foods = data.map((x) => x.kaloria_foods).filter(Boolean);
      caption = foods.length ? 'Избранное' : '';
    } else {
      const { data, error } = await sb.from('kaloria_foods').select('*').eq('owner', S.user.id).order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      foods = data; caption = foods.length ? 'Твои продукты' : '';
    }
    if (top() !== sh) return;
    sh.list = foods;
    const empty = { recent: 'Здесь появится то, что ты ешь чаще всего. Начни с поиска.', fav: 'Нажми ☆ на карточке продукта.', mine: 'Свои продукты и всё, что ты отсканировал.' };
    let html = foods.length ? `<div class="caption" style="margin-bottom:8px">${caption}</div><div class="list">${foods.map((f, i) => foodRow(f, i, 'pick')).join('')}</div>`
      : `<div class="empty">${q ? 'В базе ничего не нашлось.' : empty[sh.tab]}</div>`;
    if (sh.off) {
      html += sh.off === 'loading' ? '<div class="spin"></div>'
        : `<div class="caption" style="margin:16px 0 8px">Open Food Facts</div>${sh.off.length ? `<div class="list">${sh.off.map((f, i) => foodRow(f, i, 'pickoff')).join('')}</div>` : '<div class="empty">Тоже пусто.</div>'}`;
    }
    html += footer + `<p class="foot" style="text-align:center;margin-top:16px">Нет в базе? <button class="link" data-act="custom" style="min-height:0;padding:0">Создать продукт</button></p>`;
    box.innerHTML = html;
  } catch (e) { box.innerHTML = ''; fail(e); }
}
function foodRow(f, i, act) {
  const g = defaultGrams(f);
  const meta = [f.brand, f._lastGrams ? `${fmt(g)} г · как в прошлый раз` : f.serving_label ? `${f.serving_label} · ${fmt(g)} г` : `${fmt(g)} г`].filter(Boolean).join(' · ');
  return `<div class="row" style="padding-right:4px"><button data-act="${act}" data-i="${i}" style="flex:1;min-width:0;border:0;background:none;text-align:left;padding:4px 0;display:flex;flex-direction:column;gap:2px">
    <span class="t" style="max-width:100%">${esc(f.name)}</span><span class="s" style="max-width:100%">${esc(meta)}</span></button>
    <span class="num muted" style="font-size:15px">${fmt(f.kcal * g / 100)}</span>
    <button class="addq" data-act="${act === 'pick' ? 'quick' : 'quickoff'}" data-i="${i}" aria-label="Быстро добавить: ${esc(f.name)}">${I.plusC}</button></div>`;
}

/* ---------- product ---------- */
function sheetProduct(sh) {
  const f = sh.food;
  const chipsG = [...new Set([f.serving_g ? Number(f.serving_g) : null, 100, 150, 200, 250].filter(Boolean))].slice(0, 5);
  const chip = (g) => `<button class="chip ${Number(sh.grams) === g ? 'on' : ''}" data-act="grams" data-g="${g}">${f.serving_label && g === Number(f.serving_g) ? esc(f.serving_label) : g + ' г'}</button>`;
  const seg = Object.entries(MEALS).map(([k, m]) => `<button class="${sh.meal === k ? 'on' : ''}" data-act="meal" data-meal="${k}">${m.short}</button>`).join('');
  const src = { seed: 'Базовая таблица', off: 'Open Food Facts', user: 'Твой продукт' }[f.source] || '';
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="back" style="display:flex;align-items:center;gap:2px">${I.left}Назад</button><span></span>
      ${f.id ? `<button class="link r" data-act="fav" aria-label="${sh.fav ? 'Убрать из избранного' : 'В избранное'}" aria-pressed="${!!sh.fav}" style="display:flex">${I.star(sh.fav)}</button>` : '<span></span>'}</div>
    <h1 class="big-title">${esc(f.name)}</h1>
    <p class="muted" style="margin:-8px 4px 0;font-size:15px">${fmt(f.kcal)} ккал на 100 г${f.brand ? ' · ' + esc(f.brand) : ''}${src ? ' · ' + src : ''}</p>
    <section class="card"><div class="stepper">
      <button class="bt" data-act="step" data-d="-10" aria-label="Меньше на 10 г">${I.minus}</button>
      <div class="grams"><label class="sr" for="gIn">Граммы</label><input id="gIn" class="num" type="number" inputmode="decimal" value="${sh.grams}" data-in="grams"><span>г</span></div>
      <button class="bt" data-act="step" data-d="10" aria-label="Больше на 10 г">${I.plus}</button></div>
      <div class="chips">${chipsG.map(chip).join('')}</div></section>
    <section class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-weight:600">Калории</b><b class="num" id="pk" style="font-size:28px">0</b></div>
      <div class="kv"><div><span>Белки</span><b class="num" id="pp" style="color:var(--p)">0</b></div><div><span>Жиры</span><b class="num" id="pf" style="color:var(--f)">0</b></div><div><span>Углеводы</span><b class="num" id="pc" style="color:var(--c)">0</b></div></div></section>
    <div class="seg" style="grid-template-columns:repeat(4,minmax(0,1fr));height:36px">${seg}</div>
    ${sh.entryId ? '<button class="danger" data-act="delentry">Удалить запись</button>' : ''}
  </div>
  <div class="bottom">${fastState() && !sh.entryId && S.day === dayKey() ? `<span class="num" style="font-size:13px;text-align:center;color:var(--indigo);font-weight:600">Идёт голодание: ${hm(fastState().el)} из ${fastState().target} ч — спрошу, прерывать ли</span>` : ''}<span class="muted num" id="pleft" style="font-size:13px;text-align:center"></span>
    <button class="primary" data-act="save">${sh.entryId ? 'Сохранить' : `Добавить ${MEALS[sh.meal].to}`}</button></div>`;
}
function updateProduct() {
  const sh = top(); if (!sh || sh.type !== 'product') return;
  const g = Number(sh.grams) || 0, v = per(sh.food, g);
  $('#pk').textContent = fmt(v.kcal);
  $('#pp').textContent = r1(v.protein) + ' г'; $('#pf').textContent = r1(v.fat) + ' г'; $('#pc').textContent = r1(v.carbs) + ' г';
  const left = budget().remaining - v.kcal + (sh.oldKcal || 0);
  $('#pleft').textContent = left >= 0 ? `После этого останется ${fmt(left)} ккал` : `Будет ${fmt(-left)} ккал сверх бюджета`;
  document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', Number(c.dataset.g) === g));
}
async function openProduct(food, opts = {}, replace = false) {
  const sh = { type: 'product', food, grams: opts.grams ?? defaultGrams(food), meal: opts.meal || top()?.meal || guessMeal(), entryId: opts.entryId, oldKcal: opts.oldKcal, fav: false };
  replace ? replaceTop(sh) : push(sh);
  updateProduct();
  if (food.id) {
    const { data } = await sb.from('kaloria_favorites').select('food_id').eq('food_id', food.id).maybeSingle();
    if (data && top() === sh) { sh.fav = true; const b = $('[data-act="fav"]'); if (b) { b.innerHTML = I.star(true); b.setAttribute('aria-pressed', 'true'); } }
  }
}

/* ---------- custom food ---------- */
function sheetCustom(sh) {
  const inp = (name, label, type = 'number', ph = '0', v = '') => `<div class="row"><label for="c_${name}">${label}</label><input id="c_${name}" name="${name}" type="${type}" ${type === 'number' ? 'inputmode="decimal" step="any" min="0"' : ''} placeholder="${ph}" value="${esc(v)}"></div>`;
  return `<form class="inner" data-form="custom">
    <div class="nav"><button type="button" class="link l" data-act="back">Отмена</button><div class="ttl">Новый продукт</div><button class="link b r" type="submit">Сохранить</button></div>
    ${sh.barcode ? `<p class="foot">Штрихкод ${esc(sh.barcode)} не найден. Перепиши значения с этикетки — в следующий раз продукт найдётся сразу.</p>` : ''}
    <div class="list form"><div class="row"><label class="sr" for="c_name">Название</label><input id="c_name" class="left" name="name" type="text" placeholder="Название" required value="${esc(sh.name || '')}"></div>
      <div class="row"><label class="sr" for="c_brand">Бренд</label><input id="c_brand" class="left" name="brand" type="text" placeholder="Бренд (необязательно)"></div></div>
    <div class="caption">На 100 г</div>
    <div class="list form">${inp('kcal', 'Калории, ккал')}${inp('protein', 'Белки, г')}${inp('fat', 'Жиры, г')}${inp('carbs', 'Углеводы, г')}</div>
    <div class="caption">Порция</div>
    <div class="list form">${inp('serving_g', 'Вес порции, г', 'number', '—')}${inp('serving_label', 'Название порции', 'text', 'напр. 1 шт')}${inp('barcode', 'Штрихкод', 'text', '—', sh.barcode || '')}</div>
  </form>`;
}

/* ---------- scanner ---------- */
let scan = null;
function sheetScan() {
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="back">Закрыть</button><div class="ttl">Штрихкод</div><span></span></div>
    <div class="cam"><video id="scanVideo" playsinline muted autoplay></video><div class="frame"></div><div class="line"></div></div>
    <p class="muted" id="scanMsg" style="text-align:center;margin:0">Наведи камеру на штрихкод</p>
    <form class="search" data-form="code"><label><span class="sr">Код вручную</span><input name="code" inputmode="numeric" placeholder="Или введи цифры кода" autocomplete="off"></label><button class="scanbtn" type="submit" aria-label="Найти" style="width:auto;padding:0 14px;color:#fff;font-weight:600">Найти</button></form>
  </div>`;
}
async function startScan() {
  stopScan();
  const myScan = (scan = { stop: false });
  const video = $('#scanVideo'); const msg = $('#scanMsg');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
    myScan.stream = stream;
    if (myScan.stop) return stream.getTracks().forEach((t) => t.stop());
    if ('BarcodeDetector' in window) {
      video.srcObject = stream; await video.play();
      const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
      const tick = async () => {
        if (myScan.stop) return;
        try { const codes = await det.detect(video); if (codes.length) return onCode(codes[0].rawValue); } catch {}
        myScan.timer = setTimeout(tick, 180);
      };
      tick();
    } else {
      msg.textContent = 'Загружаю сканер…';
      const { BrowserMultiFormatReader } = await import(ZXING);
      if (myScan.stop) return;
      const reader = new BrowserMultiFormatReader();
      myScan.controls = await reader.decodeFromStream(stream, video, (res) => { if (res && !myScan.stop) onCode(res.getText()); });
      msg.textContent = 'Наведи камеру на штрихкод';
    }
  } catch (e) {
    console.error(e);
    if (msg) msg.textContent = 'Нет доступа к камере. Разреши камеру в настройках Safari или введи код вручную.';
  }
}
function stopScan() {
  if (!scan) return;
  scan.stop = true; clearTimeout(scan.timer);
  try { scan.controls?.stop(); } catch {}
  scan.stream?.getTracks().forEach((t) => t.stop());
  scan = null;
}
async function onCode(code) {
  stopScan();
  code = String(code).replace(/\D/g, '');
  if (!code) return;
  navigator.vibrate?.(40);
  const msg = $('#scanMsg'); if (msg) msg.textContent = `Код ${code} — ищу…`;
  try {
    const own = await sb.from('kaloria_foods').select('*').eq('barcode', code).limit(1);
    if (own.data?.length) return openProduct(own.data[0], {}, true);
    const off = await offByBarcode(code).catch(() => null);
    if (off) return openProduct(await cacheFood(off), {}, true);
    replaceTop({ type: 'custom', meal: top()?.meal, barcode: code });
  } catch (e) { fail(e); }
}

/* ================= events ================= */
const actions = {
  async tab(el) { S.tab = el.dataset.tab; render(); window.scrollTo(0, 0); await loadTab(); },
  async prev() { S.day = addDays(S.day, -1); S.followToday = false; await refreshDay(); },
  async next() { S.day = addDays(S.day, 1); S.followToday = S.day === dayKey(); await refreshDay(); },
  sync() { location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(S.settings.shortcut_name)}`; },
  add(el) { push({ type: 'add', meal: el.dataset.meal, tab: 'recent', q: '', focus: false }); },
  edit(el) {
    const e = S.entries.find((x) => String(x.id) === el.dataset.id); if (!e) return;
    const g = Number(e.grams);
    const food = { id: e.food_id, name: e.name, kcal: e.kcal / g * 100, protein: e.protein / g * 100, fat: e.fat / g * 100, carbs: e.carbs / g * 100 };
    openProduct(food, { grams: g, meal: e.meal, entryId: e.id, oldKcal: Number(e.kcal) });
  },
  close() { closeAll(); },
  back() { pop(); },
  addtab(el) { top().tab = el.dataset.tab; document.querySelectorAll('#addseg button').forEach((b) => { const on = b.dataset.tab === top().tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); renderAddList(); },
  scan() { push({ type: 'scan', meal: top()?.meal }); },
  custom() { push({ type: 'custom', meal: top()?.meal, name: top()?.q || '' }); },
  pick(el) { openProduct(top().list[el.dataset.i]); },
  async pickoff(el) { try { openProduct(await cacheFood(top().off[el.dataset.i])); } catch (e) { fail(e); } },
  async quick(el) {
    const sh = top(), f = sh.list[el.dataset.i];
    try { const r = await addWithFast(f, defaultGrams(f), sh.meal); if (!r) return; toast(`${f.name} · ${fmt(r.k)} ккал${r.note}`); refreshAddHeader(); } catch (e) { fail(e); }
  },
  async quickoff(el) {
    const sh = top();
    try { const f = await cacheFood(sh.off[el.dataset.i]); const r = await addWithFast(f, defaultGrams(f), sh.meal); if (!r) return; toast(`${f.name} · ${fmt(r.k)} ккал${r.note}`); refreshAddHeader(); } catch (e) { fail(e); }
  },
  async offsearch() {
    const sh = top(); sh.off = 'loading'; renderAddList();
    try { sh.off = await offSearch(sh.q.trim()); } catch (e) { sh.off = []; fail(e); }
    if (top() === sh) renderAddList();
  },
  step(el) { const sh = top(); sh.grams = Math.max(1, (Number(sh.grams) || 0) + Number(el.dataset.d)); $('#gIn').value = sh.grams; updateProduct(); },
  grams(el) { const sh = top(); sh.grams = Number(el.dataset.g); $('#gIn').value = sh.grams; updateProduct(); },
  meal(el) {
    const sh = top(); sh.meal = el.dataset.meal;
    document.querySelectorAll('[data-act="meal"]').forEach((b) => b.classList.toggle('on', b.dataset.meal === sh.meal));
    if (!sh.entryId) $('[data-act="save"]').textContent = `Добавить ${MEALS[sh.meal].to}`;
  },
  async fav(el) {
    const sh = top(); sh.fav = !sh.fav;
    el.innerHTML = I.star(sh.fav); el.setAttribute('aria-pressed', sh.fav);
    const r = sh.fav ? await sb.from('kaloria_favorites').insert({ user_id: S.user.id, food_id: sh.food.id })
      : await sb.from('kaloria_favorites').delete().eq('food_id', sh.food.id);
    if (r.error) fail(r.error); else toast(sh.fav ? 'В избранном' : 'Убрано из избранного');
  },
  async save(el) {
    const sh = top(), g = Number(sh.grams);
    if (!(g > 0)) return toast('Укажи вес порции');
    el.disabled = true;
    try {
      if (sh.entryId) {
        const v = per(sh.food, g);
        const { error } = await sb.from('kaloria_entries').update({ grams: g, meal: sh.meal, kcal: round1(v.kcal), protein: round1(v.protein), fat: round1(v.fat), carbs: round1(v.carbs) }).eq('id', sh.entryId);
        if (error) throw error;
        await loadDay(); closeAll(); toast('Сохранено');
      } else {
        const r = await addWithFast(sh.food, g, sh.meal);
        if (!r) { el.disabled = false; return; }
        toast(`Добавлено · ${fmt(r.k)} ккал${r.note}`);
        const below = S.stack[S.stack.length - 2];
        if (below?.type === 'add') { below.meal = sh.meal; pop(); } else closeAll();
      }
    } catch (e) { el.disabled = false; fail(e); }
  },
  async delentry() {
    const sh = top();
    const { error } = await sb.from('kaloria_entries').delete().eq('id', sh.entryId);
    if (error) return fail(error);
    await loadDay(); closeAll(); toast('Запись удалена');
  },
  async fasting() { await loadFastHistory(); push({ type: 'fasting' }); },
  async faststart(el) {
    await startFast(el.dataset.at ? Number(el.dataset.at) : Date.now());
    renderSheet(false); render(); toast(`Голодание ${protoName(S.fast.target_h)} началось`);
  },
  async fastend() {
    const f = fastState(), ms = await endFast();
    closeAll(); toast(ms >= f.tgt ? `Готово: ${dur(ms)}. Цель достигнута` : `Закончено: ${dur(ms)}`);
  },
  async fastcancel() { const { error } = await sb.from('kaloria_fasts').delete().eq('id', S.fast.id); if (error) throw error; S.fast = null; closeAll(); toast('Голодание отменено'); },
  async proto(el) {
    const h = Number(el.dataset.h);
    const { error } = await sb.from('kaloria_settings').update({ fast_target: h }).eq('user_id', S.user.id); if (error) throw error;
    S.settings.fast_target = h;
    const f = fastState();
    if (f && f.el < 3600e3) { await sb.from('kaloria_fasts').update({ target_h: h }).eq('id', S.fast.id); S.fast.target_h = h; }
    renderSheet(false); render();
  },
  missed() { push({ type: 'missed', text: '' }); },
  async estimate(el) {
    const sh = top(); const text = ($('#mText')?.value || sh.text || '').trim(); sh.text = text;
    if (text.length < 4) return toast('Опиши, что ты ел');
    el.disabled = true; el.textContent = 'Считаю…';
    const err = $('#mErr');
    const { data, error } = await sb.functions.invoke('kaloria-estimate', { body: { text } });
    if (top() !== sh) return;
    let msg = '';
    if (error) { try { msg = (await error.context?.json())?.message; } catch {} msg ||= 'Не получилось посчитать. Попробуй ещё раз.'; }
    else if (!data?.items?.length) msg = data?.unclear || 'Не получилось разобрать описание. Назови блюда и количество.';
    if (msg) { el.disabled = false; el.textContent = 'Посчитать'; if (err) err.innerHTML = `<p class="foot" style="color:var(--orange)">${esc(msg)}</p>`; return; }
    Object.assign(sh, { items: data.items, unclear: data.unclear || '', stage: 'result' }); renderSheet(false);
  },
  mback() { top().stage = 'input'; renderSheet(false); },
  mdel(el) { top().items.splice(Number(el.dataset.i), 1); renderSheet(false); },
  async madd(el) {
    const sh = top(); el.disabled = true;
    const base = parseDay(S.day), now = Date.now();
    const rows = sh.items.map((x, i) => {
      const [h, m] = MEAL_HOUR[x.meal], v = per(x, x.grams);
      const at = Math.min(now - 60000, new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m + i).getTime());
      return { user_id: S.user.id, day: S.day, meal: x.meal, food_id: null, name: x.name, grams: Math.round(x.grams) || 1,
        kcal: round1(v.kcal), protein: round1(v.protein), fat: round1(v.fat), carbs: round1(v.carbs), est: true, created_at: new Date(at).toISOString() };
    });
    const { error } = await sb.from('kaloria_entries').insert(rows);
    if (error) { el.disabled = false; throw error; }
    await loadDay();
    closeAll(); toast(`Добавлено ≈ ${fmt(rows.reduce((t, x) => t + x.kcal, 0))} ккал`);
  },
  async range(el) { S.stats.range = Number(el.dataset.n); S.stats.days = null; render(); await loadTab(); },
  async token() {
    const t = 'kc_' + [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await sb.from('kaloria_tokens').delete().eq('user_id', S.user.id);
    const { error } = await sb.from('kaloria_tokens').insert({ token: t, user_id: S.user.id });
    if (error) return fail(error);
    S.token = t; render(); toast('Токен создан');
  },
  async copy(el) {
    const v = { token: S.token, url: SUPABASE_URL + '/rest/v1/rpc/kaloria_ingest_activity', anon: SUPABASE_ANON_KEY }[el.dataset.key];
    try { await navigator.clipboard.writeText(v); toast('Скопировано'); } catch { prompt('Скопируй вручную:', v); }
  },
  async logout() { await sb.auth.signOut(); },
};
function refreshAddHeader() {
  const sh = top(); if (sh?.type !== 'add') return;
  const kc = S.entries.filter((e) => e.meal === sh.meal).reduce((t, e) => t + Number(e.kcal), 0);
  const small = $('.nav .ttl small'); if (small) small.textContent = `${fmt(kc)} ккал добавлено`;
  const ttl = $('.nav .ttl'); if (ttl?.firstChild) ttl.firstChild.textContent = MEALS[sh.meal].name;
}

document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || !actions[el.dataset.act]) return;
  ev.preventDefault();
  try { await actions[el.dataset.act](el); } catch (e) { fail(e); }
});
document.addEventListener('input', (ev) => {
  const k = ev.target.dataset?.in;
  if (k === 'q') {
    const sh = top(); sh.q = ev.target.value; sh.off = null;
    clearTimeout(qTimer); qTimer = setTimeout(renderAddList, 250);
  } else if (k === 'grams') { top().grams = ev.target.value; updateProduct(); }
  else if (k === 'pct') { $('#pctv').textContent = ev.target.value + '%'; }
  else if (k === 'mtext') top().text = ev.target.value;
  else if (k === 'mgrams') {
    const sh = top(), i = Number(ev.target.dataset.i), g = Number(String(ev.target.value).replace(',', '.'));
    if (!Number.isFinite(g)) return; sh.items[i].grams = Math.max(0, g);
    $('#mk' + i).textContent = fmt(sh.items[i].kcal * sh.items[i].grams / 100);
    $('#mTotal').textContent = `Итого ≈ ${fmt(sh.items.reduce((t, x) => t + x.kcal * x.grams / 100, 0))} ккал`;
  }
});
document.addEventListener('change', async (ev) => {
  if (ev.target.dataset?.ch === 'fstart') {
    const [d, t] = ev.target.value.split('T'); if (!d || !t) return;
    const [y, mo, da] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number);
    const ts = new Date(y, mo - 1, da, h, mi).getTime();
    if (!(ts <= Date.now() && ts > Date.now() - 48 * 3600e3)) return toast('Начало — в пределах последних 48 часов');
    const { error } = await sb.from('kaloria_fasts').update({ started_at: new Date(ts).toISOString() }).eq('id', S.fast.id);
    if (error) return fail(error);
    S.fast.started_at = new Date(ts).toISOString(); renderSheet(false); render(); toast('Начало изменено');
    return;
  }
  if (ev.target.dataset?.ch !== 'setting') return;
  const name = ev.target.name, raw = ev.target.value;
  const val = name === 'shortcut_name' ? raw.trim() : Math.round(Number(raw));
  if (name !== 'shortcut_name' && !(val >= 0)) return toast('Неверное значение');
  const { error } = await sb.from('kaloria_settings').update({ [name]: val, updated_at: new Date().toISOString() }).eq('user_id', S.user.id);
  if (error) return fail(error);
  S.settings[name] = val; toast('Сохранено');
});
document.addEventListener('submit', async (ev) => {
  const f = ev.target.dataset?.form; if (!f) return;
  ev.preventDefault();
  const d = Object.fromEntries(new FormData(ev.target));
  try {
    if (f === 'login') {
      const { error } = await sb.auth.signInWithPassword({ email: d.email.trim(), password: d.password });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'неверный email или пароль' : error.message);
    } else if (f === 'weight') {
      const kg = Number(String(d.kg).replace(',', '.'));
      const { error } = await sb.from('kaloria_weights').upsert({ user_id: S.user.id, day: dayKey(), kg });
      if (error) throw error;
      await loadWeights(); render(); toast('Вес сохранён');
    } else if (f === 'code') {
      if (d.code) onCode(d.code);
    } else if (f === 'custom') {
      const n = (k) => (d[k] === '' ? null : Number(String(d[k]).replace(',', '.')));
      if (n('kcal') == null) return toast('Укажи калории на 100 г');
      const food = await cacheFood({ name: d.name.trim(), brand: d.brand.trim() || null, barcode: d.barcode.trim() || null,
        kcal: n('kcal'), protein: n('protein') || 0, fat: n('fat') || 0, carbs: n('carbs') || 0,
        serving_g: n('serving_g'), serving_label: d.serving_label.trim() || null, source: 'user' });
      openProduct(food, {}, true);
    }
  } catch (e) { fail(e); }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && S.user) tickFast();
  if (document.hidden || !S.user) return;
  if (S.followToday && S.day !== dayKey()) S.day = dayKey();
  if (!S.stack.length) loadTab().catch(fail);
});

/* ================= boot ================= */
async function refreshDay() { await loadDay(); render(); }
async function loadTab() {
  if (S.tab === 'today') await loadDay();
  if (S.tab === 'stats') await loadStats();
  if (S.tab === 'weight') await loadWeights();
  if (S.tab === 'profile') await loadToken();
  render();
}
async function onSession(session) {
  if (!session) { S.user = null; S.stack = []; renderSheet(false); return render(); }
  if (S.user?.id === session.user.id) return;
  S.user = session.user;
  $app.innerHTML = '<div class="spin" style="margin-top:40vh"></div>';
  try { await loadSettings(); await loadTab(); } catch (e) { fail(e); }
}
if (!configured) render();
else {
  sb.auth.onAuthStateChange((_ev, session) => { setTimeout(() => onSession(session), 0); });
  const { data } = await sb.auth.getSession();
  if (!data.session) render();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
