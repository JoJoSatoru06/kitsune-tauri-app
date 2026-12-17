import { loadLibrary, totals, type Scores, type Library } from './model.ts'

export const maxBackupBytes = 32 * 1024 * 1024

export function serializeBackup(library: Library) {
  return JSON.stringify(library, null, 2) + '\n'
}

export function parseBackup(contents: string) {
  if (new TextEncoder().encode(contents).length > maxBackupBytes) {
    throw Error('Размер файла превышает 32 МБ.')
  }
  try {
    return loadLibrary(contents)
  } catch {
    throw Error('Это не копия Kitsune, файл повреждён или версия не поддерживается. Данные не изменены.')
  }
}

function answerCount(scores: Scores) {
  const { correct, wrong } = totals(scores)
  return correct + wrong
}

export function progressSummary(data: Library) {
  return `Ответов по грамматике — ${answerCount(data.grammar)}, в тестах — ${answerCount(data.quiz)}.`
}

export function summary(data: Library) {
  const kanji = data.cards.filter((card) => card.kind === 'kanji').length
  return (
    `Кандзи — ${kanji}, слова — ${data.cards.length - kanji}, коллекции — ${data.collections.length}, ` +
    `знаки азбук с прогрессом — ${Object.keys(data.kana).length}. ${progressSummary(data)}`
  )
}
