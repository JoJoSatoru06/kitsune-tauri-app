import { useEffect, useReducer } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import type { Card } from '@/entities/library/model/model'

export const collectionLink = (name: string) => '/collection?' + new URLSearchParams({ name }).toString()

export function useWorkspaceRoute(cards: Card[]) {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [revision, resetPage] = useReducer((value: number) => value + 1, 0)
  const collection = pathname === '/collection' ? (params.get('name') ?? '') : ''
  const favorite = pathname === '/favorites'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname, collection])

  function showAdded(card: Card) {
    if (collection && card.collection !== collection) void navigate('/')
    if (pathname !== '/catalog' && pathname !== '/books') resetPage()
  }

  function reset() {
    resetPage()
    void navigate('/', { replace: true })
    window.scrollTo(0, 0)
  }

  const filtered = collection
    ? cards.filter((c) => c.collection === collection)
    : favorite
      ? cards.filter((c) => c.favorite)
      : cards
  return {
    collection,
    favorite,
    filtered,
    revision,
    showAdded,
    reset,
    home: () => void navigate('/'),
    showCollection: (name: string) => void navigate(collectionLink(name)),
  }
}
