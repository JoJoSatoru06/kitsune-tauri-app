import test from 'node:test'
import assert from 'node:assert/strict'
import {
  catalogOptions,
  catalogPage,
  catalogRows,
  searchCatalog,
} from '../src/pages/catalog/model/catalog.ts'
import { dictionaryRows, ordering } from '../src/pages/dictionary/model/dictionary.ts'
import { quizOptions } from '../src/pages/quiz/model/options.ts'
import { editorHints } from '../src/features/editor/model/hints.ts'
import { blank } from '../src/features/editor/model/form.ts'
import { createCard } from '../src/entities/library/model/model.ts'
import type { Reference } from '../src/entities/library/model/study.ts'

const data: Reference = {
  words: {
    何時: [
      { id: '10000', reading: 'いつ', meaning: 'Когда', parts: ['adverb'] },
      { id: '10001', reading: 'なんじ', meaning: 'Который час', parts: ['noun'] },
    ],
    何時も: [{ reading: 'いつも', meaning: 'Всегда', parts: ['adverb'] }],
  },
}
const index = { kanji: [], words: ['何時も', '何時'] }
await test('Каталог фильтрует часть речи, ищет по кане и переводу, ставит полное совпадение первым', () => {
  const rows = catalogRows(index, data, 'word', '')
  assert.equal(searchCatalog(rows, '何時')[0].item.text, '何時')
  assert.equal(rows[0].item.text, '何時も')
  assert.equal(searchCatalog(rows, 'НАЧАЛО').length, 0)
  assert.equal(searchCatalog(rows, 'коТоРый')[0].item.text, '何時')
  assert.equal(searchCatalog(rows, 'ナンジ')[0].item.text, '何時')
  const nouns = catalogRows(index, data, 'word', 'noun')
  assert.equal(nouns.length, 1)
  assert.equal(nouns[0].item.meaning, 'Который час')
  assert.equal(catalogPage(nouns, '300').page, 0)
  assert.equal(catalogOptions(new URLSearchParams('tab=kanji&filter=verb')).topic, '')
})
await test('Выбор чтения из каталога сохраняет контекст, личный перевод не меняется', () => {
  const entry = { ...blank, kind: 'word' as const, text: '何時', reading: 'なんじ', meaning: 'Во сколько?' }
  const readings = { words: { 何時: ['いつ', 'なんじ'] }, loading: false, failed: false }
  const hints = editorHints(entry, readings, data, { text: '何時', reading: 'なんじ' })
  assert.equal(hints.reading, 'なんじ')
  assert.equal(hints.suggestion.meaning, 'Который час')
  assert.deepEqual(hints.alternatives, ['いつ', 'なんじ'])
  assert.equal(entry.meaning, 'Во сколько?')
  const card = createCard(entry)
  const options = { mode: 'all' as const, part: 'noun', query: 'сколько', filter: 'all', order: ordering[0] }
  assert.deepEqual(dictionaryRows([card], data, options).visible, [card])
  assert.deepEqual(dictionaryRows([card], data, { ...options, part: 'adverb' }).visible, [])
})
await test('Параметры теста зависят от выбранного источника и списка коллекций', () => {
  const words = quizOptions(new URLSearchParams('deck=word&filter=verb&mode=kun&count=7'), [])
  assert.equal(words.mode, 'meaning')
  assert.equal(words.filter, 'verb')
  assert.equal(words.count, 10)
  const collection = quizOptions(new URLSearchParams('deck=collection&mode=on&count=20'), ['Дом'])
  assert.equal(collection.filter, 'Дом')
  assert.equal(collection.mode, 'on')
  assert.equal(collection.count, 20)
})
