import { z } from 'zod'

export const repository = 'JoJoSatoru06/kitsune-tauri-app'
const versionPattern = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const release = z.object({
  tag_name: z.string().regex(versionPattern),
  draft: z.literal(false),
  prerelease: z.literal(false),
})
const pullRequest = z.object({
  base: z.object({ ref: z.literal('main') }),
  number: z.number().int().positive().max(4294967295),
  title: z.string(),
  merged_at: z.iso.datetime(),
})

export type Notice = { id: string; title: string; detail: string; pullNumber?: number }

export function newRelease(raw: unknown, current: string): Notice | undefined {
  const result = release.safeParse(raw)
  if (!result.success || !versionPattern.test(current)) return
  const tag = result.data.tag_name.replace(/^v/, '')
  const installed = current.replace(/^v/, '').split('.').map(Number)
  const available = tag.split('.').map(Number)
  const firstDifference = available.findIndex((value, i) => value !== installed[i])
  if (firstDifference < 0 || available[firstDifference] < installed[firstDifference]) return
  return { id: 'release-' + tag, title: 'Вышла Kitsune ' + tag, detail: 'Установленная версия · ' + current }
}

export function latestMerge(raw: unknown, builtAt: number): Notice | undefined {
  if (!Array.isArray(raw)) return
  let latest = builtAt
  let change: Notice | undefined
  for (const item of raw) {
    const result = pullRequest.safeParse(item)
    if (!result.success) continue
    const { merged_at, number, title } = result.data
    const timestamp = Date.parse(merged_at)
    if (timestamp <= latest) continue
    latest = timestamp
    change = {
      id: 'pr-' + number,
      pullNumber: number,
      title: 'В main появились изменения',
      detail: 'PR #' + number + ' · ' + title,
    }
  }
  return change
}

export function nextNotice(
  { release, merge }: { release?: Notice; merge?: Notice },
  seenRelease: string | null,
  seenMerge: string | null,
) {
  if (release && release.id !== seenRelease) return release
  if (merge && merge.id !== seenMerge) return merge
}
