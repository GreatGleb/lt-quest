# Переезд Code.gs → Firebase: сценарий дня (Ф6)

Для Глеба (👤 = руками Глеб) и оператора. Каждый шаг — отметка в Журнале ПЛАН-РЕФАКТОР.md. Остановка записи ≤ 5 минут (шаги 3–6).
URL новой функции: `https://europe-central2-lt-quest-9489c.cloudfunctions.net/api`. Проект: `lt-quest-9489c`.
Script Properties: редактор Apps Script → ⚙ **Project settings** → внизу **Script properties** → **Edit script properties**.
Флаг читается при каждом запросе — новое развёртывание НЕ нужно. В Code.gs должна быть версия с режимами (ветка f6-cutover,
вставлена в редактор и **развёрнута один раз заранее**: Deploy → Manage deployments → ✏ → New version → Deploy; адрес /exec не меняется).

## A. За 1–3 дня (игра работает как обычно)

1. 👤 Вставить новый Code.gs, развернуть новую версию (см. выше). Проверка: игра работает, в Script properties `LTQ_MODE` пусто.
2. 👤 Редактор → функция `exportAll` → ▶ Выполнить. В журнале: `✅ lt-quest-export-….json — … КБ, … мс` (записать время).
   Файл появится в корне Google Диска → скачать на компьютер (в репозиторий и в чат не класть: там хеши паролей и токены).
3. Оператор, из корня `game/` (один раз: `gcloud auth application-default login`, `cd server && npm install`):
   ```
   node server/tools/import.js <export.json> --target firestore --project lt-quest-9489c            # пробный прогон: только счётчики
   node server/tools/import.js <export.json> --target firestore --project lt-quest-9489c --wipe --write   # ПЕРВЫЙ раз: стереть тестовое и записать всё
   node server/tools/verify.js <export.json> --target firestore --project lt-quest-9489c --gas tests/gasproc.js
   ```
   Ожидание: `verify` — 0 `DIFF`. Один раз включить TTL токенов:
   `gcloud firestore fields ttls update expires --collection-group=tokens --enable-ttl --project lt-quest-9489c`
4. Повторять сколько нужно (новый `exportAll` → `import.js … --write` без `--wipe`): пишет только разницу, при отсутствии изменений — 0 записей.
   **Откат:** ничего не нужно, игра всё это время на таблице.

## B. Подготовка в день переезда (до остановки)

5. 👤 Сделать **копию таблицы**: File → Make a copy (назвать `LT Quest — до переезда ГГГГ-ММ-ДД`). Откат после шага 10 — только отсюда.
6. Узнать сервисный аккаунт функции (gen2 по умолчанию — Compute Engine):
   `gcloud projects describe lt-quest-9489c --format='value(projectNumber)'` → номер `N`; аккаунт = `N-compute@developer.gserviceaccount.com`.
   (Сверить: `gcloud functions describe api --gen2 --region europe-central2 --project lt-quest-9489c --format='value(serviceConfig.serviceAccountEmail)'`.)
7. 👤 Открыть таблицу → Share → добавить этот адрес как **Editor** (письмо ему не нужно: снять «Notify»).
8. Оператор: `gcloud services enable sheets.googleapis.com --project lt-quest-9489c`
9. Оператор: подготовить `server/.env` (НЕ коммитить; `.env*` в `.gitignore`/`ignore` firebase.json):
   ```
   LTQ_JOBS=on
   SHEET_ID=<id таблицы из её адреса: docs.google.com/spreadsheets/d/<id>/edit>
   ```
   **Пока не деплоить**: с этим файлом деплой включает `pushTick` и `mirror`.
   Свежий `exportAll` ещё раз накануне — чтобы разница на шаге 12 была минимальной.

## C. Переезд (стоп ≤ 5 минут)

10. 👤 **Стоп.** Script properties: `LTQ_MODE` = `FROZEN` → Save. С этой секунды записи (вход/регистрация/сохранения) отвечают
    «Обновляем сервер, 2–5 минут…»; чтение работает. Сохранения на устройствах остаются в очереди клиента.
    **Откат:** стереть значение `LTQ_MODE` (оставить поле пустым) → всё как раньше, данные целы.
11. 👤 Триггеры (слева ⏰): **удалить триггер `pushTick`** (иначе двойные пуши; в FROZEN/MOVED он сам ничего не шлёт, но удалить надо).
    `exportAll` → ▶ → скачать файл.
12. Оператор: `import.js <export.json> --target firestore --project lt-quest-9489c --write` → `verify.js … --gas tests/gasproc.js`: 0 `DIFF`.
    **Откат при DIFF:** не переключать; стереть `LTQ_MODE`; разбираться, переезд в другой день.
13. 👤 Script properties: `LTQ_NEW_URL` = URL функции (выше), `LTQ_MODE` = `MOVED` → Save. С этой секунды ВСЕ запросы (и старых вкладок,
    и телефонов со старой версией) пересылаются в Firebase. Проверка: открыть `https://script.google.com/macros/s/…/exec` в браузере →
    `{"ok":true,"app":"lt-quest","moved":true}`; зайти в игру → прогресс на месте.
    **Откат (пока шаг 14 не сделан):** стереть `LTQ_MODE` → снова таблица; записанное в Firebase после шага 13 в таблицу не вернётся
    (решение «откат / чиним вперёд» — Глеб; в первые часы потерь почти нет).
14. Оператор: `firebase deploy --only functions` (из `game/`, с `server/.env` из шага 9) → в списке появились `api`, `pushTick`, `mirror`.
    Проверка: `firebase functions:list --project lt-quest-9489c`; Cloud Scheduler → `mirror` → Force run → в таблице листы обновились
    (токены в «Пуши» теперь хеши — это норма).
    **Откат:** после первого прогона `mirror` возврат на Code.gs — ТОЛЬКО из копии таблицы (шаг 5), его записи в таблицу затирают данные Code.gs.
    До первого запуска (час до ночи 03:00 Warsaw): убрать `server/.env`, `firebase deploy --only functions` — `pushTick`/`mirror` уйдут; триггер
    `pushTick` в Code.gs создать заново (`setup()`).

## D. Клиент и проверка

15. Оператор: ветка `f6-client` (один коммит: `js/config.js` CLOUD_URL → URL функции). 👤 Глеб говорит «пуш» → Pages обновится сама (версия
    штампуется в Actions). Не горит: пока не сделано, пересылка работает. Старые кэшированные версии продолжают работать через пересылку.
    **Откат:** `git revert` этого коммита + пуш; пересылка в Code.gs остаётся.
16. Проверка на боевом (👤 + оператор): вход под своим ником, урок до конца, «Рейтинг», 🔔 пуш себе (`pushTick` — Cloud Scheduler → Force run),
    зеркало: после Force run `mirror` — лист «Игроки» обновился. Логи: `firebase functions:log --project lt-quest-9489c`.
17. Пересылку в Code.gs держать ~1 месяц; потом — только «обнови страницу». Через неделю убрать `server/.env`-секреты с машины оператора.

## Что видит игрок во время FROZEN
Урок идёт дальше; на экране — «⚠️ Шаг не сохранился, попробуй ещё раз ↻». Автоповтора по таймеру в нынешнем клиенте НЕТ (проверено
тестом): неотправленное уходит с ближайшим сохранением (каждый ответ на шаг, конец урока, отметка времени через ~2,5 с после действия,
скрытие вкладки) — прогресс отправляется целиком — или по кнопке ↻. Очередь живёт в памяти вкладки: если игрок ЗАКРЫЛ вкладку,
не дождавшись, несохранённое теряется (как при любой потере связи). Поэтому FROZEN должен быть короче и в тихое время.
