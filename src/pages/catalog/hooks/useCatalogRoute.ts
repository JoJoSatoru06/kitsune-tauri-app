import { useLocation, useSearchParams } from 'react-router-dom'
import { catalogOptions, type Section } from '../model/catalog'

export function useCatalogRoute() {
  const textbooks = useLocation().pathname === '/books'
  const [params, setParams] = useSearchParams()
  function change(key: string, value: string, replace = false) {
    const next = key === 'tab' ? new URLSearchParams() : new URLSearchParams(params)
    if (key !== 'id') next.delete('id')
    if (key !== 'id' && key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace })
    if (key !== 'id' && key !== 'q') window.scrollTo(0, 0)
  }

  return {
    textbooks,
    ...catalogOptions(params, textbooks),
    selected: params.get('id'),
    page: params.get('page'),
    close: () => change('id', '', true),
    select: (tab: Section) => change('tab', tab),
    search: (value: string) => change('q', value, true),
    filter: (v: string) => change('filter', v),
    view: (text: string) => change('id', text),
    show: (page: number) => change('page', String(page)),
  }
}
