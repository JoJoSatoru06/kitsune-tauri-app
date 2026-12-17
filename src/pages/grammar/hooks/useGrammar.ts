import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { lessons } from '../model/grammar-lessons'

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
