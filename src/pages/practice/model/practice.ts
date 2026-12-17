import {
  dueCards,
  grades,
  nextReview,
  schedule,
  selectMode,
  type Card,
  type Grade,
  type Mode,
} from '../../../entities/library/model/model.ts'

export function practiceSelection(cards: Card[], mode: Mode, now: number) {
  const due = dueCards(cards, 'all', now)
  const queue = selectMode(due, mode)
  const next = queue.length ? undefined : selectMode(cards, mode).sort((a, b) => a.due - b.due)[0]
  return { due, queue, next: next && nextReview(next, now) }
}

export function startPractice(cards: Card[], random = Math.random) {
  const queue = [...cards]
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[queue[i], queue[j]] = [queue[j], queue[i]]
  }
  return { queue, index: 0, revealed: false }
}

export type PracticeSession = ReturnType<typeof startPractice>

export function gradeChoices(card: Card, now: number) {
  return (Object.keys(grades) as Grade[]).map((grade) => ({
    grade,
    label: grades[grade],
    interval: schedule(card, grade, now).interval,
  }))
}

export function gradePractice(session: PracticeSession, grade: Grade, now: number) {
  const current = session.queue[session.index]
  if (!current) return
  return {
    card: schedule(current, grade, now),
    session: { ...session, index: session.index + 1, revealed: false },
  }
}
