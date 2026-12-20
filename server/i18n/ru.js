// Я4d: texts the SERVER makes for the player (reminders). The server cannot load the client's js/i18n files, so they live here:
// i18n/<ui>.js, one file per interface language; ru is the default AND the fallback of a missing key / unknown language.
// Plural values: {one, few, many, other} (Intl.PluralRules of the language); «{n}» = the count; «{title}» = a lesson title.
module.exports = {
  'push.due': { one: '🔁 {n} слово ждёт повторения', few: '🔁 {n} слова ждут повторения', many: '🔁 {n} слов ждут повторения', other: '🔁 {n} слов ждут повторения' },
  'push.dueBody': 'Повтори сейчас — это пара минут.',
  'push.next': '▶ Дальше: {title}',
  'push.nextBody': 'Следующий урок главы ждёт.',
  'push.streak': { one: '🔥 Серия {n} день — не прерви', few: '🔥 Серия {n} дня — не прерви', many: '🔥 Серия {n} дней — не прерви', other: '🔥 Серия {n} дней — не прерви' },
  'push.streakBody': 'Один урок сегодня — и серия продолжится.',
  'push.allDone': '✨ Создай новый урок',
  'push.allDoneBody': 'Всё пройдено и повторено — добавь новый текст.',
  'push.general': 'Пора позаниматься {langIns} {flag}',
  'push.generalBody': 'Пять минут сегодня — и слова не забудутся.'
};
