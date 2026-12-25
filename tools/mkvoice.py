"""Recorded voice of the chapter «🧳 Svetimas lagaminas» → voice/lt/lagaminas/*.mp3 + js/recvoice-list.js.
Source: ../tts-proto/samples/chatgpt/ (ChatGPT voice «Vale», 2026-12-25): whole lessons read as stories, cut into phrases;
words from lists (zodziai/, the better takes in zodziai-v2/). Loudness: one gain per lesson (the story keeps its own
dynamics), each word on its own. Prints every phrase / word of the chapter that has no recording (→ Google says it).
usage: python3 tools/mkvoice.py [SRC]      (run from game/)"""
import json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "../tts-proto/samples/chatgpt"); OUT = Path("voice/lt/lagaminas"); OUT.mkdir(parents=True, exist_ok=True)
STORY = {1: "urokas1-istorija", 2: "urokas2-v2", 3: "urokas3-v2"}; TARGET = -20.0      # dB, mean of the voiced part
EDGE = re.compile(r'^[„"«“(]+|[.,!;:…"»“”)]+$')                                         # js/sound.js ttsText
def word(t): return EDGE.sub("", t) or t
key = lambda t: " ".join(t.split()).lower()
les = [json.loads(l.strip().rstrip(",")) for l in open("content/lt/ru/builtin.js", encoding="utf-8") if l.startswith('{"id": "lq-lagaminas')]
def pcm(f): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-f", "s16le", "-ac", "1", "-ar", "48000", "-"], capture_output=True, check=True).stdout, np.int16) / 32768
def level(x):
    n = len(x) // 480; e = 10 * np.log10((x[:n * 480].reshape(n, 480) ** 2).mean(1) + 1e-10); return 10 * np.log10((10 ** (e[e > -45] / 10)).mean())
def write(f, gain, out):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(f), "-af", f"volume={gain:.2f}dB,alimiter=limit=0.89:level=false", "-ac", "1", "-ar", "24000", "-b:a", "48k", "-map_metadata", "-1", str(out)], check=True)
phr, words, jobs, missing = {}, {}, [], []
for u, l in enumerate(les, 1):
    fs = [SRC / STORY[u] / f"s{i:02}.mp3" for i in range(1, len(l["sentences"]) + 1)]
    g = TARGET - level(np.concatenate([pcm(f) for f in fs]))
    for i, (s, f) in enumerate(zip(l["sentences"], fs), 1):
        phr[key(s["tg"])] = f"{u}-{i:02}"; jobs.append((f, g, OUT / f"{u}-{i:02}.mp3"))
        for w in [*s.get("words", {}), *re.findall(r"[^\s—–]+", s["tg"])]:
            k = key(word(w)); src = k.rstrip("?")
            if not any(c.isalpha() for c in k) or k in words: continue
            hit = next((p for d in ("zodziai-v2", "zodziai") for p in (SRC / d).glob("*.mp3") if p.stem.lower() == src), None)
            if not hit: missing.append(k); continue
            same = next((v for a, v in words.items() if a.rstrip("?") == src), None)
            words[k] = same or f"w{len(set(words.values())) + 1:03}"
            if not same: jobs.append((hit, TARGET - level(pcm(hit)), OUT / f"{words[k]}.mp3"))
for old in OUT.glob("*.mp3"): old.unlink()
with ThreadPoolExecutor(4) as ex: list(ex.map(lambda j: write(*j), jobs))
Path("js/recvoice-list.js").write_text("// made by tools/mkvoice.py — do not edit: what is recorded (js/recvoice.js) → voice/lt/lagaminas/<id>.mp3\n"
    "const REC_LIST = " + json.dumps({"course": "lt", "dir": "lt/lagaminas", "phrases": phr, "words": words}, ensure_ascii=False, indent=0).replace("\n", " ") + ";\n", encoding="utf-8")
print(len(phr), "phrases,", len(words), "words,", len(jobs), "files,", sum(f.stat().st_size for f in OUT.glob("*.mp3")) // 1024, "KB; missing:", missing)
