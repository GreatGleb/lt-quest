// LT Quest — «📮 Запросы» (stage 4.3): a short poll «загрузить книгу / больше уроков в день».
// Answers go to the sheet «Запросы» (gas/Code.gs saveRequest_; a guest under the nick «гость·xxxx», xxxx = a random code
// of this browser) and are counted on «Запросы — итоги».
// When it shows up (progress.asks = {imports, sent, autoShown, open, bookPoll}):
//   1st and 2nd import — a clean import box, nothing about the poll;
//   after the 3rd import — the poll opens BY ITSELF once (on the next home screen, not over the lesson) → autoShown;
//   from then on (or once a request was sent, or the 80-phrase cut / the daily limit was hit → open) the line
//   «💬 Запросы на книги и лимиты (N) · Подать новый» stays under the import button.
// The answer texts must stay the same as REQ_OPTIONS in gas/Code.gs (the totals sheet counts them).
// i18n-ignore: the answer VALUES (o) are data — they go to the server and the totals sheet counts these exact Russian strings;
// what the player reads is the label: t("extras.asks.q.<f>") for a question, t("extras.asks.o.<f>.<index>") for an option (askOpt)
const ASK_BIG = ["10–100 страниц", "100–300 страниц", "больше 300 страниц"];   // i18n-ignore: answer value (data)
const ASK_Q = [
  {f: "type", o: ["книга", "статьи / новости", "учебник", "субтитры / песни", "другое"]},   // i18n-ignore: answer value (data)
  {f: "volume", o: ["до 10 страниц", ...ASK_BIG]},   // i18n-ignore: answer value (data)
  {f: "how", o: ["главами с упражнениями", "только чтение с переводом", "самые нужные фразы", "не знаю"]},   // i18n-ignore: answer value (data)
  // only for a big text (≥ 10 pages or a book) processed fully, with exercises — not for «just more short lessons»
  {f: "payBook", o: ["0 — только бесплатно", "до 2 €", "2–5 €", "5–10 €", "больше 10 €"],   // i18n-ignore: answer value (data)
   when: a => (ASK_BIG.includes(a.volume) || a.type === "книга") && a.how === "главами с упражнениями"},   // i18n-ignore: answer value (data)
  {f: "payMonth", o: ["только бесплатно", "до 3 € в месяц", "3–10 € в месяц", "больше 10 € в месяц"]},   // i18n-ignore: answer value (data)
  {f: "perDay", o: ["до 5", "5–20", "20–50", "больше 50"]}   // i18n-ignore: answer value (data)
];
const askQ = x => t(`extras.asks.q.${x.f}`);
// the label of a stored / sent answer value (an unknown value — an old or foreign one — is shown as it is)
function askOpt(f, v){
  const x = ASK_Q.find(q => q.f === f), i = x ? x.o.indexOf(v) : -1;
  return i < 0 ? v : t(`extras.asks.o.${f}.${i}`);
}
const askWarn = () => t("extras.asks.warn");
// i18n-ignore: sent to the server as `from` (the sheet «Запросы» shows it; the totals count it)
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
  return t("extras.asks.hocheshZagruzhatCelyeKnigi", {from});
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
  $("#askForm").innerHTML = t("extras.asks.kommentariyChtoTekstChto", {ASK_WARN: esc(askWarn()), join: ASK_Q.map(x => `<div class="ask-q" data-q="${x.f}"><div class="ask-t">${esc(askQ(x))}</div>
      <div class="chips" data-f="${x.f}">${x.o.map((o, i) => `<button type="button" data-o="${esc(o)}">${esc(askOpt(x.f, o))}</button>`).join("")}</div></div>`).join("")});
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
  if (!ASK_Q.some(x => body[x.f]) && !body.comment){ $("#askMsg").textContent = t("extras.asks.vyberiHotyaByOdin"); return; }
  if (!AUTH) body.guest = guestCode();
  $("#askSend").disabled = true;
  try {
    await withLoader($("#askMsg"), t("extras.asks.otpravlyayu"), () => call("request", body));
    const a = asks(); a.sent++; a.open = true; a.bookPoll = today(); myAsks = null;
    saveProgress();
    closeAsk(); renderAskRow();
    toast(t("extras.asks.spasiboZaprosOtpravlenOn"));
    if (activeTab === "profile") renderAsksCard();
  } catch(e){ $("#askMsg").textContent = "⚠️ " + e.message; $("#askSend").disabled = false; }
};

// ---------- my requests ----------
let myAsks = null;                     // loaded once per page (null = not yet / changed)
async function loadMyAsks(box){
  if (myAsks) return myAsks;
  const r = await withLoader(box, t("extras.asks.zagruzhayuZaprosy"), () => call("my-requests", AUTH ? {} : {guest: guestCode()}), {wait: false});
  myAsks = r.requests || [];
  if (myAsks.length !== asks().sent){ asks().sent = myAsks.length; if (myAsks.length) asks().open = true; }
  return myAsks;
}
const askListHTML = list => list.length
  ? t("extras.asks.moiZaprosy", {AUTH: AUTH ? "" : t("extras.asks.kakGost", {guestCode: esc(guestCode())}), join: list.map(r => `<div class="ask-row"><b>${esc(String(r.date).slice(0, 10))}</b> · ${esc([askOpt("type", r.type), askOpt("volume", r.volume), askOpt("how", r.how), r.payBook && t("extras.asks.knigu", {payBook: askOpt("payBook", r.payBook)}), askOpt("payMonth", r.payMonth), r.perDay && t("extras.asks.urokovDen", {perDay: askOpt("perDay", r.perDay)})].filter(Boolean).join(" · "))}${r.comment ? `<br><span class="muted">${esc(r.comment)}</span>` : ""}</div>`).join("")})
  : t("extras.asks.zaprosovPokaNet");
// «➕ Новый»: the line under the import button
function renderAskRow(){
  const el = $("#askRow"); if (!el) return;
  el.classList.toggle("hidden", !askRowOn());
  if (!askRowOn()) return;
  el.innerHTML = t("extras.asks.zaprosyKnigiLimityPodat", {sent: asks().sent});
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
  card.innerHTML = t("extras.asks.zaprosyHocheshZagruzhatKnigi");
  $("#askOpenBtn").onclick = () => openAsk("profile");
  try { const list = await loadMyAsks($("#myAsks")); if (list.length) $("#myAsks").innerHTML = askListHTML(list); }
  catch(e){ if (!e.net) $("#myAsks").textContent = "⚠️ " + e.message; }
}

// Я4d: a language switch with a window open: drawn again, the chosen answers and the comment stay
onUiLang(() => {
  renderAskRow();
  if (!$("#askSheet").classList.contains("hidden")){
    const ans = askAnswers(), com = $("#askComment").value, msg = $("#askMsg").textContent, off = $("#askSend").disabled;
    openAsk(askFrom);
    Object.entries(ans).forEach(([f, v]) => { if (!v) return; const b = [...document.querySelectorAll(`#askForm [data-f="${f}"] button`)].find(x => x.dataset.o === v); if (b) b.classList.add("on"); });
    askConds(); $("#askComment").value = com; $("#askMsg").textContent = msg; $("#askSend").disabled = off;
  }
  if (!$("#askListSheet").classList.contains("hidden") && myAsks) $("#askListBox").innerHTML = askListHTML(myAsks);
});
