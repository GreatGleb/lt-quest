// LT Quest — lessons with a YouTube video: the video sits over the step, the phrase is heard from the video itself.
//
// Data: a sentence may carry yt: [videoId, from, to] (seconds) — the piece of the video where it is said. Self-contained,
// so a lesson, the warm-up and the review all have it. Only the id and the times are kept, never the video or its sound.
// saySent(s, slow) is what the screens call for a WHOLE phrase: its piece of the video when it can play here, else say(s.tg)
// (js/sound.js). Words are always the voice: a word cut out of running speech is too short to be clear.
// Rules of YouTube: the player is seen while it sounds, ≥ 200 px, nothing over it → it plays only on the #play screen, with
// its box shown and no sheet open; everywhere else (dictionary, reader) the voice is used.
// The iframe never moves in the page (moving reloads it): #vidBox stands between the lesson bar and the card.
// Trouble (offline, removed, embedding forbidden, start blocked by the browser) → the same phrase by the voice, at once.
const VID_HOST = window.LTQ_YT_HOST || "https://www.youtube.com";        // tests: a local fake player
const VID_SLOW = 0.75, VID_DOWN_MS = 60 * 1000, VID_LEAD = 0.04;
const VID_WAIT = window.LTQ_YT_WAIT || 8000, VID_WAIT_BUF = VID_WAIT * 2;   // not started / still loading → the voice
const VID = {id: "", p: null, ready: null, dead: new Set(), downUntil: 0, end: null, timer: 0, cc: "", quietTill: 0};   // quietTill: just paused by us — the player may still say «playing» for a moment

function vidSpan(s){
  const y = s && s.yt;
  return Array.isArray(y) && /^[\w-]{11}$/.test(y[0]) && y[1] >= 0 && y[2] > y[1] ? {id: y[0], a: +y[1], b: +y[2]} : null;
}
const vidAlive = v => !!v && !VID.dead.has(v.id) && Date.now() >= VID.downUntil;
const vidShown = () => document.body.dataset.screen === "play" && !$("#vidBox").classList.contains("hidden");
/** the piece of the video for this phrase, if it can be played on the screen right now */
function vidUse(s){
  const v = vidSpan(s);
  return vidAlive(v) && vidShown() && VID.id === v.id && !document.querySelector(".sheet:not(.hidden)") ? v : null;
}
function vidState(){ try { return VID.p && VID.p.getPlayerState ? VID.p.getPlayerState() : -1; } catch(e){ return -1; } }
function vidPause(){ VID.quietTill = Date.now() + 1500; try { VID.p.pauseVideo(); } catch(e){} }
function vidTime(){ try { return VID.p.getCurrentTime() || 0; } catch(e){ return 0; } }
function vidMsg(text){ const m = $("#vidMsg"); m.textContent = text || ""; m.classList.toggle("hidden", !text); }

// ---------- the player ----------
let vidApi = null;
function vidLoadApi(){
  if (vidApi) return vidApi;
  const p = new Promise((res, rej) => {
    if (window.YT && YT.Player) return res();
    const old = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (old) try { old(); } catch(e){} res(); };
    const s = document.createElement("script");
    s.src = VID_HOST + "/iframe_api"; s.onerror = () => { s.remove(); rej(new Error("yt api")); };
    document.head.appendChild(s);
    setTimeout(() => rej(new Error("yt api timeout")), VID_WAIT_BUF);
  });
  vidApi = p;
  p.catch(() => { if (vidApi === p) vidApi = null; });     // the next try asks again
  return p;
}
function vidDrop(){                                          // the player goes away whole (trouble): the next try makes a new one
  vidHalt();
  try { if (VID.p && VID.p.destroy) VID.p.destroy(); } catch(e){}
  VID.p = null; VID.ready = null; VID.id = ""; VID.cc = ""; $("#vidFrame").innerHTML = "";
}
function vidLoad(id){
  if (VID.id === id && VID.ready) return VID.ready;
  if (VID.ready) vidDrop();
  VID.id = id;
  const mine = VID.ready = vidLoadApi().then(() => new Promise((res, rej) => {
    if (VID.ready !== mine) return rej(new Error("yt changed"));
    const f = document.createElement("iframe");
    // the page itself sends no Referer (index.html); YouTube refuses to play without one → allowed for this frame only
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
    f.title = t("play.video.title");
    f.src = `${VID_HOST}/embed/${id}?enablejsapi=1&playsinline=1&rel=0&hl=${encodeURIComponent(uiNtLang())}&origin=${encodeURIComponent(location.origin)}`;
    $("#vidFrame").replaceChildren(f);
    const late = setTimeout(() => rej(new Error("yt player timeout")), VID_WAIT_BUF);
    VID.p = new YT.Player(f, {events: {
      onReady: () => { clearTimeout(late); res(); },
      onError: e => {
        clearTimeout(late);
        if (VID.ready !== mine) return;
        if ([2, 100, 101, 150].includes(e && e.data)) VID.dead.add(id);   // removed / private / embedding forbidden: not again
        rej(new Error("yt error")); vidTrouble();
      },
      // captions show the phrase while the player has to write it down → off once per video (the viewer can turn them on)
      onApiChange: () => { if (VID.cc === id) return; try { VID.p.unloadModule("captions"); VID.cc = id; } catch(e){} },
      onAutoplayBlocked: () => { if (VID.end) VID.end("blocked"); }
    }});
  }));
  mine.catch(() => { if (VID.ready === mine && !VID.dead.has(id)) vidTrouble(); });
  return mine;
}
// the video can't be played: the box goes away, a phrase waiting for it is said by the voice
function vidTrouble(){
  VID.downUntil = Date.now() + VID_DOWN_MS;
  const end = VID.end; VID.end = null; clearInterval(VID.timer);
  vidDrop();
  if (vidShown()){ vidBox(false); toast(t("play.video.trouble")); if (G && G.queue && G.queue[G.pos]){ fitStage(); settleStage(); } }
  if (end) end("fail");
}
function vidBox(on, sticky){
  $("#vidBox").classList.toggle("hidden", !on);
  document.body.classList.toggle("vid-on", on);              // css: the emoji scene is hidden, the video is the picture
  document.body.classList.toggle("vid-read", !!(on && sticky));
  if (on && sticky) document.body.style.setProperty("--vid-top", $(".playbar").offsetHeight + "px");
}

// ---------- playing a piece ----------
/** Plays a..b, stops at b. → "ok" played to the end · "cut" something else took over · "blocked" the browser wants a tap on
 *  the video first · "fail" no video. onTick(time) while it plays. */
function vidPlay(v, slow, onTick){
  return new Promise(resolve => {
    let over = false, moved = false, since = Date.now(), pinged = 0;
    const end = r => { if (over) return; over = true; clearInterval(timer); if (VID.end === end) VID.end = null; resolve(r); };
    let timer = 0;
    VID.end = end;
    vidLoad(v.id).then(() => {
      if (over) return;
      since = Date.now();
      try { VID.p.setPlaybackRate(slow ? VID_SLOW : 1); VID.p.seekTo(v.a, true); VID.p.playVideo(); } catch(e){ return vidTrouble(); }
      timer = VID.timer = setInterval(() => {
        const st = vidState(), now = vidTime();
        if (!moved){
          // the old time may still be told for a moment after seekTo: the piece has begun when the time is inside it
          if (st === 1 && now >= v.a - 0.6 && now < v.b){ moved = true; vidMsg(""); }
          else if (Date.now() - since > (st === 3 ? VID_WAIT_BUF : VID_WAIT)) vidTrouble();
          return;
        }
        if (Date.now() - pinged > 15000){ pinged = Date.now(); if (typeof actPing === "function") actPing(); }   // ⏱ listening = activity
        if (st === 0 || (now >= v.b - VID_LEAD && now < v.b + 1.5)){ if (st !== 0) vidPause(); return end("ok"); }
        if (now < v.a - 1 || now >= v.b + 1.5) return end("cut");      // the viewer moved the video themselves: it is theirs now
        if (onTick) onTick(now);
      }, 30);
    }, () => {});                                           // vidTrouble() has ended it
  });
}
/** everything that plays from the video stops (a new phrase, a word, ⏹, leaving the lesson) */
function vidHalt(){
  const end = VID.end; VID.end = null; clearInterval(VID.timer);
  if (VID.p && [1, 3].includes(vidState())) vidPause();
  if (end) end("cut");
}
/** a whole phrase: from the video, else by the voice. Resolves like say(): at its end or when something cut it off. */
function saySent(s, slow){
  const v = vidUse(s);
  if (!v) return say(s.tg, slow);
  if (soundMode === "off") return Promise.resolve();
  stopSound();
  const my = sayRun;
  return vidPlay(v, slow || soundMode === "slow").then(r => {
    if (my !== sayRun) return;
    if (r === "blocked") vidMsg(t("play.video.tapOnce"));
    if (r === "blocked" || r === "fail") return say(s.tg, slow);
  });
}
/** «▶ Слушать всю историю» with one video for all its phrases: it runs from the first to the last without stops,
 *  the phrase being said is marked. → the result of vidPlay, or null: no such video here */
function vidStory(sents, from, onPhrase){
  const L = sents.map(vidUse);
  if (!L.length || soundMode === "off" || L.some((v, i) => !v || v.id !== L[0].id || (i && v.a < L[i - 1].a))) return null;
  stopSound();
  let cur = -1;
  return vidPlay({id: L[0].id, a: L[from].a, b: L[L.length - 1].b}, soundMode === "slow", now => {
    const k = vidAt(L, now);
    if (k >= 0 && k !== cur) onPhrase(cur = k);
  });
}
const vidAt = (L, now) => L.reduce((k, v, i) => v && now >= v.a - 0.05 && now < v.b + 0.05 ? i : k, -1);

// ---------- the lesson screen ----------
// called by next() (js/play.js) before the card is measured: the box is shown for a step with a video, else hidden
function vidStep(step){
  const story = step && step.type === "read";
  const v = story ? (G.pack.sentences || []).map(vidSpan).find(Boolean) : step && vidSpan(step.s);
  const on = vidAlive(v);
  if (!on){ vidHalt(); vidMsg(""); return vidBox(false); }
  vidBox(true, story);
  vidMsg("");
  const step0 = step;
  vidLoad(v.id).then(() => {        // the picture of this phrase, if the video already ran and stands still now
    if (G && G.queue && G.queue[G.pos] === step0 && !VID.end && vidState() === 2) VID.p.seekTo(v.a, true);
  }, () => {});
}
function vidLeave(){ vidHalt(); vidBox(false); vidMsg(""); }   // another screen (js/home.js show)

// the viewer plays the video with its own ▶ on the reading step → the phrase being said is marked; the voice stops
let vidFree = -1, vidFreePing = 0;
setInterval(() => {
  if (!VID.p || VID.end || !vidShown() || vidState() !== 1){ vidFree = -1; return; }
  if (vidFree === -1 && Date.now() < VID.quietTill) return;
  if (Date.now() - vidFreePing > 15000){ vidFreePing = Date.now(); if (typeof actPing === "function") actPing(); }
  if (vidFree === -1){ stopStory(); sayRun++; try { if (ttsAudio) ttsAudio.pause(); } catch(e){} endChunk(); vidMsg(""); vidFree = -2; }
  if (!G || !G.queue[G.pos] || G.queue[G.pos].type !== "read") return;
  const k = vidAt(G.pack.sentences.map(vidSpan), vidTime());
  if (k >= 0 && k !== vidFree) markPlaying(vidFree = k);
}, 250);
