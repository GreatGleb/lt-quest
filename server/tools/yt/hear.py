"""Whisper large-v3 on the processor, one short run per process (a long one grows to 5 GB).
usage: hear.py words a.wav LANG FROM TO out.json      → {lang, words: [[from, to, word, probability]…]}
       hear.py cuts  a.wav LANG times.json I J out.json → times.json [[a, b]…]: the pieces I…J-1 heard again → text"""
import sys, json, wave, numpy as np
from faster_whisper import WhisperModel
mode, wav, lang = sys.argv[1:4]
f = wave.open(wav)
def cut(a, b):
    f.setpos(max(0, min(f.getnframes(), int(a * 16000))))
    return np.frombuffer(f.readframes(int((b - a) * 16000)), dtype=np.int16).astype(np.float32) / 32768
m = WhisperModel('large-v3', device='cpu', compute_type='int8', cpu_threads=6, local_files_only=True)
if mode == 'words':
    a, b, out = float(sys.argv[4]), float(sys.argv[5]), sys.argv[6]; A = cut(a, b)
    det = m.detect_language(A)
    segs, _ = m.transcribe(A, language=lang, beam_size=3, temperature=0, word_timestamps=True, vad_filter=True, condition_on_previous_text=False)
    res = dict(lang=[det[0], round(det[1], 2)], words=[[round(w.start + a, 2), round(w.end + a, 2), w.word.strip(), round(w.probability, 2)] for s in segs for w in s.words])
else:
    T = json.load(open(sys.argv[4])); i, j, out = int(sys.argv[5]), int(sys.argv[6]), sys.argv[7]; z = np.zeros(8000, np.float32)
    x = np.concatenate([np.concatenate([z, cut(*T[k]), z]) for k in range(i, j)])
    res = ' '.join(s.text.strip() for s in m.transcribe(x, language=lang, beam_size=2, temperature=0, condition_on_previous_text=False)[0])
json.dump(res, open(out + '.tmp', 'w'), ensure_ascii=False)
import os; os.replace(out + '.tmp', out)
