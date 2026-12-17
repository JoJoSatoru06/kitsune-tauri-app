import { books, bookItems, isBook } from '../../../entities/library/model/textbooks.ts'
import { normalize, type Library, type Mode } from '../../../entities/library/model/model.ts'
import {
  gradeName,
  referenceEntry,
  senses,
  supplement,
  talk,
  type Reference,
  type StudyItem,
} from '../../../entities/library/model/study.ts'
import type { Catalog } from '../../../entities/library/model/lookup.ts'
import { speechText } from '../../../shared/lib/speech.ts'

export const quizModes = {
  meaning: 'Перевод',
  reading: 'Чтение',
  reverse: 'Написание',
  audio: 'На слух',
  on: 'Онъёми',
  kun: 'Кунъёми',
}
export type QuizMode = keyof typeof quizModes
export const prompts: Record<QuizMode, string> = {
  meaning: 'Выберите перевод',
  reading: 'Как это читается?',
  reverse: 'Выберите написание',
  audio: 'Какое слово вы слышите?',
  on: 'Выберите одно из онных чтений',
  kun: 'Выберите одно из кунных чтений',
}
export const decks = {
  personal: 'Мой словарь',
  favorites: 'Избранное',
  collection: 'Коллекция',
  kanji: 'Кандзи из каталога',
  word: 'Слова из каталога',
  talk: 'Для общения',
  ...books,
}
export type Deck = keyof typeof decks
export type Selection = { deck: Deck; kind: Mode; filter: string; mode: QuizMode }
export type Question = { item: StudyItem; prompt: string; correct: string; options: string[] }
export type Round = { questions: Question[]; index: number; answers: string[] }

export function itemsFor(
  { deck, kind, filter, mode }: Selection,
  library: Pick<Library, 'cards'>,
  data: Reference,
  index: Catalog,
): StudyItem[] {
  if (isBook(deck)) return bookItems(data, deck, filter)
  const type = mode === 'on' || mode === 'kun' ? 'kanji' : kind
  if (deck === 'kanji')
    return index.kanji
      .filter(([, g]) => !filter || filter === gradeName(g))
      .map(([text]) => referenceEntry(data, { kind: 'kanji', text }))
  if (deck === 'word')
    return index.words.flatMap((text) => {
      const sense = senses(data, text).find((s) => !filter || s.parts.some((p) => p === filter))
      return sense ? [referenceEntry(data, { kind: 'word', text }, sense)] : []
    })
  if (deck === 'talk')
    return talk
      .filter((t) => !filter || t.topic === filter)
      .map((t) => referenceEntry(data, { ...t, kind: 'word' }))
  return library.cards
    .filter(
      (c) =>
        (deck === 'personal' || (deck === 'collection' ? !!filter && c.collection === filter : c.favorite)) &&
        (type === 'all' || type === c.kind),
    )
    .map((c) => supplement(data, c))
}
const split = (s: string) => s.split(/[、,;／/\s]+/).filter(Boolean)
const simple = (s: string) =>
  normalize(s)
    .replace(/[?!…«»()'。]/g, '')
    .replaceAll('ё', 'е')
const russian = (s: string) => s.split(/[,;/]/).map(simple).filter(Boolean)
function shuffle<T>(input: T[]) {
  const a = [...input]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
function pair(item: StudyItem, mode: QuizMode) {
  const { text, reading, meaning } = item
  switch (mode) {
    case 'on':
    case 'kun':
      return [text, split(item[mode])[0] ?? '']
    case 'audio':
      return [speechText(reading), text]
    case 'reverse':
      return [meaning, text]
    case 'meaning':
      return [text, meaning]
    case 'reading':
      return [text, reading]
  }
}
export function eligible(item: StudyItem, mode: QuizMode) {
  const [p, a] = pair(item, mode)
  if (!p || !a || (simple(p) === simple(a) && mode !== 'audio')) return false
  if (['reading', 'on', 'kun', 'audio'].includes(mode) && !speechText(mode === 'audio' ? p : a)) return false
  if ((mode === 'on' || mode === 'kun') && item.kind !== 'kanji') return false
  return true
}
// Ambiguous prompts exclude alternatives across all dictionary readings, including personal edits.
function identities(item: StudyItem, mode: QuizMode, data: Reference) {
  const variants = item.kind === 'word' ? senses(data, item.text) : []
  const aliases = [item.text, ...variants.map((v) => v.spelling ?? '')].filter(Boolean).map(simple)
  const fields =
    mode === 'meaning' || mode === 'reverse'
      ? [
          item.meaning,
          ...variants.map((v) => v.meaning),
          item.kind === 'kanji' ? (data.meanings?.[item.text] ?? '') : '',
        ].flatMap(russian)
      : [
          item.reading,
          item.on,
          item.kun,
          ...variants.flatMap((v) => [v.reading, ...(v.alternativeReadings ?? [])]),
          ...(item.kind === 'kanji' ? (data.kanji?.[item.text]?.slice(0, 2).map(String) ?? []) : []),
        ]
          .flatMap(split)
          .map(simple)
  return [...aliases.map((a) => 't' + a), ...fields.filter(Boolean).map((f) => 'a' + f)]
}
export function buildRound(items: StudyItem[], mode: QuizMode, data: Reference, count = 10): Round {
  const pool = shuffle(items.filter((i) => eligible(i, mode)))
  const questions: Question[] = []
  const asked = new Set<string>()
  // A small fixed pool bounds work on degenerate material such as a collection of homophones.
  const candidates = pool.slice(0, Math.max(120, count * 3))
  for (const item of candidates) {
    const [prompt, correct] = pair(item, mode)
    if (asked.has(simple(prompt))) continue
    const used = new Set(identities(item, mode, data))
    const options = [correct]
    for (const other of shuffle(candidates)) {
      if (item === other) continue
      const keys = identities(other, mode, data)
      if (keys.some((key) => used.has(key))) continue
      const [, answer] = pair(other, mode)
      if (options.some((v) => simple(v) === simple(answer))) continue
      keys.forEach((key) => used.add(key))
      options.push(answer)
      if (options.length === 4) break
    }
    if (options.length < 2) continue
    asked.add(simple(prompt))
    const answerItem = mode === 'on' || mode === 'kun' ? { ...item, reading: correct } : item
    questions.push({ item: answerItem, prompt, correct, options: shuffle(options) })
    if (questions.length >= count) break
  }
  return { questions, index: 0, answers: [] }
}
export function answerQuiz(round: Round, choice: string): Round | undefined {
  const q = round.questions[round.index]
  if (!q || round.index !== round.answers.length || !q.options.includes(choice)) return
  return { ...round, answers: [...round.answers, choice] }
}
export function advance(round: Round): Round {
  return round.answers.length === round.index + 1 ? { ...round, index: round.index + 1 } : round
}
export function mistakes(round: Round) {
  return round.questions.filter((q, i) => round.answers[i] !== undefined && q.correct !== round.answers[i])
}
export function retryQuiz(round: Round): Round {
  return {
    index: 0,
    answers: [],
    questions: shuffle(mistakes(round)).map((q) => ({ ...q, options: shuffle(q.options) })),
  }
}
