import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { type Catalog, type Characters, type Words, lookup } from '../src/entities/library/model/lookup.ts'
import { type ExampleMap, type Lexicon, examplesFor, getSense } from '../src/entities/library/model/study.ts'
import {
  lessonNumbers,
  bookEntries,
  bookItems,
  includeBookSenses,
  includeBookWords,
  includeBookReadings,
} from '../src/entities/library/model/textbooks.ts'
import { catalogOptions, catalogRows } from '../src/pages/catalog/model/catalog.ts'
import { quizOptions } from '../src/pages/quiz/model/options.ts'
import { buildRound, itemsFor } from '../src/pages/quiz/model/quiz.ts'
import { createCard, loadLibrary } from '../src/entities/library/model/model.ts'
import { serializeBackup, parseBackup } from '../src/entities/library/model/backup.ts'
import { blank } from '../src/features/editor/model/form.ts'

function asset<T>(name: string): T {
  return JSON.parse(readFileSync(new URL('../public/' + name + '.json', import.meta.url), 'utf8')) as T
}

const index = includeBookWords(asset<Catalog>('index'))
const data = {
  words: includeBookSenses(asset<Lexicon>('lexicon')),
  kanji: asset<Characters>('kanji'),
  meanings: asset<Record<string, string>>('kanji-ru'),
}
const readings = includeBookReadings(asset<Words>('words'))
const examples = asset<ExampleMap>('word-examples')

await test('Все 250 пронумерованных кандзи с 1 по 22 урок уже есть в основном каталоге', () => {
  const signs = new Set(index.kanji.map(([key]) => key))
  const entries = bookEntries('basic')
  assert.equal(lessonNumbers.basic.length, 22)
  assert.equal(entries.length, 250)
  assert.equal(entries[0].text, '日')
  assert.equal(entries.at(-1)?.text, '数')
  assert.deepEqual(
    lessonNumbers.basic.map((number) => bookEntries('basic', number).length),
    [10, 10, 15, 10, 10, 10, 10, 10, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 10, 12, 11],
  )
  for (const { text } of entries) assert.ok(signs.has(text), text)
})

await test('Все позиции 25 уроков имеют русское значение, чтение, примеры и единое написание в каталоге', () => {
  const terms = new Set(index.words)
  assert.equal(terms.size, 22949)
  assert.equal(terms.size, index.words.length)
  assert.equal(bookEntries('minna').length, 1046)
  assert.deepEqual(
    lessonNumbers.minna.map((n) => bookEntries('minna', n).length),
    [47, 46, 52, 62, 61, 57, 46, 62, 55, 49, 64, 55, 33, 46, 25, 58, 36, 30, 27, 22, 51, 31, 28, 20, 18],
  )
  for (const lesson of lessonNumbers.minna) {
    for (const item of bookItems(data, 'minna', lesson)) {
      const { text, reading, meaning, part } = item
      assert.ok(terms.has(text), text)
      assert.match(meaning, /[а-яё]/i, text)
      assert.match(reading, /^[ぁ-ゖァ-ヶー]+$/u, text)
      assert.ok(part, text)
      assert.ok(lookup({ words: readings }, 'word', text).length, text)
      const sense = getSense(data, item)
      assert.equal(sense?.meaning, meaning)
      assert.ok(examplesFor(item, examples, sense).length >= 2, text)
    }
  }
})

await test('Карточки урока и пул теста совпадают, у каждого урока есть вопросы с разными ответами', () => {
  for (const deck of ['basic', 'minna'] as const) {
    for (const filter of ['', ...lessonNumbers[deck]]) {
      const params = new URLSearchParams({ deck, filter, tab: deck })
      const options = quizOptions(params, [])
      const route = catalogOptions(params, true)
      const rows = catalogRows(index, data, route.section, route.topic)
      const items = itemsFor(options, { cards: [] }, data, index)
      assert.deepEqual(
        rows.map(({ item }) => item),
        items,
      )
      assert.equal(new Set(rows.map(({ id }) => id)).size, rows.length)
      for (const mode of options.modes) {
        const round = buildRound(items, mode, data, 5)
        assert.ok(round.questions.length, deck + ' ' + filter + ' ' + mode)
        for (const question of round.questions) {
          assert.ok(items.some((item) => item.text === question.item.text))
          assert.ok(question.options.length >= 2)
        }
      }
    }
  }
})

await test('Контекст урока выбирает нужное чтение и значение, личная карточка переживает экспорт', () => {
  const find = (lesson: string, text: string) =>
    bookItems(data, 'minna', lesson).find((row) => row.text === text)!
  assert.equal(find('14', '降ります').reading, 'ふります')
  const ride = find('16', '降ります')
  assert.equal(ride.reading, 'おります')
  assert.equal(find('5', 'スーパー').meaning, 'Супермаркет')
  assert.equal(find('9', '字').reading, 'じ')
  assert.equal(find('10', '象').meaning, 'Слон')
  assert.equal(find('12', '秋').reading, 'あき')
  assert.equal(find('25', 'ベトナム').meaning, 'Вьетнам')
  const card = createCard({ ...blank, ...ride, meaning: 'Мой перевод' })
  const restored = parseBackup(serializeBackup({ ...loadLibrary(null), cards: [card] }))
  assert.equal(restored.cards[0].meaning, 'Мой перевод')
  assert.equal(getSense(data, restored.cards[0])?.meaning, ride.meaning)
  assert.equal(quizOptions(new URLSearchParams('deck=minna&filter=26&mode=kun'), []).filter, '')
})
