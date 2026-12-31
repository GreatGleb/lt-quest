// LT Quest — the learned language «pl» (Polish). Every key is the same as in js/langs/lt.js (read its header comment).
// Google voice only (no ttsOwn). available: false = a draft: the course is not offered yet (tests switch it on: mksite.sh --pl).
window.LANGS = window.LANGS || {};
window.LANGS.pl = {
  available: false,
  content: ["ru"],
  code: "pl",
  name: "Polski",
  flag: "🇵🇱",
  tts: "pl",
  translateCode: "pl",
  sortLocale: "pl",
  // robi → ["3s"], robią → ["3p"], robiłem → ["1s"], był → ["pm"] (he), byli → ["pp"]. Not sure → [] (nothing is shown).
  verbInf: "(?:ć|óc|iec|zec)",
  verbWho(form, inf, gloss){
    const g = String(gloss || "").toLowerCase();
    // i18n-ignore: glosses of the lesson content (data)
    if (form === inf || /падеж|[а-яё]\. ?п\.|причаст|частиц|существ|participle|particle|noun/.test(g) || /^(пожалуйста|спасибо|добро пожаловать)/.test(g)) return [];
    if (!/(ć|móc|biec|strzec)$|^(u|za|wy|przy|o)?piec$/.test(inf) || /(ość|zęść|reść|wieść|pięść|sześć|pięć|sięć|ześć|amięć|chęć)$|^(sieć|nić|płeć|śmierć|ćwierć)$/.test(inf)) return [];   // nouns and numbers in -ć
    if (/^(padać|świtać|grzmieć)$/.test(inf) && /дожд|снег|свет|грем|rain|snow|dawn|thunder/.test(g)) return [];   // pada: nobody does it. i18n-ignore: glosses (data)
    let f = form;
    const cond = f.match(/^(.+(?:ł|ła|ło|li|ły))by(m|ś|śmy|ście)?$/);                                        // chciałbym, mógłbyś, byłby
    if (cond){
      if (cond[2]) return [{m: "1s", ś: "2s", śmy: "1p", ście: "2p"}[cond[2]]];
      f = cond[1];
    }
    const base = inf.replace(/ć$/, ""), soft = [base, base.replace(/i?e$/, "i"), base.replace(/e$/, "y")].includes(f);   // robi; myśli (myśleć); leży (leżeć)
    if (f === "jest" || (f === "ma" && inf === "mieć")) return ["3s"];
    if (/ł[ae]m$/.test(f)) return ["1s"];
    if (/(ł[ae]|jeste)ś$/.test(f)) return ["2s"];
    if (/(li|ły)śmy$|my$/.test(f)) return ["1p"];
    if (/cie$/.test(f)) return /^(.|sz)[iy]ć$/.test(inf) && f === base + "cie" ? [] : ["2p"];                  // życie, picie: a noun
    if (soft && !/[aeą]$/.test(f)) return ["3s"];
    if (/ł$/.test(f)) return ["pm"];
    if (/ła$/.test(f) && f !== base) return ["pf"];
    if (/ło$/.test(f)) return ["pn"];
    if (/(li|ły)$/.test(f)) return ["pp"];
    if (/(ym|im|niem|ciem)$/.test(f)) return [];                                                              // otwartym, czytaniem
    if (/m$/.test(f) || /ę$/.test(f)) return ["1s"];
    if (/sz$/.test(f)) return ["2s"];
    if (/ą$/.test(f)) return /[nt]ą$/.test(f) && !/(nąć|cząć|iąć|stać)$/.test(inf) ? [] : ["3p"];              // otwartą: a participle
    if (/a$/.test(f)) return f === base ? ["3s"] : [];                                                        // czyta: he; otwarta: a participle
    if (/[ae]nie$/.test(f)) return /(nąć|stać)$/.test(inf) ? ["3s"] : [];                                     // zostanie: he; czytanie: a noun
    if (/(ne|te|ące|łe)$/.test(f)) return [];
    if (/e$/.test(f)) return ["3s"];
    if (/^(stoi|śpi|boi)$/.test(f)) return ["3s"];
    // czekaj, chodź: a command — only when the gloss is one too
    return /[^aeiouyąęó]$/.test(f) && /^[а-яё]+([йиь]|[йиь]ся|ись|йте|ьте|ите)(?![а-яё])/.test(g) ? ["2s"] : [];     // i18n-ignore: glosses (data)
  },
  // «3 л. ед. ч., соверш. вид» → «соверш. вид»: the person stands there in words. i18n-ignore: glosses of the lesson content (data)
  whoNotes: s => s.replace(/\d(-е)? ?л(\.|ицо)( ?(ед|мн)\. ?ч\.)?( будущего времени)?|(ед|мн)\. ?ч\.|(м|ж|ср)\. ?р\./g, (m, a, b, c, d, fut) => fut ? "буд. вр." : "")
    .split(",").map(x => x.trim()).filter(x => x && !/^(я|ты|он|она|оно|мы|вы|они)$/.test(x)).join(", "),
  homo: {mają: [/май[яею]|maja/i, "Maja"], maja: [/(^|[^а-яё])мая([^а-яё]|$)|(^|[^a-z])may([^a-z]|$)/i, "maj"],   // Mają: with Maja (a name) / they have
    piec: [/печк|stove|oven/i, "piec"], je: [/(^|[^а-яё])их([^а-яё]|$)|them/i, "one"], mam: [/мам|mums?|moms?|mothers?/i, "mama"]},   // look-alike forms, see js/langs/lt.js
  letters: "ąćęłńóśźż",
  // ł has no combining mark (NFD leaves it alone): ł → l by hand
  fold: s => s.replace(/ł/g, "l").replace(/Ł/g, "L").normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
  vocabLevels: [["A1", 500], ["A2", 1000], ["B1", 2000], ["B2", 4000], ["C1", 8000], ["C2", 15000]],
  subWords: "że który która które którzy którego której któremu którą którym których gdy kiedy jeśli jeżeli gdyby żeby aby bo ponieważ dlatego chociaż choć zanim dopóki".split(" "),
  uiNames: {
    ru: {nom: "польский", nomCap: "Польский", prep: "польском", adv: "по-польски", pl: "польские", genPl: "польских"},
    en: {nom: "Polish", nomCap: "Polish"},
    uk: {nom: "польська", nomCap: "Польська", prep: "польській", adv: "польською", pl: "польські", genPl: "польських"},
    be: {nom: "польская", nomCap: "Польская", prep: "польскай", adv: "па-польску", pl: "польскія", genPl: "польскіх"},
  },
  wordForms: ["kawę", "kawy"],
  stopWords: ("ja ty on ona ono my wy oni one pan pani i a ale albo ani lub ze czy nie tak kto co gdzie kiedy dlaczego jak ile tu tam " +
    "to ten ta te ci tego tej tym ta sie jest sa byl byla bylo byli jestem jestes bedzie mnie mi mna ciebie cie ci jego go jemu mu jej ja ich im nas nam was wam " +
    "moj moja moje twoj twoja twoje swoj swoja swoje w we na do z ze od po przy przez dla o u za pod nad przed bez juz jeszcze tylko tez bardzo no").split(" "),
  commonWords: ("jest ja ty on ona my oni nie tak bardzo gdzie co kiedy dlaczego tu tam teraz dzisiaj jutro zawsze często w domu dobrze źle " +
    "chcę mam idę widzę wiem mieszkam pracuję jem piję kawa herbata woda chleb mleko dom miasto ulica szkoła przyjaciel mama tata dziecko pies kot książka " +
    "noc wieczór duży mały dobry ładny nowy stary z bez i na ale").split(" "),
  favicon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 16'><rect width='24' height='16' rx='1.5' fill='%23fff'/><path d='M0 8h24v6.5a1.5 1.5 0 0 1-1.5 1.5h-21A1.5 1.5 0 0 1 0 14.5z' fill='%23dc143c'/><rect x='.4' y='.4' width='23.2' height='15.2' rx='1.3' fill='none' stroke='%23999' stroke-width='.8'/></svg>",
  hello: "Cześć!",
  sample: "Dziadek już pije kawę.",
  praise: {ok: ["Dobrze! ✅", "Super! 🎉", "Brawo! 💪", "Bardzo dobrze! ⭐"], bad: "Nie do końca… 😅", done: ["Super!", "Dobrze!", "Jeszcze raz!"]},
  teaser: {pre: "Na balkonie jest ", word: "kogut", post: "!",     // the hook of chapter 1 «Kogut na balkonie»
    gloss: {ru: "петух", en: "a rooster", uk: "півень", be: "певень"},
    tr: {ru: "На балконе петух!", en: "There's a rooster on the balcony!", uk: "На балконі півень!", be: "На балконе певень!"}},
  promptNames: {
    ru: {nom: "польский", gen: "польского", nomCap: "Польский"},
    en: {nom: "Polish", gen: "Polish", nomCap: "Polish"},
  },
  promptRules: {
    ru: {
      letters: "Польские буквы ą ć ę ł ń ó ś ź ż — всегда правильно.",
      lettersParen: "Польские буквы (ą ć ę ł ń ó ś ź ż) — всегда правильно.",
      typos: "Опечатки и пропущенные польские буквы (a вместо ą, l вместо ł, z вместо ż…)",
      split: "по запятой (или перед «i», «ale»)",
      words: "Польский, «words»: у возвратного глагола перевод — у глагола, а у «się» — «-ся (nazywać się)»; у существительного — падеж и начальная форма: «кофе — вин. п. (kawa)».",
    },
    en: {
      letters: "The Polish letters ą ć ę ł ń ó ś ź ż are always correct.",
      lettersParen: "The Polish letters (ą ć ę ł ń ó ś ź ż) are always correct.",
      typos: "Typos and missing Polish letters (a instead of ą, l instead of ł, z instead of ż…)",
      split: "at a comma (or before «i», «ale»)",
      words: "Polish, «words»: the translation of a reflexive verb stands at the verb, «się» is «oneself (nazywać się)»; a noun gets its case and base form: «coffee — accusative (kawa)».",
    },
  },
  promptExamples: (() => {
    const J = o => JSON.stringify(o, null, 2);
    const ru = [
      {pl: "Jan wraca do domu późno wieczorem.", ru: "Ян возвращается домой поздно вечером.", scene: "night", emoji: ["👨", "🌙", "🏠"],
        words: {Jan: "Ян (имя)", wraca: "возвращается (wracać)", do: "в, к (+ род. п.)", domu: "дом — род. п. (dom)", "późno": "поздно", wieczorem: "вечером (wieczór)"}, note: "do domu — домой: do + родительный падеж"},
      {pl: "Gdzie są moje klucze?", ru: "Где мои ключи?", scene: "home", emoji: ["🤔", "🔑"],
        words: {Gdzie: "где", "są": "есть, находятся (być)", moje: "мои", klucze: "ключи — мн. ч. (klucz)"}},
      {pl: "Sąsiadka patrzy przez okno.", ru: "Соседка смотрит в окно.", scene: "home", emoji: ["👵", "🪟"], practice: false,
        words: {"Sąsiadka": "соседка", patrzy: "смотрит (patrzeć)", przez: "через (+ вин. п.)", okno: "окно — вин. п. (okno)"}}];
    const en = [
      {pl: "Jan wraca do domu późno wieczorem.", en: "Jan comes back home late in the evening.", scene: "night", emoji: ["👨", "🌙", "🏠"],
        words: {Jan: "Jan (name)", wraca: "comes back (wracać)", do: "to (+ genitive)", domu: "home — genitive (dom)", "późno": "late", wieczorem: "in the evening (wieczór)"}, note: "do domu — home: do + the genitive case"},
      {pl: "Gdzie są moje klucze?", en: "Where are my keys?", scene: "home", emoji: ["🤔", "🔑"],
        words: {Gdzie: "where", "są": "are (być)", moje: "my", klucze: "keys — plural (klucz)"}},
      {pl: "Sąsiadka patrzy przez okno.", en: "The neighbor is looking out of the window.", scene: "home", emoji: ["👵", "🪟"], practice: false,
        words: {"Sąsiadka": "neighbor (a woman)", patrzy: "looks (patrzeć)", przez: "through (+ accusative)", okno: "window — accusative (okno)"}}];
    const title = "📖 Klucze pod wycieraczką", bridgeTitle = "📖 Jan i kot", own = "Dzień dobry, mam na imię Paweł.";
    const make = (story, why, ownStory, cafe, home) => ({
      story: {title, level: "A2", story},
      ownFix: {was: "Dzień dobry, mam na imię Pawel.", now: own, why},
      ownStory, bridgeTitle,
      playerStory: J({title, level: "A2", story}),
      pack: J({pack: "☕ Café Quest #2", level: "A1", sentences: [cafe]}),
      bridge: J({pack: bridgeTitle, level: "A1", story: true, sentences: [home]}),
    });
    return {
      ru: make(ru, "буква ł",
        {pl: own, ru: "Добрый день, меня зовут Павел.", scene: "home", emoji: ["👋", "🌅", "👨"],
          words: {"Dzień": "день", dobry: "добрый", mam: "имею (mieć)", na: "на", "imię": "имя", "Paweł": "Павел (имя)"}},
        {pl: "Poproszę kawę z mlekiem.", ru: "Кофе с молоком, пожалуйста.", scene: "cafe", emoji: ["🙋‍♂️", "☕", "🥛"],
          words: {"Poproszę": "попрошу (poprosić)", "kawę": "кофе — вин. п. (kawa)", z: "с (+ твор. п.)", mlekiem: "молоком — твор. п. (mleko)"}, note: "z + творительный падеж"},
        {pl: "Jan mieszka w małym domu.", ru: "Ян живёт в маленьком доме.", scene: "home", emoji: ["👦", "🏠"],
          words: {Jan: "Ян (имя)", mieszka: "живёт (mieszkać)", w: "в (+ местный падеж)", "małym": "маленьком — местный падеж (mały)", domu: "доме — местный падеж (dom)"}, note: "местный падеж: gdzie? — w domu, w mieście, w kawiarni"}),
      en: make(en, "the letter ł",
        {pl: own, en: "Good morning, my name is Paweł.", scene: "home", emoji: ["👋", "🌅", "👨"],
          words: {"Dzień": "day", dobry: "good", mam: "have (mieć)", na: "for", "imię": "first name", "Paweł": "Paweł (name)"}},
        {pl: "Poproszę kawę z mlekiem.", en: "A coffee with milk, please.", scene: "cafe", emoji: ["🙋‍♂️", "☕", "🥛"],
          words: {"Poproszę": "I'll ask for (poprosić)", "kawę": "coffee — accusative (kawa)", z: "with (+ instrumental)", mlekiem: "milk — instrumental (mleko)"}, note: "z + the instrumental case"},
        {pl: "Jan mieszka w małym domu.", en: "Jan lives in a small house.", scene: "home", emoji: ["👦", "🏠"],
          words: {Jan: "Jan (name)", mieszka: "lives (mieszkać)", w: "in (+ locative)", "małym": "small — locative (mały)", domu: "house — locative (dom)"}, note: "the locative case: gdzie? — w domu, w mieście, w kawiarni"}),
    };
  })(),
};
