import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseBackup, serializeBackup } from '../src/entities/library/model/backup.ts'
import {
  saveLibrary,
  createCard,
  loadLibrary,
  cleanEntry,
  issue,
  schedule,
  type Library,
} from '../src/entities/library/model/model.ts'
import { conversation } from '../src/entities/library/model/conversation.ts'
import { speechText } from '../src/shared/lib/speech.ts'
import { lookup, type Catalog, type Characters, type Words } from '../src/entities/library/model/lookup.ts'

const kanji = JSON.parse(readFileSync('public/kanji.json', 'utf8')) as Characters
const words = JSON.parse(readFileSync('public/words.json', 'utf8')) as Words
const index = JSON.parse(readFileSync('public/index.json', 'utf8')) as Catalog
function versionOne({ cards, collections, view, showReading, showMeaning }: ReturnType<typeof loadLibrary>) {
  return { version: 1, cards, collections, view, showReading, showMeaning }
}
const initial = loadLibrary(null)

await test('При добавлении подсказки содержат только японские чтения, в том числе для стартовых карточек', () => {
  const data = { kanji, words }
  assert.deepEqual(lookup(data, 'kanji', ' 狐 '), [{ on: 'コ', kun: 'きつね' }])
  assert.deepEqual(lookup(data, 'word', '何時').slice(0, 2), [{ reading: 'なんじ' }, { reading: 'いつ' }])
  assert.deepEqual(lookup(data, 'word', '日本語')[0], { reading: 'にほんご' })
  assert.deepEqual(lookup({}, 'word', 'ｺｰﾋｰ'), [{ reading: 'コーヒー' }])
  assert.deepEqual(lookup(data, 'word', 'constructor'), [])
  assert.deepEqual(lookup(data, 'word', 'неизвестное слово'), [])
  for (const entry of initial.cards) {
    const hits = lookup(data, entry.kind, entry.text)
    assert.ok(hits.length)
    for (const hit of hits)
      assert.deepEqual(Object.keys(hit).sort(), entry.kind === 'kanji' ? ['kun', 'on'] : ['reading'])
  }
})
await test('Каталог покрывает дзёё, частые написания и разговорные темы без добавления в очередь', () => {
  assert.equal(index.kanji.length, 2136)
  assert.equal(new Set(index.kanji.map(([key]) => key)).size, 2136)
  assert.ok(index.kanji.every(([key, grade]) => kanji[key]?.[2] > 0 && [1, 2, 3, 4, 5, 6, 8].includes(grade)))
  assert.equal(index.words.length, 22492)
  assert.equal(new Set(index.words).size, 22492)
  assert.ok(
    index.words.every(
      (key) =>
        words[key]?.length &&
        words[key].every((reading) => typeof reading === 'string' && speechText(reading)),
    ),
  )
  for (const key of ['仕事', '家族', '駅', '食べる', '電話']) assert.ok(index.words.includes(key), key)
  const talk = Object.values(conversation).flat()
  assert.equal(Object.keys(conversation).length, 10)
  assert.equal(new Set(talk.map(([key]) => key)).size, 160)
  assert.ok(talk.every(([, reading]) => speechText(reading) === reading))
  assert.equal(initial.cards.length, 36)
})
await test('Озвучка произносит выбранное чтение без разметки окуриганы и разделяет варианты', () => {
  assert.equal(speechText(' た.べる、-ぐ.い, く.う '), 'たべる、ぐい、くう')
  assert.equal(speechText('ｺｰﾋｰ'), 'コーヒー')
  assert.equal(speechText('なんじ'), 'なんじ')
  assert.equal(speechText('... / '), '')
})
await test('Обе карточки работают без перевода и требуют непустое чтение', () => {
  for (const card of [initial.cards[0], initial.cards.at(-1)!]) {
    const empty = cleanEntry({ ...card, meaning: ' ', translation: '', example: '' })
    assert.equal(issue(empty, []), '')
    assert.match(issue({ ...empty, reading: ', ', kun: '、', on: '-' }, []), /чтение/)
    const added = createCard(empty)
    assert.equal(added.meaning, '')
    assert.deepEqual(loadLibrary(JSON.stringify({ ...initial, cards: [added] })).cards, [added])
  }
})
const sample: Library = {
  ...initial,
  cards: [
    schedule(
      { ...initial.cards[0], meaning: '', note: 'Строка 1\nСтрока 2 🦊', favorite: true },
      'easy',
      12345678,
    ),
    initial.cards.at(-1)!,
  ],
  collections: [...initial.collections, 'Мой набор'],
  view: 'list',
  showMeaning: false,
  showReading: false,
  kana: { あ: { correct: 2, wrong: 1 }, ア: { correct: 1, wrong: 0 }, きゃ: { correct: 0, wrong: 3 } },
}
await test('Копия JSON сохраняет все данные, включая пустой словарь и прогресс обеих азбук', () => {
  for (const library of [sample, { ...sample, cards: [], collections: [] }]) {
    const contents = serializeBackup(library)
    assert.deepEqual(JSON.parse(contents), library)
    assert.deepEqual(parseBackup('\uFEFF' + contents), library)
  }
})
await test('Старая библиотека открывается и импортируется с сохранением прежних переводов и сроков', () => {
  const old = versionOne({
    ...sample,
    cards: initial.cards.map((c) => schedule(c, 'good', 1000)),
  })
  const raw = JSON.stringify(old)
  const want = { ...old, version: 3, theme: 'system', checkUpdates: true, kana: {}, grammar: {}, quiz: {} }
  assert.deepEqual(loadLibrary(raw), want)
  assert.deepEqual(parseBackup(raw), want)
})
await test('Некорректная копия отклоняется целиком, без частичного импорта', () => {
  for (const change of [
    { version: 99 },
    { kana: { ж: { correct: 0, wrong: 0 } } },
    { kana: { あ: { correct: -1, wrong: 9 } } },
    { kana: undefined },
    { collections: [] },
    { cards: [...sample.cards, { ...sample.cards[0], id: 'copy' }] },
    { cards: [...sample.cards, { ...sample.cards[0], id: 'extra', text: 'не знак' }] },
    { view: 'bad' },
  ]) {
    assert.throws(() => parseBackup(JSON.stringify({ ...sample, ...change })), /не изменены/)
  }
  assert.throws(() => parseBackup('['), /не изменены/)
})
await test('Вариант знака сохраняет собственные чтения до нормализации', () => {
  assert.equal(kanji['福'][1], 'さいわい、ひもろぎ')
  assert.deepEqual(lookup({ kanji }, 'kanji', ' 福 '), [{ on: kanji['福'][0], kun: kanji['福'][1] }])
})
await test('Импорт не пропускает поля с пунктуацией вместо чтения или скрытые данные слова', () => {
  for (const entry of [
    { ...sample.cards[0], kun: '、', on: '' },
    { ...sample.cards[1], reading: '.-' },
    { ...sample.cards[1], on: 'イヌ' },
  ]) {
    assert.throws(() => parseBackup(JSON.stringify({ ...sample, cards: [entry] })), /не изменены/)
  }
})
await test('Старые карточки с временным знаком вместо чтения сохраняются при обновлении, записи и переносе', () => {
  const old = versionOne(initial)
  const cards = [
    { ...old.cards.at(-1)!, text: '友', reading: '?', meaning: 'Друг', interval: 4, due: 789000 },
    { ...old.cards[0], kun: '、', on: '', reading: '、' },
    old.cards[1],
  ]
  const raw = JSON.stringify({ ...old, cards })
  const recovered = loadLibrary(raw)
  assert.equal(recovered.cards.length, 3)
  for (const [i, entry] of cards.entries()) {
    for (const [k, v] of Object.entries(entry)) assert.equal(recovered.cards[i][k as keyof typeof entry], v)
  }
  let saved = raw
  saveLibrary(
    {
      getItem: () => saved,
      setItem: (_, value) => {
        saved = value
      },
    },
    recovered,
    raw,
  )
  assert.deepEqual(loadLibrary(saved), recovered)
  assert.deepEqual(parseBackup(serializeBackup(recovered)), recovered)
  assert.match(issue(recovered.cards[0], []), /чтение/)
})
