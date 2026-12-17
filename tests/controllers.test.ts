import test from 'node:test'
import assert from 'node:assert/strict'
import { libraryActions } from '../src/entities/library/model/actions.ts'
import { loadLibrary, type Library } from '../src/entities/library/model/model.ts'
import { studyDetails } from '../src/features/study/model/details.ts'
import { changeQuizOption } from '../src/pages/quiz/model/options.ts'
import { gradePractice, startPractice } from '../src/pages/practice/model/practice.ts'

await test('Правка сохраняет расписание и избранное, не меняет исходный снимок', () => {
  const library = loadLibrary(null)
  const card = { ...library.cards[0], favorite: true, due: 12345, interval: 8, legacyReading: true as const }
  let written: Library | undefined
  const actions = libraryActions({
    library,
    persist: (next) => {
      written = next
      return true
    },
  })
  const edited = actions.saveEntry({ ...library.cards[0], meaning: 'Новый перевод' }, card, false)
  assert.ok(edited)
  assert.equal(edited.legacyReading, undefined)
  assert.equal(edited.due, 12345)
  assert.equal(edited.favorite, true)
  assert.equal(written?.cards[0], edited)
  assert.notEqual(library.cards[0].meaning, edited.meaning)
})

await test('При ошибке сохранения нет перехода к новой карточке и потери прогресса', () => {
  const library = loadLibrary(null)
  const actions = libraryActions({ library, persist: () => false })
  assert.equal(actions.saveEntry(library.cards[0], undefined, true), undefined)
  assert.equal(actions.remove(library.cards[0]), false)
  assert.equal(actions.answer('quiz')('meaning', true), false)
  assert.deepEqual(library.quiz, {})
})

await test('Карточка слова показывает уникальные знаки и сохраняет личный перевод при выборе чтения', () => {
  const card = {
    ...loadLibrary(null).cards[0],
    kind: 'word' as const,
    text: '時時',
    reading: 'ときどき',
    meaning: 'Моя запись',
  }
  const data = {
    kanji: { 時: ['ジ', 'とき', 10] as [string, string, number] },
    words: { 時時: [{ reading: 'ときどき', meaning: 'Иногда', parts: [] }] },
  }
  const state = studyDetails(card, data, {}, undefined, card)
  assert.equal(state.item.meaning, card.meaning)
  assert.equal(state.chars.length, 1)
  assert.equal(studyDetails(card, data, {}, 0, card).item.meaning, 'Иногда')
})

await test('Смена источника теста сбрасывает только связанные фильтры', () => {
  const params = new URLSearchParams('deck=collection&filter=test&kind=word&count=5')
  assert.equal(changeQuizOption(params, 'deck', 'kanji').toString(), 'deck=kanji&count=5')
  assert.equal(params.get('filter'), 'test')
})

await test('Ответ скрывается на каждой следующей карточке повторения', () => {
  const session = startPractice(loadLibrary(null).cards)
  assert.equal(session.revealed, false)
  assert.equal(gradePractice({ ...session, revealed: true }, 'good', 0)?.session.revealed, false)
})
