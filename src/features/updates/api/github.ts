import { isTauri, invoke } from '@tauri-apps/api/core'
import { latestMerge, newRelease, repository, type Notice } from '../model/updates'
import { version, builtAt } from '@/shared/lib/build'

async function request(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch('https://api.github.com/repos/' + repository + path, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
  })
  if (!response.ok) return null
  return response.json()
}

export async function checkForUpdates(signal: AbortSignal) {
  const [release, pulls] = await Promise.allSettled([
    request('/releases/latest', signal),
    request('/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100', signal),
  ])
  return {
    release: release.status === 'fulfilled' ? newRelease(release.value, version) : undefined,
    merge: pulls.status === 'fulfilled' ? latestMerge(pulls.value, builtAt) : undefined,
  }
}

export async function openChange({ pullNumber }: Notice) {
  if (isTauri()) return invoke<void>('open_update', { pullNumber: pullNumber ?? null })
  const path = pullNumber ? '/pull/' + pullNumber : '/releases/latest'
  window.open('https://github.com/' + repository + path, '_blank', 'noopener,noreferrer')
}
