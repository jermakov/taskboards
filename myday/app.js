/* My Day — hub for Kaloria, Task Boards, Editorix and the family calendar.
   Reads the shared "Family Cal" Supabase project. Writes only to myday_days, task_inbox, kaloria_morning, bm_sections and bm_links. */
'use strict';
const VERSION = '1.11.0';
const PREVIEW_LOOK = (() => { const k = new URLSearchParams(location.search).get('look'); return k || null; })();
const PAGE_OF = { home: 0, tasks: 1, health: 2, cal: 3, links: 4 };
const tabOn = (id) => id === 'health' ? S.tab === 'health' || (S.tab === 'home' && S.page === 2) : S.tab === 'home' && S.page === PAGE_OF[id];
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
/* Jermakov Stack glyphs (menu-glyphs/*.svg, final files from the icon package): one colour via currentColor */
const GSVG = {"home": "<circle cx=\"50\" cy=\"50\" r=\"29\" fill=\"none\" stroke=\"currentColor\" stroke-opacity=\"0.24\" stroke-width=\"13\"/><path d=\"M50.00 21.00 A29 29 0 1 1 24.89 35.50\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"13\" stroke-linecap=\"round\"/>", "health": "<circle cx=\"50\" cy=\"50\" r=\"30\" fill=\"none\" stroke=\"currentColor\" stroke-opacity=\"0.24\" stroke-width=\"14\"/><path d=\"M69.28 27.02 A30 30 0 1 0 69.28 72.98\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"14\" stroke-linecap=\"round\"/><circle cx=\"69.88\" cy=\"72.98\" r=\"7.4\" fill=\"currentColor\"/><text x=\"50\" y=\"61\" text-anchor=\"middle\" font-family=\"-apple-system, BlinkMacSystemFont, 'SF Pro Display', Inter, system-ui, sans-serif\" font-weight=\"800\" font-size=\"30\" fill=\"currentColor\">K</text>", "tasks": "<g transform=\"translate(0 6.6)\"><rect x=\"14.5\" y=\"18.5\" width=\"22\" height=\"48.8\" rx=\"6\" fill=\"currentColor\" fill-opacity=\"0.24\"/><rect x=\"17\" y=\"21\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\"/><rect x=\"17\" y=\"32.6\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\" fill-opacity=\"0.38\"/><rect x=\"17\" y=\"44.2\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\" fill-opacity=\"0.38\"/><rect x=\"17\" y=\"55.8\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\" fill-opacity=\"0.38\"/><rect x=\"39\" y=\"18.5\" width=\"22\" height=\"48.8\" rx=\"6\" fill=\"currentColor\" fill-opacity=\"0.24\"/><rect x=\"41.5\" y=\"21\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\"/><rect x=\"41.5\" y=\"32.6\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\" fill-opacity=\"0.38\"/><rect x=\"63.5\" y=\"18.5\" width=\"22\" height=\"48.8\" rx=\"6\" fill=\"currentColor\" fill-opacity=\"0.24\"/><rect x=\"66\" y=\"21\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\"/><rect x=\"66\" y=\"32.6\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\" fill-opacity=\"0.38\"/><rect x=\"66\" y=\"44.2\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\" fill-opacity=\"0.38\"/><rect x=\"41.5\" y=\"44.2\" width=\"17\" height=\"9\" rx=\"3.2\" fill=\"currentColor\"/></g>", "cal": "<rect x=\"15\" y=\"20.5\" width=\"48\" height=\"11\" rx=\"5.5\" fill=\"currentColor\"/><rect x=\"68\" y=\"20.5\" width=\"17\" height=\"11\" rx=\"5.5\" fill=\"currentColor\" fill-opacity=\"0.24\"/><rect x=\"15\" y=\"37\" width=\"18\" height=\"11\" rx=\"5.5\" fill=\"currentColor\" fill-opacity=\"0.24\"/><rect x=\"38\" y=\"37\" width=\"47\" height=\"11\" rx=\"5.5\" fill=\"currentColor\"/><rect x=\"15\" y=\"53.5\" width=\"37\" height=\"11\" rx=\"5.5\" fill=\"currentColor\"/><circle cx=\"66\" cy=\"59\" r=\"6\" fill=\"currentColor\"/><rect x=\"15\" y=\"70\" width=\"22\" height=\"11\" rx=\"5.5\" fill=\"currentColor\"/><rect x=\"42\" y=\"70\" width=\"43\" height=\"11\" rx=\"5.5\" fill=\"currentColor\" fill-opacity=\"0.24\"/>", "editorix": "<rect x=\"27\" y=\"24\" width=\"47\" height=\"13\" rx=\"6.5\" fill=\"currentColor\"/><rect x=\"27\" y=\"63\" width=\"47\" height=\"13\" rx=\"6.5\" fill=\"currentColor\"/><rect x=\"27\" y=\"24\" width=\"13\" height=\"52\" rx=\"6.5\" fill=\"currentColor\"/><path d=\"M50 42.5 L50 57.5 L63 50 Z\" fill=\"currentColor\" stroke=\"currentColor\" stroke-width=\"4\" stroke-linejoin=\"round\"/>", "prompter": "<rect x=\"36\" y=\"16\" width=\"28\" height=\"10\" rx=\"5\" fill=\"currentColor\" fill-opacity=\"0.24\"/><rect x=\"26\" y=\"30\" width=\"48\" height=\"10\" rx=\"5\" fill=\"currentColor\"/><rect x=\"23\" y=\"44\" width=\"54\" height=\"12\" rx=\"6\" fill=\"currentColor\"/><rect x=\"28\" y=\"60\" width=\"44\" height=\"10\" rx=\"5\" fill=\"currentColor\"/><rect x=\"38\" y=\"74\" width=\"24\" height=\"10\" rx=\"5\" fill=\"currentColor\" fill-opacity=\"0.24\"/><path d=\"M13 45 L19 50 L13 55 Z\" fill=\"currentColor\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M87 45 L81 50 L87 55 Z\" fill=\"currentColor\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linejoin=\"round\"/>", "lines": "<g fill=\"currentColor\" fill-opacity=\"0.24\"><circle cx=\"22\" cy=\"22\" r=\"4.2\"/><circle cx=\"36\" cy=\"22\" r=\"4.2\"/><circle cx=\"50\" cy=\"22\" r=\"4.2\"/><circle cx=\"64\" cy=\"22\" r=\"4.2\"/><circle cx=\"22\" cy=\"36\" r=\"4.2\"/><circle cx=\"36\" cy=\"36\" r=\"4.2\"/><circle cx=\"50\" cy=\"36\" r=\"4.2\"/><circle cx=\"78\" cy=\"36\" r=\"4.2\"/><circle cx=\"22\" cy=\"50\" r=\"4.2\"/><circle cx=\"36\" cy=\"50\" r=\"4.2\"/><circle cx=\"64\" cy=\"50\" r=\"4.2\"/><circle cx=\"78\" cy=\"50\" r=\"4.2\"/><circle cx=\"22\" cy=\"64\" r=\"4.2\"/><circle cx=\"50\" cy=\"64\" r=\"4.2\"/><circle cx=\"64\" cy=\"64\" r=\"4.2\"/><circle cx=\"78\" cy=\"64\" r=\"4.2\"/><circle cx=\"36\" cy=\"78\" r=\"4.2\"/><circle cx=\"50\" cy=\"78\" r=\"4.2\"/><circle cx=\"64\" cy=\"78\" r=\"4.2\"/><circle cx=\"78\" cy=\"78\" r=\"4.2\"/></g><circle cx=\"22\" cy=\"78\" r=\"8.6\" fill=\"currentColor\"/><circle cx=\"36\" cy=\"64\" r=\"8.6\" fill=\"currentColor\"/><circle cx=\"50\" cy=\"50\" r=\"8.6\" fill=\"currentColor\"/><circle cx=\"64\" cy=\"36\" r=\"8.6\" fill=\"currentColor\"/><circle cx=\"78\" cy=\"22\" r=\"8.6\" fill=\"currentColor\"/>"};
const gsvg = (k) => (s = 26) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true">${GSVG[k]}</svg>`;
const GLYPH = {
  bookmarks: (s) => BM_GLYPH(s),
  home: gsvg('home'), health: gsvg('health'), tasks: gsvg('tasks'), cal: gsvg('cal'), editorix: gsvg('editorix'), prompter: gsvg('prompter'), lines: gsvg('lines'),
  more: (s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true" fill="currentColor"><rect x="12" y="12" width="32" height="32" rx="10"/><rect x="56" y="12" width="32" height="32" rx="10" opacity=".32"/><rect x="12" y="56" width="32" height="32" rx="10" opacity=".32"/><rect x="56" y="56" width="32" height="32" rx="10" opacity=".32"/></svg>`,
};
/* app colours — active tab, page header, sidebar (light theme) */
const APP_COLOR = { links: '#5856D6', bookmarks: '#5856D6', home: '#1C1C1E', health: '#0E96AA', tasks: '#3D6BFF', cal: '#D93A6C', editorix: '#D46A00', prompter: '#7C4DFF', lines: '#2FC46A' };
/* bright variants for glyphs on the graphite tile (#2F4459) */
const APP_BRIGHT = { tasks: '#5C9BFF', editorix: '#FFB02E', prompter: '#B57BFF', cal: '#FF6F8A', lines: '#8EE35F' };
const MYDAY_ICON = (s = 84, cls = '') => `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#2F4459"/><circle cx="50" cy="50" r="29" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="13"/><circle cx="50.00" cy="21.00" r="6.5" fill="#22D3A6"/><g fill="none" stroke-width="13"><path d="M50.00 21.00 A29 29 0 0 1 52.43 21.10" stroke="#23D2A8"/><path d="M52.02 21.07 A29 29 0 0 1 54.44 21.34" stroke="#25CFAB"/><path d="M54.04 21.28 A29 29 0 0 1 56.42 21.72" stroke="#26CCAF"/><path d="M56.03 21.63 A29 29 0 0 1 58.38 22.24" stroke="#28C9B2"/><path d="M57.99 22.12 A29 29 0 0 1 60.30 22.89" stroke="#2AC6B6"/><path d="M59.92 22.75 A29 29 0 0 1 62.16 23.67" stroke="#2CC3BA"/><path d="M61.80 23.51 A29 29 0 0 1 63.97 24.59" stroke="#2EC0BD"/><path d="M63.61 24.39 A29 29 0 0 1 65.71 25.62" stroke="#30BDC1"/><path d="M65.37 25.41 A29 29 0 0 1 67.37 26.78" stroke="#31BBC4"/><path d="M67.05 26.54 A29 29 0 0 1 68.95 28.05" stroke="#33B8C8"/><path d="M68.64 27.78 A29 29 0 0 1 70.43 29.42" stroke="#35B5CB"/><path d="M70.15 29.14 A29 29 0 0 1 71.82 30.90" stroke="#37B2CF"/><path d="M71.55 30.60 A29 29 0 0 1 73.10 32.47" stroke="#38AFD2"/><path d="M72.85 32.15 A29 29 0 0 1 74.27 34.12" stroke="#3AACD6"/><path d="M74.04 33.78 A29 29 0 0 1 75.31 35.85" stroke="#3CA9DA"/><path d="M75.11 35.50 A29 29 0 0 1 76.24 37.65" stroke="#3EA6DD"/><path d="M76.07 37.29 A29 29 0 0 1 77.04 39.51" stroke="#40A3E1"/><path d="M76.89 39.14 A29 29 0 0 1 77.70 41.42" stroke="#42A1E4"/><path d="M77.58 41.04 A29 29 0 0 1 78.23 43.38" stroke="#439EE8"/><path d="M78.14 42.98 A29 29 0 0 1 78.63 45.36" stroke="#459BEB"/><path d="M78.56 44.96 A29 29 0 0 1 78.88 47.37" stroke="#4798EF"/><path d="M78.84 46.97 A29 29 0 0 1 78.99 49.39" stroke="#4995F3"/><path d="M78.98 48.99 A29 29 0 0 1 78.97 51.42" stroke="#4A92F6"/><path d="M78.98 51.01 A29 29 0 0 1 78.80 53.43" stroke="#4C8FFA"/><path d="M78.84 53.03 A29 29 0 0 1 78.49 55.43" stroke="#4E8CFD"/><path d="M78.56 55.04 A29 29 0 0 1 78.04 57.41" stroke="#538AFC"/><path d="M78.14 57.02 A29 29 0 0 1 77.45 59.35" stroke="#5A89F7"/><path d="M77.58 58.96 A29 29 0 0 1 76.73 61.24" stroke="#6188F2"/><path d="M76.89 60.86 A29 29 0 0 1 75.88 63.08" stroke="#6887ED"/><path d="M76.07 62.71 A29 29 0 0 1 74.91 64.85" stroke="#6F86E8"/><path d="M75.11 64.50 A29 29 0 0 1 73.81 66.55" stroke="#7685E2"/><path d="M74.04 66.22 A29 29 0 0 1 72.60 68.17" stroke="#7D84DD"/><path d="M72.85 67.85 A29 29 0 0 1 71.28 69.70" stroke="#8483D8"/><path d="M71.55 69.40 A29 29 0 0 1 69.85 71.14" stroke="#8B81D3"/><path d="M70.15 70.86 A29 29 0 0 1 68.33 72.47" stroke="#9280CE"/><path d="M68.64 72.22 A29 29 0 0 1 66.72 73.70" stroke="#997FC8"/><path d="M67.05 73.46 A29 29 0 0 1 65.02 74.81" stroke="#A07EC3"/><path d="M65.37 74.59 A29 29 0 0 1 63.26 75.79" stroke="#A77DBE"/><path d="M63.61 75.61 A29 29 0 0 1 61.42 76.65" stroke="#AE7CB9"/><path d="M61.80 76.49 A29 29 0 0 1 59.54 77.39" stroke="#B57BB4"/><path d="M59.92 77.25 A29 29 0 0 1 57.60 77.99" stroke="#BC7AAE"/><path d="M57.99 77.88 A29 29 0 0 1 55.63 78.45" stroke="#C379A9"/><path d="M56.03 78.37 A29 29 0 0 1 53.63 78.77" stroke="#CA77A4"/><path d="M54.04 78.72 A29 29 0 0 1 51.62 78.95" stroke="#D1769F"/><path d="M52.02 78.93 A29 29 0 0 1 49.60 79.00" stroke="#D8759A"/><path d="M50.00 79.00 A29 29 0 0 1 47.57 78.90" stroke="#DF7494"/><path d="M47.98 78.93 A29 29 0 0 1 45.56 78.66" stroke="#E6738F"/><path d="M45.96 78.72 A29 29 0 0 1 43.58 78.28" stroke="#ED728A"/><path d="M43.97 78.37 A29 29 0 0 1 41.62 77.76" stroke="#F47185"/><path d="M42.01 77.88 A29 29 0 0 1 39.70 77.11" stroke="#FB7080"/><path d="M40.08 77.25 A29 29 0 0 1 37.84 76.33" stroke="#FF707B"/><path d="M38.20 76.49 A29 29 0 0 1 36.03 75.41" stroke="#FF7378"/><path d="M36.39 75.61 A29 29 0 0 1 34.29 74.38" stroke="#FF7575"/><path d="M34.63 74.59 A29 29 0 0 1 32.63 73.22" stroke="#FF7872"/><path d="M32.95 73.46 A29 29 0 0 1 31.05 71.95" stroke="#FF7B6F"/><path d="M31.36 72.22 A29 29 0 0 1 29.57 70.58" stroke="#FF7D6C"/><path d="M29.85 70.86 A29 29 0 0 1 28.18 69.10" stroke="#FF8068"/><path d="M28.45 69.40 A29 29 0 0 1 26.90 67.53" stroke="#FF8365"/><path d="M27.15 67.85 A29 29 0 0 1 25.73 65.88" stroke="#FF8562"/><path d="M25.96 66.22 A29 29 0 0 1 24.69 64.15" stroke="#FF885F"/><path d="M24.89 64.50 A29 29 0 0 1 23.76 62.35" stroke="#FF8A5C"/><path d="M23.93 62.71 A29 29 0 0 1 22.96 60.49" stroke="#FF8D59"/><path d="M23.11 60.86 A29 29 0 0 1 22.30 58.58" stroke="#FF9056"/><path d="M22.42 58.96 A29 29 0 0 1 21.77 56.62" stroke="#FF9252"/><path d="M21.86 57.02 A29 29 0 0 1 21.37 54.64" stroke="#FF954F"/><path d="M21.44 55.04 A29 29 0 0 1 21.12 52.63" stroke="#FF974C"/><path d="M21.16 53.03 A29 29 0 0 1 21.01 50.61" stroke="#FF9A49"/><path d="M21.02 51.01 A29 29 0 0 1 21.03 48.58" stroke="#FF9C46"/><path d="M21.02 48.99 A29 29 0 0 1 21.20 46.57" stroke="#FF9F43"/><path d="M21.16 46.97 A29 29 0 0 1 21.51 44.57" stroke="#FFA23F"/><path d="M21.44 44.96 A29 29 0 0 1 21.96 42.59" stroke="#FFA43C"/><path d="M21.86 42.98 A29 29 0 0 1 22.55 40.65" stroke="#FFA739"/><path d="M22.42 41.04 A29 29 0 0 1 23.27 38.76" stroke="#FFAA36"/><path d="M23.11 39.14 A29 29 0 0 1 24.12 36.92" stroke="#FFAC33"/><path d="M23.93 37.29 A29 29 0 0 1 24.89 35.50" stroke="#FFAF30"/></g><circle cx="23.79" cy="38.01" r="6.9" fill="rgba(0,0,0,0.14)"/><circle cx="24.89" cy="35.50" r="6.9" fill="#FFD9A3"/></svg>`;
const APP_ICON = { health: '../kaloria/icons/icon.svg', tasks: '../apple-touch-icon.png', editorix: '../editorix/apple-touch-icon.png', prompter: '../suflyor/icon.svg', lines: '../lines/icon.svg' };
const appTile = (k, s = 52) => `<img src="${APP_ICON[k]}" width="${s}" height="${s}" alt="" onerror="this.outerHTML='<span class=&quot;gtile&quot; style=&quot;width:${s}px;height:${s}px;color:${APP_BRIGHT[k] || '#22D3E0'}&quot;>'+GLYPH['${k}'](${Math.round(s * .86)})+'</span>'">`;
const APP_LOGO = { links: () => BM_GLYPH(26), home: () => GLYPH.home(26), health: () => GLYPH.health(26), tasks: () => GLYPH.tasks(26), cal: () => GLYPH.cal(26), more: () => GLYPH.more(24) };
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
    if (!DEMO && S.d.bm) S.bm = S.d.bm;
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
  const [boards, edItems, edMeta, kset, entries, activity, metrics, weights, alcohol, morning, myday, people, events, priv, bmS, bmL] = await Promise.all([
    q(sb.from('task_boards').select('data').maybeSingle()),
    q(sb.from('editorix_items').select('id,data')),
    q(sb.from('editorix_meta').select('series').maybeSingle()),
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
    q(sb.from('private_data').select('key,value')),
    q(sb.from('bm_sections').select('id,name,icon,pos').order('pos').order('created_at')),
    q(sb.from('bm_links').select('id,section_id,title,url,pos').order('pos').order('created_at'))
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
    people: people || [], events: events || [], priv: pv,
    bm: bmS ? bmS.map((s) => ({ id: s.id, name: s.name, icon: BM_ICON[s.icon] || bmSite(s.icon) ? s.icon : 'work', pos: s.pos, links: (bmL || []).filter((l) => l.section_id === s.id).map((l) => ({ id: l.id, t: l.title, u: l.url, pos: l.pos })) })) : null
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

/* Morning + gym live as per-day rows (kaloria_morning_days/_profile); apps use these RPCs with the old state shape */
const morningGet = () => sb.rpc('kaloria_morning_get').then((r) => ({ error: r.error, data: r.data && r.data.levels ? { state: r.data } : null }));
const morningPut = (state) => sb.rpc('kaloria_morning_put', { p_state: state });
/* ---------- Kaloria › Sport › Morning — same data and rules as Kaloria (kaloria_morning) ---------- */
const EX_BASE = [
  { id: 'tyson', perLeg: false, mult: 1, names: ['Tyson push-ups', 'Tyson with a pause at the bottom', 'Tyson with a clap'],
    tips: ['Classic: on your fists, body straight as a plank, fast tempo down and up. Sore wrists — do them on your palms.', 'Hold 1 second at the bottom, chest 2–3 cm from the floor.', 'Explosive push, clap, soft landing on bent arms.'] },
  { id: 'climber', perLeg: false, mult: 1, names: ['Mountain climbers', 'Cross-body climbers', 'Climbers with a push-up'],
    tips: ['Plank, hips down, knee to chest one at a time, steady tempo.', 'Pull the knee to the opposite elbow.', 'Every 4 steps — one push-up.'] },
  { id: 'squat', perLeg: false, mult: 1, names: ['Squats', 'Squats with a pause', 'Jump squats'],
    tips: ['Feet shoulder-width, weight on heels, straight back, thighs to parallel.', 'Pause 2 seconds at the bottom, no bounce.', 'From the squat — jump up, land back in the squat.'] },
  { id: 'burpee', perLeg: false, mult: 0.6, names: ['Burpees', 'Burpees with a push-up', 'Burpees with tuck jump'],
    tips: ['Squat, hands down, feet back to plank, back to squat, jump.', 'One full push-up in the plank.', 'At the top — jump pulling knees to chest.'] },
  { id: 'squatknee', perLeg: false, mult: 1, names: ['Squat + knee to elbow', 'Squat + knee to elbow, paused', 'Jump squat + knee to elbow'],
    tips: ['Hands behind head. Squat to parallel, rising lift the knee to the opposite elbow. Alternate sides, count the total.', 'Pause 2 seconds at the bottom, knee-elbow touch without jerking.', 'Small jump out of the squat, land and go straight to knee-elbow.'] },
  { id: 'kneeclap', perLeg: false, mult: 1, names: ['Knee raise with a clap', 'High knee with a clap', 'Fast knees with a clap'],
    tips: ['Standing, lift the knee to waist height and clap under it. Count the total, both legs together.', 'Knee above the waist, hold 1 second at the top.', 'Running-in-place tempo, clap under every knee.'] },
  { id: 'sidecrunch', perLeg: false, mult: 1, names: ['Side crunch: elbow to knee', 'Side crunch, paused', 'Side crunch on one leg'],
    tips: ['Hands behind head. Lift the knee sideways and lean into it, touch with the same-side elbow. Count the total, both sides together.', 'Hold the touch 2 seconds.', 'All reps on one side without putting the foot down.'] },
  { id: 'kneepush', perLeg: false, mult: 1, names: ['Knee against hands', 'Knee against hands, hold', 'Knee against hands, slow'],
    tips: ['Lift the knee, push it down with your palms while the knee resists. Count the total, both legs together.', 'Hold the pressure 3 seconds per rep.', 'Up and down 3 seconds each, hands pressing the whole time.'] },
  { id: 'lungeknee', perLeg: false, mult: 1, names: ['Reverse lunge + knee up', 'Reverse lunge + knee up, paused', 'Reverse lunge + jump knee'],
    tips: ['Step back into a lunge, both knees at 90°, drive the back leg forward into a knee raise. Count the total, both legs together.', 'Hold 1 second at the top on one leg.', 'Jump up out of the lunge with the knee. Land softly.'] },
  { id: 'pushup', perLeg: false, mult: 1, names: ['Knee push-ups', 'Classic push-ups', 'Push-ups with a pause'],
    tips: ['Knees and palms, hands slightly wider than shoulders, straight line knees to head, elbows at 45°.', 'On your toes, body a straight plank.', 'Hold 2 seconds at the bottom, then drive up.'] },
  { id: 'glutebridge', perLeg: false, mult: 1, names: ['Glute bridge', 'Glute bridge, paused', 'Single-leg glute bridge'],
    tips: ['On your back, feet near hips. Lift the hips with the glutes to a straight line, no arching.', 'Squeeze at the top and hold 2 seconds.', 'One leg up, lift on the other. Count the total, both legs together.'] }
];
// custom exercises described in Kaloria live in the morning profile (M.custom)
const customEX = (M) => (Array.isArray(M && M.custom) ? M.custom : []).filter((c) => c && c.id).map((c) => ({ id: c.id, custom: true, perLeg: false, mult: Number(c.mult) || 1, unit: c.unit === 'sec' ? 'sec' : 'reps',
  names: (c.names_en && c.names_en.length ? c.names_en : c.names && c.names.length ? c.names : [c.name || 'Exercise']), tips: (c.tips && c.tips.length ? c.tips : ['']) }));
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
  M.log[k] = { deload, checks: {}, sets: {}, res: {}, plan: Object.fromEntries(activeEX(M).map((ex) => [ex.id, Object.assign({ level: M.levels[ex.id], variant: M.variants[ex.id] }, planFor(ex, M.levels[ex.id], deload))])) };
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
  while (dayFull(L[k])) { n++; k = addK(k, -1); }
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
  munskip: (M, k) => { const D = morningLog(M, k); for (const id of planIds(D)) if (D.res[id] === 'skip') delete D.res[id]; },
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
    if (error) { toast('Not saved: ' + error.message); return; }
    let M = data && data.state && Object.keys(data.state).length ? data.state : null;
    if (M && JSON.stringify(M) !== JSON.stringify(S.d.morning)) {
      // someone saved meanwhile (Kaloria on another device): replay this tap on their copy
      M.levels ||= {}; M.variants ||= {}; M.log ||= {};
      if (k >= TODAY) ensureMorning(M, TODAY);
      fn(M, k, el); stamp(M);
      S.d.morning = M; render();
    }
    const { data: srv, error: e2 } = await morningPut(S.d.morning);
    if (e2) return toast('Not saved: ' + e2.message);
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
  const checks = [['water', 'Glass of water'], ['vitamins', 'Vitamins'], ['warmup', 'Warm-up 60 s: arms, hips, bends']];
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
    const unit = (ex.unit === 'sec' ? ' sec' : '') + (ex.perLeg ? ' per leg' : '');
    const planTxt = pl.sets > 1 ? `${pl.sets} × ${pl.reps}${unit}` : `${pl.reps}${unit}`;
    const chips = Array.from({ length: pl.sets }, (_, i) => `<button class="setchip ${i < done ? 'on' : ''}" data-mact="mset" data-ex="${ex.id}" data-i="${i}" ${res ? 'disabled' : ''} aria-label="Set ${i + 1}">${i < done ? ICON.check : pl.reps}</button>`).join('');
    return `<section class="excard ${res || ''}">
      <div class="exhead"><div style="min-width:0"><b>${name}</b><span class="s">${planTxt} · level ${pl.level}${pl.variant ? ' · stage ' + (pl.variant + 1) : ''}</span></div>
        <button class="klink" data-mtip="${ex.id}">Technique</button></div>
      ${MS.mtip === ex.id ? `<p class="kfoot" style="margin:0">${esc(ex.tips[pl.variant] || ex.tips[0])}</p>` : ''}
      <div class="setrow">${chips}
        ${res === 'fail' ? '<span class="kmuted">Didn’t finish — same level</span>' : res === 'skip' ? '<span class="kmuted">Skipped — level unchanged</span>' : res === 'ok' ? `<span class="kok">Done — ${isToday ? 'tomorrow ' : ''}+1</span>` : `<button class="klink red" data-mact="mfail" data-ex="${ex.id}" style="margin-left:auto">Didn’t finish</button><button class="klink grey" data-mact="mskip" data-ex="${ex.id}">Skipped</button>`}
        ${res ? `<button class="klink" data-mact="mundo" data-ex="${ex.id}" style="margin-left:auto">Undo</button>` : ''}</div>
    </section>`;
  }).join('');
  const title = isToday ? 'Morning' : k0 === addK(TODAY, -1) ? 'Yesterday' : 'Morning ' + parse(k0).getDate();
  return `<div class="kal-morning">
    <div class="khead"><div><h2>${title}</h2></div>
      <div class="kbtns"><button class="kround" data-mnav="-1" aria-label="Previous day" ${k0 <= addK(TODAY, -13) ? 'disabled' : ''}>${ICON.prev}</button><button class="kround" data-mnav="1" aria-label="Next day" ${isToday ? 'disabled' : ''}>${ICON.next}</button></div></div>
    ${isToday ? '' : '<p class="kfoot">A past day — mark it after the fact. If you did it, the level goes up right away and today’s plan is recalculated.</p>'}
    <section class="kcard kstats"><div><span>In a row</span><b>${morningStreak(M)}</b><small> days</small></div><div><span>Total mornings</span><b>${total}</b></div><div style="text-align:right"><span>Today</span><b style="font-size:17px;color:${D.deload ? 'var(--k-indigo)' : 'inherit'}">${D.deload ? 'Light day' : 'Normal'}</b></div></section>
    <div class="stripwrap">${strip}</div>
    ${skipped ? '<section class="kcard row" style="gap:12px"><div><b>Day skipped.</b><div class="kmuted">Levels stay the same, the streak starts over.</div></div><button class="klink" data-mact="munskip">Undo</button></section>' : ''}
    ${allDone ? `<section class="kcard kdone"><b>Morning done.</b><div>Tomorrow the plan grows where you did everything.${D.deload ? ' Today was a light day — levels stay.' : ''}</div></section>` : ''}
    <div class="klist">${checks.map(([c, l]) => `<button class="krow" data-mact="mcheck" data-k="${c}"><span class="tick ${D.checks[c] ? 'on' : ''}">${D.checks[c] ? ICON.check : ''}</span><span>${l}</span></button>`).join('')}</div>
    ${D.deload ? '<p class="kfoot">Light day: 60% volume. Tendons need to catch up with muscles — don’t add on top.</p>' : ''}
    ${exCards}
    ${!dayClosed(D) ? '<button class="ksecondary" data-mact="mskipday">Skipped this day</button>' : ''}
    <div id="restBox" class="restbox" role="timer" hidden><span>Rest</span><b>0:45</b><span class="restbar"><i></i></span><button class="klink" data-act="rest0" style="color:#fff">Skip</button></div>
    <a class="kfoot" href="../kaloria/" style="color:var(--k-blue)">Levels and exercises are set up in Kaloria ↗</a>
  </div>`;
}

/* ---------- My Day routine ---------- */
function routine() {
  const M = metricsBy();
  const steps = latest(M.steps).day === TODAY ? latest(M.steps).v : null;
  const goal = (S.d.kset && S.d.kset.steps_goal) || 10000;
  const rec = latest(M.recovery_pct).v;
  const tomCount = tasksFor(TOM).length;
  const workoutMeta = rec == null ? 'Gym, run or a long walk' : rec < 34 ? `Recovery ${rec}% — easy walk, no gym` : rec < 67 ? `Recovery ${rec}% — normal session` : `Recovery ${rec}% — green light, go hard`;
  return [
    { id: 'workout', sec: 'd', t: 'Workout', m: workoutMeta, time: '', auto: gymToday() || ((M.exercise_min || {})[TODAY] || 0) >= 45, href: '../kaloria/' },
    { id: 'steps', sec: 'd', t: num(goal) + ' steps', m: steps == null ? 'No steps synced yet today' : 'Now ' + num(steps), time: '', auto: steps != null && steps >= goal },
    { id: 'plan', sec: 'e', t: 'Plan tomorrow', m: tomCount ? tomCount + ' tasks on Tomorrow' : 'Move tasks to Tomorrow', time: '21:00' },
    { id: 'wind', sec: 'e', t: 'Wind down', m: 'Screens off, dim the lights', time: '22:30' },
    { id: 'vit_pm', sec: 'e', t: 'Bedtime vitamins', m: 'Evening set', time: '22:45' },
    { id: 'bed', sec: 'e', t: 'Lights out', m: (bedtimeNow() ? fmtH(bedtimeNow().need) + ' of sleep needed' : 'Sleep goal — 7 h'), time: bedtimeNow() ? bedtimeNow().at : '23:30' }
  ].map((it) => {
    // S.checks[id]: 1 = done · 2 = removed for today · 3 = not done (overrides AUTO)
    const manual = S.checks[it.id] || 0;
    const st = manual === 2 ? -1 : manual === 1 ? 1 : manual === 3 ? 0 : (it.auto ? 1 : 0);
    return Object.assign(it, { st, fromAuto: !manual && it.auto });
  });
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
const DESK_Q = '(min-width:700px)';
const isDesk = () => window.matchMedia(DESK_Q).matches;

/* ---------- appearance: one tonal ground + soft glows + grain + ring pattern ---------- */
const LOOK_PRESETS = {
  slate: { top: '#3A5068', bot: '#243548', ang: 170, g1: '#22D3A6', g1a: 32, g2: '#4F8BFF', g2a: 22, dark: 1, grain: 35, po: 5, ps: 64, pr: 0, ro: 5, bo: 94, bb: 20 },
  midnight: { top: '#121A2C', bot: '#0A0F1C', ang: 175, g1: '#22D3A6', g1a: 22, g2: '#4F8BFF', g2a: 16, dark: 1, grain: 35, po: 4, ps: 64, pr: 0, ro: 4, bo: 94, bb: 20 },
  mist: { top: '#EEF2F5', bot: '#E3E9EE', ang: 180, g1: '#22D3A6', g1a: 16, g2: '#4F8BFF', g2a: 12, dark: 0, grain: 35, po: 2, ps: 64, pr: 0, ro: 0, bo: 82, bb: 20 },
  stone: { top: '#F1ECE5', bot: '#E6DFD5', ang: 180, g1: '#FFD6AA', g1a: 35, g2: '#C4B4A0', g2a: 25, dark: 0, grain: 35, po: 2, ps: 64, pr: 0, ro: 0, bo: 80, bb: 20 }
};
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16 & 255} ${n >> 8 & 255} ${n & 255}/${(a / 100).toFixed(2)})`; };
const ringGlyph = (c) => `<g fill="none" stroke="${c}" stroke-width="13"><circle cx="50" cy="50" r="29" stroke-opacity=".45"/><path d="M50 21A29 29 0 1 1 24.89 35.5" stroke-linecap="round" stroke-opacity=".9"/></g>`;
let lookKey = '';
function applyLook(L) {
  const key = JSON.stringify(L); if (key === lookKey) return; lookKey = key;
  let st = document.getElementById('lookcss'); if (!st) { st = document.createElement('style'); st.id = 'lookcss'; document.head.append(st); }
  const R = document.documentElement;
  if (!L) { st.textContent = ''; R.classList.remove('look', 'look-bright'); return; }
  const pc = L.dark ? '#fff' : '#2F4459';
  const pat = L.po ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><g opacity="${L.po / 100}"><g transform="rotate(${L.pr} 50 50)">${ringGlyph(pc)}</g><g transform="translate(100 100) rotate(${L.pr} 50 50)">${ringGlyph(pc)}</g></g></svg>`)}") 0 0/${L.ps * 2}px ${L.ps * 2}px repeat,` : '';
  const ring = L.ro ? `repeating-radial-gradient(circle at 82% 88%,${L.dark ? 'rgb(255 255 255/' : 'rgb(47 68 89/'}${L.ro / 100}) 0 1px,transparent 1px 30px),` : '';
  const grain = L.grain ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .55 0"/></filter><rect width="160" height="160" filter="url(#n)" opacity="${L.grain / 100}"/></svg>`)}") 0 0/160px 160px repeat,` : '';
  const glow = `radial-gradient(90% 55% at 12% 0%,${hexA(L.g1, L.g1a)},transparent 70%),radial-gradient(80% 50% at 100% 100%,${hexA(L.g2, L.g2a)},transparent 70%),`;
  R.classList.add('look'); R.classList.toggle('look-bright', !!L.dark);
  st.textContent = `html.look{--lk-card:rgb(255 255 255/${L.bo / 100});--lk-blur:blur(${L.bb}px) saturate(160%)}
html.look,html.look body{background:${grain}${pat}${ring}${glow}linear-gradient(${L.ang}deg,${L.top} 0%,${L.bot} 100%);background-attachment:fixed}`;
  const m = document.querySelector('meta[name=theme-color]'); if (m && S.user !== null) m.content = L.top;
}
/* sandbox: a live panel to tune the ground (only in the lab build) */
const SANDBOX = window.MYDAY_SANDBOX === true;
let SBL = null;
function sbLoad() { try { SBL = JSON.parse(localStorage.getItem('myday.sandbox')); } catch (e) {} if (!SBL || !SBL.top) SBL = { preset: 'slate', ...LOOK_PRESETS.slate }; }
function sbSave() { try { localStorage.setItem('myday.sandbox', JSON.stringify(SBL)); } catch (e) {} }
const SB_F = [['Ground', [['top', 'Top', 'c'], ['bot', 'Bottom', 'c'], ['ang', 'Angle', 0, 360, 5, '°']]],
  ['Glow', [['g1', 'Glow 1 colour', 'c'], ['g1a', 'Glow 1 strength', 0, 80, 1, '%'], ['g2', 'Glow 2 colour', 'c'], ['g2a', 'Glow 2 strength', 0, 80, 1, '%']]],
  ['Texture', [['grain', 'Grain', 0, 100, 5, '%'], ['po', 'Pattern', 0, 30, 1, '%'], ['ps', 'Pattern size', 24, 160, 4, 'px'], ['pr', 'Pattern tilt', -45, 45, 5, '°'], ['ro', 'Rings', 0, 30, 1, '%']]],
  ['Cards', [['bo', 'Card opacity', 30, 100, 2, '%'], ['bb', 'Background blur', 0, 40, 2, 'px']]]];
function sbPanel() {
  const L = SBL, row = ([k, l, mn, mx, st, u]) => mn === 'c'
    ? `<label class="sbrow"><span>${l}</span><input type="color" value="${L[k]}" data-k="${k}"><code>${L[k].toUpperCase()}</code></label>`
    : `<label class="sbrow r"><span>${l}<b id="sb-${k}">${L[k]}${u}</b></span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${L[k]}" data-k="${k}" data-u="${u}"></label>`;
  return `<div class="sbh"><b>Appearance sandbox</b><button data-sb="min" aria-label="Collapse">${ICON.close || '×'}</button></div>
    <div class="sbpre">${Object.keys(LOOK_PRESETS).map((k) => `<button data-sb="pre" data-k="${k}" class="${L.preset === k ? 'on' : ''}"><i style="background:linear-gradient(160deg,${LOOK_PRESETS[k].top},${LOOK_PRESETS[k].bot})"></i>${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
    ${SB_F.map(([g, fs]) => `<p class="sbg">${g}</p><div class="sbbox">${fs.map(row).join('')}${g === 'Ground' ? `<label class="sbrow"><span>Light text on background</span><input type="checkbox" data-k="dark" ${L.dark ? 'checked' : ''}></label>` : ''}</div>`).join('')}
    <div class="sbact"><button data-sb="copy">Copy settings</button><button data-sb="reset">Reset</button></div>
    <p class="sbnote" id="sbnote">Send me the copied settings and I’ll ship exactly this.</p>`;
}
function sbMount() {
  if (!SANDBOX) return; sbLoad();
  const fab = document.createElement('button'); fab.id = 'sbfab'; fab.setAttribute('aria-label', 'Appearance sandbox');
  fab.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg>';
  const pn = document.createElement('aside'); pn.id = 'sbpanel'; pn.className = 'open';
  document.body.append(fab, pn);
  const draw = () => { pn.innerHTML = sbPanel(); };
  const set = (o) => { Object.assign(SBL, o); applyLook(SBL); sbSave(); };
  draw(); applyLook(SBL);
  fab.onclick = () => pn.classList.toggle('open');
  pn.addEventListener('input', (e) => { const i = e.target.closest('[data-k]'); if (!i) return; const k = i.dataset.k;
    const v = i.type === 'checkbox' ? (i.checked ? 1 : 0) : i.type === 'color' ? i.value : +i.value;
    SBL.preset = 'custom'; set({ [k]: v });
    if (i.type === 'range') pn.querySelector('#sb-' + k).textContent = v + i.dataset.u;
    if (i.type === 'color') i.nextElementSibling.textContent = v.toUpperCase();
    pn.querySelectorAll('.sbpre .on').forEach((b) => b.classList.remove('on')); });
  pn.addEventListener('click', async (e) => { const b = e.target.closest('[data-sb]'); if (!b) return; const x = b.dataset.sb;
    if (x === 'min') pn.classList.remove('open');
    if (x === 'pre') { SBL = { preset: b.dataset.k, ...LOOK_PRESETS[b.dataset.k] }; applyLook(SBL); sbSave(); draw(); }
    if (x === 'reset') { SBL = { preset: 'slate', ...LOOK_PRESETS.slate }; applyLook(SBL); sbSave(); draw(); }
    if (x === 'copy') { const { preset, ...v } = SBL; const t = JSON.stringify(v); let ok = false;
      try { await navigator.clipboard.writeText(t); ok = true; } catch (err) {}
      const n = pn.querySelector('#sbnote'); n.innerHTML = ok ? 'Copied. Paste it into the chat.' : `Copy this into the chat:<textarea readonly>${t}</textarea>`;
      const ta = n.querySelector('textarea'); if (ta) { ta.focus(); ta.select(); } } });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (a && /^\.\.\//.test(a.getAttribute('href'))) { e.preventDefault(); e.stopImmediatePropagation(); toast('Links to other apps are off in the sandbox'); } }, true);
}
function render() {
  if (SANDBOX) applyLook(SBL); else if (PREVIEW_LOOK && LOOK_PRESETS[PREVIEW_LOOK]) applyLook(LOOK_PRESETS[PREVIEW_LOOK]);
  const app = $('#app');
  setTheme(!S.user && !DEMO ? '#0A0F1C' : '#FFFFFF');
  if (!S.user && !DEMO) { app.innerHTML = authView(); bindAuth(); return; }
  if (!S.d) { app.innerHTML = '<div class="auth"><p class="muted">Loading…</p></div>'; return; }
  const keepScroll = {};
  document.querySelectorAll('.page,.screen').forEach((el) => { if (el.id) keepScroll[el.id] = el.scrollTop; });
  const pagerX = $('#pager') ? $('#pager').scrollLeft : null;
  const sc = dayScore(), k = kcalToday();
  app.innerHTML = `
  <div class="shell">
    <aside class="side" aria-label="Applications">
      <div class="brand"><span class="bglyph">${MYDAY_ICON(34, 'bicon')}</span><div><b>My Day</b><span class="muted small">${dayKick()}</span></div></div>
      ${QA_FORM()}
      <nav class="snav" aria-label="Applications">
        ${sideBtn('home', 'My Day', sc.done + '/' + sc.total)}
        ${sideBtn('tasks', 'Task Boards', tasksFor(TODAY).length + ' today')}
        ${sideBtn('health', 'Kaloria', num(k.left) + ' kcal')}
        ${sideBtn('cal', 'Calendar', '')}
        ${sideBtn('links', 'Bookmarks', bmData().reduce((t, s) => t + s.links.length, 0) + ' links')}
      </nav>
      <div class="slab">Open apps</div>
      <nav class="snav ext">
        <a href="../kaloria/" data-sso><span class="logo" style="color:${APP_COLOR.health}">${GLYPH.health(26)}</span>Kaloria<span class="arr">↗</span></a>
        <a href="../" data-sso><span class="logo" style="color:${APP_COLOR.tasks}">${GLYPH.tasks(26)}</span>Task Boards<span class="arr">↗</span></a>
        <a href="../editorix/" data-sso><span class="logo" style="color:${APP_COLOR.editorix}">${GLYPH.editorix(26)}</span>Editorix<span class="arr">↗</span></a>
        <a href="../suflyor/"><span class="logo" style="color:${APP_COLOR.prompter}">${GLYPH.prompter(26)}</span>Prompter<span class="arr">↗</span></a>
        <a href="../lines/"><span class="logo" style="color:${APP_COLOR.lines}">${GLYPH.lines(26)}</span>Lines<span class="arr">↗</span></a>
      </nav>
      <div class="sfoot">
        <button data-act="refresh">${ICON.refresh}<span>Refresh</span><span class="muted small">${S.loadedAt ? new Date(S.loadedAt).toTimeString().slice(0, 5) : ''}</span></button>
        ${DEMO ? '<a href="./" class="muted small">Leave demo mode</a>' : `<button data-act="signout" class="muted small">Sign out · ${esc(S.user && S.user.email)}</button>`}
      </div>
    </aside>
    <main class="stage" id="stage">
      <section id="scr-home" class="screen ${S.tab === 'home' ? 'on' : ''}">
        <div class="pager" id="pager">
          <div class="page pg-myday" id="pg0">${viewMyDay()}</div>
          <div class="page pg-tb" id="pg1">${viewToday()}</div>
          <div class="page pg-kal" id="pg2">${viewKcal()}</div>
          <div class="page pg-cal" id="pg3">${viewCalPage()}</div>
          <div class="page pg-bm" id="pg4">${viewBookmarks()}</div>
        </div>
      </section>
      <section id="scr-health" class="screen wide pg-kal ${S.tab === 'health' ? 'on' : ''}">${viewHealth()}</section>
    </main>
  </div>
  <div class="bottom ${S.tab === 'home' ? 'home' : ''}">
    <div class="homechrome"><div class="pdots" role="tablist">${['My Day', 'Task Boards', 'Kaloria', 'Calendar', 'Bookmarks'].map((l, i) => `<button data-page="${i}" aria-label="Page ${i + 1}: ${l}" class="${S.page === i ? 'on' : ''}"><i></i></button>`).join('')}</div>
    ${QA_FORM()}</div>
    <nav class="tabs glass" aria-label="Applications">
      ${tabBtn('home', 'My Day')}${tabBtn('tasks', 'Task Boards')}${tabBtn('health', 'Kaloria')}${tabBtn('cal', 'Calendar')}${tabBtn('more', 'More')}
    </nav>
  </div>
  <div class="scrim" id="scrim"></div>
  <div class="sheet" id="sheet" role="dialog" aria-label="More apps">${viewMore()}</div>`;
  requestAnimationFrame(fitBookmarks);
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
  return `<button data-tab="${id}" class="${on ? 'on' : ''}" style="--ac:${APP_COLOR[id] || '#1C1C1E'}"><span class="logo">${APP_LOGO[id]()}</span><span class="lbl">${label}</span><span class="meta">${meta}</span></button>`;
};
const tabBtn = (id, label) => {
  const on = tabOn(id);
  return `<button data-tab="${id}" class="${on ? 'on' : ''}" style="--ac:${APP_COLOR[id] || '#1C1C1E'}" aria-label="${label}"><span class="logo">${APP_LOGO[id]()}</span>${label}</button>`;
};
function dayKick() { const n = new Date(); return DOW[n.getDay()] + ', ' + MON[n.getMonth()] + ' ' + n.getDate(); }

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
  const WEEKS = 6;
  const start = addDays(end, -WEEKS * 7 + 1);
  const habit = (name, color, icon, cell, legend, subFn) => {
    const cells = []; let run = 0, best = 0, total = 0, known = 0;
    for (let i = 0; i < WEEKS * 7; i++) {
      const d = iso(addDays(start, i));
      if (d > TODAY) { cells.push(`<i style="background:#F7F7FA"><small>${parse(d).getDate()}</small></i>`); continue; }
      const x = cell(d);
      if (x) known++;
      if (x && x.ok) { total++; run++; best = Math.max(best, run); } else if (d !== TODAY) run = 0;
      cells.push(`<i style="background:${x ? x.c : '#EFEFF4'};${d === TODAY ? 'box-shadow:inset 0 0 0 1.5px #1C1C1E' : ''}" title="${d}"><small>${parse(d).getDate()}</small></i>`);
    }
    return `<div class="card">
      <div class="row"><span class="lab" style="color:${color}">${icon}${name}</span><b style="font-size:22px">${subFn.big(total, known)}</b></div>
      <div class="muted small" style="margin-top:2px">${subFn.sub(run, best, total, known)}</div>
      <div class="cal7">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((x) => `<span>${x}</span>`).join('')}${cells.join('')}</div>
      <div class="legend" style="justify-content:flex-end;margin-top:10px">${legend.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>
    </div>`;
  };
  const habits = habit('Mornings', '#9A6400', ICON.sun, morCell, [['#97C459', 'Done'], ['#C9E2A6', 'Partly'], ['repeating-linear-gradient(135deg,#F8D9AE 0 3px,transparent 3px 6px)', 'Skipped'], ['#F6E7CF', 'Missed']],
      { big: (t) => t + `<span class="muted small"> ${t === 1 ? 'day' : 'days'}</span>`, sub: (r, b, t) => `${r}-day streak · best ${b} · ${t} done in ${WEEKS} weeks` })
    + habit('Sport', '#1F5FA0', ICON.gym, gymCell, [['#639922', 'Cardio + Alpha'], ['#97C459', 'Workout or Move goal'], ['#DCE8F5', 'No workout']],
      { big: (t) => t + `<span class="muted small"> ${t === 1 ? 'session' : 'sessions'}</span>`, sub: (r, b, t) => { const wk = gFirst ? Math.max(1, Math.ceil((parse(TODAY) - parse(gFirst)) / 864e5 / 7)) : 1; return `${t} ${t === 1 ? 'session' : 'sessions'} · ≈${(t / Math.min(wk, WEEKS)).toFixed(1)} per week`; } })
    + habit('Alcohol-free', 'var(--green)', ICON.glass, alcCell, [['#4CD964', 'Clean day'], ['#F8C27E', 'Drank'], ['#EFEFF4', 'Not logged']],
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
    ${header('', 'Health', `<a class="rbtn" href="../kaloria/" aria-label="Open Kaloria">${ICON.ext}</a>`)}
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
  const moveGoal = (S.d.kset && S.d.kset.active_goal) || 700, moveK = {}; (S.d.activity || []).forEach((r) => { moveK[r.day] = Number(r.active_kcal) || 0; });
  const planIds = (d) => Object.keys((d && d.plan) || {});
  const mFirst = Object.keys(mlog).sort()[0], gFirst = Object.keys(glog).sort()[0];
  const morCell = (k) => { const d = mlog[k]; const ids = planIds(d);
    if (d && ids.length && ids.every((id) => d.res && (d.res[id] === 'ok' || d.res[id] === 'fail'))) return { c: '#97C459', ok: 1 };
    if (d && ids.length && ids.every((id) => d.res && d.res[id] === 'skip')) return { c: 'repeating-linear-gradient(135deg,#F8D9AE 0 3px,transparent 3px 6px)' };
    if (d && ids.some((id) => d.res && d.res[id] === 'ok')) return { c: '#C9E2A6' };
    return mFirst && k >= mFirst && k < TODAY ? { c: '#F6E7CF' } : null; };
  const gymCell = (k) => { const d = glog[k]; const c = d && Object.values(d.cardio || {}).some((x) => x && x.min > 0); const al = d && (d.alpha || []).some((x) => x && x.reps > 0);
    if (c && al) return { c: '#639922', ok: 1 }; if (c || al || (moveK[k] || 0) >= moveGoal) return { c: '#97C459', ok: 1 }; // any workout or Move goal reached = green
    return gFirst && k >= gFirst && k < TODAY ? { c: '#DCE8F5' } : null; };
  const alcCell = (k) => (k in alc ? (alc[k] ? { c: '#F8C27E' } : { c: '#4CD964', ok: 1 }) : null);
  return { morCell, gymCell, alcCell, gFirst };
}

/* ---------- Today — styled like Task Boards ---------- */
const TB_ON = { yellow: '#2B2200', orange: '#2B2200' };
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
  if (LV_HOLIDAYS[d]) out.push({ t: LV_HOLIDAYS[d], s: 'Public holiday in Latvia', c: '#FF3B30', time: '', kind: 'hol' });
  (S.d.events || []).forEach((e) => {
    if (d < e.from_date || d > e.to_date) return;
    const p = people.find((x) => x.id === e.who);
    out.push({ t: e.title, s: (p ? p.name : 'Family') + (e.from_date !== e.to_date ? ' · ' + fmtD(e.from_date) + '–' + fmtD(e.to_date) : '') + (e.confirmed ? '' : ' · planned'), c: calColor(e), plan: !e.confirmed, time: e.at_time ? e.at_time.slice(0, 5) : '', kind: 'ev' });
  });
  trips.forEach((t) => {
    const a0 = t.arrive || t.start;
    if (d < a0 || d > t.end) return;
    out.push({ t: (t.city ? t.city + ' · ' : '') + t.name, s: (t.opt ? 'Planned · ' : '') + (d === a0 ? 'Travel day' : d === t.end ? 'Last day' : 'Trip'), c: t.opt ? '#E8DAEB' : '#FFCB24', plan: t.opt, time: '', kind: 'trip' });
  });
  school.forEach((r) => { if (d >= r[0] && d <= r[1]) out.push({ t: r[2] || 'No school', s: 'School' + (r[0] !== r[1] ? ' · until ' + fmtD(r[1]) : ''), c: '#7A4EB7', time: '', kind: 'school', start: r[0] }); });
  return out.sort((x, y) => ((x.time || '99') < (y.time || '99') ? -1 : 1));
}
function header(_kick, title, right = '', glyph = '') {
  return `<div class="hd"><h1 class="ttl">${glyph ? `<span class="tglyph" style="color:${APP_COLOR[glyph]}">${GLYPH[glyph](34)}</span>` : ''}${title}</h1>${right}</div>`;
}
/* ---------- Task Boards (Reminders skin, exactly as in the app) ---------- */
const TB_PAL = { red: ['#FF3B30'], orange: ['#FFCB24', '#9E7500'], yellow: ['#FFCC00', '#9E7500'], green: ['#34C759', '#248A3D'], teal: ['#30B0C7', '#0E7C8C'], blue: ['#007AFF'], indigo: ['#5856D6'], purple: ['#AF52DE'], pink: ['#FF2D55'], gray: ['#8E8E93'], brown: ['#A2845E'] };
const tbC = (n) => (TB_PAL[n] || TB_PAL.gray)[0];
const tbInk = (n) => (TB_PAL[n] || TB_PAL.gray)[1] || tbC(n);
const WD3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function tbRing(d, n) {
  const C = 2 * Math.PI * 5, p = n ? d / n : 0;
  return `<svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true"><circle cx="6.5" cy="6.5" r="5" fill="none" stroke="currentColor" stroke-opacity=".3" stroke-width="2"/><circle cx="6.5" cy="6.5" r="5" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="${(p * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 6.5 6.5)"/></svg>`;
}
function taskCard(t) {
  const cl = Array.isArray(t.checklist) ? t.checklist : [];
  const cd = cl.filter((x) => x.done || x.d).length;
  const over = t.due && t.due < TODAY;
  const meta = [over ? `<span class="due over">${fmtD(t.due)}</span>` : '', cl.length ? `<span class="sp">${tbRing(cd, cl.length)}${cd}/${cl.length}</span>` : '', t.notes ? '<span class="nt"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h9"/></svg></span>' : ''].filter(Boolean).join('');
  return `<a class="rcard" href="../" style="--tc:${t.color}">
    <span class="rchk" aria-hidden="true"></span>
    <span class="rcb"><span class="rct">${esc(t.title)}</span>${meta ? `<span class="rmeta">${meta}</span>` : ''}</span>
    ${t.flag ? '<span class="rflag"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF9500" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4h12l-2 4 2 4H5"/></svg></span>' : ''}
  </a>`;
}
function viewToday() {
  const all = allTasks();
  const over = all.filter((t) => !t.done && t.due && t.due < TODAY).sort((a, b) => (a.due < b.due ? -1 : 1));
  const td = all.filter((t) => !t.done && t.due === TODAY);
  const tm = all.filter((t) => !t.done && t.due === TOM);
  const ts = (S.d.boards && S.d.boards.tspace) || {};
  const cfg = (k) => Object.assign({ today: { color: 'red' }, tom: { color: 'orange' } }[k], ts[k] || {});
  const legend = (arr) => { const bs = [...new Map(arr.map((t) => [t.board, t.color])).entries()]; return bs.length ? `<div class="rlegend">${bs.map(([n, c]) => `<span><i style="background:${c}"></i>${esc(n)}</span>`).join('')}</div>` : ''; };
  const evs = (ag) => ag.length ? `<div class="rsec"><span>Family</span><b>${ag.length}</b></div>${ag.map((e) => `<div class="rcard ev"><i class="${e.plan ? 'plan' : ''}" style="--c:${e.c}"></i><span class="rcb"><span class="rct">${esc(e.t)}</span><span class="rmeta"><span class="nt">${esc(e.s)}${e.time ? ' · ' + e.time : ''}</span></span></span></div>`).join('')}` : '';
  const col = (k, title, sub, body) => { const g = cfg(k); return `<section class="rboard" style="--c:${tbC(g.color)};--ci:${tbInk(g.color)}"><div class="rbh"><h2>${title}</h2><p>${sub}</p></div>${body}</section>`; };
  const n = new Date(), m = addDays(n, 1);
  return `<div class="pad tbpad">
    ${header('', 'Task Boards', `<a class="rbtn" href="../" aria-label="Open Task Boards">${ICON.ext}</a>`, 'tasks')}
    ${col('today', 'Today', `${WD3[n.getDay()]}, ${MON[n.getMonth()]} ${n.getDate()} · ${td.length} today${over.length ? ` · ${over.length} overdue` : ''}`,
      legend([...over, ...td]) + evs(agendaOn(TODAY))
      + (over.length ? `<div class="rsec ov"><span>Overdue</span><b>${over.length}</b></div>${over.map(taskCard).join('')}<div class="rsec"><span>Today</span><b>${td.length}</b></div>` : '')
      + (td.length ? td.map(taskCard).join('') : '<div class="rempty">Nothing due today</div>'))}
    ${col('tom', 'Tomorrow', `${WD3[m.getDay()]}, ${MON[m.getMonth()]} ${m.getDate()} · ${tm.length} task${tm.length === 1 ? '' : 's'}`,
      legend(tm) + evs(agendaOn(TOM)) + (tm.length ? tm.map(taskCard).join('') : '<div class="rempty">Nothing for tomorrow yet</div>'))}
  </div>`;
}
/* ---------- Kaloria (Today dashboard, as in the app) ---------- */
const K_MEALS = { breakfast: ['Breakfast', 'B', 'rgba(255,149,0,.16)', '#C46A00'], lunch: ['Lunch', 'L', 'rgba(52,199,89,.16)', '#1F9D49'], dinner: ['Dinner', 'D', 'rgba(0,122,255,.14)', '#2F6FE0'], snack: ['Snacks', 'S', 'rgba(175,82,222,.16)', '#9B4DCA'] };
const strainTarget = (r) => Math.max(6, Math.min(18, Math.round((6 + r * 0.12) * 2) / 2));
function strainNow() {
  const M = metricsBy();
  const r = (M.recovery_pct || {})[TODAY];
  if (r == null) return null;
  const cur = (M.strain || {})[TODAY] ?? 0, tgt = strainTarget(r), gap = Math.round((tgt - cur) * 10) / 10;
  let tips;
  if (gap <= 0.3) tips = ['Today’s target is done.', 'From here — just a walk and sleep: recovery matters more now than extra load.'];
  else if (r < 34) tips = ['Recovery is red — build it only with easy stuff: a 30–40 min walk.', 'Skip Alpha and intervals today.'];
  else if (gap <= 2) tips = ['Brisk walk 30–40 min — about +1.5–2.', 'Or Morning/Alpha (~15 min) — about +1.5–2.'];
  else if (gap <= 4) tips = ['Rowing 25–30 min, resistance 6–7 — about +3–4.', 'Or run 4 / walk 4 intervals × 3 — about +3–4.'];
  else tips = ['Alpha + rowing 20 min — about +5.', 'Or a 40–45 min easy-pace run — about +5–6.'];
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
function viewKcal() {
  const k = kcalToday(), set = S.d.kset || {}, mc = macrosToday();
  const total = k.budget, over = k.left < 0;
  const C = 2 * Math.PI * 64, pct = Math.min(1, total ? k.eaten / total : 0);
  const bar = (v, g, c) => `<div class="kbar"><i style="width:${Math.min(100, g ? v / g * 100 : 0)}%;background:${c}"></i></div>`;
  const mac = (n, v, g, c) => `<div><span class="kmut">${n}</span>${bar(v, g, c)}<b>${num(v)} / ${g} g</b></div>`;
  const sn = strainNow(), bt = bedtimeNow();
  const M = metricsBy();
  const steps = (M.steps || {})[TODAY], goal = set.steps_goal || 10000;
  let strainHtml = '';
  if (sn) {
    const SC = 2 * Math.PI * 36, frac = (x) => Math.min(1, x / 21), ang = frac(sn.tgt) * 360 - 90;
    const tx = 44 + 36 * Math.cos(ang * Math.PI / 180), ty = 44 + 36 * Math.sin(ang * Math.PI / 180), blue = '#0093E7';
    strainHtml = `<section class="kcard"><div class="krh"><b>Strain</b><span class="kmut">Recovery ${num(sn.r)}%</span></div><div class="ksring">
      <div class="ksr"><svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="36" fill="none" stroke="var(--k-fill2)" stroke-width="8"/><circle cx="44" cy="44" r="36" fill="none" stroke="${blue}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(frac(sn.cur) * SC).toFixed(1)} 1000" transform="rotate(-90 44 44)"/><circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="5" fill="#fff" stroke="${blue}" stroke-width="2.5"/></svg>
        <div class="c"><b style="color:${blue}">${num(sn.cur, 1)}</b><small>strain</small></div></div>
      <div class="ksinfo"><div class="ksh"><b>Target ${num(sn.tgt, 1)}</b><span class="kmut">${sn.gap > 0.3 ? num(sn.gap, 1) + ' to go' : 'done'}</span></div><ul class="kstips">${sn.tips.map((x) => `<li>${x}</li>`).join('')}</ul></div></div></section>`;
  }
  const byMeal = {}; S.d.entries.filter((e) => e.day === TODAY).forEach((e) => { (byMeal[e.meal] ||= []).push(e); });
  const { morCell, gymCell, alcCell } = habitFns();
  const days = Array.from({ length: 7 }, (_, i) => iso(addDays(new Date(), i - 6)));
  const hrow = (name, fn) => { const cells = days.map(fn); const nn = cells.filter((x) => x && x.ok).length;
    return `<span class="hn">${name}</span>${cells.map((x, i) => `<i style="background:${x ? x.c : 'var(--k-fill2)'};${days[i] === TODAY ? 'box-shadow:inset 0 0 0 1.5px #000' : ''}"></i>`).join('')}<b>${nn}</b>`; };
  return `<div class="pad kpad">
    ${header('', 'Kaloria', `<a class="rbtn" href="../kaloria/" aria-label="Open Kaloria">${ICON.ext}</a>`, 'health')}
    <section class="kcard"><div class="ksum">
      <div class="kr150"><svg width="150" height="150" viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="64" fill="none" stroke="#E9F8EE" stroke-width="16"/>${pct > 0 ? '' : '<!--'}<circle cx="75" cy="75" r="64" fill="none" stroke="${over ? '#FF3B30' : '#34C759'}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 75 75)"/>${pct > 0 ? '' : '-->'}</svg>
        <div class="c"><b>${num(Math.abs(k.left))}</b><span>${over ? 'over' : 'left'}</span></div></div>
      <div class="keq"><div><span>Limit</span><b>${num(k.limit)}</b></div><hr><div><span>Activity · ${set.activity_pct ?? 60}%</span><b style="color:#C2410C">+ ${num(k.active)}</b></div><hr><div><span>Eaten</span><b>− ${num(k.eaten)}</b></div></div>
    </div><div class="kmac">${mac('Protein', mc.p, set.protein_g || 150, '#007AFF')}${mac('Fat', mc.f, set.fat_g || 75, '#FF9500')}${mac('Carbs', mc.c, set.carbs_g || 250, '#34C759')}</div></section>
    ${strainHtml}
    <div class="ktiles2">
      <a class="ktile2 gt2" href="../kaloria/">${kGoalRing(k.activeRaw, set.active_goal || 700, '#FF9500')}<span class="gtx"><span class="k" style="color:#C2410C">Active kcal</span><span class="v">${num(k.activeRaw)}</span><span class="s">${k.activeRaw >= (set.active_goal || 700) ? 'Goal reached' : num((set.active_goal || 700) - k.activeRaw) + ' to ' + num(set.active_goal || 700)} · Apple Watch</span></span></a>
      <a class="ktile2 gt2" href="../kaloria/">${kGoalRing(steps || 0, goal, '#0093E7')}<span class="gtx"><span class="k" style="color:#007AFF">Steps</span><span class="v">${steps == null ? '—' : num(steps)}</span><span class="s">${steps != null && steps >= goal ? 'Goal reached' : num(goal - (steps || 0)) + ' to ' + num(goal)}</span></span></a>
      ${bt ? `<div class="ktile2"><span class="k" style="color:#5856D6">${KI.moon}Lights out</span><span class="v">${bt.at}</span><span class="s">${fmtH(bt.need)} of sleep needed</span></div>` : ''}
    </div>
    <div class="ksec"><h2>Meals</h2><span class="kmut">${num(k.eaten)} kcal</span></div>
    ${Object.entries(K_MEALS).map(([id, [nm, l, bg, ink]]) => { const list = byMeal[id] || []; const kc = list.reduce((t, e) => t + Number(e.kcal || 0), 0);
      return `<a class="kmeal2" href="../kaloria/"><span class="badge" style="background:${bg};color:${ink}">${l}</span><span class="grow"><b>${nm}</b><span class="s">${list.length ? esc(list.map((e) => e.name).join(', ')) : 'Nothing yet'}</span></span><span class="kc">${list.length ? num(kc) : '—'}</span><span class="kplus2">${KI.plus}</span></a>`; }).join('')}
    <div class="ksec"><h2>Habits</h2><span class="kmut">last 7 days</span></div>
    <section class="kcard"><div class="h7">${hrow('Mornings', morCell)}${hrow('Sport', gymCell)}${hrow('Alcohol-free', alcCell)}</div></section>
    <button class="ksecondary" data-tab="health" data-full="1">Biomarkers and trends</button>
  </div>`;
}
function kGoalRing(cur, goal, color) {
  const C = 2 * Math.PI * 30, f = goal > 0 ? Math.min(1, cur / goal) : 0, done = goal > 0 && cur >= goal;
  return `<span class="kgr"><svg width="64" height="64" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" fill="none" stroke="#EFEFF4" stroke-width="7"/>${cur > 0 ? `<circle cx="36" cy="36" r="30" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(f * C).toFixed(1)} 1000" transform="rotate(-90 36 36)"/>` : ''}<circle cx="36" cy="6" r="4" fill="#fff" stroke="${color}" stroke-width="2"/></svg><b style="color:${color}">${done ? '✓' : Math.round(f * 100) + '%'}</b></span>`;
}
const KI = {
  flame: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 3s0-4 0-7z"/></svg>',
  steps: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4c-2 0-3 2-3 5s1 5 3 5 2-2 2-5-1-5-2-5zM15 10c-2 0-2 2-2 5s1 5 3 5 2-2 2-5-1-5-3-5z"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
  plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
};
/* ---------- coach: what is still left today, from real numbers ---------- */
function coachItems() {
  const out = [];
  const D = mState().log[TODAY];
  const set = S.d.kset || {}, M = metricsBy();
  if (D) {
    const ids = planIds(D), left = ids.filter((id) => !D.res[id]);
    const pl = (id) => D.plan[id], ex = (id) => exAll().find((e) => e.id === id) || { names: [id] };
    out.push({ k: 'Morning set', done: dayFull(D) || daySkipped(D), v: dayFull(D) ? 'done' : daySkipped(D) ? 'skipped' : left.map((id) => (pl(id).sets > 1 ? pl(id).sets + '×' : '') + pl(id).reps + ' ' + (ex(id).names[pl(id).variant || 0] || ex(id).names[0]).toLowerCase()).join(', ') });
  }
  const steps = (M.steps || {})[TODAY], goal = set.steps_goal || 10000;
  { const ak = (M.active_kcal || {})[TODAY] || 0, ag = set.active_goal || 700; out.push({ k: 'Move', done: ak >= ag, v: ak >= ag ? num(ak) + ' kcal — goal reached' : num(ag - ak) + ' kcal to go · ' + num(ak) + ' / ' + num(ag) }); }
  out.push({ k: 'Steps', done: steps != null && steps >= goal, v: steps == null ? 'not synced yet' : steps >= goal ? num(steps) + ' — goal reached' : num(goal - steps) + ' to go · ' + num(steps) + ' / ' + num(goal) });
  const sn = strainNow();
  if (sn) out.push({ k: 'Strain', done: sn.gap <= 0.3, v: sn.gap <= 0.3 ? num(sn.cur, 1) + ' — target ' + num(sn.tgt, 1) + ' reached' : num(sn.gap, 1) + ' to go · ' + num(sn.cur, 1) + ' / ' + num(sn.tgt, 1), tip: sn.gap > 0.3 ? sn.tips[0] : '' });
  const k = kcalToday(), mc = macrosToday(), pg = set.protein_g || 150;
  out.push({ k: 'Calories', info: 1, done: false, warn: k.left < 0, v: k.left >= 0 ? num(k.left) + ' kcal left' : num(-k.left) + ' kcal over' });
  out.push({ k: 'Protein', done: mc.p >= pg, v: mc.p >= pg ? num(mc.p) + ' g — goal reached' : num(pg - mc.p) + ' g to go · ' + num(mc.p) + ' / ' + pg });
  const bt = bedtimeNow();
  if (bt) out.push({ k: 'Lights out', info: 1, done: false, v: 'by ' + bt.at + ' · ' + fmtH(bt.need) + ' of sleep needed' });
  return out;
}
function viewCoach() {
  const it = coachItems();
  const left = it.filter((x) => !x.done && x.k !== 'Calories' && x.k !== 'Lights out');
  const head = left.length ? `Dude, ${left.length} thing${left.length === 1 ? '' : 's'} left today.` : 'Dude, today’s targets are done. Eat well, sleep on time.';
  const tip = (it.find((x) => x.tip) || {}).tip;
  return `<div class="card coach"><span class="lab" style="color:var(--amber)">${ICON.spark}Coach</span>
    <p><b>${head}</b>${tip ? ' ' + esc(tip) : ''}</p>
    <div class="clist">${it.map((x) => `<div class="crow ${x.done ? 'ok' : ''} ${x.warn ? 'warn' : ''} ${x.info ? 'info' : ''}"><span class="cdot">${x.done ? ICON.check : ''}</span><span class="ck">${x.k}</span><span class="cv">${esc(x.v)}</span></div>`).join('')}</div>
  </div>`;
}
/* ---------- My Day ---------- */
function secDone(list) { return list.length > 0 && list.every((i) => i.st === 1); }
const evRow = (e) => `<div class="evc"><i class="${e.plan ? 'plan' : ''}" style="--c:${e.c}"></i><div class="tx"><b>${esc(e.t)}</b><span>${esc(e.s)}</span></div>${e.time ? `<span class="tm">${e.time}</span>` : ''}</div>`;
const SUN_I = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>';
const TOM_I = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h12M13 6l6 6-6 6"/></svg>';
/* ---------- Kaloria — styled like Kaloria ---------- */
/* ---------- Calendar — styled like the family calendar ---------- */
function viewCalPage() {
  const now = new Date();
  if (!S.calMonth) S.calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const m0 = S.calMonth;
  const people = S.d.people || [];
  const pc = calColor();
  const school = Array.isArray(S.d.priv.school) ? S.d.priv.school : [];
  const trips = Array.isArray(S.d.priv.trips) ? S.d.priv.trips : [];
  const evs = (S.d.events || []).filter((e) => S.calWho === 'all' || e.who === S.calWho || (e.members || []).includes(S.calWho));
  const noSchool = (d) => school.some((r) => d >= r[0] && d <= r[1]);
  const tripOn = (d) => trips.find((t) => d >= (t.arrive || t.start) && d <= t.end);
  const startGrid = addDays(m0, -((m0.getDay() + 6) % 7));
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const dt = addDays(startGrid, i); const d = iso(dt);
    if (i >= 35 && dt.getMonth() !== m0.getMonth()) break;
    const out = dt.getMonth() !== m0.getMonth(), col = i % 7, we = col >= 5;
    const tr = tripOn(d), sch = noSchool(d);
    const prev = iso(addDays(dt, -1)), next = iso(addDays(dt, 1));
    const cls = ['day'];
    if (out) cls.push('out'); if (we) cls.push('we'); if (LV_HOLIDAYS[d]) cls.push('hol'); if (d === TODAY) cls.push('today');
    let bar = '';
    if (tr) { const from = col === 0 || tripOn(prev) !== tr, to = col === 6 || tripOn(next) !== tr; bar = `<em class="tbar ${tr.opt ? 'opt' : ''} ${from ? 'from' : ''} ${to ? 'to' : ''}">${from && !out ? esc(tr.city || tr.name) : ''}</em>`; }
    else if (sch) { const from = col === 0 || !noSchool(prev), to = col === 6 || !noSchool(next); bar = `<em class="sbar2 ${from ? 'from' : ''} ${to ? 'to' : ''}"></em>`; }
    const dots = evs.filter((e) => d >= e.from_date && d <= e.to_date).slice(0, 3).map((e) => `<i class="${e.confirmed ? '' : 'plan'}" style="--c:${calColor(e)}"></i>`).join('');
    cells.push(`<div class="${cls.join(' ')}"><span>${dt.getDate()}</span>${dots ? `<u>${dots}</u>` : ''}${bar}</div>`);
  }
  const horizon = iso(addDays(now, 60));
  const up = [];
  Object.entries(LV_HOLIDAYS).forEach(([d, nm]) => { if (d >= TODAY && d <= horizon) up.push({ d, t: nm, s: 'Public holiday in Latvia', cls: 'h' }); });
  (S.d.events || []).forEach((e) => { if (e.to_date >= TODAY && e.from_date <= horizon) { const p = people.find((x) => x.id === e.who); up.push({ d: e.from_date, t: e.title, s: (p ? p.name : '') + (e.from_date !== e.to_date ? ' · ' + fmtD(e.from_date) + '–' + fmtD(e.to_date) : '') + (e.at_time ? ' · ' + e.at_time.slice(0, 5) : ''), c: calColor(e), plan: !e.confirmed, cls: 'e' }); } });
  school.forEach((r) => { if (r[1] >= TODAY && r[0] <= horizon) up.push({ d: r[0], t: r[2] || 'No school', s: 'School' + (r[0] !== r[1] ? ' · ' + fmtD(r[0]) + '–' + fmtD(r[1]) : ''), cls: 's' }); });
  trips.forEach((t) => { if (t.end >= TODAY && (t.arrive || t.start) <= horizon) up.push({ d: t.arrive || t.start, t: (t.city ? t.city + ' · ' : '') + t.name, s: fmtD(t.start) + '–' + fmtD(t.end) + (t.opt ? ' · planned' : ''), cls: t.opt ? 't opt' : 't' }); });
  up.sort((a, b) => (a.d < b.d ? -1 : 1));
  return `<div class="pad fcpad">
    ${header('', 'Calendar', `<div style="display:flex;gap:4px"><button class="farrow" data-cal="-1" aria-label="Previous month">‹</button><button class="farrow" data-cal="1" aria-label="Next month">›</button></div>`, 'cal')}
    ${people.length ? `<div class="chips"><button class="pchip ${S.calWho === 'all' ? 'on' : ''}" data-who="all">All</button>${people.map((p) => `<button class="pchip ${S.calWho === p.id ? 'on' : ''}" data-who="${p.id}"><i style="background:${pc(p.id)}"></i>${esc(p.name)}</button>`).join('')}</div>` : ''}
    <section class="fcard">
      <h2 class="fmonth">${MONTHS[m0.getMonth()]} ${m0.getFullYear()}</h2>
      <div class="fgrid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x, i) => `<span class="dow ${i >= 5 ? 'we' : ''}">${x}</span>`).join('')}${cells.join('')}</div>
    </section>
    <div class="finfo">
      <b>Coming up</b>
      ${up.length ? up.slice(0, 9).map((e) => `<div class="fev"><i class="${e.cls === 'e' ? (e.plan ? 'plan' : '') : 'k-' + e.cls.replace(' ', '-')}" style="${e.c ? '--c:' + e.c : ''}"></i><span>${esc(e.t)}<small>${esc(e.s)}</small></span><span class="fd">${fmtD(e.d)}</span></div>`).join('') : '<div class="fev"><span>Nothing in the next 60 days</span></div>'}
    </div>
    <div class="flegend"><span><i style="background:#FFCB24"></i>Trip</span><span><i style="background:#E8DAEB"></i>Planned</span><span><i style="background:#7A4EB7"></i>School break</span><span><i class="dot" style="background:#FF3B30"></i>Today</span></div>
  </div>`;
}

/* ---------- calendar ---------- */
const LV_HOLIDAYS = {
  '2026-01-01': 'New Year', '2026-04-03': 'Good Friday', '2026-04-05': 'Easter', '2026-04-06': 'Easter Monday', '2026-05-01': 'Labour Day', '2026-05-04': 'Restoration of Independence', '2026-06-23': 'Līgo', '2026-06-24': 'Jāņi', '2026-11-18': 'Proclamation Day', '2026-12-24': 'Christmas Eve', '2026-12-25': 'Christmas', '2026-12-26': 'Second Christmas Day', '2026-12-31': 'New Year’s Eve',
  '2027-01-01': 'New Year', '2027-03-26': 'Good Friday', '2027-03-28': 'Easter', '2027-03-29': 'Easter Monday', '2027-05-01': 'Labour Day', '2027-05-04': 'Restoration of Independence', '2027-06-23': 'Līgo', '2027-06-24': 'Jāņi', '2027-11-18': 'Proclamation Day', '2027-12-24': 'Christmas Eve', '2027-12-25': 'Christmas', '2027-12-26': 'Second Christmas Day', '2027-12-31': 'New Year’s Eve'
};
function linesBest() { try { return +JSON.parse(localStorage.getItem('lines.best')) || 0; } catch (e) { return 0; } }
function viewMore() {
  const tasksLeft = S.d ? tasksFor(TODAY).length : 0;
  const ed = S.d ? (S.d.edItems || [])
    .filter((i) => i.fmt !== 'task' && stageOf(i) > 0 && stageOf(i) < 5).length : 0;
  return `<div class="grab"></div>
    <div class="row" style="margin-top:14px"><h2 style="font-size:24px">More apps</h2><button class="rbtn sm" data-act="close" aria-label="Close" style="width:36px;height:36px"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3A3A3C" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="apps">
      <a class="app" href="../kaloria/" data-sso><span class="ic">${appTile('health')}</span><b>Kaloria</b><small>${num(kcalToday().left)} kcal left</small></a>
      <a class="app" href="../" data-sso><span class="ic">${appTile('tasks')}</span><b>Task Boards</b><small>${tasksLeft} due today</small></a>
      <a class="app" href="../editorix/" data-sso><span class="ic">${appTile('editorix')}</span><b>Editorix</b><small>${ed} in progress</small></a>
      <button class="app" data-tab="links"><span class="ic"><span class="gtile" style="width:52px;height:52px;color:#A5A3FF">${BM_GLYPH(40)}</span></span><b>Bookmarks</b><small>${bmData().length} sections</small></button>
      <a class="app" href="../suflyor/"><span class="ic">${appTile('prompter')}</span><b>Prompter</b><small>Teleprompter</small></a>
      <a class="app" href="../lines/"><span class="ic">${appTile('lines')}</span><b>Lines</b><small>${linesBest() ? 'Best ' + num(linesBest()) : 'Game'}</small></a>
    </div>
    <div class="grp">
      <button data-act="refresh">${ICON.refresh}<span style="flex:1">Refresh data</span><span class="muted small">${S.loadedAt ? 'updated ' + new Date(S.loadedAt).toTimeString().slice(0, 5) : ''}</span></button>
      ${DEMO ? '<a href="./">Leave demo mode</a>' : `<button data-act="signout"><span style="flex:1;color:var(--red)">Sign out</span><span class="muted small">${esc(S.user && S.user.email)}</span></button>`}
    </div>
    <p class="muted small" style="text-align:center;margin-top:14px">My Day ${VERSION}</p>`;
}

/* ---------- Bookmarks: sections in a grid, links inline, comma-separated ---------- */
const BM_ICON = {
  work: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17"/>',
  spark: '<path d="M12 3.5l1.9 5.1a2 2 0 0 0 1.2 1.2l5.1 1.9-5.1 1.9a2 2 0 0 0-1.2 1.2L12 20l-1.9-5.2a2 2 0 0 0-1.2-1.2L3.8 11.7l5.1-1.9a2 2 0 0 0 1.2-1.2z"/>',
  chat: '<path d="M5.5 4.5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4.5 3.5V16.5h0a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/>',
  people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.4-3 2.8-5 5.5-5s5.1 2 5.5 5M15.5 5.5a3.2 3.2 0 0 1 0 6.2M17.5 14.8c1.7.6 2.8 2.3 3 4.7"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 14.5h4"/>',
  plane: '<path d="M10.2 13.8 4 12.2l-.9-.9 1.3-.8 6.3.7L15 7a2.1 2.1 0 0 1 3 3l-4.2 4.3.7 6.3-.8 1.3-.9-.9-1.6-6.2-3.4 3 .3 2.3-1 .9-1.2-2.8L3 17.9l.9-1z"/>',
  heart: '<path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z"/>',
  house: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  cart: '<path d="M3 4.5h2.2l2.1 10.3a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6"/><circle cx="9.5" cy="19.5" r="1"/><circle cx="17" cy="19.5" r="1"/>',
  news: '<path d="M4.5 5.5h11v12a2 2 0 0 0 2 2h-11a2 2 0 0 1-2-2zM15.5 9.5h4v8a2 2 0 0 1-4 0M8 9h4.5M8 12.5h4.5M8 16h4.5"/>',
  code: '<path d="M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.3 5.5l-2.6 13"/>',
  pen: '<path d="M4.5 19.5l1-4 10.3-10.3a2 2 0 0 1 2.9 2.9L8.5 18.5zM14 7l3 3"/>',
  car: '<path d="M3.5 16.2V13a1.6 1.6 0 0 1 1-1.5l2.2-.9 2-3.1a1.8 1.8 0 0 1 1.5-.8h4.2a1.8 1.8 0 0 1 1.4.7l2.5 3.1 1.8.4a1.6 1.6 0 0 1 1.4 1.6v2.7a1 1 0 0 1-1 1h-.6M5.1 17.2H4.5a1 1 0 0 1-1-1M9.4 17.2h5.2M6.7 10.6h11.1M12 6.7v3.9"/><circle cx="7.2" cy="17" r="1.9"/><circle cx="16.8" cy="17" r="1.9"/>',
  robot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V5.2M3.5 12v3.5M20.5 12v3.5M10 16h4"/><circle cx="12" cy="4.3" r="1"/><circle cx="9.5" cy="12.5" r="1.2"/><circle cx="14.5" cy="12.5" r="1.2"/>',
  skull: '<path d="M12 3c-3.7 0-6.3 2.6-6.3 6 0 2 .9 3.4 2.1 4.2V15.5h8.4v-2.3c1.2-.8 2.1-2.2 2.1-4.2 0-3.4-2.6-6-6.3-6zM10.4 15.5v-1.4M13.6 15.5v-1.4M12 11.6l-.8 1.3h1.6z"/><circle cx="9.5" cy="9.3" r="1.4"/><circle cx="14.5" cy="9.3" r="1.4"/><path d="M5 17.6l14 3.6M19 17.6 5 21.2"/><circle cx="4.4" cy="17.4" r=".9"/><circle cx="19.6" cy="17.4" r=".9"/><circle cx="4.4" cy="21.4" r=".9"/><circle cx="19.6" cy="21.4" r=".9"/>',
  film: '<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 3.5v17M16 3.5v17M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4"/>',
  moto: '<circle cx="5.5" cy="16.2" r="3.2"/><circle cx="18.5" cy="16.2" r="3.2"/><path d="M5.5 16.2 8.3 12h3l1.6-2.2h2.6l3 6.4M15.6 9.8l.9-2.3h2.2M6.8 12h5M9.6 16.2h3.9l1.3-2.6H10.6z"/>',
  home: '<path d="M3.5 11 12 4l8.5 7M5.5 9.4V20h13V9.4M15.5 6.2V4.5h2v3.4"/><path d="M10 20v-5h4v5"/>',
  dog: '<path d="M8.3 6.2C9.3 5.1 10.6 4.5 12 4.5s2.7.6 3.7 1.7M8.3 6.2C6 6.4 4.3 8.4 4.3 11c0 1.9.8 3.6 2.2 4.2.8.3 1.5-.3 1.5-1.2V8.8M15.7 6.2c2.3.2 4 2.2 4 4.8 0 1.9-.8 3.6-2.2 4.2-.8.3-1.5-.3-1.5-1.2V8.8M8 8.8V14c0 3.2 1.8 5.5 4 5.5s4-2.3 4-5.5V8.8"/><circle cx="10.3" cy="10.6" r=".6" fill="currentColor"/><circle cx="13.7" cy="10.6" r=".6" fill="currentColor"/><path d="M11 13.6h2l-1 1.1z" fill="currentColor"/><path d="M12 14.7v1.1M10.8 16.6c.4.3.8.4 1.2.4s.8-.1 1.2-.4"/>',
  play: '<circle cx="12" cy="12" r="8.5"/><path d="M10.2 8.8 15.2 12l-5 3.2z"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5z"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0 4.9 5.2l-8.3 8.3a2.1 2.1 0 0 1-3-3l8.3-8.4a4 4 0 0 1-1.9-2.1z"/>'
};
const BM_INK = '#3A3A3C';
const bmSite = (k) => /^site:/.test(k || '') ? k.slice(5) : '';
const bmIc = (k, _c, s = 24) => bmSite(k) ? `<span class="bmic site"><img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(bmSite(k))}&sz=64" width="${s}" height="${s}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{innerHTML:bmIc('globe','',${s})}))"></span>` : `<span class="bmic"><svg viewBox="0 0 24 24" width="${s}" height="${s}" style="color:${BM_INK}" fill="none" stroke="${BM_INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BM_ICON[k]}</svg></span>`;
const BM_DEMO = [
  ['Work', 'work', '#007AFF', 'CLARITY|clarity.cx, SAP for Me|me.sap.com, SAP Community|community.sap.com, Outlook|outlook.office.com, Teams|teams.microsoft.com, LinkedIn|linkedin.com, SharePoint|sharepoint.com, Jira|atlassian.net, SAP BTP Cockpit|account.hana.ondemand.com, Calendly|calendly.com'],
  ['Graip.AI', 'spark', '#AF52DE', 'Website|graip.ai, Demo|graip.ai, Docs|graip.ai, Pitch deck|graip.ai'],
  ['AI', 'chat', '#5856D6', 'Claude|claude.ai, ChatGPT|chatgpt.com, Perplexity|perplexity.ai, Gemini|gemini.google.com'],
  ['Clients', 'people', '#30B0C7', 'CRM|example.com, Proposals|example.com, Contracts|example.com, Shared drive|drive.google.com'],
  ['Finance', 'card', '#34C759', 'Swedbank|swedbank.lv, Revolut|revolut.com, VID EDS|eds.vid.gov.lv, Invoices|example.com'],
  ['Travel', 'plane', '#FF9500', 'airBaltic|airbaltic.com, Marriott Bonvoy|marriott.com, Booking|booking.com, Google Flights|google.com/travel/flights, Riga Airport|riga-airport.com, Skyscanner|skyscanner.net, Airbnb|airbnb.com, Dolomiti Superski|dolomitisuperski.com, Visit Crete|incrediblecrete.gr'],
  ['Health', 'heart', '#FF2D55', 'Whoop|app.whoop.com, Kaloria|jermakov.github.io/taskboards/kaloria, Strava|strava.com, E-veselība|eveseliba.gov.lv'],
  ['Family', 'house', '#FFCC00', 'Family calendar|example.com, E-klase|e-klase.lv, Photos|photos.google.com, Shared notes|example.com'],
  ['Content', 'pen', '#FF6B4A', 'Editorix|jermakov.github.io/taskboards/editorix, Canva|canva.com, Figma|figma.com, LinkedIn posts|linkedin.com'],
  ['Dev', 'code', '#8E8E93', 'GitHub|github.com, Supabase|supabase.com, GitHub Pages|pages.github.com, Claude Code|claude.ai'],
  ['News', 'news', '#FF3B30', 'FT|ft.com, Bloomberg|bloomberg.com, Delfi|delfi.lv, LSM|lsm.lv'],
  ['Shopping', 'cart', '#30B0C7', 'Amazon|amazon.de, IKEA|ikea.lv, Rimi|rimi.lv, Pigu|pigu.lt'],
  ['Car', 'car', '#5E5CE6', 'CSDD|csdd.lv, Leasing|example.com, Insurance|example.com, Service|example.com'],
  ['Watch & listen', 'play', '#BF5AF2', 'Netflix|netflix.com, Spotify|spotify.com, YouTube|youtube.com, Apple TV|tv.apple.com'],
  ['Tools', 'tool', '#A2845E', 'Google Drive|drive.google.com, Notion|notion.so, 1Password|1password.com, Translate|translate.google.com']
].map(([name, icon, color, l], i) => ({ id: 's' + i, name, icon, color, links: l.split(', ').map((x) => { const [t, u] = x.split('|'); return { t, u: 'https://' + u }; }) }));
const BM_GLYPH = (s = 30) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true" fill="currentColor"><path d="M26 10h48a8 8 0 0 1 8 8v74L50 74 18 92V18a8 8 0 0 1 8-8z" opacity=".32"/><path d="M26 10h48a8 8 0 0 1 8 8v20H18V18a8 8 0 0 1 8-8z"/></svg>`;
const bmData = () => S.bm || (S.bm = DEMO ? BM_DEMO.map((s) => ({ ...s, links: s.links.map((l) => ({ ...l })) })) : []);
const bmHost = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
const BM_BACK = '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg>';
const BM_PLUS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
function viewBookmarks() {
  const B = bmData();
  if (S.bmSec) { const s = B.find((x) => x.id === S.bmSec); if (s) return viewBmSection(s); S.bmSec = null; }
  const q = (S.bmq || '').toLowerCase();
  const tiles = B.map((s) => {
    const ls = q ? s.links.filter((l) => l.t.toLowerCase().includes(q) || l.u.includes(q)) : s.links;
    if (q && !ls.length && !s.name.toLowerCase().includes(q)) return '';
    return `<section class="bmt" data-bmopen="${s.id}">
      <div class="bmh">${bmIc(s.icon)}<b>${esc(s.name)}</b></div>
      <p class="bml" data-bsec="${s.id}">${ls.map((l, i) => `<span class="bmi"><a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}</a><i>${i < ls.length - 1 ? ',' : ''}</i></span>`).join(' ') || '<span class="bme">No links yet</span>'}</p>
    </section>`;
  }).join('');
  return `<div class="pad bmpad">
    ${header('', 'Bookmarks', `<button class="rbtn" data-bmadd="" aria-label="Add link">${BM_PLUS}</button>`, 'bookmarks')}
    <label class="bmsearch"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="bmq" type="search" placeholder="Search links" value="${esc(S.bmq || '')}"></label>
    ${!B.length ? `<div class="bmstart"><b>No sections yet</b><p>Create your own, or start with a suggested set you can rename later.</p><button data-bmstarter="1">Add suggested sections</button></div>` : ''}
    <div class="bmgrid">${tiles}${q ? '' : `<button class="bmt bmnew" data-bmnew="1"><span class="bmic plus"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><b>New section</b></button>`}</div>
    ${DEMO ? '<p class="muted small bmnote">Sample sections and links.</p>' : ''}
  </div>`;
}
function viewBmSection(s) {
  return `<div class="pad bmpad">
    <button class="bmback" data-bmback="1">${BM_BACK}Bookmarks</button>
    <div class="hd"><h1 class="ttl"><span class="tglyph">${bmIc(s.icon, '', 30)}</span>${esc(s.name)}</h1><button class="rbtn" data-bmadd="${s.id}" aria-label="Add link to ${esc(s.name)}">${BM_PLUS}</button></div>
    <p class="bmcount">${s.links.length} link${s.links.length === 1 ? '' : 's'}</p>
    <div class="bmlist">${s.links.map((l, i) => `<div class="bmrow">
      <a href="${esc(l.u)}" target="_blank" rel="noopener"><b>${esc(l.t)}</b><span>${esc(bmHost(l.u))}</span></a>
      <button class="bmdel ${S.bmArm === s.id + ':' + i ? 'arm' : ''}" data-bmdel="${i}" aria-label="Delete ${esc(l.t)}">${S.bmArm === s.id + ':' + i ? 'Delete' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 7l.8 11.2a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L17.5 7"/></svg>'}</button>
    </div>`).join('') || '<p class="bmempty">No links yet. Add one with +.</p>'}</div>
    <div class="bmlist bmacts">
      <button data-bmedit="${s.id}">Edit section</button>
      <button class="danger ${S.bmArm === 'sec:' + s.id ? 'arm' : ''}" data-bmdelsec="${s.id}">${S.bmArm === 'sec:' + s.id ? `Tap again to delete “${esc(s.name)}”${s.links.length ? ' and its ' + s.links.length + ' link' + (s.links.length === 1 ? '' : 's') : ''}` : 'Delete section'}</button>
    </div>
  </div>`;
}
/* fit each tile to three lines; when links overflow, end with an ellipsis that opens the section */
function fitBookmarks() {
  document.querySelectorAll('#pg4 .bml').forEach((p) => {
    if (!p.clientWidth || p.dataset.fit === String(p.clientWidth)) return;
    p.dataset.fit = String(p.clientWidth);
    const items = [...p.querySelectorAll('.bmi')];
    items.forEach((x) => { x.hidden = false; });
    p.querySelectorAll('.bmmore').forEach((x) => x.remove());
    const lh = parseFloat(getComputedStyle(p).lineHeight) || 21, max = lh * 3 + 2;
    if (p.scrollHeight <= max) { items.forEach((x, i) => { x.querySelector('i').textContent = i < items.length - 1 ? ',' : ''; }); return; }
    const more = document.createElement('button'); more.className = 'bmmore'; more.dataset.bmopen = p.dataset.bsec; more.setAttribute('aria-label', 'Show all links'); more.textContent = '…';
    p.append(more);
    let n = items.length;
    while (n > 1 && p.scrollHeight > max) { n--; items[n].hidden = true; }
    items.forEach((x, i) => { x.querySelector('i').textContent = i < n - 1 ? ',' : ''; });
  });
}
function secSheet(id) {
  const s = id ? bmData().find((x) => x.id === id) : null;
  S.bmIcon = S.bmIcon || (s ? s.icon : 'work');
  return `<div class="grab"></div>
    <div class="row" style="margin-top:14px"><h2 style="font-size:22px">${s ? 'Edit section' : 'New section'}</h2><button class="rbtn sm" data-act="close" aria-label="Close" style="width:36px;height:36px">×</button></div>
    <form class="bmform" id="secform" data-id="${s ? s.id : ''}" novalidate>
      <input id="secn" type="text" placeholder="Section name" maxlength="60" autocomplete="off" value="${esc(S.bmDraftN != null ? S.bmDraftN : s ? s.name : '')}">
      <p class="sbg">Icon</p>
      <div class="icpick">${BM_PICK.map((k) => `<button type="button" data-bmicon="${k}" class="${k === S.bmIcon ? 'on' : ''}" aria-label="${k}">${bmIc(k, '', 24)}</button>`).join('')}</div>
      <p class="sbg">Or the site’s own icon</p>
      <label class="bmsite ${bmSite(S.bmIcon) ? 'on' : ''}">${bmSite(S.bmIcon) ? bmIc(S.bmIcon, '', 24) : bmIc('globe', '', 24)}<input id="secsite" type="text" inputmode="url" placeholder="Domain, e.g. clarity.cx" autocomplete="off" value="${esc(bmSite(S.bmIcon))}"><button type="button" data-bmsiteok="1">Use</button></label>
      <button class="bmsave" type="submit">${s ? 'Save' : 'Create section'}</button>
    </form>`;
}
const BM_PICK = ['work', 'robot', 'spark', 'chat', 'people', 'card', 'home', 'house', 'dog', 'heart', 'plane', 'car', 'moto', 'film', 'play', 'pen', 'code', 'news', 'cart', 'skull', 'tool', 'globe'];
const BM_STARTER = [['Work', 'work'], ['AI', 'robot'], ['Clients', 'people'], ['Finance', 'card'], ['Travel', 'plane'], ['Health', 'heart'], ['Family', 'house'], ['Content', 'pen'], ['Dev', 'code'], ['News', 'news'], ['Shopping', 'cart'], ['Tools', 'tool']];
const bmTmp = () => 'tmp' + Math.random().toString(36).slice(2);
async function bmDb(p, undo) {
  if (DEMO || !sb) return { data: null };
  const r = await p;
  if (r.error) { console.warn(r.error); toast('Not saved: ' + r.error.message); if (undo) { undo(); bmRedraw(); } }
  return r;
}
async function bmAddLink(sec, t, u) {
  const l = { id: bmTmp(), t, u, pos: sec.links.length ? Math.max(...sec.links.map((x) => x.pos || 0)) + 1 : 0 };
  sec.links.push(l);
  const r = await bmDb(sb && sb.from('bm_links').insert({ section_id: sec.id, title: t, url: u, pos: l.pos }).select('id').single(), () => { sec.links = sec.links.filter((x) => x !== l); });
  if (r.data) l.id = r.data.id;
}
async function bmDelLink(sec, i) {
  const [l] = sec.links.splice(i, 1);
  await bmDb(sb && sb.from('bm_links').delete().eq('id', l.id), () => { sec.links.splice(i, 0, l); });
  return l;
}
async function bmAddSections(list) {
  const B = bmData(); let pos = B.length ? Math.max(...B.map((x) => x.pos || 0)) + 1 : 0;
  const rows = list.map(([name, icon]) => ({ id: DEMO ? bmTmp() : crypto.randomUUID(), name, icon, pos: pos++ }));
  rows.forEach((r) => B.push({ ...r, links: [] }));
  await bmDb(sb && sb.from('bm_sections').insert(rows), () => { S.bm = B.filter((x) => !rows.some((r) => r.id === x.id)); });
  return rows;
}
async function bmEditSection(s, name, icon) {
  const old = { name: s.name, icon: s.icon }; s.name = name; s.icon = icon;
  await bmDb(sb && sb.from('bm_sections').update({ name, icon }).eq('id', s.id), () => Object.assign(s, old));
}
async function bmDelSection(s) {
  const B = bmData(), i = B.indexOf(s); B.splice(i, 1);
  await bmDb(sb && sb.from('bm_sections').delete().eq('id', s.id), () => { B.splice(i, 0, s); });
}
function bmSheet(secId) {
  const B = bmData(); if (!B.length) return secSheet();
  if (!B.some((s) => s.id === S.bmSel)) S.bmSel = null;
  S.bmSel = secId || S.bmSel || B[0].id;
  const sel = B.find((s) => s.id === S.bmSel) || B[0];
  return `<div class="grab"></div>
    <div class="row" style="margin-top:14px"><h2 style="font-size:22px">Add link</h2><button class="rbtn sm" data-act="close" aria-label="Close" style="width:36px;height:36px">×</button></div>
    <form class="bmform" id="bmform" novalidate>
      <input id="bmt" type="text" placeholder="Name" autocomplete="off" value="${esc(S.bmDraftT || '')}">
      <input id="bmu" type="url" inputmode="url" placeholder="Link — https://…" autocomplete="off" value="${esc(S.bmDraftU || '')}">
      <p class="sbg">Section</p>
      <div class="bmpick">${B.map((s) => `<button type="button" data-bmsec="${s.id}" class="${s.id === sel.id ? 'on' : ''}">${bmIc(s.icon, '', 22)}<span>${esc(s.name)}</span></button>`).join('')}</div>
      <button class="bmsave" type="submit">Add to ${esc(sel.name)}</button>
    </form>`;
}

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
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  wine: '<path d="M8 3.5h8l-.5 5a3.5 3.5 0 0 1-7 0zM12 12v8.5M8.5 20.5h7"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r=".9"/><circle cx="4.8" cy="12" r=".9"/><circle cx="4.8" cy="17.5" r=".9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>'
};
const pIc = (k, c = 'currentColor') => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PI[k]}</svg>`;
/* one list of steps for the whole day, built from every app */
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
  const tasks = tasksFor(TODAY), over = tasks.filter((t) => t.due < TODAY);
  const tom = tasksFor(TOM).length;
  const alc = (S.d.alcohol || []).some((a) => a.day === TODAY && Number(a.units || a.drinks || 0) > 0);
  const ev = agendaOn(TODAY).filter((e) => e.kind !== 'hol');
  const pd = (id, auto) => { const c = S.checks[id]; return c === 1 ? true : c === 3 ? false : !!auto; };
  const out = [
    { id: 'weigh', act: 'link', href: '../kaloria/', at: '07:00', sec: 'm', ic: 'scale', app: 'Kaloria', t: 'Weigh in', s: weighed ? 'Logged today' : 'Before breakfast, after the bathroom', done: pd('weigh', weighed) },
    { id: 'water', rm: 1, at: '07:05', sec: 'm', ic: 'drop', app: 'Routine', t: 'Glass of water', s: 'Before coffee', done: pd('water', false) },
    { id: 'mset', act: 'morning', at: '07:15', sec: 'm', ic: 'bolt', app: 'Kaloria · Morning', t: 'Morning set', s: mDone ? (daySkipped(D) ? 'Skipped' : 'Done — ' + morningStreak(mState()) + '-day streak') : mLeft + ' exercise' + (mLeft === 1 ? '' : 's') + ' left · about 12 min', done: pd('mset', mDone), open: 'morning' },
    { id: 'vit_am', rm: 1, at: '07:40', sec: 'm', ic: 'pill', app: 'Routine', t: 'Morning vitamins', s: 'With breakfast', done: pd('vit_am', false) },
    { id: 'bfast', act: 'link', href: '../kaloria/', at: '08:00', sec: 'm', ic: 'fork', app: 'Kaloria', t: 'Log breakfast', s: ate.has('breakfast') ? 'Logged' : 'Photo, voice or search', done: pd('bfast', ate.has('breakfast')) },
    ...ev.map((e, i) => ({ id: 'ev' + i, at: e.time || '', sec: 'd', ic: 'cal', app: 'Calendar', t: e.t, s: e.s, color: e.c, done: pd('ev' + i, e.time ? pMin(e.time) + 60 < pNow() : false), info: !e.time })),
    { id: 'focus', act: 'tasks', at: '09:30', sec: 'd', ic: 'task', app: 'Task Boards', t: 'Focus: top 3 tasks', s: tasks.length + ' due today' + (over.length ? ' · ' + over.length + ' overdue' : ''), tasks: tasks.slice(0, 3), done: tasks.length === 0 },
    { id: 'lunch', act: 'link', href: '../kaloria/', at: '13:00', sec: 'd', ic: 'fork', app: 'Kaloria', t: 'Log lunch', s: ate.has('lunch') ? 'Logged' : num(Math.max(0, k.left)) + ' kcal left · ' + Math.max(0, (set.protein_g || 150) - mc.p) + ' g protein to go', done: pd('lunch', ate.has('lunch')) },
    { id: 'move', act: 'page2', at: '17:00', sec: 'd', ic: 'run', app: 'Kaloria · Whoop', t: sn && sn.gap > 0.3 ? 'Move — strain ' + num(sn.gap, 1) + ' to go' : 'Move', s: sn && sn.gap > 0.3 ? sn.tips[0] : 'Close the rings', done: pd('move', ak >= ag && steps >= sg && (!sn || sn.gap <= 0.3)), rings: [[ak, ag, '#FF9500', 'Move'], [steps, sg, '#0093E7', 'Steps'], sn ? [sn.cur, sn.tgt, '#0093E7', 'Strain'] : null].filter(Boolean) },
    { id: 'dinner', act: 'link', href: '../kaloria/', at: '19:00', sec: 'e', ic: 'fork', app: 'Kaloria', t: 'Log dinner', s: ate.has('dinner') ? 'Logged' : 'Budget ' + num(Math.max(0, k.left)) + ' kcal', done: pd('dinner', ate.has('dinner')) },
    { id: 'alc', rm: 1, at: '20:00', sec: 'e', ic: 'wine', app: 'Kaloria', t: 'Alcohol-free evening', s: alc ? 'Logged a drink today' : 'Keeps tomorrow’s recovery green', done: pd('alc', false) },
    { id: 'plan', rm: 1, at: '21:00', sec: 'e', ic: 'list', app: 'Task Boards', t: 'Plan tomorrow', s: tom ? tom + ' tasks on Tomorrow' : 'Move tasks to Tomorrow', done: pd('plan', false) },
    { id: 'wind', rm: 1, at: bt ? pHM(pMin(bt.at) - 45) : '22:30', sec: 'e', ic: 'moon', app: 'Routine', t: 'Wind down · bedtime vitamins', s: 'Screens off, dim the lights', done: pd('wind', false) },
    { id: 'bed', rm: 1, at: bt ? bt.at : '23:30', sec: 'e', ic: 'moon', app: 'Kaloria', t: 'Lights out', s: bt ? fmtH(bt.need) + ' of sleep needed' : 'Sleep goal 7 h', done: pd('bed', false) }
  ];
  return out.map((x) => Object.assign(x, { m: x.at ? pMin(x.at) : x.sec === 'd' ? 540 : 0, gone: S.checks[x.id] === 2 })).sort((a, b) => a.m - b.m);
}
const pRing = (cur, goal, color) => { const C = 2 * Math.PI * 15, f = goal ? Math.min(1, cur / goal) : 0; return `<svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="15" fill="none" stroke="#EFEFF4" stroke-width="5"/>${f > 0 ? `<circle cx="19" cy="19" r="15" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(f * C).toFixed(1)} 200" transform="rotate(-90 19 19)"/>` : ''}</svg>`; };
const PX = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const PCHEV = (up) => `<svg class="schev ${up ? 'up' : ''}" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
let pSnz = {};
try { const x = JSON.parse(localStorage.getItem('myday.snooze') || 'null'); if (x && x.day === TODAY) pSnz = x.v || {}; } catch (e) {}
function pSaveSnz() { try { localStorage.setItem('myday.snooze', JSON.stringify({ day: TODAY, v: pSnz })); } catch (e) {} }
function pStep(x) {
  const now = pNow(), late = !x.done && !x.info && x.at && x.m + 45 < now && x.id !== 'focus' && x.id !== 'move';
  const mOpen = x.id === 'mset' && (S.mopen != null ? S.mopen : !x.done);
  const extra = x.tasks ? `<div class="ptasks">${x.tasks.map((t) => { const on = S.tdone && S.tdone[t.id]; return `<button class="ptask" data-ptask="${esc(String(t.id))}"><span class="pbox ${on ? 'on' : ''}">${on ? ICON.check : ''}</span><span class="pt ${on ? 'd' : ''}">${esc(t.title)}</span><i style="background:${t.color}"></i>${t.due < TODAY ? '<em>overdue</em>' : ''}</button>`; }).join('') || '<p class="psub" style="margin-left:0">Nothing due today.</p>'}${x.tasks.length ? `<button class="pmore" data-page="1">All tasks on Task Boards</button>` : ''}</div>`
    : x.rings ? `<div class="prings">${x.rings.map(([c, g, col, l]) => `<div>${pRing(c, g, col)}<span><b>${l === 'Strain' ? num(c, 1) : num(c)}</b> / ${l === 'Strain' ? num(g, 1) : num(g)}<small>${l}</small></span></div>`).join('')}</div>` : '';
  const lead = x.info ? `<span class="pdot" style="${x.color ? 'background:' + x.color : ''}"></span>`
    : x.id === 'mset' || x.id === 'focus' || x.id === 'move' ? `<span class="pchk ro ${x.done ? 'on' : ''}">${x.done ? ICON.check : ''}</span>`
    : `<button class="pchk ${x.done ? 'on' : ''}" data-pchk="${x.id}" aria-label="${esc(x.t)}: ${x.done ? 'done' : 'not done'}">${x.done ? ICON.check : ''}</button>`;
  return `<div class="pstep ${x.done ? 'done' : ''} ${late ? 'late' : ''}" id="ps-${x.id}">
    ${lead}
    <div class="pbody"><div class="ptop"><span class="pic">${pIc(x.ic)}</span><b>${esc(x.t)}</b>${x.at ? `<span class="pat">${x.at}</span>` : ''}${x.rm ? `<button class="prm" data-prm="${x.id}" aria-label="Not today: ${esc(x.t)}">${PX}</button>` : ''}${x.id === 'mset' ? `<button class="pexp" data-mexp="1" aria-label="${mOpen ? 'Hide' : 'Show'} the morning set">${PCHEV(mOpen)}</button>` : ''}</div>
      <p class="psub">${esc(x.s)}${late ? ' · <span class="plate">late</span>' : ''}</p><p class="papp">${esc(x.app)}</p>${extra}</div>
  </div>${mOpen ? `<div class="pmorning">${viewMorningBlock()}</div>` : ''}`;
}
function pAction(x) {
  if (x.act === 'link') return `<a class="pgo" href="${x.href}" data-sso>${x.id === 'weigh' ? 'Open Kaloria' : 'Log it'}</a>`;
  if (x.act === 'morning') return `<button class="pgo" data-pgo="mset">Start</button>`;
  if (x.act === 'tasks') return `<button class="pgo" data-pgo="focus">Show tasks</button>`;
  if (x.act === 'page2') return `<button class="pgo" data-page="2">Open Kaloria</button>`;
  if (x.info) return '';
  return `<button class="pgo" data-pchk="${x.id}">Done</button>`;
}
function viewNow(F) {
  const now = pNow();
  const open = F.filter((x) => !x.done && !x.info && !x.gone);
  const live = open.filter((x) => !(pSnz[x.id] > now));
  const span = (x) => (x.id === 'focus' || x.id === 'move' ? 1080 : x.m + 60);
  const cur = live.find((x) => x.m <= now + 30 && now <= span(x)) || live.find((x) => x.m > now) || live.filter((x) => x.m <= now).pop() || live[0];
  const missed = live.filter((x) => x !== cur && x.at && x.m < now - 60 && x.id !== 'focus' && x.id !== 'move');
  const nxt = cur ? live.filter((x) => x !== cur && x.m >= cur.m)[0] : null;
  const upEv = F.filter((x) => x.app === 'Calendar' && x.at && x.m > now && x.m - now <= 90)[0];
  if (!cur) return `<div class="pnow done"><span class="plab">Now</span><b>${open.length ? 'All snoozed for now.' : 'Day complete.'}</b><p>${open.length ? 'They come back within the hour.' : 'Everything is done — sleep on time.'}</p></div>`;
  return `<div class="pnow"><span class="plab">${cur.m > now + 30 ? 'Next at ' + cur.at : cur.m + 45 < now && span(cur) < now ? 'Overdue' : 'Now'} · ${esc(cur.app)}</span>
    <div class="pnowr"><span class="pic big">${pIc(cur.ic, '#fff')}</span><div><b>${esc(cur.t)}</b><p>${esc(cur.s)}</p></div></div>
    <div class="pnowb">${pAction(cur)}<button class="plater" data-plater="${cur.id}">Later</button></div>
    ${upEv && upEv !== cur ? `<p class="pnext">In ${upEv.m - now} min · ${esc(upEv.t)}</p>` : nxt ? `<p class="pnext">Next · ${nxt.at ? nxt.at + ' · ' : ''}${esc(nxt.t)}</p>` : ''}
    ${missed.length ? `<p class="pnext">Still open from earlier: ${missed.map((x) => esc(x.t)).join(', ')}</p>` : ''}
  </div>`;
}
function dayScore() {
  const F = S.d ? dayFlow().filter((x) => !x.info && !x.gone) : [];
  return { done: F.filter((x) => x.done).length, total: F.length, items: F };
}
function viewMyDay() {
  S.open = S.open && S.open.day === TODAY ? S.open : { day: TODAY };
  const F = dayFlow();
  const secs = [['m', 'Morning', 'var(--amber)', 'sun'], ['d', 'Daytime', 'var(--green)', 'run'], ['e', 'Evening', 'var(--indigo)', 'moon']];
  return `<div class="pad">${header('', 'My Day', `<button class="rbtn" data-act="refresh" aria-label="Refresh">${ICON.refresh}</button>`, 'home')}
    ${viewNow(F)}
    ${secs.map(([k, l, c, ic]) => {
      const all = F.filter((x) => x.sec === k), L = all.filter((x) => !x.gone), gone = all.filter((x) => x.gone);
      const chk = L.filter((x) => !x.info), dn = chk.filter((x) => x.done).length, done = chk.length > 0 && dn === chk.length;
      const open = !done || S.open[k];
      return `<div class="card list psec ${open ? '' : 'collapsed'}"><button class="row sechd" data-sec="${k}" ${done ? '' : 'disabled'} aria-expanded="${open}"><span class="lab" style="color:${c}">${pIc(ic, 'currentColor')}${l}${done ? '<span class="donechip">Done</span>' : ''}</span><span class="muted" style="font-size:15px;font-weight:600;display:flex;align-items:center;gap:6px">${dn}/${chk.length}${done ? PCHEV(open) : ''}</span></button>
        ${open ? L.map(pStep).join('') : ''}
        ${open && gone.length ? `<div class="gone"><span>Not today: ${gone.map((x) => esc(x.t)).join(', ')}</span>${gone.map((x) => `<button data-prestore="${x.id}">Restore${gone.length > 1 ? ' ' + esc(x.t.split(' ')[0].toLowerCase()) : ''}</button>`).join('')}</div>` : ''}
      </div>`; }).join('')}
    <p class="muted small" style="text-align:center">Meals, weigh-in, the morning set and the move goals tick themselves from Kaloria. × — not today.</p>
  </div>`;
}
/* mark a Task Boards task done: compare-and-swap on the task_boards row, Task Boards merges by task id */
async function tbSetDone(id, done) {
  if (DEMO || !sb || !S.user) return true;
  for (let i = 0; i < 3; i++) {
    const { data: row, error } = await sb.from('task_boards').select('data,updated_at').eq('user_id', S.user.id).maybeSingle();
    if (error || !row) { toast('Not saved: ' + (error ? error.message : 'no boards')); return false; }
    const d = row.data; let hit = null;
    (d.boards || []).forEach((b) => (b.tasks || []).forEach((t) => { if (String(t.id) === String(id)) hit = t; }));
    if (!hit) { toast('Task not found — it may have moved'); return false; }
    if (done) { hit.done = true; hit.doneAt = Date.now(); } else { hit.done = false; delete hit.doneAt; }
    const now = new Date().toISOString();
    const r = await sb.from('task_boards').update({ data: d, device: 'myday', updated_at: now }).eq('user_id', S.user.id).eq('updated_at', row.updated_at).select('updated_at');
    if (r.error) { toast('Not saved: ' + r.error.message); return false; }
    if (r.data && r.data.length) { S.d.boards = d; return true; }
  }
  toast('Task Boards is busy — try again'); return false;
}
function pRedraw() { const p = document.getElementById('pg0'); if (!p) return; const y = p.scrollTop; p.innerHTML = viewMyDay(); p.scrollTop = y; syncSide(); }
function syncSide() { const m = document.querySelector('.snav [data-tab="home"] .meta'); if (m) { const sc = dayScore(); m.textContent = sc.done + '/' + sc.total; } }
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-pchk],[data-plater],[data-ptask],[data-prm],[data-prestore],[data-pgo],[data-mexp]'); if (!t || !S.d) return;
  e.stopPropagation();
  const F = dayFlow();
  if (t.dataset.pchk) {
    const x = F.find((y) => y.id === t.dataset.pchk); if (!x) return;
    const auto = (() => { const c = S.checks[x.id]; delete S.checks[x.id]; const a = dayFlow().find((y) => y.id === x.id).done; if (c != null) S.checks[x.id] = c; return a; })();
    if (x.done) { if (auto) S.checks[x.id] = 3; else delete S.checks[x.id]; } else { if (auto) delete S.checks[x.id]; else S.checks[x.id] = 1; }
    if (navigator.vibrate) navigator.vibrate(8);
    saveChecks(); pRedraw(); return;
  }
  if (t.dataset.prm) { S.checks[t.dataset.prm] = 2; saveChecks(); pRedraw(); return; }
  if (t.dataset.prestore) { delete S.checks[t.dataset.prestore]; saveChecks(); pRedraw(); return; }
  if (t.dataset.plater) { pSnz[t.dataset.plater] = pNow() + 60; pSaveSnz(); toast('Snoozed for an hour'); pRedraw(); return; }
  if (t.dataset.mexp) { const x = F.find((y) => y.id === 'mset'); S.mopen = !(S.mopen != null ? S.mopen : !x.done); pRedraw(); return; }
  if (t.dataset.pgo) {
    if (t.dataset.pgo === 'mset') S.mopen = true;
    pRedraw();
    const el = document.getElementById('ps-' + t.dataset.pgo); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (t.dataset.ptask) {
    const id = t.dataset.ptask; S.tdone = S.tdone || {};
    const on = !S.tdone[id]; S.tdone[id] = on; pRedraw();
    if (navigator.vibrate) navigator.vibrate(8);
    const ok = await tbSetDone(id, on);
    if (!ok) { S.tdone[id] = !on; pRedraw(); } else if (on) toast('Task completed');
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
      <label class="sr" for="pw">Password</label>
      <input type="password" id="pw" placeholder="Password" autocomplete="current-password" required>
      <button class="btn" type="submit">Sign in</button>
      <p class="err" id="aerr" role="alert"></p>
      <a class="llink" href="?demo">Demo mode</a>
    </form>
  </main>`;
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
  const sso = e.target.closest('a[data-sso]');
  if (sso && sb && !DEMO) {
    e.preventDefault();
    const { data } = await sb.auth.getSession();
    const ss = data && data.session;
    const u = new URL(sso.getAttribute('href'), location.href);
    if (ss) u.hash = 'access_token=' + encodeURIComponent(ss.access_token) + '&refresh_token=' + encodeURIComponent(ss.refresh_token) + '&expires_in=' + Math.max(60, (ss.expires_at || 0) - Math.floor(Date.now() / 1000)) + '&token_type=bearer&type=sso';
    location.href = u.href;
    return;
  }
  const t = e.target.closest('[data-bmsiteok],[data-bmadd],[data-bmsec],[data-bmnew],[data-bmedit],[data-bmdelsec],[data-bmicon],[data-bmstarter],[data-bmopen],[data-bmback],[data-bmdel],[data-sec],[data-chk],[data-rm],[data-restore],[data-tab],[data-page],[data-act],[data-cal],[data-who],[data-mact],[data-mtip],[data-mday],[data-mnav],#scrim');
  if (!t) return;
  if (t.id === 'scrim') return closeSheet();
  if (t.dataset.mact) { if (t.disabled) return; return morningAct(t.dataset.mact, Object.assign({}, t.dataset)); }
  if (t.dataset.mtip) { MS.mtip = MS.mtip === t.dataset.mtip ? null : t.dataset.mtip; render(); return; }
  if (t.dataset.mday) { MS.mday = t.dataset.mday; render(); return; }
  if (t.dataset.mnav) { const n = addK(curMorningKey(), Number(t.dataset.mnav)); MS.mday = n >= TODAY ? null : n; render(); return; }
  if (t.dataset.act === 'rest0') { clearInterval(restTimer); const rb = document.getElementById('restBox'); if (rb) rb.hidden = true; return; }
  if (t.dataset.chk) {
    const id = t.dataset.chk;
    const it = routine().find((i) => i.id === id); if (!it) return;
    if (it.st === 1) { if (it.auto) S.checks[id] = 3; else delete S.checks[id]; }
    else { if (it.auto) delete S.checks[id]; else S.checks[id] = 1; }
    if (navigator.vibrate) navigator.vibrate(8);
    saveChecks(); render(); return;
  }
  if (t.dataset.bmadd != null) { S.bmDraftT = S.bmDraftU = ''; $('#sheet').innerHTML = bmSheet(t.dataset.bmadd || S.bmSec); $('#sheet').classList.add('bmx'); $('#scrim').classList.add('bmx'); openSheet(); setTimeout(() => { const i = $('#bmt'); if (i) i.focus(); }, 350); return; }
  if (t.dataset.bmsec) { S.bmDraftT = $('#bmt').value; S.bmDraftU = $('#bmu').value; $('#sheet').innerHTML = bmSheet(t.dataset.bmsec); return; }
  if (t.dataset.bmopen) { if (e.target.closest('.bml a')) return; S.bmSec = t.dataset.bmopen; S.bmArm = null; bmRedraw(); $('#pg4').scrollTop = 0; return; }
  if (t.dataset.bmback) { S.bmSec = null; S.bmArm = null; bmRedraw(); return; }
  if (t.dataset.bmdel != null) { const k = S.bmSec + ':' + t.dataset.bmdel;
    if (S.bmArm !== k) { S.bmArm = k; bmRedraw(); return; }
    const s = bmData().find((x) => x.id === S.bmSec); S.bmArm = null; const p = bmDelLink(s, Number(t.dataset.bmdel)); bmRedraw(); const gone = await p; toast('Deleted ' + gone.t); return; }
  if (t.dataset.bmnew || t.dataset.bmedit) { S.bmIcon = null; S.bmDraftN = null; $('#sheet').innerHTML = secSheet(t.dataset.bmedit); $('#sheet').classList.add('bmx'); $('#scrim').classList.add('bmx'); openSheet(); setTimeout(() => { const i = $('#secn'); if (i && !t.dataset.bmedit) i.focus(); }, 350); return; }
  if (t.dataset.bmsiteok) { const v = $('#secsite').value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(v)) { $('#secsite').focus(); return toast('Type a domain, e.g. clarity.cx'); }
    S.bmIcon = 'site:' + v; S.bmDraftN = $('#secn').value; $('#sheet').innerHTML = secSheet($('#secform').dataset.id); return; }
  if (t.dataset.bmicon) { S.bmIcon = t.dataset.bmicon; S.bmDraftN = $('#secn').value; $('#sheet').innerHTML = secSheet($('#secform').dataset.id); return; }
  if (t.dataset.bmstarter) { await bmAddSections(BM_STARTER); bmRedraw(); toast('12 sections added'); return; }
  if (t.dataset.bmdelsec) { const k = 'sec:' + t.dataset.bmdelsec;
    if (S.bmArm !== k) { S.bmArm = k; bmRedraw(); return; }
    const s = bmData().find((x) => x.id === t.dataset.bmdelsec); S.bmArm = null; S.bmSec = null; await bmDelSection(s); bmRedraw(); toast('Deleted ' + s.name); return; }
  if (t.dataset.sec) { S.open = S.open && S.open.day === TODAY ? S.open : { day: TODAY }; S.open[t.dataset.sec] = !S.open[t.dataset.sec]; render(); return; }
  if (t.dataset.rm) { S.checks[t.dataset.rm] = 2; saveChecks(); render(); toast('Removed for today'); return; }
  if (t.dataset.restore) { delete S.checks[t.dataset.restore]; saveChecks(); render(); return; }
  if (t.dataset.tab) {
    const tab = t.dataset.tab;
    if (tab === 'more') { $('#sheet').innerHTML = viewMore(); $('#sheet').classList.remove('bmx'); $('#scrim').classList.remove('bmx'); return openSheet(); }
    if (tab === 'links') { closeSheet(); go('home', 4); setTimeout(fitBookmarks, 30); setTimeout(fitBookmarks, 500); return; }
    if (tab === 'health' && (t.dataset.full || (S.tab === 'home' && S.page === 2 && !isDesk()))) return go('health', S.page);
    return go('home', PAGE_OF[tab]);
  }
  if (t.dataset.page) return goPage(Number(t.dataset.page));
  if (t.dataset.cal) { S.calMonth = new Date(S.calMonth.getFullYear(), S.calMonth.getMonth() + Number(t.dataset.cal), 1); render(); return; }
  if (t.dataset.who) { S.calWho = t.dataset.who; render(); return; }
  if (t.dataset.act === 'refresh') { closeSheet(); toast('Refreshing…'); await load(); return; }
  if (t.dataset.act === 'close') return closeSheet();
  if (t.dataset.act === 'signout') { await sb.auth.signOut({ scope: 'local' }); S.user = null; S.d = null; render(); }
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
const POS = (tab, page) => (tab === 'home' ? page : 2.5);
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
document.addEventListener('input', (e) => { if (e.target.id === 'bmq') { S.bmq = e.target.value; const sc = $('#pg4'); sc.innerHTML = viewBookmarks(); fitBookmarks(); const i = $('#bmq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); return; } if (e.target.classList.contains('qai')) e.target.closest('.qa').classList.toggle('has', !!e.target.value.trim()); });
addEventListener('resize', () => requestAnimationFrame(fitBookmarks));
function bmRedraw() { const sc = $('#pg4'); if (sc) { sc.innerHTML = viewBookmarks(); fitBookmarks(); } const sb = document.querySelector('.snav [data-tab="links"] .meta'); if (sb) sb.textContent = bmData().reduce((t, s) => t + s.links.length, 0) + ' links'; }
document.addEventListener('submit', (e) => {
  if (e.target.id === 'secform') {
    e.preventDefault();
    const n = $('#secn').value.trim(); if (!n) { $('#secn').focus(); return toast('Name the section'); }
    const id = e.target.dataset.id, icon = S.bmIcon || 'work';
    closeSheet();
    if (id) { const s = bmData().find((x) => x.id === id); bmEditSection(s, n, icon).then(bmRedraw); toast('Saved'); }
    else { bmAddSections([[n, icon]]).then(bmRedraw); toast('Created ' + n); }
    S.bmIcon = null; S.bmDraftN = null; bmRedraw(); return;
  }
  if (e.target.id !== 'bmform') return;
  e.preventDefault();
  let u = $('#bmu').value.trim(), n = $('#bmt').value.trim();
  if (!u) { $('#bmu').focus(); return toast('Paste a link'); }
  if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u;
  try { new URL(u); } catch (err) { $('#bmu').focus(); return toast('That doesn’t look like a link'); }
  const s = bmData().find((x) => x.id === S.bmSel);
  const p = bmAddLink(s, n || bmHost(u), u); S.bmDraftT = S.bmDraftU = '';
  closeSheet(); bmRedraw(); toast('Added to ' + s.name); p.then(bmRedraw);
}, true);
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

window.matchMedia(DESK_Q).addEventListener('change', () => { if (S.d) render(); });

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
  sbMount();
  if (DEMO) { S.user = { id: 'demo', email: 'demo' }; await load(); return; }
  if (!sb) { render(); return; }
  const { data } = await sb.auth.getSession();
  S.user = data.session ? data.session.user : null;
  render();
  if (S.user) load();
  sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_OUT') { S.user = null; render(); } else if (session) S.user = session.user; });
})();
