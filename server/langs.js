// Я3: what the server knows about the language of a course (the client's twin is js/langs/<code>.js — keep the values in sync;
// tests/ya3_lang.js compares subWords). A course without an entry uses «lt»'s.
// subWords: subordinating words of the level estimate (assessLevel, routes/lessons.js).
// Я9: flag + names.<ui>: the language in the push texts (i18n/<ui>.js «{langIns}» = «литовским», «{lang}» = «Lithuanian»).
const LANGS = {
  lt: {
    subWords: 'kad kuris kuri kurie kurios kurį kurią kurio kuriame nes jeigu jei kai nors todėl kadangi tačiau lyg kol'.split(' '),
    flag: '🇱🇹',
    names: { ru: { lang: 'литовский', langIns: 'литовским' }, en: { lang: 'Lithuanian', langIns: 'Lithuanian' }, uk: { lang: 'литовська', langIns: 'литовською' }, be: { lang: 'літоўская', langIns: 'па-літоўску' } },
  },
  sk: {
    subWords: 'že ktorý ktorá ktoré ktorí ktorého ktorej ktorému ktorú ktorom ktorým ktorých keď ak keby akoby lebo pretože aby hoci kým zatiaľ či preto však'.split(' '),
    flag: '🇸🇰',
    names: { ru: { lang: 'словацкий', langIns: 'словацким' }, en: { lang: 'Slovak', langIns: 'Slovak' }, uk: { lang: 'словацька', langIns: 'словацькою' }, be: { lang: 'славацкая', langIns: 'па-славацку' } },
  },
  nb: {
    subWords: 'at som når hvis fordi selv om mens før etter enn da siden slik så hvordan hvorfor hva hvem hvor om'.split(' '),
    flag: '🇳🇴',
    names: { ru: { lang: 'норвежский', langIns: 'норвежским' }, en: { lang: 'Norwegian', langIns: 'Norwegian' }, uk: { lang: 'норвезька', langIns: 'норвезькою' }, be: { lang: 'нарвежская', langIns: 'па-нарвежску' } },
  },
  pl: {
    subWords: 'że który która które którzy którego której któremu którą którym których gdy kiedy jeśli jeżeli gdyby żeby aby bo ponieważ dlatego chociaż choć zanim dopóki'.split(' '),
    flag: '🇵🇱',
    names: { ru: { lang: 'польский', langIns: 'польским' }, en: { lang: 'Polish', langIns: 'Polish' }, uk: { lang: 'польська', langIns: 'польською' }, be: { lang: 'польская', langIns: 'па-польску' } },
  },
  de: {
    subWords: 'dass weil wenn als ob obwohl damit bevor nachdem während bis seit falls sodass deren dessen welcher welche welches'.split(' '),
    flag: '🇩🇪',
    names: { ru: { lang: 'немецкий', langIns: 'немецким' }, en: { lang: 'German', langIns: 'German' }, uk: { lang: 'німецька', langIns: 'німецькою' }, be: { lang: 'нямецкая', langIns: 'па-нямецку' } },
  },
  en: {
    subWords: 'that which whom whose when while if because although though unless until before after since whether'.split(' '),
    flag: '🇬🇧',
    names: { ru: { lang: 'английский', langIns: 'английским' }, en: { lang: 'English', langIns: 'English' }, uk: { lang: 'англійська', langIns: 'англійською' }, be: { lang: 'англійская', langIns: 'па-англійску' } },
  },
};
const langOf = course => LANGS[course] || LANGS.lt;
// the vars of a push text about the course's language: {flag, lang, langIns} in the interface language ui (none → ru)
const langVars = (course, ui) => { const L = langOf(course); return Object.assign({ flag: L.flag }, L.names[ui] || L.names.ru); };
module.exports = { LANGS, langOf, langVars };
