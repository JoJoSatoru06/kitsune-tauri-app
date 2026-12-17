// KANJIDIC2 uses dots for okurigana and dashes for affixes. Neither is spoken.
export function speechText(reading: string) {
  return reading
    .normalize('NFKC')
    .replace(/[.-]/g, '')
    .split(/[、,;／/\s]+/)
    .map((part) => part.replace(/[^\p{Script=Hiragana}\p{Script=Katakana}ー\p{Script=Han}]/gu, ''))
    .filter(Boolean)
    .join('、')
}

type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'localService'>

export function japaneseVoice<T extends Voice>(voices: T[]) {
  const local = voices.filter((voice) => voice.localService && /^ja([-_]|$)/i.test(voice.lang))
  return local.find((voice) => voice.name.includes('Kyoko')) ?? local[0]
}
