import {
  examplesFor,
  getSense,
  referenceEntry,
  senses,
  supplement,
  type ExampleMap,
  type Target,
  type Reference,
} from '../../../entities/library/model/study.ts'
import type { Card } from '../../../entities/library/model/model.ts'

function kanjiInWord(word: string, data: Reference) {
  return [...new Set(word)].flatMap((text) => {
    const sign = data.kanji?.[text]
    if (!sign) return []
    return [{ text, reading: sign.slice(0, 2).filter(Boolean).join(' · '), meaning: data.meanings?.[text] }]
  })
}

export function studyDetails(
  target: Target,
  data: Reference,
  examples: ExampleMap | null | undefined,
  choice?: number,
  personal?: Card,
) {
  const word = target.kind === 'word'
  const variants = word ? senses(data, target.text) : []
  const first = word ? getSense(data, target) : undefined
  const current = choice === undefined ? first : variants[choice]
  const reference = referenceEntry(data, target, current)
  const item = personal && choice === undefined ? supplement(data, personal) : reference
  const samples = examples
    ? examplesFor(item, examples, current).filter((e) => e.text !== personal?.example)
    : []
  const chars = word ? kanjiInWord(target.text, data) : []
  return {
    item,
    reference,
    variants,
    current,
    personal,
    samples,
    chars,
    strokes: data.kanji?.[target.text]?.[2],
  }
}
