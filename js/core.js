// LT Quest — core: starter lesson, storage, helpers, global state, server calls, saving progress

// ---------- starter pack ----------
const STARTER = {
  pack: "☕ Café Quest #1 (демо)",
  level: "A1",
  sentences: [
    {lt:"Sveiki!",ru:"Здравствуйте!",scene:"cafe",emoji:["🙋‍♂️","👋","🧑‍🍳"],words:{"Sveiki":"здравствуйте (вежл./мн.ч.)"}},
    {lt:"Norėčiau kavos.",ru:"Я бы хотел кофе.",scene:"cafe",emoji:["🙋‍♂️","☕"],words:{"Norėčiau":"я бы хотел","kavos":"кофе — род. п. (kava)"},note:"После norėčiau ставим родительный падеж: kava → kavos."},
    {lt:"Norėčiau arbatos.",ru:"Я бы хотел чай.",scene:"cafe",emoji:["🙋‍♂️","🍵"],words:{"Norėčiau":"я бы хотел","arbatos":"чай — род. п. (arbata)"}},
    {lt:"Ką rekomenduojate?",ru:"Что рекомендуете?",scene:"cafe",emoji:["🤔","📋","🧑‍🍳"],words:{"Ką":"что (вин. п.)","rekomenduojate":"рекомендуете"}},
    {lt:"Kiek kainuoja?",ru:"Сколько стоит?",scene:"cafe",emoji:["🙋‍♂️","💶","❓"],words:{"Kiek":"сколько","kainuoja":"стоит"}},
    {lt:"Ar turite meniu?",ru:"У вас есть меню?",scene:"cafe",emoji:["🙋‍♂️","📖","🧑‍🍳"],words:{"Ar":"частица вопроса (ли)","turite":"имеете (вы)","meniu":"меню"},note:"Ar в начале превращает фразу в вопрос «да/нет»."},
    {lt:"Sąskaitą, prašau.",ru:"Счёт, пожалуйста.",scene:"cafe",emoji:["🙋‍♂️","🧾","✍️"],words:{"Sąskaitą":"счёт — вин. п. (sąskaita)","prašau":"пожалуйста"}},
    {lt:"Norėčiau sriubos.",ru:"Я бы хотел суп.",scene:"cafe",emoji:["🙋‍♂️","🍲"],words:{"Norėčiau":"я бы хотел","sriubos":"суп — род. п. (sriuba)"}},
    {lt:"Norėčiau vištienos su ryžiais.",ru:"Я бы хотел курицу с рисом.",scene:"cafe",emoji:["🙋‍♂️","🍗","🍚"],words:{"Norėčiau":"я бы хотел","vištienos":"курятины — род. п.","su":"с","ryžiais":"рисом — твор. п. мн.ч. (ryžiai)"},note:"su + творительный: su ryžiais = с рисом."},
    {lt:"Be svogūnų, prašau.",ru:"Без лука, пожалуйста.",scene:"cafe",emoji:["🙅‍♂️","🧅"],words:{"Be":"без (+ род. п.)","svogūnų":"лука — род. п. мн.ч.","prašau":"пожалуйста"}}
  ]
};

// ---------- storage (best-effort) ----------
const store = {
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
};
const $ = s => document.querySelector(s);
STARTER.id = "starter"; STARTER.author = "LT Quest";

// ---------- helpers ----------
const shuffle = a => { a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]} return a };
const tokens = s => s.split(/\s+/).map(w=>w.replace(/^[„"«(]+|[.,!?;:…"»“)]+$/g,"")).filter(Boolean);
const norm = s => s.toLowerCase().replace(/[.,!?;:…„"«»“()\-]/g,"").replace(/\s+/g," ").trim();
const plain = s => norm(s).normalize("NFD").replace(/[̀-ͯ]/g,"");
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function glossFor(s, w){
  const g = s.words||{};
  if (g[w]) return g[w];
  const k = Object.keys(g).find(k=>k.toLowerCase()===w.toLowerCase());
  return k ? g[k] : null;
}
// Same estimate as assessLevel_ in gas/Code.gs (server is authoritative in cloud mode).
function assessLevel(sentences){
  const SUB = "kad kuris kuri kurie kurios kurį kurią kurio kuriame nes jeigu jei kai nors todėl kadangi tačiau lyg kol".split(" ");
  let words=0, letters=0, long=0, sub=0, commas=0;
  sentences.forEach(s=>{
    const w = s.lt.split(/\s+/).map(x=>x.replace(/[^\p{L}]/gu,"")).filter(Boolean);
    words += w.length; letters += w.reduce((a,x)=>a+x.length,0);
    if (w.length>7) long++;
    if (w.some(x=>SUB.includes(x.toLowerCase()))) sub++;
    commas += (s.lt.match(/,/g)||[]).length;
  });
  const n = sentences.length||1, W = words/n, L = letters/Math.max(words,1);
  const score = 0.45*(W-3) + 0.5*(L-5.5) + 2*(long/n) + 2*(sub/n) + 0.6*(commas/n);
  return { level: score<1?"A1":score<2.5?"A2":score<6.5?"B1":"B2", score: Math.round(score*100)/100 };
}
const sentKey = l => (l.sentences||[]).map(s=>s.lt.toLowerCase()).sort().join("|");
const lessonEmoji = l => l.emoji || (((l.sentences||[])[0]||{}).emoji||[])[0] || "📘";
const lessonCount = l => l.count != null ? l.count : (l.sentences||[]).length;
const levelBadge = lv => `<span class="lv lv-${esc(lv||"")}">${esc(lv||"?")}</span>`;
function banner(html){ const b=$("#banner"); b.innerHTML=html; b.classList.toggle("hidden",!html); }

// ---------- state ----------
let AUTH = store.get("ltq_auth", null);       // {token, nick}
let CLOUD = false;                            // logged in to the shared Google Sheet
let ADMIN = false;                            // server says this account may bulk-import lessons
let lessons = [];                             // cloud: index (no sentences); guest: full lessons
const lessonCache = {};
let lastInput = "";
const emptyProgress = () => ({ xp:0, sentences:{}, sessions:[], packs:{} });
let progress = emptyProgress();
let xp = 0;
let saveChain = Promise.resolve();
// Unfinished attempts: {v:2, packs:{lessonKey: pack}, attempts:[compact attempt…]} — up to 3 per lesson
let AT = {v:2, packs:{}, attempts:[]};
let G = null;

// ---------- server ----------
const REQ_TIMEOUT = 15000, LOADER_DELAY = 300;
// connection problems / timeouts are marked .net — the UI offers a retry for them
const netError = m => Object.assign(new Error(m), {net:true});
async function call(path, body, timeout = REQ_TIMEOUT){
  const ctl = new AbortController(), timer = setTimeout(()=>ctl.abort(), timeout);
  let r, j;
  try {
    try {
      r = await fetch(CLOUD_URL, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, signal: ctl.signal,
        body: JSON.stringify({path, token: AUTH && AUTH.token, body: body || {}})});
    } catch(e){ throw netError(e.name === "AbortError" ? "сервер не ответил за 15 секунд" : "нет связи с сервером — проверь интернет"); }
    try { j = await r.json(); }
    catch(e){ throw netError(e.name === "AbortError" ? "сервер не ответил за 15 секунд" : "сервер ответил непонятно — попробуй ещё раз"); }
  } finally { clearTimeout(timer); }
  if (j.error === "auth"){ AUTH = null; CLOUD = false; store.set("ltq_auth", null); throw new Error("нужно войти заново"); }
  if (j.error) throw new Error(j.error);
  return j;
}

// Runs fn() — a Google Sheets request — and shows its state inside `box` only (never over the whole page):
// a spinner if it takes longer than 300 ms; on a connection error / 15 s timeout a message with a retry button.
// wait=true (loading): the promise waits until a retry succeeds. wait=false (background save): it rejects,
// but the retry button keeps working. Other errors (wrong password etc.) clear the box and reject as before.
function withLoader(box, text, fn, {fail = "Не удалось загрузить, попробуй ещё раз", wait = true, okText = ""} = {}){
  return new Promise((resolve, reject) => {
    let settled = false;
    const run = () => {
      if (!box) return Promise.resolve().then(fn).then(v=>{ settled = true; resolve(v); }, reject);
      // small boxes (corner of the lesson card, inside a lesson line) = just a small spinner, its text in the tooltip
      const mini = box.classList.contains("ld-mini"), small = mini || box.classList.contains("ld-inline");
      const t = setTimeout(()=>{ box.innerHTML = small ? `<span class="ld" title="${esc(text)}"><i class="spin"></i></span>`
                                                     : `<span class="ld"><i class="spin"></i>${esc(text)}</span>`; }, LOADER_DELAY);
      return Promise.resolve().then(fn).then(v=>{
        clearTimeout(t); box.innerHTML = okText ? `<span class="ld ok">${esc(okText)}</span>` : "";
        if (!settled){ settled = true; resolve(v); }
      }, e=>{
        clearTimeout(t);
        if (!e.net){ box.innerHTML = ""; if (!settled){ settled = true; reject(e); } return; }
        box.innerHTML = small ? `<button class="ld-retry ld-err-chip" title="${esc(fail)}">⚠️ ${esc(mini ? "не сохранилось" : fail)} ↻</button>`
                              : `<span class="ld err">⚠️ ${esc(fail)}</span> <button class="btn ghost small ld-retry">↻ Повторить</button>`;
        box.querySelector(".ld-retry").onclick = run;
        if (!wait && !settled){ settled = true; reject(e); }
      });
    };
    run();
  });
}
// where a background save shows its state, for the screen that is open now:
// lesson → small spinner in the card corner; results → under the lesson time;
// home → in the line of that lesson in "⏸ Начатые уроки" (else a small pill at the bottom of the screen)
function saveBox(aid){
  const scr = document.body.dataset.screen;
  if (scr === "play") return $("#playSave");
  if (scr === "done") return $("#doneSave");
  return (aid && document.querySelector(`#resumeCard [data-save="${aid}"]`)) || $("#homeSave");
}

// ---------- saving ----------
// body.srs = SRS cards changed since the last save (sheet «SRS»); the server answers {srs: n} when it stored them.
// An older server ignores body.srs and doesn't answer srs → the cards stay pending and go with the next save.
const pushProgress = async () => {
  progress.xp = xp;
  const srs = typeof SRS !== "undefined" ? SRS.pending() : [];
  const r = await call("progress", srs.length ? {progress, srs} : {progress});
  if (srs.length && r && r.srs != null) SRS.savedCards(srs);
  return r;
};
function saveProgress(){
  progress.xp = xp;
  if (CLOUD) return withLoader(saveBox(), "сохраняю прогресс…", pushProgress, {fail:"Не удалось сохранить, попробуй ещё раз", wait:false})
    .catch(e=>{ if (!e.net) banner("⚠️ Прогресс не сохранился: "+esc(e.message)); });
  store.set("ltq_progress", progress);
  return Promise.resolve();
}
