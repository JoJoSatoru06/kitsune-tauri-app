import { useEffect, useState } from 'react'
import { loadDictionary, type DictionaryPath, type Sources } from '../api/dictionaries'

export function useLocalData<Path extends DictionaryPath>(path: Path, enabled = true) {
  type Data = Sources[Path]
  const [result, setResult] = useState<{ path: Path; value: Data | null }>()

  useEffect(() => {
    if (!enabled) return
    let active = true
    function receive(value: Data | null) {
      if (active) setResult({ path, value })
    }
    void loadDictionary(path).then(receive, () => receive(null))
    return () => {
      active = false
    }
  }, [path, enabled])

  return enabled && result?.path === path ? result.value : undefined
}
