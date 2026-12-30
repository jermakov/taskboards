/* My Day — the daily routine, built from Kaloria, Task Boards and the family calendar.
   Reads the shared "Family Cal" Supabase project. Writes only to myday_days, task_inbox, task_boards (ticks) and kaloria_morning. */
'use strict';
const CFG = window.BOARDS_CFG || {};
const DEMO = new URLSearchParams(location.search).has('demo');
const sb = !DEMO && CFG.url && window.supabase
  ? window.supabase.createClient(CFG.url, CFG.anon, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null;

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const num = (n, d = 0) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString(JK.loc, { maximumFractionDigits: d, minimumFractionDigits: d });
const fmtH = (h) => h == null ? '—' : Math.floor(h) + ':' + pad(Math.round((h % 1) * 60));
const MON = [JT('Jan'), JT('Feb'), JT('Mar'), JT('Apr'), JT('May'), JT('Jun'), JT('Jul'), JT('Aug'), JT('Sep'), JT('Oct'), JT('Nov'), JT('Dec')];
const fmtD = (s) => { const d = parse(s); return JK.lang === 'ru' ? d.getDate() + ' ' + MON[d.getMonth()] : MON[d.getMonth()] + ' ' + d.getDate(); };
let TODAY, TOM;
function setDays() { const n = new Date(); TODAY = iso(n); TOM = iso(addDays(n, 1)); }
setDays();

const ICON = {
  spark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F5A623" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg>',
  sun: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F5A623" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>',
  day: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#34C759" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 18h16M6 18a6 6 0 0 1 12 0M12 6v2M5 10l1.5 1.5M19 10l-1.5 1.5"/></svg>',
  moon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="#5E5CE6" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
  check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  dash: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg>',
  ext: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1C1C1E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  refresh: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1C1C1E" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/></svg>',
  prev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1C1C1E" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  next: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1C1C1E" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  heart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="#F5A623" aria-hidden="true"><path d="M12 21s-8-4.8-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.2-8 11-8 11z"/></svg>',
  fork: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#34C759" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M7 3v8a2 2 0 0 0 2 2v8M7 3v5M11 3v5M17 3c-1.7 0-3 2-3 5s1.3 4 3 4v9"/></svg>',
  funnel: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#AF52DE" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h18l-7 8v6l-4 2v-8z"/></svg>',
  gym: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#378ADD" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
  glass: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#34C759" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v7M8.5 21h7M3 3l18 18"/></svg>',
  chart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0A84FF" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6"/></svg>',
  send: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  sparkW: '<svg width="18" height="18" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg>'
};
/* My Apps glyphs (menu-glyphs/*.svg, final files from the icon package): one colour via currentColor */
const GSVG = {"home": "<circle cx=\"50\" cy=\"50\" r=\"29\" fill=\"none\" stroke=\"currentColor\" stroke-opacity=\"0.24\" stroke-width=\"13\"/><path d=\"M50.00 21.00 A29 29 0 1 1 24.89 35.50\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"13\" stroke-linecap=\"round\"/>"};
const gsvg = (k) => (s = 26) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true">${GSVG[k]}</svg>`;
const GLYPH = { home: gsvg('home') };
/* app colours — active tab, page header, sidebar (light theme) */
const APP_COLOR = { home: '#1C1C1E' };
/* bright variants for glyphs on the graphite tile (#2F4459) */
const MYDAY_ICON = (s = 84, cls = '') => `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#2F4459"/><circle cx="50" cy="50" r="29" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="13"/><circle cx="50.00" cy="21.00" r="6.5" fill="#22D3A6"/><g fill="none" stroke-width="13"><path d="M50.00 21.00 A29 29 0 0 1 52.43 21.10" stroke="#23D2A8"/><path d="M52.02 21.07 A29 29 0 0 1 54.44 21.34" stroke="#25CFAB"/><path d="M54.04 21.28 A29 29 0 0 1 56.42 21.72" stroke="#26CCAF"/><path d="M56.03 21.63 A29 29 0 0 1 58.38 22.24" stroke="#28C9B2"/><path d="M57.99 22.12 A29 29 0 0 1 60.30 22.89" stroke="#2AC6B6"/><path d="M59.92 22.75 A29 29 0 0 1 62.16 23.67" stroke="#2CC3BA"/><path d="M61.80 23.51 A29 29 0 0 1 63.97 24.59" stroke="#2EC0BD"/><path d="M63.61 24.39 A29 29 0 0 1 65.71 25.62" stroke="#30BDC1"/><path d="M65.37 25.41 A29 29 0 0 1 67.37 26.78" stroke="#31BBC4"/><path d="M67.05 26.54 A29 29 0 0 1 68.95 28.05" stroke="#33B8C8"/><path d="M68.64 27.78 A29 29 0 0 1 70.43 29.42" stroke="#35B5CB"/><path d="M70.15 29.14 A29 29 0 0 1 71.82 30.90" stroke="#37B2CF"/><path d="M71.55 30.60 A29 29 0 0 1 73.10 32.47" stroke="#38AFD2"/><path d="M72.85 32.15 A29 29 0 0 1 74.27 34.12" stroke="#3AACD6"/><path d="M74.04 33.78 A29 29 0 0 1 75.31 35.85" stroke="#3CA9DA"/><path d="M75.11 35.50 A29 29 0 0 1 76.24 37.65" stroke="#3EA6DD"/><path d="M76.07 37.29 A29 29 0 0 1 77.04 39.51" stroke="#40A3E1"/><path d="M76.89 39.14 A29 29 0 0 1 77.70 41.42" stroke="#42A1E4"/><path d="M77.58 41.04 A29 29 0 0 1 78.23 43.38" stroke="#439EE8"/><path d="M78.14 42.98 A29 29 0 0 1 78.63 45.36" stroke="#459BEB"/><path d="M78.56 44.96 A29 29 0 0 1 78.88 47.37" stroke="#4798EF"/><path d="M78.84 46.97 A29 29 0 0 1 78.99 49.39" stroke="#4995F3"/><path d="M78.98 48.99 A29 29 0 0 1 78.97 51.42" stroke="#4A92F6"/><path d="M78.98 51.01 A29 29 0 0 1 78.80 53.43" stroke="#4C8FFA"/><path d="M78.84 53.03 A29 29 0 0 1 78.49 55.43" stroke="#4E8CFD"/><path d="M78.56 55.04 A29 29 0 0 1 78.04 57.41" stroke="#538AFC"/><path d="M78.14 57.02 A29 29 0 0 1 77.45 59.35" stroke="#5A89F7"/><path d="M77.58 58.96 A29 29 0 0 1 76.73 61.24" stroke="#6188F2"/><path d="M76.89 60.86 A29 29 0 0 1 75.88 63.08" stroke="#6887ED"/><path d="M76.07 62.71 A29 29 0 0 1 74.91 64.85" stroke="#6F86E8"/><path d="M75.11 64.50 A29 29 0 0 1 73.81 66.55" stroke="#7685E2"/><path d="M74.04 66.22 A29 29 0 0 1 72.60 68.17" stroke="#7D84DD"/><path d="M72.85 67.85 A29 29 0 0 1 71.28 69.70" stroke="#8483D8"/><path d="M71.55 69.40 A29 29 0 0 1 69.85 71.14" stroke="#8B81D3"/><path d="M70.15 70.86 A29 29 0 0 1 68.33 72.47" stroke="#9280CE"/><path d="M68.64 72.22 A29 29 0 0 1 66.72 73.70" stroke="#997FC8"/><path d="M67.05 73.46 A29 29 0 0 1 65.02 74.81" stroke="#A07EC3"/><path d="M65.37 74.59 A29 29 0 0 1 63.26 75.79" stroke="#A77DBE"/><path d="M63.61 75.61 A29 29 0 0 1 61.42 76.65" stroke="#AE7CB9"/><path d="M61.80 76.49 A29 29 0 0 1 59.54 77.39" stroke="#B57BB4"/><path d="M59.92 77.25 A29 29 0 0 1 57.60 77.99" stroke="#BC7AAE"/><path d="M57.99 77.88 A29 29 0 0 1 55.63 78.45" stroke="#C379A9"/><path d="M56.03 78.37 A29 29 0 0 1 53.63 78.77" stroke="#CA77A4"/><path d="M54.04 78.72 A29 29 0 0 1 51.62 78.95" stroke="#D1769F"/><path d="M52.02 78.93 A29 29 0 0 1 49.60 79.00" stroke="#D8759A"/><path d="M50.00 79.00 A29 29 0 0 1 47.57 78.90" stroke="#DF7494"/><path d="M47.98 78.93 A29 29 0 0 1 45.56 78.66" stroke="#E6738F"/><path d="M45.96 78.72 A29 29 0 0 1 43.58 78.28" stroke="#ED728A"/><path d="M43.97 78.37 A29 29 0 0 1 41.62 77.76" stroke="#F47185"/><path d="M42.01 77.88 A29 29 0 0 1 39.70 77.11" stroke="#FB7080"/><path d="M40.08 77.25 A29 29 0 0 1 37.84 76.33" stroke="#FF707B"/><path d="M38.20 76.49 A29 29 0 0 1 36.03 75.41" stroke="#FF7378"/><path d="M36.39 75.61 A29 29 0 0 1 34.29 74.38" stroke="#FF7575"/><path d="M34.63 74.59 A29 29 0 0 1 32.63 73.22" stroke="#FF7872"/><path d="M32.95 73.46 A29 29 0 0 1 31.05 71.95" stroke="#FF7B6F"/><path d="M31.36 72.22 A29 29 0 0 1 29.57 70.58" stroke="#FF7D6C"/><path d="M29.85 70.86 A29 29 0 0 1 28.18 69.10" stroke="#FF8068"/><path d="M28.45 69.40 A29 29 0 0 1 26.90 67.53" stroke="#FF8365"/><path d="M27.15 67.85 A29 29 0 0 1 25.73 65.88" stroke="#FF8562"/><path d="M25.96 66.22 A29 29 0 0 1 24.69 64.15" stroke="#FF885F"/><path d="M24.89 64.50 A29 29 0 0 1 23.76 62.35" stroke="#FF8A5C"/><path d="M23.93 62.71 A29 29 0 0 1 22.96 60.49" stroke="#FF8D59"/><path d="M23.11 60.86 A29 29 0 0 1 22.30 58.58" stroke="#FF9056"/><path d="M22.42 58.96 A29 29 0 0 1 21.77 56.62" stroke="#FF9252"/><path d="M21.86 57.02 A29 29 0 0 1 21.37 54.64" stroke="#FF954F"/><path d="M21.44 55.04 A29 29 0 0 1 21.12 52.63" stroke="#FF974C"/><path d="M21.16 53.03 A29 29 0 0 1 21.01 50.61" stroke="#FF9A49"/><path d="M21.02 51.01 A29 29 0 0 1 21.03 48.58" stroke="#FF9C46"/><path d="M21.02 48.99 A29 29 0 0 1 21.20 46.57" stroke="#FF9F43"/><path d="M21.16 46.97 A29 29 0 0 1 21.51 44.57" stroke="#FFA23F"/><path d="M21.44 44.96 A29 29 0 0 1 21.96 42.59" stroke="#FFA43C"/><path d="M21.86 42.98 A29 29 0 0 1 22.55 40.65" stroke="#FFA739"/><path d="M22.42 41.04 A29 29 0 0 1 23.27 38.76" stroke="#FFAA36"/><path d="M23.11 39.14 A29 29 0 0 1 24.12 36.92" stroke="#FFAC33"/><path d="M23.93 37.29 A29 29 0 0 1 24.89 35.50" stroke="#FFAF30"/></g><circle cx="23.79" cy="38.01" r="6.9" fill="rgba(0,0,0,0.14)"/><circle cx="24.89" cy="35.50" r="6.9" fill="#FFD9A3"/></svg>`;
const BOARD_COLORS = { blue: '#0A84FF', indigo: '#5E5CE6', purple: '#AF52DE', pink: '#FF2D55', red: '#FF3B30', orange: '#FFCB24', yellow: '#FFCC00', green: '#34C759', teal: '#30B0C7', gray: '#8E8E93' };

/* ---------- state ---------- */
const S = { user: null, d: null, checks: {}, tab: 'home', page: 0, calMonth: null, calWho: 'all', loading: false, loadedAt: 0 };

/* ---------- data ---------- */
async function load() {
  if (S.loading) return;
  S.loading = true;
  setDays();
  try {
    S.d = DEMO ? demoData() : await fetchAll();
    S.checks = (S.d.myday && S.d.myday.checks) || {};
    S.loadedAt = Date.now();
  } catch (e) {
    console.error(e);
    toast(JT('Could not load data — check your connection'));
  } finally {
    S.loading = false;
  }
  render();
  // a day off chosen before 2.3.1 did not save the streak: mark it now
  if (S.d && S.checks.day && S.checks.mset !== 4) { const D = mState().log[TODAY]; if (daySkipped(D) && !D.sick && !D.off) { MS.mday = null; morningAct('mrest', { kind: S.checks.day }); } }
}

async function fetchAll() {
  const now = new Date();
  const q = (p) => p.then((r) => (r.error ? (console.warn(r.error), null) : r.data), (e) => (console.warn(e), null));
  const [boards, kset, entries, activity, metrics, weights, alcohol, morning, myday, people, events, priv] = await Promise.all([
    q(sb.from('task_boards').select('data').maybeSingle()),
    q(sb.from('kaloria_settings').select('*').maybeSingle()),
    q(sb.from('kaloria_entries').select('day,meal,kcal,name,protein,fat,carbs').gte('day', iso(addDays(now, -1)))),
    q(sb.from('kaloria_activity').select('day,active_kcal,steps').gte('day', iso(addDays(now, -100)))),
    q(sb.from('kaloria_metrics').select('day,key,value,src').gte('day', iso(addDays(now, -60)))),
    q(sb.from('kaloria_weights').select('day,kg').gte('day', iso(addDays(now, -90))).order('day')),
    q(sb.from('kaloria_alcohol').select('day,had').gte('day', iso(addDays(now, -160)))),
    q(morningGet()),
    q(sb.from('myday_days').select('checks').eq('day', TODAY).maybeSingle()),
    q(sb.from('people').select('id,name').order('created_at')),
    q(sb.from('events').select('*').gte('to_date', iso(addDays(now, -70)))),
    q(sb.from('private_data').select('key,value'))
  ]);
  const pv = {};
  (priv || []).forEach((r) => { pv[r.key] = r.value; });
  return {
    boards: (boards && boards.data) || { boards: [] },
    kset: kset || {},
    entries: entries || [], activity: activity || [], metrics: metrics || [], weights: weights || [], alcohol: alcohol || [],
    morning: (morning && morning.state) || {},
    myday: myday || null,
    people: people || [], events: events || [], priv: pv
  };
}

let saveT = null;
function saveChecks() {
  if (DEMO || !sb || !S.user) return;
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    const { error } = await sb.from('myday_days').upsert({ user_id: S.user.id, day: TODAY, checks: S.checks, updated_at: new Date().toISOString() });
    if (error) toast((JT('Not saved:')+' ') + error.message);
  }, 400);
}

/* ---------- derived ---------- */
function metricsBy() {
  const by = {};
  (S.d.metrics || []).forEach((m) => {
    if (m.key === 'active_kcal' && (m.src === 'whoop' || !(Number(m.value) > 0))) return; // Kaloria counts Apple Watch only
    (by[m.key] = by[m.key] || {})[m.day] = Number(m.value);
  });
  (S.d.activity || []).forEach((a) => { // the Apple Health sync row wins, as in Kaloria
    if (Number(a.steps) > 0) { by.steps = by.steps || {}; by.steps[a.day] = Number(a.steps); }
    if (Number(a.active_kcal) > 0) { by.active_kcal = by.active_kcal || {}; by.active_kcal[a.day] = Number(a.active_kcal); }
  });
  return by;
}
function latest(series, upto = TODAY) {
  if (!series) return { v: null, day: null };
  const days = Object.keys(series).filter((d) => d <= upto).sort();
  const d = days[days.length - 1];
  return d ? { v: series[d], day: d } : { v: null, day: null };
}
function kcalToday() {
  const k = S.d.kset || {};
  const limit = k.kcal_limit || 2200;
  const pct = (k.activity_pct == null ? 60 : k.activity_pct) / 100;
  const M = metricsBy();
  const active = (M.active_kcal && M.active_kcal[TODAY]) || 0;
  const eaten = S.d.entries.filter((e) => e.day === TODAY).reduce((s, e) => s + Number(e.kcal || 0), 0);
  const budget = Math.round(limit + active * pct);
  return { limit, active: Math.round(active * pct), activeRaw: Math.round(active), eaten: Math.round(eaten), left: Math.round(budget - eaten), budget };
}

/* Morning + gym live as per-day rows (kaloria_morning_days/_profile); apps use these RPCs with the old state shape */
const morningGet = () => sb.rpc('kaloria_morning_get').then((r) => ({ error: r.error, data: r.data && r.data.levels ? { state: r.data } : null }));
const morningPut = (state) => sb.rpc('kaloria_morning_put', { p_state: state });
/* ---------- Kaloria › Sport › Morning — same data and rules as Kaloria (kaloria_morning) ---------- */
const EX_BASE = [
  { id: 'tyson', perLeg: false, mult: 1, names: [JT('Tyson push-ups'), JT('Tyson with a pause at the bottom'), JT('Tyson with a clap')],
    tips: [JT('Classic: on your fists, body straight as a plank, fast tempo down and up. Sore wrists — do them on your palms.'), JT('Hold 1 second at the bottom, chest 2–3 cm from the floor.'), JT('Explosive push, clap, soft landing on bent arms.')] },
  { id: 'climber', perLeg: false, mult: 1, names: [JT('Mountain climbers'), JT('Cross-body climbers'), JT('Climbers with a push-up')],
    tips: [JT('Plank, hips down, knee to chest one at a time, steady tempo.'), JT('Pull the knee to the opposite elbow.'), JT('Every 4 steps — one push-up.')] },
  { id: 'squat', perLeg: false, mult: 1, names: [JT('Squats'), JT('Squats with a pause'), JT('Jump squats')],
    tips: [JT('Feet shoulder-width, weight on heels, straight back, thighs to parallel.'), JT('Pause 2 seconds at the bottom, no bounce.'), JT('From the squat — jump up, land back in the squat.')] },
  { id: 'burpee', perLeg: false, mult: 0.6, names: [JT('Burpees'), JT('Burpees with a push-up'), JT('Burpees with tuck jump')],
    tips: [JT('Squat, hands down, feet back to plank, back to squat, jump.'), JT('One full push-up in the plank.'), JT('At the top — jump pulling knees to chest.')] },
  { id: 'squatknee', perLeg: false, mult: 1, names: [JT('Squat + knee to elbow'), JT('Squat + knee to elbow, paused'), JT('Jump squat + knee to elbow')],
    tips: [JT('Hands behind head. Squat to parallel, rising lift the knee to the opposite elbow. Alternate sides, count the total.'), JT('Pause 2 seconds at the bottom, knee-elbow touch without jerking.'), JT('Small jump out of the squat, land and go straight to knee-elbow.')] },
  { id: 'kneeclap', perLeg: false, mult: 1, names: [JT('Knee raise with a clap'), JT('High knee with a clap'), JT('Fast knees with a clap')],
    tips: [JT('Standing, lift the knee to waist height and clap under it. Count the total, both legs together.'), JT('Knee above the waist, hold 1 second at the top.'), JT('Running-in-place tempo, clap under every knee.')] },
  { id: 'sidecrunch', perLeg: false, mult: 1, names: [JT('Side crunch: elbow to knee'), JT('Side crunch, paused'), JT('Side crunch on one leg')],
    tips: [JT('Hands behind head. Lift the knee sideways and lean into it, touch with the same-side elbow. Count the total, both sides together.'), JT('Hold the touch 2 seconds.'), JT('All reps on one side without putting the foot down.')] },
  { id: 'kneepush', perLeg: false, mult: 1, names: [JT('Knee against hands'), JT('Knee against hands, hold'), JT('Knee against hands, slow')],
    tips: [JT('Lift the knee, push it down with your palms while the knee resists. Count the total, both legs together.'), JT('Hold the pressure 3 seconds per rep.'), JT('Up and down 3 seconds each, hands pressing the whole time.')] },
  { id: 'lungeknee', perLeg: false, mult: 1, names: [JT('Reverse lunge + knee up'), JT('Reverse lunge + knee up, paused'), JT('Reverse lunge + jump knee')],
    tips: [JT('Step back into a lunge, both knees at 90°, drive the back leg forward into a knee raise. Count the total, both legs together.'), JT('Hold 1 second at the top on one leg.'), JT('Jump up out of the lunge with the knee. Land softly.')] },
  { id: 'pushup', perLeg: false, mult: 1, names: [JT('Knee push-ups'), JT('Classic push-ups'), JT('Push-ups with a pause')],
    tips: [JT('Knees and palms, hands slightly wider than shoulders, straight line knees to head, elbows at 45°.'), JT('On your toes, body a straight plank.'), JT('Hold 2 seconds at the bottom, then drive up.')] },
  { id: 'glutebridge', perLeg: false, mult: 1, names: [JT('Glute bridge'), JT('Glute bridge, paused'), JT('Single-leg glute bridge')],
    tips: [JT('On your back, feet near hips. Lift the hips with the glutes to a straight line, no arching.'), JT('Squeeze at the top and hold 2 seconds.'), JT('One leg up, lift on the other. Count the total, both legs together.')] }
];
// custom exercises described in Kaloria live in the morning profile (M.custom)
const customEX = (M) => (Array.isArray(M && M.custom) ? M.custom : []).filter((c) => c && c.id).map((c) => ({ id: c.id, custom: true, perLeg: false, mult: Number(c.mult) || 1, unit: c.unit === 'sec' ? 'sec' : 'reps',
  names: (c.names_en && c.names_en.length ? c.names_en : c.names && c.names.length ? c.names : [c.name || JT('Exercise')]), tips: (c.tips && c.tips.length ? c.tips : ['']) }));
const exAll = () => EX_BASE.concat(customEX(S.d && S.d.morning));
const DEFAULT_ACTIVE = ['tyson'];
const START_LEVEL = 5;
const addK = (k, n) => iso(addDays(parse(k), n));
const MS = { mday: null, mtip: null };
const mState = () => {
  const d = S.d;
  if (!d.morning || !Object.keys(d.morning).length) d.morning = { levels: { tyson: 10 }, variants: { tyson: 0 }, log: {}, deload: true, active: ['tyson'], v2: true };
  const M = d.morning; M.levels ||= {}; M.variants ||= {}; M.log ||= {};
  return M;
};
const activeEX = (M) => exAll().filter((ex) => (M.active || DEFAULT_ACTIVE).includes(ex.id));
const planIds = (d) => Object.keys((d && d.plan) || {});
const dayFull = (d) => !!d && planIds(d).length > 0 && planIds(d).every((id) => d.res && (d.res[id] === 'ok' || d.res[id] === 'fail'));
const daySkipped = (d) => !!d && planIds(d).length > 0 && planIds(d).every((id) => d.res && d.res[id] === 'skip');
const dayClosed = (d) => !!d && planIds(d).length > 0 && planIds(d).every((id) => d.res && d.res[id]);
const curMorningKey = () => (MS.mday && MS.mday < TODAY ? MS.mday : TODAY);
function planFor(ex, level, deload) {
  let sets, reps;
  if (level <= 20) { sets = 1; reps = level; } else if (level <= 29) { sets = 2; reps = level - 9; } else { sets = 3; reps = Math.min(20, level - 15); }
  reps = Math.max(1, Math.round(reps * ex.mult * (deload ? 0.6 : 1)));
  return { sets, reps };
}
// схема, которую пользователь выбрал сам в Kaloria (M.form[id] = { sets, reps }), переносится дальше
function carriedPlan(M, ex, prev, deload) {
  const f = M.form && M.form[ex.id]; if (!f) return null;
  const inc = prev && !prev.deload && prev.res && prev.res[ex.id] === 'ok' ? 1 : 0;
  f.reps = Math.max(1, Math.min(100, (f.reps || 1) + inc));
  return { level: M.levels[ex.id], variant: M.variants[ex.id], sets: f.sets, reps: Math.max(1, Math.round(f.reps * (deload ? 0.6 : 1))), custom: true };
}
function ensureMorning(M, k = TODAY) {
  if (M.log[k]) return M.log[k];
  const prevKey = Object.keys(M.log).filter((d) => d < k).sort().pop();
  const prev = prevKey && M.log[prevKey];
  for (const ex of exAll()) {
    if (M.levels[ex.id] == null) M.levels[ex.id] = START_LEVEL;
    if (M.variants[ex.id] == null) M.variants[ex.id] = 0;
    // next day's level = previous day's planned level (+1 if done): same result in every app, no double bumps
    const pp = prev && prev.plan && prev.plan[ex.id];
    if (pp && pp.level != null) { M.levels[ex.id] = pp.level; if (pp.variant != null) M.variants[ex.id] = pp.variant; }
    if (prev && !prev.deload && prev.res && prev.res[ex.id] === 'ok') {
      M.levels[ex.id] += 1;
      if (M.levels[ex.id] > 35 && M.variants[ex.id] < ex.names.length - 1) { M.variants[ex.id] += 1; M.levels[ex.id] = 10; }
      M.levels[ex.id] = Math.min(M.levels[ex.id], 35);
      (prev.applied ||= {})[ex.id] = true;
    }
  }
  const doneDays = Object.values(M.log).filter(dayFull).length;
  const deload = !!M.deload && doneDays > 0 && doneDays % 7 === 6;
  M.log[k] = { deload, checks: {}, sets: {}, res: {}, plan: Object.fromEntries(activeEX(M).map((ex) => [ex.id, carriedPlan(M, ex, prev, deload) || Object.assign({ level: M.levels[ex.id], variant: M.variants[ex.id] }, planFor(ex, M.levels[ex.id], deload))])) };
  const cut = addK(k, -120); for (const d of Object.keys(M.log)) if (d < cut) delete M.log[d];
  return M.log[k];
}
function morningLog(M, k) {
  if (k >= TODAY) return ensureMorning(M, k);
  if (!M.log[k]) {
    const later = Object.keys(M.log).filter((d) => d > k).sort()[0];
    const base = later ? M.log[later].plan : null;
    M.log[k] = { deload: false, checks: {}, sets: {}, res: {}, retro: true,
      plan: base ? JSON.parse(JSON.stringify(base)) : Object.fromEntries(activeEX(M).map((ex) => [ex.id, Object.assign({ level: M.levels[ex.id] ?? START_LEVEL, variant: M.variants[ex.id] || 0 }, planFor(ex, M.levels[ex.id] ?? START_LEVEL, false))])) };
  }
  return M.log[k];
}
function bumpLevel(M, id, dir) {
  const ex = exAll().find((e) => e.id === id); if (!ex) return;
  M.levels[id] = (M.levels[id] ?? START_LEVEL) + dir;
  if (dir > 0 && M.levels[id] > 35 && M.variants[id] < ex.names.length - 1) { M.variants[id] += 1; M.levels[id] = 10; }
  M.levels[id] = Math.max(1, Math.min(35, M.levels[id]));
  const T = M.log[TODAY];
  if (T && T.plan[id] && !T.res[id] && !T.sets[id]) T.plan[id] = Object.assign({ level: M.levels[id], variant: M.variants[id] || 0 }, planFor(ex, M.levels[id], T.deload));
}
function retroApply(M, k, id, wasOk) {
  if (k >= TODAY) return;
  const D = M.log[k]; if (!D || D.deload) return;
  const later = Object.keys(M.log).some((d) => d > k && d < TODAY && M.log[d].res && M.log[d].res[id] === 'ok');
  if (later) return;
  const isOk = D.res[id] === 'ok';
  if (isOk && !wasOk && !(D.applied && D.applied[id])) { bumpLevel(M, id, 1); (D.applied ||= {})[id] = true; }
  if (!isOk && wasOk && D.applied && D.applied[id]) { bumpLevel(M, id, -1); D.applied[id] = false; }
}
function morningStreak(M) {
  const L = M.log; let n = 0, k = TODAY;
  if (!dayFull(L[k])) k = addK(k, -1);
  while (dayFull(L[k]) || (L[k] && (L[k].sick || L[k].off))) { if (dayFull(L[k])) n++; k = addK(k, -1); } // a day off or a sick day neither counts nor breaks the streak
  return n;
}
/* actions — applied to the freshest copy in the database, then saved */
const MACT = {
  mcheck: (M, k, el) => { const D = morningLog(M, k); D.checks[el.k] = !D.checks[el.k]; },
  mset: (M, k, el) => {
    const D = morningLog(M, k), id = el.ex, i = Number(el.i), pl = D.plan[id]; if (!pl) return;
    const cur = D.sets[id] || 0, wasOk = D.res[id] === 'ok'; D.sets[id] = i < cur ? i : i + 1;
    if (D.sets[id] >= pl.sets) D.res[id] = 'ok'; else if (D.res[id] === 'ok') delete D.res[id];
    retroApply(M, k, id, wasOk); D.closed = dayFull(D);
  },
  mfail: (M, k, el) => { const D = morningLog(M, k), id = el.ex, wasOk = D.res[id] === 'ok'; D.res[id] = 'fail'; retroApply(M, k, id, wasOk); D.closed = dayFull(D); },
  mskip: (M, k, el) => { const D = morningLog(M, k), id = el.ex, wasOk = D.res[id] === 'ok'; D.res[id] = 'skip'; D.sets[id] = 0; retroApply(M, k, id, wasOk); D.closed = false; },
  mskipday: (M, k) => { const D = morningLog(M, k); for (const id of planIds(D)) { const wasOk = D.res[id] === 'ok'; D.res[id] = 'skip'; D.sets[id] = 0; retroApply(M, k, id, wasOk); } D.closed = false; },
  mskiprest: (M, k) => { const D = morningLog(M, k); for (const id of planIds(D)) if (!D.res[id]) { D.res[id] = 'skip'; D.sets[id] = 0; } D.closed = false; },
  mrest: (M, k, el) => { MACT.mskiprest(M, k); morningLog(M, k)[el.kind === 'sick' ? 'sick' : 'off'] = true; },
  munrest: (M, k) => { const D = morningLog(M, k); delete D.sick; delete D.off; },
  munskip: (M, k) => { const D = morningLog(M, k); delete D.sick; delete D.off; for (const id of planIds(D)) if (D.res[id] === 'skip') delete D.res[id]; },
  mundo: (M, k, el) => { const D = morningLog(M, k), id = el.ex, wasOk = D.res[id] === 'ok'; delete D.res[id]; D.sets[id] = 0; retroApply(M, k, id, wasOk); D.closed = false; }
};
let mSaving = Promise.resolve();
function morningAct(act, el) {
  const k = curMorningKey();
  const fn = MACT[act]; if (!fn) return;
  const before = JSON.stringify((S.d.morning.log || {})[k] || {});
  fn(mState(), k, el);
  const stamp = (M) => { const t = Date.now(); if (M.log && M.log[k]) M.log[k].ts = t; M.ts = t; }; // Kaloria merges per day by ts
  stamp(S.d.morning);
  const D = S.d.morning.log[k];
  if (act === 'mset' && D && D.res[el.ex] === 'ok' && navigator.vibrate) navigator.vibrate(30);
  if (act === 'mset' && D && D.res[el.ex] !== 'ok' && (D.sets[el.ex] || 0) > ((JSON.parse(before).sets || {})[el.ex] || 0) && k === TODAY) startRest(45);
  render();
  if (DEMO || !sb) return;
  mSaving = mSaving.then(async () => {
    const { data, error } = await morningGet();
    if (error) { toast((JT('Not saved:')+' ') + error.message); return; }
    let M = data && data.state && Object.keys(data.state).length ? data.state : null;
    if (M && JSON.stringify(M) !== JSON.stringify(S.d.morning)) {
      // someone saved meanwhile (Kaloria on another device): replay this tap on their copy
      M.levels ||= {}; M.variants ||= {}; M.log ||= {};
      if (k >= TODAY) ensureMorning(M, TODAY);
      fn(M, k, el); stamp(M);
      S.d.morning = M; render();
    }
    const { data: srv, error: e2 } = await morningPut(S.d.morning);
    if (e2) return toast((JT('Not saved:')+' ') + e2.message);
    if (srv && JSON.stringify(srv) !== JSON.stringify(S.d.morning)) { S.d.morning = srv; render(); }
  });
}
let restTimer = null;
function startRest(sec) {
  clearInterval(restTimer);
  const end = Date.now() + sec * 1000;
  const tick = () => {
    const el = document.getElementById('restBox'); const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    if (el) { el.hidden = false; el.querySelector('b').textContent = '0:' + pad(left); el.querySelector('i').style.width = (left / sec * 100) + '%'; }
    if (left <= 0) { clearInterval(restTimer); if (el) el.hidden = true; if (navigator.vibrate) navigator.vibrate([80, 60, 80]); }
  };
  restTimer = setInterval(tick, 250); tick();
}
function viewMorningBlock() {
  const M = mState(); ensureMorning(M, TODAY);
  const k0 = curMorningKey(), D = morningLog(M, k0), isToday = k0 === TODAY;
  const checks = [['water', JT('Glass of water')], ['vitamins', JT('Vitamins')], ['warmup', JT('Warm-up 60 s: arms, hips, bends')]];
  const allDone = dayFull(D), skipped = daySkipped(D);
  const total = Object.values(M.log).filter(dayFull).length;
  const strip = Array.from({ length: 14 }, (_, i) => addK(TODAY, i - 13)).map((k) => {
    const d = M.log[k], ids = planIds(d), n = ids.filter((id) => d.res && d.res[id] === 'ok').length, f = ids.filter((id) => d.res && d.res[id]).length;
    const cls = daySkipped(d) ? 'skip' : ids.length && n === ids.length ? 'full' : f > 0 ? 'part' : '';
    return `<button class="dstrip ${cls} ${k === TODAY ? 'today' : ''} ${k === k0 ? 'sel' : ''}" data-mday="${k}" aria-label="${fmtD(k)}"><i></i><small>${parse(k).getDate()}</small></button>`;
  }).join('');
  const exCards = exAll().filter((ex) => D.plan[ex.id]).map((ex) => {
    const pl = D.plan[ex.id], done = D.sets[ex.id] || 0, res = D.res[ex.id];
    const name = ex.names[pl.variant] || ex.names[0];
    const unit = (ex.unit === 'sec' ? ' ' + JT('sec') : '') + (ex.perLeg ? (' '+JT('per leg')) : '');
    const planTxt = pl.sets > 1 ? `${pl.sets} × ${pl.reps}${unit}` : `${pl.reps}${unit}`;
    const chips = Array.from({ length: pl.sets }, (_, i) => `<button class="setchip ${i < done ? 'on' : ''}" data-mact="mset" data-ex="${ex.id}" data-i="${i}" ${res ? 'disabled' : ''} aria-label="${JT('Set')} ${i + 1}">${i < done ? ICON.check : pl.reps}</button>`).join('');
    return `<section class="excard ${res || ''}">
      <div class="exhead"><div style="min-width:0"><b>${name}</b><span class="s">${planTxt} · ${JT('level')} ${pl.level}${pl.variant ? (' '+JT('· stage')+' ') + (pl.variant + 1) : ''}</span></div>
        <button class="klink" data-mtip="${ex.id}">${JT('Technique')}</button></div>
      ${MS.mtip === ex.id ? `<p class="kfoot" style="margin:0">${esc(ex.tips[pl.variant] || ex.tips[0])}</p>` : ''}
      <div class="setrow">${chips}
        ${res === 'fail' ? ('<span class="kmuted">'+JT('Didn’t finish — same level')+'</span>') : res === 'skip' ? ('<span class="kmuted">'+JT('Skipped — level unchanged')+'</span>') : res === 'ok' ? `<span class="kok">${JT('Done')} — ${isToday ? (JT('tomorrow')+' ') : ''}+1</span>` : `<button class="klink red" data-mact="mfail" data-ex="${ex.id}" style="margin-left:auto">${JT('Didn’t finish')}</button><button class="klink grey" data-mact="mskip" data-ex="${ex.id}">${JT('Skipped')}</button>`}
        ${res ? `<button class="klink" data-mact="mundo" data-ex="${ex.id}" style="margin-left:auto">${JT('Undo')}</button>` : ''}</div>
    </section>`;
  }).join('');
  const title = isToday ? JT('Morning') : k0 === addK(TODAY, -1) ? JT('Yesterday') : (JT('Morning')+' ') + parse(k0).getDate();
  return `<div class="kal-morning">
    <div class="khead"><div><h2>${title}</h2></div>
      <div class="kbtns"><button class="kround" data-mnav="-1" aria-label="${JT('Previous day')}" ${k0 <= addK(TODAY, -13) ? 'disabled' : ''}>${ICON.prev}</button><button class="kround" data-mnav="1" aria-label="${JT('Next day')}" ${isToday ? 'disabled' : ''}>${ICON.next}</button></div></div>
    ${isToday ? '' : ('<p class="kfoot">'+JT('A past day — mark it after the fact. If you did it, the level goes up right away and today’s plan is recalculated.')+'</p>')}
    <section class="kcard kstats"><div><span>${JT('In a row')}</span><b>${morningStreak(M)}</b><small> ${JT('days')}</small></div><div><span>${JT('Total mornings')}</span><b>${total}</b></div><div style="text-align:right"><span>${JT('Today')}</span><b style="font-size:17px;color:${D.deload ? 'var(--k-indigo)' : 'inherit'}">${D.deload ? JT('Light day') : JT('Normal')}</b></div></section>
    <div class="stripwrap">${strip}</div>
    ${skipped ? ('<section class="kcard row" style="gap:12px"><div><b>'+JT('Day skipped.')+'</b><div class="kmuted">'+(D.sick ? JT('You are sick: levels and the streak are kept.') : D.off ? JT('Day off: levels and the streak are kept.') : JT('Levels stay the same, the streak starts over.'))+'</div></div><button class="klink" data-mact="munskip">'+JT('Undo')+'</button></section>') : ''}
    ${allDone ? `<section class="kcard kdone"><b>${JT('Morning done.')}</b><div>${JT('Tomorrow the plan grows where you did everything.')}${D.deload ? (' '+JT('Today was a light day — levels stay.')) : ''}</div></section>` : ''}
    <div class="klist">${checks.map(([c, l]) => `<button class="krow" data-mact="mcheck" data-k="${c}"><span class="tick ${D.checks[c] ? 'on' : ''}">${D.checks[c] ? ICON.check : ''}</span><span>${l}</span></button>`).join('')}</div>
    ${D.deload ? ('<p class="kfoot">'+JT('Light day: 60% volume. Tendons need to catch up with muscles — don’t add on top.')+'</p>') : ''}
    ${exCards}
    ${!dayClosed(D) && !isToday ? ('<button class="ksecondary" data-mact="mskipday">'+JT('Skipped this day')+'</button>') : ''}
    <div id="restBox" class="restbox" role="timer" hidden><span>${JT('Rest')}</span><b>0:45</b><span class="restbar"><i></i></span><button class="klink" data-act="rest0" style="color:#fff">${JT('Skip')}</button></div>
    <a class="kfoot" href="../kaloria/" style="color:var(--k-blue)">${JT('Levels and exercises are set up in Kaloria')} ↗</a>
  </div>`;
}

/* ---------- tasks ---------- */
function allTasks() {
  const out = [];
  ((S.d.boards && S.d.boards.boards) || []).forEach((b) => {
    if (b.type !== 'tasks' || !Array.isArray(b.tasks)) return;
    b.tasks.forEach((t) => out.push(Object.assign({}, t, { board: b.title || b.name || JT('Board'), color: BOARD_COLORS[b.color] || '#8E8E93' })));
  });
  return out;
}
function tasksFor(day) {
  if (!S.d) return [];
  return allTasks().filter((t) => !t.done && t.due && (day === TODAY ? t.due <= TODAY : t.due === day))
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) || (b.flag ? 1 : 0) - (a.flag ? 1 : 0));
}

/* ---------- render ---------- */
const QA_FORM = () => `<form class="qa glass"><svg class="plus" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#007AFF"/><path d="M13 7.5v11M7.5 13h11" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg><input class="qai" placeholder="${JT('New task')}" aria-label="${JT('New task for Task Boards')}" autocomplete="off" enterkeyhint="send"><button class="go" aria-label="${JT('Add')}">${ICON.send}</button></form>`;

/* the start screen: every app, My Day too, most used in the last seven days first */
function viewLaunch() {
  return `<main class="launch"><h1>My Apps</h1><nav aria-label="${JT('Apps')}">${JK.apps().map((a) => `<a href="${a.url}" data-launch="${a.id}"><img src="${a.icon}" alt="" width="56" height="56"><span><b>${esc(a.name)}</b>${a.text ? `<small class="${a.alert ? 'al' : ''}">${esc(a.text)}${a.alert ? ' · ' + JT('overdue tasks') : ''}</small>` : ''}</span><svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m1.5 1.5 6 6-6 6"/></svg></a>`).join('')}</nav></main>`;
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-launch=myday]'); if (!t || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); JK.launched(); render(); window.scrollTo(0, 0);
});
function render() {
  const app = $('#app');
  setTheme(!S.user && !DEMO ? '#0A0F1C' : '#FFFFFF');
  if (!S.user && !DEMO) { app.innerHTML = authView(); bindAuth(); return; }
  if (JK.launching()) { if (S.d) report(); app.innerHTML = viewLaunch(); return; }
  if (!S.d) { app.innerHTML = ('<div class="auth"><p class="muted">'+JT('Loading…')+'</p></div>'); return; }
  const y = $('#scr-home') ? window.scrollY : 0;
  report(); // first, so the app list shows today's red dot
  app.innerHTML = `<main class="stage one"><section id="scr-home" class="screen on"><div class="pg-myday" id="pg0">${viewMyDay()}</div></section></main>
  <div class="bottom home">${QA_FORM()}</div>`;
  window.scrollTo(0, y);
}
/* the line under the My Day icon in the app switcher */
function report() {
  const sc = dayScore(); JK.status('myday', S.checks.day ? dayName() : sc.done + '/' + sc.total);
  // all tasks skipped for today: no red dot until tomorrow, in Task Boards too
  const off = S.checks.focus === 2 || (!!S.checks.day && S.checks.focus !== 4), due = tasksFor(TODAY);
  try { if (off) localStorage.setItem('jk.tasksoff', TODAY); else localStorage.removeItem('jk.tasksoff'); } catch (e) { /* private mode */ }
  JK.status('boards', JT('Today:') + ' ' + due.length, !off && due.some((t) => t.due < TODAY && S.checks['t:' + t.id] !== 2));
}




/* ---------- Today — styled like Task Boards ---------- */
function calColor(e) {
  const LILAC = '#E8DAEB', PURPLE = '#7A4EB7', NAVY = '#0037A2', GC = { kid: PURPLE, boys: NAVY, soft: LILAC };
  const COLORS = ['#007aff', '#00a3a3', '#a2845e', '#ff2d55', '#34c759', '#8e8e93'];
  const groups = (S.d.priv && S.d.priv.groups) || {};
  const people = S.d.people || [];
  const groupOf = (id) => { const p = people.find((x) => x.id === id); if (!p) return null; const n = p.name.trim().toLowerCase().split(/\s+/)[0]; return ['kid', 'boys', 'soft'].find((g) => (groups[g] || []).includes(n)) || null; };
  const personC = (id) => { const p = people.find((x) => x.id === id); if (!p) return '#8e8e93'; const g = groupOf(id); const rest = people.filter((x) => !groupOf(x.id)); return g ? GC[g] : COLORS[rest.indexOf(p) % COLORS.length]; };
  if (e === undefined) return personC;
  if (!e.confirmed) return LILAC;
  const found = ((e.members && e.members.length) ? e.members : [e.who]).map(groupOf);
  const g = ['kid', 'boys', 'soft'].find((x) => found.includes(x));
  return g ? GC[g] : personC(e.who);
}
function agendaOn(d) {
  const people = S.d.people || [];
  const school = Array.isArray(S.d.priv.school) ? S.d.priv.school : [];
  const trips = Array.isArray(S.d.priv.trips) ? S.d.priv.trips : [];
  const out = [];
  if (LV_HOLIDAYS[d]) out.push({ t: LV_HOLIDAYS[d], s: JT('Public holiday in Latvia'), c: '#FF3B30', time: '', kind: 'hol' });
  (S.d.events || []).forEach((e) => {
    if (d < e.from_date || d > e.to_date) return;
    const p = people.find((x) => x.id === e.who);
    out.push({ t: e.title, s: (p ? p.name : JT('Family')) + (e.from_date !== e.to_date ? ' · ' + fmtD(e.from_date) + '–' + fmtD(e.to_date) : '') + (e.confirmed ? '' : (' '+JT('· planned'))), c: calColor(e), plan: !e.confirmed, time: e.at_time ? e.at_time.slice(0, 5) : '', kind: 'ev' });
  });
  trips.forEach((t) => {
    const a0 = t.arrive || t.start;
    if (d < a0 || d > t.end) return;
    out.push({ t: (t.city ? t.city + ' · ' : '') + t.name, s: (t.opt ? (JT('Planned ·')+' ') : '') + (d === a0 ? JT('Travel day') : d === t.end ? JT('Last day') : JT('Trip')), c: t.opt ? '#E8DAEB' : '#FFCB24', plan: t.opt, time: '', kind: 'trip' });
  });
  school.forEach((r) => { if (d >= r[0] && d <= r[1]) out.push({ t: r[2] || JT('No school'), s: JT('School') + (r[0] !== r[1] ? (' '+JT('· until')+' ') + fmtD(r[1]) : ''), c: '#7A4EB7', time: '', kind: 'school', start: r[0] }); });
  return out.sort((x, y) => ((x.time || '99') < (y.time || '99') ? -1 : 1));
}
function header(_kick, title, right = '', glyph = '') {
  return `<div class="hd"><h1 class="ttl">${glyph ? `<span class="tglyph" style="color:${APP_COLOR[glyph]}">${GLYPH[glyph](34)}</span>` : ''}${title}</h1>${right}</div>`;
}
/* ---------- Task Boards (Reminders skin, exactly as in the app) ---------- */
/* ---------- Kaloria (Today dashboard, as in the app) ---------- */
const strainTarget = (r) => Math.max(6, Math.min(18, Math.round((6 + r * 0.12) * 2) / 2));
function strainNow() {
  const M = metricsBy();
  const r = (M.recovery_pct || {})[TODAY];
  if (r == null) return null;
  const cur = (M.strain || {})[TODAY] ?? 0, tgt = strainTarget(r), gap = Math.round((tgt - cur) * 10) / 10;
  let tips;
  if (gap <= 0.3) tips = [JT('Today’s target is done.'), JT('From here — just a walk and sleep: recovery matters more now than extra load.')];
  else if (r < 34) tips = [JT('Recovery is red — build it only with easy stuff: a 30–40 min walk.'), JT('Skip Alpha and intervals today.')];
  else if (gap <= 2) tips = [JT('Brisk walk 30–40 min — about +1.5–2.'), JT('Or Morning/Alpha (~15 min) — about +1.5–2.')];
  else if (gap <= 4) tips = [JT('Rowing 25–30 min, resistance 6–7 — about +3–4.'), JT('Or run 4 / walk 4 intervals × 3 — about +3–4.')];
  else tips = [JT('Alpha + rowing 20 min — about +5.'), JT('Or a 40–45 min easy-pace run — about +5–6.')];
  return { r, cur, tgt, gap, tips };
}
function bedtimeNow() {
  const M = metricsBy();
  const need = latest(M.sleep_need_h).v; if (need == null) return null;
  const w = []; for (let i = 0; i < 7; i++) { const x = (M.wake_min || {})[iso(addDays(new Date(), -i))]; if (x != null) w.push(x); }
  if (!w.length) return null;
  w.sort((a, b) => a - b); const wake = w[Math.floor(w.length / 2)];
  let mm = wake - Math.round(need * 60) - 15; if (mm < 0) mm += 1440;
  return { at: pad(Math.floor(mm / 60)) + ':' + pad(mm % 60), need };
}
function macrosToday() {
  const e = S.d.entries.filter((x) => x.day === TODAY);
  const s = (k) => Math.round(e.reduce((t, x) => t + Number(x[k] || 0), 0));
  return { p: s('protein'), f: s('fat'), c: s('carbs') };
}
/* ---------- coach: what is still left today, from real numbers ---------- */
/* ---------- My Day ---------- */
/* ---------- Kaloria — styled like Kaloria ---------- */
/* ---------- Calendar — styled like the family calendar ---------- */

/* ---------- calendar ---------- */
const LV_HOLIDAYS = {
  '2026-01-01': JT('New Year'), '2026-04-03': JT('Good Friday'), '2026-04-05': JT('Easter'), '2026-04-06': JT('Easter Monday'), '2026-05-01': JT('Labour Day'), '2026-05-04': JT('Restoration of Independence'), '2026-06-23': JT('Līgo'), '2026-06-24': 'Jāņi', '2026-11-18': JT('Proclamation Day'), '2026-12-24': JT('Christmas Eve'), '2026-12-25': JT('Christmas'), '2026-12-26': JT('Second Christmas Day'), '2026-12-31': JT('New Year’s Eve'),
  '2027-01-01': JT('New Year'), '2027-03-26': JT('Good Friday'), '2027-03-28': JT('Easter'), '2027-03-29': JT('Easter Monday'), '2027-05-01': JT('Labour Day'), '2027-05-04': JT('Restoration of Independence'), '2027-06-23': JT('Līgo'), '2027-06-24': 'Jāņi', '2027-11-18': JT('Proclamation Day'), '2027-12-24': JT('Christmas Eve'), '2027-12-25': JT('Christmas'), '2027-12-26': JT('Second Christmas Day'), '2027-12-31': JT('New Year’s Eve')
};

/* ---------- Bookmarks: sections in a grid, links inline, comma-separated ---------- */
/* fit each tile to three lines; when links overflow, end with an ellipsis that opens the section */

/* ---------- My Day 2: one flow for the whole day, built from every app, with a Now card ---------- */
const pMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const pHM = (m) => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const pNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const PI = {
  scale: '<path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5z"/><path d="M8.5 9.5a4.5 4.5 0 0 1 7 0L12 12"/>',
  bolt: '<path d="M13 3.5 5.5 13.5H12l-1 7 7.5-10H12z"/>',
  pill: '<rect x="3.6" y="8.6" width="16.8" height="6.8" rx="3.4" transform="rotate(-45 12 12)"/><path d="m9.6 9.6 4.8 4.8"/>',
  drop: '<path d="M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z"/>',
  fork: '<path d="M7 3.5v7a2 2 0 0 0 2 2v8M7 3.5v5M10 3.5v5M17 20.5v-17c-2 1-3 3.5-3 7h3"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3"/>',
  task: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/>',
  run: '<circle cx="14" cy="4.8" r="1.6"/><path d="M8 20.5l3-5.5 3 2.5v4M6.5 11.5l3-3h4l2.5 3.5H19M11 8.5l-1.5 6.5"/>',
  therm: '<path d="M14 14.2V5.5a2 2 0 0 0-4 0v8.7a4 4 0 1 0 4 0z"/><path d="M12 9v7.5"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  wine: '<path d="M8 3.5h8l-.5 5a3.5 3.5 0 0 1-7 0zM12 12v8.5M8.5 20.5h7"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r=".9"/><circle cx="4.8" cy="12" r=".9"/><circle cx="4.8" cy="17.5" r=".9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>'
};
const pIc = (k, c = 'currentColor') => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PI[k]}</svg>`;
/* a stable id for a calendar event, so a skip stays with it when the list changes */
const evId = (e) => { let h = 0; for (const c of (e.time || '') + '|' + e.t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'ev' + h.toString(36); };
/* one list of steps for the whole day, built from every app.
   S.checks (myday_days.checks): 1 done, 2 skipped today, 3 not done although the data says so; 'at:<id>' moved to that minute; 't:<task id>' = 2 task skipped today;
   day: 'off' | 'sick' skips everything still open except calendar events; 4 = this step is kept all the same */
function dayFlow() {
  const M = metricsBy(), set = S.d.kset || {}, k = kcalToday(), mc = macrosToday();
  const ate = new Set(S.d.entries.filter((e) => e.day === TODAY).map((e) => e.meal));
  const weighed = (S.d.weights || []).some((w) => w.day === TODAY) || (S.d.metrics || []).some((m) => m.key === 'weight_kg' && m.day === TODAY);
  const D = mState().log[TODAY];
  const mDone = !!D && (dayFull(D) || daySkipped(D) || (typeof dayClosed === 'function' && dayClosed(D)));
  const mLeft = D ? planIds(D).filter((id) => !D.res[id]).length : 0;
  const steps = (M.steps || {})[TODAY] || 0, sg = set.steps_goal || 10000;
  const ak = (M.active_kcal || {})[TODAY] || 0, ag = set.active_goal || 700;
  const sn = strainNow(), bt = bedtimeNow();
  const due = tasksFor(TODAY), tasks = due.filter((t) => S.checks['t:' + t.id] !== 2), over = tasks.filter((t) => t.due < TODAY);
  const tom = tasksFor(TOM).length;
  const alc = (S.d.alcohol || []).some((a) => a.day === TODAY && Number(a.units || a.drinks || 0) > 0);
  const ev = agendaOn(TODAY).filter((e) => e.kind !== 'hol');
  const pd = (id, auto) => { const c = S.checks[id]; return c === 1 ? true : c === 3 ? false : !!auto; };
  const out = [
    { id: 'weigh', skip: 1, act: 'link', href: '../kaloria/', at: '07:00', sec: 'm', ic: 'scale', app: 'Kaloria', t: JT('Weigh in'), s: weighed ? JT('Logged today') : JT('Before breakfast, after the bathroom'), done: pd('weigh', weighed) },
    { id: 'water', rm: 1, at: '07:05', sec: 'm', ic: 'drop', app: JT('Routine'), t: JT('Glass of water'), s: JT('Before coffee'), done: pd('water', false) },
    { id: 'mset', act: 'morning', at: '07:15', sec: 'm', ic: 'bolt', app: JT('Kaloria · Morning'), t: JT('Morning set'), s: mDone ? (daySkipped(D) ? JT('Skipped') : (JT('Done —')+' ') + morningStreak(mState()) + JT('-day streak')) : mLeft + ' ' + JK.pl(mLeft, 'exercise', 'exercise2', 'exercises') + (' '+JT('left · about 12 min')), done: pd('mset', mDone), open: 'morning' },
    { id: 'vit_am', rm: 1, at: '07:40', sec: 'm', ic: 'pill', app: JT('Routine'), t: JT('Morning vitamins'), s: JT('With breakfast'), done: pd('vit_am', false) },
    ...ev.map((e) => ({ id: evId(e), ev: 1, at: e.time || '', sec: 'd', ic: 'cal', app: JT('Calendar'), t: e.t, s: e.s, color: e.c, done: pd(evId(e), e.time ? pMin(e.time) + 60 < pNow() : false), info: !e.time })),
    { id: 'focus', act: 'tasks', at: '09:30', sec: 'd', ic: 'task', app: JT('Task Boards'), t: JT('Tasks for today'), s: tasks.length + (' '+JT('due today')) + (over.length ? ' · ' + over.length + (' '+JT('overdue')) : ''), tasks, done: tasks.length === 0 },
    { id: 'move', act: 'page2', at: '17:00', sec: 'd', ic: 'run', app: 'Kaloria · Whoop', t: sn && sn.gap > 0.3 ? (JT('Move — strain')+' ') + num(sn.gap, 1) + (' '+JT('to go')) : JT('Move'), s: sn && sn.gap > 0.3 ? sn.tips[0] : JT('Close the rings'), done: pd('move', ak >= ag && steps >= sg && (!sn || sn.gap <= 0.3)), rings: [[ak, ag, '#FF9500', JT('Move')], [steps, sg, '#0093E7', JT('Steps')], sn ? [sn.cur, sn.tgt, '#0093E7', JT('Strain')] : null].filter(Boolean) },
    { id: 'food', act: 'link', href: '../kaloria/', at: '20:30', sec: 'e', ic: 'fork', app: 'Kaloria', t: JT('Log food'), s: (() => { const ml = [['breakfast', JT('B')], ['lunch', JT('L')], ['dinner', JT('D')]].map(([m, l]) => l + (ate.has(m) ? ' ✓' : ' –')).join(' · '); return ml + ' · ' + (k.left >= 0 ? num(k.left) + (' '+JT('kcal left')) : num(-k.left) + (' '+JT('kcal over'))) + (mc.p < (set.protein_g || 150) ? ' · ' + ((set.protein_g || 150) - mc.p) + (' '+JT('g protein to go')) : ''); })(), done: pd('food', ate.has('breakfast') && ate.has('lunch') && ate.has('dinner')) },
    { id: 'plan', rm: 1, go: 1, at: '21:00', sec: 'e', ic: 'list', app: JT('Task Boards'), t: JT('Plan tomorrow'), s: tom ? tom + ' ' + JK.pl(tom, 'task on Tomorrow', 'tasks on Tomorrow2', 'tasks on Tomorrow') : JT('Move tasks to Tomorrow'), done: pd('plan', false) },
    { id: 'wind', rm: 1, at: bt ? pHM(pMin(bt.at) - 45) : '22:30', sec: 'e', ic: 'moon', app: JT('Routine'), t: JT('Wind down · bedtime vitamins'), s: JT('Screens off, dim the lights'), done: pd('wind', false) },
    { id: 'bed', rm: 1, at: bt ? bt.at : '23:30', sec: 'e', ic: 'moon', app: 'Kaloria', t: JT('Lights out'), s: bt ? fmtH(bt.need) + (' '+JT('of sleep needed')) : JT('Sleep goal 7 h'), done: pd('bed', false) }
  ];
  out.forEach((x) => {
    const mv = S.checks['at:' + x.id]; // moved to another time today
    if (typeof mv === 'number') { x.at = pHM(mv); x.sec = mv < 720 ? 'm' : mv < 1080 ? 'd' : 'e'; x.moved = 1; }
    x.m = x.at ? pMin(x.at) : x.sec === 'd' ? 540 : 0;
    x.gone = S.checks[x.id] === 2 || (!!S.checks.day && !x.done && !x.info && !x.ev && S.checks[x.id] !== 4) || (x.id === 'mset' && daySkipped(D));
  });
  due.filter((t) => S.checks['t:' + t.id] === 2).forEach((t) => out.push({ id: 't:' + t.id, sec: 'd', m: 570, t: t.title, gone: true, info: true }));
  return out.sort((a, b) => a.m - b.m);
}
const pRing = (cur, goal, color) => { const C = 2 * Math.PI * 15, f = goal ? Math.min(1, cur / goal) : 0; return `<svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="15" fill="none" stroke="#EFEFF4" stroke-width="5"/>${f > 0 ? `<circle cx="19" cy="19" r="15" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(f * C).toFixed(1)} 200" transform="rotate(-90 19 19)"/>` : ''}</svg>`; };
const PCHEV = (up) => `<svg class="schev ${up ? 'up' : ''}" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
/* where a step can still move today */
function moveTimes(x) {
  const now = pNow(), base = Math.ceil((Math.max(now, x.m) + 60) / 5) * 5, out = [];
  if (base < 1440) out.push([base, x.m > now ? JT('An hour later') : JT('In an hour')]);
  if (now < 840 && x.m < 840) out.push([840, JT('Afternoon')]);
  if (now < 1140 && x.m < 1140) out.push([1140, JT('This evening')]);
  return out;
}
const moveDays = () => { const n = new Date(), mon = addDays(n, ((8 - n.getDay()) % 7) || 7); return [[TOM, JT('Tomorrow')], iso(mon) === TOM ? null : [iso(mon), JT('Monday')], [iso(addDays(n, 7)), JT('In a week')]].filter(Boolean); };
const PMORE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
function pTask(t) {
  const on = S.tdone && S.tdone[t.id], id = esc(String(t.id)), open = S.mv === 't:' + t.id;
  return `<div class="ptaskr"><button class="ptask" data-ptask="${id}"><span class="pbox ${on ? 'on' : ''}">${on ? ICON.check : ''}</span><span class="pt ${on ? 'd' : ''}">${esc(t.title)}</span><i style="background:${t.color}"></i>${t.due < TODAY ? `<em>${fmtD(t.due)}</em>` : ''}</button><button class="ptm" data-pmv="t:${id}" aria-expanded="${open}" aria-label="${JT('Skip or move')}: ${esc(t.title)}">${PMORE}</button></div>
    ${open ? `<div class="popts"><button data-prm="t:${id}">${JT('Skip today')}</button>${moveDays().map(([d, l]) => `<button data-pday="${d}" data-id="${id}">${l}</button>`).join('')}</div>` : ''}`;
}
function pActs(x) {
  const main = x.go ? `<a href="${JK.url('boards')}">${JT('Plan')}</a>` : x.act === 'link' ? `<a href="${x.href}">${x.id === 'weigh' ? JT('Open Kaloria') : JT('Log it')}</a>` : '';
  const many = x.id === 'focus', open = S.mv === x.id, times = many || x.ev ? [] : moveTimes(x);
  const move = x.ev ? `<a href="${JK.url('calendar')}">${JT('Move in Calendar')}</a>` : many || times.length ? `<button data-pmv="${x.id}" aria-expanded="${open}">${many ? JT('Move all') : JT('Move it')}</button>` : '';
  return `<div class="pacts">${main}<button data-prm="${x.id}">${many ? JT('Skip all') : JT('Skip')}</button>${move}</div>
    ${open ? `<div class="popts">${many ? moveDays().map(([d, l]) => `<button data-pday="${d}">${l}</button>`).join('') : times.map(([m, l]) => `<button data-pat="${m}" data-id="${x.id}">${l} · ${pHM(m)}</button>`).join('')}</div>` : ''}`;
}
/* what is still to do is always open; only finished steps fold to one line */
function pStep(x) {
  const now = pNow(), late = !x.done && !x.info && x.at && x.m + 45 < now && x.id !== 'focus' && x.id !== 'move';
  const mOpen = x.id === 'mset' && (!x.done || !!S.mopen);
  const lead = x.info ? `<span class="pdot" style="${x.color ? 'background:' + x.color : ''}"></span>`
    : x.id === 'mset' || x.id === 'focus' || x.id === 'move' ? `<span class="pchk ro ${x.done ? 'on' : ''}">${x.done ? ICON.check : ''}</span>`
    : `<button class="pchk ${x.done ? 'on' : ''}" data-pchk="${x.id}" aria-label="${esc(x.t)}: ${x.done ? JT('done') : JT('not done')}">${x.done ? ICON.check : ''}</button>`;
  const top = `<div class="ptop"><span class="pic">${pIc(x.ic)}</span><b>${esc(x.t)}</b>${x.at ? `<span class="pat">${x.at}</span>` : ''}${x.id === 'mset' && x.done ? `<button class="pexp" data-mexp="1" aria-label="${mOpen ? JT('Hide') : JT('Show')} ${JT('the morning set')}">${PCHEV(mOpen)}</button>` : ''}</div>`;
  const block = mOpen ? `<div class="pmorning">${viewMorningBlock()}</div>` : '';
  if (x.done) return `<div class="pstep done fold" id="ps-${x.id}">${lead}<div class="pbody">${top}</div></div>${block}`;
  const extra = x.tasks ? `<div class="ptasks">${x.tasks.map(pTask).join('')}<a class="pmore" href="${JK.url('boards')}">${JT('All tasks on Task Boards')}</a></div>`
    : x.rings ? `<div class="prings">${x.rings.map(([c, g, col, l]) => `<div>${pRing(c, g, col)}<span><b>${l === JT('Strain') ? num(c, 1) : num(c)}</b> / ${l === JT('Strain') ? num(g, 1) : num(g)}<small>${l}</small></span></div>`).join('')}</div>` : '';
  return `<div class="pstep ${late ? 'late' : ''}" id="ps-${x.id}">
    ${lead}
    <div class="pbody">${top}
      <p class="psub">${esc(x.s)}${late ? (' · <span class="plate">'+JT('late')+'</span>') : ''}</p><p class="papp">${esc(x.app)}${x.moved ? ' · ' + JT('moved') : ''}</p>${extra}${pActs(x)}</div>
  </div>${block}`;
}
function pAction(x) {
  if (x.go) return `<a class="pgo" href="${JK.url('boards')}">${JT('Plan')}</a>`;
  if (x.act === 'link') return `<a class="pgo" href="${x.href}">${x.id === 'weigh' ? JT('Open Kaloria') : JT('Log it')}</a>`;
  if (x.act === 'morning') return `<button class="pgo" data-pgo="mset">${JT('Start')}</button>`;
  if (x.act === 'tasks') return `<button class="pgo" data-pgo="focus">${JT('Show tasks')}</button>`;
  if (x.act === 'page2') return `<a class="pgo" href="${JK.url('kaloria')}">${JT('Open Kaloria')}</a>`;
  if (x.info) return '';
  return `<button class="pgo" data-pchk="${x.id}">${JT('Done')}</button>`;
}
function viewNow(F) {
  const now = pNow();
  const live = F.filter((x) => !x.done && !x.info && !x.gone);
  const span = (x) => (x.id === 'focus' || x.id === 'move' ? 1080 : x.m + 60);
  const cur = live.find((x) => x.m <= now + 30 && now <= span(x)) || live.find((x) => x.m > now) || live.filter((x) => x.m <= now).pop() || live[0];
  const missed = live.filter((x) => x !== cur && x.at && x.m < now - 60 && x.id !== 'focus' && x.id !== 'move');
  const nxt = cur ? live.filter((x) => x !== cur && x.m >= cur.m)[0] : null;
  const upEv = F.filter((x) => x.ev && !x.gone && x.at && x.m > now && x.m - now <= 90)[0];
  if (!cur) { const sk = F.some((x) => x.gone); return `<div class="pnow done"><span class="plab">${JT('Now')}</span><b>${JT('Day complete.')}</b><p>${sk ? JT('The rest is skipped for today.') : JT('Everything is done — sleep on time.')}</p></div>`; }
  return `<div class="pnow"><span class="plab">${cur.m > now + 30 ? (JT('Next at')+' ') + cur.at : cur.m + 45 < now && span(cur) < now ? JT('Overdue') : JT('Now')} · ${esc(cur.app)}</span>
    <div class="pnowr"><span class="pic big">${pIc(cur.ic, '#fff')}</span><div><b>${esc(cur.t)}</b><p>${esc(cur.s)}</p></div></div>
    <div class="pnowb">${pAction(cur)}<button class="plater" data-prm="${cur.id}">${cur.id === 'focus' ? JT('Skip all') : JT('Skip')}</button>${!cur.ev && cur.id !== 'focus' && moveTimes(cur).length ? `<button class="plater" data-pat="${moveTimes(cur)[0][0]}" data-id="${cur.id}">${JT('Later')}</button>` : ''}</div>
    ${upEv && upEv !== cur ? `<p class="pnext">${JT('In')} ${upEv.m - now} ${JT('min')} · ${esc(upEv.t)}</p>` : nxt ? `<p class="pnext">${JT('Next')} · ${nxt.at ? nxt.at + ' · ' : ''}${esc(nxt.t)}</p>` : ''}
    ${missed.length ? `<p class="pnext">${JT('Still open from earlier')}: ${missed.map((x) => esc(x.t)).join(', ')}</p>` : ''}
  </div>`;
}
const dayName = () => (S.checks.day === 'sick' ? JT('Sick day') : JT('Day off'));
/* the whole day at once: two buttons on top, or what was chosen */
function viewDay(F) {
  const live = F.some((x) => !x.done && !x.info && !x.gone), m = S.checks.day;
  if (!m) return (live ? `<div class="pdays"><button data-pmode="off">${pIc('sun')}${JT('Day off')}</button><button data-pmode="sick">${pIc('therm')}${JT('I’m sick')}</button></div>` : '') + viewNow(F);
  return `<section class="pdayon"><span class="pic big">${pIc(m === 'sick' ? 'therm' : 'sun')}</span><div><b>${dayName()}</b><p>${JT('Everything is skipped for today. The morning streak is kept.')}</p></div><button data-pmode="">${JT('Bring the day back')}</button></section>${live ? viewNow(F) : ''}`;
}
function setDay(mode) {
  const D = mState().log[TODAY]; MS.mday = null; S.mv = null;
  if (mode) {
    S.checks.day = mode; saveChecks();
    if (!dayFull(D)) morningAct('mrest', { kind: mode });
  } else {
    delete S.checks.day; Object.keys(S.checks).forEach((k) => { if (S.checks[k] === 4) delete S.checks[k]; }); saveChecks();
    if (S.checks.mset !== 2) unskipMorning(); else if (D && (D.sick || D.off)) morningAct('munrest', {}); // skipped on its own before: stays skipped
  }
  pRedraw(); window.scrollTo(0, 0);
}
function dayScore() {
  const F = S.d ? dayFlow().filter((x) => !x.info && !x.gone) : [];
  return { done: F.filter((x) => x.done).length, total: F.length, items: F };
}
function viewMyDay() {
  S.open = S.open && S.open.day === TODAY ? S.open : { day: TODAY };
  const F = dayFlow();
  const secs = [['m', JT('Morning'), 'var(--amber)', 'sun'], ['d', JT('Daytime'), 'var(--green)', 'run'], ['e', JT('Evening'), 'var(--indigo)', 'moon']];
  return `<div class="pad">${header('', 'My Day', `<button class="rbtn" data-act="refresh" aria-label="${JT('Refresh')}">${ICON.refresh}</button>`, 'home')}
    ${viewDay(F)}
    ${secs.map(([k, l, c, ic]) => {
      const all = F.filter((x) => x.sec === k), L = all.filter((x) => !x.gone), gone = all.filter((x) => x.gone);
      if (!all.length) return '';
      const chk = L.filter((x) => !x.info), dn = chk.filter((x) => x.done).length, left = chk.length - dn, open = left > 0 || !!S.open[k];
      return `<div class="card list psec ${open ? '' : 'collapsed'}"><button class="row sechd" data-sec="${k}" ${left ? 'disabled' : ''} aria-expanded="${open}"><span class="lab" style="color:${c}">${pIc(ic, 'currentColor')}${l}${left ? '' : `<span class="donechip">${dn ? JT('Done') : JT('Nothing left')}</span>`}</span><span class="muted" style="font-size:15px;font-weight:600;display:flex;align-items:center;gap:6px">${chk.length ? dn + '/' + chk.length : ''}${left ? '' : PCHEV(open)}</span></button>
        ${open ? L.filter((x) => !x.done).map(pStep).join('') + L.filter((x) => x.done).map(pStep).join('') : ''}
        ${open && gone.length ? `<div class="gonel">${gone.map((x) => `<div><span>${JT('Skipped:')} ${esc(x.t)}</span><button data-prestore="${esc(x.id)}" aria-label="${JT('Restore')}: ${esc(x.t)}">${JT('Restore')}</button></div>`).join('')}</div>` : ''}
        ${left > 1 ? `<button class="pskipall" data-pskipall="${k}">${JT('Skip the rest of this section')}</button>` : ''}
      </div>`; }).join('')}
    <p class="muted small" style="text-align:center">${JT('Food (all three meals), weigh-in, the morning set and the move goals tick themselves from Kaloria. A skip lasts for today only.')}</p>
  </div>`;
}
/* change tasks on Task Boards: compare-and-swap on the task_boards row, Task Boards merges by task id.
   mut(task) is called for every task whose id is in ids */
async function tbEdit(ids, mut) {
  const want = new Set(ids.map(String));
  const apply = (d) => { let n = 0; (d.boards || []).forEach((b) => (b.tasks || []).forEach((t) => { if (want.has(String(t.id))) { mut(t); n++; } })); return n; };
  if (DEMO || !sb || !S.user) { apply(S.d.boards); return true; }
  for (let i = 0; i < 3; i++) {
    const { data: row, error } = await sb.from('task_boards').select('data,updated_at').eq('user_id', S.user.id).maybeSingle();
    if (error || !row) { toast((JT('Not saved:')+' ') + (error ? error.message : JT('no boards'))); return false; }
    const d = row.data;
    if (!apply(d)) { toast(JT('Task not found — it may have moved')); return false; }
    const now = new Date().toISOString();
    const r = await sb.from('task_boards').update({ data: d, device: 'myday', updated_at: now }).eq('user_id', S.user.id).eq('updated_at', row.updated_at).select('updated_at');
    if (r.error) { toast((JT('Not saved:')+' ') + r.error.message); return false; }
    if (r.data && r.data.length) { S.d.boards = d; return true; }
  }
  toast(JT('Task Boards is busy — try again')); return false;
}
const tbSetDone = (id, done) => tbEdit([id], (t) => { if (done) { t.done = true; t.doneAt = Date.now(); } else { t.done = false; delete t.doneAt; } });
async function moveTasks(list, day) {
  const was = new Map(list.map((t) => [String(t.id), t.due]));
  const ok = await tbEdit([...was.keys()], (t) => { t.due = day; });
  pRedraw();
  if (ok) toast(JT('Moved to') + ' ' + fmtD(day), async () => { await tbEdit([...was.keys()], (t) => { if (t.due === day) t.due = was.get(String(t.id)); }); pRedraw(); });
}
function skipSteps(ids) {
  const was = ids.map((id) => [id, S.checks[id]]);
  ids.forEach((id) => { S.checks[id] = 2; });
  S.mv = null; saveChecks();
  // Kaloria must know too: levels stay, no reminder about the morning set
  if (ids.includes('mset') && !dayClosed(mState().log[TODAY])) { MS.mday = null; morningAct('mskiprest', {}); }
  pRedraw();
  toast(JT('Skipped for today'), () => { was.forEach(([id, v]) => { if (v == null) delete S.checks[id]; else S.checks[id] = v; }); saveChecks(); if (ids.includes('mset')) unskipMorning(); pRedraw(); });
}
function unskipMorning() { const D = mState().log[TODAY]; if (D && planIds(D).some((id) => D.res[id] === 'skip')) { MS.mday = null; morningAct('munskip', {}); } }
function pRedraw() { const p = document.getElementById('pg0'); if (!p) return; report(); p.innerHTML = viewMyDay(); }
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-pmode],[data-pchk],[data-pmv],[data-pat],[data-pday],[data-pskipall],[data-ptask],[data-prm],[data-prestore],[data-pgo],[data-mexp]'); if (!t || !S.d) return;
  e.stopPropagation();
  const F = dayFlow();
  if (t.dataset.pmode != null) return setDay(t.dataset.pmode);
  if (t.dataset.pchk) {
    const x = F.find((y) => y.id === t.dataset.pchk); if (!x) return;
    const auto = (() => { const c = S.checks[x.id]; delete S.checks[x.id]; const a = dayFlow().find((y) => y.id === x.id).done; if (c != null) S.checks[x.id] = c; return a; })();
    if (x.done) { if (auto) S.checks[x.id] = 3; else delete S.checks[x.id]; } else { if (auto) delete S.checks[x.id]; else S.checks[x.id] = 1; }
    if (navigator.vibrate) navigator.vibrate(8);
    saveChecks(); pRedraw(); return;
  }
  if (t.dataset.prm) return skipSteps([t.dataset.prm]);
  if (t.dataset.pskipall) return skipSteps(F.filter((x) => x.sec === t.dataset.pskipall && !x.done && !x.gone && !x.info).map((x) => x.id));
  if (t.dataset.prestore) { const id = t.dataset.prestore; if (S.checks.day && !id.startsWith('t:')) S.checks[id] = 4; else delete S.checks[id]; saveChecks(); if (id === 'mset') unskipMorning(); pRedraw(); return; }
  if (t.dataset.pmv) { S.mv = S.mv === t.dataset.pmv ? null : t.dataset.pmv; pRedraw(); return; }
  if (t.dataset.pat) {
    const k = 'at:' + t.dataset.id, was = S.checks[k], m = Number(t.dataset.pat);
    S.checks[k] = m; S.mv = null; saveChecks(); pRedraw();
    toast(JT('Moved to') + ' ' + pHM(m), () => { if (was == null) delete S.checks[k]; else S.checks[k] = was; saveChecks(); pRedraw(); });
    return;
  }
  if (t.dataset.pday) {
    const L = F.find((x) => x.id === 'focus').tasks.filter((x) => !t.dataset.id || String(x.id) === t.dataset.id);
    S.mv = null; return moveTasks(L, t.dataset.pday);
  }
  if (t.dataset.mexp) { S.mopen = !S.mopen; pRedraw(); return; }
  if (t.dataset.pgo) {
    pRedraw();
    const el = document.getElementById('ps-' + t.dataset.pgo); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (t.dataset.ptask) {
    const id = t.dataset.ptask; S.tdone = S.tdone || {};
    const on = !S.tdone[id]; S.tdone[id] = on; pRedraw();
    if (navigator.vibrate) navigator.vibrate(8);
    const ok = await tbSetDone(id, on);
    if (!ok) { S.tdone[id] = !on; pRedraw(); } else if (on) toast(JT('Task completed'));
  }
}, true);
setInterval(() => { if (S.d && S.tab === 'home' && !document.querySelector('#pg0 :focus') && !document.hidden) pRedraw(); }, 60000);

/* ---------- auth ---------- */
function setTheme(c) { const m = document.querySelector('meta[name=theme-color]'); if (m && m.content !== c) m.content = c; document.documentElement.classList.toggle('dark-login', c === '#0A0F1C'); }
function authView() {
  return `<main class="login">
    <svg class="wm" viewBox="0 0 100 100" aria-hidden="true">${GSVG.home}</svg>
    <form class="lform" id="auth">
      ${MYDAY_ICON(84, 'licon')}
      <h1>My Day</h1>
      <label class="sr" for="em">Email</label>
      <input type="email" id="em" placeholder="Email" autocomplete="username" required>
      <label class="sr" for="pw">${JT('Password')}</label>
      <input type="password" id="pw" placeholder="${JT('Password')}" autocomplete="current-password" required>
      <button class="btn" type="submit">${JT('Sign in')}</button>
      <p class="err" id="aerr" role="alert"></p>
      <a class="llink" href="?demo">${JT('Demo mode')}</a>
    </form>
  </main>`;
}
function bindAuth() {
  $('#auth').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!sb) { $('#aerr').textContent = JT('Sync library failed to load — check your connection.'); return; }
    const btn = $('#auth .btn'); btn.classList.add('spin');
    const { data, error } = await sb.auth.signInWithPassword({ email: $('#em').value.trim(), password: $('#pw').value });
    btn.classList.remove('spin');
    if (error) { $('#aerr').textContent = error.message; return; }
    S.user = data.user; render(); load();
  });
}

/* ---------- events ---------- */
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-sec],[data-act],[data-mact],[data-mtip],[data-mday],[data-mnav]');
  if (!t) return;
  if (t.dataset.mact) { if (t.disabled) return; return morningAct(t.dataset.mact, Object.assign({}, t.dataset)); }
  if (t.dataset.mtip) { MS.mtip = MS.mtip === t.dataset.mtip ? null : t.dataset.mtip; render(); return; }
  if (t.dataset.mday) { MS.mday = t.dataset.mday; render(); return; }
  if (t.dataset.mnav) { const n = addK(curMorningKey(), Number(t.dataset.mnav)); MS.mday = n >= TODAY ? null : n; render(); return; }
  if (t.dataset.act === 'rest0') { clearInterval(restTimer); const rb = document.getElementById('restBox'); if (rb) rb.hidden = true; return; }
  if (t.dataset.sec) { S.open = S.open && S.open.day === TODAY ? S.open : { day: TODAY }; S.open[t.dataset.sec] = !S.open[t.dataset.sec]; render(); return; }
  if (t.dataset.act === 'refresh') { toast(JT('Refreshing…')); await load(); return; }
});
document.addEventListener('input', (e) => { if (e.target.classList.contains('qai')) e.target.closest('.qa').classList.toggle('has', !!e.target.value.trim()); });
document.addEventListener('submit', async (e) => {
  const form = e.target.closest('.qa'); if (!form) return;
  e.preventDefault();
  const inp = form.querySelector('.qai'); const text = inp.value.trim(); if (!text) return;
  if (DEMO) { toast(JT('Demo: would send “') + text + JT('” to Task Boards')); inp.value = ''; form.classList.remove('has'); return; }
  const { error } = await sb.from('task_inbox').insert({ user_id: S.user.id, text });
  if (error) { toast((JT('Not sent:')+' ') + error.message); return; }
  inp.value = ''; form.classList.remove('has'); inp.blur();
  toast(JT('Sent to Task Boards — it lands there next time it opens'));
});
let toastT;
function toast(msg, undo) {
  const t = $('#toast'); t.textContent = msg; t.classList.toggle('act', !!undo);
  if (undo) { const b = document.createElement('button'); b.textContent = JT('Undo'); b.onclick = () => { t.classList.remove('on', 'act'); undo(); }; t.append(b); }
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on', 'act'), undo ? 6000 : 2600);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.user && Date.now() - S.loadedAt > 60000) load(); });


/* ---------- demo ---------- */
function demoData() {
  if (window.__FIX) return window.__FIX;
  const d = (n) => iso(addDays(new Date(), n));
  const metrics = [];
  for (let i = 30; i >= 0; i--) {
    const day = d(-i);
    metrics.push({ day, key: 'hrv', value: 24 + Math.round(Math.sin(i / 3) * 5 + (i % 4)) }, { day, key: 'rhr', value: 60 + (i % 5) }, { day, key: 'sleep_h', value: 5.2 + ((i * 7) % 20) / 10 }, { day, key: 'recovery_pct', value: 35 + ((i * 13) % 60) }, { day, key: 'resp_rate', value: 12.9 }, { day, key: 'steps', value: 6000 + ((i * 1777) % 6000) }, { day, key: 'active_kcal', value: 500 + ((i * 97) % 400) });
  }
  const alcohol = []; for (let i = 60; i >= 0; i--) alcohol.push({ day: d(-i), had: (i * 5) % 7 === 0 || (i * 3) % 11 === 0 });
  const tb = (t, due, extra) => Object.assign({ id: Math.random().toString(36).slice(2), title: t, due, done: false, flag: false, notes: '', checklist: [] }, extra || {});
  return {
    boards: { boards: [
      { id: 'w', title: 'Work', type: 'tasks', color: 'yellow', tasks: [tb('Q2C call with the client', d(0)), tb('Final CLARITY deck', d(-1)), tb('Send the invoice', d(1))] },
      { id: 'j', title: 'Jermakov', type: 'tasks', color: 'blue', tasks: [tb('Record reel: Prediction #4', d(0), { checklist: [{ t: 'Script', done: true }, { t: 'Shoot' }, { t: 'Edit' }, { t: 'Post' }] }), tb('Edit reel #3', d(1))] },
      { id: 'h', title: 'Home', type: 'tasks', color: 'green', tasks: [tb('Building materials', d(1))] }
    ] },
    edItems: [
      { title: 'Prediction #1 reel', fmt: 'video', date: d(-6), status: 'todo', phase: 'release', check: [{ t: 'Script approved', d: true }, { t: 'Recorded', d: true }, { t: 'Edited + subtitles', d: true }, { t: 'Cover frame', d: true }, { t: 'Posted LinkedIn', d: true }] },
      { title: 'Prediction #4', fmt: 'video', date: d(1), status: 'todo', phase: 'release', plats: ['linkedin', 'instagram'], check: [{ t: 'Script approved', d: true }, { t: 'Recorded', d: true }, { t: 'Edited + subtitles', d: false }] },
      { title: 'Prediction #5', fmt: 'video', date: d(3), status: 'todo', phase: 'release', plats: ['linkedin'], check: [{ t: 'Script approved', d: true }, { t: 'Recorded', d: false }] },
      { title: 'Prediction #6', fmt: 'video', date: d(6), status: 'drafting', phase: 'release', check: [{ t: 'Script approved', d: false }] },
      { title: 'Carousel: touchless quoting', fmt: 'carousel', date: d(-2), status: 'drafting', phase: 'release' },
      { title: 'Poll: who owns L2O?', fmt: 'poll', date: d(8), status: 'todo', phase: 'release' }
    ],
    edMeta: { name: '10 Lead-to-Order Predictions for 2027', preds: [] },
    kset: { kcal_limit: 1800, activity_pct: 60, steps_goal: 10000 },
    entries: [{ day: d(0), meal: 'breakfast', kcal: 520 }, { day: d(0), meal: 'lunch', kcal: 720 }],
    activity: [], metrics, weights: [{ day: d(-20), kg: 93.0 }, { day: d(-12), kg: 92.6 }, { day: d(-5), kg: 92.3 }, { day: d(0), kg: 92.1 }], alcohol,
    morning: { log: { [d(0)]: { res: { tyson: 'ok' }, plan: { tyson: { reps: 16 } }, checks: { vitamins: true } } } },
    myday: null,
    people: [{ id: 'p1', name: 'Alex' }, { id: 'p2', name: 'Anna' }, { id: 'p3', name: 'Emma' }],
    events: [{ id: 'e1', who: 'p1', title: 'To Riga', from_date: d(3), to_date: d(3), members: [] }, { id: 'e2', who: 'p2', title: 'Ski holiday', from_date: d(60), to_date: d(67), members: [] }],
    priv: { school: [[d(4), d(20), 'Winter break']], trips: [{ name: 'SAP GTM Kick-Off', city: 'Lisbon', start: d(28), end: d(31), arrive: d(27), opt: false }] }
  };
}

/* ---------- boot ---------- */
(async function boot() {
  if (DEMO) { S.user = { id: 'demo', email: 'demo' }; await load(); return; }
  if (!sb) { render(); return; }
  const { data } = await sb.auth.getSession();
  S.user = data.session ? data.session.user : null;
  render();
  if (S.user) load();
  sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_OUT') { S.user = null; render(); } else if (session) S.user = session.user; });
})();
