import { useState } from 'react'
import { useInterval, useWindowEvent } from '@siberiacancode/reactuse'

export function useClock() {
  const [now, setNow] = useState(Date.now)
  const refresh = () => setNow(Date.now())
  useInterval(refresh, 10_000)
  useWindowEvent('focus', refresh)
  return now
}
