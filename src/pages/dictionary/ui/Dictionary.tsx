import { isMac } from '@/shared/lib/platform'
import { Button as Action } from '@base-ui/react/button'
import { Toggle } from '@base-ui/react/toggle'
import { ordering } from '../model/dictionary'
import { useDictionary } from '../hooks/useDictionary'
import { parts, partNames } from '@/entities/library/model/parts'
import {
  ArrowDownWideNarrow,
  ChevronDown,
  LayoutGrid,
  List,
  Plus,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { levels, type Card, type Library, type Mode } from '@/entities/library/model/model'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { DropdownMenu } from '@/shared/ui/dropdown-menu'
import { BookmarkButton, Level, Modes } from '@/entities/library/ui/Shared'

interface DictionaryProps {
  library: Library
  title: string
  cards: Card[]
  changeView: (view: Library['view']) => void
  open: (card: Card) => void
  bookmark: (card: Card) => void
  add: (mode: Mode) => void
}

export function Dictionary({ library, title, cards, changeView, open, bookmark, add }: DictionaryProps) {
  const { options, change, input, matched, visible, clear, display } = useDictionary(cards)
  const { mode, query, filter, order, part } = options
  const search = (query: string) => change({ query })
  return (
    <>
      <header className="heading">
        <h1>{title}</h1>
        <Button className="add" size="lg" onClick={() => add(mode)}>
          <Plus />
          Добавить<span> карточку</span>
        </Button>
      </header>
      <div className="tools">
        <div className="searchbox">
          <Search />
          <Input
            ref={input}
            value={query}
            aria-label="Поиск по словарю"
            placeholder="Поиск по словарю..."
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') search('')
            }}
          />
          {query ? (
            <Action aria-label="Очистить поиск" onClick={() => search('')}>
              <X size={16} />
            </Action>
          ) : (
            <kbd>{isMac ? '⌘ K' : 'Ctrl K'}</kbd>
          )}
        </div>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            render={
              <Button
                className={'tool filter ' + (filter !== 'all' || part !== 'all' ? 'selected' : '')}
                variant="outline"
                aria-label="Фильтры"
              >
                <SlidersHorizontal />
                <span>{filter === 'all' ? 'Фильтры' : filter || 'Без уровня'}</span>
              </Button>
            }
          />
          <DropdownMenu.Content>
            <DropdownMenu.ChoiceGroup
              label="Часть речи"
              value={part}
              onValueChange={(part) => change({ part })}
            >
              <DropdownMenu.Choice value="all">Все части речи</DropdownMenu.Choice>
              {parts.map((p) => (
                <DropdownMenu.Choice key={p} value={p}>
                  {partNames[p]}
                </DropdownMenu.Choice>
              ))}
            </DropdownMenu.ChoiceGroup>
            <DropdownMenu.ChoiceGroup
              label="Уровень JLPT"
              value={filter}
              onValueChange={(filter) => change({ filter })}
            >
              <DropdownMenu.Choice value="all">Все уровни</DropdownMenu.Choice>
              {levels.map((l) => (
                <DropdownMenu.Choice key={l} value={l}>
                  {l || 'Без уровня'}
                </DropdownMenu.Choice>
              ))}
            </DropdownMenu.ChoiceGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            render={
              <Button className="tool sort" variant="outline" aria-label={'Сортировка · ' + order}>
                <ArrowDownWideNarrow />
                <span>{order}</span>
                <ChevronDown />
              </Button>
            }
          />
          <DropdownMenu.Content>
            <DropdownMenu.ChoiceGroup value={order} onValueChange={(order) => change({ order })}>
              {ordering.map((o) => (
                <DropdownMenu.Choice key={o} value={o}>
                  {o}
                </DropdownMenu.Choice>
              ))}
            </DropdownMenu.ChoiceGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>
      <div className="tabs">
        <Modes mode={mode} select={(mode) => change({ mode })} cards={matched} />
        <div className="views">
          <Toggle
            aria-label="Сетка"
            pressed={library.view === 'grid'}
            onPressedChange={() => changeView('grid')}
          >
            <LayoutGrid />
          </Toggle>
          <Toggle
            aria-label="Список"
            pressed={library.view === 'list'}
            onPressedChange={() => changeView('list')}
          >
            <List />
          </Toggle>
        </div>
      </div>
      {visible.length ? (
        <div className={'cards ' + library.view}>
          {visible.map((card) => {
            const item = display(card)
            const length = [...card.text].length
            return (
              <article className="tile" key={card.id}>
                <Action className="entry" onClick={() => open(card)} aria-label={'Открыть ' + card.text}>
                  <Level card={card} />
                  <span
                    lang="ja"
                    className={
                      'glyph ' + (length > 4 ? 'long' : length > 2 ? 'medium' : length > 1 ? 'short' : '')
                    }
                  >
                    {card.text}
                  </span>
                  {library.showReading && (
                    <span className="pronunciation" lang="ja">
                      {item.reading}
                    </span>
                  )}
                  {library.showMeaning && item.meaning && <span className="meaning">{item.meaning}</span>}
                </Action>
                <BookmarkButton card={card} onClick={() => bookmark(card)} />
              </article>
            )
          })}
        </div>
      ) : (
        <div className="empty">
          <SearchX size={32} />
          <h2>{cards.length ? 'Ничего не найдено' : 'Здесь пока нет карточек'}</h2>
          {cards.length ? (
            <Button variant="outline" onClick={clear}>
              Сбросить поиск и фильтры
            </Button>
          ) : (
            <Button variant="outline" onClick={() => add(mode)}>
              Добавить карточку
            </Button>
          )}
        </div>
      )}
    </>
  )
}
