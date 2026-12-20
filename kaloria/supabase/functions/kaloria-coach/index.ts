// Kaloria · разбор описаний для «Спорта»: упражнение для Утра (mode: "exercise") и занятия за день (mode: "activity").
// Секреты: ANTHROPIC_API_KEY, ANTHROPIC_MODEL (по умолчанию claude-haiku-5-5). verify_jwt = true.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function claude(key: string, content: string) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: Deno.env.get("ANTHROPIC_MODEL") || "claude-haiku-5-5", max_tokens: 1500, messages: [{ role: "user", content }] }),
  });
  if (!r.ok) { let m = ""; try { m = (await r.json())?.error?.message || ""; } catch { /* not json */ } console.error("anthropic", r.status, m); throw Object.assign(new Error(/credit balance/i.test(m) ? "На счёте Claude API нет кредитов" : `Claude API ${r.status}`), { api: true }); }
  const raw = ((await r.json()).content ?? []).map((c: any) => c.text ?? "").join("").replace(/```(?:json)?/gi, "");
  const s = raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1);
  try { return JSON.parse(s); } catch { return JSON.parse(s.replace(/,\s*([}\]])/g, "$1")); }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "no_key", message: "На сервере не задан ANTHROPIC_API_KEY" }, 500);
  let body: any = {};
  try { body = await req.json(); } catch { /* empty */ }

  if (body?.mode === "exercise") {
    const text = String(body.text ?? "").trim().slice(0, 600);
    if (text.length < 3) return json({ error: "bad_text", message: "Опиши упражнение хотя бы парой слов" }, 400);
    const base = (Array.isArray(body.base) ? body.base : []).slice(0, 60).map((b: any) => `${String(b?.id ?? "").slice(0, 20)}: ${(Array.isArray(b?.names) ? b.names : []).map(String).join(" / ").slice(0, 200)}`).join("\n");
    try {
      const v = await claude(key, exercisePrompt(text, base));
      const ids = new Set((Array.isArray(body.base) ? body.base : []).map((b: any) => String(b?.id ?? "")));
      return json(cleanExercise(v, ids));
    } catch (e) {
      return json({ error: "exercise", message: (e as any)?.api ? (e as Error).message : "Не получилось разобрать. Попробуй описать иначе." }, 502);
    }
  }

  if (body?.mode === "activity") {
    const text = String(body.text ?? "").trim().slice(0, 600);
    if (text.length < 3) return json({ error: "bad_text", message: "Опиши, чем занимался" }, 400);
    try {
      const v = await claude(key, activityPrompt(text));
      const items = (Array.isArray(v?.items) ? v.items : []).map((x: any) => ({
        name: String(x?.name ?? "").trim().slice(0, 40),
        min: Math.max(1, Math.min(600, Math.round(Number(x?.min) || 0))),
        type: ["rower", "run", "walk"].includes(x?.type) ? x.type : null,
      })).filter((x: any) => x.name && Number(x?.min) > 0).slice(0, 8);
      return json({ items, unclear: String(v?.unclear ?? "").slice(0, 200) });
    } catch (e) {
      return json({ error: "activity", message: (e as any)?.api ? (e as Error).message : "Не получилось разобрать. Попробуй описать иначе." }, 502);
    }
  }

  return json({ error: "mode", message: "Неизвестный режим" }, 400);
});

function exercisePrompt(text: string, base: string) {
  return `Ты — тренер. Человек описал упражнение для утренней зарядки дома без оборудования. Определи, что это за упражнение.

Упражнения, которые уже есть (id: названия ступеней):
${base}

Если описание — это одно из этих упражнений (или его ступень), верни его id в match и больше ничего не придумывай.
Иначе match = null и опиши новое упражнение.

Ответь ТОЛЬКО JSON без пояснений:
{"match":"id или null","name":"короткое название по-русски","names":["ступень 1","ступень 2 — сложнее","ступень 3 — ещё сложнее"],"names_en":["step 1","step 2","step 3"],"tips":["техника ступени 1, 1–2 предложения","чем отличается ступень 2","чем отличается ступень 3"],"perLeg":false,"unit":"reps","hard":false,"unclear":""}

Правила:
- names[0] — само упражнение, как его описал человек; ступени 2 и 3 — естественное усложнение того же движения (пауза, темп, амплитуда, одна нога, прыжок).
- perLeg всегда false: повторы считаются общим количеством, обе ноги/стороны вместе. В tips так и пиши: «считай общее количество».
- unit: "sec", если упражнение на удержание по времени (планка, стульчик у стены, вис); иначе "reps".
- hard: true для тяжёлых взрывных упражнений (уровня бёрпи), где повторов должно быть меньше.
- tips по-русски, конкретно: положение тела, на что смотреть, частые ошибки.
- Если это не упражнение или непонятно — match null, name "" и одна фраза в unclear.

Описание: """${text.replaceAll('"""', '"')}"""`;
}

function cleanExercise(v: any, ids: Set<string>) {
  const str = (x: unknown, n: number) => String(x ?? "").trim().slice(0, n);
  const arr = (x: unknown, n: number) => (Array.isArray(x) ? x : []).map((y) => str(y, n)).filter(Boolean).slice(0, 3);
  const match = typeof v?.match === "string" && ids.has(v.match) ? v.match : null;
  const name = str(v?.name, 60);
  if (match) return { match };
  if (!name) return { match: null, name: "", unclear: str(v?.unclear, 200) || "Не понял, что это за упражнение." };
  const names = arr(v?.names, 60); if (!names.length) names.push(name);
  const unit = v?.unit === "sec" ? "sec" : "reps";
  return { match: null, name, names, names_en: arr(v?.names_en, 60), tips: arr(v?.tips, 400), perLeg: false, unit,
    mult: unit === "sec" ? 3 : v?.hard === true ? 0.6 : 1, unclear: "" };
}

function activityPrompt(text: string) {
  return `Человек описал свою спортивную активность за день. Разбери на отдельные занятия.

Для каждого верни:
- name: короткое название по-русски с большой буквы («Теннис», «Плавание», «Йога», «Велосипед»)
- min: длительность в минутах (час = 60, полчаса = 30). Если длительность не названа — типичная для такого занятия.
- type: "rower" для гребли, "run" для бега, "walk" для ходьбы; иначе null

Ответь ТОЛЬКО JSON без пояснений:
{"items":[{"name":"Теннис","min":60,"type":null}],"unclear":""}

Не придумывай занятий, которых нет в описании. Если это не спорт и не активность — items пустой, одна фраза в unclear.

Описание: """${text.replaceAll('"""', '"')}"""`;
}
