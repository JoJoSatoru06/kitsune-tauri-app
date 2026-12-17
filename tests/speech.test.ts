import test from 'node:test'
import assert from 'node:assert/strict'
import { japaneseVoice } from '../src/shared/lib/speech.ts'

await test('На Windows и Mac выбирается только установленный японский голос', () => {
  const windows = { lang: 'ja-JP', name: 'Microsoft Haruka', localService: true }
  const mac = { lang: 'ja_JP', name: 'Kyoko', localService: true }
  const unsupported = [
    { ...windows, localService: false },
    { ...windows, lang: 'ru-RU' },
  ]
  assert.equal(japaneseVoice([]), undefined)
  assert.equal(japaneseVoice(unsupported), undefined)
  assert.equal(japaneseVoice([...unsupported, windows]), windows)
  assert.equal(japaneseVoice([windows, mac]), mac)
})
