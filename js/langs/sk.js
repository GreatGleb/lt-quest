// LT Quest — the learned language «sk» (Slovak). Every key is the same as in js/langs/lt.js (read its header comment).
// Differences from lt: Google voice only (no ttsOwn), built-in lessons with Russian, Ukrainian and Belarusian translations (content/sk/<ntLang>/builtin.js;
// an English interface shows those Russian lessons, js/content.js contentUse).
window.LANGS = window.LANGS || {};
window.LANGS.sk = {
  available: true,
  content: ["ru", "uk", "be", "en"],
  code: "sk",
  name: "Slovenčina",
  flag: "🇸🇰",
  tts: "sk",
  translateCode: "sk",
  sortLocale: "sk",
  pron: {m: "on", f: "ona ju ňu jej ňou", n: "ono", mn: "jeho ho mu jemu neho"},
  // vidí → ["3s"], vidia → ["3p"], bol → ["pm"] (the past tells the gender; the person is in som / si / sme / ste). Not sure → [].
  verbInf: "ť",
  verbWho(form, inf, gloss){
    const g = String(gloss || "").toLowerCase(), flat = s => s.normalize("NFD").replace(/\p{M}/gu, "");
    // i18n-ignore: glosses of the lesson content (data)
    if (form === inf || !/ť$/.test(inf) || /падеж|[а-яё]\. ?п\.|причаст|частиц|существ|participle|particle|noun|\b(acc|gen|dat|loc|instr|nom)\b|частк|часціц|відмін|[иы] склон|[а-яіїєґў]\. ?в\.|скл\.|дієприкм|дзеепрым|іменник|назоўнік/.test(g) || /^(welcome|пожалуйста|спасибо|добро пожаловать|будь ласка|ласкаво просимо|калі ласка|дзякуй|сардэчна запрашаем|вітаем, )/.test(g)) return [];
    if (/(osť|olesť|ovesť|[čm]asť|vlasť|chuť|česť|isť|hrsť)$|^(ne)?(sieť|pamäť|smrť|niť|púť|labuť|rukoväť|päť|šesť|deväť|desať)$/.test(inf)) return [];   // nouns and numbers in -ť
    if (/^(pršať|snežiť|mrznúť|svitať)$/.test(inf)) return [];                                                 // prší: nobody does it
    let f = form;
    if (/^ne./.test(f) && !inf.startsWith("ne")) f = f.slice(2);
    if (f === inf) return [];
    const base = inf.slice(0, -1), B = flat(base), F = flat(f), same = F === B;
    if (/(úc|iac)(i|a|e|u|eho|emu|om|ou|ej|ich|im|imi)$/.test(f) || /[aeiu]nie$|[nu]utie$/.test(f)) return []; // ležiaca; čítanie: a noun
    if (/[^aá]l$|[aá]l$|l[aoi]$/.test(f) && !same){                                                           // the past tense
      const s = F.replace(/l[aoi]?$/, ""), hard = /(sť|zť|cť|núť)$/.test(inf) || (inf === "byť" && s === "bo");
      if (hard || s === B || s === B.replace(/i(.)$/, "$1")) return [/l$/.test(f) ? "pm" : /la$/.test(f) ? "pf" : /lo$/.test(f) ? "pn" : "pp"];
      if (/l(o)?$/.test(f)) return [];
    }
    if (/me$/.test(f)) return ["1p"];
    if (/te$/.test(f) && !same) return ["2p"];
    if (/m$/.test(f)) return ["1s"];
    if (/[íieáa]š$/.test(f) && !(/šať$|sať$/.test(inf) && /íš$/.test(f))) return ["2s"];                         // píš (písať) is «write!»: below
    if (/[uú]$/.test(f)) return /[aei]nú$/.test(f) && !/(núť|nať|stať|stáť)$/.test(inf) ? [] : ["3p"];        // otvorenú: a participle
    if (/[ij]a$/.test(f)) return /(iť|eť|stáť|báť|jesť|povedať)$|(krič|mlč|bež|lež|drž|sp|trč|vrč|syč|buč|kľač)ať$/.test(inf) ? ["3p"] : ["3s"];   // vidia: they; vracia: he
    if (/[aá]$/.test(f)) return same || !/[nt][aá]$/.test(f) ? ["3s"] : [];                                   // pozná: he; otvorená: a participle
    if (/í$/.test(f)) return same || !/[ea]ní$/.test(f) ? ["3s"] : [];
    if (/e$/.test(f)) return ["3s"];
    if (/i$/.test(f)) return f === base ? ["3s"] : ["2s"];                                                    // trápi: he; pozri: you
    // zobuď, čakaj: a command — only when the gloss is one too (hovor is also «разговор»)
    return /[^aeiouyáéíóúýäôc]$/.test(f) && (/\bimperative\b/.test(g) || /^[а-яё]+([йиь]|[йиь]ся|ись)(?![а-яёіїєґў])/.test(g) || (typeof ntUkBe === "function" && ntUkBe(g) && /^[а-яёіїєґў']+([йиіыь]|[йиіыь]ся|й[мц]е|ш)(?![а-яёіїєґў])/.test(g))) ? ["2s"] : [];        // i18n-ignore: glosses (data)
  },
  // «3 л. ед. ч., соверш. вид» → «соверш. вид»: the person stands there in words. i18n-ignore: glosses of the lesson content (data)
  // Ukrainian «3 ос. одн., док. вид» and Belarusian «3 ас. мн. л., зак. трыв.» → «док. вид», «зак. трыв.»
  whoNotes: s => (/\d(-\S+)? ?(ос|ас)(\.|об)|(мин|теп|майб|пр|цяп)\. ?ч\.|(адз|мн)\. ?л\.|одн\.|(^|[\s,])[чсн]\. ?р\./.test(s) ? s.replace(/\d(-\S+)? ?(ос|ас)(\.|оба)( ?(одн|мн)\.(?! ?л)| ?(адз|мн)\. ?л\.)?( майбутнього часу| будучага часу)?|(адз|мн)\. ?л\.|(одн|мн)\.|(ч|ж|с|м|н)\. ?р\./g,
      (m, a, o, x, b, c, d, fut) => fut ? (o === "ос" ? "майб. ч." : "буд. ч.") : "")
    : s.replace(/\d(-е)? ?л(\.|ицо)( ?(ед|мн)\. ?ч\.)?( будущего времени)?|(ед|мн)\. ?ч\.|(м|ж|ср)\. ?р\./g, (m, a, b, c, d, fut) => fut ? "буд. вр." : ""))
    .split(",").map(x => x.trim()).filter(x => x && !/^(я|ты|он|она|оно|мы|вы|они|ти|він|вона|воно|ми|ви|вони|ён|яна|яно|яны)$/.test(x)).join(", "),
  roots: true,   // js/roots/sk.js: word families for the dictionary (js/family.js)
  homo: {si: [/вспомогат|допом\.|допоміжн|дапам\.|дапаможн|auxiliary|you are/i, "byť"]},   // look-alike forms, see js/langs/lt.js
  letters: "áäčďéíĺľňóôŕšťúýž",
  // ä → a, ô → o, ľ / ĺ → l, ŕ → r, ď → d, ť → t, ň → n (NFD: the letter + a combining mark)
  fold: s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
  vocabLevels: [["A1", 500], ["A2", 1000], ["B1", 2000], ["B2", 4000], ["C1", 8000], ["C2", 15000]],
  subWords: "že ktorý ktorá ktoré ktorí ktorého ktorej ktorému ktorú ktorom ktorým ktorých keď ak keby akoby lebo pretože aby hoci kým zatiaľ či preto však".split(" "),
  uiNames: {
    ru: {nom: "словацкий", nomCap: "Словацкий", prep: "словацком", adv: "по-словацки", pl: "словацкие", genPl: "словацких"},
    en: {nom: "Slovak", nomCap: "Slovak"},
    uk: {nom: "словацька", nomCap: "Словацька", prep: "словацькій", adv: "словацькою", pl: "словацькі", genPl: "словацьких"},
    be: {nom: "славацкая", nomCap: "Славацкая", prep: "славацкай", adv: "па-славацку", pl: "славацкія", genPl: "славацкіх"},
  },
  wordForms: ["kávu", "kávy"],
  stopWords: ("ja ty on ona ono my vy oni ony a aj ale alebo ani ze ci nie ano tak kto co kde kedy preco ako kolko tu tam " +
    "to ten ta tie tej tom tomu som si je sme ste su bol bola bolo budem bude mi ti mu jej nam vam im ma ta ho ju nas vas ich " +
    "moj tvoj svoj s so bez v vo na do z zo k ku o po pre pri za od cez pod nad medzi velmi este uz len asi tiez vsetko vsetci " +
    "iny ina ahoj dakujem prosim").split(" "),
  commonWords: ("je som ty on ona my vy oni nie áno veľmi kde čo kedy prečo tu tam teraz dnes zajtra včera doma dobre zle " +
    "chcem mám idem vidím viem ľúbim bývam pracujem jem pijem káva čaj voda chlieb mlieko dom mesto ulica škola priateľ " +
    "mama otec dieťa pes mačka kniha deň noc ráno večer veľký malý pekný dobrý nový starý s bez v z na pri a ale").split(" "),
  favicon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 20'><rect width='30' height='20' fill='%23EE1C25'/><rect width='30' height='13.3' fill='%230B4EA2'/><rect width='30' height='6.7' fill='%23fff'/><path d='M5 4.5h10v7.5c0 3.5-2.5 5.5-5 6.8C7.5 17.5 5 15.5 5 12z' fill='%23EE1C25' stroke='%23fff' stroke-width='.9'/><path d='M9.4 6v9.5h1.2V6zM7.6 8.3h4.8v1H7.6zM7 10.6h6v1.1H7z' fill='%23fff'/><path d='M5.6 14.6c1.2-1.3 2.4-1.3 3.4 0 1-1.3 2.2-1.3 3.4 0 .5-.6 1-1 1.6-1-.6 2.5-2.4 3.9-4 4.7-1.7-.8-3.5-2.1-4.4-3.7z' fill='%230B4EA2'/></svg>",   // the tab icon: the flag with the coat of arms (bare stripes = another country's flag)
  hello: "Ahoj!",
  sample: "Dedko už pije kávu.",
  praise: {ok: ["Správne! ✅", "Výborne! 🎉", "Super! 💪", "Veľmi dobre! ⭐"], bad: "Nie celkom… 😅", done: ["Výborne!", "Dobre!", "Ešte raz!"]},
  teaser: {pre: "To je kľúč od ", word: "schránky", post: "!",     // the hook of chapter 1 «Nesprávny kľúč» (sk-kluc-2)
    gloss: {ru: "от почтового ящика", en: "of the mailbox", uk: "від поштової скриньки", be: "ад паштовай скрыні"},
    tr: {ru: "Это ключ от почтового ящика!", en: "It's the mailbox key!", uk: "Це ключ від поштової скриньки!", be: "Гэта ключ ад паштовай скрыні!"}},
  promptNames: {
    ru: {nom: "словацкий", gen: "словацкого", nomCap: "Словацкий"},
    en: {nom: "Slovak", gen: "Slovak", nomCap: "Slovak"},
    uk: {nom: "словацька", gen: "словацької", nomCap: "Словацька", acc: "словацьку", adj: "словацький"},   // acc «вчити словацьку мову», adj «словацький текст»
    be: {nom: "славацкая", gen: "славацкай", nomCap: "Славацкая", acc: "славацкую", adj: "славацкі"},
  },
  promptRules: {
    ru: {
      letters: "Словацкие буквы á ä č ď é í ĺ ľ ň ó ô ŕ š ť ú ý ž — всегда правильно.",
      lettersParen: "Словацкие буквы (á ä č ď é í ĺ ľ ň ó ô ŕ š ť ú ý ž) — всегда правильно.",
      typos: "Опечатки и пропущенные словацкие буквы (a вместо á или ä, c вместо č, l вместо ľ…)",
      split: "по запятой (или перед «a», «ale»)",
    },
    en: {
      letters: "The Slovak letters á ä č ď é í ĺ ľ ň ó ô ŕ š ť ú ý ž are always correct.",
      lettersParen: "The Slovak letters (á ä č ď é í ĺ ľ ň ó ô ŕ š ť ú ý ž) are always correct.",
      typos: "Typos and missing Slovak letters (a instead of á or ä, c instead of č, l instead of ľ…)",
      split: "at a comma (or before «a», «ale»)",
    },
    uk: {
      letters: "Словацькі літери á ä č ď é í ĺ ľ ň ó ô ŕ š ť ú ý ž — завжди правильно.",
      lettersParen: "Словацькі літери (á ä č ď é í ĺ ľ ň ó ô ŕ š ť ú ý ž) — завжди правильно.",
      typos: "Одруківки й пропущені словацькі літери (a замість á або ä, c замість č, l замість ľ…)",
      split: "за комою (або перед «a», «ale»)",
    },
    be: {
      letters: "Славацкія літары á ä č ď é í ĺ ľ ň ó ô ŕ š ť ú ý ž — заўсёды правільна.",
      lettersParen: "Славацкія літары (á ä č ď é í ĺ ľ ň ó ô ŕ š ť ú ý ž) — заўсёды правільна.",
      typos: "Апіскі і прапушчаныя славацкія літары (a замест á або ä, c замест č, l замест ľ…)",
      split: "па косцы (або перад «a», «ale»)",
    },
  },
  promptExamples: {
    ru: {
      story: {
        title: "📖 Kľúče pod rohožkou",
        level: "A2",
        story: [
          {sk: "Ján sa vracia domov neskoro večer.", ru: "Ян возвращается домой поздно вечером.", scene: "night", emoji: ["👨", "🌙", "🏠"],
           words: {"Ján": "Ян (имя)", sa: "-ся (возвратная частица)", vracia: "возвращает (vracať sa — возвращаться)", domov: "домой", neskoro: "поздно", "večer": "вечером (večer — вечер)"}},
          {sk: "Kde sú moje kľúče?", ru: "Где мои ключи?", scene: "home", emoji: ["🤔", "🔑"],
           words: {Kde: "где", "sú": "есть, находятся (byť)", moje: "мои", "kľúče": "ключи — им. п. мн. ч. (kľúč)"}, note: "kde? — где?"},
          {sk: "Suseda pozerá cez okno.", ru: "Соседка смотрит в окно.", scene: "home", emoji: ["👵", "🪟"], practice: false,
           words: {Suseda: "соседка", "pozerá": "смотрит (pozerať)", cez: "через (+ вин. п.)", okno: "окно — вин. п. (okno)"}}
        ]
      },
      ownFix: {was: "Dobré ráno, ja som Jan.", now: "Dobré ráno, ja som Ján.", why: "буква á"},
      ownStory: {sk: "Dobré ráno, ja som Ján.", ru: "Доброе утро, я Ян.", scene: "home", emoji: ["👋", "🌅", "👨"],
        words: {"Dobré": "доброе", "ráno": "утро", ja: "я", som: "есть — 1 л. ед. ч. (byť)", "Ján": "Ян (имя)"}},
      bridgeTitle: "📖 Ján a mačka",
      playerStory: `{
  "title": "📖 Kľúče pod rohožkou",
  "level": "A2",
  "story": [
    { "sk": "Ján sa vracia domov neskoro večer.", "ru": "Ян возвращается домой поздно вечером.", "scene": "night", "emoji": ["👨", "🌙", "🏠"],
      "words": { "Ján": "Ян (имя)", "sa": "-ся (возвратная частица)", "vracia": "возвращает (vracať sa — возвращаться)", "domov": "домой", "neskoro": "поздно", "večer": "вечером (večer — вечер)" } },
    { "sk": "Kde sú moje kľúče?", "ru": "Где мои ключи?", "scene": "home", "emoji": ["🤔", "🔑"],
      "words": { "Kde": "где", "sú": "есть, находятся (byť)", "moje": "мои", "kľúče": "ключи — им. п. мн. ч. (kľúč)" }, "note": "kde? — где?" },
    { "sk": "Suseda pozerá cez okno.", "ru": "Соседка смотрит в окно.", "scene": "home", "emoji": ["👵", "🪟"], "practice": false,
      "words": { "Suseda": "соседка", "pozerá": "смотрит (pozerať)", "cez": "через (+ вин. п.)", "okno": "окно — вин. п. (okno)" } }
  ]
}`,
      pack: `{
  "pack": "☕ Café Quest #2",
  "level": "A1",
  "sentences": [
    {
      "sk": "Chcel by som kávu s mliekom.",
      "ru": "Я бы хотел кофе с молоком.",
      "scene": "cafe",
      "emoji": ["🙋‍♂️", "☕", "🥛"],
      "words": { "Chcel": "хотел (chcieť)", "by": "бы", "som": "я (вспомогательный глагол byť)", "kávu": "кофе — вин. п. (káva)", "s": "с (+ твор. п.)", "mliekom": "молоком — твор. п. (mlieko)" },
      "note": "s + творительный падеж"
    }
  ]
}`,
      bridge: `{
  "pack": "📖 Ján a mačka",
  "level": "A1",
  "story": true,
  "sentences": [
    {
      "sk": "Ján býva v malom dome.",
      "ru": "Ян живёт в маленьком доме.",
      "scene": "home",
      "emoji": ["👦", "🏠"],
      "words": {
        "Ján": "Ян (имя)",
        "býva": "живёт (bývať)",
        "v": "в (+ местный падеж)",
        "malom": "маленьком — местный падеж (malý)",
        "dome": "доме — местный падеж (dom)"
      },
      "note": "местный падеж: kde? — v dome, v meste, v kaviarni"
    }
  ]
}`,
    },
    en: {
      story: {
        title: "📖 Kľúče pod rohožkou",
        level: "A2",
        story: [
          {sk: "Ján sa vracia domov neskoro večer.", en: "Ján comes home late in the evening.", scene: "night", emoji: ["👨", "🌙", "🏠"],
           words: {"Ján": "Ján (a name)", sa: "oneself (reflexive particle)", vracia: "returns (vracať sa — to come back)", domov: "home", neskoro: "late", "večer": "in the evening (večer — evening)"}},
          {sk: "Kde sú moje kľúče?", en: "Where are my keys?", scene: "home", emoji: ["🤔", "🔑"],
           words: {Kde: "where", "sú": "are (byť)", moje: "my", "kľúče": "keys — nominative plural (kľúč)"}, note: "kde? — where?"},
          {sk: "Suseda pozerá cez okno.", en: "The neighbor is looking out of the window.", scene: "home", emoji: ["👵", "🪟"], practice: false,
           words: {Suseda: "neighbor (f.)", "pozerá": "looks (pozerať)", cez: "through (+ accusative)", okno: "window — accusative (okno)"}}
        ]
      },
      ownFix: {was: "Dobré ráno, ja som Jan.", now: "Dobré ráno, ja som Ján.", why: "the letter á"},
      ownStory: {sk: "Dobré ráno, ja som Ján.", en: "Good morning, I am Ján.", scene: "home", emoji: ["👋", "🌅", "👨"],
        words: {"Dobré": "good", "ráno": "morning", ja: "I", som: "am (byť)", "Ján": "Ján (a name)"}},
      bridgeTitle: "📖 Ján a mačka",
      playerStory: `{
  "title": "📖 Kľúče pod rohožkou",
  "level": "A2",
  "story": [
    { "sk": "Ján sa vracia domov neskoro večer.", "en": "Ján comes home late in the evening.", "scene": "night", "emoji": ["👨", "🌙", "🏠"],
      "words": { "Ján": "Ján (a name)", "sa": "oneself (reflexive particle)", "vracia": "returns (vracať sa — to come back)", "domov": "home", "neskoro": "late", "večer": "in the evening (večer — evening)" } },
    { "sk": "Kde sú moje kľúče?", "en": "Where are my keys?", "scene": "home", "emoji": ["🤔", "🔑"],
      "words": { "Kde": "where", "sú": "are (byť)", "moje": "my", "kľúče": "keys — nominative plural (kľúč)" }, "note": "kde? — where?" },
    { "sk": "Suseda pozerá cez okno.", "en": "The neighbor is looking out of the window.", "scene": "home", "emoji": ["👵", "🪟"], "practice": false,
      "words": { "Suseda": "neighbor (f.)", "pozerá": "looks (pozerať)", "cez": "through (+ accusative)", "okno": "window — accusative (okno)" } }
  ]
}`,
      pack: `{
  "pack": "☕ Café Quest #2",
  "level": "A1",
  "sentences": [
    {
      "sk": "Chcel by som kávu s mliekom.",
      "en": "I would like coffee with milk.",
      "scene": "cafe",
      "emoji": ["🙋‍♂️", "☕", "🥛"],
      "words": { "Chcel": "wanted (chcieť)", "by": "would", "som": "I (auxiliary verb byť)", "kávu": "coffee — accusative (káva)", "s": "with (+ instrumental)", "mliekom": "milk — instrumental (mlieko)" },
      "note": "s + the instrumental case"
    }
  ]
}`,
      bridge: `{
  "pack": "📖 Ján a mačka",
  "level": "A1",
  "story": true,
  "sentences": [
    {
      "sk": "Ján býva v malom dome.",
      "en": "Ján lives in a small house.",
      "scene": "home",
      "emoji": ["👦", "🏠"],
      "words": {
        "Ján": "Ján (a name)",
        "býva": "lives (bývať)",
        "v": "in (+ locative)",
        "malom": "small — locative (malý)",
        "dome": "house — locative (dom)"
      },
      "note": "the locative case: kde? — v dome, v meste, v kaviarni"
    }
  ]
}`,
    },
    // only the translations: the phrases are those of ru (js/prompts.js promptExOf)
    uk: {from: "ru", why: "літера á",
      story: [["Ян повертається додому пізно ввечері.", ["Ян (ім'я)", "-ся (зворотна частка)", "повертає (vracať sa — повертатися)", "додому", "пізно", "увечері (večer — вечір)"]],
        ["Де мої ключі?", ["де", "є (byť)", "мої", "ключі — наз. в. мн. (kľúč)"], "kde? — де?"],
        ["Сусідка дивиться у вікно.", ["сусідка", "дивиться (pozerať)", "через (+ знах. в.)", "вікно — знах. в. (okno)"]]],
      own: ["Доброго ранку, я Ян.", ["добрий", "ранок", "я", "є — 1 ос. одн. (byť)", "Ян (ім'я)"]],
      cafe: ["Я б хотів каву з молоком.", ["хотів (chcieť)", "би", "я (допоміжне дієслово byť)", "каву — знах. в. (káva)", "з (+ оруд. в.)", "молоком — оруд. в. (mlieko)"], "s + орудний відмінок"],
      home: ["Ян живе в маленькому будинку.", ["Ян (ім'я)", "живе (bývať)", "в (+ місц. в.)", "маленькому — місц. в. (malý)", "будинку — місц. в. (dom)"], "місцевий відмінок: kde? — v dome, v meste, v kaviarni"]},
    be: {from: "ru", why: "літара á",
      story: [["Ян вяртаецца дадому позна ўвечары.", ["Ян (імя)", "-ся, -ца (зваротная часціца)", "вяртае (vracať sa — вяртацца)", "дадому", "позна", "увечары (večer — вечар)"]],
        ["Дзе мае ключы?", ["дзе", "ёсць (byť)", "мае", "ключы — наз. скл. мн. л. (kľúč)"], "kde? — дзе?"],
        ["Суседка глядзіць у акно.", ["суседка", "глядзіць (pozerať)", "праз (+ він. скл.)", "акно — він. скл. (okno)"]]],
      own: ["Добрай раніцы, я Ян.", ["добры", "раніца", "я", "ёсць — 1 ас. адз. л. (byť)", "Ян (імя)"]],
      cafe: ["Я хацеў бы каву з малаком.", ["хацеў (chcieť)", "бы", "я (дапаможны дзеяслоў byť)", "каву — він. скл. (káva)", "з (+ твор. скл.)", "малаком — твор. скл. (mlieko)"], "s + творны склон"],
      home: ["Ян жыве ў маленькім доме.", ["Ян (імя)", "жыве (bývať)", "у (+ месн. скл.)", "маленькім — месн. скл. (malý)", "доме — месн. скл. (dom)"], "месны склон: kde? — v dome, v meste, v kaviarni"]},
  },
};
