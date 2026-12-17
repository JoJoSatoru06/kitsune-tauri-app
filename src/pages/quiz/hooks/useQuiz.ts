import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { totals, type Library } from '@/entities/library/model/model'
import { quizOptions, changeQuizOption, type QuizOption } from '../model/options'
import { useQuizPool } from './useQuizPool'
import { useQuizRound } from './useQuizRound'

export type QuizProps = { library: Library; record: (key: string, correct: boolean) => boolean }

export function useQuiz({ library, record }: QuizProps) {
  const [params, setParams] = useSearchParams()
  const options = useMemo(() => quizOptions(params, library.collections), [params, library.collections])
  const { pool, data, loading, failed } = useQuizPool(options, library.cards)
  const session = useQuizRound(options, pool, data, record)

  function change(key: QuizOption, value: string) {
    session.stop()
    setParams(changeQuizOption(params, key, value), { replace: true })
  }

  return { ...options, ...session, change, amount: pool.length, loading, failed, stats: totals(library.quiz) }
}
