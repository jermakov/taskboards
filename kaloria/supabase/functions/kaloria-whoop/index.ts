// Kaloria · Whoop: OAuth connect, token refresh and sync of recovery, sleep and strain into kaloria_metrics.
// Secrets: WHOOP_CLIENT_ID, WHOOP_CLIENT_SECRET. Optional: KALORIA_APP_URL.
// verify_jwt = false: the OAuth callback comes from the browser without a JWT; other actions check the user's JWT here.
const SB = Deno.env.get("SUPABASE_URL")!;
const SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CID = (Deno.env.get("WHOOP_CLIENT_ID") ?? "").trim();
const CSEC = (Deno.env.get("WHOOP_CLIENT_SECRET") ?? "").trim();
const APP = Deno.env.get("KALORIA_APP_URL") || "https://jermakov.github.io/taskboards/kaloria/";
const API = "https://api.prod.whoop.com/developer";
const AUTH = "https://api.prod.whoop.com/oauth/oauth2/auth";
const TOKEN = "https://api.prod.whoop.com/oauth/oauth2/token";
const REDIRECT = `${SB}/functions/v1/kaloria-whoop`;
const SCOPES = "offline read:recovery read:sleep read:cycles read:workout read:profile read:body_measurement";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const back = (q: string) => new Response(null, { status: 302, headers: { Location: `${APP}?whoop=${q}` } });

async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, "Content-Type": "application/json", ...(init.headers || {}) } });
  if (!r.ok) throw new Error(`db ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const getRow = async (uid: string) => (await db(`kaloria_whoop?user_id=eq.${uid}&select=*`))?.[0] ?? null;
const upsertRow = (row: Record<string, unknown>) => db("kaloria_whoop?on_conflict=user_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ ...row, updated_at: new Date().toISOString() }) });

async function userOf(req: Request): Promise<string | null> {
  const a = req.headers.get("Authorization"); if (!a) return null;
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SRK, Authorization: a } });
  if (!r.ok) { console.error("auth user", r.status, (await r.text()).slice(0, 200)); return null; }
  return (await r.json())?.id ?? null;
}

async function tokenCall(params: Record<string, string>) {
  // client_secret_post first; if Whoop rejects the client, retry with HTTP Basic
  let r = await fetch(TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ ...params, client_id: CID, client_secret: CSEC }) });
  let t = await r.text();
  if (r.status === 401) {
    console.error("token post 401, retry basic; id len", CID.length, "secret len", CSEC.length);
    r = await fetch(TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${btoa(`${CID}:${CSEC}`)}` }, body: new URLSearchParams({ ...params, client_id: CID }) });
    t = await r.text();
  }
  if (!r.ok) { console.error("whoop token", r.status, t.slice(0, 600)); throw new Error(`Whoop token ${r.status}: ${t.slice(0, 200)}`); }
  const j = JSON.parse(t);
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: new Date(Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60000).toISOString() };
}
async function accessFor(uid: string) {
  const row = await getRow(uid);
  if (!row?.connected || !row.refresh_token) throw new Error("not_connected");
  if (row.access_token && Date.parse(row.expires_at) > Date.now()) return row.access_token as string;
  try {
    const t = await tokenCall({ grant_type: "refresh_token", refresh_token: row.refresh_token, scope: "offline" });
    await upsertRow({ user_id: uid, ...t });
    return t.access_token as string;
  } catch (e) {
    // два параллельных вызова: Whoop принимает refresh token один раз. Если соседний вызов уже обновил токен — берём его.
    const now = await getRow(uid);
    if (now?.access_token && now.refresh_token !== row.refresh_token && Date.parse(now.expires_at) > Date.now()) return now.access_token as string;
    console.error("whoop refresh failed", String(e));
    throw new Error("Доступ к Whoop истёк — нажми «Переподключить Whoop»");
  }
}
async function list(token: string, path: string, start: string) {
  const out: any[] = []; let next = "";
  for (let i = 0; i < 8; i++) {
    const u = new URL(`${API}${path}`); u.searchParams.set("limit", "25"); u.searchParams.set("start", start); if (next) u.searchParams.set("nextToken", next);
    const r = await fetch(u, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(`Whoop ${path} ${r.status}`);
    const j = await r.json(); out.push(...(j.records || [])); next = j.next_token || "";
    if (!next) break;
  }
  return out;
}
const offMin = (off = "+00:00") => { const m = /^([+-])(\d{2}):?(\d{2})$/.exec(off || "+00:00"); return (m?.[1] === "-" ? -1 : 1) * ((Number(m?.[2]) || 0) * 60 + (Number(m?.[3]) || 0)); };
// local calendar date of a UTC timestamp with Whoop's "+02:00" offset
function localDay(iso: string, off = "+00:00") {
  const m = /^([+-])(\d{2}):?(\d{2})$/.exec(off || "+00:00"); const sign = m?.[1] === "-" ? -1 : 1;
  const ms = Date.parse(iso) + sign * ((Number(m?.[2]) || 0) * 60 + (Number(m?.[3]) || 0)) * 60000;
  return new Date(ms).toISOString().slice(0, 10);
}
const r1 = (x: number) => Math.round(x * 10) / 10, h = (ms: number) => Math.round((ms / 3600e3) * 100) / 100;

async function sync(uid: string, days = 14) {
  const token = await accessFor(uid);
  const start = new Date(Date.now() - days * 864e5).toISOString();
  const [sleeps, recs, cycles, works] = await Promise.all([list(token, "/v2/activity/sleep", start), list(token, "/v2/recovery", start), list(token, "/v2/cycle", start), list(token, "/v2/activity/workout", start)]);
  const rows: Record<string, unknown>[] = [];
  const put = (day: string, key: string, v: unknown) => { const n = Number(v); if (Number.isFinite(n)) rows.push({ user_id: uid, day, key, value: n, src: "whoop", updated_at: new Date().toISOString() }); };
  const sleepDay: Record<string, string> = {};
  for (const s of sleeps) {
    if (s.nap || s.score_state !== "SCORED" || !s.score) continue;
    const d = localDay(s.end, s.timezone_offset); sleepDay[s.id] = d;
    const st = s.score.stage_summary || {};
    put(d, "sleep_h", h((st.total_light_sleep_time_milli || 0) + (st.total_slow_wave_sleep_time_milli || 0) + (st.total_rem_sleep_time_milli || 0)));
    put(d, "deep_h", h(st.total_slow_wave_sleep_time_milli || 0));
    put(d, "rem_h", h(st.total_rem_sleep_time_milli || 0));
    if (s.score.sleep_performance_percentage != null) put(d, "sleep_score", Math.round(s.score.sleep_performance_percentage));
    if (s.score.respiratory_rate != null) put(d, "resp_rate", r1(s.score.respiratory_rate));
    if (s.score.sleep_efficiency_percentage != null) put(d, "sleep_eff", Math.round(s.score.sleep_efficiency_percentage));
    put(d, "light_h", h(st.total_light_sleep_time_milli || 0));
    put(d, "awake_h", h(st.total_awake_time_milli || 0));
    const nd = s.score.sleep_needed;
    if (nd) {
      put(d, "sleep_need_h", h((nd.baseline_milli || 0) + (nd.need_from_sleep_debt_milli || 0) + (nd.need_from_recent_strain_milli || 0) + (nd.need_from_recent_nap_milli || 0)));
      put(d, "sleep_debt_h", h(nd.need_from_sleep_debt_milli || 0));
    }
    const lt = new Date(Date.parse(s.end) + offMin(s.timezone_offset) * 60000);
    put(d, "wake_min", lt.getUTCHours() * 60 + lt.getUTCMinutes());
  }
  for (const r of recs) {
    const d = sleepDay[r.sleep_id]; if (!d || r.score_state !== "SCORED" || !r.score) continue;
    put(d, "recovery_pct", Math.round(r.score.recovery_score));
    put(d, "hrv", Math.round(r.score.hrv_rmssd_milli));
    put(d, "rhr", Math.round(r.score.resting_heart_rate));
    if (r.score.spo2_percentage != null) put(d, "spo2", r1(r.score.spo2_percentage));
    if (r.score.skin_temp_celsius != null) put(d, "skin_temp", r1(r.score.skin_temp_celsius));
  }
  const steps: Record<string, number> = {};
  for (const c of cycles) {
    if (!c.score) continue;
    // a cycle starts when you fall asleep; shift 6 h so a 23:30 bedtime still counts toward the next day
    const d = localDay(new Date(Date.parse(c.start) + 6 * 3600e3).toISOString(), c.timezone_offset);
    put(d, "strain", r1(c.score.strain));
    // шаги Whoop (поле step_count цикла, с сентября 2026): браслет носится круглосуточно, поэтому они главнее часов
    if (c.step_count != null && Number.isFinite(Number(c.step_count))) steps[d] = Math.round(Number(c.step_count));
    // total_kcal only for finished cycles, otherwise the day's burn would be partial
    if (c.end && c.score.kilojoule) put(d, "total_kcal", Math.round(c.score.kilojoule / 4.184));
    // running burn for the open cycle (and finished ones), with hours elapsed, so the app can count activity live
    if (c.score.kilojoule) {
      put(d, "cycle_kcal", Math.round(c.score.kilojoule / 4.184));
      put(d, "cycle_h", r1(((c.end ? Date.parse(c.end) : Date.now()) - Date.parse(c.start)) / 3600e3));
    }
  }
  const wrows = works.filter((w: any) => w.score_state === "SCORED" && w.score).map((w: any) => ({
    user_id: uid, id: String(w.id), day: localDay(w.start, w.timezone_offset), sport: String(w.sport_name ?? w.sport_id ?? "activity"),
    started_at: w.start, minutes: Math.round((Date.parse(w.end) - Date.parse(w.start)) / 60000),
    strain: r1(w.score.strain ?? 0), kcal: w.score.kilojoule ? Math.round(w.score.kilojoule / 4.184) : null, avg_hr: w.score.average_heart_rate ?? null,
  }));
  if (wrows.length) await db("kaloria_workouts?on_conflict=user_id,id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(wrows) });
  const srows = Object.entries(steps).map(([day, n]) => ({ user_id: uid, day, steps: n, steps_src: "whoop", updated_at: new Date().toISOString() }));
  if (srows.length) await db("kaloria_activity?on_conflict=user_id,day", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(srows) });
  // one row per (day, key): later records win
  const uniq = Object.values(Object.fromEntries(rows.map((x) => [`${x.day}|${x.key}`, x])));
  if (uniq.length) await db("kaloria_metrics?on_conflict=user_id,day,key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(uniq) });
  await upsertRow({ user_id: uid, synced_at: new Date().toISOString(), last_error: null });
  return { metrics: uniq.length, workouts: wrows.length, steps: srows.length, days: new Set(uniq.map((x) => x.day)).size };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);

  // OAuth callback from Whoop
  if (req.method === "GET") {
    const code = url.searchParams.get("code"), state = url.searchParams.get("state");
    if (url.searchParams.get("error")) return back("denied");
    if (!code || !state) return back("error");
    try {
      const row = (await db(`kaloria_whoop?state=eq.${encodeURIComponent(state)}&select=user_id,state_at`))?.[0];
      if (!row || Date.now() - Date.parse(row.state_at) > 15 * 60000) return back("expired");
      const t = await tokenCall({ grant_type: "authorization_code", code, redirect_uri: REDIRECT });
      await upsertRow({ user_id: row.user_id, ...t, connected: true, state: null });
      try { await sync(row.user_id, 30); } catch (e) { await upsertRow({ user_id: row.user_id, last_error: String(e).slice(0, 300) }); }
      return back("ok");
    } catch (e) {
      console.error("whoop callback", e);
      const msg = String(e instanceof Error ? e.message : e);
      try { const st = url.searchParams.get("state"); if (st) await db(`kaloria_whoop?state=eq.${encodeURIComponent(st)}`, { method: "PATCH", body: JSON.stringify({ last_error: msg.slice(0, 300) }) }); } catch { /* best effort */ }
      return back(/invalid_client/.test(msg) ? "badclient" : "error");
    }
  }

  const uid = await userOf(req);
  if (!uid) return json({ error: "auth", message: "Войди в Kaloria заново" }, 401);
  let body: any = {}; try { body = await req.json(); } catch { /* empty */ }

  if (!CID || !CSEC) return json({ error: "no_client", message: "В Supabase не заданы WHOOP_CLIENT_ID и WHOOP_CLIENT_SECRET" }, 500);

  try {
    if (body.action === "status") {
      const row = await getRow(uid);
      return json({ connected: !!row?.connected, synced_at: row?.synced_at ?? null, last_error: row?.last_error ?? null });
    }
    if (body.action === "start") {
      const st = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, "0")).join(""); // 8 chars
      await upsertRow({ user_id: uid, state: st, state_at: new Date().toISOString() });
      const u = new URL(AUTH);
      u.searchParams.set("client_id", CID); u.searchParams.set("redirect_uri", REDIRECT); u.searchParams.set("response_type", "code");
      u.searchParams.set("scope", SCOPES); u.searchParams.set("state", st);
      return json({ url: u.toString() });
    }
    if (body.action === "sync") return json(await sync(uid, Math.min(60, Math.max(2, Number(body.days) || 7))));
    if (body.action === "disconnect") {
      await upsertRow({ user_id: uid, connected: false, access_token: null, refresh_token: null, expires_at: null });
      return json({ ok: true });
    }
    return json({ error: "action" }, 400);
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    if (m === "not_connected") return json({ error: "not_connected", message: "Whoop не подключён" }, 400);
    console.error("whoop", m);
    await upsertRow({ user_id: uid, last_error: m.slice(0, 300) }).catch(() => {});
    return json({ error: "whoop", message: m.slice(0, 300) }, 502);
  }
});
