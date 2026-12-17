import { useState } from 'react'
import { sections, type Alphabet, type KanaProgress, type Sign } from '@/entities/library/model/kana'
import { useKanaExercise } from './useKanaExercise'

export interface KanaProps {
  progress: KanaProgress
  record: (progress: KanaProgress) => boolean
}

function firstSign(sectionIndex: number) {
  return { sectionIndex, selected: sections[sectionIndex].rows[0][0] }
}

export function useKana(props: KanaProps) {
  const [alphabet, setAlphabet] = useState<Alphabet>('hiragana')
  const [{ sectionIndex, selected }, setSelection] = useState(() => firstSign(0))
  const section = sections[sectionIndex]
  const signs = section.rows.flat()
  const currentRow = section.rows.find((row) => row.includes(selected)) ?? section.rows[0]
  const practice = useKanaExercise(props, alphabet, signs, currentRow)
  const solved = new Set(signs.filter((s) => props.progress[s[alphabet]]?.correct > 0))
  const [word, meaning] = selected.examples[alphabet]
  const other: Alphabet = alphabet === 'hiragana' ? 'katakana' : 'hiragana'

  return {
    ...practice,
    alphabet,
    setAlphabet,
    section,
    sectionIndex,
    solved,
    selected,
    word,
    meaning,
    other,
    changeSection: (value: string) => setSelection(firstSign(Number(value))),
    select: (sign: Sign) => setSelection({ sectionIndex, selected: sign }),
    total: signs.length,
    score: props.progress[selected[alphabet]],
  }
}
