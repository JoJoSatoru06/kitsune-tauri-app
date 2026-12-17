import type { Characters, Catalog, Words } from '../model/lookup'
import type { ExampleMap, Lexicon } from '../model/study'

export type Sources = {
  '/index.json': Catalog
  '/kanji.json': Characters
  '/kanji-ru.json': Record<string, string>
  '/words.json': Words
  '/lexicon.json': Lexicon
  '/kanji-examples.json': ExampleMap
  '/word-examples.json': ExampleMap
}

export type DictionaryPath = keyof Sources
const cache = new Map<DictionaryPath, Promise<unknown>>()

export function loadDictionary<Path extends DictionaryPath>(path: Path): Promise<Sources[Path]> {
  let request = cache.get(path)
  if (!request) {
    request = fetch(path).then((response) => {
      if (!response.ok) throw Error('Справочник недоступен')
      return response.json() as Promise<unknown>
    })
    cache.set(path, request)
    void request.catch(() => cache.delete(path))
  }
  return request as Promise<Sources[Path]>
}
