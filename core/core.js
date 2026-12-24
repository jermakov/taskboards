/* Jermakov Stack core: language, app switcher, shared settings, offline.
   Loaded first in <head> of every app:
   <script src="../core/core.js" data-app="kaloria" data-native="ru"></script>
   data-native is the language the app's own strings are written in. */
(function () {
  'use strict';
  const me = document.currentScript;
  const ROOT = new URL('../', me.src).href;
  const APP = me.dataset.app, NATIVE = me.dataset.native || 'ru';
  const TOKEN_KEY = 'sb-rdpuoqqkeyeonumkzxru-auth-token';
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const LANG = get('jk.lang') === 'en' ? 'en' : 'ru';
  document.documentElement.lang = LANG;

  /* ---------- language ---------- */
  const DICT = new Map();
  const missing = new Set();
  function JT(s) {
    if (LANG === NATIVE) return s;
    const v = DICT.get(s);
    if (v == null) { missing.add(s); return s; }
    return v;
  }
  /* pl(5, 'день', 'дня', 'дней'): forms are given in the app's native language */
  function pl(n, one, few, many) {
    n = Math.abs(Math.trunc(n));
    if (LANG === 'en') return JT(n === 1 ? one : many);
    const a = n % 10, b = n % 100;
    return JT(a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many);
  }
  const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
  /* one pass over the static markup, before the app script runs */
  function dom(root) {
    if (LANG === NATIVE) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) continue;
      const k = n.nodeValue.trim();
      if (k && DICT.has(k)) n.nodeValue = n.nodeValue.replace(k, () => DICT.get(k));
    }
    root.querySelectorAll('[aria-label],[placeholder],[title],[alt]').forEach((el) => ATTRS.forEach((a) => {
      const k = el.getAttribute(a);
      if (k && DICT.has(k)) el.setAttribute(a, DICT.get(k));
    }));
  }

  /* ---------- apps ---------- */
  const ru = LANG === 'ru';
  const APPS = [
    { id: 'myday', path: 'myday/', name: 'My Day' },
    { id: 'boards', path: '', name: ru ? 'Таски-Доски' : 'Task Boards' },
    { id: 'kaloria', path: 'kaloria/', name: 'Kaloria' },
    { id: 'calendar', path: 'calendar/', name: ru ? 'Календарь' : 'Calendar' },
    { id: 'editorix', path: 'editorix/', name: 'Editorix' },
    { id: 'bookmarks', path: 'bookmarks/', name: ru ? 'Закладки' : 'Bookmarks' },
    { id: 'lines', path: 'lines/', name: 'Lines' }
  ];
  const cur = APPS.find((a) => a.id === APP);
  const icon = (id) => ROOT + 'core/icons/' + id + '.png';
  const url = (id) => ROOT + APPS.find((a) => a.id === id).path;
  const L = ru
    ? { sw: 'Переключить раздел', close: 'Закрыть', set: 'Настройки', acc: 'аккаунт', lang: 'Язык', out: 'Выйти', outq: 'Нажми ещё раз, чтобы выйти', me: 'Аккаунт', none: 'Вход не выполнен', upd: 'Обновить приложение', back: 'Назад', nav: 'Разделы' }
    : { sw: 'Switch app', close: 'Close', set: 'Settings', acc: 'account', lang: 'Language', out: 'Sign out', outq: 'Tap again to sign out', me: 'Account', none: 'Not signed in', upd: 'Update the app', back: 'Back', nav: 'Apps' };

  /* how often each app is opened, per day, on this device: My Day lists the apps in that order */
  const DEMO = new URLSearchParams(location.search).has('demo'), GAP = 10 * 60000;
  const dayNo = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  function usage() { try { const u = JSON.parse(get('jk.use')); if (u && typeof u === 'object') return u; } catch (e) { /* nothing counted yet */ } return {}; }
  /* one visit: coming from another app, or back after ten minutes; a reload is not a new visit */
  function visit(from) {
    if (DEMO || launch) return;
    const u = usage(), t = Date.now(), a = u[APP] || (u[APP] = { d: {}, t: 0 }), n = dayNo();
    if (from !== APP || t - a.t > GAP) a.d[n] = (a.d[n] || 0) + 1;
    a.t = t;
    for (const id in u) for (const k in u[id].d) if (n - k > 6) delete u[id].d[k];
    set('jk.use', JSON.stringify(u));
  }
  function byUse() {
    const u = usage(), st = statuses(), n = dayNo();
    const sum = (id) => Object.entries((u[id] || {}).d || {}).reduce((s, [k, v]) => s + (n - k <= 6 ? v : 0), 0);
    return APPS.map((a, i) => ({ id: a.id, name: a.name, text: (st[a.id] || {}).t || '', url: ROOT + a.path, icon: icon(a.id), n: sum(a.id), t: (u[a.id] || {}).t || 0, alert: !!(st[a.id] && st[a.id].a), i }))
      .sort((a, b) => b.n - a.n || (a.n ? b.t - a.t : 0) || a.i - b.i);
  }
  /* a cold start on My Day (the home-screen icon) opens the list of all apps first; nothing is counted until one is chosen */
  let live = true;
  try { live = !!sessionStorage.getItem('jk.live'); sessionStorage.setItem('jk.live', '1'); } catch (e) { /* no storage: straight to the app */ }
  let launch = APP === 'myday' && !live;
  visit(get('jk.cur'));
  let hid = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hid = Date.now(); else if (hid && Date.now() - hid > GAP) visit(null); });

  if (APP !== get('jk.cur')) { set('jk.prev', get('jk.cur')); set('jk.cur', APP); }

  /* a short status line per app, shown in the panel; only today's values count */
  const day = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function statuses() { try { const s = JSON.parse(get('jk.status')); if (s && s.day === day() && s.lang === LANG) return s.v; } catch (e) { /* no statuses yet */ } return {}; }
  function status(id, text, alert) {
    const v = statuses();
    if (v[id] && v[id].t === text && !!v[id].a === !!alert) return;
    v[id] = { t: text, a: alert ? 1 : 0 };
    set('jk.status', JSON.stringify({ day: day(), lang: LANG, v }));
    paint();
  }

  /* ---------- account ---------- */
  function session() { try { return JSON.parse(get(TOKEN_KEY)); } catch (e) { return null; } }
  async function signOut() {
    const s = session(), cfg = window.BOARDS_CFG || {};
    if (s && s.access_token && cfg.url) {
      try { await fetch(cfg.url + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: cfg.anon, Authorization: 'Bearer ' + s.access_token } }); } catch (e) { /* offline: the local copy is removed anyway */ }
    }
    try {
      Object.keys(localStorage).filter((k) => k === TOKEN_KEY || k === 'jk.status' || k === 'jk.owner' || k === 'cache' || k === 'boards-demo-v3' || /^boards-(base|synced)-|^boards-snap$/.test(k)).forEach((k) => localStorage.removeItem(k));
    } catch (e) { /* nothing to clear */ }
    location.reload();
  }

  /* ---------- switcher ---------- */
  const DESK = window.matchMedia('(min-width: 900px)');
  let shadow, host, open = false, view = 'apps', allowed = true, armed = false;
  const CSS = `
:host{all:initial;position:fixed;inset:0;pointer-events:none;z-index:var(--jk-z,30);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text',Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;color-scheme:light dark;
--card:rgba(255,255,255,.97);--ink:#1C1C1E;--ink2:#636366;--fill:#E9E9EE;--blue:#0062CC}
:host(.open){z-index:2147483000}
@media(prefers-color-scheme:dark){:host(.dk){--card:rgba(36,36,38,.97);--ink:#fff;--ink2:#A1A1A8;--fill:#3A3A3C;--blue:#5AB0FF}}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
button,a{font:inherit;color:inherit;border:0;background:none;padding:0;margin:0;text-decoration:none;cursor:pointer;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
:focus-visible{outline:3px solid #0A84FF;outline-offset:2px}
.fab{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:56px;height:56px;border-radius:28px;background:#2F4459;box-shadow:0 0 0 2px rgba(255,255,255,.9),0 6px 20px rgba(10,15,28,.34);pointer-events:auto;touch-action:manipulation;transition:transform .2s,opacity .2s;color:#fff}
.fab img{display:block;width:56px;height:56px;border-radius:28px;pointer-events:none}
.fab svg{display:block;margin:14px}
.fab:active{transform:scale(.93)}
.fab i{position:absolute;right:-1px;top:-1px;width:14px;height:14px;border-radius:9px;border:2px solid #fff;background:#D70015}
:host(.off) .fab{opacity:0;transform:scale(.6);pointer-events:none}
.scrim{position:absolute;inset:0;width:100%;height:100%;background:rgba(10,15,28,.42);pointer-events:auto;animation:f .18s}
.panel{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 72px);width:min(380px,calc(100vw - 32px));max-height:calc(100dvh - 120px);overflow:auto;padding:20px 10px 16px;border-radius:30px;background:var(--card);color:var(--ink);box-shadow:0 18px 50px rgba(10,15,28,.34);pointer-events:auto;transform-origin:28px 100%;animation:p .22s cubic-bezier(.2,.9,.2,1)}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px 0}
.app{display:flex;flex-direction:column;align-items:center;gap:1px;font-size:12px;line-height:16px;font-weight:600;text-align:center;min-width:0;width:100%}
.app img,.app .ic{width:60px;height:60px;border-radius:15px;margin-bottom:6px;display:grid;place-items:center}
.app .ic{background:var(--fill)}
.app[aria-current] img{box-shadow:0 0 0 3px var(--card),0 0 0 6px #0A84FF}
.app small{font-size:12px;font-weight:400;color:var(--ink2);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-height:16px}
.app small.al{color:#D70015;font-weight:600}
@media(prefers-color-scheme:dark){:host(.dk) .app small.al{color:#FF7A70}}
.set{padding:0 10px;display:flex;flex-direction:column;gap:14px;font-size:16px;line-height:22px}
.set h2{margin:0;font-size:20px;line-height:26px;display:flex;align-items:center;gap:4px}
.set h2 button{width:44px;height:44px;margin:-9px 0 -9px -12px;display:grid;place-items:center;color:var(--blue)}
.lab{font-size:13px;line-height:18px;color:var(--ink2);margin-bottom:6px}
.seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:14px;background:var(--fill)}
.seg button{height:44px;border-radius:11px;font-weight:600}
.seg button[aria-pressed=true]{background:var(--card);box-shadow:0 1px 4px rgba(0,0,0,.16)}
.who{overflow-wrap:anywhere}
.row{height:48px;border-radius:14px;background:var(--fill);font-weight:600;width:100%}
.row.red{color:#C4000F}
@media(prefers-color-scheme:dark){:host(.dk) .row.red{color:#FF7A70}}
.ver{font-size:13px;color:var(--ink2);text-align:center}
.rail{position:absolute;left:0;top:0;bottom:0;width:88px;padding:12px 4px;background:#1E2D3C;color:#fff;display:flex;flex-direction:column;align-items:center;gap:4px;overflow:auto;pointer-events:auto;scrollbar-width:none}
.rail a,.rail>button{width:80px;padding:8px 0 7px;border-radius:16px;font-size:12px;line-height:16px;font-weight:500;display:flex;flex-direction:column;align-items:center;gap:5px;position:relative;flex:none}
.rail a:hover,.rail>button:hover{background:rgba(255,255,255,.08)}
.rail a[aria-current]{background:rgba(255,255,255,.18)}
.rail img{width:40px;height:40px;border-radius:10px}
.rail i{position:absolute;right:16px;top:4px;width:12px;height:12px;border-radius:8px;border:2px solid #1E2D3C;background:#FF5A4F}
.rail>button{margin-top:auto}
:host(.rail) .fab{display:none}
:host(:not(.rail)) .rail{display:none}
:host(.rail) .panel{left:100px;bottom:18px}
@keyframes f{from{opacity:0}}@keyframes p{from{opacity:0;transform:scale(.86) translateY(16px)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GEAR = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>`;
  const X = '<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M7 7l14 14M21 7L7 21"/></svg>';
  /* a family member signs in to the calendar only: no other apps for them */
  const list = () => (allowed ? APPS : APPS.filter((a) => a.id === APP));

  function panelHTML() {
    const st = statuses();
    if (view === 'apps') {
      return `<div class="grid">${list().map((a) => { const s = st[a.id]; return `<a class="app" href="${ROOT + a.path}" ${a.id === APP ? 'aria-current="page"' : ''} data-go="${a.id}"><img src="${icon(a.id)}" alt="" draggable="false"><span>${a.name}</span><small class="${s && s.a ? 'al' : ''}">${s ? esc(s.t) : ''}</small></a>`; }).join('')}
      <button class="app" data-set="1"><span class="ic">${GEAR(30)}</span><span>${L.set}</span><small>${L.acc}</small></button></div>`;
    }
    const s = session(), mail = s && s.user && s.user.email;
    return `<div class="set"><h2><button data-back="1" aria-label="${L.back}"><svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2 2 10l8 8"/></svg></button>${L.set}</h2>
      <div><div class="lab">${L.lang}</div><div class="seg"><button data-lang="ru" aria-pressed="${ru}">Русский</button><button data-lang="en" aria-pressed="${!ru}">English</button></div></div>
      <div><div class="lab">${L.me}</div><div class="who">${mail ? esc(mail) : L.none}</div></div>
      <button class="row" data-upd="1">${L.upd}</button>
      ${mail ? `<button class="row red" data-out="1">${armed ? L.outq : L.out}</button>` : ''}</div>`;
  }
  function paint() {
    if (!shadow) return;
    const st = statuses(), alert = list().some((a) => a.id !== APP && st[a.id] && st[a.id].a);
    host.classList.toggle('open', open);
    host.classList.toggle('rail', DESK.matches);
    document.documentElement.classList.toggle('jk-rail', DESK.matches);
    const act = shadow.activeElement, key = act && [...act.attributes].find((a) => a.name.startsWith('data-'));
    shadow.querySelector('main').innerHTML = `<nav class="rail" aria-label="${L.nav}">${list().map((a) => `<a href="${ROOT + a.path}" ${a.id === APP ? 'aria-current="page"' : ''}><img src="${icon(a.id)}" alt="">${a.name}${a.id !== APP && st[a.id] && st[a.id].a ? '<i></i>' : ''}</a>`).join('')}<button data-railset="1">${GEAR(26)}${L.set}</button></nav>
      ${open ? `<button class="scrim" data-close="1" aria-label="${L.close}" tabindex="-1"></button><div class="panel" role="dialog" aria-modal="true" aria-label="${view === 'apps' ? L.nav : L.set}">${panelHTML()}</div>` : ''}
      <button class="fab" aria-label="${open ? L.close : L.sw}" aria-expanded="${open}">${open ? X : `<img src="${icon(APP)}" alt="" draggable="false">${alert ? '<i></i>' : ''}`}</button>`;
    if (key) { const el = shadow.querySelector(`[${key.name}="${key.value}"]`); if (el) el.focus({ preventScroll: true }); }
  }
  function toggle(v) { open = v; if (!open) { view = 'apps'; armed = false; } paint(); const f = shadow.querySelector(open ? '.panel a,.panel button' : '.fab'); if (f && kb) f.focus(); }
  let kb = false, held = false, timer = 0;
  function mount() {
    host = document.createElement('div'); host.id = 'jk-host';
    if (/^(kaloria|calendar|boards|lines|editorix)$/.test(APP)) host.classList.add('dk');
    shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>${CSS}</style><main style="display:contents"></main>`;
    document.body.append(host);
    paint();
    const stop = (e) => { if (e.target.closest && e.target.closest('.fab')) e.preventDefault(); };
    shadow.addEventListener('contextmenu', stop);
    shadow.addEventListener('pointerdown', (e) => {
      kb = false;
      if (!e.target.closest('.fab') || open) return;
      held = false; clearTimeout(timer);
      timer = setTimeout(() => { const p = get('jk.prev'); if (allowed && p && p !== APP && APPS.some((a) => a.id === p)) { held = true; if (navigator.vibrate) navigator.vibrate(10); location.href = url(p); } }, 450);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => shadow.addEventListener(n, () => clearTimeout(timer)));
    shadow.addEventListener('keydown', (e) => { kb = true; if (e.key === 'Escape' && open) { e.stopPropagation(); toggle(false); } });
    shadow.addEventListener('click', (e) => {
      const t = e.target.closest('button,a'); if (!t) return;
      if (t.matches('.fab')) { if (held) { held = false; return; } return toggle(!open); }
      if (t.dataset.close) return toggle(false);
      if (t.dataset.go === APP) { e.preventDefault(); return toggle(false); }
      if (t.dataset.set || t.dataset.railset) { view = 'set'; open = true; return paint(); }
      if (t.dataset.back) { if (DESK.matches) return toggle(false); view = 'apps'; armed = false; return paint(); }
      if (t.dataset.lang) { if (t.dataset.lang !== LANG) { set('jk.lang', t.dataset.lang); location.reload(); } return; }
      if (t.dataset.upd) return update();
      if (t.dataset.out) { if (!armed) { armed = true; return paint(); } return signOut(); }
    });
    DESK.addEventListener('change', paint);
    /* the button steps aside while the keyboard is up */
    const typing = (el) => el && el.matches && el.matches('textarea,select,[contenteditable=true],input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button])');
    document.addEventListener('focusin', (e) => host.classList.toggle('off', !!typing(e.target)));
    document.addEventListener('focusout', () => setTimeout(() => { if (!typing(document.activeElement)) host.classList.remove('off'); }, 60));
    window.addEventListener('storage', (e) => { if (e.key === 'jk.status') paint(); if (e.key === 'jk.lang') location.reload(); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) { if ((get('jk.lang') === 'en' ? 'en' : 'ru') !== LANG) location.reload(); else { visit(get('jk.cur')); set('jk.cur', APP); if (open) toggle(false); else paint(); } } });
  }
  function limit(on) { allowed = !on; paint(); }

  /* ---------- offline and updates: one service worker for every app ---------- */
  function sw() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext || new URLSearchParams(location.search).has('demo')) return;
    navigator.serviceWorker.register(ROOT + 'sw.js', { scope: ROOT }).catch(() => {});
  }
  async function update() {
    try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map((r) => r.update().catch(() => {}))); } catch (e) { /* no worker */ }
    location.reload();
  }

  window.JT = JT;
  window.JK = {
    lang: LANG, loc: ru ? 'ru-RU' : 'en-GB', root: ROOT, tokenKey: TOKEN_KEY,
    dict: (o) => { for (const k in o) DICT.set(k, o[k]); }, dom, pl, status, apps: byUse, session,
    launching: () => launch, launched: () => { launch = false; visit(null); }, signOut, limit, url, missing
  };
  document.addEventListener('DOMContentLoaded', mount);
  window.addEventListener('load', sw);
})();
