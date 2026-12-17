import { basicKanji, minna } from './lessons.ts'
import type { Catalog, Words } from './lookup.ts'
import { referenceEntry, type Lexicon, type Reference, type Sense, type Target } from './study.ts'

export const books = { basic: 'Basic Kanji Book 1', minna: 'Minna no Nihongo I' }
export type Book = keyof typeof books
export function isBook(value: string): value is Book {
  return value === 'basic' || value === 'minna'
}

type Position = Target & { lesson: number }
const additions = new Map<string, Sense[]>()

function lessonWord(entry: (typeof minna)[number][number], lesson: number): Position {
  if (typeof entry === 'string') return { kind: 'word', text: entry, lesson }
  const [text, id, reading, meaning, part] = entry
  const key = text.normalize('NFKC')
  const variants = additions.get(key) ?? []
  if (!variants.some((sense) => sense.id === id)) {
    variants.push({ id, reading, meaning, parts: [part], textbook: true, authored: true })
    additions.set(key, variants)
  }
  return { kind: 'word', text, lesson, senseId: id, reading }
}

const lessons = {
  basic: basicKanji.map((chars, i) =>
    Array.from(chars, (text): Position => ({ kind: 'kanji', text, lesson: i + 1 })),
  ),
  minna: minna.map((entries, i) => entries.map((entry) => lessonWord(entry, i + 1))),
}
export const lessonNumbers = {
  basic: lessons.basic.map((_, i) => String(i + 1)),
  minna: lessons.minna.map((_, i) => String(i + 1)),
}

// A spelling can occur in several lessons. Keep its first occurrence in the whole-book view.
function uniquePositions(rows: Position[]) {
  const seen = new Set<string>()
  return rows.filter(({ text }) => {
    if (seen.has(text)) return false
    seen.add(text)
    return true
  })
}

const all = { basic: uniquePositions(lessons.basic.flat()), minna: uniquePositions(lessons.minna.flat()) }

export function bookEntries(book: Book, lesson = '') {
  return lesson ? (lessons[book][Number(lesson) - 1] ?? []) : all[book]
}

export function bookItems(data: Reference, book: Book, lesson: string) {
  return bookEntries(book, lesson).map((position) => referenceEntry(data, position))
}

// Extend the same dictionaries used for search, editing, quizzes and personal cards, once per file load.
export function includeBookWords(index: Catalog): Catalog {
  return { ...index, words: [...new Set([...index.words, ...all.minna.map((item) => item.text)])] }
}

export function includeBookSenses(words: Lexicon) {
  for (const [text, variants] of additions) {
    const current = words[text] ?? []
    words[text] = [...current, ...variants.filter((v) => !current.some((s) => s.id === v.id))]
  }
  return words
}

export function includeBookReadings(words: Words) {
  for (const [text, variants] of additions) {
    words[text] = [...new Set([...(words[text] ?? []), ...variants.map((sense) => sense.reading)])]
  }
  return words
}
