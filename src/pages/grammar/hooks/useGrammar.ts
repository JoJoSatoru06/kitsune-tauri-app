import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { grade, lessons, parts, repeatRound, startRound, type Lesson } from '../model/grammar-lessons'

export type GrammarProps = {
  progress: Record<string, { correct: number; wrong: number }>
  record: (key: string, correct: boolean) => boolean
}

export function useGrammar() {
  const [params, setParams] = useSearchParams()
  const lesson = lessons.find((item) => item.key === params.get('topic')) ?? lessons[0]
  const practice = params.get('mode') === 'practice'
  const nextLesson = lessons[lessons.indexOf(lesson) + 1]

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [lesson.key, practice])

  function navigate(topic: string, exercises: boolean) {
    if (lesson.key === topic && practice === exercises) return
    setParams(exercises ? { topic, mode: 'practice' } : { topic })
  }
  return {
    lesson,
    practice,
    nextLesson,
    choose: (topic: string) => navigate(topic, practice),
    openTheory: () => navigate(lesson.key, false),
    openPractice: () => navigate(lesson.key, true),
    openNext: () => nextLesson && navigate(nextLesson.key, false),
  }
}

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
