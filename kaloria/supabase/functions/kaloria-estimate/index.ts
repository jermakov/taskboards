// Kaloria · «Пропущенные калории» (текст → блюда с КБЖУ), скриншоты устройств (mode: "shot" / "dev") и разбор недели (mode: "review").
// Секреты: ANTHROPIC_API_KEY (обязательно), ANTHROPIC_MODEL (по умолчанию claude-haiku-5-5).
// verify_jwt = true: вызывать может только вошедший пользователь.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
async function apiError(r: Response): Promise<string> {
  let m = "";
  try { const j = await r.json(); m = j?.error?.message || ""; } catch { /* body is not JSON */ }
  console.error("anthropic", r.status, m);
  if (/credit balance/i.test(m)) return "На счёте Claude API нет кредитов — пополни баланс в консоли Anthropic";
  if (r.status === 401) return "Ключ ANTHROPIC_API_KEY неверный или отозван";
  return `Claude API ${r.status}: ${m}`.slice(0, 300);
}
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

function shotPrompt(today: string) {
  const d = new Date(today + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1);
  const yesterday = d.toISOString().slice(0, 10);
  return `На картинке скриншот iPhone из приложения Whoop или Apple Health («Здоровье», «Фитнес», «Активность»). Найди на нём дневные данные.

Ответь ТОЛЬКО JSON без пояснений:
{"source":"whoop|apple_health|apple_fitness|other","date":"YYYY-MM-DD или null","active_kcal":число или null,"total_kcal":число или null,"steps":число или null,"weight_kg":число или null,"notes":"коротко по-русски, что на скрине"}

Правила:
- active_kcal — ТОЛЬКО активные калории: Active Energy / Move / «Активная энергия» / «Подвижность» / калории активности. Не путай с общим расходом.
- total_kcal — общий расход за день, если он показан (в Whoop главное число Calories — это общий расход вместе с базовым обменом).
- Если на скрине несколько тренировок, а дневного итога нет — сложи их калории в active_kcal и напиши об этом в notes.
- steps — шаги за день. weight_kg — вес; если в фунтах, переведи в кг.
- date — дата данных, если видна. Сегодня ${today}, вчера ${yesterday}. «Today/Сегодня» = ${today}. Не видно — null.
- Не выдумывай: нет значения на скрине — null. Числа без пробелов и единиц.`;
}

function cleanShot(v: any, today: string) {
  const n = (x: unknown, max: number) => { if (x == null || x === "") return null; const y = Number(String(x).replace(",", ".").replace(/\s/g, "")); return Number.isFinite(y) && y >= 0 && y <= max ? y : null; };
  const lo = new Date(today + "T12:00:00Z"); lo.setUTCDate(lo.getUTCDate() - 7);
  const d = typeof v?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.date) && v.date <= today && v.date >= lo.toISOString().slice(0, 10) ? v.date : null;
  const w = n(v?.weight_kg, 400);
  return {
    source: ["whoop", "apple_health", "apple_fitness"].includes(v?.source) ? v.source : "other", date: d,
    active_kcal: n(v?.active_kcal, 6000), total_kcal: n(v?.total_kcal, 12000), steps: n(v?.steps, 100000),
    weight_kg: w && w > 20 ? w : null, notes: String(v?.notes ?? "").slice(0, 160),
  };
}

function devPrompt(t: string) {
  const y = new Date(t + "T12:00:00Z"); y.setUTCDate(y.getUTCDate() - 1); const yesterday = y.toISOString().slice(0, 10);
  return `На картинке скриншот iPhone из Whoop, Apple Health («Здоровье»), Apple «Фитнес»/«Активность» или Zepp Life (весы/браслет Xiaomi). Извлеки ВСЕ показатели состояния, которые видны.

Ответь ТОЛЬКО JSON без пояснений:
{"source":"whoop|apple_health|apple_fitness|zepp_life|other","days":[{"date":"YYYY-MM-DD или null","metrics":{...}}],"notes":"коротко по-русски, что на скрине"}

Ключи metrics (только те, что реально видны; числа без единиц):
weight_kg (вес, фунты переведи в кг), body_fat_pct (% жира), muscle_kg (мышечная масса кг), visceral_fat (висцеральный жир, уровень), water_pct (вода %), bmi,
sleep_h (сон, часы десятичной дробью: 7 ч 30 мин = 7.5), sleep_score (качество/оценка сна в %, в Whoop — Sleep Performance), deep_h (глубокий сон ч), rem_h (REM ч),
recovery_pct (Whoop Recovery %), hrv (мс), rhr (пульс покоя), spo2 (%), resp_rate (дыханий в минуту),
strain (Whoop Strain), steps, active_kcal (ТОЛЬКО активные: Active Energy / Move / «Подвижность» / «Активная энергия»), total_kcal (общий расход; главное число Calories в Whoop — это общий, НЕ активный),
exercise_min (минуты упражнений/тренировки), stand_h (часы с разминкой), vo2max.

Правила:
- Сегодня ${t}, вчера ${yesterday}. «Today/Сегодня» = ${t}. Если на скрине несколько дней (недельный график) — отдельный элемент days на каждый день с видимыми числами. Если дата не видна — date null.
- Сон, восстановление, HRV, пульс покоя относи к дате утра, когда человек проснулся (как их показывает приложение).
- Не выдумывай и не пересчитывай: нет значения — не включай ключ.`;
}

function reviewPrompt(data: unknown) {
  return `Ты — личный аналитик здоровья. Вот данные человека из трекера Kaloria (JSON). Формат пар: [эта неделя, прошлая неделя]; для алкоголя: [среднее в дни с алкоголем, сколько дней, среднее без алкоголя, сколько дней]. null — нет данных.

${JSON.stringify(data).slice(0, 12000)}

Напиши разбор по-русски, на «ты», прямо и без сюсюканья, 5–8 коротких пунктов, каждый с новой строки и начинается с «• »:
- что заметно изменилось за неделю и насколько (с цифрами);
- что говорит сравнение дней с алкоголем и без, только если в группах хотя бы по 3 дня; иначе скажи, что данных мало;
- 2–3 конкретных действия на следующую неделю.
Не выдумывай данных, которых нет. Не делай медицинских диагнозов. Без заголовков и markdown, только пункты.`;
}

async function claudeText(key: string, content: unknown) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: Deno.env.get("ANTHROPIC_MODEL") || "claude-haiku-5-5", max_tokens: 1500, messages: [{ role: "user", content }] }),
  });
  if (!r.ok) throw Object.assign(new Error(await apiError(r)), { api: true });
  const out = await r.json();
  return (out.content ?? []).map((c: any) => c.text ?? "").join("").trim();
}

async function claude(key: string, content: unknown) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: Deno.env.get("ANTHROPIC_MODEL") || "claude-haiku-5-5", max_tokens: 2500, messages: [{ role: "user", content }] }),
  });
  if (!r.ok) throw Object.assign(new Error(await apiError(r)), { api: true });
  const out = await r.json();
  const raw = (out.content ?? []).map((c: any) => c.text ?? "").join("");
  return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "no_key", message: "На сервере не задан ANTHROPIC_API_KEY" }, 500);

  let body: any = {};
  try { body = await req.json(); } catch { /* empty */ }

  if (body?.mode === "dev") {
    const image = String(body.image ?? "");
    const today = /^\d{4}-\d{2}-\d{2}$/.test(body.today ?? "") ? body.today : new Date().toISOString().slice(0, 10);
    if (image.length < 100 || image.length > 7_000_000) return json({ error: "bad_image", message: "Не получилось прочитать картинку" }, 400);
    try {
      return json(await claude(key, [
        { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
        { type: "text", text: devPrompt(today) },
      ]));
    } catch (e) {
      return json({ error: "dev", message: (e as any)?.api ? (e as Error).message : "Не получилось распознать" }, 502);
    }
  }

  if (body?.mode === "review") {
    if (!body.data || typeof body.data !== "object") return json({ error: "bad_data", message: "Нет данных для разбора" }, 400);
    try { return json({ text: await claudeText(key, reviewPrompt(body.data)) }); }
    catch (e) { return json({ error: "review", message: e instanceof Error ? e.message : "Не получилось сделать разбор" }, 502); }
  }

  if (body?.mode === "shot") {
    const image = String(body.image ?? "");
    const today = /^\d{4}-\d{2}-\d{2}$/.test(body.today ?? "") ? body.today : new Date().toISOString().slice(0, 10);
    if (image.length < 100 || image.length > 7_000_000) return json({ error: "bad_image", message: "Не получилось прочитать картинку" }, 400);
    try {
      const v = await claude(key, [
        { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
        { type: "text", text: shotPrompt(today) },
      ]);
      return json(cleanShot(v, today));
    } catch (e) {
      return json({ error: "shot", message: (e as any)?.api ? (e as Error).message : "Не получилось распознать. Попробуй другой скриншот." }, 502);
    }
  }

  const text = String(body?.text ?? "").trim();
  const images = (Array.isArray(body?.images) ? body.images : []).map(String).filter((x: string) => x.length > 100 && x.length < 7_000_000).slice(0, 4);
  if ((text.length < 4 && !images.length) || text.length > 4000) return json({ error: "bad_text", message: "Опиши, что ты ел, или добавь фото" }, 400);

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
      max_tokens: 4000,
      messages: [{ role: "user", content: images.length ? [
        ...images.map((data: string) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } })),
        { type: "text", text: `На фото — еда, которую человек съел (${images.length} шт.). Определи блюда и оцени вес порций по фото: размер тарелки, приборы, толщина кусков. Если на фото еда не съедена целиком — учитывай слова человека. Если текст противоречит фото, верь тексту. Если на фото не еда — напиши это в unclear.\n\n` + prompt(text || "(описания нет — только фото)", ref) },
      ] : prompt(text, ref) }],
    }),
  });
  if (!r.ok) return json({ error: "llm", message: await apiError(r) }, 502);
  const out = await r.json();
  const raw = (out.content ?? []).map((c: any) => c.text ?? "").join("");
  const parsed = parseLoose(raw);
  if (parsed) return json(clean(parsed));
  console.error("estimate parse failed", out.stop_reason, raw.length, raw.slice(0, 400));
  // second try: ask the model to repair its own answer into strict JSON
  try {
    const r2 = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: Deno.env.get("ANTHROPIC_MODEL") || "claude-haiku-5-5", max_tokens: 4000, messages: [{ role: "user", content:
        `Перепиши этот ответ в строго валидный JSON того же формата (объект с полями items и unclear), без пояснений и без markdown. Если ответ оборван — допиши недостающие позиции по смыслу.\n\n${raw.slice(0, 12000)}` }] }),
    });
    if (r2.ok) { const o2 = await r2.json(); const p2 = parseLoose((o2.content ?? []).map((c: any) => c.text ?? "").join("")); if (p2) return json(clean(p2)); }
  } catch (e) { console.error("estimate repair failed", e); }
  return json({ error: "parse", message: "Не получилось разобрать ответ. Попробуй ещё раз или разбей список на две части." }, 502);
});

// tolerant JSON: strips code fences, trailing commas and text around the object
function parseLoose(raw: string): any {
  const t = raw.replace(/```(?:json)?/gi, "");
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  const s = t.slice(a, b + 1);
  for (const v of [s, s.replace(/,\s*([}\]])/g, "$1")]) { try { return JSON.parse(v); } catch { /* next */ } }
  return null;
}

