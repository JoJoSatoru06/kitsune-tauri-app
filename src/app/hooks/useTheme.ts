import { useEffect, useLayoutEffect } from 'react'
import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import type { Library } from '@/entities/library/model/model'
import { watchTheme } from '../model/theme'

export function useTheme(theme: Library['theme']) {
  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    return watchTheme(theme, system, (dark) => document.documentElement.classList.toggle('dark', dark))
  }, [theme])

  useEffect(() => {
    if (!isTauri()) return
    const preference = theme === 'system' ? null : theme
    void getCurrentWindow()
      .setTheme(preference)
      .catch((error: unknown) => {
        console.warn('Не удалось изменить оформление окна', error)
      })
  }, [theme])
}
