import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  createCard,
  recordAnswer,
  dueCards,
  type Card,
  type Entry,
  type Library,
} from '@/entities/library/model/model'
import { useWorkspaceDialogs } from './useWorkspaceDialogs'
import { useClock } from '@/entities/library/hooks/useLibrary'

export type Store = { library: Library; persist: (library: Library) => boolean; dismiss: () => void }
export const collectionLink = (name: string) => '/collection?' + new URLSearchParams({ name }).toString()
export function useWorkspace({ library, persist, dismiss }: Store) {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const dialogs = useWorkspaceDialogs(library.cards, dismiss)
  const { close, selected, open } = dialogs
  const [revision, bump] = useState(0)
  const now = useClock()
  const all = library.cards
  const collection = pathname === '/collection' ? (params.get('name') ?? '') : ''
  const favorite = pathname === '/favorites'
  const filtered = collection
    ? all.filter((c) => c.collection === collection)
    : favorite
      ? all.filter((c) => c.favorite)
      : all

  const update = (card: Card) => persist({ ...library, cards: all.map((c) => (c.id === card.id ? card : c)) })
  const bookmark = (card: Card) => update({ ...card, favorite: !card.favorite })
  function remove(card: Card) {
    if (persist({ ...library, cards: all.filter((c) => c.id !== card.id) })) close()
  }
  function save(entry: Entry) {
    if (selected) {
      const edited = { ...selected, ...entry }
      delete edited.legacyReading
      if (update(edited)) open(edited)
      return
    }
    const card = { ...createCard(entry), favorite }
    if (persist({ ...library, cards: [card, ...all] })) {
      if (collection && entry.collection !== collection) void navigate('/')
      if (pathname !== '/catalog') bump((n) => n + 1)
      open(card)
    }
  }
  function restore(next: Library) {
    if (!persist(next)) return false
    bump((n) => n + 1)
    void navigate('/', { replace: true })
    window.scrollTo(0, 0)
    return true
  }
  function create(name: string) {
    if (persist({ ...library, collections: [...library.collections, name] })) {
      close()
      void navigate(collectionLink(name))
    }
  }
  function answer(section: 'grammar' | 'quiz') {
    return (key: string, correct: boolean) =>
      persist({ ...library, [section]: recordAnswer(library[section], key, correct) })
  }
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname, collection])
  return {
    library,
    persist,
    collection,
    favorite,
    filtered,
    now,
    due: dueCards(all, 'all', now).length,
    revision,
    ...dialogs,
    save,
    update,
    bookmark,
    remove,
    create,
    restore,
    answer,
    home: () => void navigate('/'),
  }
}
export type Workspace = ReturnType<typeof useWorkspace>
