/* Bookmarks — sections in a grid, links inline. Tables: bm_sections, bm_links (Supabase "Family Cal").
   Shares the look of My Day: ../myday/styles.css */
'use strict';
const CFG = window.BOARDS_CFG || {};
const DEMO = new URLSearchParams(location.search).has('demo');
const sb = !DEMO && CFG.url && window.supabase
  ? window.supabase.createClient(CFG.url, CFG.anon, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null;
const S = { user: null, bm: null, loadedAt: 0 };
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
      <p class="bml" data-bsec="${s.id}">${ls.map((l, i) => `<span class="bmi"><a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}</a><i>${i < ls.length - 1 ? ',' : ''}</i></span>`).join(' ') || ('<span class="bme">'+JT('No links yet')+'</span>')}</p>
    </section>`;
  }).join('');
  return `<div class="pad bmpad">
    <div class="hd"><h1 class="ttl"><span class="tglyph" style="color:#5856D6">${BM_GLYPH(34)}</span>${JT('Bookmarks')}</h1><button class="rbtn" data-bmadd="" aria-label="${JT('Add link')}">${BM_PLUS}</button></div>
    <label class="bmsearch"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="bmq" type="search" placeholder="${JT('Search links')}" value="${esc(S.bmq || '')}"></label>
    ${!B.length ? `<div class="bmstart"><b>${JT('No sections yet')}</b><p>${JT('Create your own, or start with a suggested set you can rename later.')}</p><button data-bmstarter="1">${JT('Add suggested sections')}</button></div>` : ''}
    <div class="bmgrid">${tiles}${q ? '' : `<button class="bmt bmnew" data-bmnew="1"><span class="bmic plus"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span><b>${JT('New section')}</b></button>`}</div>
    ${DEMO ? ('<p class="muted small bmnote">'+JT('Sample sections and links.')+'</p>') : ''}
  </div>`;
}
function viewBmSection(s) {
  return `<div class="pad bmpad">
    <button class="bmback" data-bmback="1">${BM_BACK}${JT('Bookmarks')}</button>
    <div class="hd"><h1 class="ttl"><span class="tglyph">${bmIc(s.icon, '', 30)}</span>${esc(s.name)}</h1><button class="rbtn" data-bmadd="${s.id}" aria-label="${JT('Add link to')} ${esc(s.name)}">${BM_PLUS}</button></div>
    <p class="bmcount">${s.links.length} ${JK.pl(s.links.length, 'link', 'link2', 'links')}</p>
    <div class="bmlist">${s.links.map((l, i) => `<div class="bmrow">
      <a href="${esc(l.u)}" target="_blank" rel="noopener"><b>${esc(l.t)}</b><span>${esc(bmHost(l.u))}</span></a>
      <button class="bmdel ${S.bmArm === s.id + ':' + i ? 'arm' : ''}" data-bmdel="${i}" aria-label="${JT('Delete')} ${esc(l.t)}">${S.bmArm === s.id + ':' + i ? JT('Delete') : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 7l.8 11.2a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L17.5 7"/></svg>'}</button>
    </div>`).join('') || ('<p class="bmempty">'+JT('No links yet. Add one with +.')+'</p>')}</div>
    <div class="bmlist bmacts">
      <button data-bmedit="${s.id}">${JT('Edit section')}</button>
      <button class="danger ${S.bmArm === 'sec:' + s.id ? 'arm' : ''}" data-bmdelsec="${s.id}">${S.bmArm === 'sec:' + s.id ? `${JT('Tap again to delete')} “${esc(s.name)}”${s.links.length ? (' '+JT('and its')+' ') + s.links.length + ' ' + JK.pl(s.links.length, 'link', 'link2', 'links') : ''}` : JT('Delete section')}</button>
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
    const more = document.createElement('button'); more.className = 'bmmore'; more.dataset.bmopen = p.dataset.bsec; more.setAttribute('aria-label', JT('Show all links')); more.textContent = '…';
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
    <div class="row" style="margin-top:14px"><h2 style="font-size:22px">${s ? JT('Edit section') : JT('New section')}</h2><button class="rbtn sm" data-act="close" aria-label="${JT('Close')}" style="width:36px;height:36px">×</button></div>
    <form class="bmform" id="secform" data-id="${s ? s.id : ''}" novalidate>
      <input id="secn" type="text" placeholder="${JT('Section name')}" maxlength="60" autocomplete="off" value="${esc(S.bmDraftN != null ? S.bmDraftN : s ? s.name : '')}">
      <p class="sbg">${JT('Icon')}</p>
      <div class="icpick">${BM_PICK.map((k) => `<button type="button" data-bmicon="${k}" class="${k === S.bmIcon ? 'on' : ''}" aria-label="${k}">${bmIc(k, '', 24)}</button>`).join('')}</div>
      <p class="sbg">${JT('Or the site’s own icon')}</p>
      <label class="bmsite ${bmSite(S.bmIcon) ? 'on' : ''}">${bmSite(S.bmIcon) ? bmIc(S.bmIcon, '', 24) : bmIc('globe', '', 24)}<input id="secsite" type="text" inputmode="url" placeholder="${JT('Domain, e.g. clarity.cx')}" autocomplete="off" value="${esc(bmSite(S.bmIcon))}"><button type="button" data-bmsiteok="1">${JT('Use')}</button></label>
      <button class="bmsave" type="submit">${s ? JT('Save') : JT('Create section')}</button>
    </form>`;
}
const BM_PICK = ['work', 'robot', 'spark', 'chat', 'people', 'card', 'home', 'house', 'dog', 'heart', 'plane', 'car', 'moto', 'film', 'play', 'pen', 'code', 'news', 'cart', 'skull', 'tool', 'globe'];
const BM_STARTER = [[JT('Work'), 'work'], [JT('AI'), 'robot'], [JT('Clients'), 'people'], [JT('Finance'), 'card'], [JT('Travel'), 'plane'], [JT('Health'), 'heart'], [JT('Family'), 'house'], [JT('Content'), 'pen'], [JT('Dev'), 'code'], [JT('News'), 'news'], [JT('Shopping'), 'cart'], [JT('Tools'), 'tool']];
const bmTmp = () => 'tmp' + Math.random().toString(36).slice(2);
async function bmDb(p, undo) {
  if (DEMO || !sb) return { data: null };
  const r = await p;
  if (r.error) { console.warn(r.error); toast((JT('Not saved:')+' ') + r.error.message); if (undo) { undo(); bmRedraw(); } }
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
    <div class="row" style="margin-top:14px"><h2 style="font-size:22px">${JT('Add link')}</h2><button class="rbtn sm" data-act="close" aria-label="${JT('Close')}" style="width:36px;height:36px">×</button></div>
    <form class="bmform" id="bmform" novalidate>
      <input id="bmt" type="text" placeholder="${JT('Name')}" autocomplete="off" value="${esc(S.bmDraftT || '')}">
      <input id="bmu" type="url" inputmode="url" placeholder="${JT('Link — https://…')}" autocomplete="off" value="${esc(S.bmDraftU || '')}">
      <p class="sbg">${JT('Section')}</p>
      <div class="bmpick">${B.map((s) => `<button type="button" data-bmsec="${s.id}" class="${s.id === sel.id ? 'on' : ''}">${bmIc(s.icon, '', 22)}<span>${esc(s.name)}</span></button>`).join('')}</div>
      <button class="bmsave" type="submit">${JT('Add to')} ${esc(sel.name)}</button>
    </form>`;
}


/* ---------- data ---------- */
async function load() {
  if (DEMO) { bmData(); S.loadedAt = Date.now(); render(); return; }
  const [a, b] = await Promise.all([
    sb.from('bm_sections').select('id,name,icon,pos').order('pos').order('created_at'),
    sb.from('bm_links').select('id,section_id,title,url,pos').order('pos').order('created_at')
  ]);
  if (a.error || b.error) { console.warn(a.error || b.error); toast(JT('Could not load data — check your connection')); if (!S.bm) S.bm = []; } else {
    S.bm = a.data.map((s) => ({ id: s.id, name: s.name, icon: BM_ICON[s.icon] || bmSite(s.icon) ? s.icon : 'work', pos: s.pos, links: b.data.filter((l) => l.section_id === s.id).map((l) => ({ id: l.id, t: l.title, u: l.url, pos: l.pos })) }));
    S.loadedAt = Date.now();
  }
  render();
}
/* ---------- render ---------- */
function setTheme(c) { const m = $('meta[name=theme-color]'); if (m && m.content !== c) m.content = c; document.documentElement.classList.toggle('dark-login', c === '#0A0F1C'); }
function render() {
  const app = $('#app');
  setTheme(!S.user ? '#0A0F1C' : '#FFFFFF');
  if (!S.user) { app.innerHTML = authView(); bindAuth(); return; }
  if (!S.bm) { app.innerHTML = ('<div class="auth"><p class="muted">'+JT('Loading…')+'</p></div>'); return; }
  if (!$('#pg4')) app.innerHTML = '<main class="stage one wide"><section id="pg4" class="screen on pg-bm"></section></main><div class="scrim bmx" id="scrim"></div><div class="sheet bmx" id="sheet" role="dialog" aria-modal="true"></div>';
  bmRedraw();
}
function bmRedraw() { const p = $('#pg4'); if (!p) return; p.innerHTML = viewBookmarks(); fitBookmarks(); JK.status('bookmarks', String(bmData().reduce((t, s) => t + s.links.length, 0))); }
function openSheet() { $('#scrim').classList.add('on'); $('#sheet').classList.add('on'); }
function closeSheet() { $('#sheet').classList.remove('on'); $('#scrim').classList.remove('on'); }
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
/* ---------- auth ---------- */
function authView() {
  return `<main class="login">
    <svg class="wm" viewBox="0 0 100 100" aria-hidden="true" fill="currentColor"><path d="M26 10h48a8 8 0 0 1 8 8v74L50 74 18 92V18a8 8 0 0 1 8-8z"/></svg>
    <form class="lform" id="auth">
      <img class="licon" src="icon-192.png" width="84" height="84" alt="">
      <h1>${JT('Bookmarks')}</h1>
      <label class="sr" for="em">Email</label>
      <input type="email" id="em" placeholder="Email" autocomplete="username" required>
      <label class="sr" for="pw">${JT('Password')}</label>
      <input type="password" id="pw" placeholder="${JT('Password')}" autocomplete="current-password" required>
      <button class="btn" type="submit">${JT('Sign in')}</button>
      <p class="err" id="aerr" role="alert"></p>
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
  const t = e.target.closest('[data-bmsiteok],[data-bmadd],[data-bmsec],[data-bmnew],[data-bmedit],[data-bmdelsec],[data-bmicon],[data-bmstarter],[data-bmopen],[data-bmback],[data-bmdel],[data-act],#scrim');
  if (!t) return;
  if (t.id === 'scrim' || t.dataset.act === 'close') return closeSheet();
  if (t.dataset.bmadd != null) { S.bmDraftT = S.bmDraftU = ''; $('#sheet').innerHTML = bmSheet(t.dataset.bmadd || S.bmSec); openSheet(); setTimeout(() => { const i = $('#bmt'); if (i) i.focus(); }, 350); return; }
  if (t.dataset.bmsec) { S.bmDraftT = $('#bmt').value; S.bmDraftU = $('#bmu').value; $('#sheet').innerHTML = bmSheet(t.dataset.bmsec); return; }
  if (t.dataset.bmopen) { if (e.target.closest('.bml a')) return; S.bmSec = t.dataset.bmopen; S.bmArm = null; bmRedraw(); $('#pg4').scrollTop = 0; return; }
  if (t.dataset.bmback) { S.bmSec = null; S.bmArm = null; bmRedraw(); return; }
  if (t.dataset.bmdel != null) { const k = S.bmSec + ':' + t.dataset.bmdel;
    if (S.bmArm !== k) { S.bmArm = k; bmRedraw(); return; }
    const s = bmData().find((x) => x.id === S.bmSec); S.bmArm = null; const p = bmDelLink(s, Number(t.dataset.bmdel)); bmRedraw(); const gone = await p; toast((JT('Deleted')+' ') + gone.t); return; }
  if (t.dataset.bmnew || t.dataset.bmedit) { S.bmIcon = null; S.bmDraftN = null; $('#sheet').innerHTML = secSheet(t.dataset.bmedit); openSheet(); setTimeout(() => { const i = $('#secn'); if (i && !t.dataset.bmedit) i.focus(); }, 350); return; }
  if (t.dataset.bmsiteok) { const v = $('#secsite').value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(v)) { $('#secsite').focus(); return toast(JT('Type a domain, e.g. clarity.cx')); }
    S.bmIcon = 'site:' + v; S.bmDraftN = $('#secn').value; $('#sheet').innerHTML = secSheet($('#secform').dataset.id); return; }
  if (t.dataset.bmicon) { S.bmIcon = t.dataset.bmicon; S.bmDraftN = $('#secn').value; $('#sheet').innerHTML = secSheet($('#secform').dataset.id); return; }
  if (t.dataset.bmstarter) { await bmAddSections(BM_STARTER); bmRedraw(); toast(JT('12 sections added')); return; }
  if (t.dataset.bmdelsec) { const k = 'sec:' + t.dataset.bmdelsec;
    if (S.bmArm !== k) { S.bmArm = k; bmRedraw(); return; }
    const s = bmData().find((x) => x.id === t.dataset.bmdelsec); S.bmArm = null; S.bmSec = null; await bmDelSection(s); bmRedraw(); toast((JT('Deleted')+' ') + s.name); return; }
});
document.addEventListener('input', (e) => { if (e.target.id !== 'bmq') return; S.bmq = e.target.value; const at = e.target.selectionStart; bmRedraw(); const i = $('#bmq'); i.focus(); i.setSelectionRange(at, at); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#sheet')) closeSheet(); });
addEventListener('resize', () => requestAnimationFrame(fitBookmarks));
document.addEventListener('submit', (e) => {
  if (e.target.id === 'secform') {
    e.preventDefault();
    const n = $('#secn').value.trim(); if (!n) { $('#secn').focus(); return toast(JT('Name the section')); }
    const id = e.target.dataset.id, icon = S.bmIcon || 'work';
    closeSheet();
    if (id) { const s = bmData().find((x) => x.id === id); bmEditSection(s, n, icon).then(bmRedraw); toast(JT('Saved')); }
    else { bmAddSections([[n, icon]]).then(bmRedraw); toast((JT('Created')+' ') + n); }
    S.bmIcon = null; S.bmDraftN = null; bmRedraw(); return;
  }
  if (e.target.id !== 'bmform') return;
  e.preventDefault();
  let u = $('#bmu').value.trim(), n = $('#bmt').value.trim();
  if (!u) { $('#bmu').focus(); return toast(JT('Paste a link')); }
  if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u;
  try { new URL(u); } catch (err) { $('#bmu').focus(); return toast(JT('That doesn’t look like a link')); }
  const s = bmData().find((x) => x.id === S.bmSel);
  const p = bmAddLink(s, n || bmHost(u), u); S.bmDraftT = S.bmDraftU = '';
  closeSheet(); bmRedraw(); toast((JT('Added to')+' ') + s.name); p.then(bmRedraw);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.user && Date.now() - S.loadedAt > 60000 && !$('#sheet.on') && document.activeElement.id !== 'bmq') load(); });

/* ---------- boot ---------- */
(async function boot() {
  if (DEMO) { S.user = { id: 'demo', email: 'demo' }; return load(); }
  if (!sb) return render();
  const { data } = await sb.auth.getSession();
  S.user = data.session ? data.session.user : null;
  render();
  if (S.user) load();
  sb.auth.onAuthStateChange((ev, ses) => { if (ev === 'SIGNED_OUT') { S.user = null; S.bm = null; render(); } else if (ses) S.user = ses.user; });
})();
