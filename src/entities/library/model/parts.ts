export const partNames = {
  noun: 'Существительное',
  verb: 'Глагол',
  adjective: 'Прилагательное',
  adverb: 'Наречие',
  pronoun: 'Местоимение',
  particle: 'Частица',
  expression: 'Выражение',
  conjunction: 'Союз',
  number: 'Числительное / счётное слово',
  other: 'Другое',
}
export type Part = keyof typeof partNames
export const parts = Object.keys(partNames) as [Part, ...Part[]]
