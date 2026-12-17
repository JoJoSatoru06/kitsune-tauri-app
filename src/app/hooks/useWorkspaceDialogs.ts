import { useState } from 'react'
import type { Entry, Card } from '@/entities/library/model/model'
import type { Seed } from '@/entities/library/model/study'

type Modal =
  | 'settings'
  | 'collection'
  | { type: 'add'; kind: Entry['kind']; seed?: Seed }
  | { type: 'edit' | 'detail'; id: string }

export function useWorkspaceDialogs(cards: Card[], dismiss: () => void) {
  const [panel, setPanel] = useState<Modal | 'menu' | null>(null)
  const modal = panel === 'menu' ? null : panel
  const action = typeof modal === 'object' ? modal : null
  const selected = action && 'id' in action ? cards.find((card) => card.id === action.id) : undefined

  const editor =
    action?.type === 'add'
      ? { kind: action.kind, seed: action.seed }
      : action?.type === 'edit' && selected
        ? { kind: selected.kind, card: selected }
        : undefined

  function close() {
    setPanel(null)
    dismiss()
  }

  return {
    modal,
    editor,
    details: action?.type === 'detail' ? selected : undefined,
    selected,
    close,
    mobile: panel === 'menu',
    setMobile: (visible: boolean) => setPanel(visible ? 'menu' : null),
    dialog: (next: Modal) => setPanel(next),
    open: (card: Card) => setPanel({ type: 'detail', id: card.id }),
    add: (kind: Entry['kind'], seed?: Seed) => setPanel({ type: 'add', kind, seed }),
  }
}
