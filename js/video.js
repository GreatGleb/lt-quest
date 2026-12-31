// LT Quest — lessons with a YouTube video: the video sits over the step, the phrase is heard from the video itself.
//
// Data: a sentence may carry yt: [videoId, from, to] (seconds) — the piece of the video where it is said. Self-contained,
// so a lesson, the warm-up and the review all have it. Only the id and the times are kept, never the video or its sound.
// saySent(s, slow) is what the screens call for a WHOLE phrase: its piece of the video when it can play here, else say(s.tg)
// (js/sound.js). Words are always the voice: a word cut out of running speech is too short to be clear.
// Rules of YouTube: the player is seen while it sounds, ≥ 200 px, nothing over it → it plays only on the #play screen, with
// its box shown and no sheet open, or in the chapter reader (js/reader.js); everywhere else (dictionary) the voice is used.
// #vidBox stands between the lesson bar and the card. Moving an iframe reloads it → going to the reader and back, the box
// moves without its player (vidMove), a new one is made there.
// The voice is the default: until this video has really run in this player (VID.live), a phrase is said by the voice at once and
// the video is tried without sound: as soon as the step is open (vidAhead), else beside the voice; it ran → phrases come from it. A video that then does not start
// in 2 s → the voice again, and the video is tried anew. So a stuck YouTube never makes a silence.
// Trouble (offline, removed, embedding forbidden, start blocked by the browser) → the same phrase by the voice, at once.
const VID_HOST = window.LTQ_YT_HOST || "https://www.youtube.com";        // tests: a local fake player
const VID_SLOW = 0.75, VID_DOWN_S = [5, 5, 5, 60, 300], VID_LEAD = 0.04;
// how long: a silent try may take in all / a phrase that stopped in its middle / no answer from YouTube / a phrase waits for a video known to run
const VID_WAIT = window.LTQ_YT_WAIT || 8000, VID_WAIT_START = VID_WAIT / 2, VID_WAIT_LOAD = VID_WAIT * 0.625, VID_WAIT_LIVE = VID_WAIT / 4;
// Chrome tells about a forbidden start itself (onAutoplayBlocked); Safari / iPhone and others stay silent → there a player that
// does nothing is taken for one that waits for a tap. In Chrome the same silence means a stuck load: no tap would help
const VID_TELLS_BLOCK = /Chrome\//.test(navigator.userAgent);
const VID = {id: "", p: null, ready: null, dead: new Set(), downUntil: 0, fails: 0, ok: false, needTap: false, tapEnd: 0, story: null, end: null, live: !!window.LTQ_YT_LIVE, sounded: false, waited: 0, timer: 0, cc: "", quietTill: 0};   // quietTill: just paused by us — the player may still say «playing» for a moment

function vidSpan(s){
  const y = s && s.yt;
  return Array.isArray(y) && /^[\w-]{11}$/.test(y[0]) && y[1] >= 0 && y[2] > y[1] ? {id: y[0], a: +y[1], b: +y[2]} : null;
}
const vidAlive = v => !!v && !VID.dead.has(v.id) && Date.now() >= VID.downUntil;
const vidInReader = () => !!$("#vidBox").closest("#readerSheet");      // only while the reader is open
const vidShown = () => (vidInReader() || document.body.dataset.screen === "play") && !$("#vidBox").classList.contains("hidden");
/** the piece of the video for this phrase, if it can be played on the screen right now */
function vidUse(s){
  const v = vidSpan(s);
  const rd = vidInReader();                                  // a chapter may have several videos: the player takes the one needed
  return vidAlive(v) && vidShown() && (rd || VID.id === v.id) && !document.querySelector(".sheet:not(.hidden)" + (rd ? ":not(#readerSheet)" : "")) ? v : null;
}
function vidState(){ try { return VID.p && VID.p.getPlayerState ? VID.p.getPlayerState() : -1; } catch(e){ return -1; } }
function vidPause(){ VID.quietTill = Date.now() + 1500; try { VID.p.pauseVideo(); } catch(e){} }
function vidTime(){ try { return VID.p.getCurrentTime() || 0; } catch(e){ return 0; } }
// captions of the player show the phrase while it has to be written down. YouTube turns them on when the video starts, so they
// are switched off when it already runs — once per video: the viewer can turn them on again
function vidCaptionsOff(){
  if (VID.cc === VID.id) return;
  VID.cc = VID.id;
  try { VID.p.setOption("captions", "track", {}); VID.p.unloadModule("captions"); } catch(e){}
}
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
    // YT.loading = 0: YouTube's loader does nothing on the next try while it thinks the first one is still loading
    setTimeout(() => { if (window.YT && !YT.Player) YT.loading = 0; rej(new Error("yt api timeout")); }, VID_WAIT_LOAD);
  });
  vidApi = p;
  p.catch(() => { if (vidApi === p) vidApi = null; });     // the next try asks again
  return p;
}
function vidUnknown(){ VID.live = !!window.LTQ_YT_LIVE; VID.waited = 0; }   // not known to run (LTQ_YT_LIVE: tests of the video sound)
/** the phrase may be asked from the video itself: it has run here, and the browser does not wait for a tap on it */
const vidSure = v => VID.live && VID.id === v.id && (!VID.needTap || VID_TELLS_BLOCK);
function vidDrop(){                                          // the player goes away whole (trouble): the next try makes a new one
  vidHalt();
  try { if (VID.p && VID.p.destroy) VID.p.destroy(); } catch(e){}
  VID.p = null; VID.ready = null; VID.id = ""; VID.cc = ""; VID.ok = false; VID.tapEnd = 0; VID.sounded = false; vidUnknown(); $("#vidFrame").innerHTML = "";
}
function vidLoad(id){
  if (VID.id === id && VID.ready) return VID.ready;
  if (VID.ready && VID.ok){                                  // another video (a review): the same player takes it — the tap that
    vidHalt(); VID.id = id; VID.tapEnd = 0; vidUnknown();                  // allowed it to play stays valid, nothing is loaded anew
    try { VID.p.cueVideoById({videoId: id}); return VID.ready; } catch(e){}
  }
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
    const late = setTimeout(() => rej(new Error("yt player timeout")), VID_WAIT_LOAD);
    VID.p = new YT.Player(f, {events: {
      onReady: () => { clearTimeout(late); if (VID.ready === mine) VID.ok = true; res(); },
      onError: e => {
        clearTimeout(late);
        if (VID.ready !== mine) return;
        if ([2, 100, 101, 150].includes(e && e.data)) VID.dead.add(VID.id);   // removed / private / embedding forbidden: not again
        rej(new Error("yt error")); vidTrouble();
      },
      onAutoplayBlocked: () => { if (VID.end) VID.end("blocked"); }
    }});
  }));
  mine.catch(() => { if (VID.ready === mine && !VID.dead.has(id)) vidTrouble(); });
  return mine;
}
// the video can't be played: the box goes away, a phrase waiting for it is said by the voice
function vidTrouble(){
  // one dead video says nothing about the others; a stuck load → asked again 5 s later. Each try may cost a phrase
  // some seconds of silence → after 3 tries in a row more seldom: 1, then every 5 minutes. The message comes once per row
  const first = VID.dead.has(VID.id) || !VID.fails;
  if (!VID.dead.has(VID.id)) VID.downUntil = Date.now() + 1000 * VID_DOWN_S[Math.min(VID.fails++, VID_DOWN_S.length - 1)];
  const end = VID.end; VID.end = null; clearInterval(VID.timer);
  vidDrop();
  // a chapter in the reader with another, working video → the player takes that one
  if (vidInReader() && storyCtx && storyCtx.sents.map(vidSpan).some(vidAlive)) vidReader(storyCtx.sents);
  else if (vidShown()){ vidBox(false); if (first) toast(t("play.video.trouble")); if (!vidInReader() && G && G.queue && G.queue[G.pos]) vidRefit(); }
  if (end) end("fail");
}
// the card is measured again; the player may be typing in it: the field keeps the focus, the cursor and the phone keyboard
function vidRefit(){
  const el = document.activeElement, inside = el && $("#stage").contains(el);
  let sel = null; try { if (inside) sel = [el.selectionStart, el.selectionEnd]; } catch(e){}
  fitStage(); settleStage();
  if (!inside || document.activeElement === el) return;
  el.focus({preventScroll: true});
  try { if (sel && sel[0] != null) el.setSelectionRange(sel[0], sel[1]); } catch(e){}
}
function vidBox(on, story){
  $("#vidBox").classList.toggle("hidden", !on);
  if (vidInReader()) return void $(".reader-card").classList.toggle("vid-card", on);
  document.body.classList.toggle("vid-on", on);              // css: the emoji scene is hidden, the video is the picture
  document.body.classList.toggle("vid-read", !!(on && story));
  // reading: the text scrolls inside its card (css .vid-read) → the scroll keys go there
  const card = $(".stage-card"), read = on && story;
  if (read){ card.tabIndex = -1; if (document.activeElement === document.body) card.focus({preventScroll: true}); } else card.removeAttribute("tabindex");
}

function vidMove(parent, before){
  const box = $("#vidBox"); if (box.parentElement === parent) return;
  vidDrop(); parent.insertBefore(box, before);
}

// ---------- playing a piece ----------
/** Plays a..b, stops at b. → "ok" played to the end · "cut" something else took over · "blocked" the browser wants a tap on
 *  the video first · "late" it did not start in time · "fail" no video. onTick(time) while it plays.
 *  probe: without sound, only to learn whether it runs → "live" as soon as it does. */
function vidPlay(v, slow, onTick, probe){
  return new Promise(resolve => {
    let over = false, moved = false, since = Date.now(), pinged = 0, t0 = 0, last = [0, 0], stall = 0;
    let ad = false, seen = null, again = 0;                 // YouTube's advert before the video: state -1 while the clock runs (its own, from 0)
    const rate = slow ? VID_SLOW : 1, wait = probe ? VID_WAIT - VID.waited : VID_WAIT_LIVE; let hush = false;
    const end = r => { if (over) return; over = true; clearInterval(timer); if (VID.end === end) VID.end = null;
      if (ad && (!moved || probe)) vidMsg("");
      // a browser that tells nothing (iPhone) and never let the sound start: it waits for a tap
      if (r === "late"){ if (!VID_TELLS_BLOCK && !VID.sounded) r = "blocked"; else { vidPause(); vidUnknown(); VID.live = false; } }
      if (probe && r === "cut" && !ad) VID.waited += Date.now() - since;      // quick taps one after another: the time adds up
      if (probe && r === "live"){ vidPause(); VID.live = true; VID.waited = 0; }
      if (r === "blocked"){ VID.needTap = true; VID.tapEnd = v.b; vidPause(); VID.quietTill = 0; }   // tapped ▶ later → it still stops after this phrase
      if (hush) try { VID.p.unMute(); } catch(e){}
      resolve(r); };
    let timer = 0;
    const ready = vidLoad(v.id);                            // first: another video stops what played before — not this piece
    VID.end = end;
    ready.then(() => {
      if (over) return;
      since = Date.now(); t0 = vidTime(); VID.tapEnd = 0;
      if (probe) try { hush = !VID.p.isMuted(); VID.p.mute(); } catch(e){}
      try { VID.p.setPlaybackRate(rate); VID.p.seekTo(v.a, true); VID.p.playVideo(); } catch(e){ return vidTrouble(); }
      timer = VID.timer = setInterval(() => {
        const st = vidState(), now = vidTime(), ms = Date.now();
        if (!moved){
          const runs = seen !== null && now > seen && now - seen < 1; seen = now;
          // the old time may still be told for a moment after seekTo: the piece has begun when the time is inside it
          const old = ms - since < 400 && Math.abs(t0 - v.a) > 0.6 && Math.abs(now - t0 - (ms - since) / 1000 * rate) < 0.3;
          if (st === 1 && !old && now >= v.a - 0.6 && now < v.b){ moved = true; last = [now, ms]; stall = ms; VID.fails = 0; vidCaptionsOff();
            if (probe) return end("live");
            VID.sounded = true; VID.needTap = false; vidMsg(""); }
          // the advert plays to its end (or the viewer skips it), then comes the phrase; if the video began elsewhere → to the phrase
          else if (runs && (st === -1 || (ad && st === 1))){
            since = ms;
            if (!ad){ ad = true; vidMsg(t(probe ? "play.video.adTry" : "play.video.ad")); }   // a silent try: no phrase waits for the end of the advert
            else if (st === 1 && ms - again > 2000){ again = ms; try { VID.p.seekTo(v.a, true); } catch(e){} }
          }
          else if (!probe){ if (ms - since > wait) end("late"); }
          else if (st === 3){ if (ms - since > wait) vidTrouble(); }
          // the player is there and does nothing: a browser that wants a tap on the video itself (iPhone tells nobody), or a stuck
          // load → the video goes away (no picture with another voice) and a new player is tried 5 s later
          else if (ms - since > wait){ if (VID_TELLS_BLOCK && !VID.needTap) vidTrouble(); else end("blocked"); }
          return;
        }
        if (Date.now() - pinged > 15000){ pinged = Date.now(); if (typeof actPing === "function") actPing(); }   // ⏱ listening = activity
        if (st === 2 && VID.story === end) return end("cut");            // the story paused in the player itself: the button is ▶ again
        if (now !== last[0] || st !== 3) stall = ms;
        else if (ms - stall > VID_WAIT_START) return vidTrouble();             // the network went away in the middle
        const ran = now - last[0] <= (ms - last[1]) / 1000 * rate + 0.7;  // it played on (a frozen page) — not a jump by the viewer
        last = [now, ms];
        if (st === 0 || (now >= v.b - VID_LEAD && (now < v.b + 1.5 || ran))){ if (st !== 0) vidPause(); return end("ok"); }
        if (now < v.a - 1 || now >= v.b + 1.5) return end("cut");      // the viewer moved the video themselves: it is theirs now
        if (onTick) onTick(now);
      }, 30);
    }, () => {});                                           // vidTrouble() has ended it
  });
}
/** everything that plays from the video stops (a new phrase, a word, ⏹, leaving the lesson) */
function vidHalt(){
  const end = VID.end; VID.end = null; clearInterval(VID.timer);
  // a play just asked for is not told by the player yet → paused too, else it would start after we left
  if (VID.p && (end || [1, 3].includes(vidState()))) vidPause();
  if (end) end("cut");
}
/** the phrase by the voice, now; meanwhile the video is tried without sound */
function vidVoice(s, slow, v){
  const said = say(s.tg, slow);                             // first: say() stops the video
  if (VID.needTap && !VID_TELLS_BLOCK) vidMsg(t("play.video.tapOnce"));
  else if (!vidSure(v)) vidPlay(v, false, null, true).then(r => { if (r === "blocked") vidMsg(t("play.video.tapOnce")); });
  return said;
}
/** nothing was asked to sound yet: the video is tried without sound ahead → the first phrase may already come from it */
function vidAhead(v){
  if (soundMode === "off" || !vidShown() || VID.id !== v.id || VID.end || VID.live || VID.needTap || [1, 3].includes(vidState())) return;
  vidPlay(v, false, null, true).then(r => { if (r === "blocked") vidMsg(t("play.video.tapOnce")); });
}
/** the video went away on this very step / in this chapter and its pause is over → it is back with the next phrase asked */
function vidBack(s){
  if (!VID.fails || !$("#vidBox").classList.contains("hidden") || !vidAlive(vidSpan(s))) return;
  if (vidInReader()) return void (storyCtx && vidReader(storyCtx.sents));
  if (document.body.dataset.screen === "play" && G && G.queue && G.queue[G.pos]){ vidStep(G.queue[G.pos]); vidRefit(); }
}
/** a whole phrase: from the video, else by the voice. Resolves like say(): at its end or when something cut it off. */
function saySent(s, slow){
  if (soundMode !== "off") vidBack(s);
  const v = vidUse(s);
  if (!v) return say(s.tg, slow);
  if (soundMode === "off") return Promise.resolve();
  if (!vidSure(v)) return vidVoice(s, slow, v);
  stopSound();
  const my = sayRun;
  return vidPlay(v, slow || soundMode === "slow").then(r => {
    if (my !== sayRun) return;
    if (r === "blocked") vidMsg(t("play.video.tapOnce"));
    if (r === "late") return vidVoice(s, slow, v);
    if (r === "blocked" || r === "fail") return say(s.tg, slow);
  });
}
/** «▶ Слушать всю историю» with one video for all its phrases: it runs from the first to the last without stops,
 *  the phrase being said is marked. → the result of vidPlay, or null: no such video here, or not known to run yet */
function vidStory(sents, from, onPhrase){
  const L = sents.map(vidUse);
  if (!L.length || soundMode === "off" || L.some((v, i) => !v || v.id !== L[0].id || (i && v.a < L[i - 1].a)) || !vidSure(L[0])) return null;
  stopSound();
  let cur = -1;
  const p = vidPlay({id: L[0].id, a: L[from].a, b: L[L.length - 1].b}, soundMode === "slow", now => {
    const k = vidAt(L, now);
    if (k >= 0 && k !== cur) onPhrase(cur = k);
  });
  const mine = VID.story = VID.end;                         // vidStep: it must not run on into the exercises
  return p.then(r => { if (VID.story === mine) VID.story = null; return r; });
}
const vidAt = (L, now) => L.reduce((k, v, i) => v && now >= v.a - 0.05 && now < v.b + 0.05 ? i : k, -1);

/** a low screen: the css .vid-read / .vid-card layout is off, the video scrolls away with the page — not while it plays */
const vidPageScrolls = () => vidShown() && !!(VID.end || vidState() === 1) && !matchMedia("(min-height:520px)").matches;

// ---------- the lesson screen ----------
/** a step without a video: the player of the next step that has one is loaded ahead, hidden. It is NOT played there (YouTube
 *  forbids a hidden player to play) — but no YouTube / a removed video is known before that step comes */
function vidNext(){
  const v = G && G.queue ? G.queue.slice(G.pos + 1).map(q => q.type === "read" ? (G.pack.sentences || []).map(vidSpan).find(Boolean) : vidSpan(q.s)).find(vidAlive) : null;
  if (v) vidLoad(v.id).catch(() => {});
}
// called by next() (js/play.js) before the card is measured: the box is shown for a step with a video, else hidden
function vidStep(step){
  const story = step && step.type === "read";
  const v = story ? (G.pack.sentences || []).map(vidSpan).find(Boolean) : step && vidSpan(step.s);
  const on = vidAlive(v);
  if (!on){ vidHalt(); vidMsg(""); vidBox(false); return vidNext(); }
  // the whole story, or the viewer's own ▶, stops here: it would say the phrases the next exercises hide
  if (VID.end ? VID.end === VID.story : [1, 3].includes(vidState())) vidHalt();
  vidBox(true, story);
  vidMsg("");
  // a video may have the phrase written in the picture → before an answer it is not moved there
  const step0 = step, hides = !story && EXERCISE[step.type] && step.type !== "match" && !stepDone();
  const same = VID.id === v.id && VID.ok;                    // a video just put in is not moved: seekTo would start it by itself
  vidLoad(v.id).then(() => {        // the picture of this phrase, if the video already ran and stands still now
    if (!G || !G.queue || G.queue[G.pos] !== step0 || VID.end) return;
    // before an answer another place of the video is tried: the picture or the captions could show the phrase
    if (!VID.live){ if (!hides) vidAhead(v); else if (v.a > 10) vidAhead({id: v.id, a: 0, b: 5}); }
    else if (same && !hides && vidState() === 2) VID.p.seekTo(v.a, true);
  }, () => {});
}
// «📖 Читать всю главу» (js/reader.js): the video over the text, as in a lesson. null = the reader is closed
function vidReader(sents){
  if (!sents){ if (vidInReader()){ vidHalt(); vidMsg(""); vidBox(false); vidMove($("#play"), $(".stage-card")); } return; }
  const v = sents.map(vidSpan).find(vidAlive);
  if (!v) return vidReader(null);
  vidMove($(".reader-card"), $("#readerBody")); vidBox(true); vidMsg("");
  vidLoad(v.id).then(() => { if (vidInReader()) vidAhead(v); }, () => {});
}
function vidLeave(){ vidHalt(); vidBox(false); vidMsg(""); }   // another screen (js/home.js show)

// the viewer plays the video with its own ▶ on the reading step → the phrase being said is marked and scrolled to; the voice stops;
// «▶ Слушать всю историю» is «⏹ Стоп» while it runs (its click stops the video: wireStory, js/exercises.js)
let vidFreeOn = false;
function vidFreeBtn(on){
  if (on === vidFreeOn) return;
  vidFreeOn = on;
  if (!on && VID.end) return;                                 // a phrase / the story took over: the button is theirs
  if (storyCtx && storyCtx.btn) storyCtx.btn.textContent = on ? t("play.exercises.stop") : storyCtx.label;
  if (!on) markPlaying(-1);
}
let vidFree = -1, vidFreePing = 0;
setInterval(() => {
  if (VID.p && vidState() === 1 && !vidShown()) vidPause();       // never a sound from a hidden player
  const st = vidState();
  if (vidFreeOn && st === 3 && !VID.end && vidShown()) return;    // loading in the middle: still running
  if (!VID.p || VID.end || !vidShown() || st !== 1){ vidFree = -1; vidFreeBtn(false); return; }
  if (VID.tapEnd && vidTime() >= VID.tapEnd - VID_LEAD){ VID.tapEnd = 0; VID.needTap = false; return vidPause(); }
  if (vidFree === -1 && Date.now() < VID.quietTill) return;
  if (Date.now() - vidFreePing > 15000){ vidFreePing = Date.now(); if (typeof actPing === "function") actPing(); }
  if (vidFree === -1){ VID.live = VID.sounded = true; VID.needTap = false; stopStory(); sayRun++; try { if (ttsAudio) ttsAudio.pause(); } catch(e){} endChunk(); vidMsg(""); vidCaptionsOff(); vidFree = -2; }
  const rd = vidInReader();
  if (rd ? !storyCtx : !G || !G.queue[G.pos] || G.queue[G.pos].type !== "read") return;
  if (vidFree === -2) vidFreeBtn(true);
  const L = (rd ? storyCtx.sents : G.pack.sentences).map(vidSpan).map(v => v && v.id === VID.id ? v : null), k = vidAt(L, vidTime()), z = L[L.length - 1];
  if (storyCtx && z && vidTime() >= z.b){ storyHeard(); storyCtx.at = null; }      // ran past the lesson's last phrase: heard to the end
  if (k >= 0 && k !== vidFree) showPhrase(vidFree = k);
}, 250);
