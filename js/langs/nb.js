// LT Quest — the learned language «nb» (Norwegian Bokmål, Я10). Every key is the same as in js/langs/lt.js (read its header comment).
// Like sk: Google voice only (no ttsOwn; Google's code for Norwegian is «no»), built-in lessons with Russian, Ukrainian and Belarusian translations
// (content/nb/<ntLang>/builtin.js; an English interface shows those Russian lessons, js/content.js contentUse).
// The course code is «nb» (ISO 639-1 Bokmål), not «no»: Nynorsk is another written standard.
window.LANGS = window.LANGS || {};
window.LANGS.nb = {
  available: true,
  hintOwn: /^(?:(?:en|ei|et|å) \S+|\S+ seg|ha|se ut\b.*)$/,   // js/exercises.js blankHint: a bracket of an English gloss that holds only words of the course
  content: ["ru", "uk", "be", "en"],
  code: "nb",
  name: "Norsk",
  flag: "🇳🇴",
  tts: "no",
  translateCode: "no",
  sortLocale: "nb",
  roots: true,   // js/roots/nb.js: word families for the dictionary (js/family.js)
  homo: {så: [/видел|(^|[^а-яёіїєґў])(по)?бач(ив|ил|ыў|ыл)|saw/i, "se"], vant: [/выигр|побед|вигра|выйгра|перем[оі]г|перем[оі]ж|перамо[гж]|won/i, "vinne"], lett: [/искал|шука|searched|looked/i, "lete"]},   // look-alike forms, see js/langs/lt.js
  letters: "æøå",
  // æ ø å are letters of their own (sorted after z), but a missing one is only «почти»: ø → o, å → a, æ → ae
  // (the usual stand-ins on a keyboard without them), é → e (kafé, idé)
  fold: s => s.replace(/[æÆ]/g, m => m === "æ" ? "ae" : "Ae").replace(/ø/g, "o").replace(/Ø/g, "O")
    .normalize("NFD").replace(/[̀-ͯ]/g, ""),
  vocabLevels: [["A1", 500], ["A2", 1000], ["B1", 2000], ["B2", 4000], ["C1", 8000], ["C2", 15000]],
  subWords: "at som når hvis fordi selv om mens før etter enn da siden slik så hvordan hvorfor hva hvem hvor om".split(" "),
  uiNames: {
    ru: {nom: "норвежский", nomCap: "Норвежский", prep: "норвежском", adv: "по-норвежски", pl: "норвежские", genPl: "норвежских"},
    en: {nom: "Norwegian", nomCap: "Norwegian"},
    uk: {nom: "норвезька", nomCap: "Норвезька", prep: "норвезькій", adv: "норвезькою", pl: "норвезькі", genPl: "норвезьких"},
    be: {nom: "нарвежская", nomCap: "Нарвежская", prep: "нарвежскай", adv: "па-нарвежску", pl: "нарвежскія", genPl: "нарвежскіх"},
  },
  wordForms: ["kaffe", "kaffen"],
  stopWords: ("jeg du han hun den det vi dere de meg deg ham henne oss dem min mitt mine din ditt dine sin sitt sine hans hennes var " +
    "og eller men at som om ikke ja nei sa hvem hva hvor nar hvorfor hvordan hvor mye her der en ei et er var blir ble har hadde " +
    "skal vil kan ma i pa til fra med av for om under over hos ved etter mellom veldig ogsa bare na alt alle annen hei takk").split(" "),
  commonWords: ("er jeg du han hun vi de ikke ja veldig hvor hva når hvorfor her der nå alltid ofte hjemme bra dårlig " +
    "vil har går ser vet bor jobber spiser drikker kaffe te vann brød melk hus by gate skole venn mor far barn hund katt bok " +
    "natt kveld stor liten fin god ny gammel med uten i på og men").split(" "),
  favicon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 16'><rect width='22' height='16' fill='%23BA0C2F'/><path d='M6 0h4v16H6zM0 6h22v4H0z' fill='%23fff'/><path d='M7 0h2v16H7zM0 7h22v2H0z' fill='%2300205B'/></svg>",
  hello: "Hei!",
  sample: "Bestefar drikker allerede kaffe.",
  praise: {ok: ["Riktig! ✅", "Supert! 🎉", "Bra jobba! 💪", "Veldig bra! ⭐"], bad: "Ikke helt… 😅", done: ["Supert!", "Bra!", "En gang til!"]},
  teaser: {pre: "Det er en ", word: "elg", post: " i hagen!",     // the hook of chapter 1 «Elgen i hagen» (nb-elg-2)
    gloss: {ru: "лось", en: "moose", uk: "лось", be: "лось"},
    tr: {ru: "В саду лось!", en: "There's a moose in the garden!", uk: "У саду лось!", be: "У садзе лось!"}},
  promptNames: {
    ru: {nom: "норвежский", gen: "норвежского", nomCap: "Норвежский"},
    en: {nom: "Norwegian", gen: "Norwegian", nomCap: "Norwegian"},
    uk: {nom: "норвезька", gen: "норвезької", nomCap: "Норвезька", acc: "норвезьку", adj: "норвезький"},   // acc «вчити норвезьку мову», adj «норвезький текст»
    be: {nom: "нарвежская", gen: "нарвежскай", nomCap: "Нарвежская", acc: "нарвежскую", adj: "нарвежскі"},
  },
  promptRules: {
    ru: {
      letters: "Норвежские буквы æ ø å — всегда правильно (норвежский букмол, не нюнорск).",
      lettersParen: "Норвежские буквы (æ ø å) — всегда правильно (норвежский букмол, не нюнорск).",
      typos: "Опечатки и пропущенные норвежские буквы (o вместо ø, a вместо å, ae вместо æ…)",
      split: "по запятой (или перед «og», «men»)",
    },
    en: {
      letters: "The Norwegian letters æ ø å are always correct (Norwegian Bokmål, not Nynorsk).",
      lettersParen: "The Norwegian letters (æ ø å) are always correct (Norwegian Bokmål, not Nynorsk).",
      typos: "Typos and missing Norwegian letters (o instead of ø, a instead of å, ae instead of æ…)",
      split: "at a comma (or before «og», «men»)",
    },
    uk: {
      letters: "Норвезькі літери æ ø å — завжди правильно (норвезька букмол, не нюношк).",
      lettersParen: "Норвезькі літери (æ ø å) — завжди правильно (норвезька букмол, не нюношк).",
      typos: "Одруківки й пропущені норвезькі літери (o замість ø, a замість å, ae замість æ…)",
      split: "за комою (або перед «og», «men»)",
    },
    be: {
      letters: "Нарвежскія літары æ ø å — заўсёды правільна (нарвежская букмал, не нюношк).",
      lettersParen: "Нарвежскія літары (æ ø å) — заўсёды правільна (нарвежская букмал, не нюношк).",
      typos: "Апіскі і прапушчаныя нарвежскія літары (o замест ø, a замест å, ae замест æ…)",
      split: "па косцы (або перад «og», «men»)",
    },
  },
  promptExamples: {
    ru: {
      story: {
        title: "📖 Nøklene under matta",
        level: "A2",
        story: [
          {nb: "Jonas kommer hjem sent om kvelden.", ru: "Йонас возвращается домой поздно вечером.", scene: "night", emoji: ["👨", "🌙", "🏠"],
           words: {Jonas: "Йонас (имя)", kommer: "приходит (å komme)", hjem: "домой", sent: "поздно", om: "в (о времени суток)", kvelden: "вечер — опред. ф. (en kveld)"}},
          {nb: "Hvor er nøklene mine?", ru: "Где мои ключи?", scene: "home", emoji: ["🤔", "🔑"],
           words: {Hvor: "где", er: "есть, находятся (å være)", "nøklene": "ключи — опред. ф. мн. ч. (en nøkkel)", mine: "мои (min)"}, note: "nøklene mine — притяжательное слово после существительного в определённой форме"},
          {nb: "Naboen ser ut av vinduet.", ru: "Сосед смотрит в окно.", scene: "home", emoji: ["👴", "🪟"], practice: false,
           words: {Naboen: "сосед — опред. ф. (en nabo)", ser: "смотрит (å se)", ut: "наружу", av: "из", vinduet: "окно — опред. ф. (et vindu)"}}
        ]
      },
      ownFix: {was: "God morgen, jeg heter Jorgen.", now: "God morgen, jeg heter Jørgen.", why: "буква ø"},
      ownStory: {nb: "God morgen, jeg heter Jørgen.", ru: "Доброе утро, меня зовут Йёрген.", scene: "home", emoji: ["👋", "🌅", "👨"],
        words: {God: "доброе", morgen: "утро", jeg: "я", heter: "зовусь (å hete)", "Jørgen": "Йёрген (имя)"}},
      bridgeTitle: "📖 Jonas og katten",
      playerStory: `{
  "title": "📖 Nøklene under matta",
  "level": "A2",
  "story": [
    { "nb": "Jonas kommer hjem sent om kvelden.", "ru": "Йонас возвращается домой поздно вечером.", "scene": "night", "emoji": ["👨", "🌙", "🏠"],
      "words": { "Jonas": "Йонас (имя)", "kommer": "приходит (å komme)", "hjem": "домой", "sent": "поздно", "om": "в (о времени суток)", "kvelden": "вечер — опред. ф. (en kveld)" } },
    { "nb": "Hvor er nøklene mine?", "ru": "Где мои ключи?", "scene": "home", "emoji": ["🤔", "🔑"],
      "words": { "Hvor": "где", "er": "есть, находятся (å være)", "nøklene": "ключи — опред. ф. мн. ч. (en nøkkel)", "mine": "мои (min)" }, "note": "nøklene mine — притяжательное слово после существительного в определённой форме" },
    { "nb": "Naboen ser ut av vinduet.", "ru": "Сосед смотрит в окно.", "scene": "home", "emoji": ["👴", "🪟"], "practice": false,
      "words": { "Naboen": "сосед — опред. ф. (en nabo)", "ser": "смотрит (å se)", "ut": "наружу", "av": "из", "vinduet": "окно — опред. ф. (et vindu)" } }
  ]
}`,
      pack: `{
  "pack": "☕ Café Quest #2",
  "level": "A1",
  "sentences": [
    {
      "nb": "Jeg vil gjerne ha en kaffe med melk.",
      "ru": "Я бы хотел кофе с молоком.",
      "scene": "cafe",
      "emoji": ["🙋‍♂️", "☕", "🥛"],
      "words": { "Jeg": "я", "vil": "хочу (å ville)", "gjerne": "охотно", "ha": "иметь, взять (å ha)", "en": "(неопред. артикль, муж./общ. р.)", "kaffe": "кофе (en kaffe)", "med": "с", "melk": "молоко (en melk)" },
      "note": "Jeg vil gjerne ha… — вежливое «я бы хотел…»"
    }
  ]
}`,
      bridge: `{
  "pack": "📖 Jonas og katten",
  "level": "A1",
  "story": true,
  "sentences": [
    {
      "nb": "Jonas bor i et lite hus.",
      "ru": "Йонас живёт в маленьком доме.",
      "scene": "home",
      "emoji": ["👦", "🏠"],
      "words": {
        "Jonas": "Йонас (имя)",
        "bor": "живёт (å bo)",
        "i": "в",
        "et": "(неопред. артикль, ср. р.)",
        "lite": "маленький — ср. р. (liten)",
        "hus": "дом (et hus)"
      },
      "note": "et hus — средний род: et lite hus (liten → lite)"
    }
  ]
}`,
    },
    en: {
      story: {
        title: "📖 Nøklene under matta",
        level: "A2",
        story: [
          {nb: "Jonas kommer hjem sent om kvelden.", en: "Jonas comes home late in the evening.", scene: "night", emoji: ["👨", "🌙", "🏠"],
           words: {Jonas: "Jonas (a name)", kommer: "comes (å komme)", hjem: "home", sent: "late", om: "in (time of day)", kvelden: "the evening — definite (en kveld)"}},
          {nb: "Hvor er nøklene mine?", en: "Where are my keys?", scene: "home", emoji: ["🤔", "🔑"],
           words: {Hvor: "where", er: "are (å være)", "nøklene": "the keys — definite plural (en nøkkel)", mine: "my (min)"}, note: "nøklene mine — the possessive comes after a definite noun"},
          {nb: "Naboen ser ut av vinduet.", en: "The neighbour is looking out of the window.", scene: "home", emoji: ["👴", "🪟"], practice: false,
           words: {Naboen: "the neighbour — definite (en nabo)", ser: "looks (å se)", ut: "out", av: "of", vinduet: "the window — definite (et vindu)"}}
        ]
      },
      ownFix: {was: "God morgen, jeg heter Jorgen.", now: "God morgen, jeg heter Jørgen.", why: "the letter ø"},
      ownStory: {nb: "God morgen, jeg heter Jørgen.", en: "Good morning, my name is Jørgen.", scene: "home", emoji: ["👋", "🌅", "👨"],
        words: {God: "good", morgen: "morning", jeg: "I", heter: "am called (å hete)", "Jørgen": "Jørgen (a name)"}},
      bridgeTitle: "📖 Jonas og katten",
      playerStory: `{
  "title": "📖 Nøklene under matta",
  "level": "A2",
  "story": [
    { "nb": "Jonas kommer hjem sent om kvelden.", "en": "Jonas comes home late in the evening.", "scene": "night", "emoji": ["👨", "🌙", "🏠"],
      "words": { "Jonas": "Jonas (a name)", "kommer": "comes (å komme)", "hjem": "home", "sent": "late", "om": "in (time of day)", "kvelden": "the evening — definite (en kveld)" } },
    { "nb": "Hvor er nøklene mine?", "en": "Where are my keys?", "scene": "home", "emoji": ["🤔", "🔑"],
      "words": { "Hvor": "where", "er": "are (å være)", "nøklene": "the keys — definite plural (en nøkkel)", "mine": "my (min)" }, "note": "nøklene mine — the possessive comes after a definite noun" },
    { "nb": "Naboen ser ut av vinduet.", "en": "The neighbour is looking out of the window.", "scene": "home", "emoji": ["👴", "🪟"], "practice": false,
      "words": { "Naboen": "the neighbour — definite (en nabo)", "ser": "looks (å se)", "ut": "out", "av": "of", "vinduet": "the window — definite (et vindu)" } }
  ]
}`,
      pack: `{
  "pack": "☕ Café Quest #2",
  "level": "A1",
  "sentences": [
    {
      "nb": "Jeg vil gjerne ha en kaffe med melk.",
      "en": "I would like a coffee with milk.",
      "scene": "cafe",
      "emoji": ["🙋‍♂️", "☕", "🥛"],
      "words": { "Jeg": "I", "vil": "want (å ville)", "gjerne": "gladly", "ha": "have (å ha)", "en": "a (indefinite article, common gender)", "kaffe": "coffee (en kaffe)", "med": "with", "melk": "milk (en melk)" },
      "note": "Jeg vil gjerne ha… — a polite «I would like…»"
    }
  ]
}`,
      bridge: `{
  "pack": "📖 Jonas og katten",
  "level": "A1",
  "story": true,
  "sentences": [
    {
      "nb": "Jonas bor i et lite hus.",
      "en": "Jonas lives in a small house.",
      "scene": "home",
      "emoji": ["👦", "🏠"],
      "words": {
        "Jonas": "Jonas (a name)",
        "bor": "lives (å bo)",
        "i": "in",
        "et": "a (indefinite article, neuter)",
        "lite": "small — neuter (liten)",
        "hus": "house (et hus)"
      },
      "note": "et hus is neuter: et lite hus (liten → lite)"
    }
  ]
}`,
    },
    // only the translations: the phrases are those of ru (js/prompts.js promptExOf)
    uk: {from: "ru", why: "літера ø",
      story: [["Йонас повертається додому пізно ввечері.", ["Йонас (ім'я)", "приходить (å komme)", "додому", "пізно", "у (про час доби)", "вечір — озн. ф. (en kveld)"]],
        ["Де мої ключі?", ["де", "є (å være)", "ключі — озн. ф. мн. (en nøkkel)", "мої (min)"], "nøklene mine — присвійне слово після іменника в означеній формі"],
        ["Сусід дивиться у вікно.", ["сусід — озн. ф. (en nabo)", "дивиться (å se)", "назовні", "із", "вікно — озн. ф. (et vindu)"]]],
      own: ["Доброго ранку, мене звати Йорген.", ["добрий", "ранок", "я", "звуся (å hete)", "Йорген (ім'я)"]],
      cafe: ["Я б хотів каву з молоком.", ["я", "хочу (å ville)", "охоче", "мати, взяти (å ha)", "(неозн. артикль, ч./спільн. р.)", "кава (en kaffe)", "з", "молоко (en melk)"], "Jeg vil gjerne ha… — ввічливе «я б хотів…»"],
      home: ["Йонас живе в маленькому будинку.", ["Йонас (ім'я)", "живе (å bo)", "в", "(неозн. артикль, с. р.)", "маленький — с. р. (liten)", "будинок (et hus)"], "et hus — середній рід: et lite hus (liten → lite)"]},
    be: {from: "ru", why: "літара ø",
      story: [["Ёнас вяртаецца дадому позна ўвечары.", ["Ёнас (імя)", "прыходзіць (å komme)", "дадому", "позна", "у (пра час сутак)", "вечар — азн. ф. (en kveld)"]],
        ["Дзе мае ключы?", ["дзе", "ёсць (å være)", "ключы — азн. ф. мн. л. (en nøkkel)", "мае (min)"], "nøklene mine — прыналежнае слова пасля назоўніка ў азначанай форме"],
        ["Сусед глядзіць у акно.", ["сусед — азн. ф. (en nabo)", "глядзіць (å se)", "вонкі", "з", "акно — азн. ф. (et vindu)"]]],
      own: ["Добрай раніцы, мяне завуць Ёрген.", ["добры", "раніца", "я", "завуся (å hete)", "Ёрген (імя)"]],
      cafe: ["Я хацеў бы каву з малаком.", ["я", "хачу (å ville)", "ахвотна", "мець, узяць (å ha)", "(неазн. артыкль, м./агульн. р.)", "кава (en kaffe)", "з", "малако (en melk)"], "Jeg vil gjerne ha… — ветлівае «я хацеў бы…»"],
      home: ["Ёнас жыве ў маленькім доме.", ["Ёнас (імя)", "жыве (å bo)", "у", "(неазн. артыкль, н. р.)", "маленькі — н. р. (liten)", "дом (et hus)"], "et hus — ніякі род: et lite hus (liten → lite)"]},
  },
};
