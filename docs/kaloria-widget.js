// Kaloria · день по-whoop'овски: восстановление, сон, нагрузка и еда в дугах; цифры кладёт задача по расписанию в data.json
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const GROUND = "#0E1013", INK = "#F2F4F7", GRAY = "#F2F4F7B3", MUTED = "#F2F4F78C", TRACK = { color: INK, opacity: 0.16 };
const GREEN = "#2DD881", YELLOW = "#F5C542", RED = "#FF5A5F", SLEEP = "#9B8CFF", STRAIN = "#0093E7", FOOD = "#3DD6C4", MOVE = "#FA114F", STEPS = "#FFB340";
const WAIT = 3600000, OLD = 2 * WAIT + 3600000;
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const num = v => (typeof v === "number" && isFinite(v) ? v : null);
const f1 = v => v.toLocaleString("ru-RU", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f0 = v => Math.round(v).toLocaleString("ru-RU");
const fk = v => (Math.abs(v) >= 1000 ? (Math.round(v / 100) / 10).toLocaleString("ru-RU") + "к" : f0(v));   // в кольце: 1647 → 1,6к
const t = (s, font, o = {}) => Text(String(s), { font, color: INK, lineLimit: 1, ...o });
const zone = r => (r >= 67 ? GREEN : r >= 34 ? YELLOW : RED);
// цель нагрузки = нагрузка, которую ты обычно набираешь за 700 активных ккал (считает база по 30 дням); если данных мало — по зонам восстановления
const goalOf = v => v.strainGoal || strainGoal(v.rec);
const strainGoal = r => (r == null ? 14 : r >= 67 ? 14 + (r - 67) / 33 * 4 : r >= 34 ? 10 + (r - 34) / 33 * 4 : 4 + r / 34 * 6);

// что показывать: старые данные дня гасим после полуночи (еда, Утро, шаги — новый день)
// тап по кольцам открывает Kaloria
const APP = "https://jermakov.github.io/taskboards/kaloria/";
const open = (...k) => Link(APP, { label: "Открыть Kaloria" }, ...k);
function view(ctx) {
  const d = ctx.state.d || {}, fresh = d.day && dayOf(d.day) === dayOf(ctx.now, ctx.timeZone);
  const rec = num(d.rec), sleep = num(d.sleep), need = num(d.need) || 8, strain = num(d.strain);
  const limit = num(d.limit), eaten = fresh ? num(d.eaten) ?? 0 : 0, left = limit != null ? limit - eaten : null;
  return {
    has: ctx.state.at > 0, old: ctx.state.at > 0 && ctx.now - ctx.state.at >= OLD, fresh,
    rec, sleep, need, strain, strainGoal: num(d.strainGoal), limit, eaten, left, hrv: num(d.hrv), rhr: num(d.rhr), kg: num(d.kg), goalKg: num(d.goalKg),
    protein: fresh ? num(d.protein) ?? 0 : 0, proteinGoal: num(d.proteinGoal),
    move: fresh ? num(d.move) ?? 0 : 0, moveGoal: num(d.moveGoal) || 700, steps: fresh ? num(d.steps) ?? 0 : 0, stepsGoal: num(d.stepsGoal) || 10000,
    morDone: fresh ? num(d.morDone) ?? 0 : 0, morTotal: fresh ? num(d.morTotal) : null,
  };
}
const dials = v => [
  { label: "Восстан.", value: v.rec == null ? "—" : v.rec + "%", share: (v.rec ?? 0) / 100, color: v.rec == null ? GRAY : zone(v.rec), name: "Восстановление" },
  { label: "Сон, ч", value: v.sleep == null ? "—" : f1(v.sleep), share: (v.sleep ?? 0) / v.need, color: SLEEP, name: "Сон" },
  { label: "Нагрузка", value: v.strain == null ? "—" : f1(v.strain), share: (v.strain ?? 0) / 21, color: STRAIN, name: "Нагрузка" },
  { label: "Ккал ост.", value: v.left == null ? "—" : v.left >= 0 ? fk(v.left) : "+" + fk(-v.left), share: v.limit ? v.eaten / v.limit : 0, color: v.left != null && v.left < 0 ? RED : FOOD, name: "Калорий осталось" },
];
// кольцо: дорожка 16% и дуга с круглыми концами, значение внутри
const ring = (k, d, lw, font) => ZStack({ width: d, height: d },
  Circle({ stroke: TRACK, lineWidth: lw }),
  Circle({ stroke: k.color, lineWidth: lw, lineCap: "round", trim: [0, Math.min(1, Math.max(0.001, k.share))], rotation: -90, privacy: true, hidden: !(k.share > 0) }),
  t(k.value, font, { weight: "bold", width: d - 2 * lw, textAlign: "center", contentTransition: "numericText", accentable: true, privacy: true }));
const dial = (k, d, lw, font) => VStack({ spacing: 6, maxWidth: "infinity" }, ring(k, d, lw, font), t(k.label, 13, { color: GRAY }));
const meta = (v, ctx, z = 13, short = false) => v.old ? HStack({ spacing: 4, ...LEFT }, short ? null : t("Данные", z, { color: MUTED }), Text({ date: ctx.state.at, style: "relative", font: z, color: MUTED, lineLimit: 1, minScale: 0.7 }))
  : t(v.has ? formatOf("ru-RU", { weekday: "short", day: "numeric", month: "short", timeZone: ctx.timeZone }).format(new Date(ctx.now)) : "Данные придут в течение часа", z, { color: MUTED, ...LEFT });
const cell = (label, value) => VStack({ align: "leading", spacing: 2, ...LEFT }, t(label, 15, { color: GRAY }), t(value, 20, { weight: "semibold", minScale: 0.8, privacy: true }));
const cells = v => [
  ["HRV · пульс", (v.hrv == null ? "—" : v.hrv) + " · " + (v.rhr == null ? "—" : v.rhr)], [v.goalKg ? "Вес · цель " + f1(v.goalKg) : "Вес", v.kg == null ? "—" : f1(v.kg) + " кг"],
  ["Утро", v.morTotal ? v.morDone + " из " + v.morTotal : "—"], ["Белок", v.proteinGoal ? f0(v.protein) + " из " + v.proteinGoal + " г" : f0(v.protein) + " г"],
  ["Съедено", v.limit ? f0(v.eaten) + " из " + f0(v.limit) : f0(v.eaten)], ["Сон", v.sleep == null ? "—" : f1(v.sleep) + " из " + f1(v.need) + " ч"],
];
const grid = (v, gap = 14) => VStack({ spacing: gap, ...LEFT }, [0, 2, 4].map(i => HStack({ spacing: 12 }, cell(...cells(v)[i]), cell(...cells(v)[i + 1]))));
const bar = (label, value, share, color) => VStack({ spacing: 6, ...LEFT }, HStack({ spacing: 8 }, t(label, 15, { color: GRAY, ...LEFT }), t(value, 15, { weight: "semibold", privacy: true })),
  ZStack({ align: "leading", height: 8, maxWidth: "infinity", clip: "capsule" }, Capsule({ fill: TRACK, maxWidth: "infinity" }), Rectangle({ fill: color, width: Math.max(0, Math.min(1, share)) * 302, privacy: true })));
const bars = (v, sleep) => VStack({ spacing: 10, ...LEFT },
  sleep ? bar("Сон", v.sleep == null ? "—" : f1(v.sleep) + " из " + f1(v.need) + " ч", (v.sleep ?? 0) / v.need, SLEEP) : null,
  bar("Еда, ккал", v.limit ? f0(v.eaten) + " из " + f0(v.limit) : f0(v.eaten), v.limit ? v.eaten / v.limit : 0, v.left != null && v.left < 0 ? RED : FOOD),
  bar("Движение, ккал", f0(v.move) + " из " + f0(v.moveGoal), v.move / v.moveGoal, MOVE),
  bar("Шаги", f0(v.steps) + " из " + f0(v.stepsGoal), v.steps / v.stepsGoal, STEPS));
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: GREEN, color: INK, lineGap: 3, padding: 4, ...LEFT, maxHeight: "infinity" };
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
// два кольца друг в друге, как у Whoop: снаружи нагрузка (из 21), внутри восстановление в цвете зоны. Центр пустой
const loop = (share, color, d, lw, r) => Path({ d: [["A", 0.5, 0.5, r / d, -90, -90 + 360 * Math.min(1, Math.max(0.002, share))]], stroke: color, lineWidth: lw, lineCap: "round", width: d, height: d, privacy: share < 1 });
const rings = (v, ctx, d, lw, sizes, label) => { const g = lw + Math.round(lw * 0.4), r1 = (d - lw) / 2, r2 = r1 - g, r3 = r2 - g, hole = 2 * (r3 - lw / 2) * 0.86;
  const txt = centerKcal(v, d < 110), z = sizes.find(z => txt.length * 0.75 * z <= hole) || sizes[sizes.length - 1], over = v.left != null && v.left < 0;
  return ZStack({ width: d, height: d },
    loop(1, { color: MOVE, opacity: 0.22 }, d, lw, r1), v.move > 0 ? loop(v.move / v.moveGoal, MOVE, d, lw, r1) : null,
    loop(1, { color: STEPS, opacity: 0.22 }, d, lw, r2), v.steps > 0 ? loop(v.steps / v.stepsGoal, STEPS, d, lw, r2) : null,
    loop(1, { color: STRAIN, opacity: 0.22 }, d, lw, r3), v.strain > 0 ? loop(v.strain / goalOf(v), STRAIN, d, lw, r3) : null,
    v.old ? t(formatOf("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: ctx.timeZone }).format(new Date(ctx.state.at)), 13, { color: MUTED })
      : VStack({ spacing: 4 }, t(txt, z, { weight: "bold", color: over ? RED : INK, privacy: true, accentable: true, contentTransition: "numericText" }), label && hole >= 100 ? t(over ? "перебор" : txt.includes(",") ? "тыс. ккал" : "ккал", 15, { color: GRAY }) : null)); };
// остаток в центре: тысячи — «1,65», сотни и десятки целым числом; перебор — с плюсом
const centerKcal = (v, short) => { if (v.left == null) return "—"; const n = Math.abs(Math.round(v.left)), sign = v.left < 0 ? "+" : "";
  return sign + (n >= 1000 ? (Math.round(n / (short ? 100 : 10)) / (short ? 10 : 100)).toLocaleString("ru-RU", { minimumFractionDigits: short ? 1 : 2 }) : String(n)); };
// шаги в углу по тому же принципу: до 1000 целым числом, дальше в тысячах — «1,65», от 10 000 — «12,3»
const compact = n => { n = Math.round(n); return n < 1000 ? String(n) : (n < 10000 ? Math.round(n / 10) / 100 : Math.round(n / 100) / 10).toLocaleString("ru-RU", { minimumFractionDigits: n < 10000 ? 2 : 1 }); };
const kcalLeft = (v, short) => v.left == null ? "—" : (v.left < 0 ? "+" : "") + (short ? fk(Math.abs(v.left)) : f0(Math.abs(v.left)));
// по углам: еда (осталось ккал), сон, восстановление (главное), нагрузка. В маленьком и среднем — только цифры в цвете, в больших — с подписью
// цифры в самых углах, как усложнения на циферблате: каждая в цвете своего кольца, восстановление — в цвете зоны
const flat = (v, z) => { const K = dials(v), at = (frameAlign, value, color) => ZStack({ ...FULL, frameAlign }, t(value, z, { weight: "semibold", color, privacy: true }));
  return [at("topLeading", f0(v.move), MOVE), at("topTrailing", compact(v.steps), STEPS), at("bottomLeading", K[0].value, v.rec == null ? GRAY : K[0].color), at("bottomTrailing", v.strain == null ? "—" : f1(v.strain), STRAIN)]; };
const stat = (label, value) => VStack({ align: "leading", spacing: 2, ...LEFT }, t(label, 13, { color: GRAY }), t(value, 15, { weight: "semibold", privacy: true }));
const stats = v => [["Утро", v.morTotal ? v.morDone + " из " + v.morTotal : "—"], ["Белок", v.proteinGoal ? f0(v.protein) + " из " + v.proteinGoal + " г" : f0(v.protein) + " г"]];

widget = {
  layout: 2,
  initialState: { at: 0, d: {} },
  refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN;
    if (!d || typeof d !== "object") return;
    const keep = {};
    for (const k of ["rec", "sleep", "need", "strain", "strainGoal", "hrv", "rhr", "eaten", "limit", "protein", "proteinGoal", "move", "moveGoal", "steps", "stepsGoal", "kg", "goalKg", "morDone", "morTotal"]) keep[k] = num(d[k]);
    keep.day = typeof d.day === "string" ? d.day.slice(0, 10) : "";
    ctx.state.d = keep; ctx.state.at = isNaN(at) ? 0 : at;
  },
  timeline(ctx) { return [...(ctx.state.at ? [{ at: ctx.state.at + Math.max(OLD, DAY), state: {} }] : []), ...midnights(ctx.now)]; },
  render(ctx) {
    const v = view(ctx), f = ctx.family, W = ctx.width - 40;
    if (f === "small") return ZStack({ ...ROOT }, open(ZStack({ width: 122, height: 122 }, rings(v, ctx, 104, 7, [28, 20, 17, 15], false), ...flat(v, 13))));
    if (f === "medium") return HStack({ ...ROOT, spacing: 12 }, open(ZStack({ width: 196, height: 122 }, rings(v, ctx, 122, 8, [34, 28, 20, 17], false), ...flat(v, 15))), VStack({ spacing: 8, ...LEFT }, stats(v).map(x => stat(...x))));
    if (f === "extraWide") return HStack({ ...ROOT, spacing: 32, align: "top", frameAlign: "topLeading" },
      open(ZStack({ width: 335, height: 318 }, rings(v, ctx, 300, 17, [48, 34, 28], false), ...flat(v, 20))), VStack({ spacing: 16, ...LEFT }, grid(v, 10), bars(v, false)));
    const xl = f === "extraLarge";
    return VStack({ ...ROOT, spacing: 16 }, open(ZStack({ width: W - 8, height: xl ? 210 : 148 }, rings(v, ctx, xl ? 210 : 148, xl ? 13 : 11, [48, 34, 28, 20], false), ...flat(v, 20))), grid(v, xl ? 6 : 10), xl ? bars(v, false) : null, Spacer({ minLength: 0 }));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Gauge({ value: v.rec ?? 0, min: 0, max: 100, valueLabel: v.rec == null ? "—" : String(v.rec), label: "Восст.", style: "circularCapacity", privacy: true }); },
    rectangular: ctx => { const v = view(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      Text("Восстановление", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(v.rec == null ? "Нет данных" : v.rec + "% · сон " + (v.sleep == null ? "—" : f1(v.sleep) + " ч"), { font: 15, lineLimit: 1, minScale: 0.6, privacy: true }),
      Text(v.left == null ? "Ккал —" : v.left >= 0 ? "Ещё " + f0(v.left) + " ккал" : "Перебор " + f0(-v.left) + " ккал", { font: 15, lineLimit: 1, minScale: 0.6, privacy: true })); },
    inline: ctx => { const v = view(ctx); return Text(v.rec == null ? "Восстановление —" : "Восст. " + v.rec + "% · сон " + (v.sleep == null ? "—" : f1(v.sleep) + " ч"), { lineLimit: 1, minScale: 0.6, privacy: true }); },
  },
};
