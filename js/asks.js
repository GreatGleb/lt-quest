// LT Quest — «📮 Запросы» (stage 4.3): a short poll «загрузить книгу / больше уроков в день».
// Answers go to the sheet «Запросы» (gas/Code.gs saveRequest_; a guest under the nick «гость·xxxx», xxxx = a random code
// of this browser) and are counted on «Запросы — итоги».
// When it shows up (progress.asks = {imports, sent, autoShown, open, bookPoll}):
//   1st and 2nd import — a clean import box, nothing about the poll;
//   after the 3rd import — the poll opens BY ITSELF once (on the next home screen, not over the lesson) → autoShown;
//   from then on (or once a request was sent, or the 80-phrase cut / the daily limit was hit → open) the line
//   «💬 Запросы на книги и лимиты (N) · Подать новый» stays under the import button.
// The answer texts must stay the same as REQ_OPTIONS in gas/Code.gs (the totals sheet counts them).
const ASK_BIG = ["10–100 страниц", "100–300 страниц", "больше 300 страниц"];
const ASK_Q = [
  {f: "type", q: "Что хочешь загружать?", o: ["книга", "статьи / новости", "учебник", "субтитры / песни", "другое"]},
  {f: "volume", q: "Какой объём?", o: ["до 10 страниц", ...ASK_BIG]},
  {f: "how", q: "Как обработать текст?", o: ["главами с упражнениями", "только чтение с переводом", "самые нужные фразы", "не знаю"]},
  // only for a big text (≥ 10 pages or a book) processed fully, with exercises — not for «just more short lessons»
  {f: "payBook", q: "Сколько готов заплатить за обработку 1 книги?", o: ["0 — только бесплатно", "до 2 €", "2–5 €", "5–10 €", "больше 10 €"],
   when: a => (ASK_BIG.includes(a.volume) || a.type === "книга") && a.how === "главами с упражнениями"},
  {f: "payMonth", q: "Готов платить за большие загрузки каждый месяц?", o: ["только бесплатно", "до 3 € в месяц", "3–10 € в месяц", "больше 10 € в месяц"]},
  {f: "perDay", q: "Сколько уроков в день тебе нужно?", o: ["до 5", "5–20", "20–50", "больше 50"]}
];
const ASK_WARN = "⚠️ Честно: без ChatGPT текст переводит Google. Падежи и формы слов не объясняются, словарь к словам — " +
  "машинный пословный перевод, поэтому «🔗 Пары» часто неточные или не появляются вовсе, а длинные книжные фразы " +
  "не делятся на удобные короткие.";
const ASK_FROM = {limit: "лимит уроков", long: "длинный текст", imports: "после 3-го импорта", row: "строка у импорта", profile: "профиль"};
const asks = () => (progress.asks = {imports: 0, sent: 0, autoShown: "", open: false, bookPoll: "", ...(progress.asks || {})});
const today = () => new Date().toISOString().slice(0, 10);
function guestCode(){
  let g = store.get("ltq_gid", "");
  if (!/^[0-9a-f]{4}$/.test(g)){ g = Math.random().toString(16).slice(2, 6).padEnd(4, "0"); store.set("ltq_gid", g); }
  return g;
}
// the 80-phrase cut / the daily limit: a link to the poll right in the message, and the line under import from now on
function askInvite(from){
  if (!CLOUD_URL) return "";
  asks().open = true;
  return ` <a href="#" class="ask-link" data-ask="${from}">📮 Хочешь загружать целые книги? Ответь на пару вопросов</a>`;
}
// a lesson / chapter import that went through; the 3rd one → the poll opens once on the next home screen
function askCountImport(){
  const a = asks();
  a.imports++;
  if (CLOUD_URL && a.imports >= 3 && !a.autoShown && !a.sent) a.autoPending = true;
}
const askRowOn = () => !!CLOUD_URL && (asks().open || asks().sent > 0 || !!asks().autoShown);
// called from renderHome: the line under import + the one-time automatic opening
function askOnHome(){
  const a = asks();
  if (a.autoPending && document.body.dataset.screen === "home"){
    // false, not delete: the merge with the server's copy (js/merge.js) brings a deleted key back → the poll opened again and again
    a.autoPending = false;
    if (!a.autoShown && !a.sent && !a.bookPoll){ a.autoShown = today(); a.open = true; openAsk("imports"); }
    saveProgress();
  }
  renderAskRow();
}
// links can sit in the banner, the add tab, an error line or the list sheet → one listener for all
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("[data-ask], [data-asklist]");
  if (!a) return;
  e.preventDefault();
  if (a.dataset.asklist != null) openAskList(); else openAsk(a.dataset.ask);
});

// ---------- the poll ----------
let askFrom = "profile";
function askAnswers(){
  const out = {};
  ASK_Q.forEach(x => { const b = $(`#askForm [data-f="${x.f}"] button.on`); out[x.f] = b ? b.dataset.o : ""; });
  return out;
}
// a question with `when` is shown only when it fits the answers so far (its answer is dropped when it hides)
function askConds(){
  const a = askAnswers();
  ASK_Q.filter(x => x.when).forEach(x => {
    const on = x.when(a), box = $(`#askForm .ask-q[data-q="${x.f}"]`);
    box.classList.toggle("hidden", !on);
    if (!on) box.querySelectorAll("button.on").forEach(b => b.classList.remove("on"));
  });
}
function openAsk(from){
  askFrom = from || "profile";
  $("#askForm").innerHTML = `<div class="ask-warn">${esc(ASK_WARN)}</div>` +
    ASK_Q.map(x => `<div class="ask-q" data-q="${x.f}"><div class="ask-t">${esc(x.q)}</div>
      <div class="chips" data-f="${x.f}">${x.o.map(o => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div></div>`).join("")
    + `<div class="ask-q"><div class="ask-t">Комментарий (что за текст, что важно)</div><textarea id="askComment" maxlength="1000" style="min-height:70px"></textarea></div>`;
  $("#askForm").querySelectorAll(".chips button").forEach(b => b.onclick = () => {
    b.parentElement.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b && !b.classList.contains("on")));
    askConds();
  });
  askConds();
  $("#askMsg").textContent = "";
  $("#askSend").disabled = false;
  closeAskList();
  $("#askSheet").classList.remove("hidden");
}
function closeAsk(){ $("#askSheet").classList.add("hidden"); }
$("#askClose").onclick = closeAsk;
$("#askLater").onclick = () => {
  if (!asks().bookPoll){ asks().bookPoll = "no:" + today(); saveProgress(); }
  closeAsk(); renderAskRow();
};
$("#askSend").onclick = async () => {
  const body = {from: ASK_FROM[askFrom] || askFrom, comment: $("#askComment").value.trim(), ...askAnswers()};
  if (!ASK_Q.some(x => body[x.f]) && !body.comment){ $("#askMsg").textContent = "выбери хотя бы один ответ"; return; }
  if (!AUTH) body.guest = guestCode();
  $("#askSend").disabled = true;
  try {
    await withLoader($("#askMsg"), "отправляю…", () => call("request", body));
    const a = asks(); a.sent++; a.open = true; a.bookPoll = today(); myAsks = null;
    saveProgress();
    closeAsk(); renderAskRow();
    toast("✅ Спасибо! Запрос отправлен — он виден в строке «💬 Запросы» под импортом и во вкладке 👤 Я.");
    if (activeTab === "profile") renderAsksCard();
  } catch(e){ $("#askMsg").textContent = "⚠️ " + e.message; $("#askSend").disabled = false; }
};

// ---------- my requests ----------
let myAsks = null;                     // loaded once per page (null = not yet / changed)
async function loadMyAsks(box){
  if (myAsks) return myAsks;
  const r = await withLoader(box, "загружаю запросы…", () => call("my-requests", AUTH ? {} : {guest: guestCode()}), {wait: false});
  myAsks = r.requests || [];
  if (myAsks.length !== asks().sent){ asks().sent = myAsks.length; if (myAsks.length) asks().open = true; }
  return myAsks;
}
const askListHTML = list => list.length
  ? `<div class="muted" style="font-size:13px;margin-bottom:4px">Мои запросы${AUTH ? "" : ` (как гость·${esc(guestCode())})`}:</div>` +
    list.map(r => `<div class="ask-row"><b>${esc(String(r.date).slice(0, 10))}</b> · ${esc([r.type, r.volume, r.how, r.payBook && "за книгу: " + r.payBook, r.payMonth, r.perDay && "уроков в день: " + r.perDay].filter(Boolean).join(" · "))}${r.comment ? `<br><span class="muted">${esc(r.comment)}</span>` : ""}</div>`).join("")
  : `<div class="muted" style="font-size:14px">Запросов пока нет.</div>`;
// «➕ Новый»: the line under the import button
function renderAskRow(){
  const el = $("#askRow"); if (!el) return;
  el.classList.toggle("hidden", !askRowOn());
  if (!askRowOn()) return;
  el.innerHTML = `💬 <a href="#" data-asklist>Запросы на книги и лимиты (${asks().sent})</a> · <a href="#" data-ask="row">Подать новый</a>`;
}
function openAskList(){
  const box = $("#askListBox");
  box.innerHTML = "";
  $("#askListSheet").classList.remove("hidden");
  loadMyAsks(box).then(list => { box.innerHTML = askListHTML(list); renderAskRow(); },
    e => { if (!e.net) box.textContent = "⚠️ " + e.message; });
}
function closeAskList(){ $("#askListSheet").classList.add("hidden"); }
$("#askListClose").onclick = closeAskList;
// 👤 Я: the poll + «Мои запросы»
async function renderAsksCard(){
  const card = $("#asksCard");
  card.classList.toggle("hidden", !CLOUD_URL);
  if (!CLOUD_URL) return;
  card.innerHTML = `<div class="task">📮 Запросы</div>
    <p class="muted" style="font-size:14px;margin-top:0">Хочешь загружать книги целиком или больше уроков в день? Ответь на опрос — так станет понятно, что делать дальше.</p>
    <button class="btn ghost small" id="askOpenBtn">📮 Подать запрос</button>
    <div id="myAsks" style="margin-top:10px"></div>`;
  $("#askOpenBtn").onclick = () => openAsk("profile");
  try { const list = await loadMyAsks($("#myAsks")); if (list.length) $("#myAsks").innerHTML = askListHTML(list); }
  catch(e){ if (!e.net) $("#myAsks").textContent = "⚠️ " + e.message; }
}
