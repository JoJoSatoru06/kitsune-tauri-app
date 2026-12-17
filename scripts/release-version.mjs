import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const numbers = (value) => value.split('.').map(Number)

function compare(left, right) {
  const b = numbers(right)
  const [major, minor, patch] = numbers(left)
  return major - b[0] || minor - b[1] || patch - b[2]
}

export function releaseVersion(base, tags, merged = false) {
  if (!stable.test(base)) throw Error('Invalid base version')
  const versions = tags.map((tag) => tag.replace(/^v/, '')).filter((tag) => stable.test(tag))
  const latest = versions.sort(compare).at(-1)
  if (!latest && !merged) return base
  if (latest && compare(base, latest) > 0) return base
  const [major, minor, patch] = numbers(latest ?? base)
  return [major, minor, patch + 1].join('.')
}

export function setBuildVersion(root, version) {
  if (!stable.test(version)) throw Error('Invalid build version')
  const read = (file) => readFileSync(join(root, file), 'utf8')
  const base = JSON.parse(read('package.json')).version
  const edits = new Map()
  for (const file of ['package.json', 'package-lock.json', 'src-tauri/tauri.conf.json']) {
    const data = JSON.parse(read(file))
    if (data.version !== base) throw Error('Version mismatch in ' + file)
    data.version = version
    if (file === 'package-lock.json') data.packages[''].version = version
    edits.set(file, JSON.stringify(data, null, 2) + '\n')
  }
  for (const file of ['src-tauri/Cargo.toml', 'src-tauri/Cargo.lock']) {
    const source = read(file)
    const line = 'name = "kitsune"\nversion = "' + base + '"'
    if (!source.includes(line)) throw Error('No matching kitsune version in ' + file)
    edits.set(file, source.replace(line, 'name = "kitsune"\nversion = "' + version + '"'))
  }
  for (const [file, contents] of edits) writeFileSync(join(root, file), contents)
}

if (import.meta.main) {
  const [command, value] = process.argv.slice(2)
  if (command === 'apply') {
    setBuildVersion(process.cwd(), value)
  } else if (command === 'next') {
    const tags = execFileSync('git', ['tag', '--list'], { encoding: 'utf8' }).split('\n')
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
    console.log(releaseVersion(version, tags, value === '--merged'))
  } else throw Error('Expected next or apply')
}
