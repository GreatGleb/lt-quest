// LT Quest — the learned language «en» (English). Every key is the same as in js/langs/lt.js (read its header comment).
// Google voice only (no ttsOwn). available: false = a draft: the course is not offered yet (tests switch it on: mksite.sh --en).
// American spelling and words, the British flag and its colours (Gleb, 2026-12-31). Translations and prompts are always Russian,
// also in the English interface (js/i18n.js uiPromptLang).
window.LANGS = window.LANGS || {};
(() => {
const J = o => JSON.stringify(o, null, 2);
const promptEx = (title, bridgeTitle, story, ownFix, ownStory, cafe, home) => ({
  story: {title, level: "A2", story}, ownFix, ownStory, bridgeTitle,
  playerStory: J({title, level: "A2", story}),
  pack: J({pack: "☕ Café Quest #2", level: "A1", sentences: [cafe]}),
  bridge: J({pack: bridgeTitle, level: "A1", story: true, sentences: [home]}),
});
window.LANGS.en = {
  available: false,
  content: ["ru"],
  code: "en",
  name: "English",
  flag: "🇬🇧",
  tts: "en",
  translateCode: "en",
  sortLocale: "en",
  // «I» and its short forms, the days, languages: a capital, but not a name
  capital: (w, g) => /^(i|i'(m|ll|ve|d)|(mon|tues|wednes|thurs|fri|satur|sun)day|january|february|april|june|july|august|september|october|november|december|english|american|british|russian|lithuanian|ukrainian|french|spanish|italian|chinese|japanese|norwegian|european|christmas)$/.test(w)
    || (w === "march" && /март/i.test(g)) || (w === "may" && /(^|[^а-яё])ма[йяею]([^а-яё]|$)/i.test(g)) || (/^(polish|german)$/.test(w) && /польск|поляк|немец/i.test(g)),
  // i18n-ignore: glosses of the lesson content (data)
  homo: {
    left: [/лев|слева/i, "left"],                 // leave → left / the left side
    saw: [/(^|[^а-яё])пил(а|ы|у|ой|е)([^а-яё]|$)/i, "saw"],
    can: [/банк/i, "can"],
    like: [/(^|[^а-яё])(как|словно)([^а-яё]|$)|похож/i, "like"],
    kind: [/добр/i, "kind"],
    watch: [/час(ы|ов)/i, "watch"],
    right: [/справа|направо|(^|[^а-яё])прав(ый|ая|ое|ые|ой|ого|ую|ом|ым|ых)([^а-яё]|$)/i, "right"],
    // a name in the book / the same common word: Big Ben / big, the cat Biscuit / a biscuit, Bonfire Night / a bonfire
    ...Object.fromEntries(["big", "biscuit", "bonfire", "night", "king"].map(w => [w, [/\((имя|название)/i, w[0].toUpperCase() + w.slice(1)]])),
  },   // look-alike forms, see js/langs/lt.js
  letters: "",
  ruKeys: {"э": "'"},   // i18n-ignore: the key of the apostrophe in the Russian layout
  // dont ≈ don't («почти»), but its / it's, were / we're, well / we'll are different words
  fold: s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[a-z]+(?:'[a-z]+)+/gi, w => /^(it's|we're|we'll|we'd|she'll|she'd|he'll|i'll|i'd)$/i.test(w) ? w : w.replace(/'/g, "")),
  vocabLevels: [["A1", 500], ["A2", 1000], ["B1", 2000], ["B2", 4000], ["C1", 8000], ["C2", 15000]],
  subWords: "that which whom whose when while if because although though unless until before after since whether".split(" "),
  uiNames: {
    ru: {nom: "английский", nomCap: "Английский", prep: "английском", adv: "по-английски", pl: "английские", genPl: "английских"},
    en: {nom: "English", nomCap: "English"},
    uk: {nom: "англійська", nomCap: "Англійська", prep: "англійській", adv: "англійською", pl: "англійські", genPl: "англійських"},
    be: {nom: "англійская", nomCap: "Англійская", prep: "англійскай", adv: "па-англійску", pl: "англійскія", genPl: "англійскіх"},
  },
  wordForms: ["go", "went"],
  stopWords: "i you he she it we they me him her us them my your his its our their mine yours a an the and or but if that this these those not no yes who what where when why how here there is are am was were be been being do does did dont doesnt didnt have has had will would can could cant wont im youre hes shes theyre isnt arent wasnt werent thats whats theres lets youve weve theyve to of in on at for from with by about into over under up down out off as so too also just only very then now than some any all ive it's we're we'll we'd she'll she'd he'll i'll i'd".split(" "),
  commonWords: "is am are I you he she we they not yes very where what when why here there now today tomorrow always often home well bad want have go see know live work eat drink coffee tea water bread milk house city street school friend mom dad child dog cat book night evening big small good nice new old with without in on and but".split(" "),
  favicon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 30'><path d='M0 0h60v30H0z' fill='%23012169'/><path d='M0 0l60 30M60 0L0 30' stroke='%23fff' stroke-width='6'/><path d='M0 0l60 30M60 0L0 30' stroke='%23c8102e' stroke-width='2.5'/><path d='M30 0v30M0 15h60' stroke='%23fff' stroke-width='10'/><path d='M30 0v30M0 15h60' stroke='%23c8102e' stroke-width='6'/></svg>",
  hello: "Hi!",
  sample: "Grandpa is already drinking coffee.",
  praise: {ok: ["Correct! ✅", "Great! 🎉", "Well done! 💪", "Very good! ⭐"], bad: "Not quite… 😅", done: ["Great!", "Good!", "One more time!"]},
  teaser: {pre: "There's a ", word: "guard", post: " in the kitchen!",     // the hook of chapter 1 «The Guard in the Kitchen»
    gloss: {ru: "гвардеец", en: "гвардеец", uk: "гвардієць", be: "гвардзеец"},
    tr: {ru: "На кухне гвардеец!", en: "На кухне гвардеец!", uk: "На кухні гвардієць!", be: "На кухні гвардзеец!"}},
  promptNames: {
    ru: {nom: "английский", gen: "английского", nomCap: "Английский"},
    en: {nom: "English", gen: "English", nomCap: "English"},
  },
  promptRules: {
    ru: {
      letters: "Английский — американский вариант: color, apartment, elevator. Короткая форма — одно слово: don't, I'm. Фразовый глагол get up: get — «встаю (get up)», up — «(часть глагола get up)»; прошедшее время: went — «пошёл (go)».",
      lettersParen: "Английский — американский вариант (color, apartment). Короткая форма — одно слово: don't, I'm. Фразовый глагол get up: get — «встаю (get up)», up — «(часть глагола get up)»; прошедшее время: went — «пошёл (go)».",
      typos: "Опечатки и пропущенные апострофы (dont вместо don't, im вместо I'm…)",
      words: "Короткая форма — одно слово: don't, I'm. Фразовый глагол get up: get — «встаю (get up)», up — «(часть глагола get up)»; прошедшее время: went — «пошёл (go)».",
      split: "по запятой (или перед «and», «but»)",
    },
  },
  promptExamples: {
    ru: promptEx("📖 The Keys Under the Mat", "📖 John and the Cat", [
      {"en": "John comes home late at night.", "ru": "Джон приходит домой поздно ночью.", "scene": "night", "emoji": ["👨", "🌙", "🏠"], "words": {"John": "Джон (имя)", "comes": "приходит (come)", "home": "домой", "late": "поздно", "at": "в", "night": "ночь"}, "note": "he / she / it: у глагола -s — John comes"},
      {"en": "Where are my keys?", "ru": "Где мои ключи?", "scene": "home", "emoji": ["🤔", "🔑"], "words": {"Where": "где", "are": "есть, находятся (be)", "my": "мои", "keys": "ключи — мн. ч. (key)"}},
      {"en": "The neighbor looks out the window.", "ru": "Соседка смотрит в окно.", "scene": "home", "emoji": ["👵", "🪟"], "practice": false, "words": {"The": "(опред. артикль)", "neighbor": "сосед, соседка", "looks": "смотрит (look)", "out": "наружу, из", "the": "(опред. артикль)", "window": "окно"}},
    ], {was: "Good morning, Im John Smith.", now: "Good morning, I'm John Smith.", why: "апостроф: I'm = I am"},
      {"en": "Good morning, I'm John Smith.", "ru": "Доброе утро, я Джон Смит.", "scene": "home", "emoji": ["👋", "🌅", "👨"], "words": {"Good": "доброе", "morning": "утро", "I'm": "я (I am)", "John": "Джон (имя)", "Smith": "Смит (имя; фамилия)"}},
      {"en": "I'd like a coffee with milk.", "ru": "Я бы хотел кофе с молоком.", "scene": "cafe", "emoji": ["🙋‍♂️", "☕", "🥛"], "words": {"I'd": "я бы (I would)", "like": "хотел, нравится (I'd like = я бы хотел)", "a": "(неопред. артикль)", "coffee": "кофе", "with": "с", "milk": "молоко"}, "note": "I'd like… — вежливое «я бы хотел…»"},
      {"en": "John lives in a small house.", "ru": "Джон живёт в маленьком доме.", "scene": "home", "emoji": ["👦", "🏠"], "words": {"John": "Джон (имя)", "lives": "живёт (live)", "in": "в", "a": "(неопред. артикль)", "small": "маленький", "house": "дом"}, "note": "a small house: артикль стоит перед прилагательным"}),
  },
};
})();
