import { bookEntries, isBook } from '@/entities/library/model/textbooks'
import { useMemo } from 'react'
import { useCatalogRoute } from './useCatalogRoute'
import type { Card } from '@/entities/library/model/model'
import { talk, type Target, type Seed } from '@/entities/library/model/study'
import { useCatalogIndex, useReference } from '@/entities/library/hooks/useReadings'
import { catalogKind, catalogPage, catalogRows, searchCatalog } from '../model/catalog'

export type CatalogProps = {
  cards: Card[]
  open: (card: Card) => void
  add: (kind: Card['kind'], seed: Seed) => void
}

export function useCatalog({ cards, open, add }: CatalogProps) {
  const route = useCatalogRoute()
  const { section, topic, query, selected } = route
  const kind = catalogKind(section)
  const index = useCatalogIndex()
  const data = useReference(kind)
  const inputs = kind === 'kanji' ? [index, data.kanji, data.meanings] : [index, data.words]
  const rows = useMemo(() => catalogRows(index, data, section, topic), [index, data, section, topic])
  const matches = useMemo(() => searchCatalog(rows, query), [rows, query])
  const owned = useMemo(
    () =>
      new Map(cards.filter((card) => card.kind === kind).map((card) => [card.text.normalize('NFKC'), card])),
    [cards, kind],
  )

  const existing = (target: Target) => owned.get(target.text.normalize('NFKC'))

  function choose(target: Target, seed?: Seed) {
    const card = existing(target)
    if (selected) route.close()
    if (card) return open(card)
    const { text, reading, senseId } = target
    add(kind, seed ?? (kind === 'word' ? { text, reading, senseId } : { text }))
  }

  return {
    ...route,
    ...catalogPage(matches, route.page),
    quizLink: isBook(section)
      ? '/quiz?' + new URLSearchParams({ deck: section, filter: topic }).toString()
      : '',
    count: {
      basic: bookEntries('basic').length,
      minna: bookEntries('minna').length,
      talk: talk.length,
      kanji: index?.kanji.length,
      word: index?.words.length,
    },
    failed: inputs.includes(null),
    loading: inputs.includes(undefined),
    entry: selected ? rows.find((row) => row.id === selected)?.item : undefined,
    existing,
    choose,
  }
}
