import { useEffect, useRef } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import type { Entry } from '@/entities/library/model/model'
import { getSense } from '@/entities/library/model/study'
import { useReadings, useReference } from '@/entities/library/hooks/useReadings'
import type { StringField, EditorProps } from './useEditor'
import { editorHints } from '../model/hints'

export function useEditorFields(
  entry: Entry,
  { card, seed, kind }: EditorProps,
  { setValue, clearErrors, formState }: UseFormReturn<Entry>,
) {
  const { errors } = formState
  const word = entry.kind === 'word'
  const text = entry.text.trim()
  const data = useReadings(entry.kind)
  const reference = useReference(word, !word)
  const hints = editorHints(entry, data, reference, entry.kind === kind ? seed : undefined)
  const { on, kun, reading, suggestion, sameReading } = hints

  const manuallyEntered = useRef(new Set<string>())
  const usingCatalogMeaning = useRef(Boolean(seed?.meaning))

  useEffect(() => {
    if (card) return
    for (const [key, value] of [
      ['on', on],
      ['kun', kun],
      ['reading', reading],
    ] as const) {
      if (!manuallyEntered.current.has(key)) setValue(key, value)
    }
  }, [text, entry.kind, card, reading, on, kun, setValue])

  function applyMeaning(meaning: string) {
    usingCatalogMeaning.current = Boolean(meaning)
    setValue('meaning', meaning)
  }

  function chooseSense(id?: string) {
    setValue('senseId', id)
    setValue('part', undefined)
    if (usingCatalogMeaning.current) applyMeaning(sameReading.find((sense) => sense.id === id)?.meaning ?? '')
  }

  function changeSpelling(nextKind: Entry['kind'], nextText: string) {
    if (nextKind === entry.kind && nextText.trim() === text) {
      setValue('text', nextText)
      return
    }
    if (!card) {
      manuallyEntered.current.clear()
      if (usingCatalogMeaning.current) applyMeaning('')
      setValue('part', undefined)
      setValue('on', '')
      setValue('kun', '')
      setValue('reading', '')
    }
    setValue('senseId', undefined)
    setValue('kind', nextKind)
    setValue('text', nextText)
    clearErrors()
  }
  function change(key: StringField, value: string) {
    if (key === 'text') return changeSpelling(entry.kind, value)
    if (key === 'meaning') usingCatalogMeaning.current = false
    if (key === 'reading') {
      setValue('senseId', undefined)
      if (usingCatalogMeaning.current) {
        applyMeaning(getSense(reference, { text, reading: value })?.meaning ?? '')
        setValue('part', undefined)
      }
    }
    manuallyEntered.current.add(key)
    setValue(key, value, { shouldDirty: true, shouldValidate: Object.keys(errors).length > 0 })
  }
  return {
    change,
    suggestion,
    sameReading,
    chooseSense,
    alternatives: hints.alternatives,
    status: hints.status,
    pick: (value: string) => change('reading', value),
    applyMeaning: () => applyMeaning(suggestion.meaning),
    changeKind: (next: Entry['kind']) => changeSpelling(next, entry.text),
    setPart: (part?: Entry['part']) => setValue('part', part),
  }
}
