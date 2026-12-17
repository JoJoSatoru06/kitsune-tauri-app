import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Card } from '@/entities/library/model/model'
import { talk, type Target, type Seed } from '@/entities/library/model/study'
import { useCatalog as useIndex, useReference } from '@/entities/library/hooks/useReadings'
import { catalogOptions, catalogPage, catalogRows, searchCatalog, type Section } from '../model/catalog'

export type CatalogProps = {
  cards: Card[]
  open: (card: Card) => void
  add: (kind: Card['kind'], seed: Seed) => void
}

export function useCatalog({ cards, open, add }: CatalogProps) {
  const [params, setParams] = useSearchParams()
  const options = catalogOptions(params)
  const { section, topic, query } = options
  const selected = params.get('id')
  const kind = section === 'kanji' ? 'kanji' : 'word'
  const index = useIndex()
  const data = useReference(kind === 'word', kind === 'kanji')
  const inputs = kind === 'kanji' ? [index, data.kanji, data.meanings] : [index, data.words]
  const rows = useMemo(() => catalogRows(index, data, section, topic), [index, data, section, topic])
  const matches = useMemo(() => searchCatalog(rows, query), [rows, query])
  const owned = useMemo(
    () =>
      new Map(cards.filter((card) => card.kind === kind).map((card) => [card.text.normalize('NFKC'), card])),
    [cards, kind],
  )

  function change(key: string, value: string, replace = false) {
    const next = key === 'tab' ? new URLSearchParams() : new URLSearchParams(params)
    if (key !== 'id') next.delete('id')
    if (key !== 'id' && key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace })
    if (key !== 'id' && key !== 'q') window.scrollTo(0, 0)
  }

  const existing = (target: Target) => owned.get(target.text.normalize('NFKC'))
  const close = () => change('id', '', true)

  function choose(target: Target, seed?: Seed) {
    const card = existing(target)
    if (selected) close()
    if (card) return open(card)
    const { text, reading, senseId } = target
    add(kind, seed ?? (kind === 'word' ? { text, reading, senseId } : { text }))
  }

  return {
    ...options,
    ...catalogPage(matches, params.get('page')),
    count: { talk: talk.length, kanji: index?.kanji.length, word: index?.words.length },
    failed: inputs.includes(null),
    loading: inputs.includes(undefined),
    entry: selected ? rows.find((row) => row.item.text === selected)?.item : undefined,
    existing,
    close,
    choose,
    select: (tab: Section) => change('tab', tab),
    search: (value: string) => change('q', value, true),
    filter: (v: string) => change('filter', v),
    view: (text: string) => change('id', text),
    show: (page: number) => change('page', String(page)),
  }
}
