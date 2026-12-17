import { useState, useRef } from 'react'
import { useWindowEvent } from '@siberiacancode/reactuse'
import type { Card, Mode } from '@/entities/library/model/model'
import { dictionaryRows, ordering } from '../model/dictionary'
import { supplement } from '@/entities/library/model/study'
import { useReference } from '@/entities/library/hooks/useReadings'

export function useDictionary(cards: Card[]) {
  const [mode, setMode] = useState<Mode>('all')
  const [part, setPart] = useState('all')
  const [query, search] = useState('')
  const [filter, filterBy] = useState('all')
  const [order, sortBy] = useState(ordering[0])
  const input = useRef<HTMLInputElement>(null)
  useWindowEvent('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK' && !document.querySelector('[role=dialog]')) {
      e.preventDefault()
      input.current?.select()
    }
  })
  const data = useReference()
  const { matched, visible } = dictionaryRows(cards, data, { mode, query, filter, order, part })

  function clear() {
    search('')
    filterBy('all')
    setMode('all')
    setPart('all')
    sortBy(ordering[0])
  }

  return {
    mode,
    setMode,
    query,
    search,
    filter,
    filterBy,
    order,
    sortBy,
    input,
    matched,
    visible,
    clear,
    ordering,
    part,
    setPart,
    display: (card: Card) => supplement(data, card),
  }
}
