# Доски — PWA с синхронизацией через Supabase

## Подключение Supabase (5 минут)
1. **Таблица.** Supabase → SQL Editor → вставь содержимое `supabase.sql` → Run.
2. **Код в письме.** Authentication → Email Templates → Magic Link: добавь в текст письма `{{ .Token }}`,
   например: `Твой код для входа: {{ .Token }}`. Без этого придёт только ссылка, а приложению нужен код.
3. **Ключи.** Project Settings → API → скопируй Project URL и anon public key в `config.js`.

## Выкладка
Залей все файлы папки в корень репозитория → Settings → Pages → Deploy from branch → main / root.

## На iPhone
Открой адрес в Safari → «Поделиться» → «На экран Домой». Войди через облачко внизу справа.
