import { checkForUpdates } from './github'
import { nextNotice, type Notice } from '../model/updates'

const releaseKey = 'kitsune.dismissed-release'
const mergeKey = 'kitsune.dismissed-merge'

export async function pendingNotice(signal: AbortSignal) {
  const result = await checkForUpdates(signal)
  return nextNotice(result, localStorage.getItem(releaseKey), localStorage.getItem(mergeKey))
}

export function markSeen(notice: Notice) {
  try {
    localStorage.setItem(notice.pullNumber ? mergeKey : releaseKey, notice.id)
  } catch {
    // When storage is unavailable, dismissal lasts for this session only.
  }
}
