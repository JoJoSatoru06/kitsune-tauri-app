import { Toggle } from '@base-ui/react/toggle'
import type { StudyItem } from '../model/study'
import { Speak } from '@/shared/ui/Speak'
import { Bookmark } from 'lucide-react'
import type { Card, Mode } from '../model/model'
import { modes, selectMode } from '../model/model'

export function Level({ card }: { card: Card }) {
  return card.level ? <span className={'level ' + card.level}>{card.level}</span> : null
}

export function BookmarkButton({ card, onClick }: { card: Card; onClick: () => void }) {
  const label = (card.favorite ? 'Убрать из избранного' : 'В избранное') + ' · ' + card.text
  return (
    <Toggle
      className="bookmark"
      aria-label={label}
      title={label}
      pressed={card.favorite}
      onPressedChange={onClick}
    >
      <Bookmark fill={card.favorite ? 'currentColor' : 'none'} />
    </Toggle>
  )
}

export function Modes({ mode, cards, select }: { mode: Mode; cards: Card[]; select: (mode: Mode) => void }) {
  return (
    <div className="modes" role="group" aria-label="Тип карточек">
      {(Object.keys(modes) as Mode[]).map((key) => (
        <Toggle key={key} pressed={key === mode} onPressedChange={() => select(key)}>
          {modes[key]} <span>{selectMode(cards, key).length}</span>
        </Toggle>
      ))}
    </div>
  )
}

export function Answer({
  card,
}: {
  card: StudyItem & Partial<Pick<Card, 'legacyReading' | 'example' | 'translation' | 'note' | 'moreExamples'>>
}) {
  return (
    <div className="answer">
      {card.legacyReading && (
        <p className="caption">На старой карточке стоит временная отметка. Уточните чтение в редакторе.</p>
      )}
      {card.meaning && <strong>{card.meaning}</strong>}
      {card.kind === 'kanji' ? (
        <div className="readings">
          <div>
            <small>Онъёми {card.on && <Speak reading={card.on} label="онъёми" />}</small>
            <span lang="ja">{card.on || '—'}</span>
          </div>
          <div>
            <small>Кунъёми {card.kun && <Speak reading={card.kun} label="кунъёми" />}</small>
            <span lang="ja">{card.kun || '—'}</span>
          </div>
        </div>
      ) : (
        <div className="reading" lang="ja">
          {card.reading} <Speak reading={card.reading} />
        </div>
      )}
      {(card.example || card.translation) && (
        <div className="example">
          <div lang="ja">
            {card.example} {card.example && <Speak reading={card.example} />}
          </div>
          <p>{card.translation}</p>
        </div>
      )}
      {card.moreExamples?.map((row, i) => (
        <div className="example" key={i}>
          <div lang="ja">
            {row.text} <Speak reading={row.text} />
          </div>
          <p>{row.meaning}</p>
        </div>
      ))}
      {card.note && <p className="note">{card.note}</p>}
    </div>
  )
}
