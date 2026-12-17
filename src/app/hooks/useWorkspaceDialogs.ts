import { useState } from 'react'
import type { Entry, Card } from '@/entities/library/model/model'
import type { Seed } from '@/entities/library/model/study'

type Modal =
  | 'settings'
  | 'collection'
  | { type: 'add'; kind: Entry['kind']; seed?: Seed }
  | { type: 'edit' | 'detail'; id: string }

export function useWorkspaceDialogs(cards: Card[], dismiss: () => void) {
  const [modal, setModal] = useState<Modal | null>(null)
  const [mobile, setMobile] = useState(false)
  const action = typeof modal === 'object' ? modal : null
  const selected = action && 'id' in action ? cards.find((card) => card.id === action.id) : undefined

  function close() {
    setModal(null)
    dismiss()
  }
  function dialog(next: Modal) {
    setMobile(false)
    setModal(next)
  }

  return {
    modal,
    action,
    selected,
    mobile,
    setMobile,
    close,
    dialog,
    open: (card: Card) => dialog({ type: 'detail', id: card.id }),
    add: (kind: Entry['kind'], seed?: Seed) => dialog({ type: 'add', kind, seed }),
  }
}
