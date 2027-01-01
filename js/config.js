// LT Quest — settings

// 🔔 Напоминания (js/push.js, задача 11): веб-конфиг проекта Firebase + VAPID-ключ (Cloud Messaging → Web Push certificates).
// Пусто → 🔔 нигде не показывается.
const FIREBASE = {apiKey: "AIzaSyDaycFHXoYLaVdFZAXRK-G811krcBsJlgA", projectId: "lt-quest-9489c", messagingSenderId: "102868937591", appId: "1:102868937591:web:1b8d9014191016981a4f72"};
const FCM_VAPID = "BNHG4kxTOpQWP17Nj7ux0U5ZPgqtoN0uvmO1ju4O0CPvLT_iIzG7ewMLiFRVNcuo5aCGXWZCjkfRNUUYERaune4";
// URL веб-приложения Apps Script (…/exec). Пусто → игра работает только в гостевом режиме.
// Курс = изучаемый язык (lt, pl, en…). Данные игрока (прогресс, SRS, уроки…) у каждого курса свои; курс lt = как было до Я1.
// Переключателя в интерфейсе пока нет: localStorage ltq_course (проверка кода) или по умолчанию lt.
let CURRENT_COURSE = (() => { try { const c = JSON.parse(localStorage.getItem("ltq_course") || '"lt"'); return typeof c === "string" && /^[a-z]{2,3}$/.test(c) ? c : "lt"; } catch(e){ return "lt"; } })();
// Interface language UI_LANG (also the «tl» of Google Translate) lives in js/i18n.js (Я4), loaded before this file.
// api1 = функция 1-го поколения (5 ГБ трафика в месяц бесплатно); та же api (2-е поколение) работает рядом: вернуть = убрать «1».
const CLOUD_URL = "https://europe-central2-lt-quest-9489c.cloudfunctions.net/api1";
// Свой голос — Ingutė (Piper) на Firebase (tts/, codebase "tts"). Звучит только в курсе с ttsOwn (js/langs/); сейчас ни в одном — везде Google.
const TTS_OWN_URL = "https://europe-central2-lt-quest-9489c.cloudfunctions.net/tts/translate_tts";
// 🎙 Записанная озвучка главы (js/recvoice.js, tools/mkvoice.py): откуда брать mp3. Пусто → главу тоже читает Google.
const REC_URL = "voice/";
