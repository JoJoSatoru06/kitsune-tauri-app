export type KanaProgress = Record<string, { correct: number; wrong: number }>
export type Alphabet = 'hiragana' | 'katakana'

type Example = [word: string, meaning: string]

function sign(hiragana: string, reading: string, hiraExample: Example, kataExample: Example) {
  // All signs used here, including small ゃゅょ, have parallel Unicode code points.
  const katakana = [...hiragana].map((c) => String.fromCodePoint(c.charCodeAt(0) + 0x60)).join('')
  return { hiragana, katakana, reading, examples: { hiragana: hiraExample, katakana: kataExample } }
}

export type Sign = ReturnType<typeof sign>

const basics = [
  [
    sign('あ', 'a', ['あめ', 'Дождь'], ['アイス', 'Мороженое']),
    sign('い', 'i', ['いぬ', 'Собака'], ['インク', 'Чернила']),
    sign('う', 'u', ['うみ', 'Море'], ['ウサギ', 'Кролик']),
    sign('え', 'e', ['えき', 'Станция'], ['エアコン', 'Кондиционер']),
    sign('お', 'o', ['おちゃ', 'Чай'], ['オレンジ', 'Апельсин']),
  ],
  [
    sign('か', 'ka', ['かさ', 'Зонт'], ['カメラ', 'Камера']),
    sign('き', 'ki', ['きつね', 'Лиса'], ['キウイ', 'Киви']),
    sign('く', 'ku', ['くつ', 'Обувь'], ['クラス', 'Класс']),
    sign('け', 'ke', ['けむり', 'Дым'], ['ケーキ', 'Торт']),
    sign('こ', 'ko', ['こえ', 'Голос'], ['コーヒー', 'Кофе']),
  ],
  [
    sign('さ', 'sa', ['さくら', 'Сакура'], ['サラダ', 'Салат']),
    sign('し', 'shi', ['しお', 'Соль'], ['シール', 'Наклейка']),
    sign('す', 'su', ['すし', 'Суши'], ['スープ', 'Суп']),
    sign('せ', 'se', ['せかい', 'Мир'], ['セーター', 'Свитер']),
    sign('そ', 'so', ['そら', 'Небо'], ['ソファ', 'Диван']),
  ],
  [
    sign('た', 'ta', ['たまご', 'Яйцо'], ['タクシー', 'Такси']),
    sign('ち', 'chi', ['ちず', 'Карта'], ['チーズ', 'Сыр']),
    sign('つ', 'tsu', ['つき', 'Луна'], ['ツアー', 'Тур']),
    sign('て', 'te', ['てがみ', 'Письмо'], ['テレビ', 'Телевизор']),
    sign('と', 'to', ['とり', 'Птица'], ['トマト', 'Помидор']),
  ],
  [
    sign('な', 'na', ['なつ', 'Лето'], ['ナイフ', 'Нож']),
    sign('に', 'ni', ['にほん', 'Япония'], ['ニット', 'Трикотаж']),
    sign('ぬ', 'nu', ['ぬの', 'Ткань'], ['ヌードル', 'Лапша']),
    sign('ね', 'ne', ['ねこ', 'Кошка'], ['ネクタイ', 'Галстук']),
    sign('の', 'no', ['のり', 'Водоросли нори'], ['ノート', 'Тетрадь']),
  ],
  [
    sign('は', 'ha', ['はな', 'Цветок'], ['ハム', 'Ветчина']),
    sign('ひ', 'hi', ['ひる', 'Полдень'], ['ヒーター', 'Обогреватель']),
    sign('ふ', 'fu', ['ふゆ', 'Зима'], ['フルーツ', 'Фрукты']),
    sign('へ', 'he', ['へや', 'Комната'], ['ヘルメット', 'Шлем']),
    sign('ほ', 'ho', ['ほし', 'Звезда'], ['ホテル', 'Отель']),
  ],
  [
    sign('ま', 'ma', ['まど', 'Окно'], ['マスク', 'Маска']),
    sign('み', 'mi', ['みず', 'Вода'], ['ミルク', 'Молоко']),
    sign('む', 'mu', ['むし', 'Насекомое'], ['ムース', 'Мусс']),
    sign('め', 'me', ['めがね', 'Очки'], ['メロン', 'Дыня']),
    sign('も', 'mo', ['もり', 'Лес'], ['モーター', 'Мотор']),
  ],
  [
    sign('や', 'ya', ['やま', 'Гора'], ['ヤシ', 'Пальма']),
    sign('ゆ', 'yu', ['ゆき', 'Снег'], ['ユニフォーム', 'Форма']),
    sign('よ', 'yo', ['よる', 'Ночь'], ['ヨーグルト', 'Йогурт']),
  ],
  [
    sign('ら', 'ra', ['らいねん', 'Следующий год'], ['ラジオ', 'Радио']),
    sign('り', 'ri', ['りんご', 'Яблоко'], ['リボン', 'Лента']),
    sign('る', 'ru', ['るす', 'Отсутствие дома'], ['ルール', 'Правило']),
    sign('れ', 're', ['れい', 'Пример'], ['レモン', 'Лимон']),
    sign('ろ', 'ro', ['ろく', 'Шесть'], ['ロボット', 'Робот']),
  ],
  [
    sign('わ', 'wa', ['わたし', 'Я'], ['ワイン', 'Вино']),
    sign('を', 'wo', ['みずをのむ', 'Пить воду'], ['ヲタク', 'Фанат, отаку']),
    sign('ん', 'n', ['ほん', 'Книга'], ['パン', 'Хлеб']),
  ],
]

const voiced = [
  [
    sign('が', 'ga', ['がっこう', 'Школа'], ['ガラス', 'Стекло']),
    sign('ぎ', 'gi', ['ぎん', 'Серебро'], ['ギター', 'Гитара']),
    sign('ぐ', 'gu', ['ぐあい', 'Самочувствие'], ['グラス', 'Стакан']),
    sign('げ', 'ge', ['げんき', 'Бодрость'], ['ゲーム', 'Игра']),
    sign('ご', 'go', ['ごはん', 'Рис, еда'], ['ゴム', 'Резина']),
  ],
  [
    sign('ざ', 'za', ['ざっし', 'Журнал'], ['ザリガニ', 'Речной рак']),
    sign('じ', 'ji', ['じかん', 'Время'], ['ジーンズ', 'Джинсы']),
    sign('ず', 'zu', ['ずっと', 'Всё время'], ['ズボン', 'Брюки']),
    sign('ぜ', 'ze', ['ぜんぶ', 'Всё'], ['ゼリー', 'Желе']),
    sign('ぞ', 'zo', ['ぞう', 'Слон'], ['ゾンビ', 'Зомби']),
  ],
  [
    sign('だ', 'da', ['だいがく', 'Университет'], ['ダンス', 'Танец']),
    sign('ぢ', 'ji', ['はなぢ', 'Кровь из носа'], ['チヂミ', 'Корейская лепёшка']),
    sign('づ', 'zu', ['つづく', 'Продолжаться'], ['タカラヅカ', 'Такарадзука']),
    sign('で', 'de', ['でんわ', 'Телефон'], ['デザート', 'Десерт']),
    sign('ど', 'do', ['どうぶつ', 'Животное'], ['ドア', 'Дверь']),
  ],
  [
    sign('ば', 'ba', ['ばしょ', 'Место'], ['バス', 'Автобус']),
    sign('び', 'bi', ['びじゅつ', 'Искусство'], ['ビル', 'Здание']),
    sign('ぶ', 'bu', ['ぶどう', 'Виноград'], ['ブーツ', 'Сапоги']),
    sign('べ', 'be', ['べんきょう', 'Учёба'], ['ベッド', 'Кровать']),
    sign('ぼ', 'bo', ['ぼうし', 'Шляпа'], ['ボール', 'Мяч']),
  ],
  [
    sign('ぱ', 'pa', ['さんぱい', 'Посещение храма'], ['パンダ', 'Панда']),
    sign('ぴ', 'pi', ['えんぴつ', 'Карандаш'], ['ピアノ', 'Пианино']),
    sign('ぷ', 'pu', ['きっぷ', 'Билет'], ['プール', 'Бассейн']),
    sign('ぺ', 'pe', ['いっぺん', 'Один раз'], ['ペン', 'Ручка']),
    sign('ぽ', 'po', ['さんぽ', 'Прогулка'], ['ポスト', 'Почтовый ящик']),
  ],
]

const combinations = [
  [
    sign('きゃ', 'kya', ['きゃく', 'Гость'], ['キャンプ', 'Кемпинг']),
    sign('きゅ', 'kyu', ['きゅうり', 'Огурец'], ['キューブ', 'Куб']),
    sign('きょ', 'kyo', ['きょう', 'Сегодня'], ['キョロキョロ', 'Озираться по сторонам']),
  ],
  [
    sign('ぎゃ', 'gya', ['ぎゃく', 'Противоположность'], ['ギャラリー', 'Галерея']),
    sign('ぎゅ', 'gyu', ['ぎゅうにゅう', 'Молоко'], ['フィギュア', 'Фигурка']),
    sign('ぎょ', 'gyo', ['きんぎょ', 'Золотая рыбка'], ['ギョーザ', 'Японские пельмени']),
  ],
  [
    sign('しゃ', 'sha', ['しゃしん', 'Фотография'], ['シャツ', 'Рубашка']),
    sign('しゅ', 'shu', ['しゅみ', 'Хобби'], ['シュート', 'Удар по воротам']),
    sign('しょ', 'sho', ['しょくじ', 'Приём пищи'], ['ショー', 'Шоу']),
  ],
  [
    sign('じゃ', 'ja', ['じゃがいも', 'Картофель'], ['ジャム', 'Джем']),
    sign('じゅ', 'ju', ['じゅぎょう', 'Занятие'], ['ジュース', 'Сок']),
    sign('じょ', 'jo', ['じょうず', 'Умелый'], ['ジョギング', 'Бег трусцой']),
  ],
  [
    sign('ちゃ', 'cha', ['おちゃ', 'Чай'], ['チャンス', 'Шанс']),
    sign('ちゅ', 'chu', ['ちゅうい', 'Внимание'], ['チューリップ', 'Тюльпан']),
    sign('ちょ', 'cho', ['ちょっと', 'Немного'], ['チョコ', 'Шоколад']),
  ],
  [
    sign('にゃ', 'nya', ['こんにゃく', 'Конняку'], ['ニャー', 'Мяу']),
    sign('にゅ', 'nyu', ['にゅうがく', 'Поступление в школу'], ['ニュース', 'Новости']),
    sign('にょ', 'nyo', ['にょきにょき', 'Быстро расти вверх'], ['ニョッキ', 'Ньокки']),
  ],
  [
    sign('ひゃ', 'hya', ['ひゃく', 'Сто'], ['ヒャッホー', 'Ура!']),
    sign('ひゅ', 'hyu', ['ひゅうひゅう', 'Свист ветра'], ['ヒューマン', 'Человеческий']),
    sign('ひょ', 'hyo', ['ひょう', 'Таблица'], ['ヒョウ', 'Леопард']),
  ],
  [
    sign('びゃ', 'bya', ['さんびゃく', 'Триста'], ['ビャクダン', 'Сандаловое дерево']),
    sign('びゅ', 'byu', ['びゅうびゅう', 'Завывание ветра'], ['ビュッフェ', 'Шведский стол']),
    sign('びょ', 'byo', ['びょういん', 'Больница'], ['ビョーク', 'Бьорк']),
  ],
  [
    sign('ぴゃ', 'pya', ['ろっぴゃく', 'Шестьсот'], ['ピャチゴルスク', 'Пятигорск']),
    sign('ぴゅ', 'pyu', ['ぴゅうぴゅう', 'Свист'], ['ピューレ', 'Пюре']),
    sign('ぴょ', 'pyo', ['はっぴょう', 'Выступление'], ['ピョンピョン', 'Прыг-скок']),
  ],
  [
    sign('みゃ', 'mya', ['みゃく', 'Пульс'], ['ミャンマー', 'Мьянма']),
    sign('みゅ', 'myu', ['みゅうみゅう', 'Мяуканье котёнка'], ['ミュージック', 'Музыка']),
    sign('みょ', 'myo', ['みょうじ', 'Фамилия'], ['ミョウガ', 'Японский имбирь']),
  ],
  [
    sign('りゃ', 'rya', ['りゃく', 'Сокращение'], ['リャマ', 'Лама']),
    sign('りゅ', 'ryu', ['りゅう', 'Дракон'], ['リュック', 'Рюкзак']),
    sign('りょ', 'ryo', ['りょこう', 'Поездка'], ['リョーマ', 'Рёма']),
  ],
]

export const sections = [
  { title: 'Основные знаки', rows: basics },
  { title: 'Звонкие и полузвонкие', rows: voiced },
  { title: 'Сочетания', rows: combinations },
]

export const allSigns = sections.flatMap(({ rows }) => rows.flat())
export const kanaKeys = allSigns.flatMap((sign) => [sign.hiragana, sign.katakana])

export type KanaScope = 'row' | 'group' | 'alphabet'
export type Round = {
  scope: KanaScope
  questions: { sign: Sign; options: string[] }[]
  index: number
  answers: string[]
}

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

export function startRound(
  signs: Sign[],
  group: Sign[],
  alphabet: Alphabet,
  progress: KanaProgress,
  scope: KanaScope = 'group',
): Round {
  // Break ties at random. A missed answer counts less, so it comes up again sooner.
  function weight(sign: Sign) {
    const score = progress[sign[alphabet]]
    return score ? score.correct * 2 + score.wrong : 0
  }
  const source = scope === 'alphabet' ? allSigns : signs
  const queue = shuffle([...source])
    .sort((a, b) => weight(a) - weight(b))
    .slice(0, scope === 'group' ? 10 : source.length)
  return makeRound(queue, scope === 'alphabet' ? allSigns : group, scope)
}

function makeRound(queue: Sign[], group: Sign[], scope: KanaScope): Round {
  const readings = [...new Set(group.map((sign) => sign.reading))]
  const questions = queue.map((sign) => {
    const others = shuffle(readings.filter((r) => r !== sign.reading)).slice(0, 3)
    return { sign, options: shuffle([...others, sign.reading]) }
  })
  return { scope, questions, index: 0, answers: [] }
}

export function answerQuestion(round: Round, alphabet: Alphabet, choice: string, progress: KanaProgress) {
  const item = round.questions[round.index]
  if (!item || round.answers.length !== round.index || !item.options.includes(choice)) return
  const key = item.sign[alphabet]
  const score = progress[key] ?? { correct: 0, wrong: 0 }
  const field = choice === item.sign.reading ? 'correct' : 'wrong'
  return {
    progress: { ...progress, [key]: { ...score, [field]: score[field] + 1 } },
    round: { ...round, answers: [...round.answers, choice] },
  }
}

export function missedSigns(round: Round) {
  return round.questions.filter(({ sign }, i) => sign.reading !== round.answers[i]).map(({ sign }) => sign)
}

export function retryMistakes(round: Round, group: Sign[]) {
  const pool = round.scope === 'alphabet' ? allSigns : group
  return makeRound(shuffle(missedSigns(round)), pool, round.scope)
}
