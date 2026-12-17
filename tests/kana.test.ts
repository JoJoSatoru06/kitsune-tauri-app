import test from 'node:test'
import assert from 'node:assert/strict'
import {
  answerQuestion,
  kanaKeys,
  missedSigns,
  retryMistakes,
  sections,
  startRound,
  type KanaProgress,
} from '../src/entities/library/model/kana.ts'

const basics = sections[0].rows.flat()
const voiced = sections[1].rows.flat()
const signA = basics[0]

await test('В каждой азбуке 46 базовых знаков, 25 с диакритикой, 33 сочетания, у каждого есть пример', () => {
  assert.deepEqual(
    sections.map((s) => s.rows.flat().length),
    [46, 25, 33],
  )
  assert.equal(kanaKeys.length, 208)
  assert.equal(new Set(kanaKeys).size, 208)
  for (const sign of sections.flatMap((s) => s.rows.flat())) {
    assert.match(sign.hiragana, /^[ぁ-ん]+$/)
    assert.match(sign.katakana, /^[ァ-ン]+$/)
    assert.match(sign.reading, /^[a-z]+$/)
    for (const alphabet of ['hiragana', 'katakana'] as const) {
      const [word, meaning] = sign.examples[alphabet]
      assert.ok(word.includes(sign[alphabet]), sign[alphabet])
      assert.match(meaning, /[А-ЯЁа-яё]/)
    }
  }
})

await test('У каждого задания ровно четыре разных варианта, один правильный, в том числе для じ/ぢ и ず/づ', () => {
  assert.deepEqual(
    voiced.filter((s) => s.reading === 'ji').map((s) => s.katakana),
    ['ジ', 'ヂ'],
  )
  assert.deepEqual(
    voiced.filter((s) => s.reading === 'zu').map((s) => s.hiragana),
    ['ず', 'づ'],
  )
  for (const { rows } of sections) {
    for (const row of rows) {
      const { questions } = startRound(row, rows.flat(), 'katakana', {})
      assert.deepEqual(new Set(questions.map((q) => q.sign)), new Set(row))
      for (const { sign, options } of questions) {
        assert.equal(options.length, 4)
        assert.equal(new Set(options).size, 4)
        assert.ok(options.includes(sign.reading))
      }
    }
  }
})

await test('Короткий раунд отдаёт приоритет менее знакомым знакам выбранной азбуки', () => {
  const prior: KanaProgress = { あ: { correct: 0, wrong: 1 }, ア: { correct: 10, wrong: 0 } }
  for (const sign of basics.slice(10)) prior[sign.hiragana] = { correct: 1, wrong: 0 }
  const { questions } = startRound(basics, basics, 'hiragana', prior)
  assert.equal(questions.length, 10)
  assert.deepEqual(new Set(questions.map((q) => q.sign)), new Set(basics.slice(0, 10)))
})

await test('Ответ засчитывается один раз, отдельно для あ и ア, без изменения исходных данных', () => {
  const prior: KanaProgress = { ア: { correct: 2, wrong: 1 } }
  const round = startRound([signA], basics, 'hiragana', prior)
  assert.equal(answerQuestion(round, 'hiragana', '?', prior), undefined)
  const hit = answerQuestion(round, 'hiragana', 'a', prior)
  assert.ok(hit)
  assert.deepEqual(hit.progress, { あ: { correct: 1, wrong: 0 }, ア: { correct: 2, wrong: 1 } })
  assert.equal(answerQuestion(hit.round, 'hiragana', 'a', hit.progress), undefined)
  assert.equal(answerQuestion({ ...hit.round, index: 1 }, 'hiragana', 'a', hit.progress), undefined)
  assert.deepEqual(prior, { ア: { correct: 2, wrong: 1 } })
  assert.deepEqual(round.answers, [])

  const other = startRound([signA], basics, 'katakana', hit.progress)
  const choice = other.questions[0].options.find((a) => a !== 'a')!
  const miss = answerQuestion(other, 'katakana', choice, hit.progress)
  assert.ok(miss)
  assert.deepEqual(miss.progress, { あ: { correct: 1, wrong: 0 }, ア: { correct: 2, wrong: 2 } })
  assert.equal(answerQuestion(miss.round, 'katakana', 'a', miss.progress), undefined)
})

await test('Полная тренировка не обрезает азбуку или очередь ошибок', () => {
  for (const alphabet of ['hiragana', 'katakana'] as const) {
    const round = startRound(voiced, voiced, alphabet, {}, 'alphabet')
    assert.equal(round.questions.length, 104)
    assert.equal(new Set(round.questions.map(({ sign }) => sign[alphabet])).size, 104)
    for (const { sign, options } of round.questions) {
      assert.equal(new Set(options).size, 4)
      assert.ok(options.includes(sign.reading))
    }
    for (const count of [0, 1, 17, 104]) {
      const answers = round.questions.map(({ sign, options }, i) =>
        i < count ? options.find((o) => o !== sign.reading)! : sign.reading,
      )
      const finished = { ...round, index: 104, answers }
      assert.equal(missedSigns(finished).length, count)
      const retry = retryMistakes(finished, voiced)
      assert.equal(retry.scope, 'alphabet')
      assert.equal(retry.questions.length, count)
      assert.deepEqual(new Set(retry.questions.map(({ sign }) => sign)), new Set(missedSigns(finished)))
      assert.ok(retry.questions.every((q) => new Set(q.options).size === 4))
    }
  }
})
