// Я3: what the server knows about the language of a course (the client's twin is js/langs/<code>.js — keep the values in sync;
// tests/ya3_lang.js compares subWords). A course without an entry uses «lt»'s.
// subWords: subordinating words of the level estimate (assessLevel, routes/lessons.js).
// Я9: flag + names.<ui>: the language in the push texts (i18n/<ui>.js «{langIns}» = «литовским», «{lang}» = «Lithuanian»).
const LANGS = {
  lt: {
    subWords: 'kad kuris kuri kurie kurios kurį kurią kurio kuriame nes jeigu jei kai nors todėl kadangi tačiau lyg kol'.split(' '),
    flag: '🇱🇹',
    names: { ru: { lang: 'литовский', langIns: 'литовским' }, en: { lang: 'Lithuanian', langIns: 'Lithuanian' } },
  },
  sk: {
    subWords: 'že ktorý ktorá ktoré ktorí ktorého ktorej ktorému ktorú ktorom ktorým ktorých keď ak keby akoby lebo pretože aby hoci kým zatiaľ či preto však'.split(' '),
    flag: '🇸🇰',
    names: { ru: { lang: 'словацкий', langIns: 'словацким' }, en: { lang: 'Slovak', langIns: 'Slovak' } },
  },
  nb: {
    subWords: 'at som når hvis fordi selv om mens før etter enn da siden slik så hvordan hvorfor hva hvem hvor om'.split(' '),
    flag: '🇳🇴',
    names: { ru: { lang: 'норвежский', langIns: 'норвежским' }, en: { lang: 'Norwegian', langIns: 'Norwegian' } },
  },
  pl: {
    subWords: 'że który która które którzy którego której któremu którą którym których gdy kiedy jeśli jeżeli gdyby żeby aby bo ponieważ dlatego chociaż choć zanim dopóki czy'.split(' '),
    flag: '🇵🇱',
    names: { ru: { lang: 'польский', langIns: 'польским' }, en: { lang: 'Polish', langIns: 'Polish' } },
  },
  de: {
    subWords: 'dass weil wenn als ob obwohl damit bevor nachdem während bis seit falls sodass deren dessen welcher welche welches wo wie warum'.split(' '),
    flag: '🇩🇪',
    names: { ru: { lang: 'немецкий', langIns: 'немецким' }, en: { lang: 'German', langIns: 'German' } },
  },
  en: {
    subWords: 'that which who whom whose when while if because although though unless until before after since whether where why how as so'.split(' '),
    flag: '🇬🇧',
    names: { ru: { lang: 'английский', langIns: 'английским' }, en: { lang: 'English', langIns: 'English' } },
  },
};
const langOf = course => LANGS[course] || LANGS.lt;
// the vars of a push text about the course's language: {flag, lang, langIns} in the interface language ui (none → ru)
const langVars = (course, ui) => { const L = langOf(course); return Object.assign({ flag: L.flag }, L.names[ui] || L.names.ru); };
module.exports = { LANGS, langOf, langVars };
