import test from 'node:test'
import assert from 'node:assert/strict'
import { commitIssue } from '../scripts/check-commit.mjs'
test('Единый формат заголовка и обязательное описание коммита', () => {
  const subject = 'feat(kana): добавить тренировку всей азбуки'
  assert.equal(commitIssue(subject + '\n\nЗанятие охватывает все 104 знака.'), undefined)
  for (const invalid of [
    'fix: текст\n\nОписание',
    'Merge branch main',
    subject,
    subject + '\n\n# comment',
    subject + '\nОписание',
    subject + '\n\nSigned-off-by: dev',
    subject + '.\n\nОписание',
  ]) {
    assert.ok(commitIssue(invalid))
  }
})
