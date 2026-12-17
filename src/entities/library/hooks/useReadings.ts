import type { Reference, Lexicon, ExampleMap } from '../model/study'
import { useEffect, useState, useMemo } from 'react'
import type { Characters, Catalog, Words } from '../model/lookup'

export function useLocalData<T>(path: string, enabled = true) {
  const [data, setData] = useState<T | null>()
  useEffect(() => {
    if (!enabled) return
    const load =
      cache.get(path) ??
      fetch(path).then((response) => {
        if (!response.ok) throw Error('Dictionary unavailable')
        return response.json()
      })
    cache.set(path, load)
    load.then(
      (value) => setData(value as T),
      () => {
        cache.delete(path)
        setData(null)
      },
    )
  }, [enabled, path])
  return data
}

const cache = new Map<string, Promise<unknown>>()

export function useReadings(kind: 'kanji' | 'word') {
  const kanji = useLocalData<Characters>('/kanji.json', kind === 'kanji')
  const words = useLocalData<Words>('/words.json', kind === 'word')
  const source = kind === 'kanji' ? kanji : words
  return { kanji, words, loading: source === undefined, failed: source === null }
}

export function useCatalog() {
  return useLocalData<Catalog>('/index.json')
}

export function useReference(loadWords = true, loadSigns = true): Reference {
  const words = useLocalData<Lexicon>('/lexicon.json', loadWords)
  const kanji = useLocalData<Characters>('/kanji.json', loadSigns)
  const meanings = useLocalData<Record<string, string>>('/kanji-ru.json', loadSigns)
  return useMemo(() => ({ words, kanji, meanings }), [words, kanji, meanings])
}

export function useExamples(kind: 'kanji' | 'word') {
  const signs = useLocalData<ExampleMap>('/kanji-examples.json', kind === 'kanji')
  const words = useLocalData<ExampleMap>('/word-examples.json', kind === 'word')
  return kind === 'kanji' ? signs : words
}
