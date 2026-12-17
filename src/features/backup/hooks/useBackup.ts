import { useRef, useState, type ChangeEvent } from 'react'
import { isTauri } from '@tauri-apps/api/core'
import type { Library } from '@/entities/library/model/model'
import { parseBackup, serializeBackup, summary, progressSummary } from '@/entities/library/model/backup'
import { exportFile, importFile, readBrowserFile } from '../api/files'

export type BackupProps = {
  library: Library | string
  restore: (library: Library) => boolean
}

export function useBackup({ library, restore }: BackupProps) {
  const recovering = typeof library === 'string'
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<Library>()
  const [previous, setPrevious] = useState<Library>()

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setMessage('')
    setError('')
    try {
      await action()
    } catch (err) {
      setError(
        typeof err === 'string' ? err : err instanceof Error ? err.message : 'Не удалось открыть файл.',
      )
    } finally {
      setBusy(false)
    }
  }
  function save() {
    void run(async () => {
      const contents = recovering ? library : serializeBackup(library)
      setMessage(await exportFile(contents))
    })
  }
  function previewFile(read: () => Promise<string | null>) {
    void run(async () => {
      const text = await read()
      if (text !== null) setPreview(parseBackup(text))
    })
  }
  function openFile() {
    if (isTauri()) previewFile(importFile)
    else input.current?.click()
  }

  function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) previewFile(() => readBrowserFile(file))
  }

  function confirm() {
    if (!preview || !restore(preview) || recovering) return
    setPrevious(library)
    setPreview(undefined)
    setMessage('Данные восстановлены. Импорт можно отменить, пока открыты настройки.')
  }

  function undo() {
    if (!previous || !restore(previous)) return
    setMessage('Прежние данные возвращены.')
    setPrevious(undefined)
    setError('')
  }

  return {
    input,
    recovering,
    busy,
    message,
    error,
    progress: recovering ? '' : progressSummary(library),
    current: !recovering && preview ? summary(library) : '',
    preview: preview && summary(preview),
    canUndo: !!previous,
    save,
    openFile,
    readFile,
    confirm,
    cancel: () => setPreview(undefined),
    undo,
  }
}
