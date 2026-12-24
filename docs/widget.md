# Виджет iPhone «Kaloria День»
Код виджета: `docs/kaloria-widget.js`, стиль «Three dials» в духе Whoop, обновление раз в час по расписанию. Часовой пояс Europe/Riga. Он рисует файл `data.json` с ключами:

| Ключ | Откуда |
|---|---|
| at, day | время запуска в UTC; сегодняшняя дата |
| rec, sleep, need, hrv, rhr | `kaloria_metrics`, src `whoop`, последний день с `recovery_pct`: recovery_pct, sleep_h, sleep_need_h, hrv, rhr |
| strain | `kaloria_metrics`, последний день с ключом `strain` |
| strainGoal | `select public.kaloria_strain_goal()` |
| eaten, protein | суммы `kcal` и `protein` из `kaloria_entries` за сегодня |
| move, steps | `active_kcal` и `steps` из `kaloria_activity` за сегодня |
| proteinGoal, moveGoal, stepsGoal, goalKg | `kaloria_settings`: protein_g, active_goal, steps_goal, goal_kg |
| limit | kcal_limit + round(move × activity_pct / 100) |
| kg | последний вес из `kaloria_weights` |
| morTotal, morDone | `kaloria_morning_days` за сегодня: число ключей в morning->plan и сколько из них заполнено в morning->res |

Запрос только на чтение. Нет значения: null.
