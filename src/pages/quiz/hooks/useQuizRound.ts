import { useState } from 'react'
import type { Reference, StudyItem } from '@/entities/library/model/study'
import {
  buildRound,
  answerQuiz,
  advance,
  mistakes,
  retryQuiz,
  type Round,
  type QuizMode,
} from '../model/quiz'

export function useQuizRound(
  { mode, count }: { mode: QuizMode; count: number },
  pool: StudyItem[],
  data: Reference,
  record: (key: string, correct: boolean) => boolean,
) {
  const [session, setSession] = useState<Round | 'empty' | null>(null)
  const round = session && session !== 'empty' ? session : undefined
  const current = round?.questions[round.index]
  const choice = round?.answers[round.index]

  function begin(retry = false) {
    const next = retry && round ? retryQuiz(round) : buildRound(pool, mode, data, count)
    if (!next.questions.length) return setSession('empty')
    setSession(next)
    window.scrollTo(0, 0)
  }

  function answer(option: string) {
    if (!round || !current) return
    const next = answerQuiz(round, option)
    if (next && record(mode, option === current.correct)) setSession(next)
  }

  return {
    begin,
    answer,
    round,
    current,
    choice,
    next: () => round && setSession(advance(round)),
    stop: () => setSession(null),
    missed: round ? mistakes(round) : [],
    error: session === 'empty' ? 'У карточек совпадают ответы. Выберите более широкий набор.' : '',
  }
}
