import { useState } from 'react'
import { useInterval, useWindowEvent } from '@siberiacancode/reactuse'
import { loadLibrary, saveLibrary, StorageConflict, storageKey, type Library } from '../model/model'

function read() {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(storageKey)
    return { raw, library: loadLibrary(raw) }
  } catch {
    return { raw, library: null }
  }
}
export function useLibrary() {
  const [snapshot, setSnapshot] = useState(read)
  const [error, setError] = useState('')
  function persist(next: Library) {
    try {
      const raw = saveLibrary(localStorage, next, snapshot.raw)
      setSnapshot({ raw, library: next })
      setError('')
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
  return { ...snapshot, persist, error, dismiss: () => setError(''), reload: () => setSnapshot(read()) }
}
export function useClock() {
  const [now, tick] = useState(Date.now)
  const refresh = () => tick(Date.now())
  useInterval(refresh, 10_000)
  useWindowEvent('focus', refresh)
  return now
}
