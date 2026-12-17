import { readFileSync } from 'node:fs'

const header =
  /^(feat|fix|refactor|perf|test|docs|style|build|ci|chore|revert|merge)\([a-z][a-z0-9-]*\): \S.*$/u

export function commitIssue(message) {
  const [subject, blank, ...body] = message
    .replaceAll('\r\n', '\n')
    .split('\n')
    .filter((line) => !line.startsWith('#'))
  if (!header.test(subject) || subject.length > 72 || subject.trim() !== subject || subject.endsWith('.')) {
    return 'Используйте тип(область): действие. Заголовок до 72 символов, без точки в конце.'
  }
  if (blank !== '' || !body.some((line) => line.trim() && !/^[\w-]+: /.test(line))) {
    return 'После пустой строки добавьте описание причины и результата изменения.'
  }
}
if (import.meta.main) {
  const issue = commitIssue(readFileSync(process.argv[2] ?? 0, 'utf8'))
  if (issue) {
    console.error(issue)
    process.exitCode = 1
  }
}
