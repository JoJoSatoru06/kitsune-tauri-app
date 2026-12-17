import test from 'node:test'
import assert from 'node:assert/strict'
import { latestMerge, newRelease, nextNotice } from '../src/features/updates/model/updates.ts'
import { parseBackup, serializeBackup } from '../src/entities/library/model/backup.ts'
import { loadLibrary } from '../src/entities/library/model/model.ts'

await test('Уведомление только о более свежей стабильной версии', () => {
  const stable = { tag_name: 'v0.10.0', prerelease: false, draft: false }
  assert.equal(newRelease(stable, '0.9.9')?.id, 'release-0.10.0')
  assert.equal(newRelease(stable, '0.10.0'), undefined)
  assert.equal(newRelease(stable, '1.0.0'), undefined)
  for (const sample of [
    null,
    {},
    { draft: true },
    { prerelease: true },
    { tag_name: '0.3.2-rc.1' },
    { tag_name: 'foo' },
  ]) {
    assert.equal(
      newRelease(sample && Object.keys(sample).length ? { ...stable, ...sample } : sample, '0.3.1'),
      undefined,
    )
  }
})
await test('Учитывается последнее слияние в main после сборки, дата редактирования PR не влияет', () => {
  const builtAt = Date.parse('2026-12-17T14:00:00Z')
  const change = { number: 4, base: { ref: 'main' }, title: 'Каталог', merged_at: '2026-12-17T14:00:35Z' }
  const others = [
    null,
    { ...change, base: { ref: 'development' } },
    { ...change, merged_at: null },
    { ...change, merged_at: '2026-12-17T14:00:00Z' },
    { ...change, number: '4/redirect' },
    {},
  ]
  assert.equal(latestMerge(others, builtAt), undefined)
  const last = { ...change, number: 8, merged_at: '2026-12-17T14:01:00Z' }
  assert.equal(latestMerge([...others, last, change], builtAt)?.id, 'pr-8')
  assert.equal(latestMerge({ message: 'Rate limit exceeded' }, builtAt), undefined)
})
await test('Отключение проверки сохраняется в JSON', () => {
  const library = loadLibrary(null)
  assert.equal(library.checkUpdates, true)
  const copy = serializeBackup({ ...library, checkUpdates: false })
  assert.equal(parseBackup(copy).checkUpdates, false)
})

await test('Закрытый релиз не скрывает новые PR, закрытый PR не возвращает старый релиз', () => {
  const release = { id: 'release-0.4.0', title: 'Релиз', detail: '' }
  const merge = { id: 'pr-4', title: 'PR #4', detail: '', pullNumber: 4 }
  const notices = { release, merge }
  assert.equal(nextNotice(notices, null, null), release)
  assert.equal(nextNotice(notices, release.id, null), merge)
  assert.equal(nextNotice(notices, release.id, merge.id), undefined)
  assert.equal(nextNotice({ merge }, null, null), merge)
})
