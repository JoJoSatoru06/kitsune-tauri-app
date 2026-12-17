import { useEffect, useState } from 'react'
import { checkForUpdates, openChange } from '../api/github'
import { nextNotice, type Notice } from '../model/updates'

const releaseKey = 'kitsune.dismissed-release'
const mergeKey = 'kitsune.dismissed-merge'

export function useUpdates() {
  const [notice, setNotice] = useState<Notice>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const { signal } = controller
    const timeout = window.setTimeout(() => controller.abort(), 8000)
    async function check() {
      const result = await checkForUpdates(signal)
      if (active)
        setNotice(nextNotice(result, localStorage.getItem(releaseKey), localStorage.getItem(mergeKey)))
    }
    void check()
      .catch(() => {
        // Learning stays available offline and when storage is disabled.
      })
      .finally(() => window.clearTimeout(timeout))

    return () => {
      active = false
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [])

  function dismiss() {
    if (!notice) return
    setNotice(undefined)
    try {
      localStorage.setItem(notice.pullNumber ? mergeKey : releaseKey, notice.id)
    } catch {
      // Hide the notice for this session if storage is unavailable.
    }
  }

  function open() {
    if (notice) void openChange(notice).then(dismiss, () => setFailed(true))
  }

  return { notice, open, dismiss, failed }
}
