// LT Quest — admin bulk import, export / import of progress

// ---------- admin: bulk import / update ----------
function parseLessonList(text){
  const t = text.trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim();
  const d = JSON.parse(t);
  const list = Array.isArray(d) ? d : Array.isArray(d.lessons) ? d.lessons : Array.isArray(d.packs) ? d.packs : (d && d.sentences ? [d] : null);
  if (!list) throw new Error("не нашёл в файле список уроков");
  const ok = list.filter(p=>p && Array.isArray(p.sentences) && p.sentences.length);
  if (!ok.length) throw new Error("в файле нет уроков с sentences");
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
    box.innerHTML = `<div><b>${esc(f.name)}</b>: уроков ${items.length} · 🔄 обновятся ${upd} · ➕ новых ${items.length-upd}</div>
      <div class="packlist" style="max-height:320px;overflow:auto;margin:10px 0">${items.map(x=>`<div class="pk"><div><b>${esc(x.p.pack||"?")}</b><br>
        <span class="muted" style="font-size:13px">${x.p.sentences.length} предл. · ${x.ex?"🔄 обновится":"➕ новый"}</span></div></div>`).join("")}</div>
      <div class="row"><button class="btn" id="adminGo">⬆ Импортировать ${items.length}</button><span class="muted" id="adminMsg"></span></div>`;
    $("#adminGo").onclick = () => adminImport(list);
  } catch(err){ box.innerHTML = `<div class="muted">⚠️ ${esc(err.message)}</div>`; }
  e.target.value = "";
};
async function adminImport(list){
  const btn = $("#adminGo"), msg = $("#adminMsg");
  btn.disabled = true;
  const total = {added:[], updated:[], unchanged:[], errors:[]};
  for (let i = 0; i < list.length; i += 5){
    msg.textContent = `⏳ ${i}/${list.length}…`;
    const part = list.slice(i, i+5);
    try {
      const r = await call("admin-import", {lessons: part}, 60000);   // bulk write: allow longer than 15 s
      ["added","updated","unchanged","errors"].forEach(k=>total[k].push(...(r[k]||[])));
    } catch(e){ part.forEach(p=>total.errors.push({pack:p.pack, error:e.message})); }
  }
  try { lessons = (await call("lessons")).lessons || lessons; } catch(e){}
  Object.keys(lessonCache).forEach(k=>delete lessonCache[k]);
  $("#adminPreview").innerHTML = `<div class="note">✅ Готово: 🔄 обновлено ${total.updated.length} · ➕ добавлено ${total.added.length} · без изменений ${total.unchanged.length}${total.errors.length?` · ⚠️ ошибок ${total.errors.length}`:""}</div>
    ${total.errors.length?`<div class="muted" style="margin-top:8px;font-size:14px">${total.errors.map(x=>`⚠️ ${esc(x.pack)}: ${esc(x.error)}`).join("<br>")}</div>`:""}`;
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
  banner("⏳ Переношу…");
  let added = 0;
  for (const p of (d.packs||[])) { try { await addLesson(p); added++; } catch(e){} }
  if (d.progress){
    progress = {...emptyProgress(), ...d.progress}; xp = progress.xp||0; $("#xp").textContent = xp;
    await saveProgress();
  }
  banner(`✅ Перенесено: ${added} уроков, ${progress.sessions.length} игр, ${xp} XP`);
  renderHome();
}
$("#importInput").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d.ltQuestBackup) throw new Error("это не файл экспорта LT Quest");
    const pr = d.progress || {sessions:[]};
    if (confirm(`Импортировать ${(d.packs||[]).length} уроков и прогресс (${(pr.sessions||[]).length} игр, ${pr.xp||0} XP)? Твой текущий прогресс будет заменён.`))
      await importData(d);
  } catch(err){ banner("⚠️ Импорт не удался: "+esc(err.message)); }
  e.target.value = "";
};
