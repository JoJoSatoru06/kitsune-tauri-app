import { useState } from 'react'
import type { Card, Grade, Mode } from '@/entities/library/model/model'
import {
  gradeChoices,
  gradePractice,
  practiceSelection,
  startPractice,
  type PracticeSession,
} from '../model/practice'
import { supplement } from '@/entities/library/model/study'
import { useReference } from '@/entities/library/hooks/useReadings'

export interface PracticeProps {
  cards: Card[]
  now: number
  update: (card: Card) => boolean
  home: () => void
}

export function usePractice({ cards, now, update }: PracticeProps) {
  const data = useReference()
  const [mode, setMode] = useState<Mode>('all')
  const [session, setSession] = useState<PracticeSession | null>(null)
  const { due, queue, next } = practiceSelection(cards, mode, now)
  const current = session?.queue[session.index]
  const answer = current && session?.revealed ? supplement(data, current) : undefined

  function start() {
    setSession(startPractice(queue))
  }

  function rate(grade: Grade) {
    if (!session?.revealed) return
    const result = gradePractice(session, grade, Date.now())
    if (!result || !update(result.card)) return
    setSession(result.session)
  }

  return {
    mode,
    setMode,
    due,
    count: queue.length,
    next,
    session,
    current,
    answer,
    choices: current && answer ? gradeChoices(current, now) : [],
    start,
    stop: () => setSession(null),
    showAnswer: () => session && current && setSession({ ...session, revealed: true }),
    rate,
  }
}
