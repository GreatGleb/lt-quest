// LT Quest — «🎬 Видео → уроки» in the admin's profile: a YouTube link goes into the queue (server/routes/yt.js), the admin's laptop
// (server/tools/yt/worker.py) makes a 🔒 private chapter of it, here it is checked and published. Only for the admin.
const YTQ = {jobs: null, worker: null, timer: 0, key: "", busy: false};
const YTQ_STEPS = ["start", "download", "asr", "text", "cuts", "lessons", "upload", "mem", "limit"];
const ytqWatch = (vid, at) => `https://www.youtube.com/watch?v=${encodeURIComponent(vid)}${at ? "&t=" + Math.floor(at) + "s" : ""}`;
const ytqTime = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const ytqVisible = () => { const c = $("#ytqCard"); return !!c && !!c.offsetParent && document.visibilityState === "visible"; };

function ytqState(j){
  if (j.status === "done") return t("extras.ytq.done");
  if (j.status === "error") return t("extras.ytq.error", {msg: esc(j.msg)});
  const st = YTQ_STEPS.includes(j.step) ? t("extras.ytq.step." + j.step) : j.status === "queued" ? t("extras.ytq.queued") : t("extras.ytq.step.start");
  return st + (j.status === "working" && j.pct ? ` ${Number(j.pct)}%` : "");
}
function ytqWorkerLine(){
  const w = YTQ.worker;
  if (!w) return t("extras.ytq.noLaptop");
  const min = w.seen ? Math.floor((Date.now() - Date.parse(w.seen)) / 60000) : -1;
  // the laptop says «I am here» about every 5 minutes; while it works on a video it changes the job instead
  const act = (YTQ.jobs || []).some(j => j.status === "working" && Date.now() - Date.parse(j.updated) < 10 * 60000);
  return min < 0 ? t("extras.ytq.neverSeen") : act || min < 10 ? t("extras.ytq.online") : t("extras.ytq.offline", {when: esc(fmtDate(new Date(w.seen)) + " " + fmtTime(new Date(w.seen), {hour: "2-digit", minute: "2-digit"}))});
}
function ytqRow(j){
  const priv = j.lessons.some(id => { const l = lessons.find(x => x.id === id); return !l || l.access === "private"; });
  const known = j.course === CURRENT_COURSE;                     // the list of lessons of another course is not loaded here
  const btn = (act, text) => `<button class="btn ghost small ytq-b" data-act="${act}" data-id="${esc(j.id)}">${text}</button>`;
  const D = j.doubts || [];
  return `<div class="ytq-job"><div><b>${LANGS[j.course] ? LANGS[j.course].flag : ""} ${esc(j.title || j.vid)}</b></div>
    <div class="muted ytq-st">${ytqState(j)}${j.status === "done" ? " · " + (known && !priv ? t("extras.ytq.public") : known ? t("extras.ytq.private") : "") : ""}</div>
    ${j.status === "done" && D.length ? `<details class="ytq-d"><summary>${t("extras.ytq.doubts", {n: D.length})}</summary>${D.map(d =>
      `<div><a href="${ytqWatch(j.vid, d.at)}" target="_blank" rel="noopener">${ytqTime(d.at)}</a> ${d.tg ? `<b>${esc(d.tg)}</b> — ` : ""}${esc(d.why)}</div>`).join("")}</details>` : ""}
    <div class="ytq-btns">${j.status === "done" && (!known || priv) ? btn("publish", t("extras.ytq.publish")) : ""}${j.status === "error" ? btn("retry", t("extras.ytq.retry")) : ""}
      <a class="btn ghost small" href="${ytqWatch(j.vid)}" target="_blank" rel="noopener">YouTube</a>${btn("remove", t("extras.ytq.remove"))}</div></div>`;
}
function ytqDraw(){
  const c = $("#ytqCard"); if (!c || c.classList.contains("hidden")) return;
  if (!c.querySelector("#ytqLink")){
    const cs = courseList();
    c.innerHTML = `<div class="task">${t("extras.ytq.title")}</div><p class="muted" style="font-size:14px;margin-top:0">${t("extras.ytq.about")}</p>
      <input type="text" id="ytqLink" inputmode="url" autocomplete="off" placeholder="https://www.youtube.com/watch?v=…" aria-label="${esc(t("extras.ytq.link"))}">
      <div class="ytq-btns"><select id="ytqCourse" aria-label="${esc(t("extras.ytq.lang"))}">${cs.map(x => `<option value="${x.code}"${x.code === CURRENT_COURSE ? " selected" : ""}>${x.flag} ${esc(x.name)}</option>`).join("")}</select>
        <button class="btn small" id="ytqAdd">${t("extras.ytq.add")}</button></div>
      <div id="ytqMsg" class="muted" role="status"></div><div id="ytqList"></div>
      <div class="muted ytq-lap"><span id="ytqLap"></span> <button class="btn ghost small" id="ytqKey">${t("extras.ytq.connect")}</button></div><div id="ytqKeyBox"></div>`;
    $("#ytqAdd").onclick = () => ytqDo(async () => {
      const r = await call("yt-add", {link: $("#ytqLink").value.trim(), course: $("#ytqCourse").value}); $("#ytqLink").value = "";
      return r && t("extras.ytq.added"); });
    $("#ytqLink").onkeydown = e => { if (e.key === "Enter") $("#ytqAdd").click(); };
    $("#ytqKey").onclick = () => { if (YTQ.worker && !confirm(t("extras.ytq.newKey"))) return;
      ytqDo(async () => { YTQ.key = (await call("yt-key")).key; return ""; }); };
    $("#ytqList").onclick = e => { const b = e.target.closest("[data-act]"); if (b) ytqAct(b.dataset.act, b.dataset.id); };
  }
  const open = new Set([...c.querySelectorAll("details[open]")].map(d => d.closest(".ytq-job").dataset.id));
  $("#ytqList").innerHTML = YTQ.jobs ? YTQ.jobs.map(ytqRow).join("") : "";
  c.querySelectorAll(".ytq-job").forEach((el, i) => { el.dataset.id = YTQ.jobs[i].id; if (open.has(el.dataset.id)) { const d = el.querySelector("details"); if (d) d.open = true; } });
  $("#ytqLap").textContent = YTQ.jobs ? ytqWorkerLine() : "";
  $("#ytqKeyBox").innerHTML = YTQ.key ? `<div class="note">${t("extras.ytq.keyText")}<br><code class="ytq-key">${esc(YTQ.key)}</code></div>` : "";
}
async function ytqLoad(){
  const r = await call("yt-jobs"); const was = YTQ.jobs;
  YTQ.jobs = r.jobs || []; YTQ.worker = r.worker;
  // a chapter has just arrived → it is in the list of lessons without a reload
  if (was && YTQ.jobs.some(j => j.status === "done" && was.some(w => w.id === j.id && w.status !== "done"))) await ytqLessons();
  ytqDraw();
}
async function ytqLessons(){ try { lessons = (await call("lessons")).lessons || lessons; Object.keys(lessonCache).forEach(k => delete lessonCache[k]); } catch(e){} }
async function ytqDo(fn){
  if (YTQ.busy) return; YTQ.busy = true;
  const msg = $("#ytqMsg"); msg.textContent = "⏳"; document.querySelectorAll("#ytqCard button").forEach(b => b.disabled = true);
  try { const m = await fn(); await ytqLoad(); msg.textContent = m || ""; }
  catch(e){ msg.textContent = "⚠️ " + e.message; }
  finally { YTQ.busy = false; document.querySelectorAll("#ytqCard button").forEach(b => b.disabled = false); }
}
function ytqAct(act, id){
  const j = YTQ.jobs.find(x => x.id === id); if (!j) return;
  if (act === "remove" && !confirm(t(j.status === "done" ? "extras.ytq.removeDone" : "extras.ytq.removeAsk"))) return;
  if (act === "publish" && !confirm(t("extras.ytq.publishAsk", {n: (j.doubts || []).length}))) return;
  ytqDo(async () => {
    if (act !== "publish") { await call("yt-" + act, {id}); return ""; }
    const r = await call("lessons-access", {ids: j.lessons, action: "publish", course: j.course}, 60000); await ytqLessons();
    return r.errors && r.errors.length ? "⚠️ " + serverMsg(r.errors[0]) : t("extras.ytq.published");
  });
}
function renderYtq(){                      // from renderProfile (js/home.js)
  const on = !!(CLOUD && ADMIN), c = $("#ytqCard"); c.classList.toggle("hidden", !on);
  if (!on){ clearInterval(YTQ.timer); YTQ.timer = 0; YTQ.jobs = null; YTQ.worker = null; YTQ.key = ""; c.innerHTML = ""; return; }
  ytqDraw();
  const tick = () => { if (ytqVisible() && !YTQ.busy) ytqLoad().catch(() => {}); };
  if (!YTQ.timer) YTQ.timer = setInterval(tick, 20000);
  setTimeout(tick, 0);
}
onUiLang(() => { const c = $("#ytqCard"); if (c) c.innerHTML = ""; ytqDraw(); });
