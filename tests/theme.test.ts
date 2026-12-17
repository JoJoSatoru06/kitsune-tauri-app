import test from 'node:test'
import assert from 'node:assert/strict'
import { watchTheme } from '../src/app/model/theme.ts'
import { loadLibrary } from '../src/entities/library/model/model.ts'
import { parseBackup, serializeBackup } from '../src/entities/library/model/backup.ts'

await test('Тема по умолчанию системная, при экспорте и импорте сохраняется выбор', () => {
  const library = loadLibrary(null)
  assert.equal(library.theme, 'system')
  const old = JSON.stringify({ ...library, theme: undefined })
  assert.deepEqual(parseBackup(old), library)
  for (const theme of ['system', 'dark', 'light'] as const) {
    const saved = { ...library, theme }
    assert.deepEqual(parseBackup(serializeBackup(saved)), saved)
  }
  assert.throws(() => parseBackup(JSON.stringify({ ...library, theme: 'unknown' })))
})

await test('Системная тема следит за ОС, ручные темы сохраняются до нового выбора', () => {
  const events = Object.assign(new EventTarget(), { matches: false })
  const media = events as MediaQueryList
  const colors: boolean[] = []
  const apply = (dark: boolean) => colors.push(dark)
  const unsubscribe = watchTheme('system', media, apply)
  events.matches = true
  events.dispatchEvent(new Event('change'))
  unsubscribe?.()
  watchTheme('light', media, apply)
  events.dispatchEvent(new Event('change'))
  watchTheme('dark', media, apply)
  events.matches = false
  events.dispatchEvent(new Event('change'))
  watchTheme('system', media, apply)?.()
  assert.deepEqual(colors, [false, true, false, true, false])
})
