"""Local check of the voice server without the cloud: TTS_STORE=memory, Flask test client.
  cd tts && TTS_STORE=memory venv/bin/python tools/test_local.py   → writes /tmp/ltq-tts-test/*.mp3"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("TTS_STORE", "memory")
from flask import Flask, request
import engine
app = Flask(__name__)
app.add_url_rule("/<path:p>", "x", lambda p: engine.handle(request), methods=["GET", "POST", "OPTIONS"])
c = app.test_client()
out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/ltq-tts-test"; os.makedirs(out, exist_ok=True)
fails = 0
def check(name, ok):
    global fails; fails += not ok; print(("ok  " if ok else "FAIL") + " " + name)
for i, q in enumerate(["lagamine", "Bet lagamine ne jos daiktai!", "Ana Vilniuje", "Traukinys išvyksta 15:00."]):
    t = time.perf_counter(); r = c.get("/translate_tts", query_string={"ie": "UTF-8", "tl": "lt", "client": "tw-ob", "q": q, "v": "ingute"}); dt = time.perf_counter() - t
    check(f"{q!r} {r.status_code} {r.content_type} {len(r.data)} B {dt:.2f}s", r.status_code == 200 and r.content_type == "audio/mpeg" and len(r.data) > 1000 and r.data[:3] in (b"ID3", b"\xff\xfb", b"\xff\xf3") or r.data[:1] == b"\xff")
    open(f"{out}/{i}.mp3", "wb").write(r.data)
t = time.perf_counter(); r = c.get("/translate_tts", query_string={"tl": "lt", "q": "  bet LAGAMINE ne jos   daiktai! "}); dt = time.perf_counter() - t
check(f"cache hit (case/spaces) {dt*1000:.0f} ms", r.status_code == 200 and dt < 0.05 and "immutable" in r.headers["Cache-Control"] and r.headers["Access-Control-Allow-Origin"] == "*")
check("tl=en → 400", c.get("/translate_tts", query_string={"tl": "en", "q": "hi"}).status_code == 400)
r1 = c.get("/translate_tts", query_string={"tl": "lt", "q": "Labas rytas", "v": "ingute"}); r2 = c.get("/translate_tts", query_string={"tl": "lt", "q": "Labas rytas", "v": "ingute-x2"})
check(f"ingute-x2 longer than ingute: {len(r2.data)} > {len(r1.data)} B", r2.status_code == 200 and len(r2.data) > len(r1.data) * 1.25)
check("versioned name ingute-x2.r2 → 200", c.get("/translate_tts", query_string={"tl": "lt", "q": "Labas", "v": "ingute-x2.r2"}).status_code == 200)
import synth_reginute as sr
S = engine._load("ingute-x2"); pp = S.fragmentai(sr.valyk_teksta("– O ką man reikia daryti? – klausia Ana."))
ps = [round(S._pauze(pp, i), 2) for i, (f, z) in enumerate(pp) if z]
check(f"dialogue dash pauses (start 0, «? –» short, end slow): {ps}", ps == [0.0, 0.25, 0.0, 0.9])
import numpy as np
z = np.zeros(int(22050 * 0.4), np.float32); tone = (0.3 * np.sin(np.arange(22050 // 2) / 5)).astype(np.float32)
sh = engine.shrink_gaps(np.concatenate([tone, z, tone]), 22050, 2.0)
check(f"shrink_gaps: inner 400 ms silence → ~200 ms ({(len(sh) - len(tone) * 2) / 22.05:.0f} ms)", abs((len(sh) - len(tone) * 2) / 22.05 - 200) < 30)
check("shrink_gaps: ×1 → untouched", len(engine.shrink_gaps(np.concatenate([tone, z, tone]), 22050, 1.0)) == len(tone) * 2 + len(z))
check("v=reginute → 400", c.get("/translate_tts", query_string={"tl": "lt", "q": "labas", "v": "reginute"}).status_code == 400)
check("empty → 400", c.get("/translate_tts", query_string={"tl": "lt", "q": " "}).status_code == 400)
check("only punctuation → 400", c.get("/translate_tts", query_string={"tl": "lt", "q": "?!"}).status_code == 400)
check("221 chars → 400", c.get("/translate_tts", query_string={"tl": "lt", "q": "a" * 221}).status_code == 400)
check("POST → 405", c.post("/translate_tts").status_code == 405)
check("OPTIONS → 204", c.open("/translate_tts", method="OPTIONS").status_code == 204)
print("FAILS:", fails); sys.exit(1 if fails else 0)
