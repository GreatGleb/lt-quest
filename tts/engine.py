# LT Quest — own Lithuanian voice: Ingutė (Piper, lt_LT-ingute-medium) behind the same URL contract as Google's
# translate_tts, so js/sound.js and sw.js keep working:  GET …/translate_tts?tl=lt&q=<text>&v=ingute  →  audio/mpeg.
#
# text → the voice author's recipe (synth_reginute.py: cleanup, numbers written out by skaiciu_pletiklis.py, stress
# dictionary of the voice + our overrides data/ltq_kirciai_extra.tsv, pauses, no clipping) → MP3 48 kbit/s mono.
# Every sound is made once for everybody: kept in Firestore (ttsCache/<sha1>), the answer is cached for a year
# (the text never changes its sound; a new dictionary → a new key).
import hashlib, os, threading
from pathlib import Path

HERE = Path(__file__).resolve().parent
VOICE = "ingute"
# voice variants (?v=…): name → tempo factor (length_scale and the pauses × factor). "ingute-x2" = 2× slower, for
# learners (js/langs/lt.js ttsOwn); "ingute" stays for pages still running an older site version.
VOICES = {"ingute": 1.0, "ingute-x2": 2.0}
# "<variant>.<anything>" (e.g. ingute-x2.r2) = the same variant under new cache keys: the site bumps it when the recipe
# changes (r2 = 2026-12-21 dialogue-dash pauses), so phones and the server cache drop the old sounds.
base_voice = lambda v: str(v or "").split(".")[0]
MODEL = HERE / "models" / "lt_LT-ingute-medium.onnx"
CONFIG = HERE / "data" / "lt_LT-ingute-medium.onnx.json"
EXTRA = HERE / "data" / "ltq_kirciai_extra.tsv"
DICT_VER = hashlib.sha1(EXTRA.read_bytes()).hexdigest()[:8]
MAX_LEN = 220          # js/sound.js sends pieces ≤200 characters
BITRATE = 48
CACHE_HDR = "public, max-age=31536000, immutable"


def norm(text):
    return " ".join(str(text or "").split())


def cache_id(text, v=VOICE):
    return hashlib.sha1(f"{v}|{DICT_VER}|{norm(text).lower()}".encode("utf-8")).hexdigest()


# ---------- synthesis (loaded on the first request: ~1 s; the import of main.py stays light for the deploy) ----------
_lock = threading.Lock()
_synth = {}          # variant → ReginuteSynth (one model for all)
_voice = None


def _load(v=VOICE):
    global _voice
    if v in _synth:
        return _synth[v]
    import json, sys, tempfile
    import onnxruntime
    from piper_tts import PiperVoice
    from piper_tts.config import PiperConfig
    from piper_tts.phonemize_espeak import ESPEAK_DATA_DIR
    from piper_tts.phonemize_lithuanian import LithuanianPhonemizer, DEFAULT_DICTIONARY_PATH
    sys.path.insert(0, str(HERE))
    from skaiciu_pletiklis import isplesk
    from synth_reginute import ReginuteSynth

    if _voice is not None:
        return _make(v)
    so = onnxruntime.SessionOptions()
    so.intra_op_num_threads = max(1, min(2, os.cpu_count() or 1)); so.inter_op_num_threads = 1
    sess = onnxruntime.InferenceSession(str(MODEL), sess_options=so, providers=["CPUExecutionProvider"])
    _voice = PiperVoice(config=PiperConfig.from_dict(json.loads(CONFIG.read_text(encoding="utf-8"))), session=sess,
                       espeak_data_dir=Path(ESPEAK_DATA_DIR), download_dir=Path(tempfile.gettempdir()))
    # the voice's dictionary + our lines after it (a later line wins)
    merged = Path(tempfile.gettempdir()) / f"lt_kirciai_ltq_{DICT_VER}.tsv"
    if not merged.exists():
        merged.write_text(Path(DEFAULT_DICTIONARY_PATH).read_text(encoding="utf-8") + "\n" + EXTRA.read_text(encoding="utf-8"),
                          encoding="utf-8")
    _voice.ltq_ph = LithuanianPhonemizer(dictionary_path=merged, expand_text=isplesk)
    return _make(v)


def shrink_gaps(a, sr, f, thr_db=-40.0, min_ms=100, keep_ms=30):
    """The model's own pauses inside a fragment (a comma, a breath) slow down with the speech at length_scale × f. Every
    silent run ≥ min_ms between sounds is cut back to its length / f (the 1× pause), its edges kept for a soft join."""
    import numpy as np
    if f <= 1 or not len(a):
        return a
    w = int(sr * 0.01); n = len(a) // w
    if n < 3:
        return a
    db = 20 * np.log10(np.sqrt(np.mean(a[:n * w].reshape(n, w) ** 2, axis=1)) + 1e-12)
    quiet = db < thr_db
    out, i, last = [], 0, 0
    while i < n:
        if not quiet[i]:
            i += 1; continue
        j = i
        while j < n and quiet[j]:
            j += 1
        if i > 0 and j < n and (j - i) * 10 >= min_ms:          # inside the fragment, not its edges
            keep = max(2 * keep_ms, int((j - i) * 10 / f))        # ms to keep
            cut = (j - i) * 10 - keep
            if cut > 0:
                mid = (i * w) + int(keep_ms * sr / 1000)
                out.append(a[last:mid]); last = mid + int(cut * sr / 1000)
        i = j
    out.append(a[last:])
    return np.concatenate(out).astype(a.dtype)


def _make(v):
    from skaiciu_pletiklis import isplesk
    from synth_reginute import ReginuteSynth

    class LtqSynth(ReginuteSynth):
        def _fragmentas(self, *args, **kw):
            a = super()._fragmentas(*args, **kw)
            return a if a is None else shrink_gaps(a, self.sr, self.gap_f)

    f = VOICES[base_voice(v)]
    s = LtqSynth(_voice, _voice.ltq_ph, length_scale=_voice.config.length_scale * f, expand_text=isplesk)
    s.pauze = {k: p * f for k, p in s.pauze.items()}; s.kablelis *= f      # pauses slow down with the speech
    s.ls_ribos = (0.6 * f, 2.0 * f)
    s.gap_f = f
    _synth[v] = s
    return s


def synth_mp3(text, v=VOICE, k=None):
    import lameenc
    from synth_reginute import i_int16
    with _lock:                       # one model run at a time per instance (CPU bound anyway)
        if k:                         # made meanwhile by the request we waited for (the same text asked twice at once)
            try:
                got = store().get(k)
                if got is not None:
                    return got
            except Exception:
                pass
        s = _load(v)
        audio = s.synthesize(text)
    enc = lameenc.Encoder()
    enc.set_bit_rate(BITRATE); enc.set_in_sample_rate(s.sr); enc.set_channels(1); enc.set_quality(2)
    return bytes(enc.encode(i_int16(audio)) + enc.flush())


# ---------- store: Firestore in the cloud, a dict in tests (TTS_STORE=memory) ----------
class MemoryStore:
    def __init__(self): self.d = {}
    def get(self, k): return self.d.get(k)
    def put(self, k, text, mp3, v=VOICE): self.d[k] = mp3


class FirestoreStore:
    COLL = "ttsCache"
    def __init__(self):
        import firebase_admin
        from firebase_admin import firestore
        if not firebase_admin._apps:
            firebase_admin.initialize_app()
        self.db, self.fs = firestore.client(), firestore
    def get(self, k):
        d = self.db.collection(self.COLL).document(k).get()
        return d.get("mp3") if d.exists else None
    def put(self, k, text, mp3, v=VOICE):
        self.db.collection(self.COLL).document(k).set(
            {"v": v, "dict": DICT_VER, "t": norm(text)[:MAX_LEN], "mp3": mp3, "n": len(mp3), "at": self.fs.SERVER_TIMESTAMP})


_store = None


def store():
    global _store
    if _store is None:
        _store = MemoryStore() if os.environ.get("TTS_STORE") == "memory" else FirestoreStore()
    return _store


# ---------- HTTP ----------
def _resp(body, status=200, ctype="text/plain; charset=utf-8", cache="no-store"):
    from flask import Response
    r = Response(body, status=status, content_type=ctype)
    r.headers["Access-Control-Allow-Origin"] = "*"
    r.headers["Cache-Control"] = cache
    return r


def handle(req):
    if req.method == "OPTIONS":
        r = _resp(b"", 204); r.headers["Access-Control-Allow-Methods"] = "GET"; r.headers["Access-Control-Max-Age"] = "86400"
        return r
    if req.method != "GET":
        return _resp("GET only", 405)
    a = req.args
    text = norm(a.get("q"))
    v = a.get("v") or VOICE
    if (a.get("tl") or "lt") != "lt" or base_voice(v) not in VOICES or len(v) > 40:
        return _resp("only tl=lt, v=" + "|".join(VOICES), 400)
    if not text or len(text) > MAX_LEN or not any(ch.isalnum() for ch in text):
        return _resp("q: 1–%d characters with letters" % MAX_LEN, 400)
    k = cache_id(text, v)
    try:
        mp3 = store().get(k)
    except Exception as e:            # store down → still speak, just don't keep it
        print("tts store get", k, repr(e)); mp3 = None
    if mp3 is None:
        mp3 = synth_mp3(text, v, k)
        try:
            store().put(k, text, mp3, v)
        except Exception as e:
            print("tts store put", k, repr(e))
    return _resp(mp3, 200, "audio/mpeg", CACHE_HDR)
