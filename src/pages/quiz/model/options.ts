import { isBook, lessonNumbers } from '../../../entities/library/model/textbooks.ts'
import type { Mode } from '../../../entities/library/model/model.ts'
import { topics, gradesList } from '../../../entities/library/model/study.ts'
import { parts, partNames } from '../../../entities/library/model/parts.ts'
import { decks, quizModes, type Deck, type QuizMode } from './quiz.ts'

const kinds: Mode[] = ['all', 'kanji', 'word']
const allDecks = Object.keys(decks) as Deck[]
const allModes = Object.keys(quizModes) as QuizMode[]

export function quizOptions(params: URLSearchParams, collections: string[]) {
  const deck = allDecks.find((key) => key === params.get('deck')) ?? 'personal'
  const personal = deck === 'personal' || deck === 'collection' || deck === 'favorites'
  const modes =
    personal || deck === 'kanji' || deck === 'basic'
      ? allModes
      : allModes.filter((m) => m !== 'on' && m !== 'kun')
  const mode = modes.find((key) => key === params.get('mode')) ?? 'meaning'
  const kind = personal ? (kinds.find((key) => key === params.get('kind')) ?? 'all') : 'all'
  const count = [5, 10, 20].find((n) => n === Number(params.get('count'))) ?? 10

  const choices = {
    ...lessonNumbers,
    collection: collections,
    talk: topics,
    kanji: gradesList,
    word: parts,
    personal: [],
    favorites: [],
  }
  const filters = choices[deck].map((value) => ({
    value,
    label: isBook(deck)
      ? 'Урок ' + value
      : deck === 'word'
        ? partNames[value as keyof typeof partNames]
        : value,
  }))
  const fallback = deck === 'collection' ? (collections[0] ?? '') : ''
  const filter = filters.find(({ value }) => value === params.get('filter'))?.value ?? fallback
  return { deck, personal, modes, mode, kinds, kind, count, filters, filter }
}

export type QuizOption = 'deck' | 'mode' | 'filter' | 'kind' | 'count'

export function changeQuizOption(params: URLSearchParams, key: QuizOption, value: string) {
  const next = new URLSearchParams(params)
  if (key === 'deck') {
    next.delete('filter')
    next.delete('kind')
  }
  next.set(key, value)
  return next
}
