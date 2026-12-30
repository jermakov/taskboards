import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const VERSION = '1.23.0';
const ZXING = 'https://cdn.jsdelivr.net/npm/@zxing/browser@0.1/+esm';
const OFF = 'https://world.openfoodfacts.org';

const $app = document.getElementById('app');
const $sheet = document.getElementById('sheet');
const configured = SUPABASE_URL.startsWith('https://') && !SUPABASE_ANON_KEY.includes('PASTE');
const sb = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

/* ================= helpers ================= */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString(JK.loc);
const r1 = (n) => { const v = Math.round((Number(n) || 0) * 10) / 10; return String(v).replace('.', ','); };
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
const $ = (sel, root = document) => root.querySelector(sel);

const MEALS = {
  breakfast: { name: JT('Завтрак'), short: JT('Завтрак'), to: JT('в завтрак'), l: JT('З'), bg: 'rgba(255,149,0,.16)', ink: '#C46A00' },
  lunch:     { name: JT('Обед'), short: JT('Обед'), to: JT('в обед'), l: JT('О'), bg: 'rgba(52,199,89,.16)', ink: '#1F9D49' },
  dinner:    { name: JT('Ужин'), short: JT('Ужин'), to: JT('в ужин'), l: JT('У'), bg: 'rgba(0,122,255,.14)', ink: '#2F6FE0' },
  snack:     { name: JT('Перекусы'), short: JT('Перекус'), to: JT('в перекусы'), l: JT('П'), bg: 'rgba(175,82,222,.16)', ink: '#9B4DCA' },
};
const guessMeal = () => { const h = new Date().getHours(); return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 21 ? 'dinner' : 'snack'; };

const I = {
  mic: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  sync: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/></svg>',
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
  camera: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  sun: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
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
function fail(err) { console.error(err); toast(err?.message ? `${JT('Ошибка')}: ${err.message}` : JT('Что-то пошло не так')); }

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
  // цель нагрузки = стрейн, который у Сергея обычно соответствует цели активных ккал (медиана за 30 дней)
  try { const { data: g } = await sb.rpc('kaloria_strain_goal'); S.strainGoal = g == null ? null : Number(g); } catch { S.strainGoal = null; }
}
/* Активность — только Apple Watch (решение Сергея: калории и тренировки он ведёт в Apple).
   Whoop остаётся источником восстановления, сна, HRV и нагрузки, в бюджет калорий не идёт. */
async function loadActive(from, to = dayKey()) {
  const [a, m] = await Promise.all([
    sb.from('kaloria_activity').select('day,active_kcal').gte('day', from).lte('day', to),
    sb.from('kaloria_metrics').select('day,value,src').eq('key', 'active_kcal').neq('src', 'whoop').gte('day', from).lte('day', to),
  ]);
  const pw = S.P?.weights ? Object.entries(S.P.weights).sort(([x], [y]) => (x < y ? 1 : -1))[0]?.[1] : null;
  S.restKcal = mifflin(S.settings, Number(S.weights?.[0]?.kg) || Number(pw) || null);
  const out = {};
  for (const r of m.data || []) if (Number(r.value) > 0) out[r.day] = { v: Number(r.value), src: 'Apple Watch' };
  for (const r of a.data || []) if (Number(r.active_kcal) > 0) out[r.day] = { v: Number(r.active_kcal), src: 'Apple Watch' };
  return out;
}
async function loadDay() {
  S.bal = undefined; S.habE = undefined; if (FA.ready()) setTimeout(() => autoFastCheck().then((ch) => ch && render()), 50);
  const [e, a] = await Promise.all([
    sb.from('kaloria_entries').select('*').eq('day', S.day).order('created_at'),
    sb.from('kaloria_activity').select('*').eq('day', S.day).maybeSingle(),
  ]);
  if (e.error) throw e.error;
  S.entries = e.data; S.activity = a.data || null;
  try { S.actDay = (await loadActive(S.day, S.day))[S.day] || null; } catch { S.actDay = null; }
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
  const raw = S.actDay ? S.actDay.v : Number(S.activity?.active_kcal) || 0;
  const act = Math.round(raw * s.activity_pct / 100);
  const sum = (k) => S.entries.reduce((t, e) => t + Number(e[k]), 0);
  const eaten = sum('kcal');
  return { limit: s.kcal_limit, raw, act, eaten, p: sum('protein'), f: sum('fat'), c: sum('carbs'), remaining: s.kcal_limit + act - eaten };
}
const per = (food, grams) => ({
  kcal: food.kcal * grams / 100, protein: food.protein * grams / 100, fat: food.fat * grams / 100, carbs: food.carbs * grams / 100,
});
const defaultGrams = (f) => Number(f._lastGrams || f.serving_g || 100);

async function addEntry(food, grams, meal, ts = null, day = S.day) {
  const v = per(food, grams);
  const { error } = await sb.from('kaloria_entries').insert({
    user_id: S.user.id, day, meal, food_id: food.id ?? null, name: food.name, grams,
    kcal: round1(v.kcal), protein: round1(v.protein), fat: round1(v.fat), carbs: round1(v.carbs),
    ...(ts ? { created_at: new Date(ts).toISOString() } : {}),
  });
  if (error) throw error;
  await loadDay();
  return v.kcal;
}
const round1 = (n) => Math.round(n * 10) / 10;
const gNum = (v) => Number(String(v ?? '').trim().replace(',', '.'));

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
  if (!r.ok) throw new Error(JT('Open Food Facts не отвечает'));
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
const dur = (ms) => { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h} ${JT('ч')} ${pad(m % 60)} ${JT('мин')}` : `${m} ${JT('мин')}`; };
const clock = (ts) => new Date(ts).toLocaleTimeString(JK.loc, { hour: '2-digit', minute: '2-digit' });
const whenStr = (ts) => { const k = dayKey(new Date(ts)); return (k === dayKey() ? '' : k === addDays(dayKey(), -1) ? (JT('вчера')+' ') : parseDay(k).toLocaleDateString(JK.loc, { day: 'numeric', month: 'short' }) + ' ') + clock(ts); };
function fastState() {
  const c = S.fast; if (!c) return null;
  const start = new Date(c.started_at).getTime(), el = Date.now() - start, tgt = c.target_h * 3600e3;
  return { start, el, tgt, pct: Math.min(1, el / tgt), endAt: start + tgt, done: el >= tgt, target: c.target_h };
}
function fastSub(f) { return f.done ? `${JT('Цель')} ${f.target} ${JT('ч достигнута')} · +${dur(f.el - f.tgt)}` : `${JT('Осталось')} ${dur(f.tgt - f.el)} · ${JT('окончание в')} ${clock(f.endAt)}`; }
function tickFast() {
  const f = fastState(); if (!f) return;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('fEl', hm(f.el)); set('fSub', fastSub(f)); set('fsEl', hm(f.el)); set('fsLbl', f.done ? JT('цель достигнута') : `${JT('из')} ${f.target} ${JT('ч')}`);
  const bar = document.getElementById('fBar'); if (bar) bar.style.width = (f.pct * 100).toFixed(1) + '%';
  const arc = document.getElementById('fsArc'); if (arc) arc.setAttribute('stroke-dasharray', `${(f.pct * 2 * Math.PI * 92).toFixed(1)} 1000`);
}
setInterval(tickFast, 20000);
function fastCard() {
  if (S.day !== dayKey()) return '';
  const f = fastState(), target = S.settings.fast_target || 16, lm = S.lastMeal;
  if (f) return `<button class="card fast" data-act="fasting" aria-label="${JT('Голодание: открыть таймер')}">
      <span class="fh"><span class="k" style="color:var(--indigo)">${I.moon}${JT('Голодание')} · ${protoName(f.target)}</span><span class="s">${JT('с')} ${whenStr(f.start)}</span></span>
      <span class="fbig num" id="fEl">${hm(f.el)}</span>
      <span class="bar"><i id="fBar" style="width:${(f.pct * 100).toFixed(1)}%;background:${f.done ? 'var(--green)' : 'var(--indigo)'}"></i></span>
      <span class="s" id="fSub">${fastSub(f)}</span></button>`;
  return `<button class="card fast" data-act="fasting" aria-label="${JT('Голодание: открыть')}">
      <span class="fh"><span class="k" style="color:var(--indigo)">${I.moon}${JT('Голодание')} · ${protoName(target)}</span>${FA.autoOn() ? `<span class="fgo" style="background:var(--fill2);color:var(--indigo)">${JT('в')} ${clock(nextAutoStart())}</span>` : ('<span class="fgo">'+JT('Начать')+'</span>')}</span>
      <span class="s">${JT('Окно питания открыто')}${lm ? ` · ${JT('последний приём пищи в')} ${clock(lm)}` : ''}${FA.autoOn() ? ` · ${JT('голодание')} ${clock(nextAutoStart())}–${clock(nextAutoStart() + (S.settings.fast_target || 16) * 3600e3)}` : ''}</span></button>`;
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
const FA = {
  ready: () => !!(S.user && S.settings),
  autoOn: () => S.settings?.fast_auto !== false,
  autoTime: () => (/^\d{1,2}:\d{2}$/.test(S.settings?.fast_auto_time || '') ? S.settings.fast_auto_time : '21:00'),
  cur: () => (S.fast ? { start: Date.parse(S.fast.started_at), target: S.fast.target_h, auto: !!S.fast.auto } : null),
  target: () => S.settings.fast_target || 16,
  async start(ts, auto) { const { data, error } = await sb.from('kaloria_fasts').insert({ user_id: S.user.id, started_at: new Date(ts).toISOString(), target_h: FA.target(), auto }).select().single(); if (error) throw error; S.fast = data; },
  async restart(ts) { const iso = new Date(ts).toISOString(); const { error } = await sb.from('kaloria_fasts').update({ started_at: iso }).eq('id', S.fast.id); if (error) throw error; S.fast.started_at = iso; },
  async end(ts) {
    const r = ts - Date.parse(S.fast.started_at) < 60000 ? await sb.from('kaloria_fasts').delete().eq('id', S.fast.id)
      : await sb.from('kaloria_fasts').update({ ended_at: new Date(ts).toISOString() }).eq('id', S.fast.id);
    if (r.error) throw r.error; S.fast = null;
  },
  async hadSince(ts) { const iso = new Date(ts).toISOString(); const { data, error } = await sb.from('kaloria_fasts').select('id').or(`started_at.gte.${iso},ended_at.gt.${iso}`).limit(1); if (error) throw error; return !!data.length; },
  async foods(ts) {
    const { data, error } = await sb.from('kaloria_entries').select('day,created_at').gt('created_at', new Date(ts).toISOString()); if (error) throw error;
    return data.map((r) => ({ k: r.day, t: Date.parse(r.created_at) })).filter((x) => dayKey(new Date(x.t)) === x.k).map((x) => x.t).sort((a, b) => a - b);
  },
};
/* ---------- auto fasting: every evening at 21:00, ends after the target or at the first food ---------- */
function nextAutoStart(now = Date.now()) { const s = autoSched(now); return s + 864e5; }
function autoSched(now = Date.now()) { const [ah, am] = FA.autoTime().split(':').map(Number); const d = new Date(now); d.setHours(ah, am, 0, 0); if (d.getTime() > now) d.setDate(d.getDate() - 1); return d.getTime(); }
async function autoFastCheck() {
  if (S.autoBusy) return false;
  S.autoBusy = true;
  const before = JSON.stringify(FA.cur());
  try {
    const now = Date.now(), sched = autoSched(now), tgt = FA.target() * 3600e3;
    let c = FA.cur();
    if (c?.auto) {
      const foods = await FA.foods(c.start);
      // ate the same evening — the fast simply starts later; ate the next day — the fast is over
      const eve = foods.filter((t) => dayKey(new Date(t)) === dayKey(new Date(c.start))), late = foods.filter((t) => dayKey(new Date(t)) !== dayKey(new Date(c.start)));
      if (eve.length) await FA.restart(eve[eve.length - 1]);
      if (late.length) await FA.end(late[0]);
      c = FA.cur();
      if (c?.auto && now - c.start >= c.target * 3600e3) { await FA.end(c.start + c.target * 3600e3); c = null; }
    }
    if (!c && FA.autoOn() && !(await FA.hadSince(sched))) {
      const foods = await FA.foods(sched);
      const eve = foods.filter((t) => dayKey(new Date(t)) === dayKey(new Date(sched)));
      const late = foods.filter((t) => dayKey(new Date(t)) !== dayKey(new Date(sched)));
      const start = eve.length ? eve[eve.length - 1] : sched;
      if (late.length) { if (late[0] - start >= 3600e3) { await FA.start(start, true); await FA.end(late[0]); } }
      else if (now - start < tgt) await FA.start(start, true);
    }
    S.autoChecked = sched;
  } catch (e) { console.warn('auto fast', e); }
  finally { S.autoBusy = false; }
  return JSON.stringify(FA.cur()) !== before;
}
function autoFastTick() {
  if (!FA.ready()) return;
  const c = FA.cur();
  if (S.autoChecked !== autoSched() || (c?.auto && Date.now() - c.start >= c.target * 3600e3)) autoFastCheck().then((ch) => { if (ch) render(); });
}
setInterval(autoFastTick, 30000);
setTimeout(autoFastTick, 1500);
function sheetFasting() {
  const f = fastState(), target = S.settings.fast_target || 16, lm = S.lastMeal, C = 2 * Math.PI * 92;
  const chips = PROTOCOLS.map(([h, l]) => `<button class="chip ${target === h ? 'on' : ''}" data-act="proto" data-h="${h}">${l}</button>`).join('');
  const toLocal = (ts) => { const d = new Date(ts); return `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const H = S.fastHist || [], hist = H.slice(0, 7), week = H.filter((x) => x.end >= Date.now() - 7 * 864e5);
  const ok = week.filter((x) => x.end - x.start >= x.target * 3600e3).length;
  const avg = week.length ? week.reduce((t, x) => t + (x.end - x.start), 0) / week.length : 0;
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="close">${JT('Закрыть')}</button><div class="ttl">${JT('Голодание')}</div><span></span></div>
    <section class="card" style="display:flex;flex-direction:column;align-items:center;gap:10px">
      <div class="ring" style="width:220px;height:220px"><svg width="220" height="220" viewBox="0 0 220 220" role="img" aria-label="${JT('Прогресс голодания')}">
        <circle cx="110" cy="110" r="92" fill="none" stroke="var(--fill2)" stroke-width="18"/>
        <circle id="fsArc" cx="110" cy="110" r="92" fill="none" stroke="${f?.done ? 'var(--green)' : 'var(--indigo)'}" stroke-width="18" stroke-linecap="round" stroke-dasharray="${f ? (f.pct * C).toFixed(1) : 0} 1000" transform="rotate(-90 110 110)"/></svg>
        <div class="c"><span class="big num" id="fsEl" style="font-size:44px">${f ? hm(f.el) : '0:00'}</span><span class="lbl" id="fsLbl">${f ? (f.done ? JT('цель достигнута') : `${JT('из')} ${f.target} ${JT('ч')}`) : `${JT('цель')} ${target} ${JT('ч')}`}</span></div></div>
      ${f ? `<span class="muted" style="font-size:15px">${JT('Окончание в')} ${clock(f.endAt)}${dayKey(new Date(f.endAt)) !== dayKey() ? (' '+JT('завтра')) : ''}</span>` : ''}
    </section>
    ${f ? `<div class="list form"><div class="row"><label for="fStart">${JT('Начало')}</label><input id="fStart" type="datetime-local" data-ch="fstart" value="${toLocal(f.start)}" max="${toLocal(Date.now())}"></div></div>` : ''}
    ${f ? `<div class="list form"><div class="row"><label for="fEnd">${JT('Конец')}</label><input id="fEnd" type="datetime-local" data-ch="fend" value="${toLocal(f.endAt)}"></div></div>` : `<div class="list form"><div class="row"><label for="fAuto">${JT('Старт каждый вечер')}</label><input id="fAuto" type="time" data-ch="fauto" value="${FA.autoTime()}"></div></div><p class="foot" style="margin:0">${FA.autoOn() ? `${JT('Следующее голодание')}: ${clock(nextAutoStart())} → ${clock(nextAutoStart() + (S.settings.fast_target || 16) * 3600e3)}. ${JT('Начнётся само.')}` : JT('Автостарт выключен — включи ниже или начни вручную.')}</p>`}
    <div class="caption">${JT('Схема')}${f ? (' '+JT('— для следующего голодания')) : ''}</div>
    <div class="chips" style="margin-top:0">${chips}</div>
    ${f ? `<button class="primary" data-act="fastend">${JT('Закончить голодание')}</button><button class="link red" data-act="fastcancel" style="align-self:center">${JT('Отменить без сохранения')}</button>`
        : FA.autoOn() ? ('<button class="link" data-act="faststart" style="align-self:center">'+JT('Начать сейчас вручную')+'</button>') : `<button class="primary" data-act="faststart">${JT('Начать сейчас')}</button>${lm ? `<button class="secondary" data-act="faststart" data-at="${lm}">${JT('Начать с последнего приёма пищи')} · ${clock(lm)}</button>` : ''}`}
    ${hist.length ? `<div class="caption">${JT('История')}</div>
      <p class="foot" style="margin:0">${JT('За 7 дней')}: ${ok} ${JT('из')} ${week.length} ${JT('до цели · в среднем')} ${dur(avg)}</p>
      <div class="list">${hist.map((x) => { const okx = x.end - x.start >= x.target * 3600e3; return `<div class="row"><span class="grow"><span class="t">${new Date(x.end).toLocaleDateString(JK.loc, { weekday: 'short', day: 'numeric', month: 'short' })}</span><span class="s">${clock(x.start)} → ${clock(x.end)} · ${protoName(x.target)}</span></span><span class="num" style="color:${okx ? 'var(--green)' : 'var(--text2)'}">${dur(x.end - x.start)}</span></div>`; }).join('')}</div>` : ''}
    <div class="list"><button class="row" data-act="fastauto"><span class="grow"><span class="t">${JT('Автостарт в')} ${FA.autoTime()}</span><span class="s">${JT('Каждый вечер сам, до цели. Еда после старта: вечером — отсчёт сдвигается, утром — голодание заканчивается')}</span></span><b style="color:${FA.autoOn() ? 'var(--green)' : 'var(--text2)'}">${FA.autoOn() ? JT('Вкл') : JT('Выкл')}</b></button></div>
    <p class="foot">${JT('Вода, чай и чёрный кофе без сахара голодание не прерывают. Автоматическое голодание прерывается едой само. Если голодание начато вручную, Kaloria спросит: начать заново, закончить или не прерывать.')}</p>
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
          <div class="askhead"><b id="askT">${JT('Идёт голодание')} · ${hm(f.el)} ${JT('из')} ${f.target} ${JT('ч')}</b><span>${esc(food)} · ${fmt(kcal)} ${JT('ккал. Что сделать с голоданием?')}</span></div>
          <button data-ask="restart">${JT('Прервать и начать заново')}</button>
          <button data-ask="end">${JT('Закончить — открыть окно питания')}</button>
          <button data-ask="keep">${JT('Не прерывать — записываю задним числом')}</button>
        </div>
        <div class="askgroup"><button data-ask="cancel" class="b">${JT('Отмена')}</button></div>
      </div>`;
    const done = (v) => { box.remove(); resolve(v); };
    box.addEventListener('click', (ev) => { const b = ev.target.closest('[data-ask]'); if (b) { ev.stopPropagation(); ev.preventDefault(); done(b.dataset.ask); } });
    document.body.appendChild(box);
    box.querySelector('[data-ask="restart"]').focus();
  });
}
async function addWithFast(food, grams, meal, ts = null, day = S.day) {
  let choice = 'none';
  if (day === dayKey() && fastState() && !FA.cur()?.auto && (ts == null || ts > FA.cur().start)) { choice = await askFast(food.name, per(food, grams).kcal); if (choice === 'cancel') return null; }
  const k = await addEntry(food, grams, meal, ts, day);
  let note = '';
  if (choice === 'restart') { const ms = await endFast(); await startFast(Date.now()); note = ` · ${JT('голодание заново (было')} ${dur(ms)})`; }
  else if (choice === 'end') { const ms = await endFast(); note = ` · ${JT('голодание закончено')}: ${dur(ms)}`; }
  return { k, note };
}

/* ================= profile-like store over Supabase (metrics, alcohol, morning) ================= */
const settings = () => S.settings;
async function loadExtras() {
  const from = addDays(dayKey(), -60);
  const [m, w, a, al, mo] = await Promise.all([
    sb.from('kaloria_metrics').select('day,key,value,src').gte('day', from),
    sb.from('kaloria_weights').select('day,kg').gte('day', from),
    sb.from('kaloria_activity').select('day,active_kcal,steps').gte('day', from),
    sb.from('kaloria_alcohol').select('day,had').gte('day', from),
    morningGet(),
  ]);
  const P = { metrics: {}, weights: {}, activity: {}, alcohol: {}, morning: null };
  for (const r of m.data || []) (P.metrics[r.day] ||= {})[r.key] = { v: Number(r.value), src: r.src };
  for (const r of w.data || []) P.weights[r.day] = Number(r.kg);
  for (const r of a.data || []) P.activity[r.day] = { kcal: Number(r.active_kcal), steps: r.steps };
  for (const r of al.data || []) P.alcohol[r.day] = r.had;
  P.morning = mo.data?.state && Object.keys(mo.data.state).length ? mo.data.state : { levels: { tyson: 10 }, variants: { tyson: 0 }, log: {}, deload: true, active: ['tyson'], v2: true };
  P.morning.levels ||= {}; P.morning.variants ||= {}; P.morning.log ||= {};
  S.P = P;
}
/* Утро и зал: строки по дням в kaloria_morning_days/_profile; приложения работают через RPC в прежнем формате состояния */
const morningGet = () => sb.rpc('kaloria_morning_get').then((r) => ({ error: r.error, data: r.data && r.data.levels ? { state: r.data } : null }));
const morningPut = (state) => sb.rpc('kaloria_morning_put', { p_state: state });
/* Утро и зал хранятся одним JSON в kaloria_morning, его же правит My Day.
   Чтобы устройство со старой копией не затирало чужие отметки: перед записью берём свежую версию с сервера
   и сливаем по дням — побеждает день с более поздней правкой (ts). Новые пустые дни ts не получают. */
function mergeMorning(srv, loc) {
  if (!srv || !Object.keys(srv).length) return loc;
  const out = (loc.ts || 0) > (srv.ts || 0) ? { ...srv, ...loc } : { ...loc, ...srv };
  out.log = { ...(srv.log || {}) };
  for (const [k, D] of Object.entries(loc.log || {})) { const o = out.log[k]; if (!o || (D?.ts || 0) > (o.ts || 0)) out.log[k] = D; }
  out.levels ||= {}; out.variants ||= {};
  return out;
}
let mQueue = Promise.resolve();
function saveMorning(touch = true) {
  if (touch && S.P?.morning) { const now = Date.now(), D = S.P.morning.log?.[curMorningKey()]; if (D) D.ts = now; S.P.morning.ts = now; }
  mQueue = mQueue.then(async () => {
    // сервер сам принимает только более свежие правки по каждому дню и возвращает итог
    const { data: srv, error } = await morningPut(S.P.morning);
    if (error) return fail(error);
    const merged = mergeMorning(srv, S.P.morning);
    if (JSON.stringify(merged) !== JSON.stringify(S.P.morning)) { S.P.morning = merged; if (!S.stack.length) render(); }
  });
  return mQueue;
}
async function loadMorning() {
  await mQueue;
  const { data, error } = await morningGet();
  if (error || !data?.state || !S.P) return;
  const M = mergeMorning(data.state, S.P.morning);
  M.levels ||= {}; M.variants ||= {}; M.log ||= {};
  S.P.morning = M;
}

/* ---------- morning routine ---------- */
const EX_BASE = [
  { id: 'tyson', perLeg: false, mult: 1, names: [JT('Отжимания Тайсона'), JT('Тайсон с паузой внизу'), JT('Тайсон с хлопком')],
    tips: [JT('Классически — на кулаках, корпус прямой как доска, быстрый темп вниз-вверх. Болят запястья — делай на ладонях.'), JT('Внизу задержись на 1 секунду, грудь в 2–3 см от пола.'), JT('Взрывной толчок, хлопок, мягкое приземление на согнутые руки.')] },
  { id: 'climber', perLeg: false, mult: 1, names: [JT('Скалолаз'), JT('Скалолаз крест-накрест'), JT('Скалолаз с отжиманием')],
    tips: [JT('Упор лёжа, таз не задирай, колено к груди поочерёдно, темп ровный.'), JT('Колено тянешь к противоположному локтю.'), JT('Каждые 4 шага — одно отжимание.')] },
  { id: 'squat', perLeg: false, mult: 1, names: [JT('Приседания'), JT('Приседания с паузой'), JT('Прыжковые приседания')],
    tips: [JT('Стопы на ширине плеч, вес на пятках, спина прямая, бёдра до параллели с полом.'), JT('Внизу пауза 2 секунды, без отбива.'), JT('Из приседа — прыжок вверх, приземление в присед.')] },
  { id: 'burpee', perLeg: false, mult: 0.6, names: [JT('Бёрпи'), JT('Бёрпи с отжиманием'), JT('Бёрпи с прыжком колени к груди')],
    tips: [JT('Присед, руки на пол, ноги назад в упор, обратно в присед, прыжок вверх.'), JT('В упоре — одно полное отжимание.'), JT('Вверху — прыжок с подтягиванием коленей к груди.')] },
  { id: 'squatknee', perLeg: false, mult: 1, names: [JT('Присед + колено к локтю'), JT('Присед + колено к локтю с паузой'), JT('Прыжковый присед + колено к локтю')],
    tips: [JT('Руки за головой. Присед до параллели, на подъёме подними колено к противоположному локтю, корпус скручивается. Чередуй стороны, считай общее количество.'), JT('Внизу приседа — пауза 2 секунды, касание колено-локоть без рывка.'), JT('Из приседа — небольшой прыжок, приземлился и сразу колено к локтю.')] },
  { id: 'kneeclap', perLeg: false, mult: 1, names: [JT('Подъём колена с хлопком'), JT('Высокое колено с хлопком'), JT('Быстрые колени с хлопком')],
    tips: [JT('Стоя, подними колено до уровня пояса и хлопни ладонями под ним. Корпус прямой, опорная нога чуть согнута. Считай общее количество, обе ноги вместе.'), JT('Колено выше пояса, на верхней точке задержка 1 секунду.'), JT('Темп как при беге на месте, хлопок под каждым коленом.')] },
  { id: 'sidecrunch', perLeg: false, mult: 1, names: [JT('Боковой наклон: локоть к колену'), JT('Боковой наклон с паузой'), JT('Боковой наклон на одной ноге')],
    tips: [JT('Стоя, руки за головой. Подними колено вбок и наклонись к нему, касание локтем той же стороны — работают косые мышцы. Считай общее количество, обе стороны вместе.'), JT('В точке касания держи 2 секунды.'), JT('Делай все повторы на одну сторону, не ставя ногу на пол между ними.')] },
  { id: 'kneepush', perLeg: false, mult: 1, names: [JT('Колено против рук'), JT('Колено против рук с удержанием'), JT('Колено против рук медленно')],
    tips: [JT('Стоя, подними колено, ладонями дави на него вниз, а коленом сопротивляйся, затем опусти. Пресс и бедро работают против рук. Считай общее количество, обе ноги вместе.'), JT('Держи давление 3 секунды на каждый повтор.'), JT('Подъём и опускание по 3 секунды, руки давят всё время.')] },
  { id: 'lungeknee', perLeg: false, mult: 1, names: [JT('Выпад назад + колено вверх'), JT('Выпад назад + колено вверх с паузой'), JT('Выпад назад + прыжок с коленом')],
    tips: [JT('Шаг назад в выпад, оба колена под 90°, руки работают как при беге. Отталкиваясь задней ногой, выноси её коленом вперёд до пояса. Считай общее количество, обе ноги вместе.'), JT('Наверху с поднятым коленом задержись на 1 секунду, держи равновесие.'), JT('Из выпада выпрыгивай вверх с коленом. Мягко приземляйся.')] },
  { id: 'pushup', perLeg: false, mult: 1, names: [JT('Отжимания с колен'), JT('Отжимания классические'), JT('Отжимания с паузой внизу')],
    tips: [JT('Упор на колени и ладони, ладони чуть шире плеч. Корпус прямой от колен до головы, грудь опускай до 5 см от пола, локти под 45° к телу.'), JT('Упор на носки, тело прямой доской — таз не проваливается и не задирается.'), JT('Внизу задержись на 2 секунды, затем мощно вверх.')] },
  { id: 'glutebridge', perLeg: false, mult: 1, names: [JT('Ягодичный мостик'), JT('Ягодичный мостик с паузой'), JT('Ягодичный мостик на одной ноге')],
    tips: [JT('Лёжа на спине, стопы у таза на ширине бёдер. Поднимай таз за счёт ягодиц до прямой линии колени–таз–плечи, поясницу не прогибай.'), JT('Наверху сожми ягодицы и держи 2 секунды.'), JT('Одна нога вытянута вверх, поднимай таз на опорной. Считай общее количество, обе ноги вместе.')] },
];
// свои упражнения из описания: хранятся в профиле Утра (M.custom), видны во всех трёх приложениях
const customEX = (M) => (Array.isArray(M?.custom) ? M.custom : []).filter((c) => c && c.id).map((c) => ({ id: c.id, custom: true, perLeg: false, mult: Number(c.mult) || 1, unit: c.unit === 'sec' ? 'sec' : 'reps',
  names: c.names?.length ? c.names : [c.name || JT('Упражнение')], tips: c.tips?.length ? c.tips : [c.tip || ''] }));
const exAll = () => [...EX_BASE, ...customEX(S.P?.morning)];
const DEFAULT_ACTIVE = ['tyson'];
const activeEX = () => exAll().filter((ex) => (S.P.morning.active || DEFAULT_ACTIVE).includes(ex.id));
const planIds = (d) => Object.keys(d?.plan || {});
const dayFull = (d) => !!d && planIds(d).length > 0 && planIds(d).every((id) => d.res?.[id] === 'ok' || d.res?.[id] === 'fail');
const daySkipped = (d) => !!d && planIds(d).length > 0 && planIds(d).every((id) => d.res?.[id] === 'skip');
const dayClosed = (d) => !!d && planIds(d).length > 0 && planIds(d).every((id) => d.res?.[id]);
const curMorningKey = () => (S.mday && S.mday < dayKey() ? S.mday : dayKey());
function morningLog(k) {
  if (k >= dayKey()) return ensureMorning(k);
  const M = S.P.morning;
  if (!M.log[k]) {
    const later = Object.keys(M.log).filter((d) => d > k).sort()[0];
    const base = later ? M.log[later].plan : null;
    M.log[k] = { deload: false, checks: {}, sets: {}, res: {}, retro: true,
      plan: base ? JSON.parse(JSON.stringify(base)) : Object.fromEntries(activeEX().map((ex) => [ex.id, { level: M.levels[ex.id] ?? START_LEVEL, variant: M.variants[ex.id] || 0, ...planFor(ex, M.levels[ex.id] ?? START_LEVEL, false) }])) };
  }
  return M.log[k];
}
function bumpLevel(id, dir) {
  const M = S.P.morning, ex = exAll().find((e) => e.id === id); if (!ex) return;
  M.levels[id] = (M.levels[id] ?? START_LEVEL) + dir;
  if (dir > 0 && M.levels[id] > 35 && M.variants[id] < ex.names.length - 1) { M.variants[id] += 1; M.levels[id] = 10; }
  M.levels[id] = Math.max(1, Math.min(35, M.levels[id]));
  const T = M.log[dayKey()];
  if (T?.plan[id] && !T.plan[id].custom && !T.res[id] && !T.sets[id]) T.plan[id] = { level: M.levels[id], variant: M.variants[id] || 0, ...planFor(ex, M.levels[id], T.deload) };
}
// a past day marked or unmarked after today's plan already exists: apply / revert its +1 now
function retroApply(k, id, wasOk) {
  if (k >= dayKey()) return;
  const D = S.P.morning.log[k]; if (!D || D.deload) return;
  const later = Object.keys(S.P.morning.log).some((d) => d > k && d < dayKey() && S.P.morning.log[d].res?.[id] === 'ok');
  if (later) return;
  const isOk = D.res[id] === 'ok';
  if (isOk && !wasOk && !D.applied?.[id]) { bumpLevel(id, 1); (D.applied ||= {})[id] = true; }
  if (!isOk && wasOk && D.applied?.[id]) { bumpLevel(id, -1); D.applied[id] = false; }
}
const START_LEVEL = 5;
function planFor(ex, level, deload) {
  let sets, reps;
  if (level <= 20) { sets = 1; reps = level; }
  else if (level <= 29) { sets = 2; reps = level - 9; }
  else { sets = 3; reps = Math.min(20, level - 15); }
  reps = Math.max(1, Math.round(reps * ex.mult * (deload ? 0.6 : 1)));
  return { sets, reps };
}
function morningDayIndex() { return Object.values(S.P.morning.log).filter((d) => d.closed).length; }
// схема, которую пользователь выбрал сам (кнопки подходов/повторов): M.form[id] = { sets, reps }
// переносится на следующие дни: подходы те же, повторы +1 после полностью выполненного дня
function carriedPlan(M, ex, prev, deload) {
  const f = M.form?.[ex.id]; if (!f) return null;
  const inc = prev && !prev.deload && prev.res?.[ex.id] === 'ok' ? 1 : 0;
  f.reps = Math.max(1, Math.min(100, (f.reps || 1) + inc));
  return { level: M.levels[ex.id], variant: M.variants[ex.id], sets: f.sets, reps: Math.max(1, Math.round(f.reps * (deload ? 0.6 : 1))), custom: true };
}
function ensureMorning(k = dayKey()) {
  const M = S.P.morning;
  if (M.log[k]) return M.log[k];
  // apply results of the most recent previous log to levels
  const prevKey = Object.keys(M.log).filter((d) => d < k).sort().pop();
  const prev = prevKey && M.log[prevKey];
  for (const ex of exAll()) {
    M.levels[ex.id] ??= START_LEVEL; M.variants[ex.id] ??= 0;
    // уровень нового дня выводится из плана предыдущего дня (+1, если сделал), а не из общего счётчика:
    // так Kaloria, My Day и Таски-Доски получают один и тот же план и не повышают уровень дважды
    const pp = prev?.plan?.[ex.id];
    if (pp?.level != null) { M.levels[ex.id] = pp.level; M.variants[ex.id] = pp.variant ?? M.variants[ex.id]; }
    if (prev && !prev.deload && prev.res?.[ex.id] === 'ok') {
      M.levels[ex.id] += 1;
      if (M.levels[ex.id] > 35 && M.variants[ex.id] < ex.names.length - 1) { M.variants[ex.id] += 1; M.levels[ex.id] = 10; }
      M.levels[ex.id] = Math.min(M.levels[ex.id], 35);
      (prev.applied ||= {})[ex.id] = true;
    }
  }
  const doneDays = Object.values(M.log).filter(dayFull).length;
  const deload = !!M.deload && doneDays > 0 && doneDays % 7 === 6;
  M.log[k] = { deload, checks: {}, sets: {}, res: {}, plan: Object.fromEntries(activeEX().map((ex) => [ex.id, carriedPlan(M, ex, prev, deload) || { level: M.levels[ex.id], variant: M.variants[ex.id], ...planFor(ex, M.levels[ex.id], deload) }])) };
  const cut = addDays(k, -120); for (const d of Object.keys(M.log)) if (d < cut) delete M.log[d];
  return M.log[k];
}
let restTimer = null;
function startRest(sec = 45) {
  clearInterval(restTimer?.id);
  const end = Date.now() + sec * 1000;
  const tick = () => {
    const el = document.getElementById('restBox'); const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    if (el) { el.classList.remove('hidden'); el.querySelector('b').textContent = `0:${pad(left)}`; el.querySelector('i').style.width = (left / sec * 100) + '%'; }
    if (left <= 0) { clearInterval(restTimer?.id); if (el) el.classList.add('hidden'); navigator.vibrate?.([80, 60, 80]); }
  };
  restTimer = { id: setInterval(tick, 250) }; tick();
}
function morningStreak() {
  const L = S.P.morning.log; let n = 0, k = dayKey();
  const full = dayFull;
  if (!full(L[k])) k = addDays(k, -1);
  while (full(L[k]) || L[k]?.sick || L[k]?.off) { if (full(L[k])) n++; k = addDays(k, -1); } // выходной и день болезни не считаются и не прерывают серию
  return n;
}
/* ---------- gym: cardio + 6x Alpha ---------- */
const ALPHA = [['legpress', JT('Жим ногами')], ['pulldown', JT('Тяга сверху')], ['chest', JT('Жим от груди')], ['legpress', JT('Жим ногами')], ['row', JT('Тяга сидя')], ['shoulder', JT('Жим над головой')]];
const CARDIO = [['rower', JT('Гребля')], ['run', JT('Бег')], ['walk', JT('Ходьба')], ['interval', JT('Интервалы')]];
const CARDIO_DEF = { rower: { min: 10, res: 5 }, run: { min: 20 }, walk: { min: 30 }, interval: { run: 4, walk: 4, reps: 3 } };
const KG_STEP = 2.5;
function gymState() { const M = S.P.morning; M.gym ||= { log: {} }; return M.gym; }
function gymBefore(k) { const L = gymState().log; return Object.keys(L).filter((x) => x < k).sort().reverse().map((x) => [x, L[x]]); }
function alphaSuggest(k, i) {
  const h = gymBefore(k).map(([, d]) => d.alpha?.[i]).filter((a) => a && a.reps > 0 && a.kg > 0);
  if (!h.length) return { kg: null, up: false };
  const up = h.length >= 2 && h[0].reps >= 14 && h[1].reps >= 14 && h[0].kg === h[1].kg;
  return { kg: up ? Math.round((h[0].kg * 1.05) / KG_STEP) * KG_STEP : h[0].kg, up, from: h[0].kg };
}
function cardioLast(k, t) { for (const [, d] of gymBefore(k)) if (d.cardio?.[t]) return { ...d.cardio[t] }; return { ...CARDIO_DEF[t] }; }
const cardioMin = (t, c) => (t === 'interval' ? (c.run + c.walk) * c.reps : c.min);
function gymDay(k, create) {
  const G = gymState();
  if (!G.log[k] && create) G.log[k] = { cardio: {}, alpha: ALPHA.map((_, i) => ({ kg: alphaSuggest(k, i).kg, reps: 0 })) };
  return G.log[k] || null;
}
const alphaDone = (d) => (d?.alpha || []).filter((a) => a.reps > 0).length;
function nextAlpha(k) {
  const last = [[k, gymState().log[k]], ...gymBefore(k)].find(([, d]) => alphaDone(d) > 0);
  return last ? addDays(last[0], 3) : null;
}
const curGymKey = () => S.gday || dayKey();
const sportSeg = () => `<div class="seg" style="grid-template-columns:1fr 1fr;height:36px;margin:0 0 14px"><button class="${S.sport !== 'gym' ? 'on' : ''}" data-act="sport" data-v="morning">${JT('Утро')}</button><button class="${S.sport === 'gym' ? 'on' : ''}" data-act="sport" data-v="gym">${JT('Спорт')}</button></div>`;
function viewGym() {
  ensureHabits();
  const today = dayKey(), k = curGymKey(), isToday = k === today, d = gymDay(k, false);
  const C = d?.cardio || {}, mins = Object.entries(C).reduce((t, [ty, c]) => t + cardioMin(ty, c), 0);
  const chips = CARDIO.map(([t, n]) => `<button class="chip ${C[t] ? 'on' : ''}" data-act="gc" data-t="${t}">${n}${C[t] ? ' ✓' : ''}</button>`).join('');
  const st = (t, f, v, unit, dd, label) => `<div class="gstep"><button class="bt" data-act="gcv" data-t="${t}" data-f="${f}" data-d="${-dd}" aria-label="${label}: ${JT('меньше')}">${I.minus}</button><span class="num"><b>${v}</b> ${unit}</span><button class="bt" data-act="gcv" data-t="${t}" data-f="${f}" data-d="${dd}" aria-label="${label}: ${JT('больше')}">${I.plus}</button></div>`;
  const rows = CARDIO.filter(([t]) => C[t]).map(([t, n]) => {
    const c = C[t];
    if (t === 'rower') return `<div class="grow2"><div class="gname">${n}</div>${st(t, 'min', c.min, JT('мин'), 1, JT('Минуты'))}
      <div class="gres" role="group" aria-label="${JT('Сопротивление')} ${c.res} ${JT('из')} 10">${Array.from({ length: 10 }, (_, i) => `<button class="${i < c.res ? 'on' : ''}" data-act="gres" data-v="${i + 1}" aria-label="${JT('Сопротивление')} ${i + 1}"></button>`).join('')}</div><div class="muted" style="font-size:13px">${JT('Сопротивление')} ${c.res}/10</div></div>`;
    if (t === 'interval') return `<div class="grow2"><div class="gname">${n} <span class="muted">· ${cardioMin(t, c)} ${JT('мин')}</span></div>${st(t, 'run', c.run, JT('мин бег'), 1, JT('Бег'))}${st(t, 'walk', c.walk, JT('мин шаг'), 1, JT('Шаг'))}${st(t, 'reps', c.reps, JT('повт.'), 1, JT('Повторы'))}</div>`;
    return `<div class="grow2"><div class="gname">${n}</div>${st(t, 'min', c.min, JT('мин'), 5, JT('Минуты'))}</div>`;
  }).join('');
  const xrows = Object.entries(C).filter(([t]) => isXAct(t)).map(([t, c]) => `<div class="grow2"><div class="gname" style="display:flex;justify-content:space-between;align-items:center">${esc(c.name || t.slice(2))}<button class="link" data-act="gxdel" data-t="${esc(t)}" style="font-size:15px;color:var(--text2)">${JT('Убрать')}</button></div>${st(esc(t), 'min', c.min, JT('мин'), 5, esc(c.name || ''))}</div>`).join('');
  const recent = recentActs(k);
  const alpha = ALPHA.map(([, n], i) => {
    const a = d?.alpha?.[i] || { kg: alphaSuggest(k, i).kg, reps: 0 }, sg = alphaSuggest(k, i);
    const badge = a.reps >= 14 ? '<span class="gok">14+ ✓</span>' : a.reps > 0 ? '<span class="gok">✓</span>' : sg.up ? `<span class="gup">↑ +5% ${JT('к')} ${kg1(sg.from)}</span>` : '';
    return `<div class="grow2 ${a.reps > 0 ? 'done' : ''}"><div class="gname">${i + 1}. ${n} ${badge}</div>
      <div class="gpair"><div class="gstep"><button class="bt" data-act="ga" data-i="${i}" data-d="${-KG_STEP}" aria-label="${n}: ${JT('вес меньше')}">${I.minus}</button>
        <span class="num"><input class="gkg" data-ch="gkg" data-i="${i}" type="text" inputmode="decimal" value="${a.kg != null ? String(a.kg).replace('.', ',') : ''}" placeholder="—" aria-label="${n}: ${JT('вес, кг')}"> ${JT('кг')}</span>
        <button class="bt" data-act="ga" data-i="${i}" data-d="${KG_STEP}" aria-label="${n}: ${JT('вес больше')}">${I.plus}</button></div>
      <div class="gstep"><button class="bt" data-act="gr" data-i="${i}" data-d="-1" aria-label="${n}: ${JT('повторов меньше')}">${I.minus}</button><span class="num"><b>${a.reps || '—'}</b> ${JT('повт.')}</span><button class="bt" data-act="gr" data-i="${i}" data-d="1" aria-label="${n}: ${JT('повторов больше')}">${I.plus}</button></div></div></div>`;
  }).join('');
  const nx = nextAlpha(k), done = alphaDone(d);
  const rest = nx && done === 0 && nx > k ? `<p class="foot" style="margin:8px 0 0;color:var(--orange)">${JT('Рано: следующая Alpha не раньше')} ${esc(parseDay(nx).toLocaleDateString(JK.loc, { weekday: 'short', day: 'numeric', month: 'short' }))} — ${JT('мышцам нужно 2–3 дня.')}</p>`
    : nx && done > 0 ? `<p class="foot" style="margin:8px 0 0">${JT('Следующая Alpha — не раньше')} ${esc(parseDay(nx).toLocaleDateString(JK.loc, { weekday: 'short', day: 'numeric', month: 'short' }))}.</p>` : '';
  return `<main class="view">
    ${sportSeg()}
    <header class="head"><div><div class="eyebrow">${esc(parseDay(k).toLocaleDateString(JK.loc, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><h1>${JT('Спорт')}</h1></div>
      <div class="btns"><button class="round" data-act="gprev" aria-label="${JT('Предыдущий день')}">${I.left}</button>
      <button class="round" data-act="gnext" aria-label="${JT('Следующий день')}" ${isToday ? 'disabled' : ''}>${I.right}</button></div></header>
    <section class="card gcard"><div class="ghead"><b>${JT('Кардио')}</b><span class="muted">${mins ? mins + (' '+JT('мин')) : JT('выбери вид')}</span></div>
      <div class="chips gchips">${chips}</div>${rows}${xrows}${whoopWorkouts(k)}</section>
    <section class="card gcard"><div class="ghead"><b>6× Alpha</b><span class="muted">${done}/6</span></div>
      <p class="foot" style="margin:0 0 6px">1 ${JT('подход на тренажёр · 10–14 повторов до отказа · 5 с на повтор (3 с вниз) · без отдыха между тренажёрами. 14+ повторов два раза подряд → +5% веса.')}</p>
      ${alpha}${rest}</section>
    <section class="card gcard"><div class="ghead"><b>${JT('Добавить занятие')}</b><span class="muted">${JT('словами или голосом')}</span></div>
      <label class="sr" for="actText">${JT('Чем занимался')}</label>
      <textarea id="actText" class="mtext" style="min-height:70px" data-in="acttext" placeholder="${JT('Например: час тенниса, 30 минут плавания, йога 20 минут')}">${esc(S.actText || '')}</textarea>
      <div class="mrow">${SR ? `<button type="button" class="micbtn" data-act="dictate" data-t="actText" aria-pressed="false">${I.mic}<span>${JT('Надиктовать')}</span></button>` : ''}
        <button type="button" class="link b" data-act="gxadd" style="margin-left:auto;font-size:17px">${JT('Добавить')}</button></div>
      <div id="actErr"></div>
      ${recent.length ? `<div class="ghead" style="margin-top:10px"><b>${JT('За 30 дней')}</b><span class="muted">${JT('в одно касание')}</span></div>
      <div class="list" style="margin:0">${recent.map((r) => `<button class="row" data-act="gxrecent" data-t="${esc(r.t)}"><span class="grow"><span class="t">${esc(r.name)}</span><span class="s">${r.min} ${JT('мин')} · ${esc(parseDay(r.day).toLocaleDateString(JK.loc, { day: 'numeric', month: 'short' }))}</span></span><span style="color:var(--blue);display:flex">${I.plusC}</span></button>`).join('')}</div>` : ''}
    </section>
  </main>`;
}
// свои занятия (теннис, плавание…) лежат в том же cardio дня под ключом «x:название» — их минуты и цвет дня считаются как кардио во всех приложениях
const isXAct = (t) => t.startsWith('x:');
const xKey = (name) => 'x:' + String(name).trim().toLowerCase();
const CARDIO_ALL = () => new Set(CARDIO.map(([t]) => t));
function recentActs(k) {
  const L = gymState().log, cur = L[k]?.cardio || {}, seen = new Set(), out = [];
  const from = addDays(dayKey(), -30);
  for (const day of Object.keys(L).sort().reverse()) {
    if (day < from) break;
    for (const [t, c] of Object.entries(L[day]?.cardio || {})) {
      const name = isXAct(t) ? c.name || t.slice(2) : (CARDIO.find(([x]) => x === t)?.[1]);
      if (!name || t === 'interval' || seen.has(t) || cur[t]) continue;
      seen.add(t); out.push({ t, name, min: cardioMin(t, c), day, c });
    }
    if (out.length >= 8) break;
  }
  return out.slice(0, 8);
}
const gymActions = {
  async gxadd(el) {
    dictStop();
    const text = ($('#actText')?.value || S.actText || '').trim(); S.actText = text;
    if (text.length < 3) return toast(JT('Опиши, чем занимался'));
    el.disabled = true; el.textContent = JT('Разбираю…');
    const { data, error } = await sb.functions.invoke('kaloria-coach', { body: { mode: 'activity', text } });
    el.disabled = false; el.textContent = JT('Добавить');
    let msg = '';
    if (error) { try { msg = (await error.context?.json())?.message; } catch {} msg ||= JT('Не получилось разобрать. Попробуй ещё раз.'); }
    else if (!data?.items?.length) msg = data?.unclear || JT('Не понял, что за занятие. Назови вид и сколько минут.');
    if (msg) { const e2 = $('#actErr'); if (e2) e2.innerHTML = `<p class="foot" style="color:var(--orange);margin:6px 0 0">${esc(msg)}</p>`; return; }
    const k = curGymKey(), d = gymDay(k, true);
    for (const x of data.items) {
      if (x.type && CARDIO_ALL().has(x.type)) d.cardio[x.type] = { ...cardioLast(k, x.type), min: x.min };
      else d.cardio[xKey(x.name)] = { name: x.name, min: x.min };
    }
    S.actText = ''; render(); await saveSport();
    toast((JT('Добавлено:')+' ') + data.items.map((x) => `${x.name} ${x.min} ${JT('мин')}`).join(', '));
  },
  async gxrecent(el) {
    const k = curGymKey(), r = recentActs(k).find((x) => x.t === el.dataset.t); if (!r) return;
    gymDay(k, true).cardio[r.t] = JSON.parse(JSON.stringify(r.c)); render(); await saveSport(); toast(`${r.name} · ${r.min} ${JT('мин')}`);
  },
  async gxdel(el) { const d = gymDay(curGymKey(), true); delete d.cardio[el.dataset.t]; render(); await saveSport(); },
  sport(el) { S.sport = el.dataset.v; render(); },
  gprev() { S.gday = addDays(curGymKey(), -1); render(); },
  gnext() { const n = addDays(curGymKey(), 1); S.gday = n >= dayKey() ? null : n; render(); },
  async gc(el) { const k = curGymKey(), d = gymDay(k, true), t = el.dataset.t; if (d.cardio[t]) delete d.cardio[t]; else d.cardio[t] = cardioLast(k, t); render(); await saveSport(); },
  async gcv(el) {
    const c = gymDay(curGymKey(), true).cardio[el.dataset.t], f = el.dataset.f;
    c[f] = Math.max(1, Math.min(f === 'reps' ? 20 : 300, (c[f] || 0) + Number(el.dataset.d))); render(); await saveSport();
  },
  async gres(el) { const c = gymDay(curGymKey(), true).cardio.rower; if (c) { c.res = Number(el.dataset.v); render(); await saveSport(); } },
  async ga(el) {
    const a = gymDay(curGymKey(), true).alpha[el.dataset.i];
    a.kg = Math.max(0, Math.round(((a.kg || 0) + Number(el.dataset.d)) * 10) / 10); render(); await saveSport();
  },
  async gr(el) {
    const a = gymDay(curGymKey(), true).alpha[el.dataset.i], dd = Number(el.dataset.d);
    a.reps = a.reps === 0 && dd > 0 ? 10 : Math.max(0, Math.min(40, a.reps + dd)); render(); await saveSport();
  },
};
async function onGymKg(el) {
  const v = Number(String(el.value).trim().replace(',', '.'));
  const a = gymDay(curGymKey(), true).alpha[el.dataset.i];
  a.kg = el.value.trim() === '' ? null : Number.isFinite(v) && v >= 0 && v <= 500 ? v : a.kg;
  render(); await saveSport();
}
const saveSport = () => { const G = gymState(); (G.ts ||= {})[curGymKey()] = Date.now(); return saveMorning(false); }; // правка зала помечает только свой день
/* ---------- habits: morning, gym, alcohol — 7-day card on Today and 6-week calendars in Analytics ---------- */
const HAB_WEEKS = 6;
function abvOf(name) {
  const n = String(name).toLowerCase();
  if (/коньяк|водк|виски|(^|[^а-яё])ром([^а-яё]|$)|(^|[^а-яё])джин|текил|бренди|граппа|абсент|кальвадос|whisk|vodka|\brum\b|\bgin\b|tequila|cognac|brandy/.test(n)) return 40;
  if (/ликёр|ликер|портвейн|херес|вермут|мартини|кампари/.test(n)) return 18;
  if (/саке|sake/.test(n)) return 15;
  if (/коктейл|апероль|шприц|негрони|сангри|spritz|aperol/.test(n)) return 10;
  if (/пив|сидр|beer|cider/.test(n)) return 5;
  return 12;
}
const portionsOf = (items) => items.reduce((t, e) => t + (Number(e.grams) * abvOf(e.name) / 100 * 0.789) / 10, 0);
const HAB_TINT = { food: 'color-mix(in srgb, #97C459 12%, var(--fill2))', mor: 'color-mix(in srgb, #EF9F27 16%, var(--fill2))', gym: 'color-mix(in srgb, #378ADD 16%, var(--fill2))' };
function ensureHabits() {
  if (S.habE !== undefined || S.habLoading) return;
  S.habLoading = true;
  loadHabits().catch(() => { S.habE = {}; }).finally(() => { S.habLoading = false; if (!S.stack.length) render(); });
}
function alcCell(k) {
  const today = dayKey(), manual = S.P.alcohol[k] === true || S.P.alcohol[k] === false;
  if (k === today && !manual) return null;
  const al = alcoholOf(k, S.habE?.[k]), p = portionsOf(al.items);
  if (al.v === false) return { c: '#97C459', t: JT('трезвый') };
  // трезвый — зелёный, дальше по числу порций: светло-оранжевый → оранжевый → красный → тёмно-красный
  if (al.v === true) return { c: p >= 7 ? '#A32D2D' : p >= 5 ? '#E24B4A' : p >= 3 ? '#F08A3C' : '#F8C27E', t: p ? `${p.toFixed(1).replace('.', ',')} ${JT('порц.')}` : JT('был алкоголь') };
  return null;
}
// Еда: итог дня против лимита (базовый лимит + учтённая доля Move с Apple Watch в этот день)
function foodLimit(k) { const s = S.settings; return (s.kcal_limit || 0) + Math.round((S.actH?.[k] || 0) * (s.activity_pct ?? 0) / 100); }
function foodCell(k) {
  const E = S.habE?.[k], today = dayKey();
  if (!E?.length) return k < today && Object.keys(S.habE || {}).some((d) => d < k) ? { c: HAB_TINT.food, t: JT('не записывал') } : null;
  const eaten = Math.round(E.reduce((t, e) => t + (Number(e.kcal) || 0), 0)), lim = foodLimit(k), d = eaten - lim;
  const tail = `${eaten} ${JT('из')} ${lim} ${JT('ккал')}`;
  if (k === today) return d <= 0 ? { c: '#C9E2A6', t: `${JT('пока в норме')} · ${tail}` } : { c: d > 300 ? '#F08A3C' : '#F8C27E', t: `${JT('перебор')} ${d} · ${tail}` };
  if (eaten < 1000) return { c: 'repeating-linear-gradient(135deg, #C9E2A6 0 3px, transparent 3px 6px)', t: `${JT('неполный дневник')} · ${tail}` };
  const prot = Math.round(E.reduce((t, e) => t + (Number(e.protein) || 0), 0)), pg = S.settings.protein_g || 0;
  if (d <= 0 && pg && prot < pg * 0.85) return { c: '#C9E2A6', t: `${JT('в лимите, но белка')} ${prot} ${JT('из')} ${pg} ${JT('г')} · ${tail}`, ok: true, lowP: true };
  if (d <= 0) return { c: '#97C459', t: `${JT('в норме · белок')} ${prot} ${JT('г')} · ${tail}`, ok: true };
  return { c: d > 700 ? '#E24B4A' : d > 300 ? '#F08A3C' : '#F8C27E', t: `${JT('перебор')} ${d} · ${tail}`, d };
}
function gymCell(k) {
  const L = gymState().log, d = L[k], first = [Object.keys(L).sort()[0], Object.keys(S.wk || {}).sort()[0]].filter(Boolean).sort()[0];
  const c = d && Object.keys(d.cardio || {}).length > 0, a = alphaDone(d) > 0;
  const w = (S.wk?.[k] || []).length > 0, mv = (S.actH?.[k] || 0) >= (S.settings.active_goal || 700);
  if ((c || w) && a) return { c: '#639922', t: JT('кардио + Alpha') };
  if (c || a || w) return { c: '#97C459', t: a ? 'Alpha' : w && !c ? JT('тренировка') : JT('кардио') };
  if (mv) return { c: '#97C459', t: JT('Move ≥ цели') };
  return first && k >= first && k < dayKey() ? { c: HAB_TINT.gym, t: JT('без тренировки') } : null;
}
function morCell(k) {
  const M = S.P.morning, d = M.log[k], first = Object.keys(M.log).sort()[0];
  if (d && dayFull(d)) return { c: '#97C459', t: JT('сделано') }; // любое выполнение — зелёное
  if (d && daySkipped(d)) return { c: 'repeating-linear-gradient(135deg, #F8D9AE 0 3px, transparent 3px 6px)', t: d.sick ? JT('болел') : d.off ? JT('выходной') : JT('пропустил') };
  if (d && planIds(d).some((id) => d.res?.[id] === 'ok')) return { c: '#C9E2A6', t: JT('частично') };
  return first && k >= first && k < dayKey() ? { c: HAB_TINT.mor, t: JT('не было') } : null;
}
const HABITS = [
  { id: 'mor', name: JT('Утро'), color: '#BA7517', icon: 'sun', cell: morCell, ok: (x) => x?.t === JT('сделано') },
  { id: 'gym', name: JT('Спорт'), color: '#378ADD', icon: 'gym', cell: gymCell, ok: (x) => x && x.c !== HAB_TINT.gym },
  { id: 'food', name: JT('Еда'), color: '#3B8C3B', icon: 'food', cell: foodCell, ok: (x) => !!x?.ok },
  { id: 'alc', name: JT('Алкоголь'), color: '#A32D2D', icon: 'glass', cell: alcCell, ok: (x) => x?.t === JT('трезвый') },
];
const habCell = (x, extra = '') => `<i class="hcell${x ? '' : ' hnone'}" style="${x ? `background:${x.c};` : ''}${extra}"${x ? ` title="${esc(x.t)}"` : ''}></i>`;
function habitsCard() {
  ensureHabits();
  const t = dayKey(), days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const head = days.map((k) => `<span class="${k === t ? 'on' : ''}">${parseDay(k).toLocaleDateString(JK.loc, { weekday: 'short' })}</span>`).join('');
  const rows = HABITS.map((h) => {
    const cells = days.map((k) => h.cell(k));
    const n = cells.filter(h.ok).length;
    const sum = h.id === 'alc' || h.id === 'food' ? `${n}/${days.filter((k, i) => cells[i] && (h.id !== 'food' || (k !== t && cells[i].c !== HAB_TINT.food && !/неполный|incomplete/.test(cells[i].t)))).length || 0}` : h.id === 'gym' ? String(n) : `${n}/7`;
    return `<span class="hname">${h.name}</span>${cells.map((x, i) => habCell(x, !x && days[i] === t ? 'outline:1.5px dashed var(--text2);outline-offset:-2px;' : '')).join('')}<b class="num">${sum}</b>`;
  }).join('');
  return `<button class="card habits" data-act="tab" data-tab="stats" aria-label="${JT('Последние 7 дней — открыть аналитику')}">
    <div class="hhead"><b>${JT('Последние 7 дней')}</b><span style="color:var(--blue)">${JT('Аналитика')} ›</span></div>
    <div class="hgrid"><span></span>${head}<span></span>${rows}</div>
    <div class="hfoot muted">${JT('Утро: сделано · Спорт: тренировок · Еда: дней в лимите из записанных · Алкоголь: трезвых из отмеченных')}</div></button>`;
}
function foodSub() {
  const t = dayKey(); let ok = 0, n = 0, sum = 0, lowP = 0;
  for (let i = 1; i < HAB_WEEKS * 7; i++) { const k = addDays(t, -i), x = foodCell(k); if (!x || x.c === HAB_TINT.food || /неполный|incomplete/.test(x.t)) continue; n++; if (x.ok) ok++; if (x.lowP) lowP++; const E = S.habE[k]; sum += E.reduce((a, e) => a + (Number(e.kcal) || 0), 0) - foodLimit(k); }
  if (!n) return JT('Пока мало полных дней в дневнике');
  const avg = Math.round(sum / n);
  return `${JT('В лимите')} ${ok} ${JT('из')} ${n} ${JT('полных дней')}${lowP ? ` (${lowP} — ${JT('с недобором белка)')}` : ''} · ${JT('в среднем')} ${avg > 0 ? '+' : '−'}${Math.abs(avg)} ${JT('ккал к лимиту')}`;
}
function habitStats(h) {
  const t = dayKey(); let cur = 0, best = 0, run = 0, total = 0, known = 0;
  for (let i = 90; i >= 0; i--) {
    const k = addDays(t, -i), x = h.cell(k), inWin = i < HAB_WEEKS * 7; // серия и рекорд — за 90 дней, «всего» — за видимые недели
    if (x && inWin) known++;
    if (h.ok(x)) { if (inWin) total++; run++; best = Math.max(best, run); } else if (k !== t) run = 0;
  }
  cur = run;
  return { cur, best, total, known };
}
function habitsBig() {
  ensureHabits();
  const t = dayKey(), start0 = addDays(t, -7 * (HAB_WEEKS - 1)), start = addDays(start0, -((parseDay(start0).getDay() + 6) % 7));
  const legend = {
    mor: [['#97C459', JT('сделано')], ['#C9E2A6', JT('частично')], ['repeating-linear-gradient(135deg, #F8D9AE 0 3px, transparent 3px 6px)', JT('пропустил')], [HAB_TINT.mor, JT('не было')]],
    gym: [['#639922', JT('кардио + Alpha')], ['#97C459', JT('тренировка или Move ≥ цели')], [HAB_TINT.gym, JT('без тренировки')]],
    food: [['#97C459', JT('в лимите')], ['#C9E2A6', JT('в лимите, мало белка')], ['#F8C27E', JT('до +300')], ['#F08A3C', '+300–700'], ['#E24B4A', JT('больше +700')], ['repeating-linear-gradient(135deg, #C9E2A6 0 3px, transparent 3px 6px)', JT('неполный')], [HAB_TINT.food, JT('не записывал')]],
    alc: [['#97C459', JT('трезвый')], ['#F8C27E', '1–2'], ['#F08A3C', '3–4'], ['#E24B4A', '5–6'], ['#A32D2D', JT('7+ порций')]],
  };
  return HABITS.map((h) => {
    let cells = '';
    for (let w = 0; w < HAB_WEEKS; w++) for (let d = 0; d < 7; d++) {
      const k = addDays(start, w * 7 + d), n = `<small>${parseDay(k).getDate()}</small>`;
      const x = h.cell(k), lbl = `${h.name}, ${parseDay(k).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' })}: ${x?.t || JT('нет данных')} — ${JT('открыть день')}`;
      cells += k > t ? `<i class="hcell fut">${n}</i>` : habCell(x, k === t ? 'outline:1.5px solid var(--text);outline-offset:-1px;' : '')
        .replace('<i class="hcell', `<button type="button" data-act="hday" data-h="${h.id}" data-k="${k}" aria-label="${esc(lbl)}" class="hcell`).replace(/<\/i>$/, n + '</button>');
    }
    const s = habitStats(h);
    const sub = h.id === 'gym' ? `${s.total} ${JT('тренировок за')} ${HAB_WEEKS} ${JT('недель')} · ≈${(s.total / HAB_WEEKS).toFixed(1).replace('.', ',')} ${JT('в неделю')}`
      : h.id === 'food' ? foodSub()
      : h.id === 'alc' ? `${JT('Трезвая серия')} ${s.cur} · ${JT('рекорд')} ${s.best} · ${JT('трезвых')} ${s.total} ${JT('из')} ${s.known} ${JT('отмеченных')}`
        : `${JT('Серия')} ${s.cur} · ${JT('рекорд')} ${s.best} · ${JT('всего')} ${s.total}`;
    return `<section class="card hbig"><div class="hhead"><b style="color:${h.color}">${h.name}</b></div>
      <div class="muted" style="font-size:13px">${sub}</div>
      <div class="hmap7">${[JT('пн'), JT('вт'), JT('ср'), JT('чт'), JT('пт'), JT('сб'), JT('вс')].map((x) => `<span>${x}</span>`).join('')}${cells}</div>
      <div class="hleg">${legend[h.id].map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div></section>`;
  }).join('');
}
async function loadHabits() {
  const from = addDays(dayKey(), -98);
  const [{ data, error }, f, w, ac] = await Promise.all([
    sb.from('kaloria_entries').select('day,name,grams,kcal,protein,created_at').gte('day', from).range(0, 9999),
    sb.from('kaloria_fasts').select('started_at,ended_at').gte('started_at', from),
    sb.from('kaloria_workouts').select('day,sport,minutes,strain,kcal').gte('day', from),
    sb.from('kaloria_activity').select('day,active_kcal').gte('day', from),
  ]);
  if (error) throw error;
  S.actH = Object.fromEntries((ac.data || []).map((r) => [r.day, Number(r.active_kcal) || 0]));
  const by = {}; for (const r of data) (by[r.day] ||= []).push(r);
  S.fastsH = (f.data || []).map((x) => ({ start: Date.parse(x.started_at), end: x.ended_at ? Date.parse(x.ended_at) : null }));
  const wk = {}; for (const r of w.data || []) (wk[r.day] ||= []).push(r); S.wk = wk;
  S.habE = by;
}
function viewMorning() {
  const today = dayKey(), M = S.P.morning; ensureMorning(today);
  const k0 = curMorningKey(), D = morningLog(k0), isToday = k0 === today;
  const checks = [['water', JT('Стакан воды')], ['vitamins', JT('Витамины')], ['warmup', JT('Разминка 60 с: руки, таз, наклоны')]];
  const allDone = dayFull(D), skipped = daySkipped(D);
  const total = Object.values(M.log).filter(dayFull).length;
  const strip = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map((k) => {
    const d = M.log[k], ids = planIds(d), n = ids.filter((id) => d.res?.[id] === 'ok').length, f = ids.filter((id) => d.res?.[id]).length;
    const cls = daySkipped(d) ? 'skip' : ids.length && n === ids.length ? 'full' : f > 0 ? 'part' : '';
    return `<button class="dstrip ${cls} ${k === today ? 'today' : ''} ${k === k0 ? 'sel' : ''}" data-act="mday" data-k="${k}" aria-label="${parseDay(k).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' })}"><i></i><small>${parseDay(k).getDate()}</small></button>`;
  }).join('');
  const exCards = exAll().filter((ex) => D.plan[ex.id]).map((ex) => {
    const pl = D.plan[ex.id], done = D.sets[ex.id] || 0, res = D.res[ex.id];
    const name = ex.names[pl.variant] || ex.names[0];
    const unit = (ex.unit === 'sec' ? (' '+JT('сек')) : '') + (ex.perLeg ? (' '+JT('на каждую ногу')) : '');
    const planTxt = pl.sets > 1 ? `${pl.sets} × ${pl.reps}${unit}` : `${pl.reps}${unit}`;
    const chips = Array.from({ length: pl.sets }, (_, i) => `<button class="setchip ${i < done ? 'on' : ''}" data-act="mset" data-ex="${ex.id}" data-i="${i}" ${res ? 'disabled' : ''} aria-label="${JT('Подход')} ${i + 1}">${i < done ? I.check : `${pl.reps}`}</button>`).join('');
    return `<section class="excard ${res === 'ok' ? 'ok' : res === 'fail' ? 'fail' : res === 'skip' ? 'skip' : ''}">
      <div class="exhead"><div style="min-width:0"><b>${name}</b><span class="s">${planTxt} · ${JT('уровень')} ${pl.level}${pl.variant ? (' '+JT('· ступень')+' ') + (pl.variant + 1) : ''}</span></div>
        <span style="display:flex;gap:2px">${!res ? `<button class="link" data-act="mplan" data-ex="${ex.id}" aria-label="${JT('Изменить план')}: ${name}" style="padding:0 6px;min-height:36px">${S.mplan === ex.id ? JT('Готово') : JT('Изменить')}</button>` : ''}<button class="link" data-act="mtip" data-ex="${ex.id}" aria-label="${JT('Техника')}: ${name}" style="padding:0 4px;min-height:36px">${JT('Техника')}</button></span></div>
      ${S.mplan === ex.id && !res ? `<div class="mplan"><div class="mpl"><span>${JT('Подходы')}</span><button class="round" data-act="mpl" data-ex="${ex.id}" data-f="sets" data-d="-1" aria-label="${JT('Меньше подходов')}">${I.minus}</button><b class="num">${pl.sets}</b><button class="round" data-act="mpl" data-ex="${ex.id}" data-f="sets" data-d="1" aria-label="${JT('Больше подходов')}">${I.plus}</button></div>
        <div class="mpl"><span>${JT('Повторы')}</span><button class="round" data-act="mpl" data-ex="${ex.id}" data-f="reps" data-d="-1" aria-label="${JT('Меньше повторов')}">${I.minus}</button><b class="num">${pl.reps}</b><button class="round" data-act="mpl" data-ex="${ex.id}" data-f="reps" data-d="1" aria-label="${JT('Больше повторов')}">${I.plus}</button></div>
        <p class="foot" style="margin:0">${JT('Меняется только этот день. Уровень и завтрашний план считаются как обычно.')}</p></div>` : ''}
      ${S.mtip === ex.id ? `<p class="foot" style="padding:0;margin:0">${esc(ex.tips[pl.variant] || ex.tips[0])}</p>` : ''}
      <div class="setrow">${chips}
        ${res === 'fail' ? ('<span class="muted" style="font-size:13px">'+JT('Не дожал — тот же уровень')+'</span>') : res === 'skip' ? ('<span class="muted" style="font-size:13px">'+JT('Пропустил — уровень не меняется')+'</span>') : res === 'ok' ? `<span style="font-size:13px;color:var(--green);font-weight:600">${JT('Готово')} — ${isToday ? (JT('завтра')+' ') : ''}+1</span>` : `<button class="link red" data-act="mfail" data-ex="${ex.id}" style="margin-left:auto;font-size:15px">${JT('Не дожал')}</button><button class="link" data-act="mskip" data-ex="${ex.id}" style="font-size:15px;color:var(--text2)">${JT('Пропустил')}</button>`}
        ${res ? `<button class="link" data-act="mundo" data-ex="${ex.id}" style="margin-left:auto;font-size:15px">${JT('Отменить')}</button>` : ''}</div>
    </section>`;
  }).join('');
  return `<main class="view">
    ${sportSeg()}
    ${isToday ? recoveryHint() : ''}
    <header class="head"><div><div class="eyebrow">${esc(parseDay(k0).toLocaleDateString(JK.loc, { weekday: 'long', day: 'numeric', month: 'long' }))}</div><h1>${isToday ? JT('Утро') : k0 === addDays(today, -1) ? JT('Вчера') : (JT('Утро')+' ') + parseDay(k0).getDate()}</h1></div>
      <div class="btns"><button class="round" data-act="mprev" aria-label="${JT('Предыдущий день')}" ${k0 <= addDays(today, -(HAB_WEEKS * 7 - 1)) ? 'disabled' : ''}>${I.left}</button>
      <button class="round" data-act="mnext" aria-label="${JT('Следующий день')}" ${isToday ? 'disabled' : ''}>${I.right}</button></div></header>
    ${isToday ? '' : ('<p class="foot" style="margin:-6px 0 0">'+JT('Прошедший день — отмечай задним числом. Если сделал, уровень вырастет сразу, а сегодняшний план пересчитается.')+'</p>')}
    <section class="card" style="display:flex;justify-content:space-between;gap:12px">
      <div><div class="muted" style="font-size:13px">${JT('Подряд')}</div><b class="num" style="font-size:28px">${morningStreak()}</b><span class="muted"> ${JT('дн.')}</span></div>
      <div><div class="muted" style="font-size:13px">${JT('Всего утр')}</div><b class="num" style="font-size:28px">${total}</b></div>
      <div style="text-align:right"><div class="muted" style="font-size:13px">${JT('Сегодня')}</div><b style="font-size:17px;color:${D.deload ? 'var(--indigo)' : 'inherit'}">${D.deload ? JT('Лёгкий день') : JT('Обычный')}</b></div>
    </section>
    <div class="stripwrap">${strip}</div>
    ${skipped ? ('<section class="card" style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><b>'+JT('День пропущен.')+'</b><div class="muted" style="font-size:14px">'+(D.sick ? JT('Болеешь: уровни и серия сохраняются.') : D.off ? JT('Выходной: уровни и серия сохраняются.') : JT('Уровни не меняются, серия начинается заново.'))+'</div></div><button class="link" data-act="munskip">'+JT('Отменить')+'</button></section>') : ''}
    ${allDone ? `<section class="card" style="background:var(--green);color:#fff"><b style="font-size:20px">${JT('Утро закрыто.')}</b><div style="font-size:15px;opacity:.95">${JT('Завтра план вырастет там, где ты всё сделал.')} ${D.deload ? JT('Сегодня был лёгкий день — уровни не меняются.') : ''}</div></section>` : ''}
    <div class="list">${checks.map(([k, l]) => `<button class="row" data-act="mcheck" data-k="${k}"><span class="tick ${D.checks[k] ? 'on' : ''}">${D.checks[k] ? I.check : ''}</span><span class="grow"><span class="t">${l}</span></span></button>`).join('')}</div>
    ${D.deload ? `<p class="foot">${JT('Лёгкий день: 60% объёма (каждый 7-й день). Связкам нужно догнать мышцы — не добавляй сверху.')}${!Object.keys(D.res || {}).length ? (' <button class="link" data-act="mnodeload" style="font-size:inherit;padding:0">'+JT('Сделать обычным днём')+'</button>') : ''}</p>` : ''}
    ${exCards}
    ${!dayClosed(D) ? ('<button class="secondary" data-act="mskipday" style="color:var(--text2)">'+JT('Пропустил этот день')+'</button>') : ''}
    <div id="restBox" class="restbox hidden" role="timer"><span>${JT('Отдых')}</span><b class="num">0:45</b><span class="restbar"><i></i></span><button class="link" data-act="mrest0" style="color:#fff">${JT('Пропустить')}</button></div>
    <div class="caption">${JT('Настройки')}</div>
    <div class="list">
      <button class="row" data-act="mdeload"><span class="grow"><span class="t">${JT('Лёгкий день каждый 7-й')}</span><span class="s">60% ${JT('объёма, уровни не растут')}</span></span><span class="tick ${M.deload ? 'on' : ''}">${M.deload ? I.check : ''}</span></button>
      ${activeEX().map((ex) => `<div class="row"><span class="grow"><span class="t">${ex.names[M.variants[ex.id] || 0]}</span><span class="s">${JT('уровень')} ${M.levels[ex.id] ?? START_LEVEL} · ${JT('с завтрашнего дня')}</span></span>
        <button class="round" data-act="mlvl" data-ex="${ex.id}" data-d="-1" aria-label="${JT('Уровень ниже')}">${I.minus}</button><button class="round" data-act="mlvl" data-ex="${ex.id}" data-d="1" aria-label="${JT('Уровень выше')}">${I.plus}</button>
        ${activeEX().length > 1 ? `<button class="round" data-act="mtoggle" data-ex="${ex.id}" aria-label="${JT('Убрать из рутины')}" style="color:var(--red)">${I.minus}</button>` : ''}</div>`).join('')}
    </div>
    <div class="caption">${JT('Добавить упражнение')}</div>
    <div class="card" style="padding:12px">
      <label class="sr" for="exText">${JT('Опиши упражнение')}</label>
      <textarea id="exText" class="mtext" style="min-height:84px" data-in="extext" placeholder="${JT('Опиши своими словами: «выпады назад», «планка на локтях», «подъёмы на носки на одной ноге»')}">${esc(S.exText || '')}</textarea>
      <div class="mrow">${SR ? `<button type="button" class="micbtn" data-act="dictate" data-t="exText" aria-pressed="false">${I.mic}<span>${JT('Надиктовать')}</span></button>` : ''}
        <button type="button" class="link b" data-act="exadd" style="margin-left:auto;font-size:17px">${JT('Добавить')}</button></div>
    </div>
    <div id="exErr"></div>
    <p class="foot">Kaloria ${JT('разберёт описание: узнает упражнение из базы или заведёт новое — с техникой и тремя ступенями усложнения. Оно появится в плане с завтрашнего утра, со старта 5 повторов (упражнения на время — 15 секунд). Сделал всё — завтра +1. Не дожал — тот же уровень. «Пропустил» — уровень не меняется, только серия начинается заново. После 20 повторов — 2 подхода, потом 3, потом упражнение усложняется.')}</p>
  </main>`;
}

/* ---------- health metrics & alcohol ---------- */
// [key, label, unit, decimals, better: 1 up, -1 down, 0 neutral]
const METRICS = [
  ['weight_kg', JT('Вес'), JT('кг'), 1, -1], ['body_fat_pct', JT('Жир'), '%', 1, -1], ['muscle_kg', JT('Мышцы'), JT('кг'), 1, 1], ['visceral_fat', JT('Висцеральный жир'), '', 0, -1],
  ['water_pct', JT('Вода в теле'), '%', 1, 1], ['bmi', JT('ИМТ'), '', 1, -1],
  ['sleep_h', JT('Сон'), JT('ч'), 1, 1], ['sleep_score', JT('Качество сна'), '%', 0, 1], ['deep_h', JT('Глубокий сон'), JT('ч'), 1, 1], ['rem_h', JT('REM-сон'), JT('ч'), 1, 1],
  ['recovery_pct', JT('Восстановление'), '%', 0, 1], ['hrv', 'HRV', JT('мс'), 0, 1], ['rhr', JT('Пульс покоя'), JT('уд/мин'), 0, -1], ['spo2', 'SpO₂', '%', 0, 1], ['resp_rate', JT('Дыхание'), JT('/мин'), 1, 0],
  ['strain', JT('Нагрузка Whoop'), '', 1, 0], ['steps', JT('Шаги'), '', 0, 1], ['active_kcal', JT('Активные ккал'), JT('ккал'), 0, 1], ['total_kcal', JT('Общий расход'), JT('ккал'), 0, 0],
  ['exercise_min', JT('Тренировки'), JT('мин'), 0, 1], ['stand_h', JT('Часы с разминкой'), JT('ч'), 0, 1], ['vo2max', 'VO₂max', '', 1, 1],
];
const MET = Object.fromEntries(METRICS.map((m) => [m[0], m]));
const SRC = { whoop: 'Whoop', apple_health: 'Apple Health', apple_fitness: JT('Фитнес'), zepp_life: 'Zepp Life', other: JT('скриншот'), kaloria: 'Kaloria' };
const ALC_RE = /(^|[^а-яё])(вин(о|а|ный|ные)?|пив[оа]|просекк|шампанск|игрист|коньяк|водк|виски|ром|джин|текил|ликёр|ликер|сидр|мартини|коктейл|бренди|граппа|абсент|сангри|глинтвейн|апероль|кампари|негрони|шприц|кальвадос|саке|портвейн|херес|вермут|мукузани|киндзмараули|хванчкар|саперави|риох|кьянти)|\b(wine|beer|prosecco|champagne|whisk|vodka|rum|gin|tequila|cognac|brandy|aperol|spritz|cider|sake)\b/i;
const isAlcohol = (name) => ALC_RE.test(String(name).toLowerCase()) && !/винегрет|безалкоголь|0[,.]0|alcohol.?free/i.test(name);
function alcoholOf(k, entries) {
  if (S.P.alcohol[k] === true || S.P.alcohol[k] === false) return { v: S.P.alcohol[k], manual: true, items: (entries || []).filter((e) => isAlcohol(e.name)) };
  if (!entries || !entries.length) return { v: null, items: [] };
  const items = entries.filter((e) => isAlcohol(e.name));
  return { v: items.length > 0, items };
}
function metricVal(k, key, docs) {
  if (key === 'weight_kg' && S.P.weights[k] != null) return Number(S.P.weights[k]);
  const m = S.P.metrics[k]?.[key]; if (m && m.v != null) return Number(m.v);
  if (key === 'active_kcal' && S.P.activity[k]?.kcal) return Number(S.P.activity[k].kcal);
  if (key === 'steps' && S.P.activity[k]?.steps != null) return Number(S.P.activity[k].steps);
  return null;
}


function sheetDevices(sh) {
  const list = sh.shots.map((x, i) => `<div class="row"><span class="grow"><span class="t">${esc(x.name)}</span><span class="s">${x.status === 'busy' ? JT('Распознаю…') : x.status === 'err' ? esc(x.err) : `${SRC[x.res.source] || JT('скриншот')} · ${x.res.notes ? esc(x.res.notes) : JT('готово')}`}</span></span>${x.status === 'busy' ? '<div class="spin" style="margin:0;width:18px;height:18px"></div>' : x.status === 'err' ? '<span style="color:var(--orange)">!</span>' : '<span style="color:var(--green)">✓</span>'}</div>`).join('');
  const days = Object.keys(sh.merged).sort().reverse();
  const groups = days.map((d) => {
    const lbl = d === dayKey() ? JT('Сегодня') : d === addDays(dayKey(), -1) ? JT('Вчера') : parseDay(d).toLocaleDateString(JK.loc, { weekday: 'short', day: 'numeric', month: 'long' });
    const rows = METRICS.filter(([k]) => sh.merged[d][k]).map(([k, label]) => `<div class="row"><span class="grow"><span class="t">${label}</span><span class="s">${SRC[sh.merged[d][k].src] || ''}</span></span><b class="num">${fmtM(k, sh.merged[d][k].v)}</b><button class="addq" data-act="drm" data-d="${d}" data-k="${k}" aria-label="${JT('Убрать')}: ${label}" style="color:var(--text2)">${I.minus}</button></div>`).join('');
    return rows ? `<div class="caption">${lbl}</div><div class="list">${rows}</div>` : '';
  }).join('');
  const total = days.reduce((t, d) => t + Object.keys(sh.merged[d]).length, 0);
  const busy = sh.shots.some((x) => x.status === 'busy');
  const warnTotal = days.some((d) => sh.merged[d].total_kcal && !sh.merged[d].active_kcal);
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="close">${JT('Отмена')}</button><div class="ttl">${JT('Данные с устройств')}</div><span></span></div>
    <label class="shotbtn" for="devMore">${I.camera}<span>${JT('Добавить скриншоты')}<small>Whoop, Apple Health, ${JT('Фитнес')}, Zepp Life</small></span></label>
    <input id="devMore" class="sr" type="file" accept="image/*" multiple data-ch="dev">
    ${list ? `<div class="list">${list}</div>` : ''}
    ${warnTotal ? ('<div class="shotinfo warn">'+JT('Где есть только общий расход (как главное число Calories в Whoop), он сохранится как «Общий расход», но в лимит калорий не пойдёт — туда идут только активные.')+'</div>') : ''}
    ${groups || (busy ? '' : ('<div class="empty">'+JT('Пока ничего не распознано.')+'</div>'))}
    <p class="foot">${JT('Проверь цифры и убери лишнее. Сон, восстановление, HRV и пульс покоя относятся к утру, когда ты проснулся.')}</p>
  </div>
  <div class="bottom"><button class="primary" data-act="dsave" ${busy || !total ? 'disabled' : ''}>${busy ? JT('Распознаю…') : `${JT('Сохранить')} ${total} ${plural(total, JT('показатель'), JT('показателя'), JT('показателей'))}`}</button></div>`;
}
function cleanDev(v) {
  const t = dayKey(), lo = addDays(t, -60);
  const lim = { weight_kg: [20, 400], body_fat_pct: [2, 70], muscle_kg: [10, 150], visceral_fat: [0, 60], water_pct: [20, 80], bmi: [10, 70], sleep_h: [0, 16], sleep_score: [0, 100], deep_h: [0, 8], rem_h: [0, 8],
    recovery_pct: [0, 100], hrv: [5, 300], rhr: [25, 140], spo2: [70, 100], resp_rate: [5, 40], strain: [0, 21], steps: [0, 100000], active_kcal: [0, 6000], total_kcal: [500, 12000], exercise_min: [0, 900], stand_h: [0, 24], vo2max: [10, 90] };
  const src = ['whoop', 'apple_health', 'apple_fitness', 'zepp_life'].includes(v?.source) ? v.source : 'other';
  const days = (Array.isArray(v?.days) ? v.days : []).map((d) => {
    const date = typeof d?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date) && d.date <= t && d.date >= lo ? d.date : null;
    const m = {};
    for (const [k, [a, b]] of Object.entries(lim)) { const y = Number(String(d?.metrics?.[k] ?? '').replace(',', '.').replace(/\s/g, '')); if (d?.metrics?.[k] != null && d.metrics[k] !== '' && Number.isFinite(y) && y >= a && y <= b) m[k] = y; }
    return { date, m };
  }).filter((d) => Object.keys(d.m).length);
  return { source: src, days, notes: String(v?.notes || '').slice(0, 120) };
}
async function processDevFiles(files) {
  if (top()?.type !== 'devices') push({ type: 'devices', shots: [], merged: {} });
  const sh = top();
  const items = [...files].map((f) => ({ f, name: f.name || JT('скриншот'), status: 'busy' }));
  sh.shots.push(...items); renderSheet(false);
  for (const it of items) {
    try {
      const image = await shrinkImage(it.f);
      const { data, error } = await sb.functions.invoke('kaloria-estimate', { body: { mode: 'dev', image, today: dayKey() } });
      if (error) { let m = ''; try { m = (await error.context?.json())?.message; } catch {} throw new Error(m || JT('Не получилось распознать')); }
      const r = cleanDev(data);
      it.res = r; it.status = r.days.length ? 'ok' : 'err'; if (!r.days.length) it.err = JT('Не нашёл показателей на этом скрине');
      for (const d of r.days) { const k = d.date || S.day; sh.merged[k] ||= {}; for (const [key, val] of Object.entries(d.m)) sh.merged[k][key] = { v: val, src: r.source }; }
    } catch (e) { it.status = 'err'; it.err = e.message || JT('Не получилось распознать'); }
    delete it.f; if (top() === sh) renderSheet(false);
  }
}


/* ================= missed calories ================= */
const MEAL_HOUR = { breakfast: [8, 30], lunch: [13, 30], snack: [16, 30], dinner: [19, 30] };
const plural = JK.pl;
function sheetActivity(sh) {
  const day = sh.day || S.day, a = sh.cur || {}, r = sh.res || {};
  const v = (k, fb) => (r[k] != null ? r[k] : fb ?? '');
  const dayLbl = day === dayKey() ? JT('Сегодня') : day === addDays(dayKey(), -1) ? JT('Вчера') : parseDay(day).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' });
  const srcName = { whoop: 'Whoop', apple_health: 'Apple Health', apple_fitness: JT('Фитнес'), other: JT('скриншот') }[r.source] || JT('скриншот');
  let info = '';
  if (sh.busy) info = ('<div class="shotinfo"><div class="spin" style="margin:0"></div><span>'+JT('Распознаю скриншот…')+'</span></div>');
  else if (sh.err) info = `<div class="shotinfo warn">${esc(sh.err)}</div>`;
  else if (sh.res) {
    const found = [r.active_kcal != null && `${JT('активные')} ${fmt(r.active_kcal)} ${JT('ккал')}`, r.steps != null && `${JT('шаги')} ${fmt(r.steps)}`, r.weight_kg != null && `${JT('вес')} ${r1(r.weight_kg)} ${JT('кг')}`].filter(Boolean);
    info = `<div class="shotinfo ok"><b>${srcName}${r.date ? ' · ' + esc(dayLbl) : ''}</b><span>${found.length ? (JT('Нашёл:')+' ') + found.join(', ') + JT('. Проверь и сохрани.') : JT('Цифр для Kaloria не нашёл.')}</span>${r.notes ? `<span class="muted">${esc(r.notes)}</span>` : ''}</div>`;
    if (r.active_kcal == null && r.total_kcal != null) info += `<div class="shotinfo warn">${JT('На скрине общий расход')} ${fmt(r.total_kcal)} ${JT('ккал — это вместе с базовым обменом, в лимит его добавлять нельзя. Нужны именно активные калории: в Whoop — в разделе активности, в Apple Health — «Активная энергия».')}</div>`;
  }
  return `<form class="inner" data-form="activity">
    <div class="nav"><button type="button" class="link l" data-act="close">${JT('Отмена')}</button><div class="ttl">${JT('Активность')}<small>${esc(dayLbl)}</small></div><button class="link b r" type="submit">${JT('Сохранить')}</button></div>
    <label class="shotbtn" for="shotIn">${I.camera}<span>${JT('Распознать скриншот')}<small>Whoop ${JT('или')} Apple Health</small></span></label>
    <input id="shotIn" class="sr" type="file" accept="image/*" data-ch="shot">
    ${info}
    <div class="list form">
      <div class="row"><label for="a_k">${JT('Активные ккал')}${a.manual_kcal ? ('<small class="mtag">'+JT('вручную')+'</small>') : ''}</label><input id="a_k" name="kcal" type="text" inputmode="numeric" placeholder="0" value="${v('active_kcal', a.active_kcal != null ? Math.round(a.active_kcal) : '')}"></div>
      ${a.manual_kcal ? ('<button type="button" class="link mreset" data-act="actreset" data-f="kcal">'+JT('Вернуть данные Apple Watch для калорий')+'</button>') : ''}
      <div class="row"><label for="a_s">${JT('Шаги')}${a.manual_steps ? ('<small class="mtag">'+JT('вручную')+'</small>') : ''}</label><input id="a_s" name="steps" type="text" inputmode="numeric" placeholder="0" value="${v('steps', a.steps)}"></div>
      ${a.manual_steps ? ('<button type="button" class="link mreset" data-act="actreset" data-f="steps">'+JT('Вернуть данные Apple Watch для шагов')+'</button>') : ''}
      <div class="row"><label for="a_w">${JT('Вес, кг')}</label><input id="a_w" name="weight" type="text" inputmode="decimal" placeholder="—" value="${r.weight_kg != null ? r1(r.weight_kg) : (sh.curW != null ? r1(sh.curW) : '')}"></div></div>
    <button type="button" class="secondary" data-act="sync">${JT('Синхронизировать с')} Apple Health</button>
    <p class="foot">${JT('Исправленное вручную число Apple Watch больше не перезапишет: рядом появится пометка «вручную» и кнопка, чтобы вернуть синхронизацию. В бюджет пойдёт')} ${S.settings.activity_pct}% ${JT('от активных калорий.')}</p>
  </form>`;
}
async function openActivity(day = S.day) {
  const [a, w] = await Promise.all([
    sb.from('kaloria_activity').select('*').eq('day', day).maybeSingle(),
    sb.from('kaloria_weights').select('kg').eq('day', day).maybeSingle(),
  ]);
  const sh = top()?.type === 'activity' ? top() : null;
  const data = { type: 'activity', day, cur: a.data || {}, curW: w.data?.kg ?? null };
  if (sh) { Object.assign(sh, data); renderSheet(false); } else push(data);
}
async function shrinkImage(file, max = 1600) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let dict = null;
function dictStop() { try { dict?.stop(); } catch { /* already stopped */ } }
function dictate(id = 'mText') {
  if (dict) return dictStop();
  const ta = $('#' + id); if (!ta || !SR) return;
  const sh = top(), base = ta.value.trim() ? ta.value.replace(/\s*$/, ' ') : '';
  const r = new SR(); r.lang = JK.loc; r.interimResults = true; r.continuous = true;
  r.onresult = (e) => { let t = ''; for (const x of e.results) t += x[0].transcript; const el = $('#' + id); if (!el) return; el.value = base + t.trim();
    if (id === 'mText') { if (top() === sh && sh) sh.text = el.value; } else S[id] = el.value; };
  const btn = () => { const b = $(`[data-act="dictate"][data-t="${id}"]`); if (b) { b.classList.toggle('on', !!dict); b.setAttribute('aria-pressed', String(!!dict)); b.lastElementChild.textContent = dict ? (b.closest('.mtools') ? JT('Слушаю…') : JT('Слушаю… нажми, чтобы остановить')) : JT('Надиктовать'); } };
  r.onend = () => { if (dict === r) dict = null; btn(); };
  r.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') toast(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? JT('Нет доступа к микрофону — разреши его или надиктуй с клавиатуры') : JT('Диктовка не сработала — нажми микрофон на клавиатуре')); };
  try { r.start(); dict = r; btn(); } catch { toast(JT('Диктовка недоступна — нажми микрофон на клавиатуре')); }
}
function sheetMissed(sh) {
  if (sh.stage === 'result') return sheetMissedResult(sh);
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="close">${JT('Отмена')}</button><div class="ttl">${sh.meal ? ((sh.photos || []).length ? (JT('По фото ·')+' ') : (JT('Словами ·')+' ')) + MEALS[sh.meal].name : JT('Пропущенные калории')}<small>${dayTitle()}</small></div><span></span></div>
    <p class="foot" style="margin:0">${sh.meal ? `${JT('Опиши или надиктуй, что ел')} ${MEALS[sh.meal].to}.` : JT('Опиши, что ел.')} ${JT('Количество — как помнишь: штуки, тарелки, ложки. Граммы и калории Kaloria оценит по средним значениям.')}</p>
    <div class="card" style="padding:12px">
      <label class="sr" for="mText">${JT('Что ты ел')}</label>
      <textarea id="mText" class="mtext" data-in="mtext" placeholder="${sh.meal ? JT('Например: тарелка борща со сметаной и кусок хлеба') : JT('Например: на завтрак два круассана и капучино, на обед тарелка борща со сметаной и кусок хлеба, на ужин макароны с сыром')}">${esc(sh.text || '')}</textarea>
      ${(sh.photos || []).length ? `<div class="mphotos">${sh.photos.map((p, i) => `<span class="mph"><img src="data:image/jpeg;base64,${p}" alt="${JT('Фото еды')} ${i + 1}"><button data-act="mphdel" data-i="${i}" aria-label="${JT('Убрать фото')} ${i + 1}">×</button></span>`).join('')}</div>` : ''}
    </div>
    <div class="mtools">${SR ? `<button type="button" class="micbtn${dict ? ' on' : ''}" data-act="dictate" data-t="mText" aria-pressed="${!!dict}">${I.mic}<span>${dict ? JT('Слушаю…') : JT('Надиктовать')}</span></button>` : ''}
      ${(sh.photos || []).length < 4 ? `<label class="mphadd" for="mPhoto" role="button">${I.camera}<span>${(sh.photos || []).length ? JT('Ещё фото') : JT('Фото еды')}</span></label>` : ''}</div>
    <input id="mPhoto" class="sr" type="file" accept="image/*" multiple data-ch="mphoto">
    <div id="mErr"></div>
    <button class="primary" data-act="estimate">${JT('Посчитать')}</button>
    <p class="foot" style="margin:0">${JT('Можно только фото, только текст или вместе: текст уточняет фото — «это половина порции», «соус отдельно».')}${SR ? '' : ' ' + JT('Чтобы надиктовать, нажми микрофон на клавиатуре iPhone.')}</p>
  </div>`;
}
function sheetMissedResult(sh) {
  const total = sh.items.reduce((t, x) => t + x.kcal * x.grams / 100, 0);
  const groups = Object.entries(MEALS).map(([k, m]) => {
    const rows = sh.items.map((x, i) => ({ x, i })).filter(({ x }) => x.meal === k);
    if (!rows.length) return '';
    return `<div class="caption">${m.name}</div><div class="list">${rows.map(({ x, i }) => `<div class="row" style="align-items:flex-start;padding-right:4px">
      <span class="grow"><span class="t" style="white-space:normal">${esc(x.name)}</span><span class="s" style="white-space:normal">${esc(x.assumption || '')}</span></span>
      <span class="gedit"><label class="sr" for="mg${i}">${JT('Граммы')}: ${esc(x.name)}</label><input id="mg${i}" type="text" inputmode="numeric" value="${Math.round(x.grams)}" data-in="mgrams" data-i="${i}"><span>${JT('г')}</span></span>
      <b class="num" id="mk${i}" style="min-width:44px;text-align:right;padding-top:8px">${fmt(x.kcal * x.grams / 100)}</b>
      <button class="addq" data-act="mdel" data-i="${i}" aria-label="${JT('Убрать')}: ${esc(x.name)}" style="color:var(--text2)">${I.minus}</button></div>`).join('')}</div>`;
  }).join('');
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="mback" style="display:flex;align-items:center;gap:2px">${I.left}${JT('Описание')}</button><div class="ttl">${JT('Проверь оценку')}<small>${dayTitle()}</small></div><span></span></div>
    ${(sh.date ||= S.day, dayPicker(sh, 'mdate'))}
    ${sh.unclear ? `<p class="foot" style="margin:0;color:var(--orange)">${esc(sh.unclear)}</p>` : ''}
    ${sh.items.length ? groups : ('<div class="empty">'+JT('Все позиции убраны.')+'</div>')}
    <p class="foot">${JT('Оценка по средним рецептам и порциям, точность ±20–30%. Поправь граммы, если помнишь лучше. В дневнике такие записи помечены «≈».')}</p>
  </div>
  <div class="bottom"><span class="muted num" id="mTotal" style="font-size:13px;text-align:center">${JT('Итого')} ≈ ${fmt(total)} ${JT('ккал')}</span>
    <button class="primary" data-act="madd" ${sh.items.length ? '' : 'disabled'}>${JT('Добавить')} ${sh.items.length} ${plural(sh.items.length, JT('запись'), JT('записи'), JT('записей'))}</button></div>`;
}

function fmtM(key, v) { const m = MET[key]; if (v == null || !Number.isFinite(v)) return '—'; return (m[3] ? r1(Math.round(v * 10 ** m[3]) / 10 ** m[3]) : fmt(v)) + (m[2] ? ' ' + m[2] : ''); }
function weekStats() {
  const docs = S.stats.docs || [], t = dayKey();
  const ent = (k) => docs.find((d) => d.day === k)?.entries;
  const win = (a, b) => { const out = []; for (let i = a; i <= b; i++) out.push(addDays(t, -i)); return out; };
  const cur = win(0, 6), prev = win(7, 13);
  const avg = (keys, f) => { const v = keys.map(f).filter((x) => x != null && Number.isFinite(x)); return v.length ? { a: v.reduce((x, y) => x + y, 0) / v.length, n: v.length } : null; };
  const rows = METRICS.filter(([key]) => key !== 'total_kcal').map(([key]) => ({ key, c: avg(cur, (k) => metricVal(k, key)), p: avg(prev, (k) => metricVal(k, key)) })).filter((r) => r.c || r.p);
  const eaten = (k) => { const e = ent(k); return e && e.length ? e.reduce((t2, x) => t2 + Number(x.kcal), 0) : null; };
  const alc = (keys) => keys.map((k) => alcoholOf(k, ent(k)).v).filter((v) => v != null);
  return { rows, eatC: avg(cur, eaten), eatP: avg(prev, eaten), alcC: alc(cur), alcP: alc(prev) };
}
function deltaCell(key, c, p) {
  if (!c || !p) return '<span class="muted">—</span>';
  const d = c.a - p.a, m = MET[key] || [key, '', '', 0, 0], dir = m[4];
  const tiny = Math.abs(d) < (m[3] ? 0.05 : 0.5);
  const good = tiny || dir === 0 ? 'var(--text2)' : (d > 0) === (dir > 0) ? 'var(--green)' : 'var(--red)';
  return `<b class="num" style="color:${good}">${tiny ? '≈' : (d > 0 ? '+' : '−') + (m[3] ? r1(Math.abs(d)) : fmt(Math.abs(d)))}</b>`;
}
function weeklyBlock() {
  const w = weekStats();
  const row = (label, c, p, cell) => `<div class="mrow3"><span>${label}</span><span class="num">${c}</span><span class="num muted">${p}</span><span>${cell}</span></div>`;
  const alcRow = row(JT('Дни с алкоголем'), w.alcC.length ? `${w.alcC.filter(Boolean).length} ${JT('из')} ${w.alcC.length}` : '—', w.alcP.length ? `${w.alcP.filter(Boolean).length} ${JT('из')} ${w.alcP.length}` : '—',
    w.alcC.length && w.alcP.length ? (() => { const d = w.alcC.filter(Boolean).length - w.alcP.filter(Boolean).length; return `<b class="num" style="color:${d === 0 ? 'var(--text2)' : d < 0 ? 'var(--green)' : 'var(--red)'}">${d === 0 ? '≈' : (d > 0 ? '+' : '−') + Math.abs(d)}</b>`; })() : '<span class="muted">—</span>');
  const mornN = (a, b) => { let n = 0; for (let i = a; i <= b; i++) { const d = S.P.morning.log[addDays(dayKey(), -i)]; if (dayFull(d)) n++; } return n; };
  const mc = mornN(0, 6), mp = mornN(7, 13);
  const mornRow = row(JT('Утренние тренировки'), `${mc} ${JT('из')} 7`, `${mp} ${JT('из')} 7`, `<b class="num" style="color:${mc === mp ? 'var(--text2)' : mc > mp ? 'var(--green)' : 'var(--red)'}">${mc === mp ? '≈' : (mc > mp ? '+' : '−') + Math.abs(mc - mp)}</b>`);
  const eatRow = row(JT('Съедено, ккал/день'), w.eatC ? fmt(w.eatC.a) : '—', w.eatP ? fmt(w.eatP.a) : '—', deltaCell('__eat', w.eatC, w.eatP));
  const rows = w.rows.map((r) => row(MET[r.key][1], r.c ? fmtM(r.key, r.c.a) : '—', r.p ? fmtM(r.key, r.p.a) : '—', deltaCell(r.key, r.c, r.p))).join('');
  const empty = !w.rows.length;
  return `<div class="sec"><h2>${JT('Неделя к неделе')}</h2><span class="muted" style="font-size:13px">7 ${JT('дн. vs прошлые')} 7</span></div>
    <section class="card" style="padding:6px 14px">
      <div class="mrow3 head"><span></span><span>${JT('Эта')}</span><span>${JT('Прошлая')}</span><span>Δ</span></div>
      ${mornRow}${eatRow}${alcRow}${rows}
      ${empty ? ('<p class="foot" style="padding:10px 0">'+JT('Загрузи скриншоты Whoop, Apple Health или Zepp Life — здесь появятся сон, пульс, HRV, вес, состав тела и остальное.')+'</p>') : ''}
    </section>`;
}
function alcoholStats() {
  const docs = S.stats.docs || [], t = dayKey();
  const NEXT = ['sleep_score', 'sleep_h', 'deep_h', 'recovery_pct', 'hrv', 'rhr'];
  const g = { yes: {}, no: {} }, cnt = { yes: 0, no: 0 }, wd = { yes: [], no: [] }, eat = { yes: [], no: [] };
  for (let i = 1; i <= 59; i++) {
    const k = addDays(t, -i), nx = addDays(k, 1);
    const e = docs.find((d) => d.day === k)?.entries;
    const a = alcoholOf(k, e).v; if (a == null) continue;
    const key = a ? 'yes' : 'no'; cnt[key]++;
    for (const m of NEXT) { const v = metricVal(nx, m); if (v != null) (g[key][m] ||= []).push(v); }
    const w0 = metricVal(k, 'weight_kg'), w1 = metricVal(nx, 'weight_kg'); if (w0 != null && w1 != null) wd[key].push(w1 - w0);
    if (e && e.length) eat[key].push(e.reduce((t2, x) => t2 + Number(x.kcal), 0));
  }
  const mean = (a) => (a && a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  return { NEXT, g, cnt, wd, eat, mean };
}
function alcoholBlock() {
  const st = alcoholStats(), { mean } = st;
  const enough = (a, b) => (a?.length || 0) >= 3 && (b?.length || 0) >= 3;
  const line = (label, ya, na, fmtv, dir) => {
    const y = mean(ya), n = mean(na), ok = enough(ya, na);
    let diff = ('<span class="muted">'+JT('мало данных')+'</span>');
    if (ok) { const d = y - n, bad = dir === 0 ? null : (d > 0) !== (dir > 0); diff = `<b class="num" style="color:${Math.abs(d) < 1e-9 ? 'var(--text2)' : bad ? 'var(--red)' : 'var(--green)'}">${d > 0 ? '+' : '−'}${fmtv(Math.abs(d))}</b>`; }
    return `<div class="mrow3"><span>${label}</span><span class="num">${y != null ? fmtv(y) : '—'}<small class="muted"> ${ya?.length || 0}</small></span><span class="num">${n != null ? fmtv(n) : '—'}<small class="muted"> ${na?.length || 0}</small></span><span>${diff}</span></div>`;
  };
  const rows = st.NEXT.map((m) => line(MET[m][1] + (' '+JT('(утро после)')), st.g.yes[m], st.g.no[m], (v) => fmtM(m, v), MET[m][4])).join('')
    + line(JT('Вес за ночь'), st.wd.yes, st.wd.no, (v) => r1(v) + (' '+JT('кг')), -1)
    + line(JT('Съедено в этот день'), st.eat.yes, st.eat.no, (v) => fmt(v) + (' '+JT('ккал')), -1);
  return `<div class="sec"><h2>${JT('Алкоголь')}</h2><span class="muted" style="font-size:13px">60 ${JT('дней')}</span></div>
    <section class="card" style="padding:6px 14px">
      <div class="mrow3 head"><span>${JT('Дней')}: ${st.cnt.yes} ${JT('с')} / ${st.cnt.no} ${JT('без')}</span><span>${JT('С алк.')}</span><span>${JT('Без')}</span><span>Δ</span></div>
      ${rows}
    </section>
    <p class="foot">${JT('День с алкоголем Kaloria отмечает сама по записям (вино, пиво, крепкое…) — или вручную на «Сегодня». Сон, HRV и пульс берутся за утро после. Разница считается, когда в каждой группе есть хотя бы 3 дня; маленькие цифры рядом — сколько дней в группе. Это сравнение, а не доказательство: в такие дни меняется и всё остальное — еда, время отбоя, стресс.')}</p>`;
}
function reviewBlock() {
  const r = S.stats.review;
  return `<section class="card review"><div class="k" style="display:flex;align-items:center;gap:8px;color:var(--indigo);font-weight:600">${I.spark}${JT('Разбор от')} Kaloria</div>
    ${r?.busy ? '<div class="spin" style="margin:10px auto"></div>' : r?.text ? `<div class="rtext">${esc(r.text)}</div>` : r?.err ? `<p class="foot" style="color:var(--orange);padding:0">${esc(r.err)}</p>` : ('<p class="foot" style="padding:0">Claude '+JT('посмотрит на неделю целиком: калории, активность, сон, восстановление, вес и алкоголь — и скажет, что реально меняется и что с этим делать.')+'</p>')}
    <button class="secondary" data-act="review" ${r?.busy ? 'disabled' : ''}>${r?.text ? JT('Обновить разбор') : JT('Сделать разбор недели')}</button></section>`;
}
async function makeReview() {
  const w = weekStats(), a = alcoholStats(), s = settings();
  const data = {
    goals: { kcal_limit: s.kcal_limit, protein_g: s.protein_g, activity_pct_counted: s.activity_pct },
    this_week_vs_last: Object.fromEntries([['eaten_kcal_per_day', [w.eatC?.a, w.eatP?.a]], ...w.rows.map((r) => [r.key, [r.c?.a ?? null, r.p?.a ?? null]])].map(([k, v]) => [k, v.map((x) => (x == null ? null : Math.round(x * 10) / 10))])),
    alcohol_days: { this_week: w.alcC.filter(Boolean).length, last_week: w.alcP.filter(Boolean).length },
    alcohol_vs_not_60d: Object.fromEntries([...a.NEXT.map((m) => [m + '_next_morning', [a.mean(a.g.yes[m]), a.g.yes[m]?.length || 0, a.mean(a.g.no[m]), a.g.no[m]?.length || 0]]), ['weight_change_overnight', [a.mean(a.wd.yes), a.wd.yes.length, a.mean(a.wd.no), a.wd.no.length]], ['eaten_kcal', [a.mean(a.eat.yes), a.eat.yes.length, a.mean(a.eat.no), a.eat.no.length]]]),
  };
  const { data: out, error } = await sb.functions.invoke('kaloria-estimate', { body: { mode: 'review', data } });
  if (error) { let m = ''; try { m = (await error.context?.json())?.message; } catch {} throw new Error(m || JT('Не получилось сделать разбор.')); }
  return String(out?.text || '').trim();
}


/* ================= views ================= */
function render() {
  if (!configured) return renderSetup();
  if (!S.user) return renderLogin();
  loginTheme(false);
  if (S.settings && S.day === dayKey() && S.tab === 'today') JK.status('kaloria', `${fmt(budget().remaining)} ${JT('ккал')}`);
  const views = { today: viewToday, morning: () => (S.sport === 'gym' ? viewGym() : viewMorning()), stats: viewStats, weight: viewWeight, profile: viewProfile };
  $app.innerHTML = views[S.tab]() + tabbar();
}
function tabbar() {
  const t = (id, label) => `<button data-act="tab" data-tab="${id}" class="${S.tab === id ? 'on' : ''}" ${S.tab === id ? 'aria-current="page"' : ''}>${I[id === 'profile' ? 'user' : id === 'morning' ? 'sun' : id]}<span>${label}</span></button>`;
  return `<nav class="tabbar">${t('today', JT('Сегодня'))}${t('morning', JT('Спорт'))}${t('stats', JT('Анализ'))}${t('weight', JT('Вес'))}${t('profile', JT('Профиль'))}</nav>`;
}
function renderSetup() {
  $app.innerHTML = `<div class="login"><h1>${JT('Почти готово')}</h1><p class="muted">${JT('Открой')} <b>config.js</b> ${JT('и вставь URL и anon key своего проекта Supabase. Подробно — в README.')}</p></div>`;
}
// My Apps: иконка и глиф — из пакета (icons/icon.svg, glyph.svg), не перерисовывать
const ICON_SVG = '<svg class="jicon" viewBox="0 0 100 100" role="img" aria-label="Kaloria"><rect width="100" height="100" fill="#2F4459"/><defs><linearGradient id="jk-kal" gradientUnits="userSpaceOnUse" x1="0" y1="16" x2="0" y2="84"><stop offset="0" stop-color="#1CC8FF"/><stop offset="1" stop-color="#22D3A6"/></linearGradient></defs><circle cx="50" cy="50" r="30" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="14"/><path d="M69.28 27.02 A30 30 0 1 0 69.28 72.98" fill="none" stroke="url(#jk-kal)" stroke-width="14" stroke-linecap="round"/><circle cx="67.68" cy="73.58" r="7.4" fill="rgba(0,0,0,0.14)"/><circle cx="69.88" cy="72.98" r="7.4" fill="#3BF1CB"/><text x="50" y="61" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, \'SF Pro Display\', Inter, system-ui, sans-serif" font-weight="800" font-size="30" fill="url(#jk-kal)">K</text></svg>';
const GLYPH_SVG = '<svg class="jwm" aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" stroke-opacity="0.24" stroke-width="14"/><path d="M69.28 27.02 A30 30 0 1 0 69.28 72.98" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round"/><circle cx="69.88" cy="72.98" r="7.4" fill="currentColor"/><text x="50" y="61" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, \'SF Pro Display\', Inter, system-ui, sans-serif" font-weight="800" font-size="30" fill="currentColor">K</text></svg>';
let themeSaved = null;
function loginTheme(on) {
  const ms = [...document.querySelectorAll('meta[name="theme-color"]')];
  if (on && !themeSaved) { themeSaved = ms.map((m) => m.content); ms.forEach((m) => { m.content = '#0A0F1C'; }); }
  if (!on && themeSaved) { ms.forEach((m, i) => { m.content = themeSaved[i]; }); themeSaved = null; }
}
function renderLogin() {
  loginTheme(true);
  $app.innerHTML = `<main class="jlogin">${GLYPH_SVG}
  <form class="jform" data-form="login">
    ${ICON_SVG}
    <h1>Kaloria</h1>
    <label class="sr" for="em">Email</label><input id="em" type="email" name="email" placeholder="Email" autocomplete="username" required>
    <label class="sr" for="pw">${JT('Пароль')}</label><input id="pw" type="password" name="password" placeholder="${JT('Пароль')}" autocomplete="current-password" required>
    <button type="submit">${JT('Войти')}</button></form></main>`;
}

function dayTitle() {
  const t = dayKey();
  if (S.day === t) return JT('Сегодня');
  if (S.day === addDays(t, -1)) return JT('Вчера');
  return parseDay(S.day).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' });
}
function alcoholCard() {
  const al = alcoholOf(S.day, S.entries), m = S.P.alcohol[S.day];
  const names = al.items.map((e) => e.name.replace(/\s*\(.*?\)/, '')).slice(0, 3).join(', ');
  const kc = al.items.reduce((t, e) => t + Number(e.kcal), 0);
  const state = al.v == null ? JT('Нет записей за день') : al.v ? `${JT('Был')}: ${esc(names || JT('отмечено вручную'))}${kc ? ` · ${fmt(kc)} ${JT('ккал')}` : ''}` : JT('Не было');
  return `<section class="card" style="display:flex;flex-direction:column;gap:10px;padding:14px 16px">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b style="font-weight:600">${JT('Алкоголь')}</b><span class="muted" style="font-size:13px;text-align:right">${state}${m == null && al.v != null ? (' '+JT('· авто')) : ''}</span></div>
    <div class="seg" style="grid-template-columns:repeat(3,minmax(0,1fr))">
      <button class="${m === false ? 'on' : ''}" data-act="alc" data-v="no">${JT('Не было')}</button>
      <button class="${m == null ? 'on' : ''}" data-act="alc" data-v="auto">${JT('Авто')}</button>
      <button class="${m === true ? 'on' : ''}" data-act="alc" data-v="yes">${JT('Был')}</button></div></section>`;
}
/* ---------- cumulative balance since the diary started ---------- */
const KCAL_PER_KG = 7700;
const sgn = (n, f) => (n > 0 ? '+' : n < 0 ? '−' : '') + f(Math.abs(n));
const kg1 = (x) => x.toLocaleString(JK.loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function calcBalance({ eaten, act, total, weights, limit, pct, today, restKcal = null }) {
  const logged = Object.keys(eaten).filter((k) => eaten[k] > 0 && k < today).sort();
  if (!logged.length) return null;
  const start = logged[0], days = [];
  for (let k = start; k < today; k = addDays(k, 1)) days.push(k);
  const thr = limit * 0.3, full = days.filter((k) => (eaten[k] || 0) >= thr);
  const avg = full.length ? full.reduce((t, k) => t + eaten[k], 0) / full.length : null;
  const imputed = [];
  const rest = Object.keys(total).filter((k) => k < today && act[k] > 0 && total[k] > act[k]).map((k) => total[k] - act[k]).sort((a, b) => a - b);
  const restEst = restKcal ?? (rest.length ? rest[Math.floor(rest.length / 2)] : null);
  let norm = 0, energy = 0, measured = 0, estimated = 0, fallback = 0;
  for (const k of days) {
    let e = eaten[k] || 0; const a = act[k] || 0;
    if (e < thr && avg != null) { imputed.push(k); e = Math.max(e, avg); }
    norm += e - (limit + Math.round(a * pct / 100));
    let burn;
    if (total[k]) { burn = total[k]; measured++; }
    else if (restEst != null) { burn = restEst + a; estimated++; }
    else { burn = limit + a; fallback++; }
    energy += e - burn;
  }
  const ws = Object.entries(weights).filter(([k, v]) => v > 0 && k >= addDays(start, -3)).sort(([a], [b]) => (a < b ? -1 : 1));
  const w0 = ws[0] || null, w1 = ws.length > 1 ? ws[ws.length - 1] : null;
  return { limitShown: limit, imputed, avg, start, n: days.length, norm, energy, kg: energy / KCAL_PER_KG, measured, estimated, fallback, restEst, w0, w1, wd: w1 ? w1[1] - w0[1] : null };
}
function balanceCard() {
  if (S.bal === undefined) {
    if (!S.balLoading) {
      S.balLoading = true;
      loadBalance().catch(() => { S.bal = null; }).finally(() => { S.balLoading = false; if (S.tab === 'today' && !S.stack.length) render(); });
    }
    return '';
  }
  const B = S.bal; if (!B) return '';
  const col = (n) => (n > 0 ? 'var(--red)' : n < 0 ? (B.imputed.length ? 'var(--orange)' : 'var(--green)') : 'var(--text)');
  const colW = (n) => (n > 0 ? 'var(--red)' : n < 0 ? 'var(--green)' : 'var(--text)');
  const since = parseDay(B.start).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' });
  let verdict = '';
  if (B.wd != null) {
    const gap = B.wd - B.kg;
    verdict = Math.abs(gap) < 0.5
      ? JT('Весы сходятся с калориями — учёт честный.')
      : gap > 0
        ? `${JT('Весы на')} ${kg1(gap)} ${JT('кг выше расчёта: вода и соль после застолий или недоучтённая еда.')}`
        : `${JT('Весы на')} ${kg1(-gap)} ${JT('кг ниже расчёта: ушла вода или расход выше, чем считают часы.')}`;
  }
  const src = [B.measured ? `${B.measured} ${JT('дн.')} — Apple Watch` : '', B.estimated ? `${B.estimated} ${JT('дн. — покой')} ${fmt(B.restEst)} (${JT('Миффлин) + активные')} Apple Watch` : '', B.fallback ? `${B.fallback} ${JT('дн. — по норме')}` : ''].filter(Boolean).join(', ');
  return `<section class="card bal">
    ${goalBlock()}
    <div class="balhead"><b>${JT('Баланс с')} ${esc(since)}</b><span class="muted">${B.n} ${JT('дн., без сегодня')}</span></div>
    <div class="balgrid">
      <div><span class="muted">${JT('К норме')}</span><b class="num" style="color:${col(B.norm)}">${sgn(Math.round(B.norm), fmt)}</b><small>${B.norm > 0 ? JT('переел, ккал') : JT('недоел, ккал')}</small></div>
      <div><span class="muted">${JT('К расходу')}</span><b class="num" style="color:${col(B.energy)}">${sgn(B.kg, kg1)} ${JT('кг')}</b><small>${sgn(Math.round(B.energy), fmt)} ${JT('ккал')}</small></div>
      <div><span class="muted">${JT('Весы')}</span><b class="num" style="color:${B.wd == null ? 'var(--text2)' : colW(B.wd)}">${B.wd == null ? '—' : sgn(B.wd, kg1) + (' '+JT('кг'))}</b><small>${B.w1 ? `${kg1(B.w0[1])} → ${kg1(B.w1[1])}` : B.w0 ? `${kg1(B.w0[1])} — ${JT('нужен ещё замер')}` : JT('внеси вес')}</small></div>
    </div>
    ${verdict ? `<p class="balv">${verdict}</p>` : ''}
    ${B.imputed.length ? `<p class="balv" style="color:var(--orange)">≈ ${B.imputed.length} ${JT('дн. посчитаны по среднему')} — ${fmt(B.avg)} ${JT('ккал')}: ${B.imputed.map((k) => parseDay(k).getDate()).join(', ')}. ${JT('Поэтому цифры оранжевые, а не зелёные.')}</p>` : ''}
    <p class="foot" style="margin:8px 0 0">${JT('«К норме» — против лимита')} ${fmt(B.limitShown)} + ${JT('активность. «К расходу» — против реального расхода тела, переведено в кг: 1 кг жира ≈ 7 700 ккал. Расход')}: ${src}. ${JT('Вес гуляет на 1–2 кг от воды и соли — смотри тренд от 2 недель.')}</p>
  </section>`;
}
async function loadBalance() {
  const [e, a, m, w] = await Promise.all([
    sb.from('kaloria_entries').select('day,kcal').range(0, 9999),
    sb.from('kaloria_activity').select('day,active_kcal'),
    sb.from('kaloria_metrics').select('day,key,value').in('key', ['total_kcal', 'active_kcal', 'weight_kg']),
    sb.from('kaloria_weights').select('day,kg'),
  ]);
  if (e.error) throw e.error;
  const eaten = {}, act = {}, total = {}, weights = {};
  for (const r of e.data) eaten[r.day] = (eaten[r.day] || 0) + Number(r.kcal);
  for (const r of a.data || []) act[r.day] = Number(r.active_kcal) || 0;
  const AW = await loadActive('2000-01-01').catch(() => ({}));
  for (const r of w.data || []) weights[r.day] = Number(r.kg);
  for (const r of m.data || []) {
    if (r.key === 'active_kcal' && !act[r.day]) act[r.day] = Number(r.value);
    if (r.key === 'weight_kg' && weights[r.day] == null) weights[r.day] = Number(r.value);
  }
  for (const [d, x] of Object.entries(AW)) act[d] = x.v;
  // расход = покой по Миффлину + активные Apple Watch; суточный расход Whoop в баланс не берём
  S.bal = calcBalance({ eaten, act, total, weights, limit: S.settings.kcal_limit, pct: S.settings.activity_pct, today: dayKey(), restKcal: S.restKcal });
  const wl = Object.entries(weights).filter(([, v]) => v > 0).sort(([a], [b]) => (a < b ? -1 : 1)).at(-1);
  const a14 = Array.from({ length: 14 }, (_, i) => act[addDays(dayKey(), -1 - i)]).filter((v) => v > 0);
  if (S.bal) Object.assign(S.bal, { wLast: wl ? wl[1] : null, act14: a14.length ? a14.reduce((x, y) => x + y, 0) / a14.length : 0 });
}
// цель по весу: сколько осталось, какой дефицит в день нужен и сколько есть, чтобы успеть к дате
function goalPlan() {
  const s = S.settings, B = S.bal;
  if (!s.goal_kg || !s.goal_date || !B?.wLast) return null;
  const days = Math.round((parseDay(s.goal_date) - parseDay(dayKey())) / 864e5);
  const toLose = B.wLast - Number(s.goal_kg), need = Math.max(0, toLose) * KCAL_PER_KG;
  const rest = S.restKcal || B.restEst || s.kcal_limit, burn = Math.round(rest + B.act14);
  const perDay = days > 0 ? need / days : null, intake = perDay != null ? Math.round(burn - perDay) : null;
  const share = Math.round(B.act14 * (s.activity_pct ?? 0) / 100);
  const limitRec = intake != null ? Math.max(0, Math.round((intake - share) / 10) * 10) : null;
  const atLimit = burn - (s.kcal_limit + share), proj = days > 0 ? B.wLast - atLimit * days / KCAL_PER_KG : null;
  const safeDays = Math.ceil(need / 750);
  return { days, toLose, need, burn, perDay, intake, limitRec, proj, rest, safeDate: addDays(dayKey(), safeDays), tooFast: intake != null && intake < rest };
}
function goalBlock() {
  const g = goalPlan(), s = S.settings;
  if (!g) return s.goal_kg ? '' : `<button class="link b" data-act="tab" data-tab="weight" style="font-size:15px;margin:6px 0 0">${JT('Поставить цель по весу')} ›</button>`;
  const date = parseDay(s.goal_date).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' });
  if (g.toLose <= 0) return `<div class="goalb"><b>${JT('Цель')} ${kg1(Number(s.goal_kg))} ${JT('кг достигнута')}</b><span class="muted">${JT('Поставь новую во вкладке «Вес».')}</span></div>`;
  if (g.days <= 0) return `<div class="goalb"><b>${JT('Срок цели прошёл')}</b><span class="muted">${JT('До')} ${kg1(Number(s.goal_kg))} ${JT('кг осталось')} ${kg1(g.toLose)} ${JT('кг. Поставь новую дату во вкладке «Вес».')}</span></div>`;
  const tile = (l, v, sub, c = '') => `<div><span class="muted">${l}</span><b class="num"${c ? ` style="color:${c}"` : ''}>${v}</b><small>${sub}</small></div>`;
  return `<div class="goalb"><div class="balhead"><b>${JT('Цель')} ${kg1(Number(s.goal_kg))} ${JT('кг к')} ${esc(date)}</b><span class="muted">${g.days} ${JT('дн.')}</span></div>
    <div class="balgrid">${tile(JT('Осталось'), `−${kg1(g.toLose)} ${JT('кг')}`, `${fmt(Math.round(g.need))} ${JT('ккал')}`)}${tile(JT('Дефицит в день'), `−${fmt(Math.round(g.perDay))}`, `${JT('ккал при расходе')} ~${fmt(g.burn)}`, g.tooFast ? 'var(--red)' : '')}${tile(JT('Есть в день'), `${fmt(g.intake)}`, JT('ккал всего'), g.tooFast ? 'var(--red)' : 'var(--green)')}</div>
    ${g.tooFast ? `<p class="balv" style="color:var(--red)">${JT('Это ниже базового обмена')} (${fmt(g.rest)} ${JT('ккал) — к этой дате только ценой мышц. Реально без вреда — к')} ${esc(parseDay(g.safeDate).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' }))} (−750 ${JT('ккал в день).')}</p>`
      : `<p class="balv">${JT('С текущим лимитом')} ${fmt(s.kcal_limit)} ${JT('к')} ${esc(date)} ${JT('будет')} ≈ ${kg1(g.proj)} ${JT('кг')}${g.proj > Number(s.goal_kg) + 0.3 ? (' '+JT('— не успеваешь')) : (' '+JT('— успеваешь'))}.</p>
      ${Math.abs(g.limitRec - s.kcal_limit) >= 50 ? `<button class="link b" data-act="calibapply" data-v="${g.limitRec}" style="font-size:15px">${JT('Поставить лимит')} ${fmt(g.limitRec)} ${JT('ккал')} ›</button>` : ''}`}
  </div>`;
}
/* ---------- Whoop-driven: recovery card, bedtime, biomarkers, correlations ---------- */
const mv = (k, key) => { const m = S.P?.metrics?.[k]?.[key]; return m && m.v != null ? Number(m.v) : null; };
function baseline(key, k, n = 30) {
  const v = []; for (let i = 1; i <= n; i++) { const x = mv(addDays(k, -i), key); if (x != null) v.push(x); }
  return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
const recColor = (r) => (r >= 67 ? 'var(--green)' : r >= 34 ? '#E5A800' : 'var(--red)');
const hhmmH = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
function recoveryAdvice(r, sleep) {
  if (r == null) return '';
  if (r < 34) return JT('Тело не восстановилось. Alpha сегодня не делай, Утро — облегчённое, вечером без алкоголя и спать раньше.');
  if (r < 67) return `${JT('Обычный день. Тренируйся в привычном объёме, без рекордов')}${sleep != null && sleep < 6.5 ? (' '+JT('— сна было мало, ляг сегодня раньше')) : ''}.`;
  return JT('Хорошее восстановление — день для Alpha, интервалов или рекорда в Утре.');
}
function bedtime(k) {
  const need = mv(k, 'sleep_need_h'); if (need == null) return null;
  const w = []; for (let i = 0; i < 7; i++) { const x = mv(addDays(k, -i), 'wake_min'); if (x != null) w.push(x); }
  if (!w.length) return null;
  w.sort((a, b) => a - b); const wake = w[Math.floor(w.length / 2)];
  let m = wake - Math.round(need * 60) - 15; if (m < 0) m += 1440;
  return { at: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, need };
}
function syncLabel() {
  const t = S.whoop?.synced_at; if (!t) return 'Whoop';
  const d = new Date(t), today = dayKey(d) === dayKey();
  return `Whoop · ${today ? '' : d.toLocaleDateString(JK.loc, { day: 'numeric', month: 'short' }) + ' '}${d.toLocaleTimeString(JK.loc, { hour: '2-digit', minute: '2-digit' })}`;
}
function recoveryCard() {
  const k = S.day, r = mv(k, 'recovery_pct'); if (r == null || !S.P) return '';
  const C = 2 * Math.PI * 44, col = recColor(r);
  const row = (label, v, fmtv, key, goodUp) => {
    if (v == null) return '';
    const b = baseline(key, k), d = b != null ? v - b : null;
    const good = d == null || Math.abs(d) < (key === 'sleep_h' ? 0.25 : 1) ? null : (d > 0) === goodUp;
    return `<div class="rrow"><span class="muted">${label}</span><b class="num" style="color:${good == null ? 'var(--text)' : good ? 'var(--green)' : 'var(--red)'}">${fmtv(v)}</b>${b != null ? `<small class="muted num">${JT('норма')} ${fmtv(b)}</small>` : ''}</div>`;
  };
  const sleep = mv(k, 'sleep_h'), bt = k === dayKey() && new Date().getHours() >= 17 ? bedtime(k) : null;
  return `<section class="card recov">
    <div class="rhead"><b style="color:${col}">${JT('Восстановление')}</b><span class="muted">${esc(syncLabel())}</span></div>
    <div class="rbody"><div class="ring" style="width:104px;height:104px"><svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label="${JT('Восстановление')} ${r}%">
      <circle cx="52" cy="52" r="44" fill="none" stroke="var(--fill2)" stroke-width="10"/>
      <circle cx="52" cy="52" r="44" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(r / 100 * C).toFixed(1)} 1000" transform="rotate(-90 52 52)"/></svg>
      <div class="c"><span class="num" style="font-size:26px;font-weight:700">${r}%</span></div></div>
      <div class="rrows">${row('HRV', mv(k, 'hrv'), (x) => Math.round(x) + (' '+JT('мс')), 'hrv', true)}${row(JT('Пульс покоя'), mv(k, 'rhr'), (x) => Math.round(x), 'rhr', false)}${row(JT('Сон'), sleep, hhmmH, 'sleep_h', true)}${row(JT('Нагрузка вчера'), mv(addDays(k, -1), 'strain'), (x) => x.toFixed(1).replace('.', ','), 'strain', true)}</div></div>
    <p class="radv">${recoveryAdvice(r, sleep)}</p>
    ${strainCoach(k)}
    ${bt ? `<p class="rbed">🌙 ${JT('Ляг до')} <b>${bt.at}</b> — ${JT('тебе нужно')} ${hhmmH(bt.need)} ${JT('сна.')}</p>` : ''}
  </section>`;
}
function strainTarget(r) { return Math.max(6, Math.min(18, Math.round((6 + r * 0.12) * 2) / 2)); }
function goalRing(cur, goal, color, label, fmtv) {
  const C = 2 * Math.PI * 30, f = goal > 0 ? Math.min(1, cur / goal) : 0, done = goal > 0 && cur >= goal;
  return `<div class="ring" style="width:72px;height:72px;flex:none"><svg width="72" height="72" viewBox="0 0 72 72" role="img" aria-label="${label}: ${fmtv(cur)} ${JT('из')} ${fmtv(goal)}">
    <circle cx="36" cy="36" r="30" fill="none" stroke="var(--fill2)" stroke-width="7"/>
    ${cur > 0 ? `<circle cx="36" cy="36" r="30" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(f * C).toFixed(1)} 1000" transform="rotate(-90 36 36)"/>` : ''}
    <circle cx="36" cy="6" r="4" fill="var(--card)" stroke="${color}" stroke-width="2"/></svg>
    <div class="c"><span class="num" style="font-size:${done ? 14 : 13}px;font-weight:700;color:${color}">${done ? '✓' : Math.round(f * 100) + '%'}</span></div></div>`;
}
function strainCoach(k) {
  if (k !== dayKey()) return '';
  const r = mv(k, 'recovery_pct'); if (r == null) return '';
  const own = S.strainGoal > 0, cur = mv(k, 'strain') ?? 0, tgt = own ? S.strainGoal : strainTarget(r), gap = Math.round((tgt - cur) * 10) / 10;
  const f1 = (x) => x.toFixed(1).replace('.', ',');
  const hard = cur >= 14 ? (' '+JT('Выше 14 каждая единица даётся тяжелее — шкала логарифмическая.')) : '';
  let tips;
  if (gap <= 0.3) tips = [JT('Цель на сегодня выполнена.'), JT('Дальше — только прогулка и сон: восстановление сейчас важнее лишней нагрузки.')];
  else if (r < 34) tips = [JT('Восстановление красное — набирай только лёгким: прогулка 30–40 минут.'), JT('Alpha и интервалы сегодня пропусти.')];
  else if (gap <= 2) tips = [JT('Быстрая прогулка 30–40 минут — примерно +1,5–2.'), JT('Или Утро/Alpha (~15 минут) — примерно +1,5–2.')];
  else if (gap <= 4) tips = [JT('Гребля 25–30 минут, сопротивление 6–7 — примерно +3–4.'), JT('Или интервалы бег 4 / шаг 4 × 3 — примерно +3–4.')];
  else tips = [JT('Alpha + гребля 20 минут — примерно +5.'), JT('Или бег 40–45 минут в разговорном темпе — примерно +5–6.')];
  const C = 2 * Math.PI * 36, frac = (x) => Math.min(1, x / 21), ang = frac(tgt) * 360 - 90;
  const tx = 44 + 36 * Math.cos(ang * Math.PI / 180), ty = 44 + 36 * Math.sin(ang * Math.PI / 180);
  const blue = '#0093E7';
  return `<div class="strain"><div class="sring"><div class="ring" style="width:88px;height:88px"><svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label="${JT('Нагрузка')} ${f1(cur)} ${JT('из 21, цель')} ${f1(tgt)}">
      <circle cx="44" cy="44" r="36" fill="none" stroke="var(--fill2)" stroke-width="8"/>
      <circle cx="44" cy="44" r="36" fill="none" stroke="${blue}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(frac(cur) * C).toFixed(1)} 1000" transform="rotate(-90 44 44)"/>
      <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="5" fill="var(--card)" stroke="${blue}" stroke-width="2.5"/></svg>
      <div class="c"><span class="num" style="font-size:22px;font-weight:700;color:${blue}">${f1(cur)}</span><small class="muted" style="font-size:10px">${JT('нагрузка')}</small></div></div>
    <div class="sinfo"><div class="sh"><b>${JT('Цель')} ${f1(tgt)} <small class="muted" style="font-weight:500">· ${own ? '≈ ' + (S.settings?.active_goal || 700) + (' '+JT('ккал')) : 'Whoop'}</small></b><span class="muted num">${gap > 0.3 ? (JT('осталось')+' ') + f1(gap) : JT('выполнено')}</span></div>
    <ul class="stips">${tips.map((x) => `<li>${x}</li>`).join('')}</ul></div></div>
    <p class="foot" style="margin:6px 0 0">${JT('Шкала как в Whoop: 0–21, кружок — цель.')} ${own ? `${JT('Цель — стрейн, который ты обычно набираешь за')} ${S.settings?.active_goal || 700} ${JT('активных ккал (медиана за 30 дней, пересчитывается сама).')}` : JT('Цель — оценка Kaloria по восстановлению: красное → до 10, жёлтое → 10–14, зелёное → 14–18.')}${hard}</p></div>`;
}
function recoveryHint() {
  const r = mv(dayKey(), 'recovery_pct');
  return r != null && r < 34 ? `<p class="balv" style="color:var(--red);margin:0">${JT('Восстановление')} ${r}% — ${JT('сегодня сделай облегчённо: тот же план, но без добивания до отказа. Прогресс не пропадёт.')}</p>` : '';
}
/* biomarkers */
const BIOM = [['recovery_pct', JT('Восстановление'), (x) => Math.round(x) + '%', true], ['hrv', 'HRV', (x) => Math.round(x) + (' '+JT('мс')), true], ['rhr', JT('Пульс покоя'), (x) => Math.round(x), false],
  ['sleep_h', JT('Сон'), hhmmH, true], ['strain', JT('Нагрузка'), (x) => x.toFixed(1).replace('.', ','), null], ['spo2', 'SpO₂', (x) => x.toFixed(1).replace('.', ',') + '%', true], ['skin_temp', JT('Температура кожи'), (x) => x.toFixed(1).replace('.', ',') + '°', null]];
function sparkSvg(vals, color) {
  const pts = vals.map((v, i) => [i, v]).filter((p) => p[1] != null); if (pts.length < 2) return '';
  const ys = pts.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), sp = hi - lo || 1, W = 120, H = 34, n = vals.length - 1;
  const xy = pts.map(([i, v]) => [(i / n) * W, H - 3 - ((v - lo) / sp) * (H - 6)]);
  const last = xy[xy.length - 1];
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${xy.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3" fill="${color}"/></svg>`;
}
function biomarkers() {
  const t = dayKey(), days = Array.from({ length: 30 }, (_, i) => addDays(t, i - 29));
  const rows = BIOM.map(([key, name, f, goodUp]) => {
    const vals = days.map((k) => mv(k, key)), have = vals.filter((v) => v != null);
    if (have.length < 2) return '';
    const last = have[have.length - 1];
    const r7 = vals.slice(-7).filter((v) => v != null), r23 = vals.slice(0, -7).filter((v) => v != null);
    const a7 = r7.length ? r7.reduce((a, b) => a + b, 0) / r7.length : null, a23 = r23.length >= 3 ? r23.reduce((a, b) => a + b, 0) / r23.length : null;
    let trend = JT('нужно больше дней'), col = 'var(--text2)';
    if (a7 != null && a23 != null) {
      const d = (a7 - a23) / (Math.abs(a23) || 1);
      if (Math.abs(d) < 0.03) trend = JT('→ стабильно');
      else { trend = d > 0 ? JT('↑ растёт') : JT('↓ снижается'); if (goodUp != null) col = (d > 0) === goodUp ? 'var(--green)' : 'var(--red)'; }
    }
    return `<div class="brow"><div><div class="bname">${name}</div><div class="btrend"><span style="color:${col}">${trend}</span> · <b class="num">${f(last)}</b></div></div>${sparkSvg(vals, col === 'var(--text2)' ? 'var(--text2)' : col)}</div>`;
  }).join('');
  return rows ? `<section class="card"><div class="hhead"><b>${JT('Биомаркеры · 30 дней')}</b><span class="muted">${esc(syncLabel())}</span></div>${rows}</section>` : '';
}
/* correlations: what the evening does to the next morning */
function corrData() {
  const t = dayKey(), E = S.habE || {}, F = S.fastsH || [], out = [];
  for (let i = 1; i <= 90; i++) {
    const k = addDays(t, -i), nx = addDays(k, 1);
    const rec = mv(nx, 'recovery_pct'), hrv = mv(nx, 'hrv'), sl = mv(nx, 'sleep_h'), deep = mv(nx, 'deep_h');
    if (rec == null && hrv == null) continue;
    const a = alcCell(k), ents = E[k] || [];
    const lastAt = ents.reduce((m, e) => Math.max(m, e.created_at ? Date.parse(e.created_at) : 0), 0);
    const lateMeal = lastAt ? new Date(lastAt).getHours() >= 21 || new Date(lastAt).getHours() < 4 : null;
    const fast = F.find((f) => dayKey(new Date(f.start)) === k);
    const fastH = fast ? ((fast.end || Date.now()) - fast.start) / 3600e3 : null;
    out.push({ k, rec, hrv, sl, deep, alc: a ? a.t !== JT('трезвый') : null, late: lateMeal, short: fastH == null ? null : fastH < 16, hard: mv(k, 'strain') == null ? null : mv(k, 'strain') >= 10 });
  }
  return out;
}
function correlations() {
  const D = corrData(); if (D.length < 3) return '';
  const avg = (arr, f) => { const v = arr.map(f).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const pair = (title, flag, yes, no) => {
    const A = D.filter((d) => d[flag] === true), B = D.filter((d) => d[flag] === false);
    if (A.length < 2 || B.length < 2) return `<div class="corr"><div class="ct">${title}</div><div class="muted" style="font-size:13px">${JT('Мало данных')}: ${A.length} ${JT('против')} ${B.length} — ${JT('нужно хотя бы по 2 утра.')}</div></div>`;
    const bars = [[JT('Восстановление'), (d) => d.rec, (x) => Math.round(x) + '%', 100], ['HRV', (d) => d.hrv, (x) => Math.round(x) + (' '+JT('мс')), null], [JT('Сон'), (d) => d.sl, hhmmH, null]].map(([n, f, fm, mx]) => {
      const a = avg(A, f), b = avg(B, f); if (a == null || b == null) return '';
      const m = mx || Math.max(a, b) * 1.15;
      return `<div class="cm">${n}</div><div class="cb"><i style="width:${(b / m * 100).toFixed(0)}%;background:var(--green)"></i><span class="num">${fm(b)}</span></div><div class="cb"><i style="width:${(a / m * 100).toFixed(0)}%;background:var(--text2)"></i><span class="num">${fm(a)}</span></div>`;
    }).join('');
    return `<div class="corr"><div class="ct">${title}</div><div class="cleg"><span><i style="background:var(--green)"></i>${no} (${B.length})</span><span><i style="background:var(--text2)"></i>${yes} (${A.length})</span></div><div class="cgrid">${bars}</div></div>`;
  };
  return `<section class="card"><div class="hhead"><b>${JT('Что вечер делает с утром')}</b></div>
    <p class="foot" style="margin:0 0 6px">${JT('Утренние цифры Whoop после вечеров двух типов. Это корреляция, не доказательство — смотри на разницу при 5+ днях в каждой группе.')}</p>
    ${pair(JT('Алкоголь'), 'alc', JT('после алкоголя'), JT('трезвые вечера'))}${pair(JT('Поздняя еда (после 21:00)'), 'late', JT('ел поздно'), JT('до 21:00'))}${pair(JT('Голодание 16+ часов'), 'short', JT('меньше 16 ч'), JT('16+ ч'))}${pair(JT('Тяжёлый день (нагрузка 10+)'), 'hard', JT('нагрузка 10+'), JT('меньше 10'))}</section>`;
}
/* Whoop workouts in the gym */
const WK_MAP = [[/row/i, JT('Гребля')], [/run|jog/i, JT('Бег')], [/walk|hik/i, JT('Ходьба')], [/cycl|bik|spin/i, JT('Велосипед')], [/weight|strength|functional|power/i, JT('Силовая')], [/yoga|stretch|pilates/i, JT('Растяжка')]];
const wkName = (sp) => (WK_MAP.find(([re]) => re.test(sp || '')) || [null, sp ? sp.replace(/[_-]/g, ' ') : JT('Тренировка')])[1];
function whoopWorkouts(k) {
  const L = S.wk?.[k] || []; if (!L.length) return '';
  return `<div class="grow2"><div class="gname">${JT('Из')} Whoop <span class="muted" style="font-weight:400">· ${JT('записано само')}</span></div>${L.map((w) => `<div class="wkrow"><span>${esc(wkName(w.sport))}</span><span class="muted num">${Math.round(w.minutes)} ${JT('мин')}${w.strain != null ? ` · ${JT('нагрузка')} ${Number(w.strain).toFixed(1).replace('.', ',')}` : ''}${w.kcal ? ` · ${Math.round(w.kcal)} ${JT('ккал')}` : ''}</span></div>`).join('')}</div>`;
}
function viewToday() {
  const b = budget(), s = S.settings;
  const ate = b.eaten, imp = S.day < dayKey() && b.eaten < b.limit * 0.3 && S.bal?.avg ? Math.max(b.eaten, S.bal.avg) : null;
  if (imp != null) { b.eaten = imp; b.remaining = b.limit + b.act - imp; }
  const total = b.limit + b.act, over = b.remaining < 0;
  const C = 2 * Math.PI * 64, pct = Math.min(1, total ? b.eaten / total : 0);
  const ring = over ? 'var(--red)' : (imp != null) ? 'var(--orange)' : 'var(--green)';
  const bar = (v, goal, color) => `<div class="bar"><i style="width:${Math.min(100, goal ? v / goal * 100 : 0)}%;background:${color}"></i></div>`;
  const mac = (name, v, goal, color) => `<div><span class="muted">${name}</span>${bar(v, goal, color)}<b class="num">${fmt(v)} / ${goal} ${JT('г')}</b></div>`;
  const synced = S.activity ? `Apple Health · ${new Date(S.activity.updated_at).toLocaleTimeString(JK.loc, { hour: '2-digit', minute: '2-digit' })}` : JT('Нажми — синхронизировать');
  const wd = parseDay(S.day).toLocaleDateString(JK.loc, { weekday: 'long', day: 'numeric', month: 'long' });
  const isToday = S.day === dayKey();
  const meals = Object.entries(MEALS).map(([k, m]) => {
    const list = S.entries.filter((e) => e.meal === k);
    const kc = list.reduce((t, e) => t + Number(e.kcal), 0);
    const summary = list.length ? list.map((e) => e.name).join(', ') : JT('Пока пусто');
    return `<section class="meal">
      <div class="mh"><div class="badge" style="background:${m.bg};color:${m.ink}">${m.l}</div>
        <div class="grow" style="flex:1;min-width:0"><b style="font-weight:600">${m.name}</b><span class="s" style="font-size:13px;color:var(--text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">${esc(summary)}</span></div>
        <span class="num" style="font-weight:600;font-size:15px">${list.length ? fmt(kc) : '—'}</span>
        <button class="plus" data-act="add" data-meal="${k}" aria-label="${JT('Добавить')}: ${m.name}"><span>${I.plusW}</span></button></div>
      ${list.map((e) => `<button class="row" data-act="edit" data-id="${e.id}"><span class="grow"><span class="t">${e.est ? '≈ ' : ''}${esc(e.name)}</span><span class="s num">${fmt(e.grams)} ${JT('г')}${e.est ? (' '+JT('· оценка')) : ''}</span></span><span class="num muted">${fmt(e.kcal)}</span></button>`).join('')}
    </section>`;
  }).join('');
  return `<main class="view">
    <header class="head"><div><div class="eyebrow">${esc(wd)}</div><h1>${dayTitle()}</h1></div>
      <div class="btns"><button class="round" data-act="prev" aria-label="${JT('Предыдущий день')}">${I.left}</button>
      <button class="todaybtn" data-act="gotoday" ${isToday ? 'disabled' : ''}>${JT('Сегодня')}</button>
      <button class="round" data-act="next" aria-label="${JT('Следующий день')}" ${isToday ? 'disabled' : ''}>${I.right}</button></div></header>
    <section class="card">
      <div class="summary">
        <div class="ring"><svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label="${JT('Съедено')} ${Math.round(pct * 100)}% ${JT('бюджета')}">
          <circle cx="75" cy="75" r="64" fill="none" stroke="var(--green-soft)" stroke-width="16"/>
          <circle cx="75" cy="75" r="64" fill="none" stroke="${ring}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 75 75)"/></svg>
          <div class="c"><span class="big num">${imp != null ? '≈' : ''}${fmt(Math.abs(b.remaining))}</span><span class="lbl">${over ? JT('сверх нормы') : JT('осталось')}</span></div></div>
        <div class="eq">
          <div><span>${JT('Лимит')}</span><b class="num">${fmt(b.limit)}</b></div><hr>
          <div><span>${JT('Активность')} · Apple Watch · ${s.activity_pct}%</span><b class="num" style="color:var(--orange)">+ ${fmt(b.act)}</b></div><hr>
          <div><span>${JT('Съедено')}</span><b class="num">− ${imp != null ? '≈ ' : ''}${fmt(b.eaten)}</b></div>
        </div>
      </div>
      <div class="macros">${mac(JT('Белки'), b.p, s.protein_g, 'var(--p)')}${mac(JT('Жиры'), b.f, s.fat_g, 'var(--f)')}${mac(JT('Углеводы'), b.c, s.carbs_g, 'var(--c)')}</div>
    </section>
    ${fastCard()}
    ${recoveryCard()}
    <div class="tiles">
      <button class="tile gtile" data-act="activity" aria-label="${JT('Активность: открыть')}">${goalRing(b.raw, s.active_goal || 700, '#FF9500', JT('Активные ккал'), fmt)}<span class="gt"><span class="k" style="color:var(--orange)">${I.flame}${JT('Активные')}</span><span class="v num">${fmt(b.raw)}</span><span class="s">${JT('из')} ${fmt(s.active_goal || 700)}<br><span class="nw">${S.activity?.manual_kcal ? JT('вручную') : 'Apple Watch'}</span></span></span></button>
      <button class="tile gtile" data-act="activity" aria-label="${JT('Шаги: открыть')}">${goalRing(Number(S.activity?.steps) || 0, s.steps_goal, '#0093E7', JT('Шаги'), fmt)}<span class="gt"><span class="k" style="color:var(--blue)">${I.steps}${JT('Шаги')}</span><span class="v num">${S.activity?.steps != null ? fmt(S.activity.steps) : '—'}</span><span class="s">${JT('из')} ${fmt(s.steps_goal)}<br><span class="nw">${S.activity?.manual_steps ? JT('вручную') : S.activity?.steps_src === 'whoop' ? 'Whoop' : 'Apple Watch'}</span></span></span></button>
    </div>
    <button class="syncbtn" data-act="sync"><span class="ic">${I.sync || '⟳'}</span><span class="grow">${JT('Синхронизировать')} Apple Watch<small>${S.activity?.updated_at ? (JT('обновлено')+' ') + new Date(S.activity.updated_at).toLocaleTimeString(JK.loc, { hour: '2-digit', minute: '2-digit' }) + (S.day !== dayKey() ? ' · ' + parseDay(S.day).toLocaleDateString(JK.loc, { day: 'numeric', month: 'short' }) : '') : JT('за этот день данных ещё нет')}</small></span></button>
    <label class="shotbtn" for="devMain">${I.camera}<span>${JT('Данные с устройств')}<small>${JT('Скриншоты Whoop, Apple Health, Фитнес, Zepp Life — можно несколько')}</small></span></label>
    <input id="devMain" class="sr" type="file" accept="image/*" multiple data-ch="dev">
    ${(imp != null) ? `<p class="balv" style="color:var(--orange);margin:-4px 4px 0">${JT('День записан не полностью — кольцо и баланс считают его по среднему')}, ${fmt(S.bal.avg)} ${JT('ккал. Записано')}: ${fmt(ate)}.</p>` : ''}
    <div class="sec"><h2>${JT('Аналитика')}</h2></div>
    ${habitsCard()}
    ${balanceCard()}
    <div class="sec"><h2>${JT('Питание')}</h2><span class="muted num" style="font-size:15px">${fmt(ate)} ${JT('ккал')}</span></div>
    ${meals}
    ${S.P ? alcoholCard() : ''}
    <button class="card missed" data-act="missed"><span class="k">${I.spark}${JT('Пропущенные калории')}</span><span class="s">${JT('Забыл записать? Опиши словами, что ел — Kaloria оценит граммы и калории.')}</span></button>
  </main>`;
}


/* ---------- калибровка лимита по весам ---------- */
const mifflin = (s, kg) => (s.height_cm && s.age && kg ? Math.round(10 * kg + 6.25 * s.height_cm - 5 * s.age + 5) : null);
async function loadCalib() {
  const t = dayKey(), from = addDays(t, -28);
  const [e, w, m, AW] = await Promise.all([
    sb.from('kaloria_entries').select('day,kcal').gte('day', from).lt('day', t).range(0, 9999),
    sb.from('kaloria_weights').select('day,kg').gte('day', addDays(from, -3)),
    sb.from('kaloria_metrics').select('day,value').eq('key', 'weight_kg').gte('day', addDays(from, -3)),
    loadActive(from, addDays(t, -1)).catch(() => ({})),
  ]);
  const eaten = {}; for (const r of e.data || []) eaten[r.day] = (eaten[r.day] || 0) + Number(r.kcal);
  const W = {}; for (const r of m.data || []) W[r.day] = Number(r.value); for (const r of w.data || []) W[r.day] = Number(r.kg);
  const s = S.settings, thr = Math.max(1100, s.kcal_limit * 0.7);
  const full = Object.keys(eaten).filter((k) => eaten[k] >= thr).sort();
  const E = full.length ? full.reduce((a, k) => a + eaten[k], 0) / full.length : null;
  const A = full.length ? full.reduce((a, k) => a + (AW[k]?.v || 0) * s.activity_pct / 100, 0) / full.length : 0;
  const pts = Object.entries(W).filter(([, v]) => v > 20).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [(parseDay(k) - parseDay(from)) / 864e5, v]);
  let slope = null, span = 0;
  if (pts.length >= 2) {
    span = pts.at(-1)[0] - pts[0][0];
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const den = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    if (den > 0) slope = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / den;
  }
  const kg = pts.length ? pts.at(-1)[1] : (S.weights?.[0] ? Number(S.weights[0].kg) : null);
  const ok = full.length >= 14 && pts.length >= 6 && span >= 14, pre = !ok && full.length >= 7 && pts.length >= 3 && span >= 7;
  const burn = (ok || pre) && E != null && slope != null ? Math.round(E - slope * KCAL_PER_KG) : null;
  const sug = burn ? Math.max(1400, Math.round((burn - A - (s.deficit_kcal ?? 500)) / 50) * 50) : null;
  S.calib = { full: full.length, short: Object.keys(eaten).filter((k) => eaten[k] > 0 && eaten[k] < thr).length, weighs: pts.length, span, E, A, slope, kg, burn, sug, ok, pre, bmr: mifflin(s, kg), rest: S.restKcal };
}
function calibCard() {
  if (S.calib === undefined) { if (!S.calibLoading) { S.calibLoading = true; loadCalib().catch(() => { S.calib = null; }).finally(() => { S.calibLoading = false; if (S.tab === 'stats' && !S.stack.length) render(); }); } return ''; }
  const C = S.calib; if (!C) return '';
  const s = S.settings, bar = (v, n) => `<div class="cbar"><i style="width:${Math.min(100, v / n * 100)}%;background:${v >= n ? 'var(--green)' : 'var(--blue)'}"></i></div>`;
  const tdee = C.bmr ? `${fmt(Math.round(C.bmr * 1.35))}–${fmt(Math.round(C.bmr * 1.55))}` : '—';
  const row = (l, v, sub = '') => `<div class="crow"><span>${l}${sub ? `<small>${sub}</small>` : ''}</span><b class="num">${v}</b></div>`;
  let body;
  if (C.burn) {
    const wk = C.slope * 7;
    body = `${row(JT('Реальный расход'), fmt(C.burn) + (' '+JT('ккал')), `${JT('ел в среднем')} ${fmt(C.E)}, ${JT('вес')} ${wk > 0 ? '+' : ''}${kg1(wk)} ${JT('кг/нед')}`)}
      ${row(JT('Активность в бюджете'), '+ ' + fmt(C.A), `${JT('в среднем')}, ${s.activity_pct}% ${JT('от активных')}`)}
      ${row(`${JT('Лимит под дефицит')} ${fmt(s.deficit_kcal ?? 500)}`, fmt(C.sug) + (' '+JT('ккал')), `${JT('сейчас')} ${fmt(s.kcal_limit)}`)}
      ${C.sug !== s.kcal_limit ? `<button class="primary" data-act="calibapply" data-v="${C.sug}" style="height:44px;margin-top:6px">${JT('Поставить лимит')} ${fmt(C.sug)}</button>` : ('<p class="balv" style="color:var(--green)">'+JT('Лимит совпадает с расчётом.')+'</p>')}
      ${C.pre ? ('<p class="foot" style="margin:6px 0 0;color:var(--orange)">'+JT('Предварительно: данных меньше 14 дней, цифра может уплыть на ±300.')+'</p>') : ''}`;
  } else {
    body = `<p class="foot" style="margin:0 0 8px">${JT('Расход посчитается по факту: сколько ты ел минус сколько ушло с весов. Нужно 14 полных дней еды и 6 взвешиваний за 2+ недели.')}</p>
      <div class="cprog"><span>${JT('Полные дни еды')}</span><b class="num">${C.full}/14</b></div>${bar(C.full, 14)}
      <div class="cprog"><span>${JT('Взвешивания')}</span><b class="num">${C.weighs}/6</b></div>${bar(C.weighs, 6)}
      ${C.short ? `<p class="balv" style="color:var(--orange)">${C.short} ${JT('дн. записаны неполностью (меньше')} ${fmt(Math.max(1100, s.kcal_limit * 0.7))} ${JT('ккал) — в расчёт не идут.')}</p>` : ''}`;
  }
  return `<section class="card calib"><div class="balhead"><b>${JT('Калибровка лимита')}</b><span class="muted">28 ${JT('дней')}</span></div>
    ${body}
    <div class="cref">${row(JT('Базовый обмен (Миффлин)'), C.bmr ? fmt(C.bmr) : '—', C.bmr ? `${s.height_cm} ${JT('см')}, ${s.age} ${JT('лет')}, ${kg1(C.kg)} ${JT('кг')}` : JT('укажи рост и возраст в профиле'))}
      ${row(JT('Ожидаемый расход'), tdee, JT('базовый × 1,35–1,55 при твоей активности'))}</div>
    ${C.bmr && s.kcal_limit < C.bmr ? `<p class="balv" style="color:var(--orange)">${JT('Лимит')} ${fmt(s.kcal_limit)} ${JT('ниже базового обмена')} ${fmt(C.bmr)}. ${JT('Без активности это дефицит')} ~${fmt(Math.round(C.bmr * 1.35 - s.kcal_limit))} ${JT('ккал — быстро, но с риском потерять мышцы. Белок')} ${fmt(s.protein_g)} ${JT('г держи обязательно.')}</p>` : ''}
  </section>`;
}

/* ---------- Apple против Whoop: насколько суточный расход Whoop предсказывает активные калории Apple ---------- */
async function loadAW() {
  const from = addDays(dayKey(), -60);
  const [a, m] = await Promise.all([
    sb.from('kaloria_activity').select('day,active_kcal,updated_at').gte('day', from).lt('day', dayKey()),
    sb.from('kaloria_metrics').select('day,value').eq('key', 'total_kcal').gte('day', from),
  ]);
  const W = Object.fromEntries((m.data || []).map((r) => [r.day, Number(r.value)]));
  const rest = S.restKcal || mifflin(S.settings, Number(S.weights?.[0]?.kg) || null) || 1850;
  // только полные дни Apple: запись обновлена после 22:00 того же дня (дневные снимки занижены)
  const pts = (a.data || []).filter((r) => W[r.day] > 1000 && Number(r.active_kcal) > 0 && Date.parse(r.updated_at) >= parseDay(r.day).getTime() + 22 * 3600e3)
    .map((r) => ({ d: r.day, x: Math.max(0, W[r.day] - rest), y: Number(r.active_kcal) }));
  let fit = null;
  if (pts.length >= 3) {
    const n = pts.length, mx = pts.reduce((t, p) => t + p.x, 0) / n, my = pts.reduce((t, p) => t + p.y, 0) / n;
    const sxx = pts.reduce((t, p) => t + (p.x - mx) ** 2, 0), syy = pts.reduce((t, p) => t + (p.y - my) ** 2, 0), sxy = pts.reduce((t, p) => t + (p.x - mx) * (p.y - my), 0);
    if (sxx > 0 && syy > 0) { const k = sxy / sxx; fit = { r: sxy / Math.sqrt(sxx * syy), k, b: my - k * mx }; }
  }
  S.aw = { pts, fit, rest };
}
function awCard() {
  if (S.aw === undefined) { if (!S.awLoading) { S.awLoading = true; loadAW().catch(() => { S.aw = null; }).finally(() => { S.awLoading = false; if (S.tab === 'stats' && !S.stack.length) render(); }); } return ''; }
  const A = S.aw; if (!A) return '';
  const N = 14, n = A.pts.length, f = A.fit;
  const W = 320, H = 150, P = 28, xs = A.pts.map((p) => p.x), ys = A.pts.map((p) => p.y);
  const xM = Math.max(400, ...xs) * 1.1, yM = Math.max(800, ...ys) * 1.1;
  const X = (v) => P + (v / xM) * (W - P - 8), Y = (v) => H - P + 6 - (v / yM) * (H - P - 6);
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${JT('Активные калории Apple против расхода Whoop по дням')}">
    <line x1="${P}" y1="${H - P + 6}" x2="${W - 8}" y2="${H - P + 6}" stroke="var(--sep, #ccc)"/><line x1="${P}" y1="6" x2="${P}" y2="${H - P + 6}" stroke="var(--sep, #ccc)"/>
    <text x="${W - 8}" y="${H - 6}" text-anchor="end" font-size="10" fill="var(--text2)">Whoop: ${JT('расход − покой, ккал')}</text>
    <text x="${P + 4}" y="14" font-size="10" fill="var(--text2)">Apple, ${JT('ккал')}</text>
    ${f && n >= 3 ? `<line x1="${X(0)}" y1="${Y(Math.max(0, f.b))}" x2="${X(xM)}" y2="${Y(Math.max(0, f.b + f.k * xM))}" stroke="#0093E7" stroke-width="1.5" stroke-dasharray="4 3" opacity=".7"/>` : ''}
    ${A.pts.map((p) => `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="4" fill="#FF9500" opacity=".85"><title>${p.d}: Apple ${fmt(p.y)}, Whoop ${fmt(p.x)}</title></circle>`).join('')}</svg>`;
  let verdict;
  if (n < N) verdict = `<p class="foot" style="margin:6px 0 0">${JT('Мало данных')}: <b>${n} ${JT('из')} ${N}</b> ${JT('полных дней с Apple и Whoop. Нужна синхронизация Apple до конца дня (автозапуск в 23:55): через пару недель здесь появится связь.')}</p>`;
  else {
    const r = f?.r ?? 0, lvl = r >= 0.7 ? [JT('сильная'), 'var(--green)'] : r >= 0.4 ? [JT('средняя'), 'var(--orange)'] : [JT('слабая'), 'var(--red)'];
    verdict = `<p class="balv" style="color:${lvl[1]};margin:6px 0 0">${JT('Связь')} ${lvl[0]}: r = ${r.toFixed(2).replace('.', ',')} ${JT('по')} ${n} ${JT('дням.')}</p>
      <p class="foot" style="margin:4px 0 0">${r >= 0.7 ? `Apple ≈ ${f.k.toFixed(2).replace('.', ',')} × Whoop ${f.b >= 0 ? '+' : '−'} ${fmt(Math.abs(f.b))}. Whoop ${JT('можно подставлять, когда Apple не прислал данные.')}` : JT('Whoop не заменит Apple для калорий: Apple остаётся главным, Whoop — для восстановления и нагрузки.')}</p>`;
  }
  return `<section class="card"><div class="balhead" style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b>Apple ${JT('против')} Whoop</b><span class="muted">60 ${JT('дней')}</span></div>${svg}${verdict}
    <p class="foot" style="margin:4px 0 0">${JT('Точка — день. По горизонтали расход Whoop минус покой')} ${fmt(A.rest)} (${JT('Миффлин), по вертикали активные калории Apple Watch.')}</p></section>`;
}

/* ---------- stats ---------- */
async function loadStats() {
  const n = S.stats.range, from = addDays(dayKey(), -(n - 1));
  const [e, a] = await Promise.all([
    sb.from('kaloria_entries').select('day,kcal,protein').gte('day', from),
    sb.from('kaloria_activity').select('day,active_kcal').gte('day', from),
  ]);
  if (e.error) throw e.error;
  const AW = await loadActive(from).catch(() => ({}));
  const days = [];
  for (let i = 0; i < n; i++) {
    const k = addDays(from, i);
    const eaten = e.data.filter((x) => x.day === k).reduce((t, x) => t + Number(x.kcal), 0);
    const protein = e.data.filter((x) => x.day === k).reduce((t, x) => t + Number(x.protein), 0);
    const act = Math.round((AW[k]?.v ?? (Number(a.data?.find((x) => x.day === k)?.active_kcal) || 0)) * S.settings.activity_pct / 100);
    days.push({ k, eaten, protein, act, budget: S.settings.kcal_limit + act });
  }
  S.stats.days = days;
  const { data: docs } = await sb.from('kaloria_entries').select('day,name,kcal,protein').gte('day', addDays(dayKey(), -59));
  const by = {}; for (const r of docs || []) (by[r.day] ||= []).push(r);
  S.stats.docs = Object.entries(by).map(([day, entries]) => ({ day, entries }));
}
function viewStats() {
  const days = S.stats.days;
  const seg = `<div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))"><button data-act="range" data-n="7" class="${S.stats.range === 7 ? 'on' : ''}">7 ${JT('дней')}</button><button data-act="range" data-n="30" class="${S.stats.range === 30 ? 'on' : ''}">30 ${JT('дней')}</button></div>`;
  if (!days) return `<main class="view"><header class="head"><h1>${JT('Анализ')}</h1></header>${habitsBig()}${calibCard()}${awCard()}${biomarkers()}${correlations()}${seg}<div class="spin"></div></main>`;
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
  const lbls = days.map((d, i) => `<small>${showLbl(i) ? (S.stats.range === 7 ? parseDay(d.k).toLocaleDateString(JK.loc, { weekday: 'short' }) : parseDay(d.k).getDate()) : ''}</small>`).join('');
  return `<main class="view"><header class="head"><h1>${JT('Анализ')}</h1></header>${habitsBig()}${calibCard()}${awCard()}${biomarkers()}${correlations()}
    ${weeklyBlock()}
    ${alcoholBlock()}
    ${reviewBlock()}
    <div class="sec" style="margin-top:4px"><h2>${JT('Калории')}</h2></div>
    ${seg}
    <section class="card"><div class="bars" role="img" aria-label="${JT('Калории по дням')}"><div class="budget" style="bottom:${(S.settings.kcal_limit / max * 100).toFixed(1)}%"></div>${bars}</div>
      <div class="lbls">${lbls}</div>
      <p class="foot" style="padding:8px 0 0">${JT('Пунктир — базовый лимит')} ${fmt(S.settings.kcal_limit)}. ${JT('Красный — день сверх бюджета с учётом активности.')}</p></section>
    <div class="statgrid">
      <div class="tile"><span class="s">${JT('Среднее потребление')}</span><span class="v num">${fmt(avg(logged, (d) => d.eaten))}</span><span class="s">${JT('ккал/день')}</span></div>
      <div class="tile"><span class="s">${JT('Средний баланс')}</span><span class="v num" style="color:${balance >= 0 ? 'var(--green)' : 'var(--red)'}">${balance >= 0 ? '−' : '+'}${fmt(Math.abs(logged.length ? balance / logged.length : 0))}</span><span class="s">${JT('ккал/день к бюджету')}</span></div>
      <div class="tile"><span class="s">${JT('Дней в бюджете')}</span><span class="v num">${inNorm} ${JT('из')} ${logged.length}</span><span class="s">${JT('с записями')}</span></div>
      <div class="tile"><span class="s">${JT('Белок в среднем')}</span><span class="v num">${fmt(avg(logged, (d) => d.protein))} ${JT('г')}</span><span class="s">${JT('цель')} ${S.settings.protein_g} ${JT('г')}</span></div>
    </div>
    <p class="foot">${JT('Суммарный дефицит')} ${fmt(Math.max(0, balance))} ${JT('ккал')} ≈ ${r1(Math.max(0, balance) / 7700)} ${JT('кг жира в теории. Реальность покажет вкладка «Вес».')}</p></main>`;
}

/* ---------- weight ---------- */
async function loadWeights() {
  const { data, error } = await sb.from('kaloria_weights').select('*').order('day', { ascending: false }).limit(90);
  if (error) throw error;
  S.weights = data;
  const m = await sb.from('kaloria_metrics').select('day,value').eq('key', 'waist_cm').order('day', { ascending: false }).limit(90);
  S.waist = (m.data || []).map((r) => ({ day: r.day, cm: Number(r.value) }));
}
function viewWeight() {
  const w = S.weights;
  const last = w[0];
  const weekAgo = w.find((x) => x.day <= addDays(dayKey(), -7));
  const diff = last && weekAgo ? Number(last.kg) - Number(weekAgo.kg) : null;
  const pts = w.slice(0, 60).reverse();
  let chart = ('<div class="empty">'+JT('Добавь первое взвешивание')+'</div>');
  if (pts.length > 1) {
    const ks = pts.map((p) => Number(p.kg)), mn = Math.min(...ks) - 0.5, mx = Math.max(...ks) + 0.5;
    const t0 = parseDay(pts[0].day).getTime(), t1 = parseDay(pts.at(-1).day).getTime() || t0 + 1;
    const xy = pts.map((p) => [8 + (parseDay(p.day).getTime() - t0) / Math.max(1, t1 - t0) * 324, 8 + (1 - (Number(p.kg) - mn) / (mx - mn)) * 124]);
    chart = `<svg viewBox="0 0 340 140" width="100%" role="img" aria-label="${JT('График веса')}"><polyline points="${xy.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${xy.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="var(--blue)"/>`).join('')}</svg>
      <div style="display:flex;justify-content:space-between;font-size:12px" class="muted num"><span>${r1(mx - 0.5)} ${JT('кг макс.')}</span><span>${r1(mn + 0.5)} ${JT('кг мин.')}</span></div>`;
  }
  const wa = S.waist || [], wl = wa[0], wa30 = wa.find((x) => x.day <= addDays(dayKey(), -28));
  const wdiff = wl && wa30 ? wl.cm - wa30.cm : null;
  const today = dayKey(), wT = w.find((x) => x.day === today), waT = wa.find((x) => x.day === today);
  const hist = [...new Set([...w.slice(0, 14).map((x) => x.day), ...wa.slice(0, 14).map((x) => x.day)])].sort().reverse().slice(0, 14);
  return `<main class="view"><header class="head"><h1>${JT('Вес')}</h1></header>
    <section class="card" style="display:flex;justify-content:space-between;align-items:flex-end">
      <div><div class="muted" style="font-size:13px">${JT('Последний')}</div><div class="num" style="font-size:34px;font-weight:700">${last ? r1(last.kg) : '—'} <span class="muted" style="font-size:20px">${JT('кг')}</span></div></div>
      <div style="text-align:right"><div class="muted" style="font-size:13px">${JT('За 7 дней')}</div><div class="num" style="font-size:20px;font-weight:600;color:${diff == null ? 'inherit' : diff <= 0 ? 'var(--green)' : 'var(--red)'}">${diff == null ? '—' : (diff > 0 ? '+' : '') + r1(diff) + (' '+JT('кг'))}</div></div></section>
    <section class="card" style="display:flex;justify-content:space-between;align-items:flex-end">
      <div><div class="muted" style="font-size:13px">${JT('Талия')}</div><div class="num" style="font-size:28px;font-weight:700">${wl ? r1(wl.cm) : '—'} <span class="muted" style="font-size:18px">${JT('см')}</span></div>${wl ? `<div class="muted" style="font-size:12px">${parseDay(wl.day).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' })}</div>` : ''}</div>
      <div style="text-align:right"><div class="muted" style="font-size:13px">${JT('За 4 недели')}</div><div class="num" style="font-size:20px;font-weight:600;color:${wdiff == null ? 'inherit' : wdiff <= 0 ? 'var(--green)' : 'var(--red)'}">${wdiff == null ? '—' : (wdiff > 0 ? '+' : '') + r1(wdiff) + (' '+JT('см'))}</div></div></section>
    <form class="list form" data-form="weight"><div class="row"><label for="wkg">${JT('Вес сегодня, кг')}</label><input id="wkg" name="kg" type="text" inputmode="decimal" autocomplete="off" placeholder="${last ? r1(last.kg).replace(',', '.') : '80.0'}" value="${wT ? String(wT.kg) : ''}"></div>
      <div class="row"><label for="wcm">${JT('Талия, см')}</label><input id="wcm" name="waist" type="text" inputmode="decimal" autocomplete="off" placeholder="${wl ? r1(wl.cm).replace(',', '.') : '90'}" value="${waT ? String(waT.cm) : ''}"></div>
      <div class="row"><span></span><button class="link b" type="submit">${JT('Сохранить')}</button></div></form>
    <section class="card">${chart}</section>
    <div class="caption">${JT('Цели')}</div>
    <div class="list form">
      <div class="row"><label for="s_goal_kg">${JT('Целевой вес')}</label><input id="s_goal_kg" data-ch="setting" name="goal_kg" type="text" inputmode="decimal" value="${S.settings.goal_kg ?? ''}" placeholder="85"><span class="muted">${JT('кг')}</span></div>
      <div class="row"><label for="s_goal_date">${JT('К дате')}</label><input id="s_goal_date" data-ch="setting" name="goal_date" type="date" value="${S.settings.goal_date ?? ''}" min="${addDays(dayKey(), 1)}"></div>
      ${[['protein_g', JT('Белки')], ['fat_g', JT('Жиры')], ['carbs_g', JT('Углеводы')]].map(([n, l]) => `<div class="row"><label for="s_${n}">${l}</label><input id="s_${n}" data-ch="setting" name="${n}" type="number" inputmode="numeric" value="${S.settings[n] ?? ''}"><span class="muted">${JT('г/день')}</span></div>`).join('')}
    </div>
    ${(() => { const g = S.bal ? goalPlan() : null; return g && g.toLose > 0 && g.days > 0 ? `<p class="foot" style="margin:4px 4px 0">${JT('До цели')} −${kg1(g.toLose)} ${JT('кг за')} ${g.days} ${JT('дн. — это')} ${kg1(g.toLose / g.days * 7)} ${JT('кг в неделю, есть')} ≈ ${fmt(g.intake)} ${JT('ккал в день. Подробно — на главной.')}</p>` : ('<p class="foot" style="margin:4px 4px 0">'+JT('План по дням — на главной, в карточке баланса.')+'</p>'); })()}
    <p class="foot" style="margin:0 4px">${JT('Талию мерь раз в неделю, утром натощак, на уровне пупка, на выдохе. Она показывает уход жира честнее весов: вес скачет от воды, талия — нет.')}</p>
    ${hist.length ? `<div class="caption">${JT('История')}</div><div class="list">${hist.map((d) => { const a = w.find((x) => x.day === d), b = wa.find((x) => x.day === d); return `<div class="row"><span class="grow"><span class="t">${parseDay(d).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long', weekday: 'short' })}</span></span><span class="num">${[a ? r1(a.kg) + (' '+JT('кг')) : '', b ? r1(b.cm) + (' '+JT('см')) : ''].filter(Boolean).join(' · ')}</span></div>`; }).join('')}</div>` : ''}
  </main>`;
}

/* ---------- profile ---------- */
async function loadToken() {
  const { data } = await sb.from('kaloria_tokens').select('token').order('created_at', { ascending: false }).limit(1);
  S.token = data?.[0]?.token || null;
}
/* ---------- Whoop ---------- */
async function whoopCall(action, extra = {}) {
  const { data, error } = await sb.functions.invoke('kaloria-whoop', { body: { action, ...extra } });
  if (error) { let m = error.message; try { m = (await error.context.json()).message || m; } catch { /* plain error */ } throw new Error(m); }
  return data;
}
async function whoopBoot() {
  const q = new URLSearchParams(location.search).get('whoop');
  if (q) { history.replaceState(null, '', location.pathname); toast({ ok: JT('Whoop подключён — данные подтянуты'), denied: JT('Подключение Whoop отменено'), expired: JT('Ссылка устарела — нажми «Подключить» ещё раз'), badclient: JT('Whoop не принял Client Secret — проверь WHOOP_CLIENT_SECRET в Supabase'), error: JT('Не получилось подключить Whoop') }[q] || 'Whoop'); }
  try { S.whoop = await whoopCall('status'); } catch (e) { S.whoop = { error: e.message }; if (!S.stack.length) render(); return; }
  const stale = !S.whoop.synced_at || Date.now() - Date.parse(S.whoop.synced_at) > 15 * 60e3;
  if (q === 'ok' || (S.whoop.connected && stale)) {
    try { if (q !== 'ok') { await whoopCall('sync', { days: 7 }); S.whoop.synced_at = new Date().toISOString(); } await loadExtras(); S.actDay = (await loadActive(S.day, S.day))[S.day] || null; { const r = await sb.from('kaloria_activity').select('*').eq('day', S.day).maybeSingle(); if (r.data) S.activity = r.data; } S.bal = undefined; S.habE = undefined; } catch (e) { console.warn('whoop sync', e); }
  }
  if (!S.stack.length) render();
}
const whoopReauth = (m) => /истёк|Whoop token 4\d\d|invalid_grant|invalid_request/.test(m || '');
function whoopRow() {
  const W = S.whoop;
  if (!W) return `<div class="row"><span class="grow"><span class="t">Whoop</span><span class="s">${JT('Проверяю подключение…')}</span></span></div>`;
  if (W.error) return `<div class="row"><span class="grow"><span class="t">Whoop</span><span class="s">${esc(W.error)}</span></span></div>`;
  if (!W.connected) return `<button class="row" data-act="whoopconnect"><span class="grow"><span class="t">Whoop</span><span class="s">${JT('Восстановление, сон, HRV, нагрузка — автоматически')}</span></span><b style="color:var(--blue)">${JT('Подключить')}</b></button>`;
  if (whoopReauth(W.last_error)) return `<button class="row" data-act="whoopconnect"><span class="grow"><span class="t">Whoop · ${JT('доступ истёк')}</span><span class="s">Whoop ${JT('перестал принимать ключ доступа')}${W.synced_at ? (JT(', данные до')+' ') + esc(new Date(W.synced_at).toLocaleString(JK.loc, { day: 'numeric', month: 'short' })) : ''}. ${JT('Войди в Whoop ещё раз — история сохранится.')}</span></span><b style="color:var(--blue)">${JT('Переподключить')}</b></button>
    <button class="row" data-act="whoopoff"><span class="grow"><span class="t" style="color:var(--red)">${JT('Отключить')} Whoop</span></span></button>`;
  const when = W.synced_at ? new Date(W.synced_at).toLocaleString(JK.loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : JT('ещё не было');
  return `<button class="row" data-act="whoopsync"><span class="grow"><span class="t">Whoop · ${JT('подключён')}</span><span class="s">${JT('Синхронизация')}: ${esc(when)}${W.last_error ? (' '+JT('· ошибка:')+' ') + esc(W.last_error) : ''}</span></span><b style="color:var(--blue)">${JT('Обновить')}</b></button>
    <button class="row" data-act="whoopoff"><span class="grow"><span class="t" style="color:var(--red)">${JT('Отключить')} Whoop</span></span></button>`;
}
function viewProfile() {
  const s = S.settings;
  const num = (name, label, v, unit) => `<div class="row"><label for="s_${name}">${label}</label><input id="s_${name}" data-ch="setting" name="${name}" type="number" inputmode="numeric" value="${v}"><span class="muted">${unit}</span></div>`;
  const copyRow = (label, value, key) => `<div class="row"><span class="grow"><span class="t">${label}</span><span class="s">${esc(value)}</span></span><button class="link b" data-act="copy" data-key="${key}">${JT('Копировать')}</button></div>`;
  return `<main class="view"><header class="head"><h1>${JT('Профиль')}</h1></header>
    <div class="caption">${JT('Устройства')}</div>
    <div class="list">${whoopRow()}</div>
    <div class="caption">${JT('Тело')}</div>
    <div class="list form">${num('height_cm', JT('Рост'), s.height_cm ?? '', JT('см'))}${num('age', JT('Возраст'), s.age ?? '', JT('лет'))}${num('deficit_kcal', JT('Дефицит'), s.deficit_kcal ?? 500, JT('ккал/день'))}</div>
    <p class="foot" style="margin:4px 4px 0">${JT('Для калибровки лимита в «Анализе». Дефицит 500 ≈ −0,5 кг в неделю.')}</p>
    <div class="caption">${JT('Цели на день')}</div>
    <div class="list form">${num('kcal_limit', JT('Лимит калорий'), s.kcal_limit, JT('ккал'))}${num('active_goal', JT('Активные калории'), s.active_goal ?? 400, JT('ккал'))}${num('steps_goal', JT('Шаги'), s.steps_goal, '')}</div>
    <p class="foot" style="margin:4px 4px 0">${JT('Белки, жиры, углеводы и цель по весу — во вкладке «Вес».')}</p>
    <div class="caption">${JT('Уведомления')}</div>
    <div class="list">${notifyRows()}</div>
    <div class="caption">${JT('Учёт активности')}</div>
    <div class="card" style="display:flex;flex-direction:column;gap:8px">
      <div style="display:flex;justify-content:space-between"><label for="s_pct">${JT('Возвращать сожжённое')}</label><b class="num" id="pctv">${s.activity_pct}%</b></div>
      <input id="s_pct" type="range" min="0" max="100" step="5" value="${s.activity_pct}" data-in="pct" data-ch="setting" name="activity_pct">
      <span class="muted" style="font-size:13px">${JT('Часы завышают расход. 50–70% — разумный запас.')}</span></div>
    <div class="caption">Apple Health · ${JT('«Команды»')}</div>
    <div class="list form">
      <div class="row"><label for="s_sc">${JT('Имя команды')}</label><input id="s_sc" data-ch="setting" name="shortcut_name" type="text" value="${esc(s.shortcut_name)}"></div>
      ${S.token ? copyRow(JT('Токен'), S.token.slice(0, 10) + '…', 'token') + copyRow(JT('Адрес'), SUPABASE_URL + '/rest/v1/rpc/kaloria_ingest_activity', 'url') + copyRow(JT('Ключ apikey'), SUPABASE_ANON_KEY.slice(0, 16) + '…', 'anon') : ''}
      <div class="row"><button class="link b" data-act="token">${S.token ? JT('Создать новый токен') : JT('Создать токен')}</button></div></div>
    <p class="foot">${JT('Эти три значения вставь в «Команду». Новый токен отключает старый.')}</p>
    <div class="list"><button class="row" data-act="logout"><span class="t" style="color:var(--red)">${JT('Выйти')}</span></button></div>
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
  if (!sh) { dictStop(); $sheet.innerHTML = ''; document.body.style.overflow = ''; return; }
  document.body.style.overflow = 'hidden';
  const html = { add: sheetAdd, product: sheetProduct, scan: sheetScan, custom: sheetCustom, fasting: sheetFasting, missed: sheetMissed, activity: sheetActivity, devices: sheetDevices }[sh.type](sh);
  $sheet.innerHTML = `<div class="sheet ${sh.type === 'scan' ? '' : ''}" ${animate ? '' : 'style="animation:none"'} role="dialog" aria-modal="true">${html}</div>`;
  if (sh.type === 'add') { renderAddList(); if (animate && sh.focus) setTimeout(() => $('#q')?.focus(), 300); }
  if (sh.type === 'scan') startScan();
  if (sh.type !== 'missed') dictStop();
  if (sh.type === 'missed' && sh.focus && animate && !sh.stage) setTimeout(() => { const t = $('#mText'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 300);
}

/* ---------- add ---------- */
function sheetAdd(sh) {
  const kc = S.entries.filter((e) => e.meal === sh.meal).reduce((t, e) => t + Number(e.kcal), 0);
  const tab = (id, l) => `<button role="tab" aria-selected="${sh.tab === id}" class="${sh.tab === id ? 'on' : ''}" data-act="addtab" data-tab="${id}">${l}</button>`;
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="close">${JT('Отмена')}</button><div class="ttl">${MEALS[sh.meal].name}<small class="num">${fmt(kc)} ${JT('ккал добавлено')}</small></div><button class="link b r" data-act="close">${JT('Готово')}</button></div>
    <div class="search"><label>${I.search}<span class="sr">${JT('Поиск продукта')}</span><input id="q" type="search" placeholder="${sh.tab === 'days' ? JT('Поиск за 30 дней') : JT('Продукт или блюдо')}" value="${esc(sh.q)}" data-in="q" autocomplete="off" enterkeyhint="search"></label>
      <button class="scanbtn" data-act="scan" aria-label="${JT('Сканировать штрихкод')}">${I.barcode}</button></div>
    <div class="mtools">${SR ? `<button type="button" class="micbtn" data-act="describe" data-listen="1">${I.mic}<span>${JT('Надиктовать')}</span></button>` : `<button type="button" class="micbtn" data-act="describe">${I.mic}<span>${JT('Описать словами')}</span></button>`}
      <label class="mphadd" for="addPhoto" role="button">${I.camera}<span>${JT('Фото еды')}</span></label><input id="addPhoto" class="sr" type="file" accept="image/*" multiple data-ch="addphoto"></div>
    <div class="seg ${sh.q && sh.tab !== 'days' ? 'hidden' : ''}" id="addseg" role="tablist" style="grid-template-columns:repeat(4,minmax(0,1fr))">${tab('recent', JT('Недавние'))}${tab('days', JT('30 дней'))}${tab('fav', JT('Избранное'))}${tab('mine', JT('Мои'))}</div>
    <div id="addList"></div></div>`;
}
let qTimer;
async function renderAddList() {
  const sh = top(); if (!sh || sh.type !== 'add') return;
  const box = $('#addList'); if (!box) return;
  $('#addseg')?.classList.toggle('hidden', !!sh.q && sh.tab !== 'days');
  const qi = $('#q'); if (qi) qi.placeholder = sh.tab === 'days' ? JT('Поиск за 30 дней') : JT('Продукт или блюдо');
  box.innerHTML = '<div class="spin"></div>';
  try {
    let foods = [], caption = '', footer = '';
    const q = sh.q.trim();
    if (sh.tab === 'days') {
      let req = sb.from('kaloria_entries').select('day,meal,food_id,name,grams,kcal,protein,fat,carbs,created_at')
        .gte('day', addDays(dayKey(), -30)).lt('day', S.day);
      for (const w of q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4)) req = req.ilike('name', `%${w.replace(/[%_\\]/g, '').replace(/[её]/g, '_')}%`);
      const { data, error } = await req.order('day', { ascending: false }).order('created_at').limit(1000);
      if (error) throw error;
      foods = data.filter((e) => Number(e.grams) > 0).map((e) => { const g = Number(e.grams); return {
        id: e.food_id, name: e.name, kcal: e.kcal / g * 100, protein: e.protein / g * 100, fat: e.fat / g * 100, carbs: e.carbs / g * 100,
        _lastGrams: g, _day: e.day, _meta: `${MEALS[e.meal]?.name || ''} · ${fmt(g)} ${JT('г')}` }; });
      if (q && foods.length) caption = `${JT('Найдено за 30 дней')}: ${foods.length}`;
      if (q) footer = `<button class="secondary" data-act="daysbase" style="margin-top:12px">${JT('Искать')} «${esc(q)}» ${JT('во всей базе')}</button>`;
    } else if (q) {
      let req = sb.from('kaloria_foods').select('*');
      for (const w of q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4)) {
        req = req.ilike('name', `%${w.replace(/[%_\\]/g, '').replace(/[её]/g, '_')}%`);
      }
      const { data, error } = await req.order('source', { ascending: false }).order('name').limit(40);
      if (error) throw error;
      foods = data; caption = data.length ? JT('В твоей базе') : '';
      footer = sh.off ? '' : `<button class="secondary" data-act="offsearch" style="margin-top:12px">${JT('Искать')} «${esc(q)}» ${JT('в')} Open Food Facts</button>`;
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
      caption = foods.length ? JT('Недавние') : '';
    } else if (sh.tab === 'fav') {
      const { data, error } = await sb.from('kaloria_favorites').select('food_id, kaloria_foods(*)');
      if (error) throw error;
      foods = data.map((x) => x.kaloria_foods).filter(Boolean);
      caption = foods.length ? JT('Избранное') : '';
    } else {
      const { data, error } = await sb.from('kaloria_foods').select('*').eq('owner', S.user.id).order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      foods = data; caption = foods.length ? JT('Твои продукты') : '';
    }
    if (top() !== sh) return;
    sh.list = foods;
    const empty = { days: q ? `${JT('За 30 дней')} «${esc(q)}» ${JT('не ел.')}` : JT('За последние 30 дней записей нет.'), recent: JT('Здесь появится то, что ты ешь чаще всего. Начни с поиска.'), fav: JT('Нажми ☆ на карточке продукта.'), mine: JT('Свои продукты и всё, что ты отсканировал.') };
    const byDay = () => { const t = dayKey(), out = []; let cur = null;
      foods.forEach((f, i) => { if (f._day !== cur) { cur = f._day; out.push({ d: cur, rows: [] }); } out.at(-1).rows.push(foodRow(f, i, 'pick')); });
      return out.map((g) => { const kc = foods.filter((f) => f._day === g.d).reduce((a, f) => a + f.kcal * f._lastGrams / 100, 0);
        const lbl = g.d === addDays(t, -1) ? JT('Вчера') : parseDay(g.d).toLocaleDateString(JK.loc, { weekday: 'short', day: 'numeric', month: 'long' });
        return `<div class="caption" style="margin:14px 0 8px;display:flex;justify-content:space-between"><span>${lbl}</span><span class="num">${fmt(kc)} ${JT('ккал')}</span></div><div class="list">${g.rows.join('')}</div>`; }).join(''); };
    let html = foods.length && sh.tab === 'days' ? (caption ? `<div class="caption" style="margin-bottom:-6px">${caption}</div>` : '') + byDay()
      : foods.length ? `<div class="caption" style="margin-bottom:8px">${caption}</div><div class="list">${foods.map((f, i) => foodRow(f, i, 'pick')).join('')}</div>`
      : `<div class="empty">${q && sh.tab !== 'days' ? JT('В базе ничего не нашлось.') : empty[sh.tab]}</div>`;
    if (sh.off) {
      html += sh.off === 'loading' ? '<div class="spin"></div>'
        : `<div class="caption" style="margin:16px 0 8px">Open Food Facts</div>${sh.off.length ? `<div class="list">${sh.off.map((f, i) => foodRow(f, i, 'pickoff')).join('')}</div>` : ('<div class="empty">'+JT('Тоже пусто.')+'</div>')}`;
    }
    html += footer + `<p class="foot" style="text-align:center;margin-top:16px">${JT('Нет в базе?')} <button class="link" data-act="custom" style="min-height:0;padding:0">${JT('Создать продукт')}</button></p>`;
    box.innerHTML = html;
  } catch (e) { box.innerHTML = ''; fail(e); }
}
function foodRow(f, i, act) {
  const g = defaultGrams(f);
  const meta = f._meta || [f.brand, f._lastGrams ? `${fmt(g)} ${JT('г · как в прошлый раз')}` : f.serving_label ? `${f.serving_label} · ${fmt(g)} ${JT('г')}` : `${fmt(g)} ${JT('г')}`].filter(Boolean).join(' · ');
  return `<div class="row" style="padding-right:4px"><button data-act="${act}" data-i="${i}" style="flex:1;min-width:0;border:0;background:none;text-align:left;padding:4px 0;display:flex;flex-direction:column;gap:2px">
    <span class="t" style="max-width:100%">${esc(f.name)}</span><span class="s" style="max-width:100%">${esc(meta)}</span></button>
    <span class="num muted" style="font-size:15px">${fmt(f.kcal * g / 100)}</span>
    <button class="addq" data-act="${act === 'pick' ? 'quick' : 'quickoff'}" data-i="${i}" aria-label="${JT('Быстро добавить')}: ${esc(f.name)}">${I.plusC}</button></div>`;
}

/* ---------- product ---------- */
function sheetProduct(sh) {
  const f = sh.food; sh.date ||= S.day; sh.time ||= defaultTime(sh.meal, sh.date);
  const chipsG = [...new Set([f.serving_g ? Number(f.serving_g) : null, 100, 150, 200, 250].filter(Boolean))].slice(0, 5);
  const chip = (g) => `<button class="chip ${gNum(sh.grams) === g ? 'on' : ''}" data-act="grams" data-g="${g}">${f.serving_label && g === Number(f.serving_g) ? esc(f.serving_label) : g + (' '+JT('г'))}</button>`;
  const seg = Object.entries(MEALS).map(([k, m]) => `<button class="${sh.meal === k ? 'on' : ''}" data-act="meal" data-meal="${k}">${m.short}</button>`).join('');
  const src = { seed: JT('Базовая таблица'), off: 'Open Food Facts', user: JT('Твой продукт') }[f.source] || '';
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="back" style="display:flex;align-items:center;gap:2px">${I.left}${JT('Назад')}</button><span></span>
      ${f.id ? `<button class="link r" data-act="fav" aria-label="${sh.fav ? JT('Убрать из избранного') : JT('В избранное')}" aria-pressed="${!!sh.fav}" style="display:flex">${I.star(sh.fav)}</button>` : '<span></span>'}</div>
    <h1 class="big-title">${esc(f.name)}</h1>
    <p class="muted" style="margin:-8px 4px 0;font-size:15px">${fmt(f.kcal)} ${JT('ккал на 100 г')}${f.brand ? ' · ' + esc(f.brand) : ''}${src ? ' · ' + src : ''}</p>
    <section class="card"><div class="stepper">
      <button class="bt" data-act="step" data-d="-10" aria-label="${JT('Меньше на 10 г')}">${I.minus}</button>
      <div class="grams"><label class="sr" for="gIn">${JT('Граммы')}</label><input id="gIn" class="num" type="text" inputmode="decimal" value="${sh.grams}" data-in="grams"><span>${JT('г')}</span></div>
      <button class="bt" data-act="step" data-d="10" aria-label="${JT('Больше на 10 г')}">${I.plus}</button></div>
      <div class="chips">${chipsG.map(chip).join('')}</div></section>
    <section class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-weight:600">${JT('Калории')}</b><b class="num" id="pk" style="font-size:28px">0</b></div>
      <div class="kv"><div><span>${JT('Белки')}</span><b class="num" id="pp" style="color:var(--p)">0</b></div><div><span>${JT('Жиры')}</span><b class="num" id="pf" style="color:var(--f)">0</b></div><div><span>${JT('Углеводы')}</span><b class="num" id="pc" style="color:var(--c)">0</b></div></div></section>
    ${dayPicker(sh, 'pdate')}
    <div class="list form"><div class="row"><label for="tIn">${JT('Когда ел')}</label><input id="tIn" type="time" data-in="time" value="${sh.time}"></div></div>
    <div class="seg" style="grid-template-columns:repeat(4,minmax(0,1fr));height:36px">${seg}</div>
    ${sh.entryId ? ('<button class="danger" data-act="delentry">'+JT('Удалить запись')+'</button>') : ''}
  </div>
  <div class="bottom">${fastState() && !sh.entryId && S.day === dayKey() ? `<span class="num" style="font-size:13px;text-align:center;color:var(--indigo);font-weight:600">${JT('Идёт голодание')}: ${hm(fastState().el)} ${JT('из')} ${fastState().target} ${JT('ч — спрошу, прерывать ли')}</span>` : ''}<span class="muted num" id="pleft" style="font-size:13px;text-align:center"></span>
    <button class="primary" data-act="save">${sh.entryId ? JT('Сохранить') : `${JT('Добавить')} ${MEALS[sh.meal].to}`}</button></div>`;
}
function updateProduct() {
  const sh = top(); if (!sh || sh.type !== 'product') return;
  const g = gNum(sh.grams) || 0, v = per(sh.food, g);
  $('#pk').textContent = fmt(v.kcal);
  $('#pp').textContent = r1(v.protein) + (' '+JT('г')); $('#pf').textContent = r1(v.fat) + (' '+JT('г')); $('#pc').textContent = r1(v.carbs) + (' '+JT('г'));
  const left = budget().remaining - v.kcal + (sh.oldKcal || 0);
  $('#pleft').textContent = left >= 0 ? `${JT('После этого останется')} ${fmt(left)} ${JT('ккал')}` : `${JT('Будет')} ${fmt(-left)} ${JT('ккал сверх бюджета')}`;
  document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', Number(c.dataset.g) === g));
}
function dayPicker(sh, act) {
  const t = dayKey(), y = addDays(t, -1), d = sh.date;
  const lbl = d === t ? JT('Сегодня') : d === y ? JT('Вчера') : parseDay(d).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' });
  return `<div class="list form"><div class="row"><label for="dIn">${JT('День')}</label><span class="dpick">
    <button type="button" class="chip ${d === y ? 'on' : ''}" data-act="${act}" data-v="${y}">${JT('Вчера')}</button><button type="button" class="chip ${d === t ? 'on' : ''}" data-act="${act}" data-v="${t}">${JT('Сегодня')}</button>
    <input id="dIn" type="date" data-in="${act}" value="${d}" max="${t}" aria-label="${JT('День')}: ${lbl}"></span></div></div>`;
}
const hhmm = (ts) => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function defaultTime(meal, day = S.day) { if (day === dayKey()) return hhmm(Date.now()); const [h, m] = MEAL_HOUR[meal] || [12, 0]; return `${pad(h)}:${pad(m)}`; }
function timeTs(t, day = S.day) { const [y, mo, d] = day.split('-').map(Number); const [h, mi] = String(t || '').split(':').map(Number); if (!Number.isFinite(h)) return null; return Math.min(Date.now(), new Date(y, mo - 1, d, h, mi || 0).getTime()); }
async function openProduct(food, opts = {}, replace = false) {
  const sh = { type: 'product', food, grams: opts.grams ?? defaultGrams(food), meal: opts.meal || top()?.meal || guessMeal(), entryId: opts.entryId, oldKcal: opts.oldKcal, time: opts.time || null, fav: false };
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
    <div class="nav"><button type="button" class="link l" data-act="back">${JT('Отмена')}</button><div class="ttl">${JT('Новый продукт')}</div><button class="link b r" type="submit">${JT('Сохранить')}</button></div>
    ${sh.barcode ? `<p class="foot">${JT('Штрихкод')} ${esc(sh.barcode)} ${JT('не найден. Перепиши значения с этикетки — в следующий раз продукт найдётся сразу.')}</p>` : ''}
    <div class="list form"><div class="row"><label class="sr" for="c_name">${JT('Название')}</label><input id="c_name" class="left" name="name" type="text" placeholder="${JT('Название')}" required value="${esc(sh.name || '')}"></div>
      <div class="row"><label class="sr" for="c_brand">${JT('Бренд')}</label><input id="c_brand" class="left" name="brand" type="text" placeholder="${JT('Бренд (необязательно)')}"></div></div>
    <div class="caption">${JT('На 100 г')}</div>
    <div class="list form">${inp('kcal', JT('Калории, ккал'))}${inp('protein', JT('Белки, г'))}${inp('fat', JT('Жиры, г'))}${inp('carbs', JT('Углеводы, г'))}</div>
    <div class="caption">${JT('Порция')}</div>
    <div class="list form">${inp('serving_g', JT('Вес порции, г'), 'number', '—')}${inp('serving_label', JT('Название порции'), 'text', JT('напр. 1 шт'))}${inp('barcode', JT('Штрихкод'), 'text', '—', sh.barcode || '')}</div>
  </form>`;
}

/* ---------- scanner ---------- */
let scan = null;
function sheetScan() {
  return `<div class="inner">
    <div class="nav"><button class="link l" data-act="back">${JT('Закрыть')}</button><div class="ttl">${JT('Штрихкод')}</div><span></span></div>
    <div class="cam"><video id="scanVideo" playsinline muted autoplay></video><div class="frame"></div><div class="line"></div></div>
    <p class="muted" id="scanMsg" style="text-align:center;margin:0">${JT('Наведи камеру на штрихкод')}</p>
    <label class="mphadd" for="bcPhoto" style="justify-content:center">${I.camera}<span>${JT('Выбрать фото из галереи')}</span></label>
    <input id="bcPhoto" class="sr" type="file" accept="image/*" data-ch="bcphoto">
    <form class="search" data-form="code"><label><span class="sr">${JT('Код вручную')}</span><input name="code" inputmode="numeric" placeholder="${JT('Или введи цифры кода')}" autocomplete="off"></label><button class="scanbtn" type="submit" aria-label="${JT('Найти')}" style="width:auto;padding:0 14px;color:#fff;font-weight:600">${JT('Найти')}</button></form>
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
      msg.textContent = JT('Загружаю сканер…');
      const { BrowserMultiFormatReader } = await import(ZXING);
      if (myScan.stop) return;
      const reader = new BrowserMultiFormatReader();
      myScan.controls = await reader.decodeFromStream(stream, video, (res) => { if (res && !myScan.stop) onCode(res.getText()); });
      msg.textContent = JT('Наведи камеру на штрихкод');
    }
  } catch (e) {
    console.error(e);
    if (msg) msg.textContent = JT('Нет доступа к камере. Разреши камеру в настройках Safari или введи код вручную.');
  }
}
function stopScan() {
  if (!scan) return;
  scan.stop = true; clearTimeout(scan.timer);
  try { scan.controls?.stop(); } catch {}
  scan.stream?.getTracks().forEach((t) => t.stop());
  scan = null;
}
async function decodeImage(file) {
  const img = await createImageBitmap(file);
  const canvases = [];
  for (const max of [1600, 1000, 2400]) for (const rot of [0, 90]) {
    const k = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
    const c = document.createElement('canvas'); c.width = rot ? h : w; c.height = rot ? w : h;
    const x = c.getContext('2d'); if (rot) { x.translate(h, 0); x.rotate(Math.PI / 2); } x.drawImage(img, 0, 0, w, h);
    canvases.push(c);
  }
  if ('BarcodeDetector' in window) {
    const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
    for (const c of canvases.slice(0, 1)) { try { const r = await det.detect(c); if (r.length) return r[0].rawValue; } catch {} }
  }
  const { BrowserMultiFormatReader } = await import(ZXING);
  const reader = new BrowserMultiFormatReader();
  for (const c of canvases) { try { return reader.decodeFromCanvas(c).getText(); } catch {} }
  return null;
}
async function onCode(code) {
  stopScan();
  code = String(code).replace(/\D/g, '');
  if (!code) return;
  navigator.vibrate?.(40);
  const msg = $('#scanMsg'); if (msg) msg.textContent = `${JT('Код')} ${code} — ${JT('ищу…')}`;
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
  async tab(el) {
    S.tab = el.dataset.tab; if (S.tab === 'stats') S.stats.days = null;
    if (S.tab === 'morning' && S.P) { await loadMorning().catch(() => {}); const had = !!S.P.morning.log[dayKey()]; ensureMorning(); if (!had) saveMorning(false); }
    render(); window.scrollTo(0, 0); await loadTab();
  },
  async prev() { S.day = addDays(S.day, -1); S.followToday = false; await refreshDay(); },
  async gotoday() { S.day = dayKey(); S.followToday = true; await refreshDay(); },
  async next() { S.day = addDays(S.day, 1); S.followToday = S.day === dayKey(); await refreshDay(); },
  async activity() { await openActivity(); },
  async alc(el) {
    const v = el.dataset.v;
    const r = v === 'auto' ? await sb.from('kaloria_alcohol').delete().eq('day', S.day) : await sb.from('kaloria_alcohol').upsert({ user_id: S.user.id, day: S.day, had: v === 'yes' });
    if (r.error) throw r.error;
    if (v === 'auto') delete S.P.alcohol[S.day]; else S.P.alcohol[S.day] = v === 'yes';
    render();
  },
  drm(el) { const sh = top(); delete sh.merged[el.dataset.d][el.dataset.k]; if (!Object.keys(sh.merged[el.dataset.d]).length) delete sh.merged[el.dataset.d]; renderSheet(false); },
  async dsave(el) {
    const sh = top(); el.disabled = true; let n = 0;
    const mrows = [], wrows = [], acts = {};
    for (const [d, ms] of Object.entries(sh.merged)) {
      for (const [k, x] of Object.entries(ms)) {
        n++; mrows.push({ user_id: S.user.id, day: d, key: k, value: x.v, src: x.src, updated_at: new Date().toISOString() });
        (S.P.metrics[d] ||= {})[k] = { v: x.v, src: x.src };
        if (k === 'weight_kg') { wrows.push({ user_id: S.user.id, day: d, kg: round1(x.v) }); S.P.weights[d] = round1(x.v); }
        if (k === 'active_kcal') (acts[d] ||= {}).active_kcal = Math.round(x.v);
        if (k === 'steps') (acts[d] ||= {}).steps = Math.round(x.v);
      }
    }
    try {
      if (mrows.length) { const r = await sb.from('kaloria_metrics').upsert(mrows); if (r.error) throw r.error; }
      if (wrows.length) { const r = await sb.from('kaloria_weights').upsert(wrows); if (r.error) throw r.error; }
      for (const [d, a] of Object.entries(acts)) {
        const cur = S.P.activity[d] || {};
        const row = { user_id: S.user.id, day: d, active_kcal: a.active_kcal ?? cur.kcal ?? 0, steps: a.steps ?? cur.steps ?? null, source: 'screenshot', updated_at: new Date().toISOString() };
        const r = await sb.from('kaloria_activity').upsert(row); if (r.error) throw r.error;
        S.P.activity[d] = { kcal: row.active_kcal, steps: row.steps };
      }
    } catch (e) { el.disabled = false; throw e; }
    await loadDay(); closeAll(); toast(`${JT('Сохранено')}: ${n} ${plural(n, JT('показатель'), JT('показателя'), JT('показателей'))}`);
  },
  async review() {
    S.stats.review = { busy: true }; render();
    try { const text = await makeReview(); S.stats.review = text ? { text } : { err: JT('Пустой ответ — попробуй ещё раз.') }; }
    catch (e) { S.stats.review = { err: e.message || JT('Не получилось сделать разбор.') }; }
    if (S.tab === 'stats') render();
  },
  async mcheck(el) { const D = morningLog(curMorningKey()); D.checks[el.dataset.k] = !D.checks[el.dataset.k]; render(); await saveMorning(); },
  async mset(el) {
    const k = curMorningKey(), D = morningLog(k), id = el.dataset.ex, i = Number(el.dataset.i), pl = D.plan[id];
    const cur = D.sets[id] || 0, wasOk = D.res[id] === 'ok'; D.sets[id] = i < cur ? i : i + 1;
    if (D.sets[id] >= pl.sets) { D.res[id] = 'ok'; navigator.vibrate?.(30); } else { if (D.res[id] === 'ok') delete D.res[id]; if (D.sets[id] > cur && k === dayKey()) startRest(45); }
    retroApply(k, id, wasOk);
    D.closed = dayFull(D);
    render(); await saveMorning();
  },
  async mfail(el) { const k = curMorningKey(), D = morningLog(k), id = el.dataset.ex, wasOk = D.res[id] === 'ok'; D.res[id] = 'fail'; retroApply(k, id, wasOk); D.closed = dayFull(D); render(); await saveMorning(); },
  async mskip(el) { const k = curMorningKey(), D = morningLog(k), id = el.dataset.ex, wasOk = D.res[id] === 'ok'; D.res[id] = 'skip'; D.sets[id] = 0; retroApply(k, id, wasOk); D.closed = false; render(); await saveMorning(); },
  async mskipday() { const k = curMorningKey(), D = morningLog(k); for (const id of planIds(D)) { const wasOk = D.res[id] === 'ok'; D.res[id] = 'skip'; D.sets[id] = 0; retroApply(k, id, wasOk); } D.closed = false; render(); await saveMorning(); },
  async munskip() { const D = morningLog(curMorningKey()); delete D.sick; delete D.off; for (const id of planIds(D)) if (D.res[id] === 'skip') delete D.res[id]; render(); await saveMorning(); },
  async mundo(el) { const k = curMorningKey(), D = morningLog(k), id = el.dataset.ex, wasOk = D.res[id] === 'ok'; delete D.res[id]; D.sets[id] = 0; retroApply(k, id, wasOk); D.closed = false; render(); await saveMorning(); },
  mday(el) { S.mday = el.dataset.k; render(); },
  // клетка календаря привычек → этот день там, где его отмечают
  async hday(el) {
    const k = el.dataset.k, h = el.dataset.h, today = dayKey();
    if (h === 'alc' || h === 'food') { S.day = k; S.followToday = k === today; S.tab = 'today'; render(); window.scrollTo(0, 0); await refreshDay(); return; }
    if (h === 'gym') { S.sport = 'gym'; S.gday = k === today ? null : k; } else { S.sport = 'morning'; S.mday = k === today ? null : k; }
    await actions.tab({ dataset: { tab: 'morning' } });
  },
  mprev() { S.mday = addDays(curMorningKey(), -1); render(); },
  mnext() { const n = addDays(curMorningKey(), 1); S.mday = n >= dayKey() ? null : n; render(); },
  mtip(el) { S.mtip = S.mtip === el.dataset.ex ? null : el.dataset.ex; render(); },
  mrest0() { clearInterval(restTimer?.id); document.getElementById('restBox')?.classList.add('hidden'); },
  async mtoggle(el) {
    const M = S.P.morning, id = el.dataset.ex; M.active = [...(M.active || DEFAULT_ACTIVE)];
    if (M.active.includes(id)) { if (M.active.length > 1) M.active = M.active.filter((x) => x !== id); }
    else { M.active.push(id); M.levels[id] ??= START_LEVEL; }
    render(); await saveMorning(); toast(M.active.includes(id) ? JT('Добавлено — появится завтра утром') : JT('Убрано с завтрашнего дня'));
  },
  async mdeload() { S.P.morning.deload = !S.P.morning.deload; render(); await saveMorning(); },
  async mlvl(el) { const M = S.P.morning, id = el.dataset.ex; M.levels[id] = Math.max(1, Math.min(35, (M.levels[id] ?? START_LEVEL) + Number(el.dataset.d))); render(); await saveMorning(); },

  sync() {
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return toast(JT('Синхронизация с Apple Watch запускается на iPhone'));
    S.syncAt = Date.now(); // после возврата из Shortcuts приложение само перечитает день
    location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(S.settings.shortcut_name || 'Activity')}`;
  },
  add(el) { push({ type: 'add', meal: el.dataset.meal, tab: 'recent', q: '', focus: false }); },
  edit(el) {
    const e = S.entries.find((x) => String(x.id) === el.dataset.id); if (!e) return;
    const g = Number(e.grams);
    const food = { id: e.food_id, name: e.name, kcal: e.kcal / g * 100, protein: e.protein / g * 100, fat: e.fat / g * 100, carbs: e.carbs / g * 100 };
    openProduct(food, { grams: g, meal: e.meal, entryId: e.id, oldKcal: Number(e.kcal), time: e.created_at ? hhmm(Date.parse(e.created_at)) : null });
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
    try { const r = await addWithFast(f, defaultGrams(f), sh.meal); if (!r) return; toast(`${f.name} · ${fmt(r.k)} ${JT('ккал')}${r.note}`); refreshAddHeader(); } catch (e) { fail(e); }
  },
  async quickoff(el) {
    const sh = top();
    try { const f = await cacheFood(sh.off[el.dataset.i]); const r = await addWithFast(f, defaultGrams(f), sh.meal); if (!r) return; toast(`${f.name} · ${fmt(r.k)} ${JT('ккал')}${r.note}`); refreshAddHeader(); } catch (e) { fail(e); }
  },
  async offsearch() {
    const sh = top(); sh.off = 'loading'; renderAddList();
    try { sh.off = await offSearch(sh.q.trim()); } catch (e) { sh.off = []; fail(e); }
    if (top() === sh) renderAddList();
  },
  step(el) { const sh = top(); sh.grams = Math.max(1, (gNum(sh.grams) || 0) + Number(el.dataset.d)); $('#gIn').value = sh.grams; updateProduct(); },
  grams(el) { const sh = top(); sh.grams = Number(el.dataset.g); $('#gIn').value = sh.grams; updateProduct(); },
  meal(el) {
    const sh = top(); sh.meal = el.dataset.meal;
    document.querySelectorAll('[data-act="meal"]').forEach((b) => b.classList.toggle('on', b.dataset.meal === sh.meal));
    if (!sh.entryId) $('[data-act="save"]').textContent = `${JT('Добавить')} ${MEALS[sh.meal].to}`;
  },
  async fav(el) {
    const sh = top(); sh.fav = !sh.fav;
    el.innerHTML = I.star(sh.fav); el.setAttribute('aria-pressed', sh.fav);
    const r = sh.fav ? await sb.from('kaloria_favorites').insert({ user_id: S.user.id, food_id: sh.food.id })
      : await sb.from('kaloria_favorites').delete().eq('food_id', sh.food.id);
    if (r.error) fail(r.error); else toast(sh.fav ? JT('В избранном') : JT('Убрано из избранного'));
  },
  async save(el) {
    const sh = top(), g = gNum(sh.grams);
    if (!(g > 0)) return toast(JT('Укажи вес порции'));
    el.disabled = true;
    try {
      if (sh.entryId) {
        const v = per(sh.food, g);
        const { error } = await sb.from('kaloria_entries').update({ grams: g, meal: sh.meal, kcal: round1(v.kcal), protein: round1(v.protein), fat: round1(v.fat), carbs: round1(v.carbs), day: sh.date || S.day, ...(timeTs(sh.time, sh.date) ? { created_at: new Date(timeTs(sh.time, sh.date)).toISOString() } : {}) }).eq('id', sh.entryId);
        if (error) throw error;
        await loadDay(); closeAll(); toast(sh.date && sh.date !== S.day ? `${JT('Перенесено на')} ${parseDay(sh.date).toLocaleDateString(JK.loc, { day: 'numeric', month: 'long' })}` : JT('Сохранено'));
      } else {
        const r = await addWithFast(sh.food, g, sh.meal, timeTs(sh.time, sh.date), sh.date || S.day);
        if (!r) { el.disabled = false; return; }
        toast(`${JT('Добавлено')} · ${fmt(r.k)} ${JT('ккал')}${r.note}`);
        const below = S.stack[S.stack.length - 2];
        if (below?.type === 'add') { below.meal = sh.meal; pop(); } else closeAll();
      }
    } catch (e) { el.disabled = false; fail(e); }
  },
  async delentry() {
    const sh = top();
    const { error } = await sb.from('kaloria_entries').delete().eq('id', sh.entryId);
    if (error) return fail(error);
    await loadDay(); closeAll(); toast(JT('Запись удалена'));
  },
  async fasting() { await loadFastHistory(); push({ type: 'fasting' }); },
  async fastauto() { const v = !FA.autoOn(); const { error } = await sb.from('kaloria_settings').update({ fast_auto: v }).eq('user_id', S.user.id); if (error) throw error; S.settings.fast_auto = v; await autoFastCheck(); await loadFastHistory(); renderSheet(false); render(); toast(v ? `${JT('Автостарт в')} ${FA.autoTime()} ${JT('включён')}` : JT('Автостарт выключен')); },
  async faststart(el) {
    await startFast(el.dataset.at ? Number(el.dataset.at) : Date.now());
    renderSheet(false); render(); toast(`${JT('Голодание')} ${protoName(S.fast.target_h)} ${JT('началось')}`);
  },
  async fastend() {
    const f = fastState(), ms = await endFast();
    closeAll(); toast(ms >= f.tgt ? `${JT('Готово')}: ${dur(ms)}. ${JT('Цель достигнута')}` : `${JT('Закончено')}: ${dur(ms)}`);
  },
  async fastcancel() { const { error } = await sb.from('kaloria_fasts').delete().eq('id', S.fast.id); if (error) throw error; S.fast = null; closeAll(); toast(JT('Голодание отменено')); },
  async proto(el) {
    const h = Number(el.dataset.h);
    const { error } = await sb.from('kaloria_settings').update({ fast_target: h }).eq('user_id', S.user.id); if (error) throw error;
    S.settings.fast_target = h;
    const f = fastState();
    if (f && f.el < 3600e3) { await sb.from('kaloria_fasts').update({ target_h: h }).eq('id', S.fast.id); S.fast.target_h = h; }
    renderSheet(false); render();
  },
  missed() { push({ type: 'missed', text: '' }); },
  describe(el) { const add = top(); if (add?.type !== 'add') return; const listen = !!el.dataset.listen && !!SR;
    push({ type: 'missed', text: (add.q || '').trim(), meal: add.meal, date: S.day, focus: !listen }); if (listen) dictate('mText'); },
  dictate(el) { dictate(el.dataset.t || 'mText'); },
  async exadd(el) {
    dictStop();
    const text = ($('#exText')?.value || S.exText || '').trim(); S.exText = text;
    const err = $('#exErr'); if (err) err.innerHTML = '';
    if (text.length < 3) return toast(JT('Опиши упражнение хотя бы парой слов'));
    const M = S.P.morning;
    el.disabled = true; el.textContent = JT('Разбираю…');
    const base = EX_BASE.map((ex) => ({ id: ex.id, names: ex.names })).concat(customEX(M).map((ex) => ({ id: ex.id, names: ex.names })));
    const { data, error } = await sb.functions.invoke('kaloria-coach', { body: { mode: 'exercise', text, base } });
    el.disabled = false; el.textContent = JT('Добавить');
    let msg = '';
    if (error) { try { msg = (await error.context?.json())?.message; } catch {} msg ||= JT('Не получилось разобрать. Попробуй ещё раз.'); }
    else if (!data?.match && !data?.name) msg = data?.unclear || JT('Не понял, что это за упражнение. Опиши движение подробнее.');
    if (msg) { const e2 = $('#exErr'); if (e2) e2.innerHTML = `<p class="foot" style="color:var(--orange)">${esc(msg)}</p>`; return; }
    M.active = [...(M.active || DEFAULT_ACTIVE)];
    let id = data.match && exAll().some((x) => x.id === data.match) ? data.match : null;
    if (!id) {
      id = 'c' + Date.now().toString(36);
      M.custom = [...(M.custom || []), { id, name: data.name, names: data.names, names_en: data.names_en, tips: data.tips, perLeg: false, unit: data.unit, mult: data.mult }];
    }
    const nm = exAll().find((x) => x.id === id).names[0];
    if (M.active.includes(id)) { S.exText = ''; render(); return toast(`«${nm}» ${JT('уже в рутине')}`); }
    M.active.push(id); M.levels[id] ??= START_LEVEL; M.variants[id] ??= 0;
    S.exText = ''; render(); await saveMorning(); toast(`${data.match ? JT('Из базы') : JT('Новое')}: «${nm}» — ${JT('появится завтра утром')}`);
  },
  async estimate(el) {
    dictStop(); const sh = top(); const text = ($('#mText')?.value || sh.text || '').trim(); sh.text = text;
    const images = sh.photos || [];
    if (text.length < 4 && !images.length) return toast(JT('Опиши, что ты ел, или добавь фото'));
    el.disabled = true; el.textContent = JT('Считаю…');
    const err = $('#mErr');
    const { data, error } = await sb.functions.invoke('kaloria-estimate', { body: { text, images } });
    if (top() !== sh) return;
    let msg = '';
    if (error) { try { msg = (await error.context?.json())?.message; } catch {} msg ||= JT('Не получилось посчитать. Попробуй ещё раз.'); }
    else if (!data?.items?.length) msg = data?.unclear || JT('Не получилось разобрать описание. Назови блюда и количество.');
    if (msg) { el.disabled = false; el.textContent = JT('Посчитать'); if (err) err.innerHTML = `<p class="foot" style="color:var(--orange)">${esc(msg)}</p>`; return; }
    if (sh.meal) data.items.forEach((x) => { x.meal = sh.meal; });
    Object.assign(sh, { items: data.items, unclear: data.unclear || '', stage: 'result' }); renderSheet(false);
  },
  mback() { top().stage = 'input'; renderSheet(false); },
  mphdel(el) { const sh = top(); sh.text = $('#mText')?.value ?? sh.text; sh.photos.splice(Number(el.dataset.i), 1); renderSheet(false); },
  mdel(el) { top().items.splice(Number(el.dataset.i), 1); renderSheet(false); },
  async madd(el) {
    const sh = top(); el.disabled = true;
    const day = sh.date || S.day, base = parseDay(day), now = Date.now();
    const rows = sh.items.map((x, i) => {
      const [h, m] = MEAL_HOUR[x.meal], v = per(x, x.grams);
      const at = Math.min(now - 60000, new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m + i).getTime());
      return { user_id: S.user.id, day, meal: x.meal, food_id: null, name: x.name, grams: Math.round(x.grams) || 1,
        kcal: round1(v.kcal), protein: round1(v.protein), fat: round1(v.fat), carbs: round1(v.carbs), est: true, created_at: new Date(at).toISOString() };
    });
    const { error } = await sb.from('kaloria_entries').insert(rows);
    if (error) { el.disabled = false; throw error; }
    await loadDay();
    closeAll(); toast(`${JT('Добавлено')} ≈ ${fmt(rows.reduce((t, x) => t + x.kcal, 0))} ${JT('ккал')}`);
  },
  async range(el) { S.stats.range = Number(el.dataset.n); S.stats.days = null; render(); await loadTab(); },
  async token() {
    const t = 'kc_' + [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await sb.from('kaloria_tokens').delete().eq('user_id', S.user.id);
    const { error } = await sb.from('kaloria_tokens').insert({ token: t, user_id: S.user.id });
    if (error) return fail(error);
    S.token = t; render(); toast(JT('Токен создан'));
  },
  async copy(el) {
    const v = { token: S.token, url: SUPABASE_URL + '/rest/v1/rpc/kaloria_ingest_activity', anon: SUPABASE_ANON_KEY }[el.dataset.key];
    try { await navigator.clipboard.writeText(v); toast(JT('Скопировано')); } catch { prompt(JT('Скопируй вручную:'), v); }
  },
  async logout() { await sb.auth.signOut({ scope: 'local' }); },
  async whoopconnect() { try { const { url } = await whoopCall('start'); location.href = url; } catch (e) { toast(e.message); } },
  async whoopsync() { toast(JT('Синхронизирую Whoop…')); try { const r = await whoopCall('sync', { days: 14 }); S.whoop = await whoopCall('status'); await loadExtras(); S.bal = undefined; S.habE = undefined; render(); toast(`Whoop: ${r.days} ${JT('дн. обновлено')}`); } catch (e) { if (whoopReauth(e.message)) { S.whoop = { ...S.whoop, last_error: e.message }; render(); return toast(JT('Доступ к Whoop истёк — нажми «Переподключить»')); } toast(e.message); } },
  async whoopoff() { if (!confirm(JT('Отключить Whoop? Уже загруженные данные останутся.'))) return; try { await whoopCall('disconnect'); S.whoop = await whoopCall('status'); render(); } catch (e) { toast(e.message); } },
  pdate(el) { const sh = top(); sh.date = el.dataset.v; renderSheet(false); },
  mdate(el) { const sh = top(); sh.date = el.dataset.v; renderSheet(false); },
  daysbase() { const sh = top(); sh.tab = 'recent'; document.querySelectorAll('#addseg button').forEach((b) => { const on = b.dataset.tab === 'recent'; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); renderAddList(); },
  async calibapply(el) {
    const v = Number(el.dataset.v); el.disabled = true;
    const { error } = await sb.from('kaloria_settings').update({ kcal_limit: v, updated_at: new Date().toISOString() }).eq('user_id', S.user.id);
    if (error) { el.disabled = false; return fail(error); }
    S.settings.kcal_limit = v; S.calib = undefined; S.bal = undefined; render(); toast(`${JT('Лимит')} ${fmt(v)} ${JT('ккал')}`);
  },
  async actreset(el) {
    const sh = top(), f = el.dataset.f; if (!sh?.cur) return;
    const patch = f === 'kcal' ? { manual_kcal: false } : { manual_steps: false };
    const { error } = await sb.from('kaloria_activity').update({ ...patch, source: 'manual', updated_at: new Date().toISOString() }).eq('user_id', S.user.id).eq('day', sh.day);
    if (error) return fail(error);
    Object.assign(sh.cur, patch); renderSheet(false);
    toast((JT('Следующая синхронизация с Apple Watch обновит')+' ') + (f === 'kcal' ? JT('калории') : JT('шаги')));
  },
  mplan(el) { S.mplan = S.mplan === el.dataset.ex ? null : el.dataset.ex; render(); },
  async mpl(el) {
    const D = morningLog(curMorningKey()), pl = D?.plan?.[el.dataset.ex]; if (!pl || D.res?.[el.dataset.ex]) return;
    const f = el.dataset.f, d = Number(el.dataset.d);
    pl[f] = Math.max(1, Math.min(f === 'sets' ? 6 : 100, (pl[f] || 1) + d)); pl.custom = true;
    (S.P.morning.form ||= {})[el.dataset.ex] = { sets: pl.sets, reps: pl.reps };
    if (f === 'sets' && (D.sets[el.dataset.ex] || 0) > pl.sets) D.sets[el.dataset.ex] = pl.sets;
    render(); await saveMorning();
  },
  async mnodeload() {
    const D = morningLog(curMorningKey()); if (!D || Object.keys(D.res || {}).length) return;
    D.deload = false;
    for (const ex of exAll()) { const pl = D.plan?.[ex.id]; if (pl && !pl.custom) Object.assign(pl, planFor(ex, pl.level, false)); }
    render(); toast(JT('Обычный день: полный объём')); await saveMorning();
  },
};
Object.assign(actions, gymActions);
function refreshAddHeader() {
  const sh = top(); if (sh?.type !== 'add') return;
  const kc = S.entries.filter((e) => e.meal === sh.meal).reduce((t, e) => t + Number(e.kcal), 0);
  const small = $('.nav .ttl small'); if (small) small.textContent = `${fmt(kc)} ${JT('ккал добавлено')}`;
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
  } else if (k === 'grams') { top().grams = ev.target.value; updateProduct(); } else if (k === 'time') { top().time = ev.target.value; } else if ((k === 'pdate' || k === 'mdate') && /^\d{4}-\d{2}-\d{2}$/.test(ev.target.value)) { top().date = ev.target.value > dayKey() ? dayKey() : ev.target.value; }
  else if (k === 'pct') { $('#pctv').textContent = ev.target.value + '%'; }
  else if (k === 'mtext') top().text = ev.target.value;
  else if (k === 'extext') S.exText = ev.target.value;
  else if (k === 'acttext') S.actText = ev.target.value;
  else if (k === 'mgrams') {
    const sh = top(), i = Number(ev.target.dataset.i), g = Number(String(ev.target.value).replace(',', '.'));
    if (!Number.isFinite(g)) return; sh.items[i].grams = Math.max(0, g);
    $('#mk' + i).textContent = fmt(sh.items[i].kcal * sh.items[i].grams / 100);
    $('#mTotal').textContent = `${JT('Итого')} ≈ ${fmt(sh.items.reduce((t, x) => t + x.kcal * x.grams / 100, 0))} ${JT('ккал')}`;
  }
});
document.addEventListener('change', async (ev) => {
  if (ev.target.dataset?.ch === 'gkg') { await onGymKg(ev.target); return; }
  if (ev.target.dataset?.ch === 'bcphoto') {
    const f = ev.target.files?.[0]; if (!f) return;
    stopScan(); const msg = $('#scanMsg'); if (msg) msg.textContent = JT('Ищу штрихкод на фото…');
    let code = null; try { code = await decodeImage(f); } catch (e) { console.warn(e); }
    ev.target.value = '';
    if (code) return onCode(code);
    if (msg) msg.textContent = JT('На фото не нашёл штрихкод. Нужен резкий снимок крупным планом — или введи цифры вручную.');
    return;
  }
  if (ev.target.dataset?.ch === 'addphoto') {
    const add = top(); const files = [...(ev.target.files || [])].slice(0, 4); ev.target.value = '';
    if (!files.length || add?.type !== 'add') return;
    const photos = []; try { for (const f of files) photos.push(await shrinkImage(f, 1280)); } catch { return toast(JT('Не получилось прочитать фото')); }
    push({ type: 'missed', text: '', photos, meal: add.meal, date: S.day });
    $('[data-act="estimate"]')?.click();
    return;
  }
  if (ev.target.dataset?.ch === 'mphoto') {
    const sh = top(); if (!sh) return; sh.text = $('#mText')?.value ?? sh.text; sh.photos ||= [];
    const files = [...ev.target.files].slice(0, 4 - sh.photos.length);
    try { for (const f of files) sh.photos.push(await shrinkImage(f, 1280)); } catch { toast(JT('Не получилось прочитать фото')); }
    renderSheet(false); return;
  }
  if (ev.target.dataset?.ch === 'dev') {
    const files = [...(ev.target.files || [])]; ev.target.value = '';
    if (files.length) await processDevFiles(files);
    return;
  }
  if (ev.target.dataset?.ch === 'shot') {
    const file = ev.target.files?.[0]; ev.target.value = '';
    if (!file) return;
    if (top()?.type !== 'activity') await openActivity();
    const sh = top();
    sh.busy = true; sh.err = null; sh.res = null; renderSheet(false);
    try {
      const image = await shrinkImage(file);
      const { data, error } = await sb.functions.invoke('kaloria-estimate', { body: { mode: 'shot', image, today: dayKey() } });
      if (error) { let m = ''; try { m = (await error.context?.json())?.message; } catch {} throw new Error(m || JT('Не получилось распознать. Попробуй другой скриншот.')); }
      if (top() !== sh) return;
      if (data.active_kcal == null && data.steps == null && data.weight_kg == null && data.total_kcal == null) sh.err = JT('Не нашёл на скриншоте калорий, шагов или веса. Попробуй экран с дневной сводкой.');
      else { sh.res = data; if (data.date && data.date !== sh.day) { sh.busy = false; await openActivity(data.date); sh.res = data; } }
    } catch (e) { sh.err = e.message; }
    sh.busy = false; if (top() === sh) renderSheet(false);
    return;
  }
  if (ev.target.dataset?.ch === 'fend') {
    const [d, t] = ev.target.value.split('T'); if (!d || !t || !S.fast) return;
    const [y, mo, da] = d.split('-').map(Number), [hh, mi] = t.split(':').map(Number);
    const h = Math.round((new Date(y, mo - 1, da, hh, mi).getTime() - Date.parse(S.fast.started_at)) / 3600e3);
    if (!(h >= 10 && h <= 23)) return toast(JT('Голодание — от 10 до 23 часов'));
    const { error } = await sb.from('kaloria_fasts').update({ target_h: h }).eq('id', S.fast.id);
    if (error) return fail(error);
    S.fast.target_h = h; renderSheet(false); render(); toast(`${JT('Цель')}: ${h} ${JT('ч')}`);
    return;
  }
  if (ev.target.dataset?.ch === 'fauto') {
    const v = ev.target.value; if (!/^\d{1,2}:\d{2}$/.test(v)) return;
    const { error } = await sb.from('kaloria_settings').update({ fast_auto_time: v }).eq('user_id', S.user.id);
    if (error) return fail(error);
    S.settings.fast_auto_time = v; S.autoChecked = null; renderSheet(false); render(); toast(`${JT('Автостарт в')} ${v}`);
    return;
  }
  if (ev.target.dataset?.ch === 'fstart') {
    const [d, t] = ev.target.value.split('T'); if (!d || !t) return;
    const [y, mo, da] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number);
    const ts = new Date(y, mo - 1, da, h, mi).getTime();
    if (!(ts <= Date.now() && ts > Date.now() - 48 * 3600e3)) return toast(JT('Начало — в пределах последних 48 часов'));
    const { error } = await sb.from('kaloria_fasts').update({ started_at: new Date(ts).toISOString() }).eq('id', S.fast.id);
    if (error) return fail(error);
    S.fast.started_at = new Date(ts).toISOString(); renderSheet(false); render(); toast(JT('Начало изменено'));
    return;
  }
  if (ev.target.dataset?.ch === 'ntime') {
    const n = { ...NOTIFY_DEF, ...(S.settings.notify || {}) }; n[ev.target.name] = { ...n[ev.target.name], at: ev.target.value || n[ev.target.name].at };
    try { await saveNotify(n); toast(JT('Сохранено')); } catch (e) { fail(e); }
    return;
  }
  if (ev.target.dataset?.ch !== 'setting') return;
  const name = ev.target.name, raw = ev.target.value;
  const val = name === 'shortcut_name' ? raw.trim() : name === 'goal_date' ? (raw || null) : name === 'goal_kg' ? (raw.trim() ? Math.round(Number(raw.replace(',', '.')) * 10) / 10 : null) : Math.round(Number(raw));
  if (!['shortcut_name', 'goal_date'].includes(name) && val !== null && !(val >= 0)) return toast(JT('Неверное значение'));
  if (name === 'goal_kg' && val !== null && (val < 30 || val > 300)) return toast(JT('Вес цели — от 30 до 300 кг'));
  const { error } = await sb.from('kaloria_settings').update({ [name]: val, updated_at: new Date().toISOString() }).eq('user_id', S.user.id);
  if (error) return fail(error);
  S.settings[name] = val; S.calib = undefined; toast(JT('Сохранено'));
  if (name.startsWith('goal_') || name.endsWith('_g')) render();
});
document.addEventListener('submit', async (ev) => {
  const f = ev.target.dataset?.form; if (!f) return;
  ev.preventDefault();
  const d = Object.fromEntries(new FormData(ev.target));
  try {
    if (f === 'login') {
      const { error } = await sb.auth.signInWithPassword({ email: d.email.trim(), password: d.password });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? JT('неверный email или пароль') : error.message);
    } else if (f === 'activity') {
      const sh = top(), day = sh.day;
      const num = (x) => { const n = Number(String(x ?? '').replace(',', '.').replace(/\s/g, '')); return x === '' || !Number.isFinite(n) ? null : n; };
      const kcal = num(d.kcal), steps = num(d.steps), w = num(d.weight);
      const cur = sh.cur || {};
      // only the fields the user actually changed become manual; an empty field keeps what is stored
      const chK = kcal != null && Math.round(kcal) !== Math.round(Number(cur.active_kcal ?? -1));
      const chS = steps != null && Math.round(steps) !== Math.round(Number(cur.steps ?? -1));
      if (chK || chS) {
        const row = { user_id: S.user.id, day, source: 'manual', updated_at: new Date().toISOString(),
          active_kcal: chK ? Math.max(0, Math.round(kcal)) : Number(cur.active_kcal) || 0, steps: chS ? Math.max(0, Math.round(steps)) : cur.steps ?? null,
          manual_kcal: chK || !!cur.manual_kcal, manual_steps: chS || !!cur.manual_steps };
        const { error } = await sb.from('kaloria_activity').upsert(row);
        if (error) throw error;
      }
      if (w != null && w > 20 && w < 400) { const { error } = await sb.from('kaloria_weights').upsert({ user_id: S.user.id, day, kg: round1(w) }); if (error) throw error; }
      if (day !== S.day) { S.day = day; S.followToday = day === dayKey(); }
      await loadDay(); closeAll(); toast(w != null && w > 20 ? JT('Активность и вес сохранены') : JT('Активность сохранена'));
    } else if (f === 'weight') {
      const pn = (v) => (String(v ?? '').trim() === '' ? null : Number(String(v).trim().replace(',', '.')));
      const kg = pn(d.kg), cm = pn(d.waist);
      if (kg == null && cm == null) return toast(JT('Введи вес или талию'));
      if (kg != null && !(kg >= 20 && kg <= 400)) return toast(JT('Вес от 20 до 400 кг, например 82,4'));
      if (cm != null && !(cm >= 40 && cm <= 200)) return toast(JT('Талия от 40 до 200 см, например 92,5'));
      if (kg != null) { const { error } = await sb.from('kaloria_weights').upsert({ user_id: S.user.id, day: dayKey(), kg }); if (error) throw error; }
      if (cm != null) { const { error } = await sb.from('kaloria_metrics').upsert({ user_id: S.user.id, day: dayKey(), key: 'waist_cm', value: round1(cm), src: 'manual', updated_at: new Date().toISOString() }); if (error) throw error; }
      S.calib = undefined; S.bal = undefined; await loadWeights(); render(); toast(kg != null && cm != null ? JT('Вес и талия сохранены') : kg != null ? JT('Вес сохранён') : JT('Талия сохранена'));
    } else if (f === 'code') {
      if (d.code) onCode(d.code);
    } else if (f === 'custom') {
      const n = (k) => (d[k] === '' ? null : Number(String(d[k]).replace(',', '.')));
      if (n('kcal') == null) return toast(JT('Укажи калории на 100 г'));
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
  if ((S.tab === 'today' || S.tab === 'morning') && S.P) await loadMorning().catch(() => {});
  if (S.tab === 'today') await loadDay();
  if (S.tab === 'stats') { await loadExtras(); await loadStats(); }
  if (S.tab === 'weight') await loadWeights();
  if (S.tab === 'profile') await loadToken();
  render();
}
/* ---------- push notifications ---------- */
const NOTIFY = [['weigh', JT('Взвесься'), JT('если за день нет веса')], ['mor', JT('Утро'), JT('если рутина не закрыта')], ['food', JT('Пустой дневник'), JT('если с утра ничего не записано')], ['dinner', JT('Ужин'), JT('если ужин не записан')]];
const NOTIFY_DEF = { mor: { on: true, at: '10:00' }, weigh: { on: true, at: '09:00' }, food: { on: true, at: '15:00' }, dinner: { on: true, at: '21:30' } };
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function pushState() {
  if (!pushOK()) { S.pushSub = null; return; }
  try { const reg = await navigator.serviceWorker.ready; S.pushSub = await reg.pushManager.getSubscription(); } catch { S.pushSub = null; }
}
function notifyRows() {
  if (!pushOK()) return `<div class="row"><span class="grow"><span class="t">${JT('Уведомления недоступны')}</span><span class="s">${JT('На iPhone они работают только у Kaloria, добавленной на экран «Домой» (Поделиться → На экран «Домой»), iOS 16.')}4+</span></span></div>`;
  if (S.pushSub === undefined) { pushState().then(() => { if (S.tab === 'profile' && !S.stack.length) render(); }); return ('<div class="row"><span class="muted">'+JT('Проверяю…')+'</span></div>'); }
  if (!S.pushSub) return `<button class="row" data-act="pushon"><span class="grow"><span class="t" style="color:var(--blue)">${JT('Включить уведомления')}</span><span class="s">${Notification.permission === 'denied' ? JT('Запрещены в настройках iPhone: Настройки → Уведомления → Kaloria') : JT('Напоминания приходят, только если дело не сделано')}</span></span></button>`;
  const n = { ...NOTIFY_DEF, ...(S.settings.notify || {}) };
  return NOTIFY.map(([k, t, sub]) => `<div class="row"><span class="grow"><span class="t">${t}</span><span class="s">${sub}</span></span>
    <input type="time" class="ntime" data-ch="ntime" name="${k}" value="${esc(n[k].at)}" aria-label="${t}: ${JT('время')}" ${n[k].on ? '' : 'disabled'}>
    <button class="tgl ${n[k].on ? 'on' : ''}" role="switch" aria-checked="${n[k].on}" aria-label="${t}" data-act="ntoggle" data-k="${k}"><i></i></button></div>`).join('')
    + `<button class="row" data-act="pushtest"><span class="t" style="color:var(--blue)">${JT('Прислать проверочное')}</span></button>
    <button class="row" data-act="pushoff"><span class="t" style="color:var(--red)">${JT('Выключить на этом устройстве')}</span></button>`;
}
const b64uToBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
async function saveNotify(n) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Riga';
  const { error } = await sb.from('kaloria_settings').update({ notify: n, tz }).eq('user_id', S.user.id);
  if (error) throw error; S.settings.notify = n; S.settings.tz = tz;
}
const pushActions = {
  async pushon() {
    if (await Notification.requestPermission() !== 'granted') { render(); return toast(JT('Без разрешения iPhone уведомления не придут')); }
    const { data: key, error } = await sb.rpc('kaloria_vapid_public'); if (error || !key) return toast(JT('Сервер уведомлений не отвечает'));
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(key) });
    const j = sub.toJSON();
    const r = await sb.from('kaloria_push_subs').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, ua: navigator.userAgent.slice(0, 200), user_id: S.user.id });
    if (r.error) throw r.error;
    await saveNotify({ ...NOTIFY_DEF, ...(S.settings.notify || {}) });
    S.pushSub = sub; render(); toast(JT('Уведомления включены'));
  },
  async pushoff() {
    const sub = S.pushSub; if (!sub) return;
    await sb.from('kaloria_push_subs').delete().eq('endpoint', sub.endpoint);
    await sub.unsubscribe().catch(() => {}); S.pushSub = null; render(); toast(JT('Уведомления на этом устройстве выключены'));
  },
  async pushtest() {
    const { data, error } = await sb.functions.invoke('kaloria-push', { body: { mode: 'test' } });
    toast(error || !data?.ok ? JT('Не дошло — выключи и включи уведомления заново') : JT('Отправлено — должно прийти через пару секунд'));
  },
  async ntoggle(el) { const n = { ...NOTIFY_DEF, ...(S.settings.notify || {}) }; const k = el.dataset.k; n[k] = { ...n[k], on: !n[k].on }; await saveNotify(n); render(); },
};
Object.assign(actions, pushActions);
// переход из уведомления: ?go=morning|weight|food|dinner или сообщение от service worker
function applyGo(go) {
  if (!go) return false;
  if (go === 'morning') { S.tab = 'morning'; S.sport = 'morning'; S.mday = null; }
  else if (go === 'weight') S.tab = 'weight';
  else { S.tab = 'today'; S.day = dayKey(); S.followToday = true; }
  return true;
}
function goSheet(go) {
  if (go === 'food' || go === 'dinner') push({ type: 'missed', text: '', meal: go === 'dinner' ? 'dinner' : undefined, date: dayKey(), focus: true });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', async (e) => {
  const go = e.data?.go; if (!S.user || !applyGo(go)) return;
  S.stack = []; renderSheet(false); render(); await loadTab(); goSheet(go);
});
async function onSession(session) {
  if (!session) { S.user = null; S.stack = []; renderSheet(false); return render(); }
  if (S.user?.id === session.user.id) return;
  S.user = session.user;
  $app.innerHTML = '<div class="spin" style="margin-top:40vh"></div>';
  const go = new URLSearchParams(location.search).get('go');
  if (go) { history.replaceState(null, '', location.pathname); applyGo(go); }
  try { await loadSettings(); await loadExtras(); await loadTab(); } catch (e) { fail(e); }
  goSheet(go);
  whoopBoot();
}
if (!configured) render();
else {
  sb.auth.onAuthStateChange((_ev, session) => { setTimeout(() => onSession(session), 0); });
  const { data } = await sb.auth.getSession();
  if (!data.session) render();
}
