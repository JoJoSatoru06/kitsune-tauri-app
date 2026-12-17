import { useState } from 'react'
import { loadLibrary, saveLibrary, StorageConflict, storageKey, type Library } from '../model/model'

function readSnapshot() {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(storageKey)
    return { raw, library: loadLibrary(raw), error: '' }
  } catch {
    return { raw, library: null, error: '' }
  }
}

export function useLibrary() {
  const [snapshot, setSnapshot] = useState(readSnapshot)
  const setError = (error: string) => setSnapshot((previous) => ({ ...previous, error }))

  function persist(library: Library) {
    try {
      const raw = saveLibrary(localStorage, library, snapshot.raw)
      setSnapshot({ raw, library, error: '' })
      return true
    } catch (reason) {
      setError(
        reason instanceof StorageConflict
          ? 'Словарь изменён в другом окне. Обновите страницу перед сохранением.'
          : 'Не удалось сохранить изменения. Проверьте свободное место и данные карточки.',
      )
      return false
    }
  }

  return { ...snapshot, persist, dismiss: () => setError(''), reload: () => setSnapshot(readSnapshot()) }
}
