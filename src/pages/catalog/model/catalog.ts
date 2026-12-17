import {
  bookEntries,
  books,
  isBook,
  lessonNumbers,
  type Book,
} from '../../../entities/library/model/textbooks.ts'
import { normalize } from '../../../entities/library/model/model.ts'
import type { Catalog } from '../../../entities/library/model/lookup.ts'
import { partNames, parts, type Part } from '../../../entities/library/model/parts.ts'
import {
  gradesList,
  gradeName,
  topics,
  talk,
  senses,
  referenceEntry,
  type Reference,
} from '../../../entities/library/model/study.ts'

export const sections = { talk: 'Для общения', kanji: 'Кандзи', word: 'Слова' }
export type Section = keyof typeof sections | Book
const filters = { ...lessonNumbers, word: parts, kanji: gradesList, talk: topics }

export function catalogOptions(params: URLSearchParams, textbooks = false) {
  const tab = params.get('tab')
  const section: Section = textbooks
    ? tab === 'minna'
      ? 'minna'
      : 'basic'
    : tab === 'kanji' || tab === 'word'
      ? tab
      : 'talk'
  const filterSet: string[] = filters[section]
  const topic = filterSet.find((value) => value === params.get('filter')) ?? ''
  return { section, sections: textbooks ? books : sections, filterSet, topic, query: params.get('q') ?? '' }
}

type SourceRow = { text: string; topic: string; reading?: string; senseId?: string }
export function catalogKind(section: Section) {
  return section === 'kanji' || section === 'basic' ? 'kanji' : 'word'
}

function sourceRows(index: Catalog, section: Section, topic: string): SourceRow[] {
  if (isBook(section))
    return bookEntries(section, topic).map((entry) => ({ ...entry, topic: String(entry.lesson) }))
  if (section === 'talk') return talk
  if (section === 'kanji') return index.kanji.map(([text, grade]) => ({ text, topic: gradeName(grade) }))
  return index.words.map((text) => ({ text, topic: '' }))
}

export function catalogRows(
  index: Catalog | null | undefined,
  data: Reference,
  section: Section,
  topic: string,
) {
  if (!index) return []
  const kind = catalogKind(section)
  if (kind === 'word' ? !data.words : !data.kanji || !data.meanings) return []

  const rows = []
  for (const row of sourceRows(index, section, topic)) {
    if (topic && section !== 'word' && row.topic !== topic) continue
    const list = kind === 'word' ? senses(data, row.text) : []
    const byPart = section === 'word' && topic
    const sense = byPart ? list.find((s) => s.parts.includes(topic as Part)) : undefined
    if (byPart && !sense) continue
    const item = referenceEntry(data, { ...row, kind }, sense)
    const categories = [...new Set(list.flatMap((s) => s.parts))]
    const detail = isBook(section)
      ? 'Урок ' + row.topic
      : section === 'word'
        ? categories.map((p) => partNames[p]).join(' · ')
        : row.topic
    const fields = [
      item.text,
      item.on,
      item.kun,
      item.reading,
      item.meaning,
      ...list.flatMap((s) => [s.reading, s.meaning, s.spelling ?? '']),
    ]
    const id = isBook(section) && topic && row.senseId ? row.text + ':' + row.senseId : row.text
    rows.push({ id, item, detail, match: normalize(fields.join('|')) })
  }
  return rows
}

type Rows = ReturnType<typeof catalogRows>
export function searchCatalog(rows: Rows, query: string) {
  const q = normalize(query)
  if (!q) return rows
  const result = rows.filter((row) => row.match.includes(q))
  const exact = result.findIndex((row) => normalize(row.item.text) === q)
  if (exact > 0) result.unshift(...result.splice(exact, 1))
  return result
}

export function catalogPage(result: Rows, requested: string | null) {
  const size = 32
  const last = Math.max(0, Math.ceil(result.length / size) - 1)
  const page = Math.min(Math.max(0, Number.parseInt(requested ?? '0', 10) || 0), last)
  const start = page * size
  const rows = result.slice(start, start + size)
  return { page, start, end: start + rows.length, total: result.length, rows }
}
