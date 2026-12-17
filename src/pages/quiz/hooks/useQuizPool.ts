import { useMemo } from 'react'
import { useCatalogIndex, useReference } from '@/entities/library/hooks/useReadings'
import type { Card } from '@/entities/library/model/model'
import { itemsFor, eligible, type Selection } from '../model/quiz'

export function useQuizPool(options: Selection, cards: Card[]) {
  const data = useReference()
  const index = useCatalogIndex()
  const pool = useMemo(() => {
    if (!index || !data.kanji || !data.words || !data.meanings) return []
    return itemsFor(options, { cards }, data, index).filter((item) => eligible(item, options.mode))
  }, [options, cards, data, index])

  const sources = [index, data.kanji, data.words, data.meanings]
  return { pool, data, loading: sources.includes(undefined), failed: sources.includes(null) }
}
