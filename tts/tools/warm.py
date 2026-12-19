"""Pre-generates the voice for the site's own lessons (content/lt/*/builtin.js): every sentence, every glossed word and every
word of the text as a tap sends it — once, after a deploy or a change of data/ltq_kirciai_extra.tsv. Already made
sounds come back from the cache at once, so running it again is cheap.
  python3 tts/tools/warm.py [URL]      (default: TTS_OWN_URL from js/config.js)"""
import concurrent.futures as cf, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path
GAME = Path(__file__).resolve().parents[2]
VOICE = re.search(r'ttsOwn: "([^"]+)"', (GAME / "js/langs/lt.js").read_text(encoding="utf-8")).group(1)   # the variant the site asks for
url = sys.argv[1] if len(sys.argv) > 1 else re.search(r'const TTS_OWN_URL = "([^"]*)"', (GAME / "js/config.js").read_text(encoding="utf-8")).group(1)
EDGE = re.compile(r'^[„"«“(]+|[.,!;:…"»“”)]+$')                       # js/sound.js ttsText: one word goes bare
def tts_text(t):
    t = " ".join(t.split()); return t if " " in t else (EDGE.sub("", t) or t)
texts = {}
# the site's lessons: content/lt/<translation language>/builtin.js (the Lithuanian text is the same in each)
for line in (l for f in sorted((GAME / "content/lt").glob("*/builtin.js")) for l in f.read_text(encoding="utf-8").splitlines()):
    line = line.strip().rstrip(",")
    if not line.startswith('{"id"'): continue
    for s in json.loads(line).get("sentences", []):
        for t in [s["tg"], *s.get("words", {}), *re.findall(r"[^\s—–]+", s["tg"])]:   # tg = the course text (was "lt")
            t = tts_text(t)
            if any(ch.isalpha() for ch in t) and len(t) <= 200: texts.setdefault(t.lower(), t)
def get(t):
    q = urllib.parse.urlencode({"tl": "lt", "v": VOICE, "q": t})
    for attempt in range(3):
        try:
            t0 = time.perf_counter(); r = urllib.request.urlopen(url + "?" + q, timeout=90); n = len(r.read())
            return t, r.status, n, time.perf_counter() - t0
        except Exception as e:
            err = e; time.sleep(2)
    return t, repr(err), 0, 0
t0 = time.perf_counter(); bad = []; done = 0
with cf.ThreadPoolExecutor(3) as ex:
    for t, st, n, dt in ex.map(get, texts.values()):
        done += 1
        if st != 200: bad.append((t, st))
        if done % 50 == 0 or st != 200: print(f"{done}/{len(texts)} {st} {n} B {dt:.2f}s {t[:50]}", flush=True)
print(f"{VOICE}: done {len(texts)} texts in {time.perf_counter() - t0:.0f} s, errors: {len(bad)}"); sys.exit(1 if bad else 0)
