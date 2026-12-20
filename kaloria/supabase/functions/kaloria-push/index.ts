// Kaloria · пуш-уведомления. Вызывается из pg_cron каждые 10 минут (mode: "cron" + пароль из Vault)
// и из приложения для проверки (mode: "test", с токеном пользователя). verify_jwt = false: авторизация внутри.
// Ключи VAPID функция создаёт сама при первом запуске и хранит в Vault; шифрование — RFC 8291 (aes128gcm) на WebCrypto.
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const enc = new TextEncoder();
const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

type Keys = { priv: JsonWebKey; pub: string; cron: string };
let KEYS: Keys | null = null;
async function keys(): Promise<Keys> {
  if (KEYS) return KEYS;
  let { data } = await db.rpc("kaloria_push_secrets");
  if (!data?.kaloria_vapid_private) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const priv = await crypto.subtle.exportKey("jwk", kp.privateKey);
    const pub = b64u(await crypto.subtle.exportKey("raw", kp.publicKey));
    await db.rpc("kaloria_push_setkeys", { p_priv: JSON.stringify(priv), p_pub: pub });
    ({ data } = await db.rpc("kaloria_push_secrets"));
  }
  KEYS = { priv: JSON.parse(data.kaloria_vapid_private), pub: data.kaloria_vapid_public, cron: data.kaloria_push_cron };
  return KEYS;
}

async function vapid(endpoint: string, k: Keys) {
  const key = await crypto.subtle.importKey("jwk", k.priv, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const h = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const p = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "mailto:kaloria@jermakov.github.io" })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${h}.${p}`));
  return `vapid t=${h}.${p}.${b64u(sig)}, k=${k.pub}`;
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, bytes * 8));
}

// RFC 8291: тело шифруется под ключ подписки (p256dh + auth)
async function encrypt(sub: { p256dh: string; auth: string }, text: string) {
  const ua = unb64u(sub.p256dh), auth = unb64u(sub.auth);
  const as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(enc.encode("WebPush: info\0"), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, cat(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}

type Sub = { endpoint: string; p256dh: string; auth: string; user_id: string };
async function send(sub: Sub, msg: Record<string, unknown>) {
  const k = await keys();
  const r = await fetch(sub.endpoint, {
    method: "POST",
    headers: { Authorization: await vapid(sub.endpoint, k), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "7200", Urgency: "normal" },
    body: await encrypt(sub, JSON.stringify(msg)),
  });
  if (r.status === 404 || r.status === 410) await db.from("kaloria_push_subs").delete().eq("endpoint", sub.endpoint);
  if (!r.ok) console.error("push", r.status, (await r.text()).slice(0, 200));
  return r.status;
}

const hm = (s: string) => { const [h, m] = String(s || "").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
function localNow(tz: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
    .formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, min: (Number(parts.hour) % 24) * 60 + Number(parts.minute) };
}

// условие и текст каждого уведомления; null — сейчас слать незачем (уже сделано)
async function check(kind: string, uid: string, day: string): Promise<Record<string, unknown> | null> {
  if (kind === "mor") {
    const { data } = await db.from("kaloria_morning_days").select("morning").eq("user_id", uid).eq("day", day).maybeSingle();
    const d = data?.morning, ids = Object.keys(d?.plan || {}), left = ids.filter((id) => !d?.res?.[id]).length;
    if (ids.length && !left) return null;
    return { title: "Утро", body: ids.length ? `Осталось ${left} из ${ids.length} упражнений. 10 минут — и день засчитан.` : "Утренняя рутина ещё не начата. 10 минут — и день засчитан.", go: "morning", tag: "mor" };
  }
  if (kind === "weigh") {
    const { data } = await db.from("kaloria_weights").select("kg").eq("user_id", uid).eq("day", day).maybeSingle();
    return data ? null : { title: "Взвесься", body: "Натощак, до еды — и запиши вес.", go: "weight", tag: "weigh" };
  }
  if (kind === "food" || kind === "dinner") {
    let q = db.from("kaloria_entries").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("day", day);
    if (kind === "dinner") q = q.eq("meal", "dinner");
    const { count } = await q;
    if (count) return null;
    return kind === "food"
      ? { title: "Дневник пустой", body: "С утра ничего не записано. Скажи словами, что ел, — Kaloria посчитает.", go: "food", tag: "food" }
      : { title: "Ужин не записан", body: "Надиктуй, что ел вечером, пока помнишь.", go: "dinner", tag: "dinner" };
  }
  return null;
}

async function cron() {
  const { data: subs } = await db.from("kaloria_push_subs").select("endpoint,p256dh,auth,user_id");
  const byUser: Record<string, Sub[]> = {};
  for (const s of subs || []) (byUser[s.user_id] ||= []).push(s);
  const users = Object.keys(byUser);
  if (!users.length) return { users: 0, sent: 0 };
  const { data: sets } = await db.from("kaloria_settings").select("user_id,notify,tz").in("user_id", users);
  let sent = 0;
  for (const st of sets || []) {
    const tz = st.tz || "Europe/Riga";
    let now; try { now = localNow(tz); } catch { now = localNow("Europe/Riga"); }
    for (const [kind, cfg] of Object.entries((st.notify || {}) as Record<string, { on?: boolean; at?: string }>)) {
      const at = hm(cfg?.at || "");
      if (!cfg?.on || now.min < at || now.min >= at + 120) continue; // окно 2 часа: пропущенное позже не догоняем
      const { data: claim } = await db.from("kaloria_push_log").upsert({ user_id: st.user_id, day: now.day, kind }, { onConflict: "user_id,day,kind", ignoreDuplicates: true }).select();
      if (!claim?.length) continue; // уже проверяли сегодня
      const msg = await check(kind, st.user_id, now.day);
      if (!msg) continue;
      for (const s of byUser[st.user_id]) if ((await send(s, msg)) < 300) sent++;
      await db.from("kaloria_push_log").update({ sent: true }).eq("user_id", st.user_id).eq("day", now.day).eq("kind", kind);
    }
  }
  return { users: users.length, sent };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body: any = {};
  try { body = await req.json(); } catch { /* empty */ }
  try {
    const k = await keys();
    if (body?.mode === "cron") {
      if (!k.cron || body.secret !== k.cron) return json({ error: "forbidden" }, 403);
      return json(await cron());
    }
    // всё остальное — от пользователя приложения
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await db.auth.getUser(token);
    if (!u?.user) return json({ error: "auth", message: "Нужно войти" }, 401);
    if (body?.mode === "key") return json({ key: k.pub });
    if (body?.mode === "test") {
      const { data: subs } = await db.from("kaloria_push_subs").select("endpoint,p256dh,auth,user_id").eq("user_id", u.user.id);
      if (!subs?.length) return json({ error: "nosub", message: "Это устройство ещё не подписано" }, 400);
      const st = await Promise.all(subs.map((s) => send(s, { title: "Kaloria", body: "Уведомления работают. Так будут выглядеть напоминания.", go: "today", tag: "test" })));
      return json({ ok: st.some((x) => x < 300), statuses: st });
    }
    return json({ error: "mode" }, 400);
  } catch (e) {
    console.error("push fn", e);
    return json({ error: "push", message: "Не получилось отправить" }, 500);
  }
});
