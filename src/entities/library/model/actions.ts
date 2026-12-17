import { createCard, entrySchema, recordAnswer, type Card, type Entry, type Library } from './model.ts'

export type LibraryStore = { library: Library; persist: (library: Library) => boolean }

export function libraryActions({ library, persist }: LibraryStore) {
  const { cards, collections } = library
  const saveCards = (next: Card[]) => persist({ ...library, cards: next })
  const update = (card: Card) => saveCards(cards.map((item) => (item.id === card.id ? card : item)))

  function saveEntry(entry: Entry, selected: Card | undefined, favorite: boolean) {
    if (selected) {
      const edited = { ...selected, ...entrySchema.parse(entry) }
      delete edited.legacyReading
      return update(edited) ? edited : undefined
    }
    const card = { ...createCard(entry), favorite }
    return saveCards([card, ...cards]) ? card : undefined
  }

  function answer(section: 'grammar' | 'quiz') {
    return (key: string, correct: boolean) =>
      persist({ ...library, [section]: recordAnswer(library[section], key, correct) })
  }

  return {
    saveEntry,
    update,
    answer,
    bookmark: (card: Card) => update({ ...card, favorite: !card.favorite }),
    remove: (card: Card) => saveCards(cards.filter((item) => item.id !== card.id)),
    createCollection: (name: string) => persist({ ...library, collections: [...collections, name] }),
    changeView: (view: Library['view']) => persist({ ...library, view }),
    recordKana: (kana: Library['kana']) => persist({ ...library, kana }),
  }
}
