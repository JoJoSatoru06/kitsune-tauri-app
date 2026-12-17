import { useRef, useState, type ChangeEvent } from 'react'
import { isTauri } from '@tauri-apps/api/core'
import { exportFile, importFile, readBrowserFile } from '../api/files'

type Transfer = { status: 'idle' | 'busy' } | { status: 'success' | 'error'; message: string }

export function useBackupFiles(onRead: (text: string) => void) {
  const input = useRef<HTMLInputElement>(null)
  const [transfer, setTransfer] = useState<Transfer>({ status: 'idle' })
  const notify = (message: string) => setTransfer({ status: 'success', message })

  async function run(action: () => Promise<string>) {
    setTransfer({ status: 'busy' })
    try {
      notify(await action())
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : typeof reason === 'string'
            ? reason
            : 'Не удалось открыть файл.'
      setTransfer({ status: 'error', message })
    }
  }

  function read(source: () => Promise<string | null>) {
    void run(async () => {
      const text = await source()
      if (text !== null) onRead(text)
      return ''
    })
  }

  function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) read(() => readBrowserFile(file))
  }

  return {
    input,
    readFile,
    notify,
    busy: transfer.status === 'busy',
    message: transfer.status === 'success' ? transfer.message : '',
    error: transfer.status === 'error' ? transfer.message : '',
    openFile: () => (isTauri() ? read(importFile) : input.current?.click()),
    saveFile: (contents: () => string) => void run(() => exportFile(contents())),
  }
}
