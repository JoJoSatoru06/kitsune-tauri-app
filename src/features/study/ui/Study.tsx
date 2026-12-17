import { Toggle } from '@base-ui/react/toggle'
import { Collapsible } from '@base-ui/react/collapsible'
import { BookOpen, Plus } from 'lucide-react'
import { partNames } from '@/entities/library/model/parts'
import { type Example, type Seed, type Target } from '@/entities/library/model/study'
import { useStudy, type StudyState } from '../hooks/useStudy'
import { Answer } from '@/entities/library/ui/Shared'
import { Speak } from '@/shared/ui/Speak'
import { VerbForms } from '@/entities/library/ui/VerbForms'
import { Button } from '@/shared/ui/button'
import { DialogContent, DialogTitle } from '@/shared/ui/dialog'
import './study.css'

function Sample({ sample: s }: { sample: Example }) {
  return (
    <li>
      <div>
        <span lang="ja">{s.text}</span> <Speak reading={s.reading || s.text} label={s.text} />
      </div>
      {s.reading && (
        <span className="sample-reading" lang="ja">
          {s.reading}
        </span>
      )}
      <p>{s.meaning}</p>
      {s.ref ? (
        <small>
          Tatoeba · {s.ref[1]} #{s.ref[0]} · {s.ref[3]} #{s.ref[2]}{' '}
          {s.ref[4] ? ' · общая английская фраза #' + s.ref[4] : ''}
        </small>
      ) : (
        <small>{s.model ? 'Учебная модель' : s.authored ? 'Пример Kitsune' : 'Словарное сочетание'}</small>
      )}
    </li>
  )
}

export function StudyBody({ state: s }: { state: StudyState }) {
  const { item, current, personal, reference } = s
  const selectedPersonal = personal && s.selected === undefined
  const parts = selectedPersonal && personal.part ? [personal.part] : (current?.parts ?? [])
  const isWord = item.kind === 'word'
  return (
    <>
      <div className={'hero-char' + (item.text.length > 4 ? ' phrase' : '')} lang="ja">
        {item.text}
      </div>
      {!!parts.length && (
        <div className="word-tags">
          {parts.map((part) => (
            <span key={part}>{partNames[part]}</span>
          ))}
        </div>
      )}
      {current?.spelling && (
        <p className="caption text-center">
          Вариант с кандзи · <span lang="ja">{current.spelling}</span>
        </p>
      )}
      {s.variants.length > 1 && (
        <div className="sense-options" role="group" aria-label="Значение и чтение">
          {personal && (
            <Toggle pressed={!!selectedPersonal} onPressedChange={() => s.select(undefined)}>
              Моя карточка
            </Toggle>
          )}
          {s.variants.map((v, i) => (
            <Toggle key={i} pressed={!selectedPersonal && v === current} onPressedChange={() => s.select(i)}>
              <span lang="ja">{v.reading}</span> · {v.meaning}
            </Toggle>
          ))}
        </div>
      )}
      <Answer card={item} />
      {selectedPersonal &&
        !isWord &&
        ((reference.on && reference.on !== item.on) || (reference.kun && reference.kun !== item.kun)) && (
          <Collapsible.Root className="reference-readings">
            <Collapsible.Trigger className="disclosure">Все словарные чтения</Collapsible.Trigger>
            <Collapsible.Panel>
              <Answer card={{ ...reference, meaning: '' }} />
            </Collapsible.Panel>
          </Collapsible.Root>
        )}
      {selectedPersonal &&
        personal.meaning &&
        reference.meaning &&
        reference.meaning.toLowerCase() !== personal.meaning.toLowerCase() && (
          <p className="caption text-center">В словаре · {reference.meaning}</p>
        )}
      {isWord && current?.group && (
        <VerbForms text={item.text} reading={current.reading} group={current.group} />
      )}
      {s.samples.length > 0 && (
        <section className="samples">
          <h3>{isWord ? 'Примеры употребления' : 'Слова с этим кандзи'}</h3>
          <ul>
            {s.samples.map((sample) => (
              <Sample key={sample.text} sample={sample} />
            ))}
          </ul>
        </section>
      )}
      {s.failed && <p className="error">Не удалось загрузить примеры.</p>}
      {s.loading && (
        <p className="caption" role="status">
          Загружаю примеры…
        </p>
      )}
      {!!s.chars.length && (
        <div className="breakdown">
          <small>Кандзи в слове</small>
          {s.chars.map((ch) => (
            <div key={ch.text}>
              <b lang="ja">{ch.text}</b>
              <span>
                {ch.meaning} <span lang="ja">{ch.reading}</span>
              </span>
            </div>
          ))}
        </div>
      )}
      <p className="study-source">
        {isWord
          ? current?.textbook
            ? 'Minna no Nihongo I · перевод Kitsune'
            : current?.id
              ? 'JMdict · № ' + current.id + (current.authored ? ' · перевод Kitsune' : ' · русский раздел')
              : current
                ? 'Разговорная подборка Kitsune'
                : 'Личная запись'
          : s.strokes
            ? 'KANJIDIC2 · ' + s.strokes + ' черт' + (reference.meaning ? ' · перевод Kitsune' : '')
            : 'Личная запись'}
      </p>
    </>
  )
}

type LookupProps = { target: Target; owned: boolean; choose: (seed: Seed) => void }
export function LookupDialog({ target, owned, choose }: LookupProps) {
  const state = useStudy(target)
  return (
    <DialogContent aria-describedby={undefined} className="study-dialog sm:max-w-[590px]">
      <DialogTitle>{target.kind === 'kanji' ? 'Кандзи' : 'Слово и чтение'}</DialogTitle>
      <StudyBody state={state} />
      <footer className="actions study-actions">
        <Button onClick={() => choose(state.item)}>
          {owned ? (
            <>
              <BookOpen />
              Открыть в словаре
            </>
          ) : (
            <>
              <Plus />
              Добавить с переводом
            </>
          )}
        </Button>
      </footer>
    </DialogContent>
  )
}
