// LT Quest — the learned language «en» (English). Every key is the same as in js/langs/lt.js (read its header comment).
// Google voice only (no ttsOwn). available: false = a draft: the course is not offered yet (tests switch it on: mksite.sh --en).
// American spelling and words, the British flag and its colours (Gleb, 2026-12-31). Never explained in English: the English
// interface shows the Russian translations and prompts (js/i18n.js uiPromptLang), the Ukrainian and Belarusian ones their own.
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
  content: ["ru", "uk", "be"],
  code: "en",
  name: "English",
  flag: "🇬🇧",
  tts: "en",
  translateCode: "en",
  sortLocale: "en",
  // «I» and its short forms, the days, languages: a capital, but not a name
  capital: (w, g) => /^(i|i'(m|ll|ve|d)|(mon|tues|wednes|thurs|fri|satur|sun)day|january|february|april|june|july|august|september|october|november|december|english|american|british|russian|lithuanian|ukrainian|french|spanish|italian|chinese|japanese|norwegian|european|christmas)$/.test(w)
    || (w === "march" && /март|берез(ень|ня)|сакавік/i.test(g)) || (w === "may" && /(^|[^а-яёіїєґў])(ма[йяею]|трав(ень|ня))([^а-яёіїєґў]|$)/i.test(g)) || (/^(polish|german)$/.test(w) && /польск|поляк|немец|польськ|паляк|німец|німк|нямец|немк/i.test(g)),
  // i18n-ignore: glosses of the lesson content (data)
  homo: {
    left: [/лев|слева|(^|[^а-яёіїєґў])(з|на)?лів/i, "left"],                 // leave → left / the left side
    saw: [/(^|[^а-яёіїєґў])(пил(а|ы|у|ой|е|и|ою|ка|ку)|піл(а|ы|у|ой|ка|ку))([^а-яёіїєґў]|$)/i, "saw"],
    can: [/банк|бляшан/i, "can"],
    like: [/(^|[^а-яёіїєґў])(как|словно|як|наче|неначе|немов|мов|нібы|нібыта)([^а-яёіїєґў]|$)|похож|схож|подібн|падобн/i, "like"],
    kind: [/добр/i, "kind"],
    watch: [/час(ы|ов)|годинник|гадзіннік/i, "watch"],
    right: [/справа|направ[оа]|праворуч|(^|[^а-яёіїєґў])прав(ый|ая|ое|ые|ой|ого|ую|ом|ым|ых|ий|е|і|им|их|ої|ою|ому|ы|ае|ыя|ага|ай)([^а-яёіїєґў]|$)/i, "right"],
    // a name in the book / the same common word: Big Ben / big, the cat Biscuit / a biscuit, Bonfire Night / a bonfire
    ...Object.fromEntries(["big", "biscuit", "bonfire", "night", "king"].map(w => [w, [/\((имя|название|ім'я|імя|назва)/i, w[0].toUpperCase() + w.slice(1)]])),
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
    uk: {nom: "англійська", gen: "англійської", nomCap: "Англійська", acc: "англійську", adj: "англійський"},   // acc «вчити англійську мову», adj «англійський текст»
    be: {nom: "англійская", gen: "англійскай", nomCap: "Англійская", acc: "англійскую", adj: "англійскі"},
  },
  promptRules: {
    ru: {
      letters: "Английский — американский вариант: color, apartment, elevator. Короткая форма — одно слово: don't, I'm. Фразовый глагол get up: get — «встаю (get up)», up — «(часть глагола get up)»; прошедшее время: went — «пошёл (go)».",
      lettersParen: "Английский — американский вариант (color, apartment). Короткая форма — одно слово: don't, I'm. Фразовый глагол get up: get — «встаю (get up)», up — «(часть глагола get up)»; прошедшее время: went — «пошёл (go)».",
      typos: "Опечатки и пропущенные апострофы (dont вместо don't, im вместо I'm…)",
      words: "Короткая форма — одно слово: don't, I'm. Фразовый глагол get up: get — «встаю (get up)», up — «(часть глагола get up)»; прошедшее время: went — «пошёл (go)».",
      split: "по запятой (или перед «and», «but»)",
    },
    uk: {
      letters: "Англійська — американський варіант: color, apartment, elevator. Коротка форма — одне слово: don't, I'm. Фразове дієслово get up: get — «встаю (get up)», up — «(частина дієслова get up)»; минулий час: went — «пішов (go)».",
      lettersParen: "Англійська — американський варіант (color, apartment). Коротка форма — одне слово: don't, I'm. Фразове дієслово get up: get — «встаю (get up)», up — «(частина дієслова get up)»; минулий час: went — «пішов (go)».",
      typos: "Одруківки й пропущені апострофи (dont замість don't, im замість I'm…)",
      words: "Коротка форма — одне слово: don't, I'm. Фразове дієслово get up: get — «встаю (get up)», up — «(частина дієслова get up)»; минулий час: went — «пішов (go)».",
      split: "за комою (або перед «and», «but»)",
    },
    be: {
      letters: "Англійская — амерыканскі варыянт: color, apartment, elevator. Кароткая форма — адно слова: don't, I'm. Фразавы дзеяслоў get up: get — «устаю (get up)», up — «(частка дзеяслова get up)»; прошлы час: went — «пайшоў (go)».",
      lettersParen: "Англійская — амерыканскі варыянт (color, apartment). Кароткая форма — адно слова: don't, I'm. Фразавы дзеяслоў get up: get — «устаю (get up)», up — «(частка дзеяслова get up)»; прошлы час: went — «пайшоў (go)».",
      typos: "Апіскі і прапушчаныя апострафы (dont замест don't, im замест I'm…)",
      words: "Кароткая форма — адно слова: don't, I'm. Фразавы дзеяслоў get up: get — «устаю (get up)», up — «(частка дзеяслова get up)»; прошлы час: went — «пайшоў (go)».",
      split: "па косцы (або перад «and», «but»)",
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
    // only the translations: the phrases are those of ru (js/prompts.js promptExOf)
    uk: {from: "ru", why: "апостроф: I'm = I am",
      story: [["Джон приходить додому пізно вночі.", ["Джон (ім'я)", "приходить (come)", "додому", "пізно", "у", "ніч"], "he / she / it: дієслово має -s — John comes"],
        ["Де мої ключі?", ["де", "є (be)", "мої", "ключі — мн. (key)"]],
        ["Сусідка дивиться у вікно.", ["(озн. артикль)", "сусід, сусідка", "дивиться (look)", "назовні, із", "(озн. артикль)", "вікно"]]],
      own: ["Доброго ранку, я Джон Сміт.", ["добрий", "ранок", "я (I am)", "Джон (ім'я)", "Сміт (ім'я; прізвище)"]],
      cafe: ["Я б хотів каву з молоком.", ["я б (I would)", "хотів, подобатися (I'd like = я б хотів)", "(неозн. артикль)", "кава", "з", "молоко"], "I'd like… — ввічливе «я б хотів…»"],
      home: ["Джон живе в маленькому будинку.", ["Джон (ім'я)", "живе (live)", "в", "(неозн. артикль)", "маленький", "будинок"], "a small house: артикль стоїть перед прикметником"]},
    be: {from: "ru", why: "апостраф: I'm = I am",
      story: [["Джон прыходзіць дадому позна ўначы.", ["Джон (імя)", "прыходзіць (come)", "дадому", "позна", "у", "ноч"], "he / she / it: дзеяслоў мае -s — John comes"],
        ["Дзе мае ключы?", ["дзе", "ёсць (be)", "мае", "ключы — мн. л. (key)"]],
        ["Суседка глядзіць у акно.", ["(азн. артыкль)", "сусед, суседка", "глядзіць (look)", "вонкі, з", "(азн. артыкль)", "акно"]]],
      own: ["Добрай раніцы, я Джон Сміт.", ["добры", "раніца", "я (I am)", "Джон (імя)", "Сміт (імя; прозвішча)"]],
      cafe: ["Я хацеў бы каву з малаком.", ["я б (I would)", "хацеў, падабацца (I'd like = я хацеў бы)", "(неазн. артыкль)", "кава", "з", "малако"], "I'd like… — ветлівае «я хацеў бы…»"],
      home: ["Джон жыве ў маленькім доме.", ["Джон (імя)", "жыве (live)", "у", "(неазн. артыкль)", "маленькі", "дом"], "a small house: артыкль стаіць перад прыметнікам"]},
  },
};
})();
