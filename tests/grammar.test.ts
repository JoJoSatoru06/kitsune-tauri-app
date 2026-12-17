import test from 'node:test'
import assert from 'node:assert/strict'
import { conjugate } from '../src/entities/library/model/grammar.ts'
import { grade, lessons, parts, repeatRound, startRound } from '../src/pages/grammar/model/grammar-lessons.ts'

await test('Все окончания годан, озвончение и особые 行く, 問う, ある', () => {
  for (const [word, reading, tag, polite, negative, te, past] of [
    ['買う', 'かう', 'v5u', '買います', '買わない', '買って', '買った'],
    ['書く', 'かく', 'v5k', '書きます', '書かない', '書いて', '書いた'],
    ['泳ぐ', 'およぐ', 'v5g', '泳ぎます', '泳がない', '泳いで', '泳いだ'],
    ['話す', 'はなす', 'v5s', '話します', '話さない', '話して', '話した'],
    ['待つ', 'まつ', 'v5t', '待ちます', '待たない', '待って', '待った'],
    ['死ぬ', 'しぬ', 'v5n', '死にます', '死なない', '死んで', '死んだ'],
    ['遊ぶ', 'あそぶ', 'v5b', '遊びます', '遊ばない', '遊んで', '遊んだ'],
    ['読む', 'よむ', 'v5m', '読みます', '読まない', '読んで', '読んだ'],
    ['帰る', 'かえる', 'v5r', '帰ります', '帰らない', '帰って', '帰った'],
    ['行く', 'いく', 'v5k-s', '行きます', '行かない', '行って', '行った'],
    ['問う', 'とう', 'v5u-s', '問います', '問わない', '問うて', '問うた'],
    ['ある', 'ある', 'v5r-i', 'あります', 'ない', 'あって', 'あった'],
    ['事がある', 'ことがある', 'v5r-i', '事があります', '事がない', '事があって', '事があった'],
  ]) {
    const forms = conjugate(word, reading, tag)
    assert.ok(forms)
    assert.equal(forms.kind, 'verb')
    assert.deepEqual([forms.polite, forms.negative, forms.te, forms.past], [polite, negative, te, past], word)
  }
  assert.equal(conjugate('有る', 'ある', 'v5r-i')?.negativePast, 'なかった')
  assert.equal(conjugate('持って行く', 'もっていく', 'v5k-s')?.kana.past, 'もっていった')
})

await test('У итидан сохраняется основа, する меняется и в сложных глаголах', () => {
  assert.deepEqual(conjugate('食べる', 'たべる', 'v1')?.kana, {
    plain: 'たべる',
    polite: 'たべます',
    negative: 'たべない',
    politeNegative: 'たべません',
    past: 'たべた',
    politePast: 'たべました',
    negativePast: 'たべなかった',
    politeNegativePast: 'たべませんでした',
    te: 'たべて',
  })
  assert.equal(conjugate('見る', 'みる', 'v1')?.past, '見た')
  assert.equal(conjugate('くれる', 'くれる', 'v1-s')?.negative, 'くれない')
  assert.equal(conjugate('する', 'する', 'vs-i')?.negativePast, 'しなかった')
  assert.equal(conjugate('勉強', 'べんきょう', 'vs')?.plain, '勉強する')
  assert.equal(conjugate('勉強', 'べんきょう', 'vs')?.te, '勉強して')
  assert.equal(conjugate('勉強する', 'べんきょうする', 'vs-i')?.politePast, '勉強しました')
  assert.equal(conjugate('勉強する', 'べんきょうする', 'vs')?.negative, '勉強しない')
})

await test('来る сохраняет иероглиф, но меняет чтение в зависимости от формы', () => {
  const forms = conjugate('来る', 'くる', 'vk')
  assert.ok(forms)
  assert.equal(forms.negative, '来ない')
  assert.equal(forms.te, '来て')
  assert.deepEqual(forms.kana, {
    plain: 'くる',
    polite: 'きます',
    negative: 'こない',
    politeNegative: 'きません',
    past: 'きた',
    politePast: 'きました',
    negativePast: 'こなかった',
    politeNegativePast: 'きませんでした',
    te: 'きて',
  })
  assert.equal(conjugate('持ってくる', 'もってくる', 'vk')?.negative, '持ってこない')
  assert.equal(conjugate('持って来る', 'もってくる', 'vk')?.negative, '持って来ない')
})

await test('Особая основа よ относится к いい и его производным, но не к かわいい', () => {
  const ii = conjugate('いい', 'いい', 'adj-ix')
  assert.ok(ii)
  assert.deepEqual(ii.kana, {
    plain: 'いい',
    polite: 'いいです',
    negative: 'よくない',
    politeNegative: 'よくないです',
    past: 'よかった',
    politePast: 'よかったです',
    negativePast: 'よくなかった',
    politeNegativePast: 'よくなかったです',
    te: 'よくて',
  })
  assert.equal(conjugate('良い', 'いい', 'adj-ix')?.past, '良かった')
  assert.equal(conjugate('良い', 'いい', 'adj-ix')?.kana.past, 'よかった')
  assert.equal(conjugate('格好いい', 'かっこいい', 'adj-ix')?.negative, '格好よくない')
  assert.equal(conjugate('かわいい', 'かわいい', 'adj-i')?.past, 'かわいかった')
  assert.equal(conjugate('高い', 'たかい', 'adj-i')?.te, '高くて')
  assert.equal(conjugate('きれい', 'きれい', 'adj-na')?.past, 'きれいだった')
  assert.equal(conjugate('静か', 'しずか', 'adj-na')?.politeNegativePast, '静かじゃなかったです')
})

await test('Неизвестный тег, неверное окончание и смешанные чтения не дают таблицу', () => {
  for (const [text, reading, group] of [
    ['愛する', 'あいする', 'vs-s'],
    ['信ずる', 'しんずる', 'vz'],
    ['見る', 'みる', 'v5m'],
    ['帰る', 'かえる', 'vk'],
    ['来る', 'きる', 'vk'],
    ['読む', 'よむ', 'v1'],
    ['開く', 'あく、ひらく', 'v5k'],
    ['帰る', 'かえる', ''],
    ['雨', 'あめ', 'n'],
    ['行く', '', 'v5k-s'],
    ['歩く', 'あるく', 'v5k-s'],
    ['帰る', 'かえる', 'v5r-i'],
    ['る', 'る', 'v5r'],
    ['行く', 'ゆく', 'v5k-s'],
    ['勉強', 'べんきょうする', 'vs'],
    ['test', 'てすと', 'vs'],
    ['買う', 'かう', 'toString'],
  ])
    assert.equal(conjugate(text, reading, group), null)
})

await test('В каждой теме есть иллюстрация и таблица, в каждом задании ровно один ответ и разбор', () => {
  assert.equal(new Set(lessons.map((lesson) => lesson.key)).size, lessons.length)
  assert.ok(lessons.length >= 8)
  for (const { key, questions, sections, example } of lessons) {
    assert.match(key, /^[a-z]+(?:-[a-z]+)*$/)
    assert.ok(parts(example[0]).answer)
    assert.match(example[1], /^[ぁ-ゖァ-ヺー、。]+$/)
    assert.ok(sections.some((section) => section.table))
    for (const { table } of sections) {
      if (table) assert.ok(table.every((row) => row.length === table[0].length && row.every(Boolean)))
    }
    assert.ok(questions.length >= 5)
    assert.equal(new Set(questions.map(([text]) => text)).size, questions.length)
    for (const [text, task, options, reason] of questions) {
      assert.match(text, /^[^【】]*【[^【】]+】[^【】]*$/)
      assert.match(task, /[а-яё]/i)
      assert.match(reason, /[а-яё]/i)
      assert.equal(options.length, 3)
      assert.equal(new Set(options).size, options.length)
      assert.ok(options.includes(parts(text).answer), text)
    }
  }
})

await test('Повторный ответ не засчитывается, повтор ошибок включает только ошибочные задания', () => {
  const questions = lessons.find((lesson) => lesson.key === 'particles')!.questions
  const round = startRound(questions)
  assert.equal(grade(round, '?'), null)
  const hit = grade(round, 'が')
  assert.equal(hit?.correct, true)
  assert.equal(grade(hit.round, 'が'), null)
  assert.equal(round.choice, undefined)
  const miss = grade({ ...hit.round, choice: undefined, index: 1 }, 'に')
  assert.equal(miss?.correct, false)
  assert.equal(grade(miss.round, 'で'), null)
  assert.deepEqual(miss.round.mistakes, [questions[1]])
  const retry = repeatRound(miss.round.mistakes)
  assert.notDeepEqual(retry.questions[0][2], questions[1][2])
  assert.deepEqual(new Set(retry.questions[0][2]), new Set(questions[1][2]))
  assert.equal(grade(retry, 'で')?.correct, true)
  assert.deepEqual(retry.mistakes, [])
  assert.equal(grade({ ...retry, index: 1 }, 'が'), null)
})
