import { normalize, type Entry } from './model.ts'
import type { Part } from './parts.ts'
import type { Characters } from './lookup.ts'
import { conversation } from './conversation.ts'
import { conjugate } from './grammar.ts'

export type Sense = {
  id?: string
  reading: string
  meaning: string
  parts: Part[]
  group?: string
  spelling?: string
  textbook?: boolean
  authored?: boolean
  alternativeReadings?: string[]
}
export type Lexicon = Record<string, Sense[]>
export type Example = {
  text: string
  meaning: string
  reading?: string
  forReading?: string
  forSense?: string
  ref?: [number, string, number, string, number?]
  authored?: boolean
  model?: boolean
}
export type ExampleMap = Record<string, Example[]>
export type Reference = {
  kanji?: Characters | null
  meanings?: Record<string, string> | null
  words?: Lexicon | null
}
export type Target = {
  kind: Entry['kind']
  text: string
  reading?: string
  senseId?: string
  part?: Part
  meaning?: string
}
export type StudyItem = Pick<
  Entry,
  'kind' | 'text' | 'reading' | 'meaning' | 'on' | 'kun' | 'part' | 'senseId'
>
export type Seed = Partial<StudyItem> & { text: string }
export const topics = Object.keys(conversation)
export const talk = Object.entries(conversation).flatMap(([topic, rows]) =>
  rows.map(([text, reading]) => ({ text, reading, topic })),
)
export const gradeName = (n: number) => (n === 8 ? 'Средняя школа' : n + ' класс')
export const gradesList = [1, 2, 3, 4, 5, 6, 8].map(gradeName)
export function senses(data: Reference, text: string): Sense[] {
  const list = data.words?.[text.normalize('NFKC')]
  return Array.isArray(list) ? list : []
}
export function getSense(data: Reference, { text, reading, senseId, meaning, part }: Omit<Target, 'kind'>) {
  const list = senses(data, text)
  const matches = reading ? list.filter((s) => normalize(s.reading) === normalize(reading)) : list
  if (matches.length < 2) return matches[0]
  return (
    matches.find((s) => senseId && s.id === senseId) ??
    matches.find((s) => s.meaning === meaning) ??
    matches.find((s) => part && s.parts.includes(part)) ??
    matches[0]
  )
}
export function referenceEntry(data: Reference, target: Target, sense?: Sense): StudyItem {
  const { text, kind } = target
  const key = text.normalize('NFKC')
  if (kind === 'kanji') {
    const values = data.kanji?.[text] ?? data.kanji?.[key]
    const [on, kun] = Array.isArray(values) ? values : ['', '']
    const meaning = data.meanings?.[text] ?? data.meanings?.[key]
    return {
      text,
      kind,
      on,
      kun,
      meaning: typeof meaning === 'string' ? meaning : '',
      reading: (kun || on).split('、')[0],
    }
  }
  const s = sense ?? getSense(data, target)
  return {
    text,
    kind,
    on: '',
    kun: '',
    reading: s?.reading ?? target.reading ?? '',
    meaning: s?.meaning ?? '',
    part: s?.parts[0],
    senseId: s?.id,
  }
}
// Resolve hints for display only. They are never written back to the library.
export function supplement<T extends StudyItem>(data: Reference, card: T): T {
  const hasReading = /\p{L}/u.test(card.reading)
  const item = referenceEntry(data, hasReading ? card : { ...card, reading: undefined })
  return {
    ...card,
    reading: hasReading ? card.reading : item.reading || card.reading,
    meaning: card.meaning || item.meaning,
    part: card.part ?? item.part,
    on: card.on || item.on,
    kun: card.kun || item.kun,
  }
}
function models({ text, reading, meaning }: StudyItem, sense?: Sense): Example[] {
  const forms = sense?.group ? conjugate(text, reading, sense.group) : null
  const ru = meaning.split(/[,;،]/)[0].trim().toLowerCase()
  let patterns: string[][]
  if (forms?.kind === 'verb' && /(?:ть|ти|чь)(?:ся)?$/.test(ru) && sense?.group !== 'vs') {
    patterns = [
      [forms.plain + 'のは難しいです。', 'Трудно ' + ru + '.'],
      [forms.plain + 'こともあります。', 'Иногда случается ' + ru + '.'],
    ]
  } else if (sense?.parts.includes('noun') && !sense.parts.includes('expression') && ru && !/[?!]/.test(ru)) {
    patterns = [
      ['例えば、' + text + 'です。', 'Например, ' + ru + '.'],
      [text + 'について話しましょう。', 'Поговорим на тему «' + ru + '».'],
    ]
  } else if (sense?.parts.includes('expression')) {
    patterns = [
      ['「' + text + '」と言いました。', 'Прозвучала фраза «' + meaning + '».'],
      ['「' + text + '」と書いてあります。', 'Здесь написано «' + meaning + '».'],
    ]
  } else {
    patterns = [
      ['「' + text + '」はどういう意味ですか。', 'Что значит «' + text + '»?'],
      ['「' + text + '」を使って文を作りましょう。', 'Составим предложение с «' + text + '».'],
    ]
  }
  return patterns.map(([text, meaning]) => ({ text, meaning, model: true }))
}
export function examplesFor(item: StudyItem, source: ExampleMap, sense?: Sense) {
  if (sense?.textbook) return models(item, sense)
  const found = source[item.text] ?? source[item.text.normalize('NFKC')]
  const rows: Example[] = Array.isArray(found)
    ? found.filter(
        (s) =>
          (!s.forSense || s.forSense === sense?.id) &&
          (!s.forReading || normalize(s.forReading) === normalize(item.reading)),
      )
    : []
  if (item.kind === 'word' && rows.length < 2 && sense)
    return [...rows, ...models({ ...item, meaning: sense.meaning }, sense)].slice(0, 2)
  return rows
}
