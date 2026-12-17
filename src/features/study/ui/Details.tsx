import { useState } from 'react'
import { useStudy } from '../hooks/useStudy'
import { StudyBody } from './Study'
import { Pencil, Trash2 } from 'lucide-react'
import { nextReview, type Card } from '@/entities/library/model/model'
import { BookmarkButton, Level } from '@/entities/library/ui/Shared'
import { DialogContent, DialogTitle } from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'

interface DetailsProps {
  now: number
  card: Card
  edit: () => void
  remove: () => void
  bookmark: () => void
}
export function Details({ now, card, edit, remove, bookmark }: DetailsProps) {
  const study = useStudy(card, card)
  const [confirm, setConfirm] = useState(false)
  const isChar = card.kind === 'kanji'
  return (
    <DialogContent aria-describedby={undefined} className="details study-dialog sm:max-w-[590px]">
      <DialogTitle className="detailbar">
        {isChar ? 'Кандзи' : 'Слово'} <Level card={card} />
        <BookmarkButton card={card} onClick={bookmark} />
      </DialogTitle>
      <StudyBody state={study} />
      <div className="meta">
        {card.collection && (
          <div>
            Коллекция <span>{card.collection}</span>
          </div>
        )}
        <div>
          Повторение <span>{nextReview(card, now)}</span>
        </div>
      </div>
      {confirm ? (
        <div className="confirm">
          <p>Удалить карточку и историю её повторений?</p>
          <footer className="actions">
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Отмена
            </Button>
            <Button variant="destructive" onClick={remove}>
              Удалить
            </Button>
          </footer>
        </div>
      ) : (
        <footer className="actions study-actions">
          <Button variant="ghost" className="mr-auto text-muted-foreground" onClick={() => setConfirm(true)}>
            <Trash2 />
            Удалить
          </Button>
          <Button variant="outline" onClick={edit}>
            <Pencil />
            Изменить
          </Button>
        </footer>
      )}
    </DialogContent>
  )
}
