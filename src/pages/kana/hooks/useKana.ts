import { useState } from 'react'
import {
  answerQuestion,
  sections,
  missedSigns,
  retryMistakes,
  type KanaScope,
  startRound,
  type Alphabet,
  type KanaProgress,
  type Round,
} from '@/entities/library/model/kana'

export interface KanaProps {
  progress: KanaProgress
  record: (progress: KanaProgress) => boolean
}

export function useKana({ progress, record }: KanaProps) {
  const [alphabet, setAlphabet] = useState<Alphabet>('hiragana')
  const [sectionIndex, setSection] = useState(0)
  const [selected, select] = useState(sections[0].rows[0][0])
  const [round, setRound] = useState<Round | null>(null)
  const section = sections[sectionIndex]
  const signs = section.rows.flat()
  const currentRow = section.rows.find((row) => row.includes(selected))!
  const other: Alphabet = alphabet === 'hiragana' ? 'katakana' : 'hiragana'
  const solved = new Set(signs.filter((s) => progress[s[alphabet]]?.correct > 0))
  const score = progress[selected[alphabet]]
  const [word, meaning] = selected.examples[alphabet]

  function start(scope: KanaScope) {
    const items = scope === 'row' ? currentRow : signs
    setRound(startRound(items, signs, alphabet, progress, scope))
    window.scrollTo(0, 0)
  }

  function answer(choice: string) {
    if (!round) return
    const result = answerQuestion(round, alphabet, choice, progress)
    if (result && record(result.progress)) setRound(result.round)
  }

  function changeSection(value: string) {
    const index = Number(value)
    setSection(index)
    select(sections[index].rows[0][0])
  }

  function next() {
    if (!round || round.answers.length !== round.index + 1) return
    setRound({ ...round, index: round.index + 1 })
  }

  const missed = round && round.index === round.questions.length ? missedSigns(round) : []

  function again() {
    if (!round) return
    if (!missed.length) return start(round.scope)
    setRound(retryMistakes(round, signs))
    window.scrollTo(0, 0)
  }

  return {
    alphabet,
    setAlphabet,
    section,
    sectionIndex,
    changeSection,
    total: signs.length,
    solved,
    selected,
    select,
    score,
    other,
    word,
    meaning,
    start,
    stop: () => setRound(null),
    exercise: round && {
      round,
      alphabet,
      missed,
      answer,
      next,
      again,
    },
  }
}
