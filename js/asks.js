// LT Quest — «📮 Запросы» (stage 4.3): a short poll «загрузить книгу / больше уроков в день».
// Answers go to the sheet «Запросы» (gas/Code.gs saveRequest_; a guest under the nick «гость·xxxx», xxxx = a random code
// of this browser) and are counted on «Запросы — итоги». progress.asks = {imports, bookPoll}: imports = how many imports
// the player made; bookPoll = the day the poll was answered, or "no:<day>" («Не сейчас») — then it is not offered again
// by itself (the profile card always has it).
// The answer texts must stay the same as REQ_OPTIONS in gas/Code.gs (the totals sheet counts them).
const ASK_Q = [
  {f: "type", q: "Что хочешь загружать?", o: ["книга", "статьи / новости", "учебник", "субтитры / песни", "другое"]},
  {f: "volume", q: "Какой объём?", o: ["до 10 страниц", "10–100 страниц", "100–300 страниц", "больше 300 страниц"]},
  {f: "how", q: "Как обработать текст?", o: ["главами с упражнениями", "только чтение с переводом", "самые нужные фразы", "не знаю"]},
  {f: "pay", q: "Готов платить за большие загрузки?", o: ["только бесплатно", "до 3 € в месяц", "3–10 € в месяц", "разово за книгу"]},
  {f: "perDay", q: "Сколько уроков в день тебе нужно?", o: ["до 5", "5–20", "20–50", "больше 50"]}
];
const ASK_FROM = {limit: "лимит уроков", long: "длинный текст", imports: "после импортов", profile: "профиль"};
const asks = () => (progress.asks = {imports: 0, bookPoll: "", ...(progress.asks || {})});
function guestCode(){
  let g = store.get("ltq_gid", "");
  if (!/^[0-9a-f]{4}$/.test(g)){ g = Math.random().toString(16).slice(2, 6).padEnd(4, "0"); store.set("ltq_gid", g); }
  return g;
}
// a link that opens the poll — only while it was neither answered nor put off (and there is a server to send it to)
function askInvite(from){
  if (!CLOUD_URL || asks().bookPoll) return "";
  return ` <a href="#" class="ask-link" data-ask="${from}">📮 Хочешь загружать целые книги? Ответь на 5 вопросов</a>`;
}
function askCountImport(){ asks().imports++; }
// links can sit in the banner, the add tab or an error line → one listener for all
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("[data-ask]");
  if (a){ e.preventDefault(); openAsk(a.dataset.ask); }
});

let askFrom = "profile";
function openAsk(from){
  askFrom = from || "profile";
  $("#askForm").innerHTML = ASK_Q.map(x => `<div class="ask-q"><div class="ask-t">${esc(x.q)}</div>
      <div class="chips" data-f="${x.f}">${x.o.map(o => `<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div></div>`).join("")
    + `<div class="ask-q"><div class="ask-t">Комментарий (что за текст, что важно)</div><textarea id="askComment" maxlength="1000" style="min-height:70px"></textarea></div>`;
  $("#askForm").querySelectorAll(".chips button").forEach(b => b.onclick = () => {
    b.parentElement.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b && !b.classList.contains("on")));
  });
  $("#askMsg").textContent = "";
  $("#askSend").disabled = false;
  $("#askSheet").classList.remove("hidden");
}
function closeAsk(){ $("#askSheet").classList.add("hidden"); }
$("#askClose").onclick = closeAsk;
$("#askLater").onclick = () => {
  if (!asks().bookPoll){ asks().bookPoll = "no:" + new Date().toISOString().slice(0, 10); saveProgress(); }
  closeAsk(); renderAskNote();
};
$("#askSend").onclick = async () => {
  const body = {from: ASK_FROM[askFrom] || askFrom, comment: $("#askComment").value.trim()};
  ASK_Q.forEach(x => { const b = $(`#askForm [data-f="${x.f}"] button.on`); body[x.f] = b ? b.dataset.o : ""; });
  if (!ASK_Q.some(x => body[x.f]) && !body.comment){ $("#askMsg").textContent = "выбери хотя бы один ответ"; return; }
  if (!AUTH) body.guest = guestCode();
  $("#askSend").disabled = true;
  try {
    await withLoader($("#askMsg"), "отправляю…", () => call("request", body));
    asks().bookPoll = new Date().toISOString().slice(0, 10); saveProgress();
    closeAsk(); renderAskNote();
    banner("✅ Спасибо! Запрос отправлен — посмотреть его можно во вкладке 👤 Я.");
    if (activeTab === "profile") renderAsksCard();
  } catch(e){ $("#askMsg").textContent = "⚠️ " + e.message; $("#askSend").disabled = false; }
};
// «➕ Новый»: after 3 imports — a quiet invite under the box
function renderAskNote(){
  const el = $("#askNote"); if (!el) return;
  el.innerHTML = asks().imports >= 3 ? askInvite("imports") : "";
}
// 👤 Я: the poll + «Мои запросы» from the sheet
async function renderAsksCard(){
  const card = $("#asksCard");
  card.classList.toggle("hidden", !CLOUD_URL);
  if (!CLOUD_URL) return;
  card.innerHTML = `<div class="task">📮 Запросы</div>
    <p class="muted" style="font-size:14px;margin-top:0">Хочешь загружать книги целиком или больше уроков в день? Ответь на опрос — так станет понятно, что делать дальше.</p>
    <button class="btn ghost small" id="askOpenBtn">📮 Ответить на опрос</button>
    <div id="myAsks" style="margin-top:10px"></div>`;
  $("#askOpenBtn").onclick = () => openAsk("profile");
  try {
    const {requests} = await withLoader($("#myAsks"), "загружаю запросы…",
      () => call("my-requests", AUTH ? {} : {guest: guestCode()}), {wait: false});
    if (!requests.length) return;
    $("#myAsks").innerHTML = `<div class="muted" style="font-size:13px;margin-bottom:4px">Мои запросы${AUTH ? "" : ` (как гость·${esc(guestCode())})`}:</div>` +
      requests.map(r => `<div class="ask-row"><b>${esc(String(r.date).slice(0, 10))}</b> · ${esc([r.type, r.volume, r.how, r.pay, r.perDay].filter(Boolean).join(" · "))}${r.comment ? `<br><span class="muted">${esc(r.comment)}</span>` : ""}</div>`).join("");
  } catch(e){ if (!e.net) $("#myAsks").textContent = "⚠️ " + e.message; }
}
