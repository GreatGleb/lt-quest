// LT Quest — admin bulk import, export / import of progress

// ---------- admin: bulk import / update ----------
function parseLessonList(text){
  const t = text.trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim();
  const d = JSON.parse(t);
  const list = Array.isArray(d) ? d : Array.isArray(d.lessons) ? d.lessons : Array.isArray(d.packs) ? d.packs : (d && d.sentences ? [d] : null);
  if (!list) throw new Error(I18N.t("extras.admin.nashelFayleSpisokUrokov"));
  const ok = list.map(p => normPack(p, {course: CURRENT_COURSE})).filter(p=>p && Array.isArray(p.sentences) && p.sentences.length);   // Я2: old files (lt/ru) too
  if (!ok.length) throw new Error(I18N.t("extras.admin.fayleNetUrokovSentences"));
  return ok;
}
$("#adminFile").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  const box = $("#adminPreview");
  try {
    const list = parseLessonList(await f.text());
    const findEx = p => (p.id && lessons.find(l=>l.id===p.id)) || lessons.find(l=>l.pack===p.pack);
    const items = list.map(p=>({p, ex:findEx(p)}));
    const upd = items.filter(x=>x.ex).length;
    box.innerHTML = t("extras.admin.urokovObnovyatsyaNovyh", {name: esc(f.name), length: items.length, upd, length2: items.length-upd, join: items.map(x=>t("extras.admin.predl", {pack: esc(x.p.pack||"?"), length: x.p.sentences.length, ex: x.ex?t("extras.admin.obnovitsyaDostupTotZhe"):t("extras.admin.novyy", {newAccess: newAccess(x.p)})})).join(""), length3: items.length - upd ? t("extras.admin.novyeUrokiSrazuOpublikovat") : ""});
    const pub = $("#adminPublish");
    // the «➕ новый · 🔒 личный / 🌐 общий» notes follow the checkbox
    if (pub) pub.onchange = () => box.querySelectorAll(".pk .muted").forEach((m, k) => {
      const x = items[k]; if (!x.ex) m.textContent = t("extras.admin.predlNovyy", {length: x.p.sentences.length, newAccess: newAccess(x.p, pub.checked)}); });
    $("#adminGo").onclick = () => adminImport(list, !!(pub && pub.checked));
  } catch(err){ box.innerHTML = `<div class="muted">⚠️ ${esc(err.message)}</div>`; }
  e.target.value = "";
};
// a NEW lesson of the admin import is 🔒 private like any other new lesson, unless «🌐 сразу опубликовать» is ticked
// or the lesson itself says "private": false (an existing one keeps its access; gas/Code.gs adminImport_)
const newAccess = (p, publish) => p.private === true ? t("extras.admin.lichnyy") : p.private === false || publish ? t("extras.admin.obschiy") : t("extras.admin.lichnyy");
async function adminImport(list, publishNew){
  const btn = $("#adminGo"), msg = $("#adminMsg");
  btn.disabled = true;
  const total = {added:[], updated:[], unchanged:[], errors:[]};
  for (let i = 0; i < list.length; i += 5){
    msg.textContent = `⏳ ${i}/${list.length}…`;
    const part = list.slice(i, i+5);
    try {
      const r = await call("admin-import", {lessons: part, publishNew}, 60000);   // bulk write: allow longer than 15 s
      ["added","updated","unchanged","errors"].forEach(k=>total[k].push(...(r[k]||[])));
    } catch(e){ part.forEach(p=>total.errors.push({pack:p.pack, error:e.message})); }
  }
  try { lessons = (await call("lessons")).lessons || lessons; } catch(e){}
  Object.keys(lessonCache).forEach(k=>delete lessonCache[k]);
  $("#adminPreview").innerHTML = t("extras.admin.gotovoObnovlenoDobavlenoBez", {length: total.updated.length, length2: total.added.length, length3: total.unchanged.length, length4: total.errors.length?t("extras.admin.oshibok", {length: total.errors.length}):"", length5: total.errors.length?`<div class="muted" style="margin-top:8px;font-size:14px">${total.errors.map(x=>`⚠️ ${esc(x.pack)}: ${esc(serverMsg(x))}`).join("<br>")}</div>`:""});
}

// ---------- export / import ----------
$("#exportBtn").onclick = () => {
  const data = { ltQuestBackup: 1, exportedAt: new Date().toISOString(),
    packs: lessons.filter(l=>l.sentences && l.id!=="starter"), progress: {...progress, xp} };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:"application/json"}));
  a.download = `lt-quest-backup-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
};
async function importData(d){
  toast(t("extras.admin.perenoshu"));
  let added = 0;
  for (const p of (d.packs||[])) { try { await addLesson(normPack(p, {course: CURRENT_COURSE})); added++; } catch(e){} }   // Я2: a backup file of the old format (lt/ru) too
  if (d.progress){
    progress = {...emptyProgress(), ...normProgress(d.progress)}; xp = progress.xp||0; $("#xp").textContent = xp;
    if (d.srs) SRS.take(d.srs);                  // a guest's review cards (js/auth.js); a backup file has none
    SRS.seed(progress, lostPhrases());                          // phrases without a card get one
    await saveProgress({replace: true});          // as in the file, not merged with what the server has (js/merge.js)
  }
  toast(t("extras.admin.perenesenoUrokovIgrXp", {added, length: progress.sessions.length, xp}));
  renderHome();
}
$("#importInput").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d.ltQuestBackup) throw new Error(t("extras.admin.etoFaylEksportaLt"));
    const pr = d.progress || {sessions:[]};
    if (confirm(t("extras.admin.importirovatUrokovProgressIgr", {length: (d.packs||[]).length, length2: (pr.sessions||[]).length, xp: pr.xp||0})))
      await importData(d);
  } catch(err){ toast(t("extras.admin.importUdalsya", {message: esc(err.message)})); }
  e.target.value = "";
};
