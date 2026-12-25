// LT Quest — 🎙 recorded voice of a chapter (now «🧳 Svetimas lagaminas»): ready mp3 files instead of the Google voice.
// What is recorded: js/recvoice-list.js (made by tools/mkvoice.py); files: REC_URL + dir + id + ".mp3".
// A phrase of the chapter plays its recording wherever it is said (lesson, review, reader). A single word only while a
// phrase of the chapter is on the screen — «ir», «yra» in another lesson stay in that lesson's (Google) voice.
// A file that doesn't load → the same piece at once from Google (js/sound.js), and that file is not asked again until a reload.
const REC_BASE = window.LTQ_REC_URL || REC_URL, recBad = new Set();
const recKey = text => String(text || "").replace(/\s+/g, " ").trim().toLowerCase();
const recHas = s => !!s && Object.prototype.hasOwnProperty.call(REC_LIST.phrases, recKey(s.tg));
function recScope(){
  if (typeof storyCtx !== "undefined" && storyCtx && storyCtx.root && storyCtx.root.isConnected && storyCtx.root.offsetParent) return storyCtx.sents.some(recHas);
  const q = G && !$("#play").classList.contains("hidden") && G.queue[G.pos];
  if (!q) return false;
  return q.s ? recHas(q.s) : ((G.pack && G.pack.sentences) || []).some(recHas);
}
/** the URL of the recording for this text, or "" → the usual voice */
function recUrl(text){
  if (!REC_BASE || CURRENT_COURSE !== REC_LIST.course) return "";
  const k = recKey(text), own = (o, x) => Object.prototype.hasOwnProperty.call(o, x) ? o[x] : "";
  const id = own(REC_LIST.phrases, k) || (own(REC_LIST.words, k) && recScope() ? REC_LIST.words[k] : "");
  return id && !recBad.has(id) ? REC_BASE + REC_LIST.dir + "/" + id + ".mp3" : "";
}
const recFail = url => recBad.add(url.split("/").pop().replace(".mp3", ""));
