// LT Quest — the learned language «de» (German). Every key is the same as in js/langs/lt.js (read its header comment).
// Google voice only (no ttsOwn). available: false = a draft: the course is not offered yet (tests switch it on: mksite.sh --de).
// German nouns are written with a capital everywhere: capital / nounCaps below (tiles, the dictionary, names).
window.LANGS = window.LANGS || {};
(() => {
const J = o => JSON.stringify(o, null, 2);
const promptEx = (title, bridgeTitle, story, ownFix, ownStory, cafe, home) => ({
  story: {title, level: "A2", story}, ownFix, ownStory, bridgeTitle,
  playerStory: J({title, level: "A2", story}),
  pack: J({pack: "☕ Café Quest #2", level: "A1", sentences: [cafe]}),
  bridge: J({pack: bridgeTitle, level: "A1", story: true, sentences: [home]}),
});
window.LANGS.de = {
  available: false,
  content: ["ru"],
  code: "de",
  name: "Deutsch",
  flag: "🇩🇪",
  tts: "de",
  translateCode: "de",
  sortLocale: "de",
  // a noun: its gloss names it with the article, «собака (der Hund)»; Sie / Ihnen «Вы» (not sie «она, они»). i18n-ignore: glosses of the lesson content (data)
  nounCaps: true,
  capital: (w, g) => /\((?:[^()]*[\s,;])?(?:der|die|das)\s+\p{Lu}/u.test(g) || (/^(sie|ihnen)$/.test(w) && /(^|[^а-яё])(вы|вас|вам|вами)([^а-яё]|$)|(^|[^a-z])you([^a-z]|$)/i.test(g))
    || (/^ihr(e|en|em|er|es)?$/.test(w) && /(^|[^а-яё])ваш|(^|[^a-z])your/i.test(g)),
  homo: {
    ...Object.fromEntries("ihr ihre ihren ihrem ihrer ihres".split(" ").map(w => [w, [/(^|[^а-яё])ваш|(^|[^a-z])your/i, "Ihr"]])),   // Ihr «Ваш» / ihr «её, их, вы»
    weiß: [/бел|white/i, "weiß"],                                                    // ich weiß / white
    sie: [/(^|[^а-яё])(вы|вас)([^а-яё]|$)|(^|[^a-z])you([^a-z]|$)/i, "Sie"],       // Sie «Вы» / sie «она, они»
    ihnen: [/(^|[^а-яё])(вам|вами|вас)([^а-яё]|$)|(^|[^a-z])you([^a-z]|$)/i, "Sie"],
    morgen: [/завтра(?!к)|tomorrow/i, "morgen"],                                          // der Morgen / morgen
    essen: [/(^|[^а-яё])(есть|едят|едим|кушать)([^а-яё]|$)|to eat|eats?([^a-z]|$)/i, "essen"],   // das Essen / essen
    weg: [/прочь|нет на месте|(^|[^а-яё])нет([^а-яё]|$)|пропал|исчез|уш[её]л|ушл|уехал|gone|away/i, "weg"],                    // der Weg / weg
  },   // look-alike forms, see js/langs/lt.js
  letters: "äöüß",
  digraphs: s => s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue"),   // Muetze ≈ Mütze («почти»), as in German without these keys
  fold: s => s.replace(/ß/g, "ss").replace(/ẞ/g, "SS").normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
  vocabLevels: [["A1", 500], ["A2", 1000], ["B1", 2000], ["B2", 4000], ["C1", 8000], ["C2", 15000]],
  subWords: "dass weil wenn als ob obwohl damit bevor nachdem während bis seit falls sodass deren dessen welcher welche welches".split(" "),
  uiNames: {
    ru: {nom: "немецкий", nomCap: "Немецкий", prep: "немецком", adv: "по-немецки", pl: "немецкие", genPl: "немецких"},
    en: {nom: "German", nomCap: "German"},
    uk: {nom: "німецька", nomCap: "Німецька", prep: "німецькій", adv: "німецькою", pl: "німецькі", genPl: "німецьких"},
    be: {nom: "нямецкая", nomCap: "Нямецкая", prep: "нямецкай", adv: "па-нямецку", pl: "нямецкія", genPl: "нямецкіх"},
  },
  wordForms: ["Haus", "Häuser"],
  stopWords: "ich du er sie es wir ihr mich mir dich dir ihn ihm uns euch ihnen mein meine dein deine sein seine unser unsere der die das den dem des ein eine einen einem einer kein keine und oder aber denn dass wenn weil als ob ja nein nicht wer was wo wann warum wie hier da dort ist sind bin bist war hat habe haben hast wird in im an am auf aus bei mit nach von vom zu zum zur fur uber unter vor um bis auch nur noch sehr so dann jetzt sich man doch mal".split(" "),
  commonWords: "ist bin ich du er sie wir nicht ja sehr wo was wann warum hier da jetzt heute morgen immer oft gut schlecht will habe gehe sehe weiß wohne arbeite esse trinke Kaffee Tee Wasser Brot Milch Haus Stadt Straße Schule Freund Mutter Vater Kind Hund Katze Buch Nacht Abend groß klein schön neu alt mit ohne in auf und aber".split(" "),
  favicon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 15'><rect width='24' height='15' fill='%23000'/><path d='M0 5h24v5H0z' fill='%23d00'/><path d='M0 10h24v5H0z' fill='%23ffce00'/></svg>",
  hello: "Hallo!",
  sample: "Opa trinkt schon Kaffee.",
  praise: {ok: ["Richtig! ✅", "Super! 🎉", "Toll! 💪", "Sehr gut! ⭐"], bad: "Nicht ganz… 😅", done: ["Super!", "Gut!", "Noch einmal!"]},
  teaser: {pre: "Der ", word: "Gartenzwerg", post: " ist weg!",     // the hook of chapter 1 «Der Gartenzwerg»
    gloss: {ru: "садовый гном", en: "garden gnome", uk: "садовий гном", be: "садовы гном"},
    tr: {ru: "Садовый гном пропал!", en: "The garden gnome is gone!", uk: "Садовий гном зник!", be: "Садовы гном прапаў!"}},
  promptNames: {
    ru: {nom: "немецкий", gen: "немецкого", nomCap: "Немецкий"},
    en: {nom: "German", gen: "German", nomCap: "German"},
  },
  promptRules: {
    ru: {
      letters: "Немецкие буквы ä ö ü ß — всегда правильно; все существительные — с большой буквы. В «words» у существительного в скобках начальная форма с артиклем: «собаку — вин. п. (der Hund)», «ключи — мн. ч. (der Schlüssel)». Отделяемый глагол (Ich stehe um sieben auf): stehe — «встаю (aufstehen)», auf — «приставка (aufstehen)».",
      lettersParen: "Немецкие буквы (ä ö ü ß) — всегда правильно; все существительные — с большой буквы. В «words» у существительного в скобках начальная форма с артиклем: «собаку — вин. п. (der Hund)», «ключи — мн. ч. (der Schlüssel)». Отделяемый глагол (Ich stehe um sieben auf): stehe — «встаю (aufstehen)», auf — «приставка (aufstehen)».",
      typos: "Опечатки и пропущенные немецкие буквы (a или ae вместо ä, ss вместо ß, существительное с маленькой буквы…)",
      words: "В «words» у существительного в скобках начальная форма с артиклем: «собаку — вин. п. (der Hund)», «ключи — мн. ч. (der Schlüssel)». Отделяемый глагол (Ich stehe um sieben auf): stehe — «встаю (aufstehen)», auf — «приставка (aufstehen)».",
      split: "по запятой (или перед «und», «aber»)",
    },
    en: {
      letters: "The German letters ä ö ü ß are always correct; every noun has a capital. In «words» a noun has its base form with the article in brackets: «dog — accusative (der Hund)», «keys — plural (der Schlüssel)». A separable verb (Ich stehe um sieben auf): stehe — «get up (aufstehen)», auf — «prefix (aufstehen)».",
      lettersParen: "The German letters (ä ö ü ß) are always correct; every noun has a capital. In «words» a noun has its base form with the article in brackets: «dog — accusative (der Hund)», «keys — plural (der Schlüssel)». A separable verb (Ich stehe um sieben auf): stehe — «get up (aufstehen)», auf — «prefix (aufstehen)».",
      typos: "Typos and missing German letters (a or ae instead of ä, ss instead of ß, a noun without a capital…)",
      words: "In «words» a noun has its base form with the article in brackets: «dog — accusative (der Hund)», «keys — plural (der Schlüssel)». A separable verb (Ich stehe um sieben auf): stehe — «get up (aufstehen)», auf — «prefix (aufstehen)».",
      split: "at a comma (or before «und», «aber»)",
    },
  },
  promptExamples: {
    ru: promptEx("📖 Die Schlüssel unter der Fußmatte", "📖 Jonas und die Katze", [
      {"de": "Jonas kommt spät nach Hause.", "ru": "Йонас поздно приходит домой.", "scene": "night", "emoji": ["👨", "🌙", "🏠"], "words": {"Jonas": "Йонас (имя)", "kommt": "приходит (kommen)", "spät": "поздно", "nach": "к, в (+ дат. п.)", "Hause": "дом — в выражении nach Hause «домой» (das Haus)"}, "note": "В обычном предложении глагол стоит на втором месте: Jonas kommt…"},
      {"de": "Wo sind meine Schlüssel?", "ru": "Где мои ключи?", "scene": "home", "emoji": ["🤔", "🔑"], "words": {"Wo": "где", "sind": "есть, находятся (sein)", "meine": "мои (mein)", "Schlüssel": "ключи — мн. ч. (der Schlüssel)"}},
      {"de": "Die Nachbarin schaut aus dem Fenster.", "ru": "Соседка смотрит из окна.", "scene": "home", "emoji": ["👵", "🪟"], "practice": false, "words": {"Die": "(опред. артикль, ж. р.)", "Nachbarin": "соседка (die Nachbarin)", "schaut": "смотрит (schauen)", "aus": "из (+ дат. п.)", "dem": "(опред. артикль, дат. п.)", "Fenster": "окна — дат. п. (das Fenster)"}},
    ], {was: "Guten Morgen, ich heiße Jorg.", now: "Guten Morgen, ich heiße Jörg.", why: "буква ö"},
      {"de": "Guten Morgen, ich heiße Jörg.", "ru": "Доброе утро, меня зовут Йорг.", "scene": "home", "emoji": ["👋", "🌅", "👨"], "words": {"Guten": "доброе — вин. п. (gut)", "Morgen": "утро — вин. п. (der Morgen)", "ich": "я", "heiße": "зовусь (heißen)", "Jörg": "Йорг (имя)"}},
      {"de": "Ich möchte einen Kaffee mit Milch.", "ru": "Я бы хотел кофе с молоком.", "scene": "cafe", "emoji": ["🙋‍♂️", "☕", "🥛"], "words": {"Ich": "я", "möchte": "хотел бы (mögen)", "einen": "(неопред. артикль, муж. р., вин. п.)", "Kaffee": "кофе — вин. п. (der Kaffee)", "mit": "с (+ дат. п.)", "Milch": "молоком — дат. п. (die Milch)"}, "note": "ein → einen: винительный падеж мужского рода"},
      {"de": "Jonas wohnt in einem kleinen Haus.", "ru": "Йонас живёт в маленьком доме.", "scene": "home", "emoji": ["👦", "🏠"], "words": {"Jonas": "Йонас (имя)", "wohnt": "живёт (wohnen)", "in": "в (+ дат. п.: где?)", "einem": "(неопред. артикль, ср. р., дат. п.)", "kleinen": "маленьком — дат. п. (klein)", "Haus": "доме — дат. п. (das Haus)"}, "note": "in + дательный падеж: где? — in einem Haus"}),
    en: promptEx("📖 Die Schlüssel unter der Fußmatte", "📖 Jonas und die Katze", [
      {"de": "Jonas kommt spät nach Hause.", "en": "Jonas comes home late.", "scene": "night", "emoji": ["👨", "🌙", "🏠"], "words": {"Jonas": "Jonas (name)", "kommt": "comes (kommen)", "spät": "late", "nach": "to (+ dative)", "Hause": "home — in the phrase nach Hause (das Haus)"}, "note": "In a statement the verb comes second: Jonas kommt…"},
      {"de": "Wo sind meine Schlüssel?", "en": "Where are my keys?", "scene": "home", "emoji": ["🤔", "🔑"], "words": {"Wo": "where", "sind": "are (sein)", "meine": "my (mein)", "Schlüssel": "keys — plural (der Schlüssel)"}},
      {"de": "Die Nachbarin schaut aus dem Fenster.", "en": "The neighbor is looking out of the window.", "scene": "home", "emoji": ["👵", "🪟"], "practice": false, "words": {"Die": "the (feminine)", "Nachbarin": "neighbor, a woman (die Nachbarin)", "schaut": "looks (schauen)", "aus": "out of (+ dative)", "dem": "the (dative)", "Fenster": "window — dative (das Fenster)"}},
    ], {was: "Guten Morgen, ich heiße Jorg.", now: "Guten Morgen, ich heiße Jörg.", why: "the letter ö"},
      {"de": "Guten Morgen, ich heiße Jörg.", "en": "Good morning, my name is Jörg.", "scene": "home", "emoji": ["👋", "🌅", "👨"], "words": {"Guten": "good — accusative (gut)", "Morgen": "morning — accusative (der Morgen)", "ich": "I", "heiße": "am called (heißen)", "Jörg": "Jörg (name)"}},
      {"de": "Ich möchte einen Kaffee mit Milch.", "en": "I would like a coffee with milk.", "scene": "cafe", "emoji": ["🙋‍♂️", "☕", "🥛"], "words": {"Ich": "I", "möchte": "would like (mögen)", "einen": "a (masculine, accusative)", "Kaffee": "coffee — accusative (der Kaffee)", "mit": "with (+ dative)", "Milch": "milk — dative (die Milch)"}, "note": "ein → einen: the masculine accusative"},
      {"de": "Jonas wohnt in einem kleinen Haus.", "en": "Jonas lives in a small house.", "scene": "home", "emoji": ["👦", "🏠"], "words": {"Jonas": "Jonas (name)", "wohnt": "lives (wohnen)", "in": "in (+ dative: where?)", "einem": "a (neuter, dative)", "kleinen": "small — dative (klein)", "Haus": "house — dative (das Haus)"}, "note": "in + dative: where? — in einem Haus"}),
  },
};
})();
