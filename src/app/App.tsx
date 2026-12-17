import { Button as Action } from '@base-ui/react/button'
import { Navigate, Route, Routes } from 'react-router-dom'
import { X } from 'lucide-react'
import { useTheme } from './hooks/useTheme'
import { useLibrary } from '@/entities/library/hooks/useLibrary'
import { collectionLink, useWorkspace, type Store } from '@/app/hooks/useWorkspace'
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
  const { library, persist } = store
  const dictionary = (
    <Dictionary
      key={w.collection || String(w.favorite)}
      library={library}
      title={w.collection || (w.favorite ? 'Избранное' : 'Мой словарь')}
      cards={w.filtered}
      changeView={(view) => persist({ ...library, view })}
      open={w.open}
      bookmark={w.bookmark}
      add={(mode) => w.add(mode === 'word' ? 'word' : 'kanji')}
    />
  )
  return (
    <div className={'shell ' + (w.mobile ? 'mobile-open' : '')}>
      <Sidebar
        library={library}
        mobile={w.mobile}
        setMobile={w.setMobile}
        due={w.due}
        home={w.home}
        collection={w.collection}
        collectionLink={collectionLink}
        dialog={w.dialog}
      />
      <main key={w.revision}>
        <Routes>
          <Route path="/" element={dictionary} />
          <Route path="/favorites" element={dictionary} />
          <Route
            path="/collection"
            element={library.collections.includes(w.collection) ? dictionary : <Navigate replace to="/" />}
          />
          <Route path="/catalog" element={<Explore cards={library.cards} open={w.open} add={w.add} />} />
          <Route
            path="/kana"
            element={<Kana progress={library.kana} record={(kana) => persist({ ...library, kana })} />}
          />
          <Route
            path="/grammar/*"
            element={<Grammar progress={library.grammar} record={w.answer('grammar')} />}
          />
          <Route path="/quiz" element={<Quiz library={library} record={w.answer('quiz')} />} />
          <Route
            path="/practice"
            element={<Practice cards={library.cards} now={w.now} update={w.update} home={w.home} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <WorkspaceDialogs workspace={w} />
      {library.checkUpdates && <UpdateNotice />}
    </div>
  )
}
