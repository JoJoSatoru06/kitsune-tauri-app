import { Button as Action } from '@base-ui/react/button'
import { Toggle } from '@base-ui/react/toggle'
import { Select } from '@/shared/ui/select'
import { Check, ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react'
import { sections } from '../model/catalog'
import { useCatalog, type CatalogProps } from '../hooks/useCatalog'
import { partNames, type Part } from '@/entities/library/model/parts'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Dialog } from '@/shared/ui/dialog'
import { LookupDialog } from '@/features/study/ui/Study'
import { Speak } from '@/shared/ui/Speak'
import './explore.css'

export function Explore(props: CatalogProps) {
  const c = useCatalog(props)
  return (
    <section className="explore">
      <header className="heading">
        <h1>Каталог</h1>
      </header>
      <p className="catalog-intro">
        Откройте запись для разбора и примеров. Добавьте в словарь то, что хотите повторять.
      </p>
      <div className="tabs">
        <div className="modes" role="group" aria-label="Раздел каталога">
          {(Object.keys(sections) as (keyof typeof sections)[]).map((key) => (
            <Toggle key={key} pressed={key === c.section} onPressedChange={() => c.select(key)}>
              {sections[key]}
              {c.count[key] && <span>{c.count[key].toLocaleString('ru-RU')}</span>}
            </Toggle>
          ))}
        </div>
      </div>
      <div className="tools">
        <div className="searchbox">
          <Search />
          <Input
            value={c.query}
            aria-label="Поиск по каталогу"
            placeholder="Написание, чтение или перевод"
            onChange={(e) => c.search(e.target.value)}
          />
          {c.query && (
            <Action aria-label="Очистить поиск" onClick={() => c.search('')}>
              <X size={16} />
            </Action>
          )}
        </div>
        <Select
          label={c.section === 'word' ? 'Часть речи' : c.section === 'kanji' ? 'Класс' : 'Тема'}
          value={c.topic}
          onChange={c.filter}
          items={[
            {
              value: '',
              label:
                c.section === 'word' ? 'Все части речи' : c.section === 'talk' ? 'Все темы' : 'Все классы',
            },
            ...c.filterSet.map((t) => ({ value: t, label: c.section === 'word' ? partNames[t as Part] : t })),
          ]}
        />
      </div>
      {c.failed ? (
        <p className="empty" role="alert">
          Справочник недоступен. Откройте каталог заново.
        </p>
      ) : c.loading ? (
        <p className="empty" role="status">
          Загружаю словарь…
        </p>
      ) : !c.total ? (
        <div className="empty">
          <h2>Ничего не найдено</h2>
          <Button variant="outline" onClick={() => c.select(c.section)}>
            Сбросить фильтры
          </Button>
        </div>
      ) : (
        <>
          <div className="pager">
            <span>
              {c.start + 1}–{c.end} из {c.total.toLocaleString('ru-RU')}
            </span>
            <Button
              size="icon"
              variant="outline"
              aria-label="Предыдущая страница"
              disabled={!c.page}
              onClick={() => c.show(c.page - 1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label="Следующая страница"
              disabled={c.end === c.total}
              onClick={() => c.show(c.page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="catalog-items">
            {c.rows.map(({ item, detail }) => {
              const { text, reading, meaning } = item
              const owned = c.existing(item)
              const label = (owned ? 'Открыть в словаре · ' : 'Добавить в словарь · ') + text
              return (
                <article key={c.section + text}>
                  <Action
                    className="catalog-name"
                    onClick={() => c.view(text)}
                    aria-label={'Изучить ' + text}
                  >
                    <small>{detail}</small>
                    <strong lang="ja">{text}</strong>
                    {item.kind === 'kanji' ? (
                      <span lang="ja">{[item.on, item.kun].filter(Boolean).join(' · ')}</span>
                    ) : (
                      reading !== text && <span lang="ja">{reading}</span>
                    )}
                    <b>{meaning}</b>
                  </Action>
                  <Speak
                    reading={item.kind === 'kanji' ? [item.on, item.kun].filter(Boolean).join('、') : reading}
                    label={text}
                  />
                  <Action
                    className={'catalog-add' + (owned ? ' owned' : '')}
                    title={label}
                    aria-label={label}
                    onClick={() => c.choose(item)}
                  >
                    {owned ? <Check size={17} /> : <Plus size={18} />}
                  </Action>
                </article>
              )
            })}
          </div>
        </>
      )}
      <Dialog
        open={!!c.entry}
        onOpenChange={(visible) => {
          if (!visible) c.close()
        }}
      >
        {c.entry && (
          <LookupDialog
            target={c.entry}
            owned={!!c.existing(c.entry)}
            choose={(seed) => c.choose(c.entry!, seed)}
          />
        )}
      </Dialog>
    </section>
  )
}
