import { useState } from 'react'
import { useExamples, useReference } from '@/entities/library/hooks/useReadings'
import {
  examplesFor,
  getSense,
  referenceEntry,
  senses,
  supplement,
  type Target,
} from '@/entities/library/model/study'
import type { Card } from '@/entities/library/model/model'

export function useStudy(target: Target, personal?: Card) {
  const [choice, select] = useState<number>()
  const [confirm, setConfirm] = useState(false)
  const word = target.kind === 'word'
  const data = useReference(word, true)
  const examples = useExamples(target.kind)
  const variants = word ? senses(data, target.text) : []
  const first = word ? getSense(data, target) : undefined
  const current = choice === undefined ? first : variants[choice]
  const reference = referenceEntry(data, target, current)
  const item = personal && choice === undefined ? supplement(data, personal) : reference
  const samples = examples
    ? examplesFor(item, examples, current).filter((e) => e.text !== personal?.example)
    : []
  const chars = word
    ? [...new Set([...target.text])]
        .filter((ch) => data.kanji?.[ch])
        .map((ch) => ({
          text: ch,
          reading: data.kanji![ch].slice(0, 2).filter(Boolean).join(' · '),
          meaning: data.meanings?.[ch],
        }))
    : []
  return {
    item,
    reference,
    variants,
    current,
    personal,
    selected: choice,
    select,
    samples,
    chars,
    strokes: data.kanji?.[target.text]?.[2],
    confirm,
    setConfirm,
    loading: examples === undefined,
    failed: examples === null,
  }
}
export type StudyState = ReturnType<typeof useStudy>
