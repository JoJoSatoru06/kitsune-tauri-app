import { parts } from './parts.ts'
import { z } from 'zod'
import { initialEntries } from './catalog.ts'
import { kanaKeys } from './kana.ts'

export const levels = ['N5', 'N4', 'N3', 'N2', 'N1', ''] as const
export const entrySchema = z.object({
  kind: z.enum(['kanji', 'word']),
  text: z.string().trim().min(1),
  meaning: z.string().trim(),
  level: z.enum(levels),
  part: z.enum(parts).optional(),
  senseId: z
    .string()
    .regex(/^\d{5,10}$/)
    .optional(),
  moreExamples: z
    .array(z.object({ text: z.string().trim().min(1), meaning: z.string().trim() }))
    .max(8)
    .optional(),
  on: z.string().trim(),
  kun: z.string().trim(),
  reading: z.string().trim().min(1),
  example: z.string().trim(),
  translation: z.string().trim(),
  collection: z.string().trim(),
  note: z.string().trim(),
})
export type Entry = z.infer<typeof entrySchema>
export type Mode = 'all' | Entry['kind']
export const modes = { all: 'Все', kanji: 'Кандзи', word: 'Слова' }
export const isKanji = (text: string) => /^\p{Script=Han}$/u.test(text.trim())

const hasReading = (value: string) => /\p{L}/u.test(value)

const storedCard = entrySchema.extend({
  id: z.string().min(1),
  favorite: z.boolean(),
  due: z.number().int().min(0).max(8.64e15),
  interval: z.number().int().min(0).max(180),
})
function completeReading(entry: Entry) {
  return hasReading(entry.reading) && (entry.kind === 'word' || hasReading(entry.on + entry.kun))
}
const cardSchema = storedCard
  .extend({ legacyReading: z.literal(true).optional() })
  .refine((card) =>
    card.kind === 'word' ? !card.on && !card.kun : isKanji(card.text) && !!(card.on || card.kun),
  )
  .refine((card) => (card.legacyReading ? !completeReading(card) : completeReading(card)))
export type Card = z.infer<typeof cardSchema>

const validKana = new Set(kanaKeys)
const attempts = z.strictObject({
  correct: z.number().int().nonnegative(),
  wrong: z.number().int().nonnegative(),
})
const scores = z.record(
  z
    .string()
    .regex(/^[a-z][a-z0-9-]{0,40}$/)
    .refine((key) => !Object.hasOwn(Object.prototype, key)),
  attempts,
)
export type Scores = z.infer<typeof scores>
export function recordAnswer(scores: Scores, key: string, correct: boolean): Scores {
  const current = scores[key] ?? { correct: 0, wrong: 0 }
  const field = correct ? 'correct' : 'wrong'
  return { ...scores, [key]: { ...current, [field]: current[field] + 1 } }
}
export function totals(scores: Scores) {
  return Object.values(scores).reduce(
    (sum, v) => ({ correct: sum.correct + v.correct, wrong: sum.wrong + v.wrong }),
    { correct: 0, wrong: 0 },
  )
}
const grammarTopics = new Set([
  'sentence',
  'particles',
  'copula',
  'verbs',
  'tense',
  'te',
  'adjectives',
  'requests',
])
const quizKeys = new Set(['meaning', 'reading', 'reverse', 'audio', 'on', 'kun'])
const librarySchema = z
  .strictObject({
    version: z.literal(3),
    checkUpdates: z.boolean().default(true),
    theme: z.enum(['system', 'light', 'dark']).default('system'),
    grammar: scores.refine((map) => Object.keys(map).every((key) => grammarTopics.has(key))),
    quiz: scores.refine((map) => Object.keys(map).every((key) => quizKeys.has(key))),
    kana: z.record(
      z.string().refine((key) => validKana.has(key)),
      attempts,
    ),
    cards: z.array(cardSchema),
    collections: z.array(z.string().trim().min(1)),
    view: z.enum(['grid', 'list']),
    showReading: z.boolean(),
    showMeaning: z.boolean(),
  })
  .refine(
    (s) =>
      new Set(s.cards.map((c) => c.id)).size === s.cards.length &&
      new Set(s.cards.map((c) => c.kind + '-' + c.text.normalize('NFKC'))).size === s.cards.length &&
      new Set(s.collections.map((c) => c.toLowerCase())).size === s.collections.length &&
      s.cards.every((c) => !c.collection || s.collections.includes(c.collection)),
  )

export type Library = z.infer<typeof librarySchema>
export const storageKey = 'kitsune.library'
export function createCard(
  entry: Entry,
  id: string = crypto.getRandomValues(new Uint32Array(4)).join('-'),
): Card {
  return { ...entry, id, favorite: false, due: 0, interval: 0 }
}

export function loadLibrary(raw: string | null): Library {
  if (raw !== null) {
    const parsed: unknown = JSON.parse(raw.replace(/^\uFEFF/, ''), (key, value: unknown) => {
      if (key === '__proto__') throw new Error('Недопустимый ключ в копии.')
      return value
    })
    const data = z.looseObject({ version: z.number() }).parse(parsed)
    if (data.version === 1 && !('kana' in data)) {
      // v1 allowed placeholders like "?". Preserve the original value and require a reading on edit.
      const cards = z
        .array(storedCard)
        .parse(data.cards)
        .map((card) => (completeReading(card) ? card : { ...card, legacyReading: true }))
      return librarySchema.parse({ ...data, version: 3, kana: {}, grammar: {}, quiz: {}, cards })
    }
    if (data.version === 2 && !('grammar' in data) && !('quiz' in data))
      return librarySchema.parse({ ...data, version: 3, grammar: {}, quiz: {} })
    return librarySchema.parse(data)
  }
  return {
    version: 3,
    checkUpdates: true,
    theme: 'system',
    grammar: {},
    quiz: {},
    kana: {},
    cards: initialEntries.map((e, i) => ({
      ...createCard(e, 'starter-' + i),
      favorite: [0, 4, 7, 13, 16, 24, 27].includes(i),
    })),
    collections: ['Природа', 'Люди', 'Время', 'Повседневное'],
    view: 'grid',
    showReading: true,
    showMeaning: true,
  }
}

export class StorageConflict extends Error {}

export function saveLibrary(
  store: Pick<Storage, 'getItem' | 'setItem'>,
  library: Library,
  previous: string | null,
) {
  const serialized = JSON.stringify(librarySchema.parse(library))
  if (store.getItem(storageKey) !== previous) throw new StorageConflict()
  store.setItem(storageKey, serialized)
  return serialized
}

export function normalize(text: string) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 96))
    .replace(/[.\-\s]/g, '')
}

export function matches(card: Entry, query: string) {
  const q = normalize(query)
  return (
    !q ||
    [card.text, card.meaning, card.on, card.kun, card.reading, card.note].some((field) =>
      normalize(field).includes(q),
    )
  )
}

export function entryError(entry: Entry, cards: Card[], id?: string) {
  if (entry.moreExamples?.some((e) => !e.text.trim() && e.meaning.trim()))
    return { field: 'moreExamples', message: 'Допишите пример на японском.' }
  if (!entry.text.trim()) return { field: 'text', message: 'Укажите написание.' }
  if (entry.kind === 'kanji' && !isKanji(entry.text))
    return { field: 'text', message: 'Введите один кандзи или выберите тип «Слово».' }
  if (
    cards.some(
      (c) =>
        c.id !== id &&
        c.kind === entry.kind &&
        c.text.normalize('NFKC') === entry.text.trim().normalize('NFKC'),
    )
  )
    return { field: 'text', message: 'Такая карточка уже есть в словаре.' }
  if (entry.kind === 'kanji' && !hasReading(entry.on + entry.kun))
    return { field: 'on', message: 'Укажите хотя бы одно чтение.' }
  if (entry.kind === 'word' && !hasReading(entry.reading))
    return { field: 'reading', message: 'Укажите чтение слова.' }
}
export function issue(entry: Entry, cards: Card[], id?: string) {
  return entryError(entry, cards, id)?.message ?? ''
}

export function cleanEntry(entry: Entry): Entry {
  if (entry.moreExamples) entry = { ...entry, moreExamples: entry.moreExamples.filter((e) => e.text.trim()) }
  if (entry.kind === 'word') return entrySchema.parse({ ...entry, on: '', kun: '' })
  const readings = [entry.kun, entry.on].flatMap((s) => s.split(/[、,;\s]+/)).filter(hasReading)
  const reading = readings.includes(entry.reading) ? entry.reading : readings[0]
  return entrySchema.parse({ ...entry, reading: reading || entry.kun.trim() || entry.on.trim() })
}

export function selectMode(cards: Card[], mode: Mode) {
  return cards.filter((c) => mode === 'all' || c.kind === mode)
}

export function dueCards(cards: Card[], mode: Mode, time: number) {
  return selectMode(cards, mode)
    .filter((c) => c.due <= time)
    .sort((a, b) => a.due - b.due)
}

export const grades = { again: 'Ещё раз', good: 'Помню', easy: 'Легко' }
export type Grade = keyof typeof grades

export function schedule(card: Card, grade: Grade, time: number) {
  const interval =
    grade === 'again'
      ? 0
      : Math.min(180, grade === 'good' ? Math.max(1, card.interval * 2) : Math.max(3, card.interval * 3))
  const due = time + (interval ? interval * 86_400_000 : 600_000)
  return { ...card, due, interval }
}

export function nextReview(card: Card, time: number) {
  if (card.due <= time) return 'Сейчас'
  return new Date(card.due).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}
