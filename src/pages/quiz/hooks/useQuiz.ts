import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  buildRound,
  itemsFor,
  eligible,
  answerQuiz,
  advance,
  mistakes,
  retryQuiz,
  type Round,
} from '../model/quiz'
import { totals, type Library } from '@/entities/library/model/model'
import { quizOptions } from '../model/options'
import { useCatalog, useReference } from '@/entities/library/hooks/useReadings'

export type QuizProps = { library: Library; record: (key: string, correct: boolean) => boolean }
export function useQuiz({ library, record }: QuizProps) {
  const [params, setParams] = useSearchParams()
  const options = useMemo(() => quizOptions(params, library.collections), [params, library.collections])
  const { mode, count } = options
  const data = useReference()
  const index = useCatalog()
  const pool = useMemo(
    () =>
      index && data.kanji && data.words && data.meanings
        ? itemsFor(options, { cards: library.cards }, data, index).filter((i) => eligible(i, mode))
        : [],
    [options, library.cards, data, index, mode],
  )
  const [round, setRound] = useState<Round>()
  const [error, setError] = useState('')
  const locked = useRef(false)
  const current = round?.questions[round.index]
  const choice = round?.answers[round.index]
  function change(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (key === 'deck') {
      next.delete('filter')
      next.delete('kind')
    }
    next.set(key, value)
    setParams(next, { replace: true })
    setError('')
    setRound(undefined)
  }
  function begin(retry = false) {
    const nextRound = retry && round ? retryQuiz(round) : buildRound(pool, mode, data, count)
    if (!nextRound.questions.length) {
      setError('У карточек совпадают ответы. Выберите более широкий набор.')
      return
    }
    locked.current = false
    setRound(nextRound)
    setError('')
    window.scrollTo(0, 0)
  }
  function answer(option: string) {
    if (!round || locked.current || !current) return
    const next = answerQuiz(round, option)
    if (!next) return
    locked.current = true
    if (record(mode, option === current.correct)) setRound(next)
    else locked.current = false
  }
  function next() {
    if (!round || !choice) return
    locked.current = false
    setRound(advance(round))
  }

  const sources = [index, data.kanji, data.words, data.meanings]
  return {
    ...options,
    change,
    amount: pool.length,
    begin,
    answer,
    next,
    stop: () => setRound(undefined),
    round,
    current,
    choice,
    missed: round ? mistakes(round) : [],
    error,
    stats: totals(library.quiz),
    loading: sources.includes(undefined),
    failed: sources.includes(null),
  }
}
