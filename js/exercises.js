// LT Quest — step screens: scene, story reading, learn / pick / build / type

function sceneHTML(s){
  const bg = "bg-" + (["cafe","forest","home","city","lake","shop","street","school","night","beach","work"].includes(s.scene)?s.scene:"default");
  const sky = {forest:"☀️",lake:"☀️",beach:"☀️",city:"☁️",street:"☁️",night:"🌙"}[s.scene]||"";
  const items = (s.emoji&&s.emoji.length?s.emoji:["💬"]).slice(0,5);
  return `<div class="scene ${bg}">${sky?`<span class="sky">${sky}</span>`:""}${items.map(e=>`<span class="it">${esc(e)}</span>`).join("")}</div>`;
}
function wireScene(){ document.querySelectorAll(".scene .it").forEach(el=>el.onclick=()=>{el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop")}) }
// dw: dueWords() (duewords.js) — marks the words of phrases due / refreshed today; reading screens only
function ltWords(s, dw){
  return s.lt.split(/(\s+)/).map(part=>{
    if (/^\s+$/.test(part)) return part;
    const w = part.replace(/^[„"«(]+|[.,!?;:…"»“)]+$/g,"");
    const m = wordMark(s, w, dw);
    return `<span class="w${m?" "+m.cls:""}" data-w="${esc(w)}"${m?` data-due="${esc(m.lt)}"`:""}>${esc(part)}</span>`;
  }).join("");
}
function wireWords(s){
  document.querySelectorAll(".lt .w").forEach(el=>el.onclick=()=>{
    document.querySelectorAll(".lt .w").forEach(x=>x.classList.remove("on")); el.classList.add("on");
    const g = glossFor(s, el.dataset.w);
    $("#gloss").textContent = el.dataset.w + " — " + (g || "спроси у ChatGPT 🙂") + dueGloss(el);
    say(el.dataset.w);
  });
}

// ---------- story reading ----------
let storyRun = 0;
function sayAsync(text){            // resolves when this phrase has finished (or was interrupted)
  return new Promise(resolve=>{
    if (soundMode === "off") return resolve();
    say(text);
    let done = false; const fin = () => { if (!done){ done = true; resolve(); } };
    setTimeout(fin, 25000);
    const a = ttsAudio;
    const waitBrowser = () => { const t = setInterval(()=>{ if (!("speechSynthesis" in window) || !speechSynthesis.speaking){ clearInterval(t); fin(); } }, 250); };
    if (gttsBroken || !a){ setTimeout(waitBrowser, 300); return; }
    a.addEventListener("ended", fin, {once:true});
    a.addEventListener("pause", fin, {once:true});
    a.addEventListener("error", ()=>setTimeout(waitBrowser, 300), {once:true});
  });
}
function markPlaying(k){ document.querySelectorAll(".sent").forEach(el=>el.classList.toggle("playing", +el.dataset.k === k)); }
function stopStory(){
  storyRun++; markPlaying(-1);
  const b = $("#playAllBtn"); if (b) b.textContent = "▶ Слушать всю историю";
}
async function playStory(from){
  const run = ++storyRun, sents = G.pack.sentences;
  $("#playAllBtn").textContent = "⏹ Стоп";
  for (let k = from; k < sents.length; k++){
    if (run !== storyRun) return;
    markPlaying(k);
    const el = document.querySelector(`.sent[data-k="${k}"]`);
    if (el) el.scrollIntoView({block:"nearest", behavior:"smooth"});
    await sayAsync(sents[k].lt);
    if (run !== storyRun) return;
    await new Promise(r=>setTimeout(r, 400));
  }
  if (run === storyRun) stopStory();
}
function renderRead(){
  const sents = G.pack.sentences, dw = dueWords();
  $("#stage").innerHTML = `
    <div class="task">📖 История · читай, нажимай на слова и 🔊</div>
    <h2 style="margin:2px 0 12px">${esc(G.pack.pack)}</h2>
    <div class="row" style="margin-bottom:12px">
      <button class="btn sndbtn" id="playAllBtn">▶ Слушать всю историю</button>
      <button class="btn ghost small" id="allRuBtn">Показать весь перевод</button>
    </div>
    <div class="due-legend hidden" id="dueLegend"></div>
    <div class="story">${sents.map((s,k)=>`<div class="sent" data-k="${k}">
        <button class="sbtn sndbtn" data-say="${k}" title="Озвучить фразу">🔊</button>
        <div class="sbody"><div class="lt slt">${(s.emoji||[]).length?`<span class="semo">${s.emoji.slice(0,3).map(esc).join("")}</span> `:""}${ltWords(s, dw)}</div>
          <div class="sru hidden">${esc(s.ru)}</div></div>
        <button class="sbtn" data-ru="${k}" title="Перевод">RU</button></div>`).join("")}</div>
    ${G.pack.source==="text"?`<div class="note">🤖 Перевод машинный (Google Translate) — может быть неточным.</div>`:""}
    <div class="gloss sticky" id="gloss">Нажми на слово — увидишь перевод</div>
    <div class="row" style="margin-top:12px"><button class="btn" id="nextBtn">Понял историю → упражнения</button></div>`;
  document.querySelectorAll(".sent").forEach(el=>{
    const k = +el.dataset.k, s = sents[k];
    el.querySelectorAll(".w").forEach(w=>w.onclick=()=>{
      stopStory();
      document.querySelectorAll(".w.on").forEach(x=>x.classList.remove("on")); w.classList.add("on");
      $("#gloss").textContent = w.dataset.w + " — " + (glossFor(s, w.dataset.w) || "спроси у ChatGPT 🙂") + dueGloss(w);
      say(w.dataset.w);
    });
  });
  document.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>{ stopStory(); markPlaying(+b.dataset.say); say(sents[+b.dataset.say].lt); });
  document.querySelectorAll("[data-ru]").forEach(b=>b.onclick=()=>{
    const ru = b.parentElement.querySelector(".sru"); ru.classList.toggle("hidden"); b.classList.toggle("on", !ru.classList.contains("hidden"));
  });
  $("#allRuBtn").onclick = () => {
    const show = $("#allRuBtn").textContent.startsWith("Показать");
    document.querySelectorAll(".sru").forEach(x=>x.classList.toggle("hidden", !show));
    document.querySelectorAll("[data-ru]").forEach(x=>x.classList.toggle("on", show));
    $("#allRuBtn").textContent = show ? "Скрыть перевод" : "Показать весь перевод";
  };
  $("#playAllBtn").onclick = () => { if ($("#playAllBtn").textContent.startsWith("⏹")) { stopStory(); stopSound(); } else playStory(0); };
  $("#nextBtn").onclick = advance;
  applySoundUI();
  fillDueLegend();
}

function renderLearn(s){
  $("#stage").innerHTML = `
    <div class="task">🆕 Новое предложение · нажимай на слова</div>
    ${sceneHTML(s)}
    <div class="due-legend hidden" id="dueLegend"></div>
    <div class="lt">${ltWords(s, dueWords())}</div>
    <div class="ru">${esc(s.ru)}</div>
    <div class="gloss" id="gloss"></div>
    ${s.note?`<div class="note">💡 ${esc(s.note)}</div>`:""}
    <div class="row" style="margin-top:16px">
      <button class="btn ghost sndbtn" id="sayBtn">🔊 Ещё раз</button>
      <button class="btn ghost sndbtn" id="slowBtn">🐢 Медленно</button>
      <button class="btn" id="nextBtn">Понятно →</button>
    </div>`;
  wireScene(); wireWords(s); fillDueLegend();
  $("#sayBtn").onclick = ()=>say(s.lt);
  $("#slowBtn").onclick = ()=>say(s.lt, true);
  $("#nextBtn").onclick = advance;
  $("#nextBtn").focus();
  applySoundUI();
  say(s.lt);   // new phrase → play it right away (unless sound is off)
}

function renderPick(s){
  const others = shuffle(G.pack.sentences.filter(x=>x.lt!==s.lt)).slice(0,3).map(x=>x.lt);
  const opts = shuffle([s.lt, ...others]);
  $("#stage").innerHTML = `
    <div class="task">👀 Какое предложение про эту картинку?</div>
    ${sceneHTML(s)}
    <div class="ru" style="margin-bottom:12px">${esc(s.ru)}</div>
    <div id="opts">${opts.map(o=>`<button class="choice">${esc(o)}</button>`).join("")}</div>
    <div id="fb"></div>`;
  wireScene();
  document.querySelectorAll(".choice").forEach(b=>b.onclick=()=>{
    const ok = b.textContent===s.lt;
    document.querySelectorAll(".choice").forEach(x=>{x.disabled=true; if(x.textContent===s.lt) x.classList.add("ok")});
    if(!ok) b.classList.add("bad");
    say(s.lt);
    grade(s, ok?"ok":"bad", "выбор", b.textContent);
  });
}

function renderBuild(s){
  const words = tokens(s.lt);
  const pool = [...new Set(G.pack.sentences.flatMap(x=>tokens(x.lt)))].filter(w=>!words.some(v=>v.toLowerCase()===w.toLowerCase()));
  const extra = shuffle(pool).slice(0, G.review || s.warm ? 3 : Math.min(3, Math.max(1, words.length-1)));   // review / warm-up: pool = its 2–3 chosen distractors
  const tiles = shuffle([...words, ...extra]);
  let picked = [];
  $("#stage").innerHTML = `
    <div class="task">🧩 Собери по-литовски</div>
    ${sceneHTML(s)}
    <div class="ru" style="margin-bottom:12px;color:var(--text)">${esc(s.ru)}</div>
    <div class="answer" id="ans"></div>
    <div class="tiles" id="tiles">${tiles.map((t,i)=>`<button class="tile" data-i="${i}">${esc(t)}</button>`).join("")}</div>
    <div class="row" style="margin-top:14px"><button class="btn" id="checkBtn" disabled>Проверить</button></div>
    <div id="fb"></div>`;
  wireScene();
  const redraw = () => {
    $("#ans").innerHTML = picked.map((i,k)=>`<button class="tile" data-k="${k}">${esc(tiles[i])}</button>`).join("");
    document.querySelectorAll("#tiles .tile").forEach(b=>b.classList.toggle("used", picked.includes(+b.dataset.i)));
    $("#ans").querySelectorAll(".tile").forEach(b=>b.onclick=()=>{ picked.splice(+b.dataset.k,1); redraw(); });
    $("#checkBtn").disabled = !picked.length;
  };
  document.querySelectorAll("#tiles .tile").forEach(b=>b.onclick=()=>{ if(!picked.includes(+b.dataset.i)){ picked.push(+b.dataset.i); say(tiles[+b.dataset.i]); redraw(); }});
  $("#checkBtn").onclick = () => {
    const got = picked.map(i=>tiles[i]).join(" ");
    const ok = norm(got)===norm(s.lt);
    document.querySelectorAll("#stage .tile").forEach(b=>b.disabled=true);
    $("#checkBtn").remove(); say(s.lt);
    grade(s, ok?"ok":"bad", "сборка", got);
  };
}

function renderType(s){
  const words = tokens(s.lt);
  // hide the most "interesting" word: prefer glossed & longest
  const cands = words.map((w,i)=>({w,i,score:w.length+(glossFor(s,w)?5:0)})).sort((a,b)=>b.score-a.score);
  const target = cands[0];
  let k = -1;
  const shown = s.lt.split(/(\s+)/).map(part=>{
    if (/^\s+$/.test(part)) return part;
    k++;
    if (k===target.i){
      const punct = (part.match(/[.,!?;:…"»“)]+$/)||[""])[0];
      return `<span id="blank" style="color:var(--accent);letter-spacing:.08em">${"_".repeat(target.w.length)}</span>${esc(punct)}`;
    }
    return esc(part);
  }).join("");
  const hint = glossFor(s, target.w);
  $("#stage").innerHTML = `
    <div class="task">⌨️ Впиши пропущенное слово</div>
    ${sceneHTML(s)}
    <div class="lt">${shown}</div>
    <div class="ru">${esc(s.ru)}${hint?` <span style="color:var(--accent)">· (${esc(hint)})</span>`:""}</div>
    <div style="margin-top:14px"><input type="text" id="typeIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="слово…"></div>
    <div class="muted" style="font-size:13px;margin-top:6px">Печатай латиницей; литовские буквы — кнопками ниже.
      <span id="layoutTip" class="hidden" style="color:var(--accent)">Русская раскладка → перевёл в латиницу автоматически ✨</span></div>
    <div class="row" style="margin-top:8px" id="ltkeys">${"ąčęėįšųūž".split("").map(c=>`<button class="btn ghost small" data-c="${c}">${c}</button>`).join("")}</div>
    <div class="tiles hidden" id="letters" style="margin-top:10px"></div>
    <div class="row" style="margin-top:12px"><button class="btn" id="checkBtn">Проверить</button><button class="btn ghost small" id="hintBtn">💡 Подсказка</button><button class="btn ghost small" id="skipBtn">Не знаю</button></div>
    <div id="fb"></div>`;
  wireScene();
  const inp = $("#typeIn"); inp.focus();
  // typed in Russian layout? convert by key position: тщкшг → noriu
  const RU = "йцукенгшщзфывапролдячсмить", EN = "qwertyuiopasdfghjklzxcvbnm";
  inp.oninput = () => {
    if (!/[а-яё]/i.test(inp.value)) return;
    const p = inp.selectionStart;
    inp.value = inp.value.replace(/[а-яё]/gi, ch => {
      const i = RU.indexOf(ch.toLowerCase());
      if (i < 0) return "";
      return ch === ch.toLowerCase() ? EN[i] : EN[i].toUpperCase();
    });
    inp.setSelectionRange(p, p);
    $("#layoutTip").classList.remove("hidden");
  };
  let hints = 0;
  $("#hintBtn").onclick = () => {
    hints++;
    if (hints===1){
      // 1st hint: first letter + length
      $("#blank").textContent = target.w[0] + "_".repeat(target.w.length-1);
      inp.placeholder = `начинается на «${target.w[0]}», ${target.w.length} букв`;
    } else {
      // 2nd hint: scrambled letters to tap
      const L = $("#letters"); L.classList.remove("hidden");
      L.innerHTML = shuffle(target.w.toLowerCase().split("")).map(c=>`<button class="tile">${esc(c)}</button>`).join("");
      L.querySelectorAll(".tile").forEach(b=>b.onclick=()=>{ inp.value += b.textContent; b.classList.add("used"); inp.focus(); });
      $("#hintBtn").remove();
    }
    inp.focus();
  };
  document.querySelectorAll("#ltkeys [data-c]").forEach(b=>b.onclick=()=>{
    const p = inp.selectionStart; inp.value = inp.value.slice(0,p)+b.dataset.c+inp.value.slice(inp.selectionEnd); inp.focus(); inp.setSelectionRange(p+1,p+1);
  });
  const check = (skip) => {
    const v = skip ? "" : inp.value.trim();
    let res = "bad";
    if (norm(v)===norm(target.w)) res = "ok";
    else if (v && plain(v)===plain(target.w)) res = "meh";
    inp.disabled = true; ["#checkBtn","#skipBtn","#ltkeys","#hintBtn","#letters"].forEach(q=>{const e=$(q); if(e) e.remove()});
    say(s.lt);
    grade(s, res, "впиши «"+target.w+"»", v||"(не знаю)", hints && res!=="bad" ? hints : 0);
  };
  $("#checkBtn").onclick = ()=>check(false);
  $("#skipBtn").onclick = ()=>check(true);
  // Enter = "Проверить". preventDefault so the same keystroke can't also press "Дальше" once focus moves there.
  inp.onkeydown = e => { if (e.key !== "Enter") return; e.preventDefault(); if (!e.repeat && !inp.disabled && inp.value.trim()) check(false); };
}
