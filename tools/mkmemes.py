#!/usr/bin/env python3
"""LT Quest — the pictures of the meme lessons (js/meme.js) with their text in the language that is learnt.
content/memes/blank/<name>.webp (no text; shown before the answer) + TEXT below → content/memes/<course>/<name>.webp.
A new meme: put its clean picture into blank/, add its boxes to BOX and its text to TEXT. Run from game/: python3 tools/mkmemes.py
The text is the same as the phrases of the lesson (content/<course>/<ntLang>/builtin.js). Needs Pillow and the MS core fonts."""
import os
from PIL import Image, ImageDraw, ImageFont
F = "/usr/share/fonts/truetype/"
VERDANA, TIMES, IMPACT = F + "msttcorefonts/Verdana.ttf", F + "msttcorefonts/Times_New_Roman_Bold.ttf", F + "msttcorefonts/Impact.ttf"
SANS, BOLD = F + "liberation/LiberationSans-Regular.ttf", F + "liberation/LiberationSans-Bold.ttf"
# name → boxes: (x0, y0, x1, y1), font, biggest size, colour, align, options
BOX = {
 "bear": [((14, 10, 946, 176), VERDANA, 56, "black", "l", {}), ((14, 756, 946, 890), VERDANA, 56, "black", "l", {})],
 "vika": [((190, 18, 590, 128), IMPACT, 50, "#fff25a", "c", {"stroke": 4, "upper": 1}), ((330, 306, 500, 366), IMPACT, 46, "white", "c", {"stroke": 4, "upper": 1})],
 "zebra": [((26, 10, 968, 292), TIMES, 46, "black", "l", {})],
 "together": [((72, 706, 868, 892), BOLD, 74, "white", "l", {}), ((242, 1340, 696, 1400), BOLD, 50, "#f3d58a", "c", {}), ((788, 1286, 1094, 1400), BOLD, 50, "white", "c", {})],
 "general": [((20, 762, 866, 828), BOLD, 50, "#222", "l", {}), ((70, 836, 866, 890), SANS, 36, "#666", "l", {}), ((20, 912, 866, 956), SANS, 36, "#444", "l", {}),
             ((20, 962, 866, 1006), SANS, 36, "#444", "l", {}), ((20, 1012, 866, 1056), SANS, 36, "#444", "l", {})],
}
# *bold* and _red_ parts are allowed in one-line boxes
TEXT = {
 "lt": {"bear": ["Kartais būna sunku rasti sau motyvaciją.", "O kartais būna, kad motyvacija randa tave."],
  "vika": ["Pasakyk man, Ksiuša, ar aš bloga motina?", "Aš Vika."],
  "zebra": ["Per darbo pokalbį personalistas paklausė: „Ar turite klausimų?“ Ir aš pradėjau klausinėti: „O kur išėjo jūsų ankstesnis programuotojas?“ „O kokį pelną įmonė gavo praėjusiais metais?“ „O kokios čia perspektyvos po penkerių metų?“"],
  "together": ["Kaip gaila, kad mes negalime būti kartu…", "Kodėl negalime?", "Todėl, kad aš nenoriu!"],
  "general": ["Generolas, 45", "Kažkur tarp štabo ir fronto linijos.", "Aš neieškau meilės. *Aš ieškau sąjungininko.*", "Taktika, tvarka, juoda kava.", "_Raudonos vėliavos:_ apie vėlavimą net negalvok."]},
 "sk": {"bear": ["Niekedy je ťažké nájsť si motiváciu.", "A niekedy si motivácia nájde teba."],
  "vika": ["Povedz mi, Ksjuša, som zlá matka?", "Ja som Vika."],
  "zebra": ["Na pohovore sa personalista spýtal: „Máte nejaké otázky?“ A ja som sa začal pýtať: „A kam odišiel váš predchádzajúci programátor?“ „A aký zisk mala firma minulý rok?“ „A aké sú tu perspektívy o päť rokov?“"],
  "together": ["Aká škoda, že nemôžeme byť spolu…", "Prečo nemôžeme?", "Lebo ja nechcem!"],
  "general": ["Generál, 45", "Niekde medzi štábom a frontovou líniou.", "Nehľadám lásku. *Hľadám spojenca.*", "Taktika, poriadok, čierna káva.", "_Červené vlajky:_ na meškanie ani nemysli."]},
 "nb": {"bear": ["Noen ganger er det vanskelig å finne motivasjon.", "Og noen ganger finner motivasjonen deg."],
  "vika": ["Si meg, Ksjusja, er jeg en dårlig mor?", "Jeg er Vika."],
  "zebra": ["På jobbintervjuet spurte personalsjefen: «Har du noen spørsmål?» Og jeg begynte å spørre: «Hvor ble det av den forrige programmereren deres?» «Hvor stort overskudd hadde firmaet i fjor?» «Og hvilke muligheter er det her om fem år?»"],
  "together": ["Så synd at vi ikke kan være sammen…", "Hvorfor kan vi ikke det?", "Fordi jeg ikke vil!"],
  "general": ["General, 45", "Et sted mellom hovedkvarteret og frontlinjen.", "Jeg leter ikke etter kjærlighet. *Jeg leter etter en alliert.*", "Taktikk, orden, svart kaffe.", "_Røde flagg:_ Ikke engang tenk på å komme for sent."]},
 "pl": {"bear": ["Czasami trudno jest znaleźć motywację.", "A czasami motywacja znajduje ciebie."],
  "vika": ["Powiedz mi, Ksiusza, czy jestem złą matką?", "Ja jestem Wika."],
  "zebra": ["Na rozmowie kwalifikacyjnej rekruter zapytał: „Czy ma pan jakieś pytania?” I zacząłem pytać: „A dokąd odszedł wasz poprzedni programista?” „A jaki zysk firma miała w zeszłym roku?” „A jakie są tu perspektywy za pięć lat?”"],
  "together": ["Jaka szkoda, że nie możemy być razem…", "Dlaczego nie możemy?", "Bo ja nie chcę!"],
  "general": ["Generał, 45", "Gdzieś między sztabem a linią frontu.", "Nie szukam miłości. *Szukam sojusznika.*", "Taktyka, porządek, czarna kawa.", "_Czerwone flagi:_ o spóźnieniu nawet nie myśl."]},
 "de": {"bear": ["Manchmal ist es schwer, Motivation zu finden.", "Und manchmal findet die Motivation dich."],
  "vika": ["Sag mal, Ksjuscha, bin ich eine schlechte Mutter?", "Ich bin Wika."],
  "zebra": ["Beim Vorstellungsgespräch fragte der Personaler: „Haben Sie noch Fragen?“ Und ich begann zu fragen: „Wohin ist Ihr letzter Programmierer gegangen?“ „Wie viel Gewinn hat die Firma letztes Jahr gemacht?“ „Und wie sind hier die Perspektiven in fünf Jahren?“"],
  "together": ["Wie schade, dass wir nicht zusammen sein können!", "Warum können wir das nicht?", "Weil ich nicht will!"],
  "general": ["General, 45", "Irgendwo zwischen Hauptquartier und Front.", "Ich suche keine Liebe. *Ich suche einen Verbündeten.*", "Taktik, Ordnung, schwarzer Kaffee.", "_Rote Flaggen:_ Komm bloß nicht zu spät!"]},
 "en": {"bear": ["Sometimes it's hard to find motivation.", "And sometimes motivation finds you."],
  "vika": ["Tell me, Ksyusha, am I a bad mother?", "I'm Vika."],
  "zebra": ["At the job interview, the recruiter asked, “Do you have any questions?” And I started asking: “Where did your last programmer go?” “How much profit did the company make last year?” “And what are the prospects here in five years?”"],
  "together": ["What a shame we can't be together…", "Why can't we?", "Because I don't want to!"],
  "general": ["General, 45", "Somewhere between headquarters and the front line.", "I'm not looking for love. *I'm looking for an ally.*", "Tactics, order, black coffee.", "_Red flags:_ don't even think about being late."]},
}
def fit(d, text, box, path, size, stroke):
    """the biggest size at which the text, wrapped by words, fits the box → (font, lines, line height)"""
    w, h = box[2] - box[0], box[3] - box[1]
    for s in range(size, 11, -1):
        f = ImageFont.truetype(path, s); lines = [""]
        for x in text.split():
            y = (lines[-1] + " " + x).strip()
            if d.textlength(y, f) + 2 * stroke <= w or not lines[-1]: lines[-1] = y
            else: lines.append(x)
        lh = s * 1.22
        if lh * len(lines) <= h and all(d.textlength(l, f) + 2 * stroke <= w for l in lines): return f, lines, lh
    raise SystemExit("does not fit: " + text)
def draw(d, text, spec):
    box, path, size, col, align, o = spec; st = o.get("stroke", 0)
    if o.get("upper"): text = text.upper()
    if "*" in text or "_" in text:                      # one line with bold / red parts
        parts = []; cur = ""; mode = ""
        for c in text:
            if c in "*_": parts.append((cur, mode)); cur = ""; mode = "" if mode else c
            else: cur += c
        parts.append((cur, mode))
        for s in range(size, 11, -1):
            fs = {"": ImageFont.truetype(path, s), "*": ImageFont.truetype(BOLD, s), "_": ImageFont.truetype(path, s)}
            if sum(d.textlength(t, fs[m]) for t, m in parts) <= box[2] - box[0]: break
        x = box[0]
        for t, m in parts: d.text((x, box[1]), t, "#a3122f" if m == "_" else "#222" if m == "*" else col, fs[m]); x += d.textlength(t, fs[m])
        return
    f, lines, lh = fit(d, text, box, path, size, st)
    y = box[1] + (box[3] - box[1] - lh * len(lines)) / 2
    for l in lines:
        x = box[0] if align == "l" else (box[0] + box[2] - d.textlength(l, f)) / 2
        d.text((x, y), l, col, f, stroke_width=st, stroke_fill="black"); y += lh
for course, memes in TEXT.items():
    os.makedirs(f"content/memes/{course}", exist_ok=True)
    for name, texts in memes.items():
        im = Image.open(f"content/memes/blank/{name}.webp").convert("RGB"); d = ImageDraw.Draw(im)
        assert len(texts) == len(BOX[name]), (course, name)
        for t, spec in zip(texts, BOX[name]): draw(d, t, spec)
        im.save(f"content/memes/{course}/{name}.webp", quality=84, method=6)
print("ok", {c: len(m) for c, m in TEXT.items()})
