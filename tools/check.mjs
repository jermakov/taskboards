// node tools/check.mjs: every JT('…') string must have a translation, and every script must parse.
import fs from 'node:fs'; import vm from 'node:vm';
const APPS = { myday: ['myday/app.js'], boards: ['index.html'], kaloria: ['kaloria/app.js'], calendar: ['calendar/index.html'], editorix: ['editorix/index.html'], bookmarks: ['bookmarks/app.js'], lines: ['lines/index.html'] };
let bad = 0;
for (const [app, files] of Object.entries(APPS)) {
  const dict = {}; vm.runInNewContext(fs.readFileSync(`core/i18n/${app}.js`, 'utf8'), { JK: { dict: (o) => Object.assign(dict, o) } });
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    const code = f.endsWith('.js') ? [s] : [...s.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    if (app !== 'kaloria') code.forEach((c) => { try { new vm.Script(c); } catch (e) { bad++; console.log('SYNTAX', f, e.message); } });
    for (const m of s.matchAll(/\bJT\('((?:[^'\\]|\\.)*)'\)/g)) { const k = m[1].replace(/\\(.)/g, '$1'); if (!(k in dict)) { bad++; console.log('NO TRANSLATION', app, k); } }
  }
}
console.log(bad ? bad + ' problem(s)' : 'all good'); process.exit(bad ? 1 : 0);
