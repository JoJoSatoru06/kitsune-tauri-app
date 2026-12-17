import { useEffect, useRef } from 'react'
import type { UseFormSetValue } from 'react-hook-form'
import type { Entry } from '@/entities/library/model/model'

type Readings = Pick<Entry, 'on' | 'kun' | 'reading'>

// A late dictionary response must preserve each manually entered reading, including an empty field.
export function useSuggestedReadings(
  { kind, text }: Entry,
  { on, kun, reading }: Readings,
  editing: boolean,
  setValue: UseFormSetValue<Entry>,
) {
  const manual = useRef(new Set<keyof Readings>())
  const spelling = text.trim()

  useEffect(() => {
    if (editing) return
    if (!manual.current.has('on')) setValue('on', on)
    if (!manual.current.has('kun')) setValue('kun', kun)
    if (!manual.current.has('reading')) setValue('reading', reading)
  }, [spelling, kind, editing, reading, on, kun, setValue])

  return {
    markManual: (field: keyof Readings) => manual.current.add(field),
    reset: () => manual.current.clear(),
  }
}
