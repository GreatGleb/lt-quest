// LT Quest — lessons made of memes: the picture sits over the step, its text (translated) is read and drilled under it.
//
// Data: a sentence may carry meme: "<name>" → content/memes/<course>/<name>.webp, its text in the language that is learnt
// (tools/mkmemes.py). Neighbours with the same name are one meme.
// That text is the answer of an exercise → before the answer the picture without a text is shown (content/memes/blank/), then the full one.
// Reading: every meme is a page of its own ({type: "read", page: k}, js/play.js lessonPlan): the picture on half the screen, its
// phrases under it. Every exercise, the warm-up and the review of such a phrase show its picture too (the sentence has it).
// A tap on the picture opens it on the whole screen (#memeSheet).
const memeSrc = (s, blank) => s && typeof s.meme === "string" && /^[\w-]+$/.test(s.meme) ? `content/memes/${blank ? "blank" : CURRENT_COURSE}/${s.meme}.webp` : "";
/** the exercise hides the phrase now; 🔗 shows it itself */
const memeHides = step => !!EXERCISE[step.type] && step.type !== "match" && !stepDone();
const hasMeme = l => !!l && (l.sentences || []).some(memeSrc);
/** the phrases of a lesson by pages: [[s, s], [s], …]; no pictures → null (the whole story is one page) */
function memePages(sents){
  if (!sents.some(memeSrc)) return null;
  const out = [];
  sents.forEach((s, i) => { if (i && s.meme === sents[i - 1].meme) out[out.length - 1].push(s); else out.push([s]); });
  return out;
}
/** the phrases of a 📖 step: its page, else the whole lesson */
const readSents = (step, pack) => (step.page != null && (memePages(pack.sentences) || [])[step.page]) || pack.sentences;

// called by next() (js/play.js) after vidStep and before the card is measured
function memeStep(step){
  const read = !!step && step.type === "read", src = !step ? "" : memeSrc(read ? (step.page != null ? readSents(step, G.pack)[0] : null) : step.s, memeHides(step));
  const box = $("#memeBox"), img = $("#memeImg");
  box.classList.toggle("hidden", !src);
  box.style.height = "";
  document.body.classList.toggle("meme-on", !!src);          // css: the picture is instead of the emoji scene
  if (!src) return;
  if (img.getAttribute("src") !== src) img.src = src;
  if (read){ document.body.classList.add("vid-read"); $(".stage-card").tabIndex = -1; }   // the text scrolls in its card, as with a video
  const nx = G.queue.slice(G.pos + 1).map(q => memeSrc(q.type === "read" ? readSents(q, G.pack)[0] : q.s)).find(x => x && x !== src);
  if (nx) new Image().src = nx;                               // the next picture ahead
  if (memeHides(step)) new Image().src = memeSrc(step.s);     // … and this one with its text, for the answer
}
/** answered (js/play.js showFeedback): the picture with its text */
function memeShow(s){ if (memeSrc(s) && !$("#memeBox").classList.contains("hidden")) $("#memeImg").src = memeSrc(s); }
// an exercise: the picture takes what the tallest card leaves, from 27% to 50% of the screen (js/play.js applyStageHeight)
function memeFit(){
  const box = $("#memeBox");
  if (box.classList.contains("hidden") || document.body.classList.contains("vid-read")) return;
  const free = stageRoom() + box.offsetHeight - (G.fitH || 0);
  box.style.height = Math.round(Math.min(innerHeight * .5, Math.max(innerHeight * .27, free))) + "px";
}
function memeLeave(){ memeStep(null); memeClose(); }
function memeClose(){
  if ($("#memeSheet").classList.contains("hidden")) return;
  $("#memeSheet").classList.add("hidden"); $("#memeBox").focus({preventScroll: true});
}
$("#memeBox").onclick = () => { $("#memeBig").src = $("#memeImg").src; $("#memeSheet").classList.remove("hidden"); $("#memeSheet").focus(); };
$("#memeSheet").onclick = memeClose;
$("#memeSheet").addEventListener("keydown", e => { if (["Escape", "Enter", " "].includes(e.key)){ e.preventDefault(); e.stopPropagation(); memeClose(); } });
