"""Pure functions: Whisper words + pauses of the sound → where every sentence begins and ends."""
import re, difflib, wave
import numpy as np
norm = lambda w: re.sub(r'[\W_]', '', w.lower())

def sound(path):
    f = wave.open(path); A = np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    return A[:len(A) // 160 * 160]

def pieces(A, most=28, least=16):
    """cuts of ≤ 28 s in the quietest places"""
    end = len(A) / 16000; e = np.convolve((A[:len(A) // 1600 * 1600].reshape(-1, 1600) ** 2).mean(1), np.ones(5) / 5, 'same'); c = [0.0]
    while end - c[-1] > most:
        lo, hi = int((c[-1] + least) * 10), int((c[-1] + most) * 10); c.append((lo + int(np.argmin(e[lo:hi]))) / 10)
    return list(zip(c, c[1:] + [end]))

def pauses(A):
    """50 ms loudness under -36 dB for 0.2 s or more; quiet background music counts as a pause"""
    e = np.convolve((A.reshape(-1, 160) ** 2).mean(1), np.ones(5) / 5, 'same'); d = np.diff(np.r_[False, e < 10 ** -3.6, False].astype(int))
    return [(x / 100, y / 100) for x, y in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if y - x >= 20]

def align(texts, W, sil, raw=None):
    """texts: sentences in order; W: [[from, to, word, p]…] → for every sentence [a, b, share of its words heard by Whisper] or None; raw (a list) gets the places by the words alone"""
    W = [(a, b, norm(w)) for a, b, w, *_ in W if norm(w)]
    F = [(i, norm(w)) for i, t in enumerate(texts) for w in t.split() if norm(w)]; T = [None] * len(F); hit = [False] * len(F)
    for op, a, b, c, d in difflib.SequenceMatcher(None, [w[2] for w in W], [f[1] for f in F], False).get_opcodes():
        if op == 'equal' or (op == 'replace' and b - a == d - c):
            for k in range(b - a): T[c + k] = W[a + k][:2]; hit[c + k] = op == 'equal'
        elif op == 'replace':
            x, y = W[a][0], W[b - 1][1]
            for k in range(d - c): T[c + k] = (x + (y - x) * k / (d - c), x + (y - x) * (k + 1) / (d - c))
    B = []
    for i in range(len(texts)):
        n = [k for k, f in enumerate(F) if f[0] == i]; ok = [T[k] for k in n if T[k]]
        B.append([ok[0][0], ok[-1][1], sum(hit[k] for k in n) / len(n)] if ok else None)
    if raw is not None: raw[:] = B
    def gap(e, s):   # the pause between a sentence ending near e and the next one starting near s: long and close wins
        lo, hi = min(e, s) - .6, max(e, s) + .6; best = None
        for p in sil:
            x, y = max(p[0], lo), min(p[1], hi)
            if y <= x: continue
            sc = min(p[1] - p[0], 1) - max(0, p[0] - max(e, s), min(e, s) - p[1])
            if best is None or sc > best[0]: best = (sc, p)
        return best and best[1]
    R = [i for i, b in enumerate(B) if b]; E = {i: B[i][:2] for i in R}
    for n in range(len(R) + 1):
        p, q = R[n - 1] if n else None, R[n] if n < len(R) else None
        if p is None and q is None: break
        e = B[p][1] if p is not None else B[q][0] - .5; s = B[q][0] if q is not None else B[p][1] + .5
        g1, g2 = (gap(e, e), gap(s, s)) if s - e > 1.5 else (gap(e, s),) * 2      # far apart: each edge has its own pause
        if not g1: g1 = (e, max(e, s)) if s - e > 1.5 else ((e + s) / 2,) * 2
        if not g2: g2 = (min(e, s), s) if s - e > 1.5 else ((e + s) / 2,) * 2
        if p is not None: E[p][1] = g1[0] + min(.35, .6 * (g1[1] - g1[0]))         # a final -s is quiet: leave room
        if q is not None: E[q][0] = max(0, g2[1] - min(.2, .4 * (g2[1] - g2[0])))
    out = [None] * len(texts); last = 0
    for i in R:
        a, b = max(E[i][0], last), E[i][1]
        if b - a >= .25: out[i] = [round(a, 2), round(b, 2), round(B[i][2], 2)]; last = b
    return out

def edges(texts, W, T, raw):
    """what looks wrong with the cut pieces: other speech inside (a translation, a false start) or the last word left outside"""
    out = []
    for t, x, r in zip(texts, T, raw):
        if not x: out.append(''); continue
        n = sum(1 for w in t.split() if norm(w)); m = sum(1 for a, b, w, *_ in W if norm(w) and x[0] <= (a + b) / 2 <= x[1]); why = []
        if m - n >= 2: why.append(f'в отрезке лишняя речь: слов {m} вместо {n}')
        if r[1] - x[1] > .3: why.append('конец фразы может быть обрезан')
        out.append('; '.join(why))
    return out

def heard(texts, got):
    """share of the words of every text found (in order) in the text heard from the cut pieces"""
    F = [(i, norm(w)) for i, t in enumerate(texts) for w in t.split() if norm(w)]; G = [norm(w) for w in got.split() if norm(w)]; hit = set()
    for op, a, b, c, d in difflib.SequenceMatcher(None, [f[1] for f in F], G, False).get_opcodes():
        for k in range(b - a) if op != 'insert' else []:
            if op == 'equal' or (op == 'replace' and k < d - c and difflib.SequenceMatcher(None, F[a + k][1], G[c + k]).ratio() >= .7): hit.add(a + k)
    return [sum(k in hit for k, f in enumerate(F) if f[0] == i) / max(1, sum(f[0] == i for f in F)) for i in range(len(texts))]
