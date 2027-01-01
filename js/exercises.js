// LT Quest — step screens: scene, story reading, learn / match / build / type

function sceneHTML(s){
  const bg = "bg-" + (["cafe","forest","home","city","lake","shop","street","school","night","beach","work"].includes(s.scene)?s.scene:"default");
  const sky = {forest:"☀️",lake:"☀️",beach:"☀️",city:"☁️",street:"☁️",night:"🌙"}[s.scene]||"";
  const items = (s.emoji&&s.emoji.length?s.emoji:["💬"]).slice(0,5);
  return `<div class="scene ${bg}">${sky?`<span class="sky">${sky}</span>`:""}${items.map(e=>`<span class="it">${esc(e)}</span>`).join("")}</div>`;
}
function wireScene(){ document.querySelectorAll(".scene .it").forEach(el=>el.onclick=()=>{el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop")}) }
// dw: dueWords() (duewords.js) — ⚠️ / 🔁 / «освежено» words, ≤ 3 per sentence (focusMarks); reading screens only
// Keyboard (js/ui.js «words by keyboard»): every word is role=button; roving tabindex — one Tab stop per phrase (its
// first word tabindex=0, the rest -1), ←/→ go word by word inside the phrase, Enter / Space = the tap.
function tgWords(s, dw){
  const marks = dw ? focusMarks(s.tg, dw) : null;
  let first = true;
  return s.tg.split(/(\s+)/).map(part=>{
    if (/^\s+$/.test(part)) return part;
    if (!isWordPart(part)) return esc(part);       // a dialogue dash: plain text, not a word to tap
    const w = part.replace(/^[„"«»“‚‘'(]+|[.,!?;:…"»«“”‘’')]+$/g,"");
    const m = wordMark(s, w, marks);
    const data = !m ? "" : m.cls === "prob" ? ` data-err="${m.err}"` : ` data-due="${esc(m.tg)}"`;
    const tab = first ? 0 : -1; first = false;
    return `<span class="w${m?" "+m.cls:""}" data-w="${esc(w)}"${data} role="button" tabindex="${tab}">${esc(part)}</span>`;
  }).join("");
}
function wireWords(s){
  document.querySelectorAll(".tg .w").forEach(el=>el.onclick=()=>{
    document.querySelectorAll(".tg .w").forEach(x=>x.classList.remove("on")); el.classList.add("on");
    const g = glossFor(s, el.dataset.w);
    $("#gloss").textContent = el.dataset.w + " — " + (g || t("play.exercises.sprosiChatgpt")) + dueGloss(el);
    say(el.dataset.w);
  });
}

// ---------- words to tap in the exercises and in the result line ----------
// Every word of a phrase shown by an exercise (🔗 match, ⌨️ type, 🎧 listen) and of the solution line (markedTg, play.js) is
// a [data-tw] span: a tap says it and opens the word card of the reading (ui.js wordPop). What the card may show before the
// check (#fb is still empty) — nothing that gives the answer away:
//   match / listen — the translation is the task / a hint → «🔒 Сначала пройди упражнение…» instead of it;
//   type — the phrase's translation is on the screen, so the word's too; but no «🔊 Фраза»: it would say the hidden word;
//   all — no example phrase in the card (it would show the gaps). After the check the card is the full one.
/** one part of the phrase (split by spaces) as HTML: the punctuation stays outside the word. first: the phrase's Tab stop. */
function twWord(part, first, cls, why){
  const m = /^([„"«»“‚‘'(]*)(.*?)([.,!?;:…"»«“”‘’')]*)$/.exec(part);
  return `${esc(m[1])}<span class="w${cls ? " " + cls : ""}" data-tw data-w="${esc(m[2])}"${why ? ` data-why="${esc(why)}"` : ""} role="button" tabindex="${first ? 0 : -1}">${esc(m[2])}</span>${esc(m[3])}`;
}
/** the phrase with every word tappable; own(k, part) → HTML for the word number k (as in tokens()) or null = the usual word */
function twPhrase(tg, own){
  let k = -1, first = true;
  return tg.split(/(\s+)/).map(part => {
    if (/^\s+$/.test(part) || !isWordPart(part)) return esc(part);   // a lone dash / quote is not a word (tokens() skips it)
    k++;
    const x = own && own(k, part);
    if (x != null) return x;
    const html = twWord(part, first); first = false;
    return html;
  }).join("");
}
/** the phrase line of match / listen with the translation key at its side, as in the reading */
// the button shows the translation: named by its language (the lessons of a course may be Russian only in the English interface)
// S = the sentences the phrase comes with: their whole text says the language; without them — the lesson in this browser that has the phrase
const ntCode = (nt, S) => { if (!/[а-яёіїєґў]/i.test(nt)) return t("play.exercises.perevodKod");                                     // i18n-ignore
  const has = P => P && P.sentences && P.sentences.some(s => s && s.nt === nt), from = S || ([...BUILTIN, ...Object.values(lessonCache), ...Object.values(AT.packs),
    ...(typeof reviewLessons === "object" ? Object.values(reviewLessons) : []), ...lessons, G && G.pack].find(P => has(P) && (P.sentences.length > 3 || BUILTIN.includes(P))) || {}).sentences;
  return {ru: "RU", uk: "UA", be: "BY"}[from ? ntOfSents(from) : ntOfText(nt)] || "RU"; };
const exLine = (line, nt) => `<div class="ex-lt">${line}<button class="sbtn" type="button" id="exNt" title="${t("play.exercises.perevod")}">${ntCode(nt)}</button></div><div class="sru hidden" id="exNtText"></div>`;
const stepAnswered = () => !!document.querySelector("#fb .feedback");
$("#stage").addEventListener("click", e => {
  const step = G && G.queue && G.queue[G.pos], s = step && step.s;
  if (!s) return;
  const key = e.target.closest("#exNt");
  if (key){
    if (!stepAnswered()) return void toast(t("play.exercises.snachalaUprazhnenie"));
    const box = $("#exNtText"); box.textContent = s.nt;
    key.classList.toggle("on", !box.classList.toggle("hidden"));
    return;
  }
  const w = e.target.closest("[data-tw]");
  if (!w) return;
  let gloss = $("#stage .gloss.ex");
  if (!gloss){ gloss = document.createElement("div"); gloss.className = "gloss ex"; $("#stage").append(gloss); }
  document.querySelectorAll("#stage .w.on").forEach(x => x.classList.remove("on")); w.classList.add("on");
  const open = !stepAnswered();
  wordPop(gloss, s, w, open ? {noPhrase: true, lock: step.type !== "type", noSay: step.type === "type"} : {});
  wordPopPlace(w);
  say(w.dataset.w);
});
// a mouse click on a word leaves the focus where it is (the field being typed in, «Дальше»); a finger: the phone keyboard
// closes, else it would hide the card
let twMouse = false;
$("#stage").addEventListener("pointerdown", e => { twMouse = e.pointerType === "mouse";
  if (!twMouse && /INPUT/.test((document.activeElement || {}).tagName) && e.target.closest("[data-tw]")) popGrace = Date.now() + 900; });
$("#stage").addEventListener("mousedown", e => { if (twMouse && e.target.closest("[data-tw]")) e.preventDefault(); });
$("#stage").addEventListener("input", () => closeWordPop());     // typing goes on → the card leaves the field

// ---------- story reading ----------
// One story view for the 📖 read step of a lesson (renderRead) and for «📖 Читать всю главу» (js/reader.js):
// storyHTML(sents, dw) = the phrases (🔊 · words · RU), wireStory(root, sents) = taps, «▶ Слушать всю…» and
// «Показать весь перевод» inside root ([data-story-play], [data-story-ru], .gloss). The phrase being voiced: storyCtx.
// storyCtx.at = the phrase «▶ Слушать всю…» goes on from after a stop (null: from the first). It appears only once the story
// was listened to (the button, or the video's own ▶); then a phrase voiced by its 🔊 moves it; heard to the end → null again.
let storyRun = 0, storyCtx = null;
function sayAsync(s){               // a phrase (or a bare text): resolves when it has finished (all its pieces) or was interrupted
  return Promise.resolve(typeof s === "string" ? say(s) : saySent(s));
}
// storyCtx.heard = the phrases of «▶ Слушать всю…» / of the running video heard to their end; all of them → storyCtx.onHeard()
// (js/reader.js). A phrase that took less than HEARD_MS per word was not really said (no sound, no network).
const HEARD_MS = 120;
function storyHeard(){             // the phrase being said (storyCtx.now) is over
  const c = storyCtx, p = c && c.now; if (!p) return;
  c.now = null;
  if (soundMode === "off" || Date.now() - p.t < HEARD_MS * tokens(c.sents[p.k].tg).length) return;
  c.heard.add(p.k);
  if (c.heard.size === c.sents.length && c.onHeard) c.onHeard();
}
function markPlaying(k){ if (storyCtx && k < 0) storyCtx.now = null; if (storyCtx) storyCtx.root.querySelectorAll(".sent").forEach(el=>el.classList.toggle("playing", +el.dataset.k === k)); }
function storyMoveTo(k){ if (storyCtx && storyCtx.at != null && k >= 0) storyCtx.at = k; }     // a single phrase was voiced
function showPhrase(k){             // the phrase of the story being said: marked, scrolled into sight, remembered
  storyHeard(); markPlaying(k);
  if (storyCtx){ storyCtx.at = k; storyCtx.now = {k, t: Date.now()}; }
  const el = storyCtx && storyCtx.root.querySelector(`.sent[data-k="${k}"]`);
  // a low screen (a phone on its side): the page scrolls with the video in it → a playing video must stay in sight
  if (el && !(typeof vidPageScrolls === "function" && vidPageScrolls())) el.scrollIntoView({block:"nearest", behavior:"smooth"});
}
function stopStory(){
  storyRun++; markPlaying(-1);
  if (storyCtx && storyCtx.btn) storyCtx.btn.textContent = storyCtx.label;
}
async function playStory(from){
  const run = ++storyRun, ctx = storyCtx, {sents, btn} = ctx;
  ctx.at = from;
  btn.textContent = t("play.exercises.stop");
  let voice = false;                                       // the browser wants a tap on the video first → the voice says the rest
  for (let k = from; k < sents.length; k++){
    if (run !== storyRun) return;
    // a lesson with a video: it runs through (js/video.js) — from the first phrase at which the video is known to run
    const film = voice ? null : vidStory(sents, k, i => { if (run === storyRun) showPhrase(i); });
    if (film){
      const r = await film;
      if (run !== storyRun) return;
      if (r === "blocked"){ vidMsg(t("play.video.tapOnce")); voice = true; }
      if (r === "ok"){ storyHeard(); ctx.at = null; }
      if (!["fail", "blocked", "late"].includes(r)) return stopStory();
      k = ctx.at;
    }
    showPhrase(k);
    await (voice ? say(sents[k].tg) : sayAsync(sents[k]));
    if (run !== storyRun) return;
    storyHeard();
    ctx.at = k + 1 < sents.length ? k + 1 : null;          // said to its end: a stop in the pause goes on from the next one
    await new Promise(r=>setTimeout(r, 400));
  }
  if (run === storyRun) stopStory();
}
function storyHTML(sents, dw){
  return `<div class="story">${sents.map((s,k)=>t("play.exercises.ru", {k, length: (s.emoji||[]).length?`<span class="semo">${s.emoji.slice(0,3).map(esc).join("")}</span> `:"", tgWords: tgWords(s, dw), nt: esc(s.nt), ntCode: ntCode(s.nt, sents)})).join("")}</div>`;
}
function wireStory(root, sents){
  ttsAhead(sents.filter(x => !vidUse(x)).map(x => x.tg), [...new Set(sents.flatMap(x => tokens(x.tg)))]);   // 🔮 the whole text ahead (js/sound.js)
  const btn = root.querySelector("[data-story-play]"), ruBtn = root.querySelector("[data-story-ru]"), gloss = root.querySelector(".gloss");
  storyRun++;
  // drawn again (back from an exercise, another interface language) — the same text of the same lesson keeps its place
  const key = sents.map(x => x.tg).join("\n"), old = storyCtx;
  const same = old && old.root === root && old.key === key && old.game === G;
  storyCtx = {root, sents, btn, label: btn.textContent, key, game: G, at: same ? old.at : null, heard: same ? old.heard : new Set()};
  root.querySelectorAll(".sent").forEach(el=>{
    const s = sents[+el.dataset.k];
    el.querySelectorAll(".w").forEach(w=>{ w.setAttribute("aria-haspopup", "dialog"); w.setAttribute("aria-expanded", "false"); });
    el.querySelectorAll(".w").forEach(w=>w.onclick=()=>{
      stopStory();
      root.querySelectorAll(".w.on").forEach(x=>x.classList.remove("on")); w.classList.add("on");
      wordPop(gloss, s, w);                  // js/ui.js: the same «слово — перевод · пометка» text, in a pop-up card
      say(w.dataset.w);
    });
  });
  root.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>{ stopStory(); markPlaying(+b.dataset.say); storyMoveTo(+b.dataset.say); saySent(sents[+b.dataset.say]); });
  root.querySelectorAll("[data-ru]").forEach(b=>b.onclick=()=>{
    const nt = b.parentElement.querySelector(".sru"); nt.classList.toggle("hidden"); b.classList.toggle("on", !nt.classList.contains("hidden"));
  });
  ruBtn.onclick = () => {
    const show = ruBtn.dataset.shown !== "1";
    root.querySelectorAll(".sru").forEach(x=>x.classList.toggle("hidden", !show));
    root.querySelectorAll("[data-ru]").forEach(x=>x.classList.toggle("on", show));
    ruBtn.dataset.shown = show ? "1" : "0";
    ruBtn.textContent = show ? t("play.exercises.skrytPerevod") : t("play.exercises.pokazatVesPerevod");
  };
  btn.onclick = () => { if (btn.textContent.startsWith("⏹")) { stopStory(); stopSound(); } else playStory(storyCtx.at || 0); };
}
function renderRead(){
  const step = G.queue[G.pos], sents = readSents(step, G.pack), pages = step.page != null && memePages(G.pack.sentences);
  $("#stage").innerHTML = pages ? t("play.meme.page", {k: step.page + 1, n: pages.length, storyHTML: storyHTML(sents.map(s => ({...s, emoji: []})), dueWords()),
    next: step.page + 1 < pages.length ? t("play.meme.next") : t("play.meme.last")}) : t("play.exercises.istoriyaChitayNazhimaySlova", {pack: titleHTML(G.pack.pack), storyHTML: storyHTML(sents, dueWords()), source: G.pack.source==="text"?t("play.exercises.perevodMashinnyyGoogle"):""});
  wireStory($("#stage"), sents);
  $("#nextBtn").onclick = () => { storyRead(G.pos); advance(); };   // «Понял историю» = read (📖 «Прочитано», js/vocab.js); the arrow › is not
  applySoundUI();
  fillDueLegend();
}

function renderLearn(s){
  $("#stage").innerHTML = t("play.exercises.novoePredlozhenieNazhimaySlova", {sceneHTML: sceneHTML(s), tgWords: tgWords(s, dueWords()), nt: esc(s.nt) + pronHTML(s), note: s.note?`<div class="note">💡 ${esc(s.note)}</div>`:""});
  wireScene(); wireWords(s); fillDueLegend();
  $("#sayBtn").onclick = ()=>saySent(s);
  $("#slowBtn").onclick = ()=>saySent(s, true);
  $("#nextBtn").onclick = advance;
  $("#nextBtn").focus();
  applySoundUI();
  saySent(s);   // new phrase → play it right away (unless sound is off)
}

// ---------- match: "🔗 Соедини пары" — the words of ONE sentence ↔ their translations + 1–2 decoys ----------
// The pairs come from the sentence's own "words"; a tile shows a short translation (cleanGloss), the full one stays
// in the result. A sentence gets this step only with ≥ 3 translated words and at least one decoy (matchable).
const MATCH_MAX = 6;
/** "кофе — род. п. (kava)" → "кофе"; "здравствуйте (вежл./мн.ч.)" → "здравствуйте"; long ones end with "…".
 *  Brackets go first: a dash inside them («на (smake på — пробовать)») must not cut the text in half. Only brackets with a phrase of
 *  the learnt language — «(se ut — выглядеть)» → its translation; other lone brackets («(опред. артикль)») → "" = no tile. */
function cleanGloss(g){
  const s = String(g || ""), cut = x => x.split(/[;,]/)[0].replace(/\s+/g, " ").trim(), dash = /(?:^|\s+)[—–-]\s+/;
  const t = cut(s.replace(/\([^)]*\)/g, " ").split(dash)[0]) || cut(((s.match(/\(([^)]*)\)/) || [])[1] || "").split(dash)[1] || "");
  return t.length > 22 ? t.slice(0, 21).trim() + "…" : t;
}
/** [{w, tr}] in sentence order: translated words, no repeated word or translation, at most MATCH_MAX (longest kept). */
function matchWords(s){
  const seenW = new Set(), seenT = new Set(), out = [];
  tokens(s.tg).forEach((w, i) => {
    const tr = cleanGloss(glossFor(s, w)), kw = w.toLowerCase(), kt = tr.toLowerCase();
    if (!tr || seenW.has(kw) || seenT.has(kt)) return;
    seenW.add(kw); seenT.add(kt); out.push({w, tr, i});
  });
  if (out.length <= MATCH_MAX) return out;
  const keep = new Set([...out].sort((a, b) => b.w.length - a.w.length).slice(0, MATCH_MAX).map(x => x.i));
  return out.filter(x => keep.has(x.i));
}
/** word indexes (in tokens(lt)) where the player's answer is wrong — for the whole-phrase exercises (сборка /
 *  перевод / короткое «на слух»): these words get the red wavy underline in the solution line.
 *  The same words in another order → the misplaced words; a lost / extra word must not shift the rest (the same
 *  rule as typedWordRes): only the words missing from the answer are marked. */
function wrongWordIdx(got, tg){
  const a = tokens(String(got || "")), b = tokens(tg);
  const counts = arr => { const m = new Map(); arr.forEach(x => { const k = norm(x); m.set(k, (m.get(k) || 0) + 1); }); return m; };
  const ma = counts(a), mb = counts(b);
  const same = ma.size === mb.size && [...ma].every(([k, v]) => mb.get(k) === v);
  const out = [];
  for (let i = 0; i < b.length; i++){
    const k = norm(b[i]);
    if (same ? !(a[i] && norm(a[i]) === k) : !ma.has(k)) out.push(i);
  }
  return out;
}
/** 1 decoy for 3 pairs, 2 for more: translations from other sentences (same lesson first), never equal to a right one. */
function matchDecoys(s, sources, pairs){
  pairs = pairs || matchWords(s);
  const right = new Set(pairs.map(p => p.tr.toLowerCase())), seen = new Set(), cands = [];
  const avg = pairs.reduce((n, p) => n + p.tr.length, 0) / (pairs.length || 1);
  (sources || []).forEach((x, k) => {
    if (!x || x.tg === s.tg) return;
    Object.values(x.words || {}).forEach(g => {
      const tr = cleanGloss(g), kt = tr.toLowerCase();
      if (!tr || right.has(kt) || seen.has(kt)) return;
      seen.add(kt); cands.push({tr, score: -k * 0.01 - Math.abs(tr.length - avg) * 0.1 + Math.random() * 0.5});
    });
  });
  return cands.sort((a, b) => b.score - a.score).slice(0, pairs.length >= 4 ? 2 : 1).map(c => c.tr);
}
const matchable = (s, sources) => { const p = matchWords(s); return p.length >= 3 && matchDecoys(s, sources, p).length > 0; };

function renderMatch(s){
  const pairs = matchWords(s);
  const decoys = s.matchDecoys || matchDecoys(s, G.pack.sentences, pairs);   // review / warm-up: chosen when the round was made
  const right = shuffle([...pairs.map((p, k) => ({tr: p.tr, k})), ...decoys.map(tr => ({tr, k: -1}))]);
  $("#stage").innerHTML = t("play.exercises.soediniParyPovtoritMedlenno", {sceneHTML: sceneHTML(s), line: exLine(`<div class="match-lt tw">${(s.emoji||[]).length?`<span class="semo">${s.emoji.slice(0,3).map(esc).join("")}</span> `:""}${twPhrase(s.tg)}</div>`, s.nt), join: pairs.map((p, k) => `<button class="mt lt-t" data-k="${k}">${esc(p.w)}</button>`).join(""), join2: right.map((r, j) => `<button class="mt" data-j="${j}">${esc(r.tr)}</button>`).join("")});
  wireScene();
  $("#mSay").onclick = () => saySent(s);
  $("#mSlow").onclick = () => saySent(s, true);
  applySoundUI();
  let selL = null, selR = null, done = 0;
  const wrong = [], wrongL = new Set();   // wrongL: the Lithuanian words of the pairs joined wrong (📖 Словарь)
  const L = [...document.querySelectorAll("#mLeft .mt")], R = [...document.querySelectorAll("#mRight .mt")];
  const mark = () => { L.forEach(b => b.classList.toggle("sel", b === selL)); R.forEach(b => b.classList.toggle("sel", b === selR)); };
  const check = () => {
    if (!selL || !selR) return mark();
    const a = selL, b = selR; selL = selR = null; mark();
    if (right[+b.dataset.j].k === +a.dataset.k){
      [a, b].forEach(x => { x.classList.add("ok"); x.disabled = true; });
      if (++done === pairs.length) finish();
    } else {
      const pair = `${a.textContent} → ${b.textContent}`;
      if (!wrong.includes(pair)) wrong.push(pair);   // one wrong pair → one entry in the report, no duplicates
      wrongL.add(+a.dataset.k);
      [a, b].forEach(x => { x.classList.remove("bad"); void x.offsetWidth; x.classList.add("bad"); setTimeout(() => x.classList.remove("bad"), 600); });
    }
  };
  // tapping a Lithuanian word selects it AND plays it (hearing the word doesn't give its translation away)
  L.forEach(b => b.onclick = () => { if (b.disabled) return; say(b.textContent); selL = selL === b ? null : b; check(); });
  R.forEach(b => b.onclick = () => { if (b.disabled) return; selR = selR === b ? null : b; check(); });
  const finish = () => {
    R.filter(b => !b.disabled).forEach(b => { b.classList.add("extra"); b.disabled = true; });   // the decoys: faded, "лишние"
    $("#mLeftNote").textContent = wrong.length ? t("play.exercises.vseParyNaydenyByli") : decoys.length ? t("play.exercises.vseParyNaydenyZacherknutye") : t("play.exercises.vseParyNaydeny");
    saySent(s);
    const ws = {}; pairs.forEach((p, k) => { const w = norm(p.w); if (w) ws[w] = wsWorst(ws[w], wrongL.has(k) ? "bad" : "ok"); });
    // the words answered wrong now → red wavy in the solution line (bad = their indexes in tokens(), not the pairs' k)
    const bad = [...wrongL].map(k => pairs[k].i);
    // i18n-ignore: stored in the attempt (errors / grade kind), HINT_RE in srs.js reads it
    grade(s, wrong.length ? "bad" : "ok", "пары", wrong.length ? wrong.join("; ") : "все пары", 0, null, ws, bad);
  };
}

// step.easy (B2, the first exercise of a new phrase, play.js lessonPlan): no decoy tiles — only the phrase's own words;
// a one-word phrase: pick the word among 2 decoys. Its tiles look lower case (class "lc", css: text-transform — the
// text stays the word itself) unless a name / title: glossed «(имя)» / «(название)» or capital inside the sentence
// (dict.js rules); the first word of the answer gets a capital letter (css .answer .lc:first-child::first-letter).
function renderBuild(s, step){
  const words = tokens(s.tg), easy = !!(step && step.easy && !G.review && !s.warm);
  const pool = [...new Set(G.pack.sentences.flatMap(x=>tokens(x.tg)))].filter(w=>!words.some(v=>v.toLowerCase()===w.toLowerCase()));
  const nExtra = easy ? (words.length > 1 ? 0 : 2) : G.review || s.warm ? 3 : Math.min(3, Math.max(1, words.length-1));   // review / warm-up: pool = its 2–3 chosen distractors
  const extra = shuffle(pool).slice(0, nExtra);
  const tiles = shuffle([...words, ...extra]);
  // easy: lc[w] = the tile looks lower case (not a name)
  const lc = {};
  if (easy){
    const isName = w => G.pack.sentences.some(x => DICT_NAME_MARK.test(String(glossFor(x, w) || "")));
    const shows = dictWordShows(s.tg);
    // German nouns / the English «I» keep the capital; a German word without a gloss stays as it is written (it may be a noun)
    const caps = w => { const x = glossFor(s, w) ? s : G.pack.sentences.find(x => glossFor(x, w)); return x ? capWord(w, glossFor(x, w)) : !!LANG.nounCaps || capWord(w); };
    words.forEach((w, i) => { if (!isName(w) && !caps(w) && !(shows[i] && !shows[i].initial && /^\p{Lu}/u.test(w))) lc[w] = 1; });
    extra.forEach(w => { if (!isName(w) && !caps(w)) lc[w] = 1; });
  }
  const cls = w => lc[w] ? "tile lc" : "tile";
  let picked = [];
  $("#stage").innerHTML = t("play.exercises.proverit", {easy: !easy ? t("play.exercises.soberiLitovski") : words.length > 1 ? t("play.exercises.soberiBezLishnihSlov") : t("play.exercises.vyberiSlovoLitovski"), sceneHTML: sceneHTML(s), nt: esc(s.nt) + pronHTML(s), join: tiles.map((t,i)=>`<button class="${cls(t)}" data-i="${i}">${esc(t)}</button>`).join("")});
  wireScene();
  const redraw = () => {
    $("#ans").innerHTML = picked.map((i,k)=>`<button class="${cls(tiles[i])}" data-k="${k}">${esc(tiles[i])}</button>`).join("");
    document.querySelectorAll("#tiles .tile").forEach(b=>{ const u = picked.includes(+b.dataset.i); b.classList.toggle("used", u); b.tabIndex = u ? -1 : 0; });
    $("#ans").querySelectorAll(".tile").forEach(b=>b.onclick=e=>{
      const k = +b.dataset.k, i = picked.splice(k,1)[0]; redraw();
      // from the keyboard the pressed tile is gone: the one now in its place in the answer, else the tile back in #tiles
      if (!e.detail) (([...$("#ans").querySelectorAll(".tile")][Math.min(k, picked.length - 1)]) || $(`#tiles .tile[data-i="${i}"]`)).focus();
    });
    $("#checkBtn").disabled = !picked.length;
  };
  document.querySelectorAll("#tiles .tile").forEach(b=>b.onclick=e=>{ if(!picked.includes(+b.dataset.i)){ picked.push(+b.dataset.i); say(tiles[+b.dataset.i]); redraw();
    if (!e.detail) tileNext($("#tiles"), b, $("#checkBtn")); }});
  $("#checkBtn").onclick = () => {
    const got = picked.map(i=>tiles[i]).join(" ");
    const ok = norm(got)===norm(s.tg);
    document.querySelectorAll("#stage .tile").forEach(b=>b.disabled=true);
    $("#checkBtn").remove(); saySent(s);
    // i18n-ignore: stored grade kind
    grade(s, ok?"ok":"bad", "сборка", got, 0, null, phraseWordRes(s.tg, ok ? "ok" : "bad", got), ok ? null : wrongWordIdx(got, s.tg));
  };
}

// a tile was picked from the keyboard (click with detail 0) and turned .used (transparent, no presses): the focus goes on
// to the next free tile (after it, then from the start), none left → «Проверить» if it can be pressed, else `field`
function tileNext(box, b, ...rest){
  const free = [...box.querySelectorAll(".tile:not(.used)")];
  const el = free.find(t => b.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) || free[0] || rest.find(x => x && !x.disabled && x.isConnected);
  if (el) el.focus();
}

// ---------- typing helpers (shared by "type" and "listen") ----------
const letterKeysHTML = () => !LANG.letters ? "" : `<div class="row" style="margin-top:8px" id="ltkeys">${LANG.letters.split("").map(c=>`<button class="btn ghost small" data-c="${c}">${c}</button>`).join("")}</div>`;
// typed in a Russian / Ukrainian / Belarusian layout? convert by key position: тщкшг → noriu (and show the tip #layoutTip)
function wireRuLayout(inp){
  // i18n-ignore: keyboard layout / stored grade kind: data
  const RU = "йцукенгшщзфывапролдячсмить", EN = "qwertyuiopasdfghjklzxcvbnm";
  inp.oninput = () => {
    // i18n-ignore: keyboard layout / stored grade kind: data
    if (!/[а-яёіїєґў]/i.test(inp.value)) return;
    const p = inp.selectionStart;
    // i18n-ignore: keyboard layout / stored grade kind: data
    // «і» is the S key of the Ukrainian layout and the B key of the Belarusian one; «ў» = O, «є» = the key of «э»
    const same = {"і": UI_LANG === "be" ? "и" : "ы", "ў": "щ", "є": "э"};
    inp.value = inp.value.replace(/[а-яёіїєґў]/gi, x => {
      const low = same[x.toLowerCase()] || x.toLowerCase(), ch = x === x.toLowerCase() ? low : low.toUpperCase(), i = RU.indexOf(low);
      if (i < 0) return (LANG.ruKeys || {})[ch.toLowerCase()] || "";
      return ch === ch.toLowerCase() ? EN[i] : EN[i].toUpperCase();
    });
    inp.setSelectionRange(p, p);
    $("#layoutTip").classList.remove("hidden");
  };
}
// the letter buttons of the language (LANG.letters) insert into the field getInput() returns (the focused one)
function wireLetterKeys(getInput){
  document.querySelectorAll("#ltkeys [data-c]").forEach(b=>b.onclick=()=>{
    const inp = getInput();
    const p = inp.selectionStart; inp.value = inp.value.slice(0,p)+b.dataset.c+inp.value.slice(inp.selectionEnd); inp.focus(); inp.setSelectionRange(p+1,p+1);
  });
}

// The hint of ⌨️ «впиши слово»: the translation and the grammar WITHOUT words of the learned language — the base form in
// the note often IS the answer ("подарок (им. п.; dovana)" → "подарок (им. п.)"; "сюрприз — вин. п. (staigmena)" → "сюрприз — вин. п.").
// A Cyrillic note: every word with Latin letters goes. A Latin one (English): words with the language's own letters, the
// answer or its relatives, a lone word in brackets; its main translation (before the first bracket / «;») is not touched.
const GRAM_RE = /падеж|тельный|числ|лиц[оа]|род(?![а-яё])|форм|причаст|инфинитив|[а-яё]\. ?п\.|(^|\s)(п|ч|л|вр|р)\.|\b(acc|gen|dat|loc|instr|nom|voc|pl|sg|accusative|genitive|dative|locative|instrumental|nominative|vocative|case|plural|singular|feminine|masculine|neuter|participle|infinitive|form|person|tense)\b/i;
// the same in Ukrainian and Belarusian glosses («род. в. мн.», «3 ос. одн.», «вин. скл.», «мн. л.»). i18n-ignore: data
const GRAM_UKBE = /відмін|скланенн|[иы] склон(?![а-яёіїєґў])|(^|\s)(в|скл|ос|ас|одн|адз|мн)\.|множин|однин|(множн|адзіночн)[а-яёіїєґў]* лік|особ[аи](?![а-яёіїєґў])|асоб[аы](?![а-яёіїєґў])|рід(?![а-яёіїєґў])|дієприкм|дзеепрым|[іи]нф[іи]н[іи]т/i;
const isGram = (x, ukbe) => ukbe ? GRAM_UKBE.test(x) || GRAM_RE.test(x.replace(/род(?=[іїєґў])|числе/gi, "")) : GRAM_RE.test(x);
// one English word in brackets that is a note, not the dictionary form
const HINT_NOTE = /^\s*(name|title|polite|formal|informal|conjunction|interjection|direction|negation|transport|possessive|personally|here|food|woman)\s*$/i;
function blankHint(gloss, answer){
  const g = String(gloss || ""), cyr = /[а-яёіїєґў]/i.test(g), a = plain(answer), ukbe = cyr && ntUkBe(g);
  const own = new RegExp("[" + LANG.letters + "]", "i");
  // an English gloss: the dictionary form in its brackets «took — past tense (ta); ta fram — to take out» is a word of the course anywhere after the translation
  const lem = new Set(cyr ? [] : [...g.matchAll(/\(([^()]*)\)/g)].map(m => m[1].trim().replace(/^(en|ei|et|å|der|die|das) | (seg|sich|sa|si|się)$/g, "")).filter(x => /^[\p{L}\p{M}'’-]+$/u.test(x) && !HINT_NOTE.test(x) && !isGram(x, ukbe)).map(x => plain(x)));
  const foreign = w => cyr ? /\p{Script=Latin}/u.test(w) : own.test(w) || lem.has(plain(w)) || plain(w) === a || (a.length > 3 && plain(w).slice(0, 3) === a.slice(0, 3));
  const WORD = /[\p{L}\p{M}\p{N}'’-]+/gu;
  const FROM = ukbe ? /(^|\s)(?:от|від|ад)\s+([\p{L}\p{M}\p{N}'’-]+)/gu : /(^|\s)(?:от|from|of)\s+([\p{L}\p{M}\p{N}'’-]+)/gu;   // i18n-ignore: data
  const strip = t => t.replace(FROM, (m, sp, w) => foreign(w) ? sp : m).replace(WORD, w => foreign(w) ? "" : w);
  const piece = (t, main) => {                          // one part between «;»
    if (main && cyr) return strip(t);
    if (main){                                          // the translation as it is; its grammar without «short form of gehe», «instead of gehe», «short for zu + der»
      const d = t.search(/\s[—–]\s/); if (d < 0) return t;
      return t.slice(0, d) + t.slice(d).replace(/\b(short form) of [\p{L}]+/gu, "$1").replace(/,? *\binstead of [\p{L}]+/gu, "").replace(/\bshort for [\p{L}]+( \+ [\p{L}]+)?/gu, "short form");
    }
    if (!cyr && LANG.hintOwn && LANG.hintOwn.test(t.trim())) return "";
    if (!(t.match(WORD) || []).some(foreign)) return t;
    const left = t.split(/\s+[—–=]\s+/).map(x => {
      const n = (x.match(WORD) || []).filter(foreign).length;
      return !n ? x : n === 1 ? strip(x) : "";
    }).filter(x => isGram(x, ukbe));                    // "važiuoti — ехать" says nothing new, "kava — род. п." does
    return left.join(" — ");
  };
  const tidy = t => t.replace(/[«„“"]\s*[»“”"]/g, "").replace(/\s+/g, " ").replace(/\s+([,;.)])/g, "$1").replace(/^[\s,;:=—–]+|[\s,;:=—–]+$/g, "");
  const pieces = (t, main) => t.split(";").map((x, i) => tidy(piece(x, main && !i))).filter(Boolean).join("; ");
  const inside = t => {
    if (!cyr && (HINT_NOTE.test(t) || /^(I|you|we|they)$/.test(t))) return "(" + t.trim() + ")";
    if (!cyr && ((/^\s*[\p{L}\p{M}'’-]+\s*$/u.test(t) && !isGram(t, ukbe)) || (LANG.hintOwn && LANG.hintOwn.test(t.trim())))) return "";   // "friend (draugas)", "in the (in dem)"
    const x = pieces(t, false); return x ? "(" + x + ")" : "";
  };
  const notes = [];
  const out = pieces(g.replace(/\(([^()]*)\)/g, (m, t) => { notes.push(inside(t)); return notes[notes.length - 1] ? "\u0001" + "\u0002".repeat(notes.length) + "\u0001" : " "; }), true)
    .replace(/\u0001(\u0002+)\u0001/g, (m, n) => notes[n.length - 1]);
  return tidy(out);
}

// «Jis kainuoja…» — «Она стоит…» (stiklainis is masculine, «банка» feminine): a phrase met without its story gives no way to know it.
// As many he / she / it in the phrase as in its translation, and exactly one differs in gender → {nt, tg, g, ng} (ng = the gender in the translation); else null (not sure = no note).
// Works for every lesson, the player's own too. i18n-ignore: data
const NT_PRON = {
  ru: {m: "он", f: "она ее ей ней нее нею", n: "оно", mn: "его ему него нему нем"},
  uk: {m: "він", f: "вона її їй неї ній нею", n: "воно", mn: "його йому нього ньому"},
  be: {m: "ён", f: "яна яе ёй ёю", n: "яно", mn: "яго яму"},
};
function pronNote(s){
  const T = LANG.pron, cyr = s && s.nt && /[а-яё]/i.test(s.nt); if (!T || !cyr) return null;
  const find = (txt, P, yo) => tokens(txt).map(w => { const k = yo ? norm(w).replace(/ё/g, "е") : norm(w), g = Object.keys(P).find(g => P[g].split(" ").includes(k)); return g && {w: norm(w), g}; }).filter(Boolean);
  const a = find(s.tg, T), l0 = ntOfText(s.nt);
  // a short phrase may have no letter that tells its language («Она стоит» in the Ukrainian interface): the pronoun itself does
  const l = [l0, "ru", "uk", "be"].find(l => NT_PRON[l] && find(s.nt, NT_PRON[l], l === "ru").length), b = l ? find(s.nt, NT_PRON[l], l === "ru") : []; if (!a.length || a.length !== b.length) return null;
  const fit = (x, y) => [...x.g].some(c => y.g.includes(c));
  const left = a.filter(x => { const i = b.findIndex(y => fit(x, y)); if (i >= 0) b.splice(i, 1); return i < 0; });
  return left.length === 1 && left[0].g.length === 1 ? {nt: b[0].w, tg: left[0].w, g: left[0].g, ng: b[0].g, own: UI_LANG === l} : null;
}
// the note says the gender, not the word: the word may be the answer
const pronText = p => { if (!p) return ""; const T = k => t("play.exercises.pron_" + k);
  return t("play.exercises.pron_" + (p.ng.length === 1 ? "text" : "other"), {w: p.nt[0].toUpperCase() + p.nt.slice(1), g1: p.ng.length === 1 ? T(p.ng) : "", g2: T(p.g), own: T(p.own ? "own" : "tr")}); };   // «его»: m or n, not known
const pronHTML = s => { const x = pronText(pronNote(s)); return x ? `<div class="pron-note">💡 ${esc(x)}</div>` : ""; };

function renderType(s){
  const words = tokens(s.tg);
  // hide the most "interesting" word: prefer glossed & longest; 🎯 a phrase picked for a word (s.focus, review.js) or
  // ⚠️ the wrong word of a problem phrase (s.gap, review.js problemGap) — that word, if it is in the phrase
  const cands = words.map((w,i)=>({w,i,score:w.length+(glossFor(s,w)?5:0)})).sort((a,b)=>b.score-a.score);
  const want = s.focus || s.gap;
  const target = (want && cands.find(c => norm(c.w) === want)) || cands[0];
  const shown = twPhrase(s.tg, (k, part) => {
    if (k !== target.i) return null;
    const punct = (part.match(/[.,!?;:…"»«“”‘’')]+$/)||[""])[0];
    return `<span id="blank" style="color:var(--accent);letter-spacing:.08em">${"_".repeat(target.w.length)}</span>${esc(punct)}`;
  });
  const hint = blankHint(glossFor(s, target.w), target.w);
  $("#stage").innerHTML = t("play.exercises.vpishiPropuschennoeSlovo", {sceneHTML: sceneHTML(s), shown, nt: esc(s.nt), hint: (hint?` <span style="color:var(--accent-text)">· (${esc(hint)})</span>`:"") + pronHTML(s), letterKeysHTML: letterKeysHTML(), typeNote: t(LANG.letters ? "play.exercises.typeLetters" : "play.exercises.typeLatin")});
  wireScene();
  const inp = $("#typeIn"); inp.focus();
  wireRuLayout(inp);
  let hints = 0;
  $("#hintBtn").onclick = () => {
    hints++;
    if (hints===1){
      // 1st hint: first letter + length
      $("#blank").textContent = target.w[0] + "_".repeat(target.w.length-1);
      inp.placeholder = t("play.exercises.nachinaetsyaBukv", {v: target.w[0], length: target.w.length});
    } else {
      // 2nd hint: scrambled letters to tap
      const L = $("#letters"); L.classList.remove("hidden");
      L.innerHTML = shuffle(target.w.toLowerCase().split("")).map(c=>`<button class="tile">${esc(c)}</button>`).join("");
      L.querySelectorAll(".tile").forEach(b=>b.onclick=e=>{ inp.value += b.textContent; b.classList.add("used"); b.tabIndex = -1;
        if (e.detail) inp.focus(); else tileNext(L, b, $("#checkBtn"), inp); });   // Enter / Space: on to the next letter
      $("#hintBtn").remove();
    }
    inp.focus();
  };
  wireLetterKeys(() => inp);
  const check = (skip) => {
    const v = skip ? "" : inp.value.trim();
    let res = "bad";
    if (norm(v)===norm(target.w)) res = "ok";
    else if (v && almost(v, target.w)) res = "meh";
    inp.disabled = true; ["#checkBtn","#skipBtn","#ltkeys","#hintBtn","#letters","#typeHint"].forEach(q=>{const e=$(q); if(e) e.remove()});
    saySent(s);
    // the answer line marks the word that was asked — not the whole phrase
    // i18n-ignore: keyboard layout / stored grade kind: data
    grade(s, res, "впиши «"+target.w+"»", v||"(не знаю)", hints && res!=="bad" ? hints : 0, [target.i],
          {[norm(target.w)]: hints && res !== "bad" ? "meh" : res}, res === "bad" ? [target.i] : null);   // 📖 only the word of the gap
  };
  $("#checkBtn").onclick = ()=>check(false);
  $("#skipBtn").onclick = ()=>check(true);
  // Enter = "Проверить". preventDefault so the same keystroke can't also press "Дальше" once focus moves there.
  inp.onkeydown = e => { if (e.key !== "Enter") return; e.preventDefault(); if (!e.repeat && !inp.disabled && inp.value.trim()) check(false); };
}

// ---------- translate: "✍️ Переведи на литовский" — only the Russian phrase, the whole Lithuanian one is typed ----------
// Only in review / problems / warm-up, for mature phrases (interval ≥ 7 days) of 1–4 words (reviewExercise).
// No Lithuanian on the screen and no sound before the check (the sound would give the answer away).
// 💡 1st: skeleton — the first letter of each word, the rest as "_" ("K_____ m___ k_____."); 2nd: the first word in full.
// Check: case / punctuation don't matter; no diacritics → "meh"; the same words in another order → "meh" (Lithuanian
// word order is free), the right order is shown; anything else → "bad". Right with a hint → "hint" in SRS.
const TRANSLATE_MAX = 4;
function translateSkeleton(tg, full){   // full: how many first words are shown in full
  let k = -1;
  return tg.split(/(\s+)/).map(part => {
    if (/^\s+$/.test(part) || !isWordPart(part)) return part;
    k++;
    if (k < full) return part;
    return part.replace(/[^\s.,!?;:…"»“”„«()\-]/g, (c, i) => i === part.search(/[^.,!?;:…"»“”„«()\-]/) ? c : "_");
  }).join("");
}
const sameWords = (a, b, f) => { const x = f(a).split(" ").sort().join(" "), y = f(b).split(" ").sort().join(" "); return !!x && x === y; };
function renderTranslate(s){
  $("#stage").innerHTML = t("play.exercises.perevediLitovskiyPechatay", {sceneHTML: sceneHTML(s), nt: esc(s.nt) + pronHTML(s), letterKeysHTML: letterKeysHTML(), typeNote: t(LANG.letters ? "play.exercises.typeLetters" : "play.exercises.typeLatin")});
  wireScene();
  const inp = $("#trIn"); inp.focus();
  wireRuLayout(inp);
  wireLetterKeys(() => inp);
  let hints = 0;
  $("#hintBtn").onclick = () => {
    hints++;
    const h = $("#trHint"); h.classList.remove("hidden");
    h.textContent = translateSkeleton(s.tg, hints === 1 ? 0 : 1);
    if (hints >= 2 || tokens(s.tg).length < 2) $("#hintBtn").remove();
    inp.focus();
  };
  const check = (skip) => {
    const v = skip ? "" : inp.value.trim();
    let res = "bad";
    if (norm(v) === norm(s.tg)) res = "ok";
    else if (v && almost(v, s.tg)) res = "meh";
    const order = res === "bad" && !!v && sameWords(v, s.tg, plain);
    if (order) res = "meh";
    inp.disabled = true; inp.classList.add(res);
    ["#checkBtn","#skipBtn","#ltkeys","#hintBtn","#typeHint"].forEach(q => { const e = $(q); if (e) e.remove(); });
    saySent(s);   // the sound only now, together with the answer
    // i18n-ignore: keyboard layout / stored grade kind: data
    grade(s, res, "перевод «" + s.nt + "»", v || "(не знаю)", hints && res !== "bad" ? hints : 0, null,
          phraseWordRes(s.tg, hints && res !== "bad" ? "meh" : res, v), res === "bad" && v ? wrongWordIdx(v, s.tg) : null);
    const f = $("#fb .feedback");   // the right order is shown below it (the solution line)
    if (order && !hints && f && f.firstChild) f.firstChild.textContent = t("play.exercises.pochtiSlovaVernyePoryadok");
  };
  $("#checkBtn").onclick = () => check(false);
  $("#skipBtn").onclick = () => check(true);
  inp.onkeydown = e => { if (e.key !== "Enter") return; e.preventDefault(); if (!e.repeat && !inp.disabled && inp.value.trim()) check(false); };
}

// ---------- listen: "🎧 Напиши, что услышал" — Lithuanian audio only, no translation until the check ----------
// 1–3 words: the whole phrase is typed. 4+ words: known words stay on their places and 1 (4–5 words) or 2 (6+) hard
// ones are blanks: not function words / short ones (duewords.js dueStop), not names inside the phrase, not forms the
// player already knows (in an SRS card with interval ≥ 7 days); the longest first. All known → 1 blank, the longest word.
// Can't listen now (🔇) → listening pauses for 1 hour and the step becomes build / type (review.js listenFallback).
const LISTEN_PAUSE_KEY = "ltq_listen_off", LISTEN_PAUSE_MS = 3600 * 1000, LISTEN_KNOWN_DAYS = 7;
const listenPausedUntil = () => +store.get(LISTEN_PAUSE_KEY, 0) || 0;
const listenOn = () => soundMode !== "off" && Date.now() >= listenPausedUntil();
function knownForms(){
  const k = new Set();
  Object.values(SRS.deck).forEach(c => { if (c.interval >= LISTEN_KNOWN_DAYS) tokens(c.tg).forEach(w => k.add(norm(w))); });
  return k;
}
/** null for a short phrase (type all of it), else the indexes (in tokens) of the words to hide, in phrase order. */
function listenBlanks(s){
  const words = tokens(s.tg);
  if (words.length <= 3) return null;
  const want = s.focus || s.gap;                                         // 🎯 / ⚠️ the blank on the target word only
  const fi = want ? words.findIndex(w => norm(w) === want) : -1;
  if (fi >= 0) return [fi];
  const known = knownForms();
  const meaningful = ({w}) => { const p = plain(w); return p.length >= 3 && !dueStop().has(p); };
  const all = words.map((w, i) => ({w, i}));
  const hard = all.filter(x => meaningful(x) && !(LANG.nounCaps ? DICT_NAME_MARK.test(String(glossFor(s, x.w) || "")) : x.i > 0 && /^\p{Lu}/u.test(x.w) && !capWord(x.w)) && !known.has(norm(x.w)));
  const pool = hard.length ? hard : (all.filter(meaningful).length ? all.filter(meaningful) : all);
  const n = hard.length && words.length >= 6 ? 2 : 1;
  return [...pool].sort((a, b) => b.w.length - a.w.length || a.i - b.i).slice(0, n).map(x => x.i).sort((a, b) => a - b);
}
function renderListen(s){
  const blanks = listenBlanks(s), words = tokens(s.tg);
  const line = blanks ? twPhrase(s.tg, (k, part) => {
    if (!blanks.includes(k)) return null;
    const punct = (part.match(/[.,!?;:…"»«“”‘’')]+$/) || [""])[0];
    return `<input type="text" class="lgap" data-k="${k}" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:${Math.max(5, words[k].length + 3)}ch">${esc(punct)}`;
  }) : "";
  $("#stage").innerHTML = t("play.exercises.napishiChtoUslyshalMedlenno", {sceneHTML: sceneHTML(s), blanks: blanks ? exLine(`<div class="tg listen-lt">${line}</div>`, s.nt)
             : t("play.exercises.text"), letterKeysHTML: letterKeysHTML(), typeNote: t(LANG.letters ? "play.exercises.typeLetters" : "play.exercises.typeLatin")});
  wireScene();
  $("#noListenBtn").onclick = pauseListening;
  applySoundUI();
  const inputs = blanks ? [...document.querySelectorAll(".lgap")] : [$("#lIn")];
  const targets = blanks ? blanks.map(i => words[i]) : [s.tg];
  let last = inputs[0];
  inputs.forEach((inp, i) => {
    wireRuLayout(inp);
    inp.onfocus = () => { last = inp; };
    // Enter: in a blank → the next empty one; when all are filled → "Проверить". The keystroke never presses "Дальше".
    inp.onkeydown = e => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (e.repeat || inp.disabled) return;
      const empty = inputs.find(x => !x.value.trim());
      if (empty) { if (inp.value.trim()) empty.focus(); return; }
      check(false);
    };
  });
  wireLetterKeys(() => last);
  // after 🔊 / 🐢 the cursor goes back to the field — the player keeps typing what they just heard
  $("#lSay").onclick = () => { saySent(s); if (!last.disabled) last.focus(); };
  $("#lSlow").onclick = () => { saySent(s, true); if (!last.disabled) last.focus(); };
  inputs[0].focus();
  const check = (skip) => {
    const vals = inputs.map(x => skip ? "" : x.value.trim());
    const res1 = vals.map((v, i) => norm(v) === norm(targets[i]) ? "ok" : v && almost(v, targets[i]) ? "meh" : "bad");
    const res = res1.includes("bad") ? "bad" : res1.includes("meh") ? "meh" : "ok";
    inputs.forEach((x, i) => { x.disabled = true; x.classList.add(res1[i]); });
    ["#checkBtn","#skipBtn","#ltkeys","#noListenBtn","#typeHint"].forEach(q => { const e = $(q); if (e) e.remove(); });
    saySent(s);
    // blanks → the answer line marks the words that were asked; a short phrase was typed whole → nothing marked
    // 📖 each gap on its own; a short phrase typed whole — word by word
    const ws = {};
    if (blanks) targets.forEach((t, i) => { const k = norm(t); if (k) ws[k] = wsWorst(ws[k], res1[i]); });
    else Object.assign(ws, typedWordRes(vals[0], s.tg));
    const bad = blanks ? blanks.filter((b, i) => res1[i] === "bad") : (res === "bad" && vals[0] ? wrongWordIdx(vals[0], s.tg) : null);
    // i18n-ignore: keyboard layout / stored grade kind: data
    grade(s, res, "на слух «" + targets.join(" … ") + "»", skip || !vals.some(Boolean) ? "(не знаю)" : vals.join(" … "), 0, blanks, ws, bad);
  };
  $("#checkBtn").onclick = () => check(false);
  $("#skipBtn").onclick = () => check(true);
  saySent(s);   // the phrase plays at once
}
// 🔇 "Не могу сейчас слушать": listening off for an hour; this step and every not answered listening step of the
// lesson / review become build / type; the step is drawn again. "Включить" (listenResume) turns it back on.
function pauseListening(){
  store.set(LISTEN_PAUSE_KEY, Date.now() + LISTEN_PAUSE_MS);
  if (G) G.queue.forEach((q, i) => { if (q.type === "listen" && !(G.answers && G.answers[i])) listenFallback(q); });
  if (G) G.redo = null;                          // 🎧 being passed again → back to its result
  stopSound(); saveSession(); next();
}
function listenResume(){ store.set(LISTEN_PAUSE_KEY, 0); document.querySelectorAll(".listen-off").forEach(e => e.remove()); }
// "🎧 Аудирование выключено до 14:30 · Включить" — over the exercises and on the home screen while it is paused
function listenOffHTML(){
  const until = listenPausedUntil();
  if (until <= Date.now() || soundMode === "off") return "";
  return t("play.exercises.audirovanieVyklyucheno", {toLocaleTimeString: fmtTime(new Date(until), {hour: "2-digit", minute: "2-digit"})});
}
function wireListenOff(root){ (root || document).querySelectorAll("[data-listen-on]").forEach(b => b.onclick = listenResume); }
