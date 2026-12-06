# Kaloria

Трекер калорий: **лимит + активность (Apple Watch, % учёта) − съедено = осталось**, интервальное голодание и «пропущенные калории» (описал день словами → оценка через Claude).

- Адрес: https://jermakov.github.io/taskboards/kaloria/ (Safari → Поделиться → На экран «Домой»)
- Вход: тот же аккаунт, что в Таски-Доски и Editorix
- Supabase: общий проект «Family Cal», таблицы `kaloria_*`, функция `kaloria-estimate`
- Схема и стартовая база продуктов: `supabase/schema.sql`, `supabase/seed_foods.sql` (уже применены)

## Один раз настроить

1. **Пропущенные калории:** Supabase → Edge Functions → Secrets → `ANTHROPIC_API_KEY` (ключ с console.anthropic.com). Без него всё остальное работает, а эта функция покажет «не задан ключ».
2. **Apple Health:** Профиль → Создать токен → собрать команду по [SHORTCUT.md](SHORTCUT.md).

## Обновления

Подними версию `CACHE` в `sw.js`, чтобы iPhone подтянул новые файлы.
