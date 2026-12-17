import { useState, useRef } from 'react'
import { useWindowEvent } from '@siberiacancode/reactuse'
import type { Card } from '@/entities/library/model/model'
import { defaultOptions, dictionaryRows } from '../model/dictionary'
import { supplement } from '@/entities/library/model/study'
import { useReference } from '@/entities/library/hooks/useReadings'

function useSearchShortcut() {
  const input = useRef<HTMLInputElement>(null)
  useWindowEvent('keydown', (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.code !== 'KeyK') return
    if (document.querySelector('[role=dialog]')) return
    event.preventDefault()
    input.current?.select()
  })
  return input
}

export function useDictionary(cards: Card[]) {
  const [options, setOptions] = useState(defaultOptions)
  const input = useSearchShortcut()
  const data = useReference()
  const rows = dictionaryRows(cards, data, options)

  function change(patch: Partial<typeof options>) {
    setOptions((current) => ({ ...current, ...patch }))
  }

  return {
    options,
    change,
    input,
    ...rows,
    clear: () => setOptions(defaultOptions),
    display: (card: Card) => supplement(data, card),
  }
}
