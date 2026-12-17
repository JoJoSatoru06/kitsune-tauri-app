import { useState } from 'react'
import {
  answerQuestion,
  missedSigns,
  retryMistakes,
  startRound,
  type Alphabet,
  type KanaScope,
  type Sign,
  type Round,
} from '@/entities/library/model/kana'
import type { KanaProps } from './useKana'

export function useKanaExercise(
  { progress, record }: KanaProps,
  alphabet: Alphabet,
  signs: Sign[],
  currentRow: Sign[],
) {
  const [round, setRound] = useState<Round | null>(null)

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
    start,
    stop: () => setRound(null),
    exercise: round && { round, alphabet, missed, answer, next, again },
  }
}
