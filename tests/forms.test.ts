import test from 'node:test'
import assert from 'node:assert/strict'
import { collectionSchema } from '../src/widgets/settings/model/collection.ts'
import { editorSchema, blank } from '../src/features/editor/model/form.ts'
import { loadLibrary } from '../src/entities/library/model/model.ts'

await test('Форма коллекции учитывает регистр, пробелы, длину и специальные символы', () => {
  const schema = collectionSchema(['Природа'])
  for (const name of ['  ', ' природа ', 'а'.repeat(46)])
    assert.equal(schema.safeParse({ name }).success, false)
  assert.deepEqual(schema.parse({ name: ' 旅 / 100% #1 ' }), { name: '旅 / 100% #1' })
})
await test('Схема редактора вычисляет чтение кандзи и сохраняет незаполненный перевод', () => {
  const form = editorSchema([])
  const single = form.parse({ ...blank, text: ' 駅 ', on: ' エキ ' })
  assert.equal(single.reading, 'エキ')
  assert.equal(single.meaning, '')
  const word = form.parse({
    ...single,
    kind: 'word',
    text: 'コート',
    reading: 'コート',
    senseId: '2842174',
    meaning: ' Корт ',
    part: 'noun',
    moreExamples: [{ text: '', meaning: '' }],
  })
  assert.equal(word.on, '')
  assert.equal(word.senseId, '2842174')
  assert.equal(word.meaning, 'Корт')
  assert.deepEqual(word.moreExamples, [])
})
await test('Ошибки редактора привязаны к полям, исходная карточка не дубликат при правке', () => {
  const { cards } = loadLibrary(null)
  const form = editorSchema(cards)
  for (const [entry, field] of [
    [blank, 'text'],
    [cards[0], 'text'],
    [{ ...blank, text: '駅' }, 'on'],
    [{ ...blank, kind: 'word', text: '駅' }, 'reading'],
    [{ ...cards[0], moreExamples: [{ text: '', meaning: 'Перевод' }] }, 'moreExamples'],
  ] as const) {
    const result = form.safeParse(entry)
    assert.equal(result.error?.issues[0]?.path[0], field)
  }
  assert.equal(editorSchema(cards, cards[0].id).parse(cards[0]).text, cards[0].text)
})
