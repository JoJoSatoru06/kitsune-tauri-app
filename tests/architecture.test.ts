import test from 'node:test'
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { posix } from 'node:path'
import ts from 'typescript'

await test('Слои импортируют только нижние уровни, модели не зависят от React и представлений', () => {
  const layers = ['app', 'pages', 'widgets', 'features', 'entities', 'shared']
  for (const source of globSync('src/**/*.{ts,tsx}')) {
    const file = source.replaceAll('\\', '/')
    if (file === 'src/main.tsx') continue
    const [, layer, slice, segment] = file.split('/')
    const model = segment === 'model' || (layer === 'shared' && slice === 'lib')
    assert.ok(layers.includes(layer), file)
    const { importedFiles } = ts.preProcessFile(readFileSync(file, 'utf8'), true, true)
    for (const { fileName: spec } of importedFiles) {
      const label = file + ' → ' + spec
      if (model) assert.doesNotMatch(spec, /^(react(?:$|-)|@base-ui|@tauri-apps|@siberiacancode)/, label)
      if (!spec.startsWith('.') && !spec.startsWith('@/')) continue
      const path = posix.normalize(
        spec.startsWith('@/') ? 'src/' + spec.slice(2) : posix.join(posix.dirname(file), spec),
      )
      const [, target, targetSlice] = path.split('/')
      if (model) assert.doesNotMatch(path, /\/(ui|hooks)\//, label)
      if (target === layer) {
        if (!['app', 'shared'].includes(layer)) assert.equal(targetSlice, slice, label)
      } else assert.ok(layers.indexOf(target) > layers.indexOf(layer), label)
    }
  }
})
