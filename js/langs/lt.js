// LT Quest — the learned language «lt» (Lithuanian): what the prompts (js/prompts.js, prompts/<ui>/*.md) need from the
// language. Я3 extends this same object (tts / sortLocale / letters / fold / vocabLevels…): keep it one plain object.
// promptNames.<ui>  — the language name in the grammatical cases the texts of that interface language need
//   (nom «литовский», gen «литовского», nomCap = nom at the start of a sentence) → {{TARGET_NOM}} {{TARGET_GEN}} {{TARGET_NOM_CAP}}
// promptRules.<ui>  — language-specific rule sentences → {{RULE_LETTERS}} {{RULE_LETTERS_PAREN}} {{RULE_TYPOS}} {{RULE_SPLIT}}
// promptExamples.<ui> — example phrases: strings go into the templates as {{EXAMPLE_<NAME>}}, objects are put into JSON
//   examples by the prompt builders (js/prompt.js, js/owntext.js); the keys of the phrases are the course code and the
//   translation language (lt / ru), as in the lesson JSON.
//   uk / be: {from: "ru", …} = only the translations of the same phrases (js/prompts.js promptExOf).
window.LANGS = window.LANGS || {};
// Я3 keys (the logic reads them through LANG, js/core.js — never a literal "lt"):
//   available     — Я6: a course the player can choose («Какой язык учишь»); content of a course: content/<code>/<ntLang>/builtin.js
//   content       — Я6: the translation languages that have content/<code>/<ntLang>/builtin.js (js/content.js)
//   code / name / flag — the course code (= the key of LANGS), the name in its own language, the flag
//   tts           — the voice language for Google translate_tts (tl=) and the voice-cache key prefix (sound.js, sw.js)
//   ttsOwn        — our own voice on the tts/ server for this language ("" / absent = Google only); key prefix tts@ttsOwn
//   translateCode — «sl» of Google Translate (the text in this language → the interface language)
//   sortLocale    — localeCompare locale of the dictionary (А–Я order)
//   letters       — the letter buttons under the typing fields (letters a Latin keyboard lacks)
//   fold          — string → the same without diacritics: «ž» = «z» is only «почти» in typing exercises, dict search
//   vocabLevels   — [[CEFR level, words known by a native-like reader at the level]…] (js/vocab.js)
//   subWords      — subordinating words of the level estimate (assessLevel, js/core.js; the server has its own copy in server/langs.js)
//   uiNames.<ui>  — Я9: the language name in the forms the INTERFACE texts need (js/i18n.js gives every t() {tgNom} {tgNomCap}
//                   {tgPrep} «на литовском» {tgAdv} «по-литовски» {tgPl} «литовские» {tgGenPl} «литовских»; en: nom / nomCap)
//   (colours)     — Я9: a course may have its own colours: <html data-course="<code>"> is set (index.html <head>, js/core.js),
//                   css/style.css «course theme» overrides the tokens for :root[data-course=<code>] (+ [data-theme=light]);
//                   no block = the «Янтарь» palette (lt). Colours stay in CSS, not in this config.
//   praise        — Я9: the game's cheers in the language: ok[] (a right answer, one at random), bad (a wrong one), done[3] (the
//                   results title: ≥ 90 % / ≥ 70 % / less) — js/play.js, js/report.js
//   stopWords     — Я9: frequent function words, lower case WITHOUT diacritics (compared with plain()): no 🔁 / «освежено» for them (js/duewords.js)
//   commonWords   — Я9: frequent A1 words: fallback distractors of exercises for a player with few phrases (js/review.js)
//   favicon       — Я9: optional, the tab icon (data: URL); none = the one of index.html (lt)
//   hello         — Я9: the greeting of the sign-in sheet («Sveiki!»; index.html has lt's) and of the intro's 1st card ({tgHello})
//   sample        — the sample phrase of the «Aa» reading settings (index.html has lt's)
//   teaser        — Я9: optional, the phrase of the start screen card {pre, word, post, gloss.<ui>, tr.<ui>} (js/teaser.js);
//                   none = the one of index.html («Bet lagamine ne jos daiktai!», lt)
//   wordForms     — Я9: two forms of one word for the text about counting exact forms ({tgForm1} / {tgForm2}, «kavą и kavos»)
//   roots         — true = there is js/roots/<code>.js (word families for «Формы» / «Однокоренные» of the dictionary, js/family.js);
//                   loaded when the dictionary is opened, it adds families / lemmas / famRules to this object
//   verbWho       — optional: (form, infinitive, gloss) → the persons of a verb form, ["1s" | "2s" | "3" | "1p" | "2p"], [] = not a personal
//                   form / not sure; the dictionary writes them after the translation («пришёл — он, она, они», js/family.js dictNt)
//                   every code is a text words.dict.who<code>; sk has its own: "3s" | "3p", the past tense "pm" | "pf" | "pn" | "pp"
//   capital       — optional: (word in lower case, its gloss) → true = it is written with a capital though not a name (de: nouns, en: I, Monday)
//   nounCaps      — optional: true = a capital inside a phrase says nothing about names (German): only the mark «(имя)» / «(название)» does
//   verbInf       — optional, with verbWho: the end of an infinitive (a piece of a RegExp), none = Lithuanian «tis?»
//   whoNotes      — optional, with verbWho: (the grammar note of a gloss, «3 л. ед. ч., сов. вид») → what is left of it beside the person
//   pron          — optional: the words for he / she / it by gender, «m» | «f» | «n» | «mn» (either) → the note «here it is a masculine word»
//                   when the translation has another gender (js/exercises.js pronNote); only forms that mean nothing else
window.LANGS.lt = {
  available: true,     // Я6: the course can be chosen (a language with a config but without `available` is a draft)
  content: ["ru", "en", "uk", "be"],     // Я6: translation languages with built-in lessons: content/lt/<ntLang>/builtin.js
  code: "lt",
  name: "Lietuvių",
  flag: "🇱🇹",
  tts: "lt",
  ttsOwn: "",   // 2026-12-25: back to the Google voice. Our Ingutė (2× slower, tts/engine.py VOICES) again = ttsOwn: "ingute-x2.r2"
  translateCode: "lt",
  sortLocale: "lt",
  pron: {m: "jis jį jo jam juo jame", f: "ji ją jos jai ja joje"},
  roots: true,   // js/roots/lt.js: word families for the dictionary (js/family.js)
  // homo: look-alike forms, two different words written the same: form → [gloss of the SECOND word, its dictionary form].
  // The dictionary makes two cards of them (js/vocab.js senseOf), «Однокоренные» takes the right family (js/family.js).
  // Only different words get here, not two wordings of one meaning («снова» / «снова, опять»): those are joined in one card.
  homo: {
    ...Object.fromEntries("kelias kelis kelių kelios keliems kelioms keliais keliose".split(" ").map(w => [w, [/нескольк|(^|[^а-яёіїєґў])(де)?кільк|некальк|several|a few/i, "keli"]])),
    ...Object.fromEntries("padėti padeda padedu padedi padedame padedate padėjo padėjau padėk padėkite padės padėsiu".split(" ").map(w => [w, [/клад|клас|полож|став|клав|клаў|покла[влс]|пакла[лс]|puts?( |$|,)|lay|place/i, "padėti"]])),
    kartus: [/(^|[^а-яёіїєґў])раз(а|ы|и|у|ів|оў)?([^а-яёіїєґў]|$)|times/i, "kartas"],
    jo: [/(^|[^а-яёіїєґў])(ага|да)([^а-яёіїєґў]|$)|^так(, (ага|гэтак))?( \(|$)|yeah|yes/i, "jo"],
    kasa: [/копа|роет|риє|капа[еюў]|рые|digs/i, "kasti"],
    palaukė: [/жда|чека|чака|wait/i, "palaukti"],
    siūlė: [/предл|пропон|прапан|offer/i, "siūlyti"],
    vertė: [/перев|перекла|translat/i, "versti"],
    keisti: [/странн|дивн|дзіўн|strange|odd|weird/i, "keistas"],
    kalti: [/винов|винн|винув|вінав|guilty/i, "kaltas"],
    verti: [/стоящ|сто[ия]т|достойн|(^|[^а-яёіїєґў])(варт|гідн|дастойн)|worth/i, "vertas"],
    prasti: [/плохи|поган|дрэнн|благі|bad|poor/i, "prastas"],
    lenkė: [/гну|згина|згіна|bent|bow/i, "lenkti"],
  },
  // atėjo → ["3"], atėjai → ["2s"]: by the ending, the infinitive tells the stem and the reflexive verbs. Not sure → [] (nothing is shown).
  verbWho(form, inf, gloss){
    const refl = /tis$/.test(inf), base = inf.replace(/tis?$/, ""), g = String(gloss || "").toLowerCase();
    if (!/ti(s)?$/.test(inf) || form === inf || form + "i" === inf || form + "is" === inf) return [];         // the infinitive, also «sustot»
    if (/падеж|[а-яё]\. ?п\.|причаст|participle|существ|noun|відмін|[иы] склон|[а-яіїєґў]\. ?в\.|скл\.|дієприкм|дзеепрым|іменник|назоўнік/.test(g)) return [];   // i18n-ignore: glosses of the lesson content (data)
    if (/(^|be|pra|su)(ly|snig|tem|auš|reikė|skaudė)$/.test(base)) return [];                                 // lyja, reikia, skauda: nobody does it
    let f = form;
    if (refl){                                                                                               // the ending without -si / -s
      const m = f.match(/^(.*(?:uo|ie|a|o|i|ė|au|ai|ei|tų))si$/) || f.match(/^(.*[mt]ė)s$/) || f.match(/^(.*[^aeiouyąęėįųū])is$/) || f.match(/^(.*k)is$/);
      if (!m) return [];
      f = m[1].replace(/uo$/, "u").replace(/([mt])ė$/, "$1e");
      if (/ie$/.test(f)) return ["2s"];
      if (/i$/.test(f) && !/[ae]i$/.test(f)) return ["3"];                                                    // ilsisi: he; you = ilsiesi
    }
    const fut = base.replace(/[sšzž]$/, "") + (/[šž]$/.test(base) ? "š" : "s"), short = fut.replace(/y(.)$/, "i$1").replace(/ū(.)$/, "u$1");
    if (f === fut || f === short) return ["3"];                                                               // ateis, bus, atveš
    if (f === fut + "i") return ["2s"];
    const imp = base.replace(/[kg]$/, "") + "k";
    if (f === imp || f === imp + "i") return ["2s"];                                                          // ateik
    if (f === base + "tų") return ["3"];
    if (f === base + "tum" || f === base + "tumei") return ["2s"];
    if (f.startsWith(base + "t") && /^t(a|as|ai|o|os|oms|am|ą|i|is|iems|us|uose|ų|oje|ame)$/.test(f.slice(base.length))
      && !/(grįž|klys|lūž|dūž|vys|trokš|slys|blykš|tykš|drįs|girs)$/.test(base)) return [];                                // parašyta, laukta: a participle; grįžta: he
    if (/([ao]nt|[iu]nt|dam)(i|is|ys|as|a|os)$/.test(f) || (/[aoi]m(a|i|as|os)$/.test(f) && !/im$/.test(base))) return [];   // einanti, eidamas, mylima
    if (/usi$/.test(f) && f !== base + "i") return [];                                                        // atsibudusi
    if (/(ome|ame|ime|ume|ėme|om|am|ėm|im)$/.test(f)) return ["1p"];
    if (/(ote|ate|ite|ėte|ute|ot|at|it|ėt)$/.test(f)) return ["2p"];
    if (/u$/.test(f)) return ["1s"];
    if (/[ae]i$/.test(f)) return ["2s"];
    if (/[aoė]$/.test(f)) return ["3"];
    if (/i$/.test(f)){
      if (/(nor|gal|myl|tur|žiūr|sėd|gird|tik|gul|stov|tyl|min|dėv|av|žyd|bud|lyd|reg|spind|pavyd|rūp|smird|čiulb|per)ė$/.test(base)) return ["2s", "3"];   // nori: you and he
      if (typeof ntUkBe === "function" && ntUkBe(g)) return /(^|[^а-яёіїєґў])(ти|ты) |шь?(ся)?([^а-яёіїєґў]|$)/.test(g.replace(/\([^)]*\)/g, "")) ? ["2s"] : [];   // Ukrainian / Belarusian «говориш», «кажаш»
      return !/шь(ся)?([^а-яёіїєґў]|$)/.test(g) && /[а-яё]т(ся)?([^а-яёіїєґў]|$)/.test(g.replace(/\([^)]*\)/g, "")) ? [] : ["2s"];                         // the gloss says «он …т» of a verb we don't know → silent
    }
    return [];
  },
  letters: "ąčęėįšųūž",
  fold: s => s.normalize("NFD").replace(/[̀-ͯ]/g, ""),
  vocabLevels: [["A1", 500], ["A2", 1000], ["B1", 2000], ["B2", 4000], ["C1", 8000], ["C2", 15000]],
  uiNames: {
    ru: {nom: "литовский", nomCap: "Литовский", prep: "литовском", adv: "по-литовски", pl: "литовские", genPl: "литовских"},
    en: {nom: "Lithuanian", nomCap: "Lithuanian"},
    uk: {nom: "литовська", nomCap: "Литовська", prep: "литовській", adv: "литовською", pl: "литовські", genPl: "литовських"},
    be: {nom: "літоўская", nomCap: "Літоўская", prep: "літоўскай", adv: "па-літоўску", pl: "літоўскія", genPl: "літоўскіх"},
  },
  wordForms: ["kavą", "kavos"],
  stopWords: ("as tu jis ji mes jus jie jos ir o bet ar ne nei taip kad kas kur kada kodel kaip kiek cia ten tai tas ta tie tos tuo sis si yra buvo bus esu esi esame esate man tau jam jai mums jums jiems mane tave ja jo ju mano tavo musu jusu savo su be is ant prie per uz apie po pries iki nuo pas tarp labai dar jau tik net gal taip pat viskas visi kitas kita labas aciu prasau").split(" "),
  commonWords: ("yra aš tu jis ji mes jūs jie ne taip labai kur kas kada kodėl čia ten dabar šiandien rytoj vakar namo namuose gerai blogai noriu turiu einu matau žinau myliu gyvenu dirbu valgau geriu kava arbata vanduo duona pienas namas miestas gatvė mokykla draugas mama tėtis vaikas šuo katė knyga diena naktis rytas vakaras didelis mažas gražus geras naujas senas su be į iš ant prie ir bet").split(" "),
  hello: "Sveiki!",
  sample: "Senelis jau geria kavą.",
  praise: {ok: ["Teisingai! ✅", "Puiku! 🎉", "Šaunu! 💪", "Labai gerai! ⭐"], bad: "Ne visai… 😅", done: ["Puiku!", "Gerai!", "Dar kartą!"]},
  subWords: "kad kuris kuri kurie kurios kurį kurią kurio kuriame nes jeigu jei kai nors todėl kadangi tačiau lyg kol".split(" "),
  promptNames: {
    ru: {nom: "литовский", gen: "литовского", nomCap: "Литовский"},
    en: {nom: "Lithuanian", gen: "Lithuanian", nomCap: "Lithuanian"},
    uk: {nom: "литовська", gen: "литовської", nomCap: "Литовська", acc: "литовську", adj: "литовський"},   // acc «вчити литовську мову», adj «литовський текст»
    be: {nom: "літоўская", gen: "літоўскай", nomCap: "Літоўская", acc: "літоўскую", adj: "літоўскі"},
  },
  promptRules: {
    ru: {
      letters: "Литовские буквы ą č ę ė į š ų ū ž — всегда правильно.",
      lettersParen: "Литовские буквы (ą č ę ė į š ų ū ž) — всегда правильно.",
      typos: "Опечатки и пропущенные литовские буквы (a вместо ą, s вместо š, e вместо ė…)",
      split: "по запятой (или перед «ir», «bet»)",
    },
    en: {
      letters: "The Lithuanian letters ą č ę ė į š ų ū ž are always correct.",
      lettersParen: "The Lithuanian letters (ą č ę ė į š ų ū ž) are always correct.",
      typos: "Typos and missing Lithuanian letters (a instead of ą, s instead of š, e instead of ė…)",
      split: "at a comma (or before «ir», «bet»)",
    },
    uk: {
      letters: "Литовські літери ą č ę ė į š ų ū ž — завжди правильно.",
      lettersParen: "Литовські літери (ą č ę ė į š ų ū ž) — завжди правильно.",
      typos: "Одруківки й пропущені литовські літери (a замість ą, s замість š, e замість ė…)",
      split: "за комою (або перед «ir», «bet»)",
    },
    be: {
      letters: "Літоўскія літары ą č ę ė į š ų ū ž — заўсёды правільна.",
      lettersParen: "Літоўскія літары (ą č ę ė į š ų ū ž) — заўсёды правільна.",
      typos: "Апіскі і прапушчаныя літоўскія літары (a замест ą, s замест š, e замест ė…)",
      split: "па косцы (або перад «ir», «bet»)",
    },
  },
  promptExamples: {
    ru: {
      // the story example of «📋 Промпт для ChatGPT» (JSON.stringify'ed by js/prompt.js)
      story: {
        title: "📖 Raktai po kilimėliu",
        level: "A2",
        story: [
          {lt: "Jonas grįžta namo vėlai vakare.", ru: "Йонас возвращается домой поздно вечером.", scene: "night", emoji: ["👨", "🌙", "🏠"],
           words: {Jonas: "Йонас (имя)", "grįžta": "возвращается (grįžti)", namo: "домой", "vėlai": "поздно", vakare: "вечером — местн. п. (vakaras)"}},
          {lt: "Kur mano raktai?", ru: "Где мои ключи?", scene: "home", emoji: ["🤔", "🔑"],
           words: {Kur: "где", mano: "мой, мои", raktai: "ключи — им. п. мн. ч. (raktas)"}, note: "kur? — где?"},
          {lt: "Kaimynė žiūri pro langą.", ru: "Соседка смотрит в окно.", scene: "home", emoji: ["👵", "🪟"], practice: false,
           words: {"Kaimynė": "соседка", "žiūri": "смотрит (žiūrėti)", pro: "через, сквозь (+ вин. п.)", "langą": "окно — вин. п. (langas)"}}
        ]
      },
      // «📝 Мой текст»: one fix and one phrase of the example
      ownFix: {was: "Labas rytas, as Jonas.", now: "Labas rytas, aš Jonas.", why: "буква š"},
      ownStory: {lt: "Labas rytas, aš Jonas.", ru: "Доброе утро, я Йонас.", scene: "home", emoji: ["👋", "🌅", "👨"],
        words: {Labas: "добрый", rytas: "утро", "aš": "я", Jonas: "Йонас (имя)"}},
      // hand-formatted blocks of PLAYER_PROMPT.md / CHATGPT_INSTRUCTIONS.md / BRIDGE_PROMPT.md
      bridgeTitle: "📖 Jonas ir katinas",
      playerStory: `{
  "title": "📖 Raktai po kilimėliu",
  "level": "A2",
  "story": [
    { "lt": "Jonas grįžta namo vėlai vakare.", "ru": "Йонас возвращается домой поздно вечером.", "scene": "night", "emoji": ["👨", "🌙", "🏠"],
      "words": { "Jonas": "Йонас (имя)", "grįžta": "возвращается (grįžti)", "namo": "домой", "vėlai": "поздно", "vakare": "вечером — местн. п. (vakaras)" } },
    { "lt": "Kur mano raktai?", "ru": "Где мои ключи?", "scene": "home", "emoji": ["🤔", "🔑"],
      "words": { "Kur": "где", "mano": "мой, мои", "raktai": "ключи — им. п. мн. ч. (raktas)" }, "note": "kur? — где?" },
    { "lt": "Kaimynė žiūri pro langą.", "ru": "Соседка смотрит в окно.", "scene": "home", "emoji": ["👵", "🪟"], "practice": false,
      "words": { "Kaimynė": "соседка", "žiūri": "смотрит (žiūrėti)", "pro": "через, сквозь (+ вин. п.)", "langą": "окно — вин. п. (langas)" } }
  ]
}`,
      pack: `{
  "pack": "☕ Café Quest #2",
  "level": "A1",
  "sentences": [
    {
      "lt": "Norėčiau kavos su pienu.",
      "ru": "Я бы хотел кофе с молоком.",
      "scene": "cafe",
      "emoji": ["🙋‍♂️", "☕", "🥛"],
      "words": { "Norėčiau": "я бы хотел", "kavos": "кофе — род. п. (kava)", "su": "с (+ твор. п.)", "pienu": "молоком — твор. п. (pienas)" },
      "note": "su + творительный падеж"
    }
  ]
}`,
      bridge: `{
  "pack": "📖 Jonas ir katinas",
  "level": "A1",
  "story": true,
  "sentences": [
    {
      "lt": "Jonas gyvena mažame name.",
      "ru": "Йонас живёт в маленьком доме.",
      "scene": "home",
      "emoji": ["👦", "🏠"],
      "words": {
        "Jonas": "Йонас (имя)",
        "gyvena": "живёт (gyventi)",
        "mažame": "маленьком — местный падеж (mažas)",
        "name": "доме — местный падеж (namas)"
      },
      "note": "местный падеж: kur? — name, mieste, kavinėje"
    }
  ]
}`,
    },
    en: {
      // the same examples with English translations (the keys of a phrase are the course code and the translation language: lt / en)
      story: {
        title: "📖 Raktai po kilimėliu",
        level: "A2",
        story: [
          {lt: "Jonas grįžta namo vėlai vakare.", en: "Jonas comes home late in the evening.", scene: "night", emoji: ["👨", "🌙", "🏠"],
           words: {Jonas: "Jonas (a name)", "grįžta": "comes back (grįžti)", namo: "home", "vėlai": "late", vakare: "in the evening — locative (vakaras)"}},
          {lt: "Kur mano raktai?", en: "Where are my keys?", scene: "home", emoji: ["🤔", "🔑"],
           words: {Kur: "where", mano: "my", raktai: "keys — nominative plural (raktas)"}, note: "kur? — where?"},
          {lt: "Kaimynė žiūri pro langą.", en: "The neighbor is looking out of the window.", scene: "home", emoji: ["👵", "🪟"], practice: false,
           words: {"Kaimynė": "neighbor (f.)", "žiūri": "looks (žiūrėti)", pro: "through (+ accusative)", "langą": "window — accusative (langas)"}}
        ]
      },
      ownFix: {was: "Labas rytas, as Jonas.", now: "Labas rytas, aš Jonas.", why: "the letter š"},
      ownStory: {lt: "Labas rytas, aš Jonas.", en: "Good morning, I am Jonas.", scene: "home", emoji: ["👋", "🌅", "👨"],
        words: {Labas: "good", rytas: "morning", "aš": "I", Jonas: "Jonas (a name)"}},
      bridgeTitle: "📖 Jonas ir katinas",
      playerStory: `{
  "title": "📖 Raktai po kilimėliu",
  "level": "A2",
  "story": [
    { "lt": "Jonas grįžta namo vėlai vakare.", "en": "Jonas comes home late in the evening.", "scene": "night", "emoji": ["👨", "🌙", "🏠"],
      "words": { "Jonas": "Jonas (a name)", "grįžta": "comes back (grįžti)", "namo": "home", "vėlai": "late", "vakare": "in the evening — locative (vakaras)" } },
    { "lt": "Kur mano raktai?", "en": "Where are my keys?", "scene": "home", "emoji": ["🤔", "🔑"],
      "words": { "Kur": "where", "mano": "my", "raktai": "keys — nominative plural (raktas)" }, "note": "kur? — where?" },
    { "lt": "Kaimynė žiūri pro langą.", "en": "The neighbor is looking out of the window.", "scene": "home", "emoji": ["👵", "🪟"], "practice": false,
      "words": { "Kaimynė": "neighbor (f.)", "žiūri": "looks (žiūrėti)", "pro": "through (+ accusative)", "langą": "window — accusative (langas)" } }
  ]
}`,
      pack: `{
  "pack": "☕ Café Quest #2",
  "level": "A1",
  "sentences": [
    {
      "lt": "Norėčiau kavos su pienu.",
      "en": "I would like coffee with milk.",
      "scene": "cafe",
      "emoji": ["🙋‍♂️", "☕", "🥛"],
      "words": { "Norėčiau": "I would like", "kavos": "coffee — genitive (kava)", "su": "with (+ instrumental)", "pienu": "milk — instrumental (pienas)" },
      "note": "su + the instrumental case"
    }
  ]
}`,
      bridge: `{
  "pack": "📖 Jonas ir katinas",
  "level": "A1",
  "story": true,
  "sentences": [
    {
      "lt": "Jonas gyvena mažame name.",
      "en": "Jonas lives in a small house.",
      "scene": "home",
      "emoji": ["👦", "🏠"],
      "words": {
        "Jonas": "Jonas (a name)",
        "gyvena": "lives (gyventi)",
        "mažame": "small — locative (mažas)",
        "name": "house — locative (namas)"
      },
      "note": "the locative case: kur? — name, mieste, kavinėje"
    }
  ]
}`,
    },
    // only the translations: the phrases are those of ru (js/prompts.js promptExOf)
    uk: {from: "ru", why: "літера š",
      story: [["Йонас повертається додому пізно ввечері.", ["Йонас (ім'я)", "повертається (grįžti)", "додому", "пізно", "увечері — місц. в. (vakaras)"]],
        ["Де мої ключі?", ["де", "мій, мої", "ключі — наз. в. мн. (raktas)"], "kur? — де?"],
        ["Сусідка дивиться у вікно.", ["сусідка", "дивиться (žiūrėti)", "через, крізь (+ знах. в.)", "вікно — знах. в. (langas)"]]],
      own: ["Доброго ранку, я Йонас.", ["добрий", "ранок", "я", "Йонас (ім'я)"]],
      cafe: ["Я б хотів кави з молоком.", ["я б хотів", "кави — род. в. (kava)", "з (+ оруд. в.)", "молоком — оруд. в. (pienas)"], "su + орудний відмінок"],
      home: ["Йонас живе в маленькому будинку.", ["Йонас (ім'я)", "живе (gyventi)", "маленькому — місц. в. (mažas)", "будинку — місц. в. (namas)"], "місцевий відмінок: kur? — name, mieste, kavinėje"]},
    be: {from: "ru", why: "літара š",
      story: [["Ёнас вяртаецца дадому позна ўвечары.", ["Ёнас (імя)", "вяртаецца (grįžti)", "дадому", "позна", "увечары — месн. скл. (vakaras)"]],
        ["Дзе мае ключы?", ["дзе", "мой, мае", "ключы — наз. скл. мн. л. (raktas)"], "kur? — дзе?"],
        ["Суседка глядзіць у акно.", ["суседка", "глядзіць (žiūrėti)", "праз, скрозь (+ він. скл.)", "акно — він. скл. (langas)"]]],
      own: ["Добрай раніцы, я Ёнас.", ["добры", "раніца", "я", "Ёнас (імя)"]],
      cafe: ["Я хацеў бы кавы з малаком.", ["я хацеў бы", "кавы — род. скл. (kava)", "з (+ твор. скл.)", "малаком — твор. скл. (pienas)"], "su + творны склон"],
      home: ["Ёнас жыве ў маленькім доме.", ["Ёнас (імя)", "жыве (gyventi)", "маленькім — месн. скл. (mažas)", "доме — месн. скл. (namas)"], "месны склон: kur? — name, mieste, kavinėje"]},
  },
};
