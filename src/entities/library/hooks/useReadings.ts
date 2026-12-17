import { useMemo } from 'react'
import type { Reference } from '../model/study'
import type { Entry, Mode } from '../model/model'
import { useLocalData } from './useLocalData'

export function useReadings(kind: Entry['kind']) {
  const kanji = useLocalData('/kanji.json', kind === 'kanji')
  const words = useLocalData('/words.json', kind === 'word')
  const source = kind === 'kanji' ? kanji : words
  return { kanji, words, loading: source === undefined, failed: source === null }
}

export function useCatalogIndex() {
  return useLocalData('/index.json')
}

export function useReference(mode: Mode = 'all'): Reference {
  const words = useLocalData('/lexicon.json', mode !== 'kanji')
  const kanji = useLocalData('/kanji.json', mode !== 'word')
  const meanings = useLocalData('/kanji-ru.json', mode !== 'word')
  return useMemo(() => ({ words, kanji, meanings }), [words, kanji, meanings])
}

export function useExamples(kind: Entry['kind']) {
  return useLocalData(kind === 'kanji' ? '/kanji-examples.json' : '/word-examples.json')
}
