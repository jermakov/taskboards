// Kaloria · receiver for the Health Auto Export iOS app (REST API automation, JSON, daily aggregation).
// Auth: header "x-kaloria-token: kc_…" (the token from Kaloria → Профиль). verify_jwt = false.
// Whoop stays the source for sleep, recovery, HRV and total burn: Apple values for those keys never overwrite Whoop.
const SB = Deno.env.get("SUPABASE_URL")!;
const SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, "Content-Type": "application/json", ...(init.headers || {}) } });
  if (!r.ok) throw new Error(`db ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const up = (table: string, conflict: string, rows: unknown[], ignore = false) =>
  rows.length ? db(`${table}?on_conflict=${conflict}`, { method: "POST", headers: { Prefer: `resolution=${ignore ? "ignore" : "merge"}-duplicates` }, body: JSON.stringify(rows) }) : null;

const dayOf = (s: unknown) => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(s ?? "")); return m ? m[1] : null; };
const kcal = (q: number, units: string) => (/kj/i.test(units || "") ? q / 4.184 : q);
const kg = (q: number, units: string) => (/lb/i.test(units || "") ? q * 0.45359237 : q);
const r1 = (x: number) => Math.round(x * 10) / 10;

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const url = new URL(req.url);
  const token = req.headers.get("x-kaloria-token") || url.searchParams.get("token") || "";
  if (!/^kc_[A-Za-z0-9_-]{8,}$/.test(token)) return json({ error: "token" }, 401);
  const tok = (await db(`kaloria_tokens?token=eq.${encodeURIComponent(token)}&select=user_id`))?.[0];
  if (!tok) return json({ error: "token" }, 401);
  const uid = tok.user_id as string;

  let body: any; try { body = await req.json(); } catch { return json({ error: "json" }, 400); }
  // simple format from an iPhone shortcut: {"steps": …, "active_kcal": …, "weight": …, "date"?: "YYYY-MM-DD"}
  if (body && !body.data && (body.steps != null || body.active_kcal != null || body.weight != null)) {
    const d = dayOf(body.date) || new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Riga" }).format(new Date());
    body = { data: { metrics: [
      { name: "step_count", units: "count", data: [{ date: d, qty: body.steps }] },
      { name: "active_energy", units: "kcal", data: [{ date: d, qty: body.active_kcal }] },
      { name: "weight_body_mass", units: "kg", data: [{ date: d, qty: body.weight }] },
    ] } };
  }
  const metrics: any[] = body?.data?.metrics ?? [];
  const workouts: any[] = body?.data?.workouts ?? [];
  const lo = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), hi = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
  const ok = (d: string | null) => !!d && d >= lo && d <= hi;

  // sum or last value per day for each metric
  const daily: Record<string, Record<string, number>> = {};
  const add = (d: string, key: string, v: number, mode: "sum" | "last") => {
    if (!Number.isFinite(v)) return; const o = (daily[d] ||= {});
    o[key] = mode === "sum" ? (o[key] || 0) + v : v;
  };
  for (const m of metrics) {
    const name = String(m?.name || ""), units = String(m?.units || "");
    for (const p of m?.data ?? []) {
      const d = dayOf(p?.date); if (!ok(d)) continue;
      // "8,432" / "8 432" (thousands) vs "92,1" (decimal comma); units like "kg" are dropped
      let raw = String(p?.qty ?? p?.Avg ?? p?.avg ?? "").replace(/[^\d.,\-\s\u00a0]/g, "").trim();
      raw = /^\d{1,3}([,.\s\u00a0]\d{3})+$/.test(raw) ? raw.replace(/[,.\s\u00a0]/g, "") : raw.replace(/[\s\u00a0]/g, "").replace(",", ".");
      const q = raw === "" ? NaN : Number(raw);
      switch (name) {
        case "step_count": add(d!, "steps", q, "sum"); break;
        case "active_energy": add(d!, "active_kcal", kcal(q, units), "sum"); break;
        case "basal_energy_burned": add(d!, "basal_kcal", kcal(q, units), "sum"); break;
        case "apple_exercise_time": add(d!, "exercise_min", q, "sum"); break;
        case "apple_stand_hour": add(d!, "stand_h", q, "sum"); break;
        case "weight_body_mass": add(d!, "weight_kg", kg(q, units), "last"); break;
        case "body_fat_percentage": add(d!, "body_fat_pct", q <= 1 ? q * 100 : q, "last"); break;
        case "lean_body_mass": add(d!, "muscle_kg", kg(q, units), "last"); break;
        case "resting_heart_rate": add(d!, "rhr", q, "last"); break;
        case "heart_rate_variability": add(d!, "hrv_sdnn", q, "last"); break;
        case "vo2_max": add(d!, "vo2max", q, "last"); break;
        case "walking_running_distance": add(d!, "distance_km", /mi/i.test(units) ? q * 1.609 : /^m$/i.test(units) ? q / 1000 : q, "sum"); break;
      }
    }
  }

  const now = new Date().toISOString();
  const days = Object.keys(daily);
  // activity: merge with what is already stored so a payload with steps only keeps active kcal
  if (days.length) {
    const have = await db(`kaloria_activity?user_id=eq.${uid}&day=in.(${days.join(",")})&select=day,active_kcal,steps`) as any[];
    const H = Object.fromEntries((have || []).map((r) => [r.day, r]));
    const act = days.filter((d) => daily[d].steps != null || daily[d].active_kcal != null).map((d) => ({
      user_id: uid, day: d, source: "health_auto_export", updated_at: now,
      active_kcal: daily[d].active_kcal != null ? Math.min(6000, Math.round(daily[d].active_kcal)) : H[d]?.active_kcal ?? null,
      steps: daily[d].steps != null ? Math.min(100000, Math.round(daily[d].steps)) : H[d]?.steps ?? null,
    }));
    await up("kaloria_activity", "user_id,day", act);
  }
  const weights = days.filter((d) => daily[d].weight_kg > 20 && daily[d].weight_kg < 400).map((d) => ({ user_id: uid, day: d, kg: r1(daily[d].weight_kg) }));
  await up("kaloria_weights", "user_id,day", weights);

  const met = (d: string, key: string, v: number) => ({ user_id: uid, day: d, key, value: v, src: "apple_health", updated_at: now });
  const own: unknown[] = [], soft: unknown[] = [];
  for (const d of days) {
    const o = daily[d];
    if (o.steps != null) own.push(met(d, "steps", Math.round(o.steps)));
    if (o.active_kcal != null) own.push(met(d, "active_kcal", Math.round(o.active_kcal)));
    if (o.exercise_min != null) own.push(met(d, "exercise_min", Math.round(o.exercise_min)));
    if (o.stand_h != null) own.push(met(d, "stand_h", Math.round(o.stand_h)));
    if (o.body_fat_pct != null) own.push(met(d, "body_fat_pct", r1(o.body_fat_pct)));
    if (o.muscle_kg != null) own.push(met(d, "muscle_kg", r1(o.muscle_kg)));
    if (o.hrv_sdnn != null) own.push(met(d, "hrv_sdnn", Math.round(o.hrv_sdnn)));
    if (o.vo2max != null) own.push(met(d, "vo2max", r1(o.vo2max)));
    if (o.distance_km != null) own.push(met(d, "distance_km", r1(o.distance_km)));
    // Whoop owns these: Apple only fills a day Whoop has not written
    if (o.rhr != null) soft.push(met(d, "rhr", Math.round(o.rhr)));
    if (o.active_kcal != null && o.basal_kcal != null && d < new Date().toISOString().slice(0, 10)) soft.push(met(d, "total_kcal", Math.round(o.active_kcal + o.basal_kcal)));
  }
  await up("kaloria_metrics", "user_id,day,key", own);
  await up("kaloria_metrics", "user_id,day,key", soft, true);

  const wk = workouts.map((w) => {
    const start = String(w?.start ?? ""), end = String(w?.end ?? ""), d = dayOf(start);
    if (!ok(d)) return null;
    const ae = w?.activeEnergyBurned ?? w?.activeEnergy;
    const mins = Number(w?.duration) ? Number(w.duration) / 60 : (Date.parse(end.replace(" ", "T").replace(" ", "")) - Date.parse(start.replace(" ", "T").replace(" ", ""))) / 60000;
    return { user_id: uid, id: `hae-${w?.id ?? `${start}-${w?.name}`}`, day: d, sport: `Apple · ${String(w?.name ?? "Тренировка")}`, started_at: null,
      minutes: Number.isFinite(mins) ? Math.round(mins) : null, strain: null, kcal: ae?.qty != null ? Math.round(kcal(Number(ae.qty), ae.units)) : null, avg_hr: w?.avgHeartRate?.qty ?? null };
  }).filter(Boolean);
  await up("kaloria_workouts", "user_id,id", wk);

  console.log("hae", uid.slice(0, 8), "days", days.length, "workouts", wk.length);
  return json({ ok: true, days: days.length, workouts: wk.length, weights: weights.length });
});
