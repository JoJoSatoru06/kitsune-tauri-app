// Inputs: KANJIDIC2, full JMdict and JMdict-common (jmdict-simplified). No glosses are copied.
import { readFileSync, writeFileSync } from 'node:fs'

const load = (path) => JSON.parse(readFileSync(path, 'utf8'))
const kanji = Object.create(null)
const joyo = []
for (const c of load(process.argv[2]).characters) {
  const values = c.readingMeaning?.groups.flatMap((g) => g.readings) ?? []
  const read = (type) => [...new Set(values.filter((r) => r.type === type).map((r) => r.value))]
  const on = read('ja_on'),
    kun = read('ja_kun')
  if (on.length || kun.length) kanji[c.literal] = [on.join('、'), kun.join('、'), c.misc.strokeCounts[0]]
  if (c.misc.grade > 0 && c.misc.grade <= 8) joyo.push([c.literal, c.misc.grade, c.misc.frequency ?? 100000])
}
joyo.sort((a, b) => a[1] - b[1] || a[2] - b[2])

const words = Object.create(null)
const common = new Set()
function include(word, curated) {
  const spellings = word.kanji
    .filter((k) => !k.tags.includes('sK'))
    .sort((a, b) => Number(b.common) - Number(a.common))
  const readings = word.kana
    .filter((r) => !r.tags.includes('sk'))
    .sort((a, b) => Number(b.common) - Number(a.common))
  if (!readings.length) return
  const headword =
    spellings.find((k) => k.common)?.text ??
    readings.find((r) => r.common)?.text ??
    spellings[0]?.text ??
    readings[0].text
  if (curated) common.add(headword.normalize('NFKC'))
  // Retain every valid kana spelling and the order of preferred readings.
  for (const r of readings) {
    for (const k of spellings) {
      if (!r.appliesToKanji.some((t) => t === '*' || t === k.text)) continue
      const list = (words[k.text.normalize('NFKC')] ??= [])
      if (!list.includes(r.text)) list.push(r.text)
    }
    if (!spellings.length || headword === r.text) words[r.text.normalize('NFKC')] ??= [r.text]
  }
}

for (const word of load(process.argv[4]).words) include(word, true)
for (const word of load(process.argv[3]).words) include(word, false)

const preferred = {
  今日: 'きょう',
  明日: 'あした',
  一日: 'いちにち',
  日本: 'にほん',
  何時: 'なんじ',
  私: 'わたし',
  東京: 'とうきょう',
  朝: 'あさ',
  行く: 'いく',
  食べる: 'たべる',
  生: 'なま',
  本: 'ほん',
  山: 'やま',
  水: 'みず',
  犬: 'いぬ',
  猫: 'ねこ',
  狐: 'きつね',
  電車: 'でんしゃ',
  公園: 'こうえん',
  図書館: 'としょかん',
  朝ご飯: 'あさごはん',
  日本語: 'にほんご',
  友達: 'ともだち',
  何: 'なに',
  学校: 'がっこう',
  桜: 'さくら',
  言葉: 'ことば',
  行: 'ぎょう',
  大人: 'おとな',
}
for (const [k, r] of Object.entries(preferred)) words[k] = [r, ...(words[k] ?? []).filter((v) => v !== r)]
const compare = new Intl.Collator('ja')
const frequent = [...common]
  .filter((key) => words[key]?.length)
  .sort((a, b) => compare.compare(words[a][0], words[b][0]))
if (joyo.length !== 2136 || joyo.some(([c]) => !kanji[c]) || frequent.length !== common.size)
  throw Error('Incomplete index')
const index = { kanji: joyo.map(([c, grade]) => [c, grade]), words: frequent }
for (const [name, data] of Object.entries({ kanji, words, index })) {
  writeFileSync('public/' + name + '.json', JSON.stringify(data))
  console.log(name, Object.keys(data).length)
}
console.log('common words', frequent.length, 'joyo', joyo.length)
