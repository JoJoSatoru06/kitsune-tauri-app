// Inputs are described in docs/sources.md. Every common headword is kept; senses are joined by JMdict ID, not spelling.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { conversation } from '../src/entities/library/model/conversation.ts'
const load = (name) => JSON.parse(readFileSync(name, 'utf8'))
const input = process.argv[2] || '.build'
const data = (name) => load('scripts/data/' + name + '.json')
const index = load('public/index.json')
const readings = load('public/words.json')
const common = load(input + '/jmdict-eng-common-3.6.2.json').words
const russian = load(input + '/jmdict-rus-3.6.2.json').words
const ru = new Map(russian.map((word) => [word.id, word]))
const extra = { ...data('extra-a'), ...data('extra-b'), ...data('corrections') }
const usage = { ...data('usage'), ...data('talk-examples') },
  core = data('core'),
  phrase = data('talk')
const pairs = load(input + '/tatoeba/pairs.json')
const normal = (s) => s.normalize('NFKC')
const kana = (s) => normal(s).replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96))
const han = /\p{Script=Han}/u
const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const valid = (s) => /[а-яё]{2}/i.test(s)
function gloss(word) {
  const values = []
  for (const g of word?.sense.flatMap((s) => s.gloss) ?? []) {
    if (/^\s*(\d+[).] *)?\(?(см\.|ср\.|то же|сокр\.|от |ср[. ])/i.test(g.text)) continue
    let s = g.text.replace(/\{[^}]*\}/g, '').replace(/（[^）]*）/g, '')
    for (let i = 0; i < 3; i++) s = s.replace(/\([^()]*\)/g, '')
    s = s
      .replace(/^[\d.,):;~\s–—-]+/, '')
      .replace(/[[\]{}]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s+,/g, ',')
      .replace(/ *[,;] *$/, '')
      .split(';')[0]
      .trim()
    if (
      !valid(s) ||
      /[ぁ-ヿ\p{Script=Han}～(){}]/u.test(s) ||
      /^[^а-яёА-ЯЁ«]/.test(s) ||
      /^([а-я]+\.) |^(то же|см\.|ср\.|сокр\.|от )/i.test(s)
    )
      continue
    if (s.length > 62) s = s.split(',')[0].trim()
    if (s.length <= 82 && !values.includes(s)) values.push(s)
    if (values.length >= 2) break
  }
  if (!values.length) return ''
  if (values[0].includes(',') || values.join(', ').length > 48 || values[0].length > 28) values.length = 1
  return upper([...new Set(values.flatMap((x) => x.split(/, +/)))].join(', '))
}
function classify(tags) {
  const parts = new Set()
  for (const tag of tags) {
    if (tag === 'n' || tag.startsWith('n-')) parts.add('noun')
    else if (/^(v[12k45sz]|vs)/.test(tag)) parts.add('verb')
    else if (tag.startsWith('adj')) parts.add('adjective')
    else if (tag.startsWith('adv')) parts.add('adverb')
    else if (tag === 'pn') parts.add('pronoun')
    else if (tag === 'prt') parts.add('particle')
    else if (tag === 'num' || tag === 'ctr') parts.add('number')
    else if (tag === 'exp' || tag === 'int') parts.add('expression')
    else if (tag === 'conj') parts.add('conjunction')
  }
  if (!parts.size) parts.add('other')
  return [...parts]
}
const lex = Object.create(null),
  missing = []
const preferred = { ...readings, 人: ['ひと'], 開く: ['ひらく'], 何時: ['なんじ'], 一日: ['いちにち'] }
const aliases = []
const heads = new Set([...index.words, ...Object.keys(phrase), ...Object.keys(core), 'ある'])
const add = (text, sense) => {
  const list = (lex[text] ??= [])
  if (!list.some((s) => s.id === sense.id && s.reading === sense.reading)) list.push(sense)
}
for (const word of common) {
  const spellings = word.kanji.filter((k) => !k.tags.includes('sK'))
  const variants = word.kana.filter((k) => !k.tags.includes('sk'))
  const head =
    spellings.find((s) => s.common)?.text ??
    variants.find((r) => r.common)?.text ??
    spellings[0]?.text ??
    variants[0]?.text
  const key = normal(head)
  const id = word.id
  let meaning = extra[id] || gloss(ru.get(id))
  if (!meaning) missing.push([id, key, word.kana[0].text, word.sense[0].gloss[0].text])
  const forms = variants.filter(
    (r) => !spellings.some((s) => s.text === head) || r.appliesToKanji.some((t) => t === '*' || t === head),
  )
  for (const variant of forms) {
    const reading = variant.text
    if (!variant.common && reading !== forms[0].text && reading !== preferred[key]?.[0]) continue
    const tags =
      word.sense.find(
        (s) =>
          s.appliesToKana.some((t) => t === '*' || t === reading) &&
          s.appliesToKanji.some((t) => t === '*' || t === head),
      )?.partOfSpeech ?? word.sense[0].partOfSpeech
    const group =
      tags.find((t) => /^v[15ksz]/.test(t)) ?? tags.find((t) => ['adj-i', 'adj-ix', 'adj-na'].includes(t))
    const spelling = spellings.find(
      (k) => han.test(k.text) && variant.appliesToKanji.some((t) => t === '*' || t === k.text),
    )?.text
    const main = preferred[key]?.[0] === reading || (!preferred[key] && forms[0] === variant)
    const replacement =
      key === '何時' && reading === 'いつ'
        ? 'Когда?'
        : key === '開く' && reading === 'あく'
          ? 'Открываться, освобождаться'
          : key === '一日' && reading === 'ついたち'
            ? 'Первое число месяца'
            : key === '今日' && reading === 'こんにち'
              ? 'Сегодня, в наши дни'
              : main
                ? core[key]
                : undefined
    const sense = {
      id,
      reading,
      meaning: upper(replacement || meaning),
      parts: classify(tags),
      group,
      spelling: spelling && normal(spelling) !== key ? spelling : undefined,
      authored: replacement || extra[id] ? true : undefined,
    }
    add(key, sense)
    for (const k of spellings) {
      const alias = normal(k.text)
      if (alias !== key && heads.has(alias) && variant.appliesToKanji.some((t) => t === '*' || t === k.text))
        aliases.push([alias, { ...sense, spelling: undefined }])
    }
  }
}
if (missing.length) {
  console.log('missing glosses', missing.length)
  writeFileSync(input + '/fix.tsv', missing.map((row) => row.join('\t')).join('\n'))
}
for (const [alias, sense] of aliases)
  add(
    alias,
    alias === '何時' && sense.reading === 'いつ' ? { ...sense, meaning: 'Когда?', authored: true } : sense,
  )
for (const key of index.words) {
  const list = lex[key]
  assert(list?.length, 'Missing headword ' + key)
  list.sort((a, b) => Number(b.reading === preferred[key]?.[0]) - Number(a.reading === preferred[key]?.[0]))
}
for (const [text, reading] of Object.values(conversation).flat()) {
  assert(phrase[text], text)
  if (!lex[text]?.some((s) => s.reading === reading))
    add(text, { reading, meaning: phrase[text], parts: ['expression'], authored: true })
}
for (const [alias, text, reading, group] of [
  ['ある', '有る', 'ある', 'v5r-i'],
  ['よい', '良い', 'よい', 'adj-i'],
  ['勉強する', '勉強', 'べんきょうする', 'vs-i'],
]) {
  if (!lex[alias])
    add(alias, {
      reading,
      meaning: core[alias] || core[text],
      parts: [group === 'adj-i' ? 'adjective' : 'verb'],
      group,
      authored: true,
      spelling: alias === '勉強する' ? undefined : text,
    })
}
const everyday = new Set(index.words)
const related = new Map()
// A number must stand on its own: 4日 is not the date in 14日 or 24日.
function matchesNumber(text, key) {
  if (!/^\d/.test(key)) return true
  return text
    .normalize('NFKC')
    .split(/(?<![0-9])(?=[0-9])/u)
    .some((part) => part.startsWith(key) && (!/\d$/.test(key) || !/\d/.test(part.charAt(key.length))))
}

function register(text, reading, meaning, rank) {
  if (
    !meaning ||
    !text ||
    text.length > 14 ||
    reading.length > 23 ||
    meaning.length > 65 ||
    /[～（）\s]/.test(text)
  )
    return
  const item = { text, reading, meaning, rank }
  for (let i = 0; i < text.length; i++)
    for (let j = i + 1; j <= text.length; j++) {
      const k = text.slice(i, j)
      if (k === text || (!lex[k] && !(k.length === 1 && han.test(k)))) continue
      if (k.length === 1 && !han.test(k)) continue
      if (!matchesNumber(text, k)) continue
      if (!related.has(k)) related.set(k, new Map())
      if (!related.get(k).has(text)) related.get(k).set(text, item)
    }
}
for (const key of everyday) {
  const ref = lex[key][0]
  register(key, ref.reading, ref.meaning, 0)
}
for (const w of russian) {
  const k = w.kanji.find((k) => !k.tags.includes('sK') && !k.tags.includes('rK'))
  if (!k) continue
  const r = w.kana.find(
    (v) => !v.tags.includes('sk') && v.appliesToKanji.some((t) => t === '*' || t === k.text),
  )
  if (r) register(normal(k.text), r.text, gloss(w), 1)
}
function compounds(key) {
  return [...(related.get(key)?.values() ?? [])].sort(
    (a, b) =>
      a.rank - b.rank ||
      a.text.length - b.text.length ||
      Number(!a.text.startsWith(key)) - Number(!b.text.startsWith(key)),
  )
}
const chars = load('public/kanji-ru.json'),
  custom = data('kanji-examples')
const kanjiExamples = {},
  wordExamples = {}
for (const key of Object.keys(chars)) {
  const samples = (custom[key] ?? []).map(([text, reading, meaning]) => ({
    text,
    reading,
    meaning,
    authored: true,
  }))
  for (const { text, reading, meaning } of compounds(key)) {
    if (samples.length >= 3) break
    if (!samples.some((s) => s.text === text)) samples.push({ text, reading, meaning })
  }
  kanjiExamples[key] = samples
}
const homonyms = data('homonyms')
let tally = { direct: 0, pivot: 0, compound: 0, authored: 0 }
for (const [text, senses] of Object.entries(lex)) {
  const others = (readings[text] ?? []).filter((r) => !senses.some((s) => kana(s.reading) === kana(r)))
  if (others.length) senses[0].alternativeReadings = others
  const samples = (usage[text] ?? []).map(([text, meaning, forReading]) => ({
    text,
    meaning,
    forReading,
    authored: true,
  }))
  // Keep alternative readings apart where Janome can disambiguate.
  const ambiguous = new Set(senses.map((s) => kana(s.reading))).size > 1
  if (!samples.length)
    for (const [japanese, meaning, ref, raw] of pairs[text] ?? []) {
      const match = senses.find((s) => kana(s.reading) === kana(raw))
      if (
        !matchesNumber(japanese, text) ||
        (raw && !match) ||
        (!raw && ambiguous) ||
        samples.some((s) => s.text === japanese || s.meaning === meaning)
      )
        continue
      if (samples.filter((s) => s.forReading === (ambiguous ? match?.reading : undefined)).length >= 2)
        continue
      samples.push({ text: japanese, meaning, ref, forReading: ambiguous ? match.reading : undefined })
      if (samples.length >= 4) break
    }
  if (samples.length < 2 && han.test(text))
    for (const g of ru.get(senses[0].id)?.sense.flatMap((s) => s.gloss) ?? []) {
      const m = g.text.match(/\{～(する|にする|になる|をする|となる|な|の|に)\}/u)
      if (!m) continue
      const meaning = gloss({ sense: [{ gloss: [g] }] })
      const form = text + m[1] + (['な', 'の', 'に'].includes(m[1]) ? '…' : '')
      if (!meaning || samples.some((s) => s.text === form)) continue
      samples.push({
        text: form,
        reading: senses[0].reading + m[1],
        meaning,
        forReading: ambiguous ? senses[0].reading : undefined,
      })
      if (samples.length === 2) break
    }
  if (samples.length < 2 && han.test(text) && text.length > 1)
    for (const item of compounds(text)) {
      if (samples.length >= 2) break
      if (samples.some((s) => s.text === item.text)) continue
      const match = senses.find((s) => kana(item.reading).includes(kana(s.reading)))
      if (!match) continue
      samples.push({
        text: item.text,
        reading: item.reading,
        meaning: item.meaning,
        forReading: ambiguous ? match.reading : undefined,
      })
    }
  // A reading alone cannot identify homonyms like コート. Only include sense-specific pairs.
  if (new Set(senses.map((s) => kana(s.reading))).size !== senses.length) {
    samples.length = 0
    for (const sense of senses)
      for (const [jp, ru] of homonyms[sense.id] ?? []) {
        samples.push({ text: jp, meaning: ru, forSense: sense.id, forReading: sense.reading, authored: true })
      }
  }
  if (samples.length) wordExamples[text] = samples
  for (const s of samples)
    tally[s.ref ? (s.ref.length === 4 ? 'direct' : 'pivot') : s.authored ? 'authored' : 'compound']++
}
const short = index.kanji.filter(([k]) => kanjiExamples[k].length < 2).map(([k]) => k)
console.log(
  'kanji missing',
  short.join(' '),
  'lexicon',
  Object.keys(lex).length,
  'sampled words',
  Object.keys(wordExamples).length,
  tally,
)
if (missing.length || short.length) process.exit(1)
for (const [name, obj] of Object.entries({
  lexicon: lex,
  'kanji-examples': kanjiExamples,
  'word-examples': wordExamples,
}))
  writeFileSync('public/' + name + '.json', JSON.stringify(obj))
