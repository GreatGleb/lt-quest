# tts/ — свой голос LT Quest: Ingutė (Piper)

**С 2026-12-25 сайт говорит голосом Google**, этот сервер не используется. Вернуть Ингуте: `ttsOwn: "ingute-x2.r2"` в `js/langs/lt.js`.

Отдельная функция Firebase (codebase `tts`, Python 3.12, europe-central2) с тем же URL-контрактом, что у Google:

    GET https://europe-central2-lt-quest-9489c.cloudfunctions.net/tts/translate_tts?tl=lt&v=ingute&q=<текст>  →  audio/mpeg

- Синтез — рецепт автора голоса (`synth_reginute.py`: чистка текста, числа словами — `skaiciu_pletiklis.py`, паузы,
  без клиппинга). Ударения — словарь голоса + наши поправки `data/ltq_kirciai_extra.tsv` (строка ниже побеждает).
- Каждый звук делается один раз на всех: Firestore `ttsCache/<sha1(голос|версия поправок|текст в нижнем регистре)>`,
  ответ кэшируется на год. Поменяли поправки → новые ключи, звук переделается сам.
- Клиент (`js/sound.js`): сначала этот голос, ошибка → тот же кусок от Google, и минуту всё идёт в Google.
  Кэш в браузере (`sw.js`) хранит голоса раздельно: `lt@ingute:<текст>` / `lt:<текст>`.

## Деплой

    sh tts/tools/get_model.sh                     # модель 63 МБ в tts/models/ (не в git), проверка SHA-256
    cd tts && uv venv -p 3.12 venv && VIRTUAL_ENV=$PWD/venv uv pip install -r requirements.txt pip && cd ..
    firebase deploy --only functions:tts          # только голос; `--only functions` теперь деплоит оба codebase
    python3 tts/tools/warm.py                     # предгенерация встроенных уроков (~660 текстов, ~3 мин)

Локальная проверка без облака: `cd tts && venv/bin/python tools/test_local.py` (хранилище в памяти).
Тесты сайта: `tests/mksite.sh` обнуляет `TTS_OWN_URL`; свой голос — `tests/e2e106_own_voice.py` (фейк в fakegas).

## Лицензии

- Голос (`models/*.onnx`, `data/*.onnx.json`) — NewGenLTU OpenRAIL-D 1.0, `data/LICENSE-VOICE`. Требует пометки
  «машинный голос» — она в «Aa» (index.html `#rsVoice`). П. 5(v) — ждём письменного «да» автора (Hugging Face).
- Код этой папки (`synth_reginute.py`, `skaiciu_pletiklis.py`, `zodziai_trumpi.txt` — из репозиториев
  RobertasTa; фонетизатор — в пакете piper-tts) — GPL-3.0, `LICENSE`.
- Исследование и замеры: `../tts-proto/TTS_RESEARCH.md` (вне репозитория).
