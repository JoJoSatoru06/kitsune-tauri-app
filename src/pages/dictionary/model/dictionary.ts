import { matches, selectMode, type Card, type Mode } from '../../../entities/library/model/model.ts'
import { getSense, supplement, type Reference } from '../../../entities/library/model/study.ts'

export const ordering = ['Сначала новые', 'Сначала старые', 'По переводу', 'По чтению']

type Options = { mode: Mode; query: string; filter: string; order: string; part: string }

export const defaultOptions: Options = {
  mode: 'all',
  query: '',
  filter: 'all',
  order: ordering[0],
  part: 'all',
}

function matchesPart(card: Card, data: Reference, part: string) {
  if (part === 'all') return true
  if (card.kind !== 'word') return false
  if (card.part) return card.part === part
  return getSense(data, card)?.parts.some((value) => value === part)
}

export function dictionaryRows(cards: Card[], data: Reference, options: Options) {
  const { mode, query, filter, order, part } = options
  const matched = cards.filter((card) => {
    if (filter !== 'all' && card.level !== filter) return false
    if (!matchesPart(card, data, part)) return false
    return !query || matches(supplement(data, card), query)
  })
  const visible = selectMode(matched, mode)
  if (order === ordering[1]) visible.reverse()
  if (order === ordering[2])
    visible.sort((a, b) => supplement(data, a).meaning.localeCompare(supplement(data, b).meaning, 'ru'))
  if (order === ordering[3]) visible.sort((a, b) => a.reading.localeCompare(b.reading, 'ja'))
  return { matched, visible }
}
