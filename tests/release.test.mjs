import test from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { releaseVersion, setBuildVersion } from '../scripts/release-version.mjs'

test('Версия релиза учитывает числовой порядок тегов и пропускает предварительные версии', () => {
  assert.equal(releaseVersion('0.4.0', []), '0.4.0')
  assert.equal(releaseVersion('0.4.0', [], true), '0.4.1')
  assert.equal(releaseVersion('0.4.0', ['v0.4.9', 'v0.4.10', 'v1.0.0-rc.2', 'old']), '0.4.11')
  assert.equal(releaseVersion('0.5.0', ['v0.4.99']), '0.5.0')
  assert.equal(releaseVersion('0.4.0', ['1.0.0']), '1.0.1')
  assert.throws(() => releaseVersion('bad', []))
})

test('Одинаковая версия в интерфейсе, Tauri, Cargo и обоих файлах зависимостей', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'kitsune-release-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'src-tauri'))
  const files = [
    'package.json',
    'package-lock.json',
    'src-tauri/tauri.conf.json',
    'src-tauri/Cargo.toml',
    'src-tauri/Cargo.lock',
  ]
  for (const file of files) copyFileSync(file, join(root, file))
  const read = (path) => readFileSync(join(root, path), 'utf8')
  const dependencies = JSON.parse(read('package-lock.json')).packages
  setBuildVersion(root, '2.1.4')
  for (const file of files.slice(0, 3)) assert.equal(JSON.parse(read(file)).version, '2.1.4')
  dependencies[''].version = '2.1.4'
  assert.deepEqual(JSON.parse(read('package-lock.json')).packages, dependencies)
  for (const file of files.slice(3)) assert.match(read(file), /name = "kitsune"\nversion = "2\.1\.4"/)
  assert.throws(() => setBuildVersion(root, '2.1.4\nbad'))
})
