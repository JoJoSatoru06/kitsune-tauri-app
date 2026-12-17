import { useState } from 'react'
import type { Library } from '@/entities/library/model/model'
import { parseBackup, serializeBackup, summary, progressSummary } from '@/entities/library/model/backup'
import { useBackupFiles } from './useBackupFiles'

export type BackupProps = {
  library: Library | string
  restore: (library: Library) => boolean
}

type ImportState = { preview?: Library; previous?: Library }

export function useBackup({ library, restore }: BackupProps) {
  const recovering = typeof library === 'string'
  const [{ preview, previous }, setImport] = useState<ImportState>({})
  const { notify, saveFile, ...files } = useBackupFiles((text) => {
    setImport({ preview: parseBackup(text), previous })
  })

  function confirm() {
    if (!preview || !restore(preview) || recovering) return
    setImport({ previous: library })
    notify('Данные восстановлены. Импорт можно отменить, пока открыты настройки.')
  }

  function undo() {
    if (!previous || !restore(previous)) return
    setImport({})
    notify('Прежние данные возвращены.')
  }

  return {
    ...files,
    recovering,
    confirm,
    undo,
    progress: recovering ? '' : progressSummary(library),
    current: !recovering && preview ? summary(library) : '',
    preview: preview && summary(preview),
    canUndo: !!previous,
    save: () => saveFile(() => (recovering ? library : serializeBackup(library))),
    cancel: () => setImport({ previous }),
  }
}
