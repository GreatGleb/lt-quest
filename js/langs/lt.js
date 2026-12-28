// LT Quest — the learned language «lt» (Lithuanian): what the prompts (js/prompts.js, prompts/<ui>/*.md) need from the
// language. Я3 extends this same object (tts / sortLocale / letters / fold / vocabLevels…): keep it one plain object.
// promptNames.<ui>  — the language name in the grammatical cases the texts of that interface language need
//   (nom «литовский», gen «литовского», nomCap = nom at the start of a sentence) → {{TARGET_NOM}} {{TARGET_GEN}} {{TARGET_NOM_CAP}}
// promptRules.<ui>  — language-specific rule sentences → {{RULE_LETTERS}} {{RULE_LETTERS_PAREN}} {{RULE_TYPOS}} {{RULE_SPLIT}}
// promptExamples.<ui> — example phrases: strings go into the templates as {{EXAMPLE_<NAME>}}, objects are put into JSON
//   examples by the prompt builders (js/prompt.js, js/owntext.js); the keys of the phrases are the course code and the
//   translation language (lt / ru), as in the lesson JSON.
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
window.LANGS.lt = {
  available: true,     // Я6: the course can be chosen (a language with a config but without `available` is a draft)
  content: ["ru", "en"],     // Я6: translation languages with built-in lessons: content/lt/<ntLang>/builtin.js
  code: "lt",
  name: "Lietuvių",
  flag: "🇱🇹",
  tts: "lt",
  ttsOwn: "",   // 2026-12-25: back to the Google voice. Our Ingutė (2× slower, tts/engine.py VOICES) again = ttsOwn: "ingute-x2.r2"
  translateCode: "lt",
  sortLocale: "lt",
  roots: true,   // js/roots/lt.js: word families for the dictionary (js/family.js)
  // homo: look-alike forms, two different words written the same: form → [gloss of the SECOND word, its dictionary form].
  // The dictionary makes two cards of them (js/dict.js dictSense), «Однокоренные» takes the right family (js/family.js).
  // Only different words get here, not two wordings of one meaning («снова» / «снова, опять»): those are joined in one card.
  homo: {
    ...Object.fromEntries("kelias kelis kelių kelios keliems kelioms keliais keliose".split(" ").map(w => [w, [/нескольк|several|a few/i, "keli"]])),
    ...Object.fromEntries("padėti padeda padedu padedi padedame padedate padėjo padėjau padėk padėkite padės padėsiu".split(" ").map(w => [w, [/клад|клас|полож|став|puts?( |$|,)|lay|place/i, "padėti"]])),
    kartus: [/(^|[^а-яё])раз(а|ы)?([^а-яё]|$)|times/i, "kartas"],
    jo: [/(^|[^а-яё])(ага|да)([^а-яё]|$)|yeah|yes/i, "jo"],
    kasa: [/копа|роет|digs/i, "kasti"],
    palaukė: [/жда|wait/i, "palaukti"],
    siūlė: [/предл|offer/i, "siūlyti"],
    vertė: [/перев|translat/i, "versti"],
    keisti: [/странн|strange|odd|weird/i, "keistas"],
    kalti: [/винов|guilty/i, "kaltas"],
    verti: [/стоящ|сто[ия]т|достойн|worth/i, "vertas"],
    prasti: [/плохи|bad|poor/i, "prastas"],
    lenkė: [/гну|bent|bow/i, "lenkti"],
  },
  letters: "ąčęėįšųūž",
  fold: s => s.normalize("NFD").replace(/[̀-ͯ]/g, ""),
  vocabLevels: [["A1", 500], ["A2", 1000], ["B1", 2000], ["B2", 4000], ["C1", 8000], ["C2", 15000]],
  uiNames: {
    ru: {nom: "литовский", nomCap: "Литовский", prep: "литовском", adv: "по-литовски", pl: "литовские", genPl: "литовских"},
    en: {nom: "Lithuanian", nomCap: "Lithuanian"},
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
  },
};
