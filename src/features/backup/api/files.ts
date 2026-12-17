import { invoke, isTauri } from '@tauri-apps/api/core'
import { maxBackupBytes } from '@/entities/library/model/backup'

function dateStamp() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19)
    .replace(/[T:]/g, '-')
}

function download(contents: string, date: string) {
  const link = document.createElement('a')
  link.download = 'Kitsune-' + date + '.json'
  link.href = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export async function exportFile(contents: string) {
  const date = dateStamp()
  if (isTauri()) {
    const saved = await invoke<boolean>('export_backup', { contents, date })
    return saved ? 'Копия сохранена.' : ''
  }
  download(contents, date)
  return 'Файл подготовлен для скачивания.'
}

export function importFile() {
  return invoke<string | null>('import_backup')
}

export async function readBrowserFile(file: File) {
  if (file.size > maxBackupBytes) throw Error('Размер файла превышает 32 МБ.')
  const bytes = await file.arrayBuffer()
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}
