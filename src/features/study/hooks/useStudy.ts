import { useState } from 'react'
import { useExamples, useReference } from '@/entities/library/hooks/useReadings'
import type { Target } from '@/entities/library/model/study'
import type { Card } from '@/entities/library/model/model'
import { studyDetails } from '../model/details'

export function useStudy(target: Target, personal?: Card) {
  const [selected, select] = useState<number>()
  const data = useReference(target.kind === 'word' ? 'all' : 'kanji')
  const examples = useExamples(target.kind)

  return {
    ...studyDetails(target, data, examples, selected, personal),
    selected,
    select,
    loading: examples === undefined,
    failed: examples === null,
  }
}
export type StudyState = ReturnType<typeof useStudy>
