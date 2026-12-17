import { useEditorFields } from './useEditorFields'
import { useForm, useFieldArray, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Entry, Library, Card } from '@/entities/library/model/model'
import type { Seed } from '@/entities/library/model/study'
import { blank, editorSchema } from '../model/form'

export type EditorProps = {
  library: Library
  card?: Card
  kind: Entry['kind']
  seed?: Seed
  collection: string
  save: (entry: Entry) => void
  close: () => void
}
export type StringField = Exclude<keyof Entry, 'senseId' | 'moreExamples' | 'part' | 'kind'>
export function useEditor(props: EditorProps) {
  const { library, card, seed, kind, collection, save } = props
  const form = useForm<Entry>({
    defaultValues: { ...blank, kind, collection, ...seed, ...card },
    resolver: zodResolver(editorSchema(library.cards, card?.id)),
  })
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = form
  const { fields: more, append, remove } = useFieldArray({ control, name: 'moreExamples' })
  const entry = useWatch({ control, compute: (values: Entry) => values })
  const fields = useEditorFields(entry, props, form)
  const { suggestion } = fields
  const error =
    errors.text?.message ??
    errors.on?.message ??
    errors.reading?.message ??
    errors.moreExamples?.message ??
    errors.moreExamples?.root?.message
  const submit = handleSubmit((value) =>
    save({
      ...value,
      senseId: suggestion.senseId,
      part: value.kind === 'word' ? (value.part ?? suggestion.part) : undefined,
    }),
  )
  return {
    entry,
    ...fields,
    more,
    register,
    submit,
    error,
    errors,
    addExample: () => append({ text: '', meaning: '' }),
    removeExample: remove,
  }
}
