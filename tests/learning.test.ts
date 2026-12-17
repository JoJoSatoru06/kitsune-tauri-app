import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseBackup, serializeBackup } from '../src/entities/library/model/backup.ts'
import type { Catalog, Characters } from '../src/entities/library/model/lookup.ts'
import {
  cleanEntry,
  dueCards,
  issue,
  loadLibrary,
  normalize,
  recordAnswer,
  schedule,
  totals,
  type Library,
} from '../src/entities/library/model/model.ts'
import { parts } from '../src/entities/library/model/parts.ts'
import {
  examplesFor,
  getSense,
  referenceEntry,
  senses,
  supplement,
  talk,
  type ExampleMap,
  type Lexicon,
  type StudyItem,
} from '../src/entities/library/model/study.ts'
import {
  advance,
  answerQuiz,
  buildRound,
  eligible,
  itemsFor,
  mistakes,
  quizModes,
  retryQuiz,
  type QuizMode,
  type Selection,
} from '../src/pages/quiz/model/quiz.ts'

function asset<T>(name: string): T {
  return JSON.parse(readFileSync(new URL('../public/' + name + '.json', import.meta.url), 'utf8')) as T
}

const index = asset<Catalog>('index')
const data = {
  kanji: asset<Characters>('kanji'),
  meanings: asset<Record<string, string>>('kanji-ru'),
  words: asset<Lexicon>('lexicon'),
}
const kanjiExamples = asset<ExampleMap>('kanji-examples')
const wordExamples = asset<ExampleMap>('word-examples')
const russian = /[а-яё]/i
const kana = /[ぁ-ゖァ-ヶ]/u
const library = loadLibrary(null)

await test('Для каждого из 2136 дзёё есть перевод, чтение и хотя бы два слова с этим знаком', () => {
  assert.equal(index.kanji.length, 2136)
  assert.equal(new Set(index.kanji.map(([key]) => key)).size, 2136)
  const counts = { both: 0, onOnly: 0, kunOnly: 0 }
  for (const [text] of index.kanji) {
    const item = referenceEntry(data, { kind: 'kanji', text })
    assert.match(item.meaning, russian, text)
    assert.match(item.reading, kana, text)
    const [on, kun, strokes] = data.kanji[text]
    assert.ok(Number.isInteger(strokes) && strokes > 0, text)
    assert.equal(item.on, on, text)
    assert.equal(item.kun, kun, text)
    if (on) assert.match(on, kana, text)
    if (kun) assert.match(kun, kana, text)
    counts[on && kun ? 'both' : on ? 'onOnly' : 'kunOnly']++
    const examples = examplesFor(item, kanjiExamples)
    assert.ok(new Set(examples.map((e) => e.text)).size >= 2, text)
    for (const example of examples) {
      assert.ok(example.text.includes(text), text + ' / ' + example.text)
      assert.match(example.reading ?? '', kana, text)
      assert.match(example.meaning, russian, text)
    }
  }
  assert.deepEqual(counts, { both: 1771, onOnly: 359, kunOnly: 6 })
})

function checkWord(text: string, reading?: string) {
  const target = { kind: 'word' as const, text, reading }
  const variants = reading ? [getSense(data, target)] : senses(data, text)
  assert.ok(variants.length, text)
  for (const sense of variants) {
    assert.ok(sense, text)
    const item = referenceEntry(data, target, sense)
    const key = text + ' / ' + item.reading
    assert.equal(item.reading, sense.reading, key)
    assert.equal(item.meaning, sense.meaning, key)
    if (reading) assert.equal(normalize(item.reading), normalize(reading), key)
    assert.match(item.reading, kana, key)
    assert.match(item.meaning, russian, key)
    assert.ok(sense.parts.length && sense.parts.every((part) => parts.includes(part)), key)
    assert.equal(item.part, sense.parts[0], key)
    const examples = examplesFor(item, wordExamples, sense)
    assert.ok(new Set(examples.map((e) => e.text)).size >= 2, key)
    for (const example of examples) {
      assert.ok(example.text.trim(), key)
      assert.match(example.meaning, russian, key + ' / ' + example.meaning)
      if (example.forReading) assert.equal(normalize(example.forReading), normalize(item.reading), key)
      if (example.reading) assert.match(example.reading, kana, key)
    }
  }
}

await test('В 22 492 словарных статьях проверены все варианты чтения, переводы, части речи и примеры', () => {
  assert.equal(index.words.length, 22492)
  assert.equal(new Set(index.words).size, 22492)
  for (const text of index.words) checkWord(text)
})

await test('У всех 160 разговорных выражений есть данные и примеры для указанного чтения', () => {
  assert.equal(talk.length, 160)
  assert.equal(new Set(talk.map((row) => row.text)).size, 160)
  for (const row of talk) checkWord(row.text, row.reading)
})

await test('Прямые и косвенные переводы Tatoeba содержат авторов и корректные идентификаторы', () => {
  const byId = new Map<number, string>()
  function sentence(id: number, author: string, text: string) {
    assert.ok(Number.isSafeInteger(id) && id > 0, text)
    assert.ok(author.trim() && author !== '\\N', text)
    const signature = JSON.stringify([author, text])
    if (byId.has(id)) assert.equal(byId.get(id), signature, String(id))
    byId.set(id, signature)
  }
  let direct = 0
  let viaEnglish = 0
  for (const [word, rows] of Object.entries(wordExamples)) {
    for (const row of rows) {
      if (!row.ref) {
        assert.ok(row.authored || row.reading, word)
        continue
      }
      assert.ok(!row.model && !row.authored, word)
      assert.ok(row.ref.length === 4 || row.ref.length === 5, word)
      const [ja, author, ru, translator, pivot] = row.ref
      sentence(ja, author, row.text)
      sentence(ru, translator, row.meaning)
      assert.notEqual(ja, ru)
      if (row.ref.length === 5) {
        assert.ok(pivot && Number.isSafeInteger(pivot) && pivot > 0 && pivot !== ja && pivot !== ru, word)
        viaEnglish++
      } else direct++
    }
  }
  assert.ok(direct > 0 && viaEnglish > 0)
})

await test('У омографов выбор чтения разделяет значения и примеры, личные данные остаются приоритетными', () => {
  for (const [text, reading, meaning, example] of [
    ['何時', 'なんじ', /который час/i, /час|сколько/i],
    ['何時', 'いつ', /когда/i, /когда/i],
    ['一日', 'いちにち', /день/i, /день/i],
    ['一日', 'ついたち', /первое число/i, /перв/i],
    ['開く', 'ひらく', /открывать/i, /книгу|собрание/i],
    ['開く', 'あく', /открываться/i, /окно|магазин/i],
  ] as const) {
    const target = { kind: 'word' as const, text, reading }
    const item = referenceEntry(data, target)
    assert.match(item.meaning, meaning, reading)
    const rows = examplesFor(item, wordExamples, getSense(data, target))
    assert.ok(rows.length >= 2 && rows.every((row) => example.test(row.meaning)), reading)
  }
  const own = { ...refWord('何時'), reading: 'イツ', meaning: 'Мой перевод', part: 'adverb' as const }
  assert.deepEqual(supplement(data, own), own)
  assert.match(supplement(data, { ...own, meaning: '' }).meaning, /когда/i)
  assert.equal(supplement(data, { ...own, reading: 'ほか', meaning: '' }).meaning, '')
  assert.equal(supplement(data, { ...own, reading: '?' }).reading, 'なんじ')
})

await test('Учебные модели отмечены и только дополняют опубликованные примеры', () => {
  const item = refWord('食べる')
  const sense = getSense(data, item)
  const models = examplesFor(item, {}, sense)
  assert.equal(models.length, 2)
  assert.ok(models.every((row) => row.model && !row.ref && row.text.includes('食べる')))
  const existing = wordExamples['食べる'].slice(0, 1)
  const mixed = examplesFor(item, { 食べる: existing }, sense)
  assert.equal(existing.length, 1)
  assert.deepEqual(mixed[0], existing[0])
  assert.equal(mixed[1].model, true)
  assert.deepEqual(examplesFor(item, wordExamples, sense), wordExamples['食べる'])
})

function refWord(text: string) {
  return referenceEntry(data, { kind: 'word', text })
}

await test('Имена унаследованных свойств не интерпретируются как данные словаря', () => {
  for (const text of ['__proto__', 'constructor', 'toString']) {
    assert.deepEqual(senses(data, text), [])
    for (const kind of ['word', 'kanji'] as const) {
      const item = referenceEntry(data, { kind, text })
      assert.equal(item.meaning, '')
      assert.equal(item.reading, '')
      assert.deepEqual(examplesFor(item, wordExamples), [])
    }
  }
})

function selection(options: Partial<Selection>, source = library) {
  const choice: Selection = { deck: 'personal', mode: 'meaning', kind: 'all', filter: '', ...options }
  return itemsFor(choice, source, data, index)
}

await test('Наборы тестов учитывают тип, избранное, коллекцию, класс, тему и часть речи конкретного чтения', () => {
  const personal = library.cards
  const texts = (items: StudyItem[]) => items.map((item) => item.text)
  assert.deepEqual(texts(selection({ kind: 'word' })), texts(personal.filter((c) => c.kind === 'word')))
  assert.deepEqual(texts(selection({ mode: 'kun' })), texts(personal.filter((c) => c.kind === 'kanji')))
  assert.deepEqual(texts(selection({ deck: 'favorites' })), texts(personal.filter((c) => c.favorite)))
  const collection = selection({ deck: 'collection', filter: 'Природа' })
  assert.ok(collection.length > 0)
  assert.deepEqual(texts(collection), texts(personal.filter((c) => c.collection === 'Природа')))
  assert.deepEqual(selection({ deck: 'collection', filter: '' }), [])
  assert.deepEqual(selection({ deck: 'collection', filter: 'Нет такой' }), [])
  const firstGrade = selection({ deck: 'kanji', filter: '1 класс' })
  assert.deepEqual(
    texts(firstGrade),
    index.kanji.filter(([, grade]) => grade === 1).map(([text]) => text),
  )
  const topic = talk[0].topic
  const conversation = selection({ deck: 'talk', filter: topic })
  const expected = talk.filter((item) => item.topic === topic)
  assert.deepEqual(
    conversation.map(({ text, reading }) => [text, reading]),
    expected.map((t) => [t.text, t.reading]),
  )
  const pronouns = selection({ deck: 'word', filter: 'pronoun' })
  assert.equal(pronouns.find((item) => item.text === '何時')?.reading, 'いつ')
  assert.ok(
    pronouns.every((item) =>
      senses(data, item.text).some((s) => s.parts.includes('pronoun') && s.reading === item.reading),
    ),
  )
})

const signs = ['水', '木', '山', '火'].map((text) => library.cards.find((c) => c.text === text)!)
const expectedPairs: Record<QuizMode, [string, string]> = {
  meaning: ['水', 'Вода'],
  reading: ['水', 'みず'],
  reverse: ['Вода', '水'],
  audio: ['みず', '水'],
  on: ['水', 'スイ'],
  kun: ['水', 'みず'],
}

await test('В шести режимах верны направление вопроса, варианты ответа и лимит заданий', () => {
  assert.deepEqual(Object.keys(quizModes).sort(), Object.keys(expectedPairs).sort())
  for (const mode of Object.keys(expectedPairs) as QuizMode[]) {
    const { questions } = buildRound(signs, mode, {})
    assert.equal(questions.length, signs.length, mode)
    assert.equal(new Set(questions.map((q) => normalize(q.prompt))).size, signs.length, mode)
    const water = questions.find((q) => q.item.text === '水')!
    assert.deepEqual([water.prompt, water.correct], expectedPairs[mode], mode)
    for (const question of questions) {
      assert.equal(question.options.length, 4)
      assert.equal(new Set(question.options.map(normalize)).size, 4)
      assert.equal(question.options.filter((answer) => answer === question.correct).length, 1)
    }
    assert.equal(buildRound(signs, mode, {}, 2).questions.length, 2)
  }
  assert.equal(eligible({ ...signs[0], on: '' }, 'on'), false)
  assert.equal(eligible({ ...signs[0], kun: '' }, 'kun'), false)
  assert.equal(eligible({ ...signs[0], meaning: '' }, 'reverse'), false)
  assert.equal(eligible({ ...signs[0], reading: '?' }, 'audio'), false)
  assert.equal(eligible({ ...signs[0], kind: 'word' }, 'on'), false)
  assert.equal(eligible({ ...signs[0], text: 'ミズ' }, 'reading'), false)
})

function word(text: string, reading: string, meaning: string): StudyItem {
  return { kind: 'word', text, reading, meaning, on: '', kun: '' }
}

await test('Вопросы и варианты не дублируются, омофоны и пересечения переводов исключены', () => {
  const bridge = word('橋', 'はし', 'Мост')
  const sticks = word('箸', 'ハシ', 'Палочки')
  const cat = word('猫', 'ねこ', 'Кот, кошка')
  const kitten = word('子猫', 'こねこ', 'Котёнок, КОШКА')
  assert.equal(buildRound([], 'audio', {}).questions.length, 0)
  assert.equal(buildRound([bridge], 'reading', {}).questions.length, 0)
  for (const mode of ['audio', 'reading'] as const) {
    assert.equal(buildRound([bridge, sticks], mode, {}).questions.length, 0)
    const variant = { ...bridge, reading: 'べつ' }
    assert.equal(buildRound([bridge, variant], mode, {}).questions.length, 0)
    const alternate = word('別', 'いつ', 'Иное')
    assert.equal(buildRound([refWord('何時'), alternate], mode, data).questions.length, 0)
  }
  for (const mode of ['meaning', 'reverse'] as const) {
    assert.equal(buildRound([cat, kitten], mode, {}).questions.length, 0)
    const personal = { ...refWord('一日'), meaning: 'Сутки' }
    const other = word('別', 'べつ', getSense(data, { text: '一日', reading: 'ついたち' }).meaning)
    assert.equal(buildRound([personal, other], mode, data).questions.length, 0)
  }
  const alias = word('ねこ', 'ねこ', 'Кошка')
  const spellings: Lexicon = {
    ねこ: [{ reading: 'ねこ', meaning: 'Кошка', parts: ['noun'], spelling: '猫' }],
  }
  const alternate = buildRound([alias, { ...cat, meaning: 'Питомец' }], 'meaning', { words: spellings })
  assert.equal(alternate.questions.length, 0)
  const audio = buildRound([bridge, sticks, cat, cat], 'audio', {})
  assert.equal(audio.questions.length, 2)
  assert.deepEqual(new Set(audio.questions.map((q) => normalize(q.prompt))), new Set(['はし', 'ねこ']))
  for (const q of audio.questions) {
    assert.equal(q.options.length, 2)
    assert.ok(q.options.includes('猫'))
    assert.ok(q.options.includes('橋') !== q.options.includes('箸'))
  }
})

await test('Оценка даётся один раз, пропустить ответ нельзя, повтор включает только ошибки', () => {
  let round = buildRound(signs, 'meaning', {})
  assert.deepEqual(advance(round), round)
  assert.equal(answerQuiz(round, 'Посторонний ответ'), undefined)
  assert.deepEqual(mistakes(round), [])
  const wrong = [round.questions[0], round.questions[2]]
  for (const question of round.questions) {
    const choice = wrong.includes(question)
      ? question.options.find((item) => item !== question.correct)!
      : question.correct
    const answered = answerQuiz(round, choice)!
    assert.equal(round.answers.length, round.index)
    assert.equal(answered.answers.at(-1), choice)
    assert.equal(answerQuiz(answered, question.correct), undefined)
    round = advance(answered)
    assert.equal(round.index, answered.index + 1)
    assert.deepEqual(advance(round), round)
  }
  assert.equal(answerQuiz(round, 'Вода'), undefined)
  assert.deepEqual(mistakes(round), wrong)
  const retry = retryQuiz(round)
  assert.equal(retry.index, 0)
  assert.deepEqual(retry.answers, [])
  assert.equal(retry.questions.length, 2)
  for (const question of wrong) {
    const repeated = retry.questions.find((item) => item.prompt === question.prompt)!
    assert.equal(repeated.correct, question.correct)
    assert.deepEqual(new Set(repeated.options), new Set(question.options))
  }
})

await test('Импорт версии 2 сохраняет расписание, версия 3 переносит примеры, часть речи и обе статистики', () => {
  const { quiz, grammar, ...previous } = library
  const time = Date.UTC(2026, 11, 17)
  const card = schedule(
    previous.cards.find((item) => item.kind === 'word')!,
    'easy',
    time,
  )
  const v2 = {
    ...previous,
    version: 2,
    theme: undefined,
    checkUpdates: undefined,
    cards: [card, signs[0]],
    kana: { あ: { correct: 3, wrong: 1 } },
  }
  const migrated = parseBackup(JSON.stringify(v2))
  assert.deepEqual(migrated, {
    ...v2,
    version: 3,
    theme: 'system',
    checkUpdates: true,
    quiz: {},
    grammar: {},
  })
  assert.deepEqual(loadLibrary(JSON.stringify(v2)), migrated)

  const examples = [
    { text: ' 水をください。 ', meaning: ' Воды, пожалуйста. ' },
    { text: '', meaning: '' },
  ]
  const edited = cleanEntry({ ...card, part: 'noun', moreExamples: examples })
  assert.deepEqual(edited.moreExamples, [{ text: '水をください。', meaning: 'Воды, пожалуйста.' }])
  const v3: Library = {
    ...migrated,
    cards: [{ ...card, ...edited }, signs[0]],
    quiz: recordAnswer(recordAnswer(quiz, 'audio', true), 'audio', false),
    grammar: recordAnswer(recordAnswer(grammar, 'verbs', true), 'particles', true),
  }
  const restored = parseBackup(serializeBackup(v3))
  assert.deepEqual(restored, v3)
  assert.deepEqual(totals(restored.quiz), { correct: 1, wrong: 1 })
  assert.deepEqual(totals(restored.grammar), { correct: 2, wrong: 0 })
  const saved = structuredClone(restored.cards)
  const round = buildRound(selection({}, restored), 'meaning', data)
  assert.equal(round.questions.length, 2)
  const answer = round.questions[0].correct
  const answered = answerQuiz(round, answer)!
  const afterQuiz = { ...restored, quiz: recordAnswer(restored.quiz, 'meaning', !mistakes(answered).length) }
  assert.deepEqual(totals(afterQuiz.quiz), { correct: 2, wrong: 1 })
  assert.deepEqual(totals(restored.quiz), { correct: 1, wrong: 1 })
  assert.deepEqual(afterQuiz.cards, saved)
  const deadline = time + 3 * 86_400_000
  assert.deepEqual(dueCards(afterQuiz.cards, 'word', deadline - 1), [])
  assert.deepEqual(dueCards(afterQuiz.cards, 'word', deadline), [saved[0]])
})

await test('Ошибки в новых полях и неподдерживаемые ключи статистики отклоняются при импорте', () => {
  const card = library.cards[0]
  const literal = { ...library, cards: [{ ...card, note: '__proto__' }] }
  assert.deepEqual(parseBackup(serializeBackup(literal)), literal)
  const empty = { text: '', meaning: 'Только перевод' }
  const attempts = { correct: 1, wrong: 0 }
  assert.match(issue({ ...card, moreExamples: [empty] }, []), /пример/)
  for (const change of [
    { version: 2, grammar: undefined, quiz: { audio: attempts } },
    { cards: [{ ...card, part: 'missing' }] },
    { cards: [{ ...card, moreExamples: [empty] }] },
    { cards: [{ ...card, moreExamples: Array(9).fill({ text: '本', meaning: 'Книга' }) }] },
    { grammar: { particles: { correct: -1, wrong: 0 } } },
    { quiz: { audio: { correct: 0, wrong: 1.5 } } },
    { grammar: { audio: attempts } },
    { quiz: { verbs: attempts } },
    { quiz: { ['__proto__']: attempts } },
    { grammar: { constructor: attempts } },
  ]) {
    assert.throws(
      () => parseBackup(JSON.stringify({ ...library, ...change })),
      /не изменены/,
      JSON.stringify(change),
    )
  }
})

await test('Одинаковые написание и чтение сохраняют разные значения при выборе и повторном открытии', () => {
  const cereal = itemsFor({ deck: 'word', kind: 'word', mode: 'meaning', filter: 'noun' }, library, data, {
    words: ['シリアル'],
    kanji: [],
  })[0]
  assert.match(cereal.meaning, /хлопья/i)
  assert.equal(getSense(data, cereal)?.meaning, cereal.meaning)
  const court = senses(data, 'コート').find((s) => s.meaning.includes('Корт'))!
  const saved = referenceEntry(data, { kind: 'word', text: 'コート' }, court)
  const reopened = getSense(data, { ...saved, meaning: 'Моя запись' })
  assert.equal(reopened?.id, court.id)
  const rows = examplesFor(saved, wordExamples, reopened)
  assert.ok(rows.length >= 2 && rows.every((row) => /корт/i.test(row.meaning)))
})
await test('Варианты ответа учитывают редкие чтения, озвучка разбора соответствует заданию', () => {
  assert.equal(buildRound([refWord('間'), refWord('件')], 'reading', data).questions.length, 0)
  for (const mode of ['on', 'kun'] as const) {
    const round = buildRound(
      index.kanji.map(([text]) => referenceEntry(data, { kind: 'kanji', text })),
      mode,
      data,
      20,
    )
    assert.equal(round.questions.length, 20)
    for (const q of round.questions) assert.equal(q.item.reading, q.correct)
  }
})

await test('Числа в примерах не являются частью другого числа, включая полноширинные цифры', () => {
  for (const [word, examples] of Object.entries(wordExamples)) {
    if (!/^\d/.test(word)) continue
    const literal = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const whole = new RegExp('(?<![0-9])' + literal + (/\d$/.test(word) ? '(?![0-9])' : ''))
    for (const example of examples) assert.match(example.text.normalize('NFKC'), whole, word)
  }
  for (const [text, reading] of [
    ['0', 'れい'],
    ['0', 'ゼロ'],
    ['4日', 'よっか'],
  ]) {
    const matched = (wordExamples[text] ?? []).filter((row) => row.forReading === reading)
    assert.equal(matched.length, 2, text + ' ' + reading)
    assert.ok(matched.every((row) => row.authored))
  }
})

await test('Значения и контекст базовых частиц согласованы с учебными темами', () => {
  const functions = {
    は: /темы/,
    が: /подлежащего/,
    を: /дополнения/,
    で: /места/,
    に: /адресата/,
    へ: /направления/,
    から: /откуда|начал/,
    まで: /границ/,
    と: /цитирован/,
    や: /перечислен/,
    か: /вопрос/i,
    も: /тоже/i,
    の: /принадлежност/,
  }
  for (const [text, role] of Object.entries(functions)) {
    const sense = senses(data, text)[0]
    assert.ok(sense.parts.includes('particle'), text)
    assert.match(sense.meaning, role, text)
    const examples = examplesFor(referenceEntry(data, { kind: 'word', text }), wordExamples, sense)
    assert.ok(examples.length >= 2 && examples.every((row) => row.authored && row.text.includes(text)), text)
  }
})
