import type { Characters, Words } from '../src/entities/library/model/lookup.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  cleanEntry,
  createCard,
  dueCards,
  issue,
  loadLibrary,
  matches,
  saveLibrary,
  schedule,
  selectMode,
  storageKey,
  StorageConflict,
  type Entry,
} from '../src/entities/library/model/model.ts'
import { initialEntries } from '../src/entities/library/model/catalog.ts'

const library = loadLibrary(null)
const get = (kind: Entry['kind'], text: string) =>
  initialEntries.find((c) => c.kind === kind && c.text === text)!
const kanji = createCard(get('kanji', '水'), 'k')
const word = createCard({ ...get('kanji', '水'), kind: 'word', on: '', kun: '' }, 'w')
const time = Date.UTC(2026, 11, 17)
const day = 86_400_000

await test('При первом запуске доступны оба типа, примеры и переводы', () => {
  assert.equal(selectMode(library.cards, 'kanji').length, 24)
  assert.equal(selectMode(library.cards, 'word').length, 12)
  const seen = new Set()
  for (const entry of initialEntries) {
    const key = entry.kind + entry.text
    assert.ok(!seen.has(key), key)
    seen.add(key)
    assert.equal(issue(entry, []), '')
    assert.ok(entry.example.includes(entry.text) && entry.translation, key)
  }
})

await test('Одинаковое написание у слова и кандзи допустимо, одинаковый тип защищён от дублей', () => {
  assert.equal(issue(word, [kanji]), '')
  assert.match(issue({ ...kanji, text: ' 水 ' }, [kanji]), /уже есть/)
  assert.equal(issue(kanji, [kanji], kanji.id), '')
})

await test('Валидация проверяет тип, содержимое и отсутствие одного чтения', () => {
  assert.match(issue({ ...word, reading: ' ' }, []), /чтение/)
  assert.equal(issue({ ...kanji, meaning: ' ' }, []), '')
  for (const text of ['水火', 'あ', '水a']) assert.match(issue({ ...kanji, text }, []), /один/)
  assert.equal(issue({ ...kanji, kun: '' }, []), '')
  assert.equal(issue({ ...kanji, on: '' }, []), '')
  assert.match(issue({ ...kanji, on: ' ', kun: '' }, []), /одно чтение/)
})

await test('При переключении на слово скрытые чтения кандзи не участвуют в поиске', () => {
  const edited = cleanEntry({ ...word, on: 'イヌ', kun: 'いぬ' })
  assert.equal(edited.on, '')
  assert.equal(edited.kun, '')
  assert.ok(!matches(edited, 'イヌ'))
  assert.ok(matches(edited, 'みず'))
})

await test('Редактирование главного чтения обновляет подпись плитки', () => {
  assert.equal(cleanEntry({ ...kanji, kun: ' やま、 たに ' }).reading, 'やま')
  assert.equal(cleanEntry({ ...kanji, kun: '' }).reading, 'スイ')
  assert.equal(cleanEntry(get('kanji', '本')).reading, 'ホン')
})

await test('Поиск понимает катакану, хирагану, перевод, знак и заметки', () => {
  for (const query of ['すい', 'スイ', 'ｽｲ', 'ミズ', 'ВОДа', '水']) assert.ok(matches(kanji, query), query)
  assert.ok(matches({ ...kanji, note: 'Ручей' }, 'ручей'))
  assert.ok(!matches(word, 'スイ'))
})

await test('Очередь учитывает тип и точную границу срока, включая одинаковые написания', () => {
  const later = schedule(kanji, 'again', time)
  assert.equal(later.due, time + 600000)
  const cards = [later, word]
  assert.deepEqual(dueCards(cards, 'all', later.due - 1), [word])
  assert.deepEqual(dueCards(cards, 'kanji', later.due - 1), [])
  assert.deepEqual(dueCards(cards, 'kanji', later.due), [later])
  assert.deepEqual(dueCards(cards, 'word', later.due), [word])
  assert.deepEqual(dueCards(cards, 'all', later.due), [word, later])
  assert.equal(kanji.due, 0)
})

await test('Интервалы увеличиваются, ограничены 180 днями и сбрасываются после ошибки', () => {
  const good = schedule(word, 'good', time)
  const easy = schedule(word, 'easy', time)
  assert.equal(good.due, time + day)
  assert.equal(easy.due, time + day * 3)
  assert.equal(schedule(easy, 'good', easy.due).interval, 6)
  assert.equal(schedule(easy, 'easy', easy.due).interval, 9)
  assert.equal(schedule({ ...word, interval: 100 }, 'easy', time).interval, 180)
  assert.equal(schedule(easy, 'again', time).interval, 0)
})

await test('Перезапуск сохраняет сроки, избранное и пустой словарь после удаления последней карточки', () => {
  let raw: string | null = null
  const store = {
    getItem: () => raw,
    setItem(key: string, value: string) {
      assert.equal(key, storageKey)
      raw = value
    },
  }
  const state = { ...library, cards: [schedule({ ...word, favorite: true }, 'easy', time), kanji] }
  saveLibrary(store, state, null)
  assert.deepEqual(loadLibrary(raw), state)
  assert.deepEqual(dueCards(loadLibrary(raw).cards, 'word', time), [])
  saveLibrary(store, { ...state, cards: [] }, raw)
  assert.deepEqual(loadLibrary(raw).cards, [])
})

await test('Неисправные или несовместимые данные не заменяются стартовыми', () => {
  for (const raw of [
    '{',
    'null',
    '',
    JSON.stringify({ ...library, version: 99 }),
    JSON.stringify({ ...library, cards: [word, word] }),
    JSON.stringify({ ...library, cards: [{ ...word, due: -1 }] }),
  ]) {
    assert.throws(() => loadLibrary(raw))
  }
  assert.throws(
    () =>
      saveLibrary(
        {
          getItem: () => null,
          setItem() {
            throw Error('quota')
          },
        },
        library,
        null,
      ),
    /quota/,
  )
})

await test('Локальные справочники содержат чтения и число черт', () => {
  const chars = JSON.parse(readFileSync('public/kanji.json', 'utf8')) as Characters
  const words = JSON.parse(readFileSync('public/words.json', 'utf8')) as Words
  assert.deepEqual(chars['狐'], ['コ', 'きつね', 9])
  assert.ok(words['公園'].includes('こうえん'))
  assert.ok(Object.keys(chars).length > 10000)
  assert.ok(Object.keys(words).length > 80000)
})

await test('Устаревшая вкладка не перезаписывает новые карточки', () => {
  let raw: string | null = null
  const store = {
    getItem: () => raw,
    setItem(_key: string, value: string) {
      raw = value
    },
  }
  const fresh = { ...library, cards: [word, ...library.cards] }
  saveLibrary(store, fresh, null)
  assert.throws(() => saveLibrary(store, { ...library, view: 'list' }, null), StorageConflict)
  assert.deepEqual(loadLibrary(raw), fresh)
})
