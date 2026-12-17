import type { Entry } from './model.ts'

export type Characters = Record<string, [string, string, number]>
export type Words = Record<string, string[]>
export type Catalog = { kanji: [string, number][]; words: string[] }
export type Dictionaries = { kanji?: Characters | null; words?: Words | null }
type Reading = Pick<Entry, 'on' | 'kun'> | Pick<Entry, 'reading'>

export function lookup(data: Dictionaries, kind: Entry['kind'], raw: string): Reading[] {
  const text = raw.trim().normalize('NFKC')
  if (!text) return []
  if (kind === 'kanji') {
    const char = data.kanji?.[raw.trim()] ?? data.kanji?.[text]
    return Array.isArray(char) ? [{ on: char[0], kun: char[1] }] : []
  }
  const words = data.words?.[text]
  if (Array.isArray(words)) return words.map((reading) => ({ reading }))
  return /^[ぁ-ゖァ-ヶー]+$/.test(text) ? [{ reading: text }] : []
}
