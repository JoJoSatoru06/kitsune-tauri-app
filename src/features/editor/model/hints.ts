import { lookup, type Dictionaries } from '../../../entities/library/model/lookup.ts'
import type { Entry } from '../../../entities/library/model/model.ts'
import {
  getSense,
  referenceEntry,
  senses,
  type Reference,
  type Seed,
} from '../../../entities/library/model/study.ts'

type Readings = Dictionaries & { loading: boolean; failed: boolean }

function readingStatus(text: string, found: boolean, source: Readings) {
  if (!text) return 'Введите написание по-японски, чтобы увидеть чтения.'
  if (found) return 'Чтение можно изменить. Перевод заполняется вручную.'
  if (source.loading) return 'Ищу чтение…'
  if (source.failed) return 'Справочник недоступен. Укажите чтение вручную.'
  return 'Чтение не найдено. Укажите свой вариант.'
}

export function editorHints(entry: Entry, data: Readings, reference: Reference, seed?: Seed) {
  const text = entry.text.trim()
  const word = entry.kind === 'word'
  const options = lookup(data, entry.kind, text)
  const hint = options[0]
  const initial = seed?.text === text ? seed : undefined
  const list = word ? senses(reference, text) : []
  const target = { ...entry, text }
  const selected = word ? getSense(reference, target) : undefined
  const readings = new Set(list.map((sense) => sense.reading))
  for (const option of options) {
    if ('reading' in option) readings.add(option.reading)
  }

  return {
    on: initial?.on || (hint && 'on' in hint ? hint.on : ''),
    kun: initial?.kun || (hint && 'kun' in hint ? hint.kun : ''),
    reading: initial?.reading || (hint && 'reading' in hint ? hint.reading : ''),
    status: readingStatus(text, !!hint, data),
    suggestion: referenceEntry(reference, target, selected),
    alternatives: [...readings],
    sameReading: list.filter((sense) => sense.reading === entry.reading),
  }
}
