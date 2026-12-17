import { useEffect, useRef, useState } from 'react'
import { grade, parts, repeatRound, startRound, type Lesson } from '../model/grammar-lessons'
import type { GrammarProps } from './useGrammar'

export function useGrammarPractice(lesson: Lesson, record: GrammarProps['record']) {
  const [round, setRound] = useState(() => startRound(lesson.questions))
  const [saveError, setSaveError] = useState(false)
  const prompt = useRef<HTMLHeadingElement>(null)
  const current = round.questions[round.index]
  const answered = Boolean(round.choice)

  // Переводим фокус при смене задания, оставляя обратную связь в live-region.
  useEffect(() => {
    prompt.current?.focus({ preventScroll: true })
  }, [round.index, round.questions])

  function answer(value: string) {
    const result = grade(round, value)
    if (!result) return
    if (!record(lesson.key, result.correct)) return setSaveError(true)
    setSaveError(false)
    setRound(result.round)
  }

  function next() {
    if (!answered) return
    setRound({ ...round, index: round.index + 1, choice: undefined })
  }

  return {
    ...round,
    count: round.questions.length,
    answered,
    current,
    prompt,
    saveError,
    correct: answered && parts(current[0]).answer === round.choice,
    answer,
    next,
    restart: () => setRound(repeatRound(lesson.questions)),
    retryMistakes: () => setRound(repeatRound(round.mistakes)),
  }
}
