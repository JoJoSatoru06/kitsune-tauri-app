import { useEffect, useRef, useState } from 'react'
import { playSpeech } from '@/shared/lib/playSpeech'
import { speechText } from '@/shared/lib/speech'

export function useSpeak(reading: string) {
  const [status, setStatus] = useState<'idle' | 'playing' | 'error'>('idle')
  const stop = useRef<() => void>(undefined)
  const text = speechText(reading)

  useEffect(() => () => stop.current?.(), [text])

  function play() {
    if (status === 'playing') return stop.current?.()
    setStatus('playing')
    stop.current = playSpeech(text, (failed) => setStatus(failed ? 'error' : 'idle'))
  }
  return { playing: status === 'playing', error: status === 'error', text, play }
}
