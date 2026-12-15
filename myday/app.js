/* My Day — hub for Kaloria, Task Boards, Editorix and the family calendar.
   Reads the shared "Family Cal" Supabase project. Writes only to myday_days and task_inbox. */
'use strict';
const VERSION = '1.3.0';
const tabOn = (id) => id === 'home' ? S.tab === 'home' && S.page === 0 : id === 'tasks' ? S.tab === 'home' && S.page === 1 : id === 'health' ? S.tab === 'health' || (S.tab === 'home' && S.page === 2) : S.tab === id;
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
const num = (n, d = 0) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const fmtH = (h) => h == null ? '—' : Math.floor(h) + ':' + pad(Math.round((h % 1) * 60));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DOW3 = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const fmtD = (s) => { const d = parse(s); return MON[d.getMonth()] + ' ' + d.getDate(); };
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
const CAL_LOGO = () => { const n = new Date(); return `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="7" fill="#fff" stroke="rgba(60,60,67,.22)" stroke-width=".8"/><text x="15" y="10.2" text-anchor="middle" font-size="6.6" font-weight="700" fill="#FF3B30" font-family="-apple-system,sans-serif">${DOW3[n.getDay()]}</text><text x="15" y="24.5" text-anchor="middle" font-size="14" font-weight="500" fill="#1C1C1E" font-family="-apple-system,sans-serif">${n.getDate()}</text></svg>`; };
const APP_LOGO = {
  home: () => '<img src="icon-180.png" alt="" width="30" height="30">',
  health: () => '<img src="../kaloria/icons/kaloria-192-v2.png" alt="" width="30" height="30">',
  tasks: () => '<img src="../icon-192.png" alt="" width="30" height="30">',
  cal: CAL_LOGO,
  more: () => '<span class="morei"><i></i><i></i><i></i><i></i></span>'
};
const TAB_ICON = {
  home: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.5 10.2 12 3.3l8.5 6.9V20a1.2 1.2 0 0 1-1.2 1.2H15v-6.4H9v6.4H4.7A1.2 1.2 0 0 1 3.5 20z"/></svg>',
  health: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="8.3"/><path d="M10 8v8M10 12l4-4M11.4 10.8 14.5 16" stroke-width="2" stroke-linecap="round"/></svg>',
  tasks: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="4" width="7" height="16" rx="2"/><rect x="13.5" y="4" width="7" height="10" rx="2"/></svg>',
  cal: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  more: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2.2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2.2"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2.2"/><rect x="13" y="13" width="7.5" height="7.5" rx="2.2"/></svg>'
};
const BOARD_COLORS = { blue: '#0A84FF', indigo: '#5E5CE6', purple: '#AF52DE', pink: '#FF2D55', red: '#FF3B30', orange: '#FFCB24', yellow: '#FFCC00', green: '#34C759', teal: '#30B0C7', gray: '#8E8E93' };
const PERSON_COLORS = ['#0A84FF', '#FF2D55', '#FF9F0A', '#AF52DE', '#30B0C7', '#34C759', '#5E5CE6', '#8E8E93'];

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
    toast('Could not load data — check your connection');
  } finally {
    S.loading = false;
  }
  render();
}

async function fetchAll() {
  const now = new Date();
  const q = (p) => p.then((r) => (r.error ? (console.warn(r.error), null) : r.data), (e) => (console.warn(e), null));
  const [boards, edItems, edMeta, kset, entries, activity, metrics, weights, alcohol, morning, myday, people, events, priv] = await Promise.all([
    q(sb.from('task_boards').select('data').maybeSingle()),
    q(sb.from('editorix_items').select('id,data')),
    q(sb.from('editorix_meta').select('series').maybeSingle()),
    q(sb.from('kaloria_settings').select('*').maybeSingle()),
    q(sb.from('kaloria_entries').select('day,meal,kcal').gte('day', iso(addDays(now, -1)))),
    q(sb.from('kaloria_activity').select('day,active_kcal,steps').gte('day', iso(addDays(now, -60)))),
    q(sb.from('kaloria_metrics').select('day,key,value').gte('day', iso(addDays(now, -60)))),
    q(sb.from('kaloria_weights').select('day,kg').gte('day', iso(addDays(now, -90))).order('day')),
    q(sb.from('kaloria_alcohol').select('day,had').gte('day', iso(addDays(now, -160)))),
    q(sb.from('kaloria_morning').select('state').maybeSingle()),
    q(sb.from('myday_days').select('checks').eq('day', TODAY).maybeSingle()),
    q(sb.from('people').select('id,name').order('created_at')),
    q(sb.from('events').select('*').gte('to_date', iso(addDays(now, -70)))),
    q(sb.from('private_data').select('key,value'))
  ]);
  const pv = {};
  (priv || []).forEach((r) => { pv[r.key] = r.value; });
  return {
    boards: (boards && boards.data) || { boards: [] },
    edItems: (edItems || []).map((r) => r.data || {}),
    edMeta: (edMeta && edMeta.series) || {},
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
    if (error) toast('Not saved: ' + error.message);
  }, 400);
}

/* ---------- derived ---------- */
function metricsBy() {
  const by = {};
  (S.d.metrics || []).forEach((m) => { (by[m.key] = by[m.key] || {})[m.day] = Number(m.value); });
  (S.d.activity || []).forEach((a) => {
    if (a.steps != null) { by.steps = by.steps || {}; if (by.steps[a.day] == null) by.steps[a.day] = a.steps; }
    if (a.active_kcal != null) { by.active_kcal = by.active_kcal || {}; if (by.active_kcal[a.day] == null) by.active_kcal[a.day] = Number(a.active_kcal); }
  });
  return by;
}
function latest(series, upto = TODAY) {
  if (!series) return { v: null, day: null };
  const days = Object.keys(series).filter((d) => d <= upto).sort();
  const d = days[days.length - 1];
  return d ? { v: series[d], day: d } : { v: null, day: null };
}
function avgRange(series, from, to) {
  if (!series) return null;
  const v = Object.keys(series).filter((d) => d >= from && d <= to).map((d) => series[d]);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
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
const meals = () => new Set(S.d.entries.filter((e) => e.day === TODAY).map((e) => e.meal));
const mLog = () => ((S.d.morning && S.d.morning.log) || {})[TODAY] || {};
function gymToday() {
  const g = (((S.d.morning || {}).gym || {}).log || {})[TODAY];
  if (!g) return false;
  let any = false;
  Object.values(g).forEach((x) => {
    if (Array.isArray(x)) x.forEach((s) => { if (s && s.reps > 0) any = true; });
    else if (x && typeof x === 'object') Object.values(x).forEach((c) => { if (c && c.min > 0) any = true; });
  });
  return any;
}

/* ---------- My Day routine ---------- */
function routine() {
  const M = metricsBy();
  const ml = mLog();
  const meal = meals();
  const steps = latest(M.steps).day === TODAY ? latest(M.steps).v : null;
  const goal = (S.d.kset && S.d.kset.steps_goal) || 10000;
  const rec = latest(M.recovery_pct).v;
  const reps = ml.plan && ml.plan.tyson ? ml.plan.tyson.reps : null;
  const k = kcalToday();
  const tomCount = tasksFor(TOM).length;
  const workoutMeta = rec == null ? 'Gym, run or a long walk' : rec < 34 ? `Recovery ${rec}% — easy walk, no gym` : rec < 67 ? `Recovery ${rec}% — normal session` : `Recovery ${rec}% — green light, go hard`;
  return [
    { id: 'pushups', sec: 'm', t: 'Tyson push-ups' + (reps ? ' · ' + reps : ''), m: 'Morning set in Kaloria', time: '07:30', auto: ml.res && ml.res.tyson === 'ok' },
    { id: 'vit_am', sec: 'm', t: 'Morning vitamins', m: 'With breakfast', time: '08:00', auto: !!(ml.checks && ml.checks.vitamins) },
    { id: 'basics', sec: 'm', t: 'Morning basics', m: 'Shower, water, no phone for 20 min', time: '08:15' },
    { id: 'breakfast', sec: 'm', t: 'Log breakfast', m: 'Kaloria — snap it or dictate it', time: '09:00', auto: meal.has('breakfast'), href: '../kaloria/' },
    { id: 'workout', sec: 'm', t: 'Workout', m: workoutMeta, time: '', auto: gymToday() || ((M.exercise_min || {})[TODAY] || 0) >= 45 },
    { id: 'lunch', sec: 'd', t: 'Log lunch', m: num(Math.max(k.left, 0)) + ' kcal left today', time: '14:00', auto: meal.has('lunch'), href: '../kaloria/' },
    { id: 'steps', sec: 'd', t: num(goal) + ' steps', m: steps == null ? 'No steps synced yet today' : 'Now ' + num(steps), time: '', auto: steps != null && steps >= goal },
    { id: 'dinner', sec: 'e', t: 'Log dinner', m: 'Before 20:00', time: '19:30', auto: meal.has('dinner'), href: '../kaloria/' },
    { id: 'plan', sec: 'e', t: 'Plan tomorrow', m: tomCount ? tomCount + ' tasks on Tomorrow' : 'Move tasks to Tomorrow', time: '21:00' },
    { id: 'wind', sec: 'e', t: 'Wind down', m: 'Screens off, dim the lights', time: '22:30' },
    { id: 'vit_pm', sec: 'e', t: 'Bedtime vitamins', m: 'Evening set', time: '22:45' },
    { id: 'bed', sec: 'e', t: 'Lights out', m: 'Sleep goal — 7 h', time: '23:30' }
  ].map((it) => {
    const manual = S.checks[it.id] || 0;
    const st = manual || (it.auto ? 1 : 0);
    return Object.assign(it, { st, fromAuto: !manual && it.auto });
  });
}
function coachText(items) {
  const M = metricsBy();
  const rec = latest(M.recovery_pct), sl = latest(M.sleep_h);
  const h = new Date().getHours();
  const sec = h < 12 ? 'm' : h < 18 ? 'd' : 'e';
  const secName = { m: 'the morning', d: 'the day', e: 'the evening' }[sec];
  const pend = items.filter((i) => i.sec === sec && i.st === 0);
  const late = items.filter((i) => (sec === 'd' && i.sec === 'm' || sec === 'e' && i.sec !== 'e') && i.st === 0);
  let head = pend.length
    ? `Dude, ${pend.length} left for ${secName} — next up: ${pend[0].t.toLowerCase()}.`
    : `Dude, ${secName} is done. Nice.`;
  const body = [];
  if (late.length) body.push(`Still open from earlier: ${late.map((i) => i.t.toLowerCase()).join(', ')}.`);
  if (rec.v != null) body.push(`Recovery ${num(rec.v)}%${sl.v != null ? ', sleep ' + fmtH(sl.v) : ''}.`);
  if (rec.v != null) body.push(rec.v < 34 ? 'Keep it light today — a walk, not the gym.' : rec.v < 67 ? "A normal session is fine — don't max out." : 'Green day — go hard.');
  if (sl.v != null && sl.v < 6) body.push('Short night — lights out by 23:00.');
  const k = kcalToday();
  if (k.left < 0) body.push(`You're ${num(-k.left)} kcal over budget.`);
  return { head, body: body.join(' ') };
}

/* ---------- tasks ---------- */
function allTasks() {
  const out = [];
  ((S.d.boards && S.d.boards.boards) || []).forEach((b) => {
    if (b.type !== 'tasks' || !Array.isArray(b.tasks)) return;
    b.tasks.forEach((t) => out.push(Object.assign({}, t, { board: b.title || b.name || 'Board', color: BOARD_COLORS[b.color] || '#8E8E93' })));
  });
  return out;
}
function tasksFor(day) {
  if (!S.d) return [];
  return allTasks().filter((t) => !t.done && t.due && (day === TODAY ? t.due <= TODAY : t.due === day))
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) || (b.flag ? 1 : 0) - (a.flag ? 1 : 0));
}

/* ---------- editorix ---------- */
const STAGES = ['Idea', 'Draft', 'Filming', 'Editing', 'Ready to post', 'Published'];
const STAGE_COL = ['#E5D4F2', '#CFA8EC', '#B77DE3', '#AF52DE', '#8E3BB8', '#34C759'];
function stageOf(it) {
  const st = String(it.status || '').toLowerCase();
  if (/done|posted|published|live/.test(st)) return 5;
  const ch = Array.isArray(it.check) ? it.check : [];
  if (ch.length) {
    if (ch.every((c) => c.d)) return 5;
    const posted = ch.filter((c) => /^posted/i.test(c.t));
    if (posted.length && posted.some((c) => c.d)) return 5;
    const first = ch.findIndex((c) => !c.d);
    const t = (ch[first] && ch[first].t || '').toLowerCase();
    if (/script|slides|draft|outline|options|^copy/.test(t)) return st === 'drafting' ? 1 : 0;
    if (/record|film|shoot/.test(t)) return 2;
    if (/edit|design|visual|cover|thumbnail|chapter|subtitle/.test(t)) return 3;
    return 4;
  }
  if (/ready|scheduled|review/.test(st)) return 4;
  if (/draft|writing|progress/.test(st)) return 1;
  return 0;
}
function edTitle(it) {
  if (it.title) return it.title;
  const preds = (S.d.edMeta && S.d.edMeta.preds) || [];
  if (it.pred && preds[it.pred - 1]) return 'Prediction #' + it.pred + ' — ' + preds[it.pred - 1].title;
  return it.hook || 'Untitled';
}

/* ---------- render ---------- */
const QA_FORM = () => `<form class="qa glass"><svg class="plus" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#007AFF"/><path d="M13 7.5v11M7.5 13h11" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg><input class="qai" placeholder="New task" aria-label="New task for Task Boards" autocomplete="off" enterkeyhint="send"><button class="go" aria-label="Add">${ICON.send}</button></form>`;
const isDesk = () => window.matchMedia('(min-width:1100px)').matches;
function render() {
  const app = $('#app');
  if (!S.user && !DEMO) { app.innerHTML = authView(); bindAuth(); return; }
  if (!S.d) { app.innerHTML = '<div class="auth"><p class="muted">Loading…</p></div>'; return; }
  const keepScroll = {};
  document.querySelectorAll('.page,.screen').forEach((el) => { if (el.id) keepScroll[el.id] = el.scrollTop; });
  const pagerX = $('#pager') ? $('#pager').scrollLeft : null;
  const items = routine(), k = kcalToday();
  app.innerHTML = `
  <div class="shell">
    <aside class="side" aria-label="Applications">
      <div class="brand"><img src="icon-180.png" alt="" width="40" height="40"><div><b>My Day</b><span class="muted small">${dayKick()}</span></div></div>
      ${QA_FORM()}
      <nav class="snav" aria-label="Applications">
        ${sideBtn('home', 'My Day', items.filter((i) => i.st === 1).length + '/' + items.length)}
        ${sideBtn('tasks', 'Task Boards', tasksFor(TODAY).length + ' today')}
        ${sideBtn('health', 'Kaloria', num(k.left) + ' kcal')}
        ${sideBtn('cal', 'Calendar', '')}
      </nav>
      <div class="slab">Open apps</div>
      <nav class="snav ext">
        <a href="../kaloria/"><span class="logo">${APP_LOGO.health()}</span>Kaloria<span class="arr">↗</span></a>
        <a href="../"><span class="logo">${APP_LOGO.tasks()}</span>Task Boards<span class="arr">↗</span></a>
        <a href="../editorix/"><span class="logo"><img src="../editorix/icon-192.png" alt="" width="30" height="30"></span>Editorix<span class="arr">↗</span></a>
        <span class="soon"><span class="logo"><span class="morei"><i></i><i></i><i></i><i></i></span></span>Prompter<span class="muted small">soon</span></span>
      </nav>
      <div class="sfoot">
        <button data-act="refresh">${ICON.refresh}<span>Refresh</span><span class="muted small">${S.loadedAt ? new Date(S.loadedAt).toTimeString().slice(0, 5) : ''}</span></button>
        ${DEMO ? '<a href="./" class="muted small">Leave demo mode</a>' : `<button data-act="signout" class="muted small">Sign out · ${esc(S.user && S.user.email)}</button>`}
      </div>
    </aside>
    <main class="stage" id="stage">
      <section id="scr-home" class="screen ${S.tab === 'home' ? 'on' : ''}">
        <div class="pager" id="pager">
          <div class="page" id="pg0">${viewMyDay()}</div>
          <div class="page" id="pg1">${viewToday()}</div>
          <div class="page" id="pg2">${viewKcal()}</div>
        </div>
      </section>
      <section id="scr-health" class="screen wide ${S.tab === 'health' ? 'on' : ''}">${viewHealth()}</section>
      <section id="scr-cal" class="screen wide ${S.tab === 'cal' ? 'on' : ''}">${viewCalendar()}</section>
    </main>
  </div>
  <div class="bottom ${S.tab === 'home' ? 'home' : ''}">
    <div class="homechrome"><div class="pdots" role="tablist">${['My Day', 'Today', 'Kaloria'].map((l, i) => `<button data-page="${i}" aria-label="Page ${i + 1}: ${l}" class="${S.page === i ? 'on' : ''}"><i></i></button>`).join('')}</div>
    ${QA_FORM()}</div>
    <nav class="tabs glass" aria-label="Applications">
      ${tabBtn('home', 'My Day')}${tabBtn('tasks', 'Task Boards')}${tabBtn('health', 'Kaloria')}${tabBtn('cal', 'Calendar')}${tabBtn('more', 'More')}
    </nav>
  </div>
  <div class="scrim" id="scrim"></div>
  <div class="sheet" id="sheet" role="dialog" aria-label="More apps">${viewMore()}</div>`;
  Object.entries(keepScroll).forEach(([id, y]) => { const el = document.getElementById(id); if (el) el.scrollTop = y; });
  const pager = $('#pager');
  if (pager) {
    pager.scrollLeft = pagerX != null ? pagerX : pager.clientWidth * S.page;
    pager.addEventListener('scroll', () => {
      if (pager.dataset.anim || isDesk()) return;
      const p = Math.round(pager.scrollLeft / pager.clientWidth);
      if (p !== S.page) { S.page = p; syncTabs(); }
    }, { passive: true });
  }
}
const sideBtn = (id, label, meta) => {
  const on = tabOn(id);
  return `<button data-tab="${id}" class="${on ? 'on' : ''}"><span class="logo">${APP_LOGO[id]()}</span><span class="lbl">${label}</span><span class="meta">${meta}</span></button>`;
};
const tabBtn = (id, label) => {
  const on = tabOn(id);
  return `<button data-tab="${id}" class="${on ? 'on' : ''}" aria-label="${label}"><span class="logo">${APP_LOGO[id]()}</span>${label}</button>`;
};
function header(kick, title, right = '') {
  return `<div class="hd"><div><div class="kick">${kick}</div><h1 class="ttl">${title}</h1></div>${right}</div>`;
}
function dayKick() { const n = new Date(); return DOW[n.getDay()] + ', ' + MON[n.getMonth()] + ' ' + n.getDate(); }

function viewMyDay() {
  const items = routine();
  const done = items.filter((i) => i.st === 1).length;
  const c = coachText(items);
  const sec = (key, label, color, icon) => {
    const list = items.filter((i) => i.sec === key);
    const n = list.filter((i) => i.st === 1).length;
    return `<div class="card list">
      <div class="row" style="margin-bottom:2px"><span class="lab" style="color:${color}">${icon}${label}</span><span class="muted" style="font-size:15px;font-weight:600">${n}/${list.length}</span></div>
      ${list.map((i) => `<div class="it ${i.st ? 'd' : ''}">
        <button class="chk ${i.st === 1 ? 'done' : i.st === 2 ? 'skip' : ''}" data-chk="${i.id}" aria-label="${esc(i.t)}: ${i.st === 1 ? 'done' : i.st === 2 ? 'skipped' : 'not done'}">${i.st === 1 ? ICON.check : i.st === 2 ? ICON.dash : ''}</button>
        <div class="tx"><div class="t">${esc(i.t)}${i.fromAuto ? '<span class="auto">AUTO</span>' : ''}</div><div class="m">${i.href ? `<a href="${i.href}" style="color:var(--blue)">${esc(i.m)}</a>` : esc(i.m)}</div></div>
        <span class="tm">${i.time || ''}</span></div>`).join('')}
    </div>`;
  };
  return `<div class="pad">
    ${header(dayKick() + ' · ' + done + ' of ' + items.length, 'My Day', `<button class="rbtn" data-act="refresh" aria-label="Refresh">${ICON.refresh}</button>`)}
    <div class="card coach"><span class="lab" style="color:var(--amber)">${ICON.spark}Coach</span><p><b>${esc(c.head)}</b> ${esc(c.body)}</p></div>
    ${sec('m', 'Morning', 'var(--amber)', ICON.sun)}
    ${sec('d', 'Daytime', 'var(--green)', ICON.day)}
    ${sec('e', 'Evening', 'var(--indigo)', ICON.moon)}
    <p class="muted small" style="text-align:center">Tap once — done, again — skipped. AUTO = picked up from Kaloria.</p>
  </div>`;
}

function taskCard(t) {
  const late = t.due < TODAY;
  const cl = Array.isArray(t.checklist) ? t.checklist : [];
  const cd = cl.filter((x) => x.done || x.d).length;
  const meta = late ? `Overdue · ${fmtD(t.due)}` : esc(t.board) + (cl.length ? ` · ☐ ${cd}/${cl.length}` : '');
  return `<a class="tk ${late ? 'late' : ''}" href="../" style="--k:${t.color}"><div class="t">${esc(t.title)}</div><div class="m">${late ? esc(t.board) + ' · ' + meta : meta}</div>${cl.length ? `<div class="bar"><i style="width:${Math.round(cd / cl.length * 100)}%"></i></div>` : ''}</a>`;
}
function viewTasks() {
  const td = tasksFor(TODAY), tm = tasksFor(TOM);
  const boards = ((S.d.boards && S.d.boards.boards) || []).filter((b) => b.type === 'tasks');
  const col = (name, list) => `<div class="col"><div class="colh"><b>${name}</b><span class="muted small" style="font-weight:600">${list.length}</span></div>
    ${list.length ? list.map(taskCard).join('') : '<div class="empty">Nothing here.</div>'}</div>`;
  return `<div class="pad">
    ${header('From Task Boards · ' + (td.length + tm.length) + ' tasks', 'Tasks', `<a class="rbtn" href="../" aria-label="Open Task Boards">${ICON.ext}</a>`)}
    ${col('Today', td)}
    ${col('Tomorrow', tm)}
    <div class="legend">${boards.map((b) => `<span><i style="background:${BOARD_COLORS[b.color] || '#8E8E93'}"></i>${esc(b.title || b.name)}</span>`).join('')}</div>
  </div>`;
}

function viewContent() {
  const items = (S.d.edItems || []).filter((i) => i.phase !== 'engage' && i.fmt !== 'task' && i.fmt !== 'engage');
  const st = items.map((i) => ({ it: i, s: stageOf(i) }));
  const counts = STAGES.map((_, k) => st.filter((x) => x.s === k).length);
  const max = Math.max(1, ...counts);
  const inProg = counts.slice(1, 5).reduce((a, b) => a + b, 0);
  const now = new Date();
  const wkStart = iso(addDays(now, -((now.getDay() + 6) % 7)));
  const wkEnd = iso(addDays(parse(wkStart), 6));
  const dueWeek = st.filter((x) => x.it.date >= wkStart && x.it.date <= wkEnd);
  const pubWeek = dueWeek.filter((x) => x.s === 5).length;
  const overdue = st.filter((x) => x.it.date && x.it.date < TODAY && x.s < 5);
  const last = items.map((i) => i.date).filter(Boolean).sort().pop();
  const bottleneckIdx = counts.slice(1, 5).indexOf(Math.max(...counts.slice(1, 5))) + 1;
  const upcoming = st.filter((x) => x.s < 5 && x.it.date && x.it.date >= TODAY).sort((a, b) => (a.it.date < b.it.date ? -1 : 1)).slice(0, 4);
    let note = '';
  if (overdue.length) note = `<b>${overdue.length} overdue.</b> Oldest: ${esc(edTitle(overdue.sort((a, b) => (a.it.date < b.it.date ? -1 : 1))[0].it))}.`;
  else if (counts[bottleneckIdx]) note = `<b>Bottleneck: ${STAGES[bottleneckIdx].toLowerCase()}.</b> ${counts[bottleneckIdx]} items are waiting at this stage.`;
  const chipFor = (s) => ['background:#E9E9EE;color:#48484A', 'background:#E9E9EE;color:#48484A', 'background:#FDECEA;color:#C4291C', 'background:#F4E8FB;color:#8E3BB8', 'background:#E3F6E8;color:#1A7F37', 'background:#E3F6E8;color:#1A7F37'][s];
  return `<div class="pad">
    ${header('<span style="color:var(--purple)">Editorix</span>', 'Content', `<a class="rbtn" href="../editorix/" aria-label="Open Editorix">${ICON.ext}</a>`)}
    <div class="kpis">
      <div class="kpi"><span class="muted small">Planned</span><b>${items.length}</b><span class="muted" style="font-size:12px">${last ? 'to ' + fmtD(last) : ''}</span></div>
      <div class="kpi"><span class="muted small">In progress</span><b style="color:var(--purple)">${inProg}</b><span class="muted" style="font-size:12px">${counts[0]} still ideas</span></div>
      <div class="kpi"><span class="muted small">This week</span><b style="color:var(--green)">${pubWeek}<span style="font-size:17px;color:var(--ink2)">/${dueWeek.length}</span></b><span style="font-size:12px;font-weight:600;color:${overdue.length ? 'var(--red)' : 'var(--ink2)'}">${overdue.length ? overdue.length + ' overdue' : 'on track'}</span></div>
    </div>
    <div class="card">
      <div class="row" style="margin-bottom:12px"><span class="lab" style="color:var(--purple)">${ICON.funnel}Production funnel</span><span class="muted small">items at stage</span></div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${STAGES.map((s, k) => `<div class="fun"><span>${s}</span><i style="width:${counts[k] ? Math.max(4, counts[k] / max * 100) : 2}%;background:${counts[k] ? STAGE_COL[k] : '#DDDDE3'}"></i><b style="${counts[k] ? '' : 'color:var(--ink2)'}">${counts[k]}</b></div>`).join('')}
      </div>
      ${note ? `<div class="note">${note}</div>` : ''}
    </div>
    <div class="card list">
      <div class="lab" style="margin-bottom:2px">Coming up</div>
      ${upcoming.length ? upcoming.map((x) => { const d = parse(x.it.date); return `<div class="up"><div class="dte"><small style="${x.it.date === TODAY ? 'color:var(--red)' : ''}">${DOW3[d.getDay()]}</small><b>${d.getDate()}</b></div>
        <div style="flex:1;min-width:0"><div style="font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(edTitle(x.it))}</div><div class="muted small">${esc((x.it.plats || []).join(', ') || x.it.fmt || '')}${x.it.time ? ' · ' + esc(x.it.time) : ''}</div></div>
        <span class="chip" style="${chipFor(x.s)}">${STAGES[x.s]}</span></div>`; }).join('') : '<div class="empty">Nothing scheduled.</div>'}
    </div>
  </div>`;
}

function ring(pct, color, center, sub, grad) {
  const C = 276.5, v = Math.max(0, Math.min(1, pct || 0)) * C;
  return `<div class="ring"><svg width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">${grad ? '<defs><linearGradient id="kg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0A84FF"/><stop offset="1" stop-color="#30D5C8"/></linearGradient></defs>' : ''}<circle cx="52" cy="52" r="44" fill="none" stroke="#DDDDE3" stroke-width="10"/><circle cx="52" cy="52" r="44" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${v.toFixed(1)} ${C}" transform="rotate(-90 52 52)"/></svg><div class="c"><b>${center}</b><small>${sub}</small></div></div>`;
}
function spark(series, color) {
  const days = Object.keys(series || {}).sort().slice(-30);
  if (days.length < 2) return '<svg width="96" height="40" aria-hidden="true"><line x1="0" y1="38" x2="96" y2="38" stroke="#C7C7CC" stroke-dasharray="2 3"/></svg>';
  const v = days.map((d) => series[d]);
  const mn = Math.min(...v), mx = Math.max(...v), r = mx - mn || 1;
  const pts = v.map((x, i) => [2 + i * (88 / (v.length - 1)), 34 - (x - mn) / r * 28]);
  const last = pts[pts.length - 1];
  return `<svg width="96" height="40" viewBox="0 0 96 40" aria-hidden="true"><line x1="0" y1="38" x2="96" y2="38" stroke="#C7C7CC" stroke-dasharray="2 3"/><polyline points="${pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4" fill="${color}" stroke="#fff" stroke-width="2"/></svg>`;
}
function trend(series) {
  const days = Object.keys(series || {}).sort();
  if (days.length < 4) return { word: 'Not enough data', dir: 0 };
  const a = avgRange(series, iso(addDays(new Date(), -7)), TODAY), b = avgRange(series, iso(addDays(new Date(), -21)), iso(addDays(new Date(), -8)));
  if (a == null || b == null) return { word: 'Not enough data', dir: 0 };
  const ch = (a - b) / (Math.abs(b) || 1);
  if (Math.abs(ch) < 0.03) return { word: '→ Stable', dir: 0 };
  return ch > 0 ? { word: '↑ Rising', dir: 1 } : { word: '↓ Falling', dir: -1 };
}
function viewHealth() {
  const M = metricsBy();
  const k = kcalToday();
  const rec = latest(M.recovery_pct), hrv = latest(M.hrv), rhr = latest(M.rhr), resp = latest(M.resp_rate), sl = latest(M.sleep_h);
  const wSeries = {}; (S.d.weights || []).forEach((w) => { wSeries[w.day] = Number(w.kg); });
  const wLatest = latest(wSeries);
  const steps = latest(M.steps);
  const t7 = iso(addDays(new Date(), -6)), p7a = iso(addDays(new Date(), -13)), p7b = iso(addDays(new Date(), -7));
  const alc = {}; (S.d.alcohol || []).forEach((a) => { alc[a.day] = a.had; });
  const freeIn = (from, to) => { const ds = Object.keys(alc).filter((d) => d >= from && d <= to); return ds.length ? ds.filter((d) => !alc[d]).length + '/' + ds.length : '—'; };
  const freeCount = (from, to) => Object.keys(alc).filter((d) => d >= from && d <= to && !alc[d]).length;
  const wow = (label, series, dec, unit, goodUp) => {
    const a = avgRange(series, t7, TODAY), b = avgRange(series, p7a, p7b);
    let delta = '';
    if (a != null && b != null) {
      const d = Number((a - b).toFixed(dec)); const good = goodUp ? d >= 0 : d <= 0;
      delta = `<span class="delta" style="background:${d === 0 ? '#E9E9EE;color:#48484A' : good ? '#E3F6E8;color:#1A7F37' : '#FDECEA;color:#C4291C'}">${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(d), dec)}</span>`;
    }
    return `<div><div class="muted small">${label}</div><b>${a == null ? '—' : num(a, dec) + (unit || '')}</b>${delta}</div>`;
  };
  const afNow = freeCount(t7, TODAY), afPrev = freeCount(p7a, p7b);
  const { morCell, gymCell, alcCell, gFirst } = habitFns();
  const now = new Date();
  const end = addDays(now, 6 - ((now.getDay() + 6) % 7));
  const WEEKS = 13;
  const start = addDays(end, -WEEKS * 7 + 1);
  const habit = (name, color, icon, cell, legend, subFn) => {
    const cells = []; let run = 0, best = 0, total = 0, known = 0;
    for (let i = 0; i < WEEKS * 7; i++) {
      const d = iso(addDays(start, i));
      if (d > TODAY) { cells.push('<i style="background:#F7F7FA"></i>'); continue; }
      const x = cell(d);
      if (x) known++;
      if (x && x.ok) { total++; run++; best = Math.max(best, run); } else if (d !== TODAY) run = 0;
      cells.push(`<i style="background:${x ? x.c : '#EFEFF4'};${d === TODAY ? 'box-shadow:inset 0 0 0 1.5px #1C1C1E' : ''}" title="${d}"></i>`);
    }
    return `<div class="card">
      <div class="row"><span class="lab" style="color:${color}">${icon}${name}</span><b style="font-size:22px">${subFn.big(total, known)}</b></div>
      <div class="muted small" style="margin-top:2px">${subFn.sub(run, best, total, known)}</div>
      <div style="display:flex;gap:6px;margin-top:12px"><div style="display:grid;grid-template-rows:repeat(7,16px);gap:4px;font-size:10px;line-height:16px;color:var(--ink2);width:12px"><span>M</span><span></span><span>W</span><span></span><span>F</span><span></span><span>S</span></div><div class="heat big">${cells.join('')}</div></div>
      <div class="legend" style="justify-content:flex-end;margin-top:10px">${legend.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>
    </div>`;
  };
  const habits = habit('Mornings', '#9A6400', ICON.sun, morCell, [['#EF9F27', 'Done'], ['#FAC775', 'Partly'], ['repeating-linear-gradient(135deg,#FAC775 0 3px,transparent 3px 6px)', 'Skipped'], ['#F6E7CF', 'Missed']],
      { big: (t) => t + `<span class="muted small"> ${t === 1 ? 'day' : 'days'}</span>`, sub: (r, b, t) => `${r}-day streak · best ${b} · ${t} done in ${WEEKS} weeks` })
    + habit('Gym', '#1F5FA0', ICON.gym, gymCell, [['#185FA5', 'Cardio + Alpha'], ['#378ADD', 'Workout'], ['#DCE8F5', 'No gym']],
      { big: (t) => t + `<span class="muted small"> ${t === 1 ? 'session' : 'sessions'}</span>`, sub: (r, b, t) => { const wk = gFirst ? Math.max(1, Math.ceil((parse(TODAY) - parse(gFirst)) / 864e5 / 7)) : 1; return `${t} ${t === 1 ? 'session' : 'sessions'} · ≈${(t / Math.min(wk, WEEKS)).toFixed(1)} per week`; } })
    + habit('Alcohol-free', 'var(--green)', ICON.glass, alcCell, [['#4CD964', 'Clean day'], ['#DDDDE3', 'Drank'], ['#EFEFF4', 'Not logged']],
      { big: (t, k) => (k ? Math.round(t / k * 100) : '—') + '<span class="muted small"> %</span>', sub: (r, b, t, k) => `${r}-day streak · best ${b} · ${t} clean of ${k} logged` });
  // alcohol vs next night
  const after = { y: { s: [], h: [] }, n: { s: [], h: [] } };
  Object.keys(alc).forEach((d) => { const nx = iso(addDays(parse(d), 1)); const g = alc[d] ? after.y : after.n; if (M.sleep_h && M.sleep_h[nx] != null) g.s.push(M.sleep_h[nx]); if (M.hrv && M.hrv[nx] != null) g.h.push(M.hrv[nx]); });
  const av = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const sN = av(after.n.s), sY = av(after.y.s), hN = av(after.n.h), hY = av(after.y.h);
  const enough = after.y.s.length >= 2 && after.n.s.length >= 2;
  const bar = (v, mx, col, label) => `<div class="cmp"><i style="width:${v == null ? 2 : Math.max(4, v / mx * 82)}%;background:${col}"></i><span>${label}</span></div>`;
  const markers = [
    { n: 'Weight', s: wSeries, v: wLatest.v == null ? '—' : num(wLatest.v, 1) + ' kg', c: '#3A3A3C', good: -1 },
    { n: 'HRV', s: M.hrv, v: hrv.v == null ? '—' : num(hrv.v) + ' ms', c: '#3A3A3C', good: 1 },
    { n: 'Resting HR', s: M.rhr, v: rhr.v == null ? '—' : num(rhr.v) + ' bpm', c: '#F5A623', good: -1 },
    { n: 'Sleep', s: M.sleep_h, v: fmtH(sl.v), c: '#5E5CE6', good: 1 },
    { n: 'Steps', s: M.steps, v: num(steps.v), c: '#34C759', good: 1 }
  ];
  return `<div class="pad">
    ${header('Health · Whoop · Apple Health', 'Kaloria', `<a class="rbtn" href="../kaloria/" aria-label="Open Kaloria">${ICON.ext}</a>`)}
    ${kcalCard()}
    <div class="card">
      <div class="lab" style="color:var(--amber);margin-bottom:10px">${ICON.heart}Recovery${rec.day && rec.day !== TODAY ? `<span class="muted small" style="font-weight:500">· ${fmtD(rec.day)}</span>` : ''}</div>
      <div class="ringrow">${ring((rec.v || 0) / 100, '#F5A623', rec.v == null ? '—' : num(rec.v) + '%', 'Whoop')}
        <div class="kv"><div><span>HRV</span><b>${hrv.v == null ? '—' : num(hrv.v)}</b></div><div><span>Resting HR</span><b>${rhr.v == null ? '—' : num(rhr.v)}</b></div><div><span>Breathing</span><b>${resp.v == null ? '—' : num(resp.v, 1)}</b></div><div><span>Sleep</span><b style="color:${sl.v != null && sl.v < 6 ? 'var(--red)' : 'var(--ink)'}">${fmtH(sl.v)}</b></div></div></div>
    </div>
    <div class="card">
      <div class="row" style="margin-bottom:12px"><span class="lab">Week over week</span><span class="muted small">last 7 days vs the 7 before</span></div>
      <div class="wow">
        ${wow('Weight, avg', wSeries, 1, '', false)}
        ${wow('Sleep, avg h', M.sleep_h, 1, '', true)}
        ${wow('HRV, ms', M.hrv, 0, '', true)}
        <div><div class="muted small">Alcohol-free</div><b>${freeIn(t7, TODAY)}</b>${afNow - afPrev ? `<span class="delta" style="background:${afNow > afPrev ? '#E3F6E8;color:#1A7F37' : '#FDECEA;color:#C4291C'}">${afNow > afPrev ? '+' : '−'}${Math.abs(afNow - afPrev)}</span>` : ''}</div>
      </div>
    </div>
    <h2 style="font-size:22px;padding:6px 4px 0">Biomarkers</h2>
    ${markers.map((m) => { const tr = trend(m.s); const tone = tr.dir === 0 ? '#48484A' : (tr.dir === m.good ? 'var(--green)' : 'var(--amber)'); return `<div class="bm"><div style="flex:1;min-width:0"><div class="n">${m.n}</div><div class="s"><span style="font-weight:600;color:${tone}">${tr.word}</span><span style="color:var(--ink3)"> · </span><b>${m.v}</b></div></div>${spark(m.s, m.c)}</div>`; }).join('')}
    <h2 style="font-size:22px;padding:6px 4px 0">Habits</h2>
    ${habits}
    <div class="card">
      <div class="lab" style="color:var(--blue)">${ICON.chart}Alcohol vs next night</div>
      ${enough ? `<div class="muted small" style="margin-top:12px">Sleep duration</div>${bar(sN, Math.max(sN || 0, sY || 0), '#34C759', fmtH(sN))}${bar(sY, Math.max(sN || 0, sY || 0), '#AEAEB2', fmtH(sY))}
        <div class="muted small" style="margin-top:12px">HRV, ms</div>${bar(hN, Math.max(hN || 0, hY || 0), '#34C759', num(hN))}${bar(hY, Math.max(hN || 0, hY || 0), '#AEAEB2', num(hY))}
        <p class="small" style="margin-top:12px;color:#3A3A3C"><b>Green</b> — after alcohol-free days, <b>grey</b> — after drinking.</p>`
      : `<p class="muted" style="margin-top:10px;font-size:15px;line-height:20px">Needs at least 2 drinking and 2 clean days with sleep data the night after. Keep logging alcohol in Kaloria.</p>`}
    </div>
  </div>`;
}

function habitFns() {
  const alc = {}; (S.d.alcohol || []).forEach((x) => { alc[x.day] = x.had; });
  const mlog = ((S.d.morning || {}).log) || {};
  const glog = (((S.d.morning || {}).gym || {}).log) || {};
  const planIds = (d) => Object.keys((d && d.plan) || {});
  const mFirst = Object.keys(mlog).sort()[0], gFirst = Object.keys(glog).sort()[0];
  const morCell = (k) => { const d = mlog[k]; const ids = planIds(d);
    if (d && ids.length && ids.every((id) => d.res && (d.res[id] === 'ok' || d.res[id] === 'fail'))) return { c: '#EF9F27', ok: 1 };
    if (d && ids.length && ids.every((id) => d.res && d.res[id] === 'skip')) return { c: 'repeating-linear-gradient(135deg,#FAC775 0 3px,transparent 3px 6px)' };
    if (d && ids.some((id) => d.res && d.res[id] === 'ok')) return { c: '#FAC775' };
    return mFirst && k >= mFirst && k < TODAY ? { c: '#F6E7CF' } : null; };
  const gymCell = (k) => { const d = glog[k]; const c = d && Object.values(d.cardio || {}).some((x) => x && x.min > 0); const al = d && (d.alpha || []).some((x) => x && x.reps > 0);
    if (c && al) return { c: '#185FA5', ok: 1 }; if (c || al) return { c: '#378ADD', ok: 1 };
    return gFirst && k >= gFirst && k < TODAY ? { c: '#DCE8F5' } : null; };
  const alcCell = (k) => (k in alc ? (alc[k] ? { c: '#DDDDE3' } : { c: '#4CD964', ok: 1 }) : null);
  return { morCell, gymCell, alcCell, gFirst };
}

function personColors() { const pc = {}; (S.d.people || []).forEach((p, i) => { pc[p.id] = PERSON_COLORS[i % PERSON_COLORS.length]; }); return pc; }
function agendaOn(d) {
  const pc = personColors(), people = S.d.people || [];
  const school = Array.isArray(S.d.priv.school) ? S.d.priv.school : [];
  const trips = Array.isArray(S.d.priv.trips) ? S.d.priv.trips : [];
  const out = [];
  if (LV_HOLIDAYS[d]) out.push({ t: LV_HOLIDAYS[d], s: 'Public holiday in Latvia', c: '#FF3B30', time: '', kind: 'hol' });
  (S.d.events || []).forEach((e) => {
    if (d < e.from_date || d > e.to_date) return;
    const p = people.find((x) => x.id === e.who);
    const multi = e.from_date !== e.to_date;
    out.push({ t: e.title, s: (p ? p.name : 'Family') + (multi ? ' · ' + fmtD(e.from_date) + '–' + fmtD(e.to_date) : ''), c: pc[e.who] || '#8E8E93', time: e.at_time ? e.at_time.slice(0, 5) : '', kind: 'ev' });
  });
  trips.forEach((t) => {
    const a0 = t.arrive || t.start;
    if (t.opt || d < a0 || d > t.end) return;
    out.push({ t: (t.city ? t.city + ' · ' : '') + t.name, s: d === a0 ? 'Travel day' : d === t.end ? 'Last day, flying home' : 'Trip', c: '#0A84FF', time: '', kind: 'trip' });
  });
  school.forEach((r) => { if (d >= r[0] && d <= r[1]) out.push({ t: r[2] || 'No school', s: 'School' + (r[0] !== r[1] ? ' · until ' + fmtD(r[1]) : ''), c: '#34C759', time: '', kind: 'school', start: r[0] }); });
  return out.sort((x, y) => (x.time || '99') < (y.time || '99') ? -1 : 1);
}
const evRow = (e) => `<div class="evc"><i style="background:${e.c}"></i><div class="tx"><b>${esc(e.t)}</b><span>${esc(e.s)}</span></div>${e.time ? `<span class="tm">${e.time}</span>` : ''}</div>`;
function viewToday() {
  const td = tasksFor(TODAY), tm = tasksFor(TOM);
  const boards = ((S.d.boards && S.d.boards.boards) || []).filter((b) => b.type === 'tasks');
  const week = [];
  for (let i = 0; i < 7; i++) {
    const dt = addDays(new Date(), i), d = iso(dt), ag = agendaOn(d);
    const noSchool = ag.some((x) => x.kind === 'school');
    week.push(`<div class="wd ${i === 0 ? 'today' : ''} ${LV_HOLIDAYS[d] ? 'hol' : ''} ${noSchool ? 'br' : ''}"><small>${DOW3[dt.getDay()].slice(0, 2)}</small><b>${dt.getDate()}</b><span class="dots">${ag.filter((x) => x.kind !== 'school').slice(0, 3).map((x) => `<i style="background:${x.c}"></i>`).join('')}</span></div>`);
  }
  const later = [];
  for (let i = 2; i < 8; i++) {
    const d = iso(addDays(new Date(), i));
    agendaOn(d).forEach((x) => { if (x.kind === 'school' && x.start !== d) return; if (later.some((y) => y.t === x.t && y.kind !== 'hol')) return; later.push(Object.assign({ d }, x)); });
  }
  const col = (name, list, ag) => `<div class="col"><div class="colh"><b>${name}</b><span class="muted small" style="font-weight:600">${list.length} task${list.length === 1 ? '' : 's'}${ag.length ? ' · ' + ag.length + ' event' + (ag.length === 1 ? '' : 's') : ''}</span></div>
    ${ag.length ? `<div class="evs">${ag.map(evRow).join('')}</div>` : ''}
    ${list.length ? list.map(taskCard).join('') : '<div class="empty">No tasks.</div>'}</div>`;
  return `<div class="pad">
    ${header('Tasks + family calendar', 'Today', `<a class="rbtn" href="../" aria-label="Open Task Boards">${ICON.ext}</a>`)}
    <button class="card weekstrip" data-tab="cal" aria-label="Open the family calendar">${week.join('')}</button>
    ${col('Today', td, agendaOn(TODAY))}
    ${col('Tomorrow', tm, agendaOn(TOM))}
    ${later.length ? `<div class="card list"><div class="lab" style="margin-bottom:2px">Later this week</div>${later.slice(0, 6).map((e) => `<div class="ev"><i style="background:${e.c}"></i><div style="flex:1;min-width:0"><div class="t">${esc(e.t)}</div><div class="muted small">${esc(e.s)}</div></div><span class="muted small">${DOW3[parse(e.d).getDay()].slice(0, 3)} ${parse(e.d).getDate()}</span></div>`).join('')}</div>` : ''}
    <div class="legend">${boards.map((b) => `<span><i style="background:${BOARD_COLORS[b.color] || '#8E8E93'}"></i>${esc(b.title || b.name)}</span>`).join('')}</div>
  </div>`;
}
function kcalCard() {
  const k = kcalToday();
  return `<div class="card">
      <a href="../kaloria/" class="lab" style="color:var(--green);margin-bottom:10px">${ICON.fork}Calories today</a>
      <div class="ringrow">${ring(k.budget ? k.eaten / k.budget : 0, 'url(#kg)', num(k.left), k.left >= 0 ? 'kcal left' : 'kcal over', true)}
        <div class="kv"><div><span>Limit</span><b>${num(k.limit)}</b></div><div><span>Eaten</span><b style="color:var(--orange)">${num(k.eaten)}</b></div><div><span>Activity</span><b style="color:var(--green)">+${num(k.active)}</b></div><div><span>Budget</span><b>${num(k.budget)}</b></div></div></div>
    </div>`;
}
function viewKcal() {
  const M = metricsBy();
  const rec = latest(M.recovery_pct), sl = latest(M.sleep_h), hrv = latest(M.hrv);
  const MEALS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snacks']];
  const byMeal = {}; S.d.entries.filter((e) => e.day === TODAY).forEach((e) => { byMeal[e.meal] = (byMeal[e.meal] || 0) + Number(e.kcal || 0); });
  const { morCell, gymCell, alcCell } = habitFns();
  const days = Array.from({ length: 7 }, (_, i) => iso(addDays(new Date(), i - 6)));
  const hrow = (name, fn) => { const cells = days.map(fn); const n = cells.filter((x) => x && x.ok).length;
    return `<span class="hn">${name}</span>${cells.map((x, i) => `<i style="background:${x ? x.c : '#EFEFF4'};${days[i] === TODAY ? 'box-shadow:inset 0 0 0 1.5px #1C1C1E' : ''}"></i>`).join('')}<b>${n}</b>`; };
  return `<div class="pad">
    ${header('Calories · recovery · habits', 'Kaloria', `<a class="rbtn" href="../kaloria/" aria-label="Open Kaloria">${ICON.ext}</a>`)}
    ${kcalCard()}
    <div class="card list">
      <div class="row" style="margin-bottom:2px"><span class="lab">Meals</span><a href="../kaloria/" class="small" style="color:var(--blue);font-weight:600">Log food</a></div>
      ${MEALS.map(([id, l]) => `<div class="it mealrow"><div class="tx"><div class="t">${l}</div></div><span style="font-size:16px;font-weight:600;${byMeal[id] ? '' : 'color:var(--ink3);font-weight:500'}">${byMeal[id] ? num(byMeal[id]) + ' kcal' : 'Not logged'}</span></div>`).join('')}
    </div>
    <div class="trio">
      <div><span class="muted small">Recovery</span><b style="color:${rec.v == null ? 'var(--ink)' : rec.v < 34 ? 'var(--red)' : rec.v < 67 ? 'var(--amber)' : 'var(--green)'}">${rec.v == null ? '—' : num(rec.v) + '%'}</b></div>
      <div><span class="muted small">Sleep</span><b style="color:${sl.v != null && sl.v < 6 ? 'var(--red)' : 'var(--ink)'}">${fmtH(sl.v)}</b></div>
      <div><span class="muted small">HRV</span><b>${hrv.v == null ? '—' : num(hrv.v)}</b></div>
    </div>
    <div class="card">
      <div class="row" style="margin-bottom:10px"><span class="lab">Last 7 days</span><span class="muted small">${days.map((d) => DOW3[parse(d).getDay()][0]).join(' ')}</span></div>
      <div class="h7">${hrow('Mornings', morCell)}${hrow('Gym', gymCell)}${hrow('Alcohol-free', alcCell)}</div>
    </div>
    <button class="card morebtn" data-tab="health">Full health dashboard<span>›</span></button>
  </div>`;
}

/* ---------- calendar ---------- */
const LV_HOLIDAYS = {
  '2026-01-01': 'New Year', '2026-04-03': 'Good Friday', '2026-04-05': 'Easter', '2026-04-06': 'Easter Monday', '2026-05-01': 'Labour Day', '2026-05-04': 'Restoration of Independence', '2026-06-23': 'Līgo', '2026-06-24': 'Jāņi', '2026-11-18': 'Proclamation Day', '2026-12-24': 'Christmas Eve', '2026-12-25': 'Christmas', '2026-12-26': 'Second Christmas Day', '2026-12-31': 'New Year’s Eve',
  '2027-01-01': 'New Year', '2027-03-26': 'Good Friday', '2027-03-28': 'Easter', '2027-03-29': 'Easter Monday', '2027-05-01': 'Labour Day', '2027-05-04': 'Restoration of Independence', '2027-06-23': 'Līgo', '2027-06-24': 'Jāņi', '2027-11-18': 'Proclamation Day', '2027-12-24': 'Christmas Eve', '2027-12-25': 'Christmas', '2027-12-26': 'Second Christmas Day', '2027-12-31': 'New Year’s Eve'
};
function viewCalendar() {
  const now = new Date();
  if (!S.calMonth) S.calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const m0 = S.calMonth;
  const people = S.d.people || [];
  const linked = people.length > 0;
  const pc = {}; people.forEach((p, i) => { pc[p.id] = PERSON_COLORS[i % PERSON_COLORS.length]; });
  const school = Array.isArray(S.d.priv.school) ? S.d.priv.school : [];
  const trips = Array.isArray(S.d.priv.trips) ? S.d.priv.trips : [];
  const evs = (S.d.events || []).filter((e) => S.calWho === 'all' || e.who === S.calWho || (e.members || []).includes(S.calWho));
  const inBreak = (d) => school.some((r) => d >= r[0] && d <= r[1] && /каникул|break|holiday/i.test(r[2] || ''));
  const noSchool = (d) => school.some((r) => d >= r[0] && d <= r[1]);
  const startGrid = addDays(m0, -((m0.getDay() + 6) % 7));
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const dt = addDays(startGrid, i); const d = iso(dt);
    if (i >= 35 && dt.getMonth() !== m0.getMonth()) break;
    const out = dt.getMonth() !== m0.getMonth();
    const br = noSchool(d);
    const col = i % 7;
    const prevBr = col > 0 && noSchool(iso(addDays(dt, -1)));
    const nextBr = col < 6 && noSchool(iso(addDays(dt, 1)));
    const dots = evs.filter((e) => d >= e.from_date && d <= e.to_date).slice(0, 3).map((e) => pc[e.who] || '#8E8E93');
    if (trips.some((t) => d >= (t.arrive || t.start) && d <= t.end && !t.opt)) dots.push('#0A84FF');
    cells.push(`<div class="dc ${out ? 'out' : ''} ${LV_HOLIDAYS[d] ? 'hol' : ''} ${d === TODAY ? 'today' : ''} ${br ? 'br' : ''} ${br && !prevBr ? 'bs' : ''} ${br && !nextBr ? 'be' : ''}"><span class="dn">${dt.getDate()}</span><span class="dots">${dots.slice(0, 3).map((c) => `<i style="background:${c}"></i>`).join('')}</span></div>`);
  }
  const horizon = iso(addDays(now, 60));
  const up = [];
  Object.entries(LV_HOLIDAYS).forEach(([d, n]) => { if (d >= TODAY && d <= horizon) up.push({ d, t: n, s: 'Public holiday in Latvia', c: '#FF3B30' }); });
  (S.d.events || []).forEach((e) => { if (e.to_date >= TODAY && e.from_date <= horizon) { const p = people.find((x) => x.id === e.who); up.push({ d: e.from_date, t: e.title, s: (p ? p.name : '') + (e.from_date !== e.to_date ? ' · ' + fmtD(e.from_date) + '–' + fmtD(e.to_date) : '') + (e.at_time ? ' · ' + e.at_time.slice(0, 5) : ''), c: pc[e.who] || '#8E8E93' }); } });
  school.forEach((r) => { if (r[1] >= TODAY && r[0] <= horizon) up.push({ d: r[0], t: r[2] || 'No school', s: 'School' + (r[0] !== r[1] ? ' · ' + fmtD(r[0]) + '–' + fmtD(r[1]) : ''), c: '#34C759' }); });
  trips.forEach((t) => { if (t.end >= TODAY && (t.arrive || t.start) <= horizon) up.push({ d: t.arrive || t.start, t: (t.city ? t.city + ' · ' : '') + t.name, s: fmtD(t.start) + '–' + fmtD(t.end) + (t.opt ? ' · tentative' : ''), c: '#0A84FF' }); });
  up.sort((a, b) => (a.d < b.d ? -1 : 1));
  return `<div class="pad">
    ${header('Family calendar · ' + m0.getFullYear(), MONTHS[m0.getMonth()], `<div style="display:flex;gap:8px;margin-bottom:2px"><button class="rbtn sm" data-cal="-1" aria-label="Previous month">${ICON.prev}</button><button class="rbtn sm" data-cal="1" aria-label="Next month">${ICON.next}</button></div>`)}
    ${linked ? `<div class="chips"><button class="pchip ${S.calWho === 'all' ? 'on' : ''}" data-who="all">All</button>${people.map((p) => `<button class="pchip ${S.calWho === p.id ? 'on' : ''}" data-who="${p.id}"><i style="background:${pc[p.id]}"></i>${esc(p.name)}</button>`).join('')}</div>`
      : `<div class="note" style="margin:0">Family events didn’t load. Pull to refresh or sign out and back in.</div>`}
    <div class="card" style="padding:14px 10px 10px">
      <div class="wk"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span style="color:var(--red)">Sat</span><span style="color:var(--red)">Sun</span></div>
      <div class="grid">${cells.join('')}</div>
      <div class="legend" style="margin-top:10px"><span><i style="background:#D8F3DF"></i>No school</span><span><i style="border:1.5px solid var(--red);border-radius:50%"></i>LV holiday</span>${trips.length ? '<span><i style="background:#0A84FF;border-radius:50%"></i>Trip</span>' : ''}</div>
    </div>
    <div class="card list">
      <div class="lab" style="margin-bottom:2px">Coming up</div>
      ${up.length ? up.slice(0, 8).map((e) => `<div class="ev"><i style="background:${e.c}"></i><div style="flex:1;min-width:0"><div class="t">${esc(e.t)}</div><div class="muted small">${esc(e.s)}</div></div><span class="muted small">${fmtD(e.d)}</span></div>`).join('') : '<div class="empty">Nothing in the next 60 days.</div>'}
    </div>
  </div>`;
}

function viewMore() {
  const tasksLeft = S.d ? tasksFor(TODAY).length : 0;
  const ed = S.d ? (S.d.edItems || [])
    .filter((i) => i.fmt !== 'task' && stageOf(i) > 0 && stageOf(i) < 5).length : 0;
  return `<div class="grab"></div>
    <div class="row" style="margin-top:14px"><h2 style="font-size:24px">More apps</h2><button class="rbtn sm" data-act="close" aria-label="Close" style="width:36px;height:36px"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3A3A3C" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="apps">
      <a class="app" href="../editorix/"><span class="ic" style="background:#AF52DE"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></span><b>Editorix</b><small>${ed} in progress</small></a>
      <a class="app" href="../kaloria/"><span class="ic" style="background:#111"><svg width="34" height="34" viewBox="0 0 44 44" aria-hidden="true"><defs><linearGradient id="kg3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0A84FF"/><stop offset="1" stop-color="#30D5C8"/></linearGradient></defs><circle cx="22" cy="22" r="14" fill="none" stroke="url(#kg3)" stroke-width="4"/><text x="22" y="27.5" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="-apple-system,sans-serif">K</text></svg></span><b>Kaloria</b><small>${num(kcalToday().left)} kcal left</small></a>
      <a class="app" href="../"><span class="ic" style="background:#007AFF"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="4" width="7" height="16" rx="2"/><rect x="13.5" y="4" width="7" height="10" rx="2"/></svg></span><b>Task Boards</b><small>${tasksLeft} due today</small></a>
      <div class="app soon"><span class="ic" style="background:#1C1C1E"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3z"/></svg></span><b>Prompter</b><small>Coming soon</small></div>
    </div>
    <div class="grp">
      <button data-act="refresh">${ICON.refresh}<span style="flex:1">Refresh data</span><span class="muted small">${S.loadedAt ? 'updated ' + new Date(S.loadedAt).toTimeString().slice(0, 5) : ''}</span></button>
      ${DEMO ? '<a href="./">Leave demo mode</a>' : `<button data-act="signout"><span style="flex:1;color:var(--red)">Sign out</span><span class="muted small">${esc(S.user && S.user.email)}</span></button>`}
    </div>
    <p class="muted small" style="text-align:center;margin-top:14px">My Day ${VERSION}</p>`;
}

/* ---------- auth ---------- */
function authView() {
  return `<form class="auth" id="auth">
    <h1 class="ttl">My Day</h1>
    <p class="muted" style="font-size:17px;line-height:23px;margin-bottom:8px">Sign in with the same account you use in Task Boards and Kaloria.</p>
    <input type="email" id="em" placeholder="Email" autocomplete="username" required>
    <input type="password" id="pw" placeholder="Password" autocomplete="current-password" required>
    <button class="btn" type="submit">Sign in</button>
    <p class="err" id="aerr"></p>
    <a href="?demo" class="muted small" style="text-align:center;margin-top:8px">Look around in demo mode</a>
  </form>`;
}
function bindAuth() {
  $('#auth').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!sb) { $('#aerr').textContent = 'Sync library failed to load — check your connection.'; return; }
    const btn = $('#auth .btn'); btn.classList.add('spin');
    const { data, error } = await sb.auth.signInWithPassword({ email: $('#em').value.trim(), password: $('#pw').value });
    btn.classList.remove('spin');
    if (error) { $('#aerr').textContent = error.message; return; }
    S.user = data.user; render(); load();
  });
}

/* ---------- events ---------- */
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-chk],[data-tab],[data-page],[data-act],[data-cal],[data-who],#scrim');
  if (!t) return;
  if (t.id === 'scrim') return closeSheet();
  if (t.dataset.chk) {
    const id = t.dataset.chk;
    const it = routine().find((i) => i.id === id);
    const cur = it ? it.st : 0;
    const next = (cur + 1) % 3;
    if (it && it.auto && next === 0) S.checks[id] = 0; else S.checks[id] = next;
    if (it && it.auto && S.checks[id] === 1) delete S.checks[id];
    if (navigator.vibrate) navigator.vibrate(8);
    saveChecks(); render(); return;
  }
  if (t.dataset.tab) {
    const tab = t.dataset.tab;
    if (tab === 'more') return openSheet();
    if (tab === 'tasks') return go('home', 1);
    if (tab === 'health' && !isDesk() && !t.classList.contains('morebtn') && !(S.tab === 'home' && S.page === 2)) return go('home', 2);
    if (tab === 'home') return go('home', 0);
    return go(tab, S.page);
  }
  if (t.dataset.page) return goPage(Number(t.dataset.page));
  if (t.dataset.cal) { S.calMonth = new Date(S.calMonth.getFullYear(), S.calMonth.getMonth() + Number(t.dataset.cal), 1); render(); return; }
  if (t.dataset.who) { S.calWho = t.dataset.who; render(); return; }
  if (t.dataset.act === 'refresh') { closeSheet(); toast('Refreshing…'); await load(); return; }
  if (t.dataset.act === 'close') return closeSheet();
  if (t.dataset.act === 'signout') { await sb.auth.signOut(); S.user = null; S.d = null; render(); }
});
function syncTabs() {
  document.querySelectorAll('.pdots button').forEach((b, i) => b.classList.toggle('on', i === S.page));
  document.querySelectorAll('.tabs button,.snav button').forEach((b) => b.classList.toggle('on', tabOn(b.dataset.tab)));
  const bot = $('.bottom'); if (bot) bot.classList.toggle('home', S.tab === 'home');
}
/* one motion for every switch: a horizontal slide, same duration and curve */
const DUR = 420, EASE = 'cubic-bezier(.32,.72,0,1)';
const easeFn = (t) => { // matches cubic-bezier(.32,.72,0,1) closely
  const cx = 3 * .32, bx = 3 * (0 - .32) - cx, ax = 1 - cx - bx, cy = 3 * .72, by = 3 * (1 - .72) - cy, ay = 1 - cy - by;
  let x = t; for (let i = 0; i < 6; i++) { const f = ((ax * x + bx) * x + cx) * x - t, d = (3 * ax * x + 2 * bx) * x + cx; if (Math.abs(d) < 1e-6) break; x -= f / d; }
  return ((ay * x + by) * x + cy) * x;
};
const POS = (tab, page) => (tab === 'home' ? [0, 1, 2][page] || 0 : { health: 2.5, cal: 3 }[tab]);
let busy = false;
function slidePager(p, instant) {
  const pager = $('#pager'); if (!pager) return;
  const to = pager.clientWidth * p, from = pager.scrollLeft;
  if (instant || isDesk() || Math.abs(to - from) < 2) { pager.scrollLeft = to; return; }
  pager.dataset.anim = '1'; pager.style.scrollSnapType = 'none';
  const t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / DUR);
    pager.scrollLeft = from + (to - from) * easeFn(t);
    if (t < 1) requestAnimationFrame(step); else { pager.style.scrollSnapType = ''; delete pager.dataset.anim; }
  };
  requestAnimationFrame(step);
}
function go(tab, page = 0) {
  if (busy) return;
  const prevTab = S.tab, prevPos = POS(S.tab, S.page);
  S.page = tab === 'home' ? page : S.page;
  if (tab === prevTab) {
    if (tab === 'home') { slidePager(page); syncTabs(); if (isDesk()) flashCol(page); }
    return;
  }
  const from = document.getElementById('scr-' + prevTab), to = document.getElementById('scr-' + tab);
  S.tab = tab; syncTabs();
  if (!from || !to) { render(); return; }
  const dir = POS(tab, S.page) > prevPos ? 1 : -1;
  to.classList.add('on');
  if (tab === 'home') slidePager(page, true);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { from.classList.remove('on'); return; }
  busy = true;
  const o = { duration: DUR, easing: EASE };
  from.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-dir * 100}%)` }], o);
  const anim = to.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: 'translateX(0)' }], o);
  anim.onfinish = () => { from.classList.remove('on'); busy = false; if (isDesk() && tab === 'home') flashCol(page); };
}
function flashCol(p) {
  const el = document.getElementById('pg' + p); if (!el) return;
  el.animate([{ background: 'rgba(0,122,255,.06)' }, { background: 'transparent' }], { duration: 900, easing: 'ease-out' });
}
function goPage(p) { go('home', p); }
function openSheet() { $('#scrim').classList.add('on'); $('#sheet').classList.add('on'); }
function closeSheet() { const s = $('#sheet'); if (s) { s.classList.remove('on'); $('#scrim').classList.remove('on'); } }
document.addEventListener('input', (e) => { if (e.target.classList.contains('qai')) e.target.closest('.qa').classList.toggle('has', !!e.target.value.trim()); });
document.addEventListener('submit', async (e) => {
  const form = e.target.closest('.qa'); if (!form) return;
  e.preventDefault();
  const inp = form.querySelector('.qai'); const text = inp.value.trim(); if (!text) return;
  if (DEMO) { toast('Demo: would send “' + text + '” to Task Boards'); inp.value = ''; form.classList.remove('has'); return; }
  const { error } = await sb.from('task_inbox').insert({ user_id: S.user.id, text });
  if (error) { toast('Not sent: ' + error.message); return; }
  inp.value = ''; form.classList.remove('has'); inp.blur();
  toast('Sent to Task Boards — it lands there next time it opens');
});
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.user && Date.now() - S.loadedAt > 60000) load(); });

window.matchMedia('(min-width:1100px)').addEventListener('change', () => { if (S.d) render(); });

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
    people: [{ id: 'p1', name: 'Sergey' }, { id: 'p2', name: 'Anastasia' }, { id: 'p3', name: 'Stefy' }],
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
