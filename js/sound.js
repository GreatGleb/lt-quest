// LT Quest — sound: Google voice with browser fallback, sound mode

// ---------- TTS ----------
let ltVoice = null;
function pickVoice(){ try{ ltVoice = speechSynthesis.getVoices().find(v=>/^lt/i.test(v.lang)) || null }catch(e){} }
if ("speechSynthesis" in window){ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function sayBrowser(text, slow){
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "lt-LT"; if (ltVoice) u.voice = ltVoice; u.rate = slow ? .6 : .85;
  speechSynthesis.speak(u);
}
// Google Translate voice (unofficial endpoint; needs no Referer → <meta name="referrer" content="no-referrer">).
// Falls back to the browser voice if it fails.
const ttsCache = new Map();
let ttsAudio = null, gttsBroken = false;
// Sound mode (per device): "normal" | "slow" (everything slow) | "off" (silence everywhere)
let soundMode = ["normal","slow","off"].includes(store.get("ltq_sound","normal")) ? store.get("ltq_sound","normal") : "normal";
function stopSound(){ try { if (ttsAudio) ttsAudio.pause(); if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch(e){} }
function applySoundUI(){
  const sc = $("#soundCtl");
  sc.textContent = {normal:"🔊", slow:"🐢", off:"🔇"}[soundMode];
  sc.title = {normal:"Звук: обычный — нажми для медленного", slow:"Звук: медленно — нажми, чтобы выключить", off:"Без звука — нажми, чтобы включить"}[soundMode];
  sc.classList.toggle("off", soundMode==="off");
  document.querySelectorAll(".sndbtn").forEach(b=>b.classList.toggle("hidden", soundMode==="off"));
  const slowBtn = $("#slowBtn"); if (slowBtn) slowBtn.classList.toggle("hidden", soundMode!=="normal");
}
function setSound(m){
  soundMode = m; store.set("ltq_sound", m); applySoundUI();
  const c = $("#combo");
  c.textContent = {normal:"🔊 Звук: обычная скорость", slow:"🐢 Медленно — везде", off:"🔇 Без звука"}[m];
  c.classList.add("show"); clearTimeout(setSound.t); setSound.t = setTimeout(()=>c.classList.remove("show"), 1100);
  if (m === "off"){ stopStory(); stopSound();
    const st = G && G.queue[G.pos];
    if (st && st.type === "listen" && !(G.answers && G.answers[G.pos]) && !$("#play").classList.contains("hidden")) next(); }
  else if (G && G.queue[G.pos] && G.queue[G.pos].type === "learn") say(G.queue[G.pos].s.lt);  // let them hear the change
}
$("#soundCtl").onclick = () => setSound({normal:"slow", slow:"off", off:"normal"}[soundMode]);
applySoundUI();

function say(text, slow){
  if (soundMode === "off") return;
  slow = slow || soundMode === "slow";
  text = String(text||"").trim().slice(0,200);
  if (!text) return;
  try { if (ttsAudio) ttsAudio.pause(); if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch(e){}
  if (gttsBroken) return sayBrowser(text, slow);
  let a = ttsCache.get(text);
  if (!a){
    a = new Audio("https://translate.google.com/translate_tts?ie=UTF-8&tl=lt&client=tw-ob&q=" + encodeURIComponent(text));
    a.preload = "auto";
    ttsCache.set(text, a);
  }
  ttsAudio = a;
  a.currentTime = 0;
  a.playbackRate = slow ? 0.7 : 1;
  let fellBack = false;
  const fallback = () => { if (fellBack) return; fellBack = true; ttsCache.delete(text); if (a.error) gttsBroken = true; sayBrowser(text, slow); };
  a.onerror = fallback;
  a.play().catch(e => { if (e.name !== "AbortError" && e.name !== "NotAllowedError") fallback(); });
}
