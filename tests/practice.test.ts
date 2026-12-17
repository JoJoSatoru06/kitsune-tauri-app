import test from 'node:test'
import assert from 'node:assert/strict'
import { loadLibrary, nextReview } from '../src/entities/library/model/model.ts'
import {
  gradeChoices,
  gradePractice,
  practiceSelection,
  startPractice,
} from '../src/pages/practice/model/practice.ts'
import { supplement } from '../src/entities/library/model/study.ts'

const cards = loadLibrary(null).cards
const kanji = cards.find((card) => card.kind === 'kanji')!
const word = cards.find((card) => card.kind === 'word')!

await test('Повторение учитывает режим и срок, оставляя счётчики всех типов для вкладок', () => {
  const later = { ...word, id: 'later', due: 10_000_000 }
  const now = 5000
  const due = { ...word, due: now }
  const choice = practiceSelection([later, due, kanji], 'word', now)
  assert.deepEqual(choice.due, [kanji, due])
  assert.deepEqual(choice.queue, [due])
  assert.equal(choice.next, undefined)
  const first = { ...word, due: 5_000_000 }
  const upcoming = practiceSelection([later, kanji, first], 'word', now)
  assert.deepEqual(upcoming.queue, [])
  assert.equal(upcoming.next, nextReview(first, now))
  assert.equal(practiceSelection([kanji], 'word', now).next, undefined)
})

await test('Перемешивание сохраняет личные карточки и порядок исходной очереди', () => {
  const list = [kanji, word]
  const session = startPractice(list, () => 0)
  assert.deepEqual(session.queue, [word, kanji])
  assert.deepEqual(list, [kanji, word])
  assert.equal(session.index, 0)
})

await test('При оценке обновляется расписание исходной карточки без записи словарных подсказок', () => {
  const original = Object.freeze({ ...kanji, text: '山', reading: 'やま', kun: 'やま', on: '', meaning: '' })
  const session = startPractice([original])
  const answer = supplement({ kanji: { 山: ['サン', 'やま', 3] }, meanings: { 山: 'гора' } }, original)
  assert.equal(answer.meaning, 'гора')
  assert.equal(answer.on, 'サン')
  assert.deepEqual(
    gradeChoices(original, 1000).map((choice) => choice.interval),
    [0, 1, 3],
  )
  const result = gradePractice(session, 'good', 4000)!
  assert.deepEqual(result.card, { ...original, interval: 1, due: 4000 + 86_400_000 })
  assert.equal(session.index, 0)
  assert.equal(result.session.index, 1)
  assert.equal(gradePractice(result.session, 'again', 5000), undefined)
})
