import { useRef } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import type { Entry } from '@/entities/library/model/model'
import { getSense, type Seed } from '@/entities/library/model/study'
import { useReadings, useReference } from '@/entities/library/hooks/useReadings'
import { useSuggestedReadings } from './useSuggestedReadings'
import { editorHints } from '../model/hints'
import type { StringField } from '../model/form'

export function useEditorFields(
  entry: Entry,
  { setValue, clearErrors, formState }: UseFormReturn<Entry>,
  editing: boolean,
  seed?: Seed,
) {
  const { kind, text } = entry
  const data = useReadings(kind)
  const reference = useReference(kind)
  const hints = editorHints(entry, data, reference, seed)
  const readings = useSuggestedReadings(entry, hints, editing, setValue)
  const catalogMeaning = useRef(Boolean(seed?.meaning))
  const validate = Object.keys(formState.errors).length > 0

  function applyTranslation(meaning: string) {
    catalogMeaning.current = Boolean(meaning)
    setValue('meaning', meaning)
  }

  function chooseSense(id?: string) {
    setValue('senseId', id)
    setValue('part', undefined)
    if (catalogMeaning.current)
      applyTranslation(hints.sameReading.find((sense) => sense.id === id)?.meaning ?? '')
  }

  function changeSpelling(nextKind: Entry['kind'], nextText: string) {
    setValue('text', nextText)
    if (nextKind === kind && nextText.trim() === text.trim()) return
    setValue('kind', nextKind)
    setValue('senseId', undefined)
    clearErrors()
    if (editing) return
    readings.reset()
    setValue('part', undefined)
    if (catalogMeaning.current) applyTranslation('')
  }

  function change(key: StringField, value: string) {
    if (key === 'text') return changeSpelling(kind, value)
    if (key === 'meaning') catalogMeaning.current = false
    if (key === 'reading' || key === 'on' || key === 'kun') readings.markManual(key)
    if (key === 'reading') {
      setValue('senseId', undefined)
      if (catalogMeaning.current) {
        applyTranslation(getSense(reference, { text: text.trim(), reading: value })?.meaning ?? '')
        setValue('part', undefined)
      }
    }
    setValue(key, value, { shouldDirty: true, shouldValidate: validate })
  }

  return {
    ...hints,
    change,
    chooseSense,
    applyMeaning: () => applyTranslation(hints.suggestion.meaning),
    changeKind: (next: Entry['kind']) => changeSpelling(next, text),
    setPart: (part?: Entry['part']) => setValue('part', part),
  }
}
