// Я3: what the server knows about the language of a course (the client's twin is js/langs/<code>.js — keep the values in sync).
// subWords: subordinating words of the level estimate (assessLevel, routes/lessons.js). A course without an entry uses «lt»'s.
const LANGS = {
  lt: {
    subWords: 'kad kuris kuri kurie kurios kurį kurią kurio kuriame nes jeigu jei kai nors todėl kadangi tačiau lyg kol'.split(' '),
  },
};
const langOf = course => LANGS[course] || LANGS.lt;
module.exports = { LANGS, langOf };
