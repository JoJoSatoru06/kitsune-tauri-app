import { Button as Action } from '@base-ui/react/button'
import { Link, NavLink } from 'react-router-dom'
import {
  BookOpen,
  BookMarked,
  Bookmark,
  Folder,
  Languages,
  Layers,
  LibraryBig,
  Menu,
  Plus,
  Settings2,
  GraduationCap,
  ListChecks,
} from 'lucide-react'
import type { Library } from '@/entities/library/model/model'
interface SidebarProps {
  library: Library
  mobile: boolean
  setMobile: (visible: boolean) => void
  due: number
  home: () => void
  collection: string
  collectionLink: (name: string) => string
  dialog: (name: 'settings' | 'collection') => void
}

const links = [
  ['/', 'Словарь', BookOpen],
  ['/catalog', 'Каталог', LibraryBig],
  ['/books', 'Учебники', BookMarked],
  ['/kana', 'Азбуки', Languages],
  ['/grammar', 'Грамматика', GraduationCap],
  ['/quiz', 'Тесты', ListChecks],
  ['/practice', 'Повторение', Layers],
  ['/favorites', 'Избранное', Bookmark],
] as const
export function Sidebar(w: SidebarProps) {
  const hide = () => w.setMobile(false)
  return (
    <>
      <div className="mobile-header">
        <Action onClick={() => w.setMobile(true)} aria-label="Меню">
          <Menu />
        </Action>
        <img src="/kitsune.png" alt="" />
        Kitsune
      </div>
      {w.mobile && <Action className="backdrop" onClick={hide} aria-label="Закрыть меню" />}
      <aside>
        <div className="sidebar-content">
          <Action
            className="brand"
            onClick={() => {
              hide()
              w.home()
            }}
          >
            <img src="/kitsune.png" alt="" />
            Kitsune
          </Action>
          <nav aria-label="Меню">
            {links.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} onClick={hide}>
                <Icon />
                {label}
                {to === '/practice' && <span className="count">{w.due}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="collection-bar">
            Коллекции
            <Action aria-label="Новая коллекция" onClick={() => w.dialog('collection')}>
              <Plus />
            </Action>
          </div>
          <nav className="collections" aria-label="Коллекции">
            {w.library.collections.map((name, i) => (
              <Link
                key={name}
                title={name}
                to={w.collectionLink(name)}
                onClick={hide}
                aria-current={w.collection === name ? 'page' : undefined}
              >
                <Folder className={'folder f' + (i % 5)} />
                <span className="truncate">{name}</span>
                <span className="number">{w.library.cards.filter((c) => c.collection === name).length}</span>
              </Link>
            ))}
          </nav>
        </div>
        <div className="landscape" aria-hidden="true" />
        <Action className="settings" onClick={() => w.dialog('settings')}>
          <Settings2 />
          Настройки
        </Action>
      </aside>
    </>
  )
}
