type Forms = {
  plain: string
  polite: string
  negative: string
  politeNegative: string
  past: string
  politePast: string
  negativePast: string
  politeNegativePast: string
  te: string
}

export type Conjugation = Forms & {
  kana: Forms
  label: string
  kind: 'verb' | 'i-adjective' | 'na-adjective'
}

// Словарное окончание, ряд い, ряд あ, окончание формы て.
const godan = new Map<string, [string, string, string, string]>([
  ['v5u', ['う', 'い', 'わ', 'って']],
  ['v5k', ['く', 'き', 'か', 'いて']],
  ['v5g', ['ぐ', 'ぎ', 'が', 'いで']],
  ['v5s', ['す', 'し', 'さ', 'して']],
  ['v5t', ['つ', 'ち', 'た', 'って']],
  ['v5n', ['ぬ', 'に', 'な', 'んで']],
  ['v5b', ['ぶ', 'び', 'ば', 'んで']],
  ['v5m', ['む', 'み', 'ま', 'んで']],
  ['v5r', ['る', 'り', 'ら', 'って']],
  ['v5k-s', ['く', 'き', 'か', 'って']],
  ['v5u-s', ['う', 'い', 'わ', 'うて']],
  ['v5r-i', ['る', 'り', '', 'って']],
])

function verb(plain: string, masuStem: string, naiStem: string, te: string): Forms {
  return {
    plain,
    polite: masuStem + 'ます',
    negative: naiStem + 'ない',
    politeNegative: masuStem + 'ません',
    past: te.slice(0, -1) + (te.endsWith('で') ? 'だ' : 'た'),
    politePast: masuStem + 'ました',
    negativePast: naiStem + 'なかった',
    politeNegativePast: masuStem + 'ませんでした',
    te,
  }
}

function inflect(word: string, group: string): Forms | null {
  const stem = word.slice(0, -1)
  const prefix = word.slice(0, -2)
  const row = godan.get(group)
  if (row && stem && word.endsWith(row[0])) {
    if (group === 'v5r-i' && !/[あ有在]る$/.test(word)) return null
    return verb(word, stem + row[1], group === 'v5r-i' ? prefix : stem + row[2], stem + row[3])
  }
  if ((group === 'v1' || group === 'v1-s') && stem && word.endsWith('る')) {
    return verb(word, stem, stem, stem + 'て')
  }
  if (group === 'vk' && /[く来來]る$/.test(word)) {
    const ki = word.endsWith('くる') ? prefix + 'き' : stem
    const ko = word.endsWith('くる') ? prefix + 'こ' : stem
    return verb(word, ki, ko, ki + 'て')
  }
  if (group === 'vs' || (group === 'vs-i' && /[す為]る$/.test(word))) {
    const base = /[す為]る$/.test(word) ? prefix : word
    return verb(base + 'する', base + 'し', base + 'し', base + 'して')
  }
  if ((group === 'adj-i' || group === 'adj-ix') && stem && word.endsWith('い')) {
    if (group === 'adj-ix' && !/[いよ良好]い$/.test(word)) return null
    const root = word === 'いい' || (group === 'adj-ix' && word.endsWith('いい')) ? prefix + 'よ' : stem
    return {
      plain: word,
      polite: word + 'です',
      negative: root + 'くない',
      politeNegative: root + 'くないです',
      past: root + 'かった',
      politePast: root + 'かったです',
      negativePast: root + 'くなかった',
      politeNegativePast: root + 'くなかったです',
      te: root + 'くて',
    }
  }
  if (group === 'adj-na') {
    return {
      plain: word + 'だ',
      polite: word + 'です',
      negative: word + 'じゃない',
      politeNegative: word + 'じゃないです',
      past: word + 'だった',
      politePast: word + 'でした',
      negativePast: word + 'じゃなかった',
      politeNegativePast: word + 'じゃなかったです',
      te: word + 'で',
    }
  }
  return null
}

/** Один однозначный тег JMdict и одно чтение. Группу по окончанию る не угадываем. */
export function conjugate(text: string, reading: string, group: string): Conjugation | null {
  if (!/^[ぁ-ゖァ-ヺー々〇\p{Script=Han}]+$/u.test(text) || !/^[ぁ-ゖァ-ヺー]+$/.test(reading)) return null
  if (group === 'v5k-s' && !reading.endsWith('いく')) return null
  if (group === 'v5r-i' && !reading.endsWith('ある')) return null
  if (group === 'vs' && text.endsWith('する') !== reading.endsWith('する')) return null
  const forms = inflect(text, group)
  const kana = inflect(reading, group)
  if (!forms || !kana) return null
  if (group === 'adj-na') return { ...forms, kana, kind: 'na-adjective', label: 'な-прилагательное' }
  if (group === 'adj-i' || group === 'adj-ix') {
    return { ...forms, kana, kind: 'i-adjective', label: 'い-прилагательное' }
  }
  const label = godan.has(group)
    ? 'I группа · годан'
    : group.startsWith('v1')
      ? 'II группа · итидан'
      : 'III группа · неправильный'
  return { ...forms, kana, kind: 'verb', label }
}
