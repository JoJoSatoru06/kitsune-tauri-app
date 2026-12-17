import { z } from 'zod'
import {
  cleanEntry,
  entrySchema,
  entryError,
  type Card,
  type Entry,
} from '../../../entities/library/model/model.ts'

// While editing a kanji there is no separate reading control. Derive it only after validation.
export function editorSchema(cards: Card[], id?: string) {
  return entrySchema
    .extend({
      text: z.string().trim(),
      reading: z.string().trim(),
      moreExamples: z
        .array(z.object({ text: z.string().trim(), meaning: z.string().trim() }))
        .max(8)
        .optional(),
    })
    .transform((draft, ctx) => {
      const error = entryError(draft, cards, id)
      if (error) {
        ctx.addIssue({ code: 'custom', path: [error.field], message: error.message })
        return z.NEVER
      }
      return cleanEntry({ ...draft, part: draft.kind === 'word' ? draft.part : undefined })
    })
}
export const blank: Entry = {
  kind: 'kanji',
  text: '',
  meaning: '',
  on: '',
  kun: '',
  reading: '',
  level: '',
  example: '',
  translation: '',
  note: '',
  collection: '',
  moreExamples: [],
}

export type StringField = Exclude<keyof Entry, 'senseId' | 'moreExamples' | 'part' | 'kind'>
