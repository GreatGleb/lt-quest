// LT Quest — settings

// 🔔 Напоминания (js/push.js, задача 11): веб-конфиг проекта Firebase + VAPID-ключ (Cloud Messaging → Web Push certificates).
// Пусто → 🔔 нигде не показывается.
const FIREBASE = {apiKey: "AIzaSyDaycFHXoYLaVdFZAXRK-G811krcBsJlgA", projectId: "lt-quest-9489c", messagingSenderId: "102868937591", appId: "1:102868937591:web:1b8d9014191016981a4f72"};
const FCM_VAPID = "BNHG4kxTOpQWP17Nj7ux0U5ZPgqtoN0uvmO1ju4O0CPvLT_iIzG7ewMLiFRVNcuo5aCGXWZCjkfRNUUYERaune4";
// URL веб-приложения Apps Script (…/exec). Пусто → игра работает только в гостевом режиме.
// Курс = изучаемый язык (lt, pl, en…). Данные игрока (прогресс, SRS, уроки…) у каждого курса свои; курс lt = как было до Я1.
// Переключателя в интерфейсе пока нет: localStorage ltq_course (проверка кода) или по умолчанию lt.
let CURRENT_COURSE = (() => { try { const c = JSON.parse(localStorage.getItem("ltq_course") || '"lt"'); return typeof c === "string" && /^[a-z]{2,3}$/.test(c) ? c : "lt"; } catch(e){ return "lt"; } })();
// Interface language (what the player reads; the «tl» of Google Translate). Я4 owns it (switch in ⚙️); until then a constant.
const UI_LANG = "ru";
const CLOUD_URL = "https://europe-central2-lt-quest-9489c.cloudfunctions.net/api";
