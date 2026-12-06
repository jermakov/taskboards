// Kaloria · «Пропущенные калории»: текст → блюда с граммами и КБЖУ.
// Секреты: ANTHROPIC_API_KEY (обязательно), ANTHROPIC_MODEL (по умолчанию claude-haiku-5-5).
// verify_jwt = true: вызывать может только вошедший пользователь.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MEALS = ["breakfast", "lunch", "dinner", "snack"];

function prompt(text: string, ref: string) {
  return `Ты — калькулятор питания. Человек задним числом описал, что ел за день, приблизительно. Разбери описание на отдельные продукты и блюда.

Для каждой позиции верни:
- meal: "breakfast" | "lunch" | "dinner" | "snack" — по словам человека («на завтрак», «вечером»…); если не ясно — "snack"
- name: короткое название по-русски, с уточнением вида («Борщ со сметаной», «Макароны с сыром»)
- grams: вес съеденного в граммах. Штуки, тарелки, ложки, кусочки переводи в граммы по типичным средним порциям (круассан ≈ 60 г, тарелка супа ≈ 300 г, порция пасты ≈ 250 г готовой, кусок хлеба ≈ 30 г, столовая ложка сметаны ≈ 20 г, капучино ≈ 250 мл). Если количество не названо — одна обычная порция.
- kcal, protein, fat, carbs: значения НА 100 г для типичного домашнего или ресторанного рецепта; если продукт есть в справочнике ниже — бери значения оттуда
- assumption: коротко по-русски, что предположено о количестве («2 шт по 60 г», «глубокая тарелка»)
Добавки вроде сметаны, масла, соуса, сахара в напитке, если они названы, — отдельными позициями.
Не придумывай еду, которой нет в описании. Если часть описания непонятна — опиши это в поле unclear одной фразой, иначе пустая строка.

Ответь ТОЛЬКО JSON без пояснений:
{"items":[{"meal":"breakfast","name":"…","grams":120,"kcal":406,"protein":8.2,"fat":21,"carbs":45.8,"assumption":"…"}],"unclear":""}

Справочник, значения на 100 г (название|ккал|белки|жиры|углеводы):
${ref}

Описание человека:
"""${text.replaceAll('"""', '"')}"""`;
}

function clean(v: any) {
  const n = (x: unknown, max: number) => { const y = Number(x); return Number.isFinite(y) && y >= 0 ? Math.min(max, y) : 0; };
  const items = (Array.isArray(v?.items) ? v.items : []).map((x: any) => ({
    meal: MEALS.includes(x?.meal) ? x.meal : "snack",
    name: String(x?.name ?? "").trim().slice(0, 80),
    grams: n(x?.grams, 3000), kcal: n(x?.kcal, 950), protein: n(x?.protein, 100), fat: n(x?.fat, 100), carbs: n(x?.carbs, 100),
    assumption: String(x?.assumption ?? "").slice(0, 120),
  })).filter((x: any) => x.name && x.grams > 0);
  return { items, unclear: String(v?.unclear ?? "").slice(0, 200) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "no_key", message: "На сервере не задан ANTHROPIC_API_KEY" }, 500);

  let text = "";
  try { text = String((await req.json())?.text ?? "").trim(); } catch { /* empty */ }
  if (text.length < 4 || text.length > 4000) return json({ error: "bad_text", message: "Опиши, что ты ел (до 4000 символов)" }, 400);

  // справочник базовых продуктов — с правами вошедшего пользователя (RLS)
  let ref = "";
  try {
    const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/kaloria_foods?select=name,kcal,protein,fat,carbs&owner=is.null&limit=400`, {
      headers: { apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "", Authorization: req.headers.get("Authorization") ?? "" },
    });
    if (r.ok) ref = (await r.json()).map((f: any) => `${f.name}|${f.kcal}|${f.protein}|${f.fat}|${f.carbs}`).join("\n");
  } catch { /* справочник необязателен */ }

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("ANTHROPIC_MODEL") || "claude-haiku-5-5",
      max_tokens: 2500,
      messages: [{ role: "user", content: prompt(text, ref) }],
    }),
  });
  if (!r.ok) return json({ error: "llm", message: `Claude API: ${r.status}` }, 502);
  const out = await r.json();
  const raw = (out.content ?? []).map((c: any) => c.text ?? "").join("");
  const a = raw.indexOf("{"), b = raw.lastIndexOf("}");
  try { return json(clean(JSON.parse(raw.slice(a, b + 1)))); }
  catch { return json({ error: "parse", message: "Не получилось разобрать ответ. Попробуй переформулировать." }, 502); }
});
