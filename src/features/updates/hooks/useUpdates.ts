import { useEffect, useState } from 'react'
import { openChange } from '../api/github'
import { markSeen, pendingNotice } from '../api/notices'
import type { Notice } from '../model/updates'

export function useUpdates() {
  const [notice, setNotice] = useState<Notice & { failed?: boolean }>()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const timeout = window.setTimeout(() => controller.abort(), 8000)
    void pendingNotice(signal)
      .then((next) => {
        if (!signal.aborted) setNotice(next)
      })
      .catch(() => {
        // The app also works offline.
      })
      .finally(() => window.clearTimeout(timeout))

    return () => {
      controller.abort()
      window.clearTimeout(timeout)
    }
  }, [])

  function dismiss() {
    if (!notice) return
    setNotice(undefined)
    markSeen(notice)
  }

  async function open() {
    if (!notice) return
    try {
      await openChange(notice)
      dismiss()
    } catch {
      setNotice((current) => current && { ...current, failed: true })
    }
  }

  return { notice, open, dismiss, failed: notice?.failed }
}
