import { dueCards, type Card, type Entry, type Library } from '@/entities/library/model/model'
import { libraryActions, type LibraryStore } from '@/entities/library/model/actions'
import { useClock } from '@/shared/hooks/useClock'
import { useWorkspaceDialogs } from './useWorkspaceDialogs'
import { useWorkspaceRoute } from './useWorkspaceRoute'

export type Store = LibraryStore & { dismiss: () => void }

export function useWorkspace(store: Store) {
  const { library, persist, dismiss } = store
  const now = useClock()
  const route = useWorkspaceRoute(library.cards)
  const dialogs = useWorkspaceDialogs(library.cards, dismiss)
  const actions = libraryActions(store)

  function save(entry: Entry) {
    const card = actions.saveEntry(entry, dialogs.selected, route.favorite)
    if (!card) return
    if (!dialogs.selected) route.showAdded(card)
    dialogs.open(card)
  }

  function create(name: string) {
    if (!actions.createCollection(name)) return
    dialogs.close()
    route.showCollection(name)
  }

  function restore(next: Library) {
    if (!persist(next)) return false
    route.reset()
    return true
  }

  function remove(card: Card) {
    if (actions.remove(card)) dialogs.close()
  }

  return {
    library,
    persist,
    now,
    due: dueCards(library.cards, 'all', now).length,
    route,
    dialogs,
    actions,
    save,
    create,
    restore,
    remove,
  }
}

export type Workspace = ReturnType<typeof useWorkspace>
