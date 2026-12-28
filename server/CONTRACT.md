# Контракт сервера LT Quest (Ф0, снят с gas/Code.gs @ 2cfa807)

ТЗ для нового сервера (server/, Firebase). Новый сервер обязан отвечать **так же**, как Code.gs: те же поля, те же
тексты ошибок (клиент показывает их игроку). Эталон поведения — записанный трафик `tests/fixtures/traffic/*.jsonl`
(весь e2e через `LTQ_RECORD=… node tests/fakegas.js`), сравнение — `tests/difftest.js` (Ф1).

## Транспорт

- `POST CLOUD_URL`, тело — текст JSON `{path, token, body}` (Content-Type `text/plain;charset=utf-8` — без CORS-preflight).
  Ответ — JSON, `Access-Control-Allow-Origin: *`. `GET` → `{ok: true, app: "lt-quest"}`.
- Запрос > 400 000 символов → `{error: "слишком большой запрос"}`. Любое исключение → `{error: "<message>"}` (HTTP 200).
- `{error: "auth"}` — клиент выходит из аккаунта (js/core.js `call`). Неизвестный path → `{error: "unknown path <path>"}`.
- Клиент считает **сетевой** ошибкой (повтор, очередь UNSAVED) только сбой fetch / таймаут 15 с / ответ не-JSON.
- Все пишущие операции Code.gs выполняет под глобальной блокировкой (`locked_`). Новый сервер: транзакции.

## Курс (Я1)

- `body.course` (`^[a-z]{2,3}$`, нет/пусто → `lt`; иначе `{error: "неизвестный курс"}`) и `body.ntLang` (язык перевода нового урока, по умолчанию `ru`)
  есть у любого path; старый клиент без них = `lt`/`ru`, ответы не меняются. Курс `lt` = прежние коллекции без изменений; другой курс `c` —
  те же документы с теми же id в коллекциях `<коллекция>-<c>` (progress, play, srs, phrases, use, dayreports, lessonIdx, deleted, games,
  reports; счётчики игрока — `users-<c>`). Общие для курсов: users, tokens, lessons (id глобальный, поле `course`), lcount, rids, quota,
  requests, declines, reqmine, push. Рейтинг считается по `users` (= счётчики `lt`). Код — `server/course.js`.

## Поля фразы `tg` / `nt` (Я2)

- Фраза: `lt` → `tg` (изучаемый язык), `ru` → `nt` (перевод). Везде: урок `sentences[]`, карточка SRS, прогресс (`sentences{}` значения, `acts[]`,
  `sessions[].results[]`), сессия (`packs{}`, `attempts[].warm[]`). Ключи-тексты (карты `progress.sentences`, колода по фразе) — данные, не переименовываются.
  Таблица выше описывает те же поля под старыми именами. Тексты ошибок («в уроке нет предложений с lt и ru») не менялись.
- `norm.js` (один файл: `js/norm.js` = `server/norm.js`): `normSentence/Pack/Card/Progress/Session/Msg` принимают `lt/ru`, `tg/nt` и пары `<код>` (`es`/`ru`),
  отдают `tg/nt`; `old*` — обратно. Чистые функции, порядок ключей сохраняется, повторный прогон ничего не меняет.
- Входящее тело любого path нормализуется к `tg/nt`; сервер хранит и считает в них; хранимые документы со старыми именами читаются через нормализатор
  (миграция не обязательна для корректности: `tools/migrate-tg.js`, сухой прогон по умолчанию, идемпотентна).
- Формат ответа выбирает клиент: `fmt: 2` в body = `tg/nt`; без `fmt` (старый клиент / вкладка со старым кэшем / пересылка Code.gs) = `lt/ru`, как до Я2
  (`oldMsg`: ключи `pack`, `lesson`, `lessons`[с sentences], `srs`, `progress`, `session`). `tests/difftest.js` (записанный трафик старого клиента) = 26/26, 0 расхождений.
- Маркер: ответ на запрос с `fmt: 2` содержит `fmt: 2`. Клиент шлёт тела в СТАРОМ формате (lt/ru, с `fmt: 2`), пока не увидел маркер в каком-либо ответе
  (помнит в sessionStorage `ltq_wire`), потом — в новом: клиент, выложенный раньше сервера, не теряет данные. `progress.srs: 0` при непустой колоде клиент не считает сохранением.
- Я4d, коды текстов: каждая ошибка для игрока имеет стабильный `code` (+ `vars`, напр. `{n}` лимита, `{min}` блокировки): `fail(text, code, vars)` / `failAns(...)` в `util.js`.
  Ответ на запрос с `fmt: 2` = `{error: <русский текст как раньше>, code, vars, fmt: 2}` (и `code`/`vars` внутри `errors[]` у `lessons-access` / `admin-import`);
  без `fmt` (старый клиент, difftest) — ровно как раньше, без `code`/`vars` (`stripCodes` в `app.js`). Клиент показывает `t("server."+code, vars)` (js/i18n/ru/extras.js), иначе `error`.
  Список кодов и текстов = ключи `server.*` в extras.js; `tests/ya4_servercodes.js` сверяет побайтно. Не коды (технические): `auth`, `unknown path`, `bad day`, `store: …`.
- Я4d, пуши: `push-subscribe` / `push-state` принимают необязательный `ui` (язык интерфейса, `^[a-z]{2,3}$`, иначе ru), хранится в документе подписки (поле `ui`; нет `ui` — поля нет, прежнее значение сохраняется).
  Текст напоминания строит `pushText(snap, today, snapDay, ui, course)` из `server/i18n/<ui>.js` (нет файла / ключа → `server/i18n/ru.js`); ru = прежний текст байт в байт. Я9: документ `push/<fcm>` хранит `course` (курс, в котором устройство было при последнем push-subscribe / push-state; нет = lt) — общий текст называет язык курса (`server/langs.js` names/flag: «Пора позаниматься словацким 🇸🇰»).
- Порядок выкладки: СНАЧАЛА сервер (`firebase deploy --only functions`), потом клиент (push).
- Откат: сервер до Я2 не читает документы, записанные после Я2 (`tg/nt`) — откатывать сервер без клиента и без обратной миграции нельзя.

## Вход

- Токен: 64 hex (`[0-9a-f]{64}`), живёт 90 дней от создания (просрочен → удаляется, `auth`). Один игрок — много токенов.
- `me = {id, nick}`: id = ник в нижнем регистре. Админ: `id ∈ ['greatgleb']`.
- `optAuth`: нет токена / плохой → гость (`null`), без ошибки.

| path | вход | ответ | ошибки / правила |
|---|---|---|---|
| `register` | `{nick, password}` | `{token, nick}` | ник `^[\p{L}\p{N}_\-]{3,20}$` → иначе «ник: 3–20 символов, буквы, цифры, _ или -»; пароль 4–100 → «пароль: минимум 4 символа»; занят → «этот ник уже занят». Создаёт игрока в «Игроки» (xp 0) |
| `login` | `{nick, password}` | `{token, nick}` (nick — как при регистрации) | нет/неверно → «неверный ник или пароль»; 8 ошибок подряд → блок 15 мин: «слишком много попыток — подожди 15 минут»; успех обнуляет счётчик |
| `logout` 🔑 | — | `{ok: true}` | удаляет этот токен |

Пароль: `salt = uuid`; `h = salt + ':' + pass`; 100 раз `h = sha256hex(salt + h)` (UTF-8). Переносится как есть.

## Уроки

Урок (блоб): `{id, pack, declaredLevel, sentences[], story?, source?, chLevel?, chapter?{title,k,n,base?}, private?,
level, score, author, created, updated?}`. Фраза: `{lt ≤200, ru ≤200, scene ∈ SCENES | "", emoji[≤5], words{≤25},
note?, practice?: false, drill?: false, yt?: [id видео YouTube, с, по] (секунды)}`; фраз ≤ 30, без lt/ru отбрасываются; ни одной → «в уроке нет предложений с lt и ru»;
нет массива → «в уроке нет sentences». id = `'L' + base36(ms) + base36(rand 0..1295)`.
Уровень: `chLevel` → заявленный A1–C2 → авто (`assessLevel_`, Code.gs:305 — перенести 1:1); score всегда авто.
Хеш урока: sha256hex(отсортированные lt в нижнем регистре через `|`)[0..20].
Видимость `canSee`: общий — всем; личный — автору и админу.

| path | вход | ответ | правила |
|---|---|---|---|
| `lessons` | — | `{lessons: [индекс]}` | индекс без фраз, **новые первыми** (reverse порядка добавления): `{id, emoji, pack, level, score, author, count, created ISO, plays, story, yt? (true: урок с видео YouTube), access: private/public, byAdmin?, chapter?{title,k,n,base?}, chLevel?(=level, если глава), declaredLevel?}`. emoji = первое emoji первой фразы или 📘 |
| `lesson` | `{id}` | `{lesson: блоб}` | не видит / нет → «урок не найден» |
| `lessons-status` | `{ids}` | `{archived: [...]}` | см. `archivedOf_` Code.gs:592: из ids (≤2000, `^L[0-9a-z]{4,30}$`) — те, что не видны: `{id, why: hidden/deleted, author?, title?, by?: admin/owner}`; автор/название — только если урок у игрока в `_use` или он автор |
| `add-lesson` 🔑 | `{pack}` | `{duplicate, lesson}` | `private` только если `pack.private === true`. Дубль по хешу среди общих и своих → `{duplicate: true, lesson}`. Лимит 20 уроков/день (greatgleb 100), счётчик на день UTC, «лимит: не больше N уроков в день» |
| `append-lessons` 🔑 | `{ids, packs}` | `{lessons: [новые], renamed: [{id, pack, chapter}]}` | Code.gs:461: ids 1–200, packs 1–30; только своя целая глава (k = 1…n); один id без главы = отдельный урок → «Урок 1/N». Тексты ошибок: «нужны уроки главы», «нужны новые уроки», «урок главы не найден», «дописать можно только в свою главу», «это не отдельный урок», «это не целая глава», лимит как add-lesson (считает все новые). Имя «<title> · Урок k/N», обрезка до 80 с «…» |
| `delete-lesson` 🔑 | `{id}` | `{ok: true}` | = `lessons-access delete`, первая ошибка → исключение |
| `lessons-access` 🔑 | `{ids, action: publish/hide/delete}` | `{done: [id], errors: [{id, error}]}` | ≤200; не видит → «урок не найден»; не автор и не админ → «менять доступ может только автор» / «удалить урок может только его автор»; владелец главы может удалить чужое продолжение своей главы (`chapter.base = c\|<владелец>\|…`). delete → запись в «удалённые» (id, автор, название, когда, кто) |
| `lessons-usage` 🔑 | `{ids}` | `{attempts, done}` | у скольких ДРУГИХ игроков (не я, не автор) уроки в незаконченных попытках / пройдены; игрок считается один раз; не автор и не админ → «это может только автор урока» |
| `admin-import` 🔑 | `{lessons, publishNew}` | `{added: [pack], updated, unchanged, errors: [{pack, error}]}` | только админ («только для админа»); ≤100; поиск: id → название → хеш; найден → обновить (id, автор, «сыграно», доступ сохраняются), иначе добавить (личный, если не publishNew / `private: false`) |
| `leaderboard` | — | `{players: [{nick, xp, games, acc %|null, mastered, last YYYY-MM-DD}]}` | по xp убыв., ≤100 |

**_use** (кто начал/прошёл урок): для игрока — id уроков из `session.attempts[].key` и из `progress.sessions[].lessonId`
(только `^L…`). Обновляется при `session` и `progress`.

**Важно:** в таблице лист «Уроки» можно было править руками (Доступ и т. п.). После переезда — нельзя (зеркало).

## 🎬 Очередь видео (routes/yt.js)

Документы `yt/queue` `{jobs}` и `yt/worker` `{hash, made, seen}`; общие для всех курсов, задание хранит свой `course`. В Code.gs этих путей нет.

| path | вход | ответ | правила |
|---|---|---|---|
| `yt-add` 🔑 | `{link, course}` | `{job}` | только админ (и все `yt-*` с 🔑); ссылка YouTube или id; то же видео в том же курсе → `yt_dup`; ≤40 |
| `yt-jobs` 🔑 | — | `{jobs, worker: {made, seen} / null}` | новые первыми; status queued / working / done / error |
| `yt-retry`, `yt-remove` 🔑 | `{id}` | `{job}` / `{ok}` | повтор только после ошибки; убрать из списка (уроки остаются) |
| `yt-key` 🔑 | — | `{key}` | новый ключ ноутбука, показан один раз, хранится хеш; старый перестаёт работать |
| `yt-next` | `{key, wait?}` | `{job: {id, vid, course} / null}` | ключ вместо входа; недоделанное → старейшее; `wait` = сейчас не могу, показать причину; 3 остановки подряд → error |
| `yt-status` | `{key, id, step?, pct?, title?, error?}` | `{ok}` | задание убрали → `yt_no_job`, ноутбук бросает работу |
| `yt-lessons` | `{key, id, lessons}` + `course`, `ntLang` | `{ids}` | как `admin-import` от имени админа, новые всегда личные; только фразы этого видео |
| `yt-done` | `{key, id, doubts: [{tg, why, at}]}` | `{ok}` | уроков нет → ошибка |

## Прогресс игрока

| path | вход | ответ | правила |
|---|---|---|---|
| `state` 🔑 | — | `{me: {nick, admin}, progress, session, lastInput, srs: [карточки], lessons: [индекс], archived}` | progress: блоб; если xp в «Игроки» больше — подставить; нет блоба, но xp > 0 → `{xp}`; иначе null. archived — по id из progress+session |
| `srs` 🔑 | — | `{srs: [карточки]}` | |
| `glosses` 🔑 | `{have?}` | `{rev, glosses: {id урока: {слово: перевод / [переводы]}}}` или `{rev, same: true}`, + `more: true` | переводы слов уроков игрока для словаря; собирает сервер (`gloss/<id>`, отдельно от прогресса), ≤60 уроков за вызов, `more` → спросить ещё |
| `progress` 🔑 | `{progress, replace?, srs?}` | `{ok}` или `{ok, progress}`, + `srs: n` если прислали srs | нет объекта → «нет прогресса». Без replace: **слияние** `mergeProgress(хранимый, пришедший)` (js/merge.js — тот же файл); если в итоге есть то, чего не было в пришедшем → вернуть `progress`. Обновляет игрока: xp, игр = sessions.length, точность = среднее pct/100, освоено = фраз с lastResult «ок», последняя игра |
| `session` 🔑 | `{session, xp?}` | `{ok: true}` | хранит как есть (null — стереть); xp ≥ 0 → xp игрока = floor(xp) |
| `last-input` 🔑 | `{text}` | `{ok: true}` | ≤ 50 000 символов |
| `report` 🔑 | `{rid?, pack, text, level, lessonId?, game: {pct, correct, answered, mins, weak[]}}` | `{ok}` / `{ok, duplicate: true}` | rid повторился (последние 50) → не писать. Пишет отчёт и игру; lessonId → «сыграно» +1 |
| `day-report` 🔑 | `{day YYYY-MM-DD, lessons, pct, mins, xp, sent, text ≤45000}` | `{ok: true}` | одна запись на игрока×день, перезапись; плохой день → «bad day» |

SRS-карточка: `{lt ≤200, lesson_id ≤40, next_review YYYY-MM-DD, interval 1..3650, ease 1.3..3, last_result ok/meh/hint/bad/"",
error_count, review_count, added, last_review, active_ok, hint_count, ru ≤300}`. Ключ — игрок + lt. Сохранение: ≤500 за
запрос, без lt или next_review — пропуск; **пустое ru не затирает записанное**; одна фраза дважды в запросе — побеждает
последняя. Загрузка: только карточки с next_review.

## Опрос, отказы

| path | вход | ответ | правила |
|---|---|---|---|
| `request` | `{guest?, type, volume, how, payBook, payMonth, perDay, comment, from}` | `{ok, nick}` | ник = мой или `гость·<код 4–8 [0-9a-z]>` (нет кода → «нет кода гостя»); ≤10 в день на ник («лимит: не больше 10 запросов в день»); всё пусто → «пустой запрос». Пересчитать «Запросы — итоги» (Code.gs:663, варианты REQ_OPTIONS) |
| `my-requests` | `{guest?}` | `{requests: [{date, type, volume, how, payBook, payMonth, perDay, comment, from}]}` | новые первыми, ≤50 |
| `decline` | `{guest?, why[], better, from, device}` | `{ok: true}` | ≤5 в день; why — только из DECLINE_OPTIONS; пусто → «пустой ответ»; from/device — из списков (Code.gs:698). Пересчитать «Отказы — итоги» |

## Напоминания (пуши)

Подписка = устройство, ключ — FCM-токен (`^[\w:\-]{20,400}$`). Ник — только из токена входа.
Частоты `['3d','1d','2d','2w','1w','2m','1m']`, час 8…21 (иначе 19), часовой пояс (`pushTz_`), снимок `pushSnap_`.
Вся математика времени — `pushNext_` / `pushDecide_` / `pushText_` (Code.gs:741–990) — **перенос 1:1**.

| path | вход | ответ |
|---|---|---|
| `push-info` | `{fcm?}` | `{ok, freqs, mine: {freq, hour, next}|null, acct: {freq, hour}|null}` (acct — последняя подписка с моим ником) |
| `push-subscribe` | `{fcm, freq, hour, tz, snap, old?}` | `{ok, next, freq, hour}`; old — прежний токен устройства (его запись переносится); новая подписка — лимит 20/мин и 300/6 ч на всех: «Сейчас слишком много новых подписок — попробуй через минуту / позже» |
| `push-state` | `{fcm, snap}` | `{ok, next, freq, hour}` или `{ok: false, missing: true}`; ник = текущий вход (вышел → пусто) |
| `push-off` | `{fcm}` | `{ok: true}` |

Отправка: раз в час `pushTickAt_(now)` (Code.gs:996) — ≤500 за запуск, мёртвый токен → удалить подписку. В Firebase:
`admin.messaging()` вместо OAuth + HTTP v1 руками; сообщение — только data (sw.js показывает сам).

**Сделано в Ф4:** `server/push.js` (математика времени — копия Code.gs), `routes/push.js` (пути + `pushTickAt(store, now, send)`),
хранение `push/<токен>` (все времена — мс; `next` всегда > 0 → запрос `next <= now`), лимиты новых подписок — `quota/pushnew:*`.
Ошибки FCM: `registration-token-not-registered` → удалить; `invalid-registration-token` / `invalid-argument` про токен → удалить;
`mismatched-credential` — удалить только с текстом «SenderId mismatch» (иначе это нехватка прав IAM → повтор); прочее → повтор через 50 мин.
Отличие: Code.gs `fetchAll` при сетевой ошибке одного сообщения ронял всю пачку; здесь каждое сообщение отдельно.

## Что видит админ в таблице (зеркало после переезда)

Игроки, Уроки, Запросы (+итоги), Отказы (+итоги), Игры, Прогресс, Отчёты, Отчёты за день, SRS, Пуши.
Служебные (_auth, _tokens, _data, _lessons, _use, _deleted) в зеркало **не** идут (пароли и токены — никогда).

**Сделано в Ф4:** `server/mirror.js`, функция `mirror` (раз в сутки в 03:00 по Варшаве; вручную — «Run now» в Cloud Scheduler). Односторонняя
копия: каждый лист очищается и пишется заново, первая строка — «Только копия…». В «Пуши» вместо FCM-токена — `sha:` + 8 знаков хеша.
Порядок строк «Прогресс»/SRS — по порядку регистрации игроков (Code.gs ставил блок игравшего последним в конец). До переезда (Ф6) НЕ деплоить.
