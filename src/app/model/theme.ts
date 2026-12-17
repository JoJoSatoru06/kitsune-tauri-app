import type { Library } from '../../entities/library/model/model.ts'

export function watchTheme(theme: Library['theme'], system: MediaQueryList, apply: (dark: boolean) => void) {
  if (theme !== 'system') {
    apply(theme === 'dark')
    return
  }
  const sync = () => apply(system.matches)
  sync()
  system.addEventListener('change', sync)
  return () => system.removeEventListener('change', sync)
}
