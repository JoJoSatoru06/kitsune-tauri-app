import { Button as Action } from '@base-ui/react/button'
import { Navigate, Route, Routes } from 'react-router-dom'
import { X } from 'lucide-react'
import { useTheme } from './hooks/useTheme'
import { useLibrary } from '@/entities/library/hooks/useLibrary'
import { collectionLink } from './hooks/useWorkspaceRoute'
import { useWorkspace, type Store } from '@/app/hooks/useWorkspace'
import { Button } from '@/shared/ui/button'
import { UpdateNotice } from '@/features/updates/ui/UpdateNotice'
import { Backup } from '@/features/backup/ui/Backup'
import { Sidebar } from '@/widgets/sidebar/ui/Sidebar'
import { WorkspaceDialogs } from '@/app/ui/WorkspaceDialogs'
import { Dictionary } from '@/pages/dictionary/ui/Dictionary'
import { Explore } from '@/pages/catalog/ui/Explore'
import { Kana } from '@/pages/kana/ui/Kana'
import { Grammar } from '@/pages/grammar/ui/Grammar'
import { Quiz } from '@/pages/quiz/ui/Quiz'
import { Practice } from '@/pages/practice/ui/Practice'

export default function App() {
  const store = useLibrary()
  useTheme(store.library?.theme ?? 'system')
  if (!store.library)
    return (
      <div className="empty recovery">
        <h2>Не удалось открыть словарь</h2>
        <p>Проверьте доступ к локальному хранилищу и версию приложения. Данные не перезаписаны.</p>
        {store.raw !== null && <Backup library={store.raw} restore={store.persist} />}
        {store.error && (
          <p className="error" role="alert">
            {store.error}
          </p>
        )}
        <Button onClick={store.reload}>Попробовать снова</Button>
      </div>
    )
  return (
    <>
      <Workspace library={store.library} persist={store.persist} dismiss={store.dismiss} />
      {store.error && (
        <div role="alert" className="storage-error">
          {store.error}
          <Action aria-label="Закрыть" onClick={store.dismiss}>
            <X />
          </Action>
        </div>
      )}
    </>
  )
}
function Workspace(store: Store) {
  const w = useWorkspace(store)
  const { library, dialogs, actions, route } = w
  const catalog = <Explore cards={library.cards} open={dialogs.open} add={dialogs.add} />
  const dictionary = (
    <Dictionary
      key={route.collection || String(route.favorite)}
      library={library}
      title={route.collection || (route.favorite ? 'Избранное' : 'Мой словарь')}
      cards={route.filtered}
      changeView={actions.changeView}
      open={dialogs.open}
      bookmark={actions.bookmark}
      add={(mode) => dialogs.add(mode === 'word' ? 'word' : 'kanji')}
    />
  )
  return (
    <div className={'shell ' + (dialogs.mobile ? 'mobile-open' : '')}>
      <Sidebar
        library={library}
        mobile={dialogs.mobile}
        setMobile={dialogs.setMobile}
        due={w.due}
        home={route.home}
        collection={route.collection}
        collectionLink={collectionLink}
        dialog={dialogs.dialog}
      />
      <main key={route.revision}>
        <Routes>
          <Route path="/" element={dictionary} />
          <Route path="/favorites" element={dictionary} />
          <Route
            path="/collection"
            element={
              library.collections.includes(route.collection) ? dictionary : <Navigate replace to="/" />
            }
          />
          <Route path="/catalog" element={catalog} />
          <Route path="/books" element={catalog} />
          <Route path="/kana" element={<Kana progress={library.kana} record={actions.recordKana} />} />
          <Route
            path="/grammar/*"
            element={<Grammar progress={library.grammar} record={actions.answer('grammar')} />}
          />
          <Route path="/quiz" element={<Quiz library={library} record={actions.answer('quiz')} />} />
          <Route
            path="/practice"
            element={<Practice cards={library.cards} now={w.now} update={actions.update} home={route.home} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <WorkspaceDialogs workspace={w} />
      {library.checkUpdates && <UpdateNotice />}
    </div>
  )
}
