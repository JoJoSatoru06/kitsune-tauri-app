import { japaneseVoice } from './speech'

let stopCurrent: (() => void) | undefined

export function playSpeech(text: string, done: (failed: boolean) => void) {
  stopCurrent?.()
  const synth = window.speechSynthesis
  if (!synth || !text) {
    done(true)
    return
  }

  const utterance = new SpeechSynthesisUtterance(text)
  function stopWaiting() {
    window.clearTimeout(timer)
    synth.removeEventListener('voiceschanged', speak)
  }
  function finish(failed: boolean) {
    stopWaiting()
    utterance.onend = null
    utterance.onerror = null
    stopCurrent = undefined
    done(failed)
  }
  function speak() {
    const voice = japaneseVoice(synth.getVoices())
    if (!voice) return
    stopWaiting()
    utterance.lang = 'ja-JP'
    utterance.voice = voice
    utterance.rate = 0.85
    utterance.onend = () => finish(false)
    utterance.onerror = () => finish(true)
    try {
      synth.speak(utterance)
    } catch {
      finish(true)
    }
  }
  function stop() {
    if (stop !== stopCurrent) return
    finish(false)
    synth.cancel()
  }

  // WebView2 can populate the list asynchronously, even after the initial page load.
  stopCurrent = stop
  synth.addEventListener('voiceschanged', speak)
  const timer = window.setTimeout(() => finish(true), 2000)
  speak()
  return stop
}
