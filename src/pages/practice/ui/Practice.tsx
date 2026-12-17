import { Progress } from '@/shared/ui/progress'
import { ArrowLeft, ArrowRight, BookOpen, Check, Layers } from 'lucide-react'
import { usePractice, type PracticeProps } from '../hooks/usePractice'
import { modes } from '@/entities/library/model/model'
import { Button } from '@/shared/ui/button'
import { Answer, Level, Modes } from '@/entities/library/ui/Shared'

export function Practice(props: PracticeProps) {
  const {
    mode,
    setMode,
    due,
    count,
    next,
    session,
    current,
    answer,
    choices,
    start,
    stop,
    showAnswer,
    rate,
  } = usePractice(props)
  return (
    <section className="practice">
      <header className="heading">
        <h1>Повторение</h1>
        {session && (
          <Button variant="outline" onClick={stop}>
            <ArrowLeft />К выбору
          </Button>
        )}
      </header>
      {!session ? (
        <>
          <div className="tabs">
            <Modes cards={due} mode={mode} select={setMode} />
          </div>
          <div className="study-panel">
            <div className="panel-icon">
              <Layers />
            </div>
            <h2>{count ? 'Карточек к повторению — ' + count : 'Пока нечего повторять'}</h2>
            <p>
              {count
                ? mode === 'kanji'
                  ? 'Вспомните онъёми и кунъёми каждого знака.'
                  : mode === 'word'
                    ? 'Вспомните, как читается каждое слово.'
                    : 'Вспомните чтения и значения кандзи и слов.'
                : next
                  ? 'Ближайшее повторение — ' + next
                  : 'Добавьте карточки в свой словарь.'}
            </p>
            {count > 0 ? (
              <Button size="lg" onClick={start}>
                Начать повторение <ArrowRight />
              </Button>
            ) : (
              <Button variant="outline" onClick={props.home}>
                <BookOpen />В словарь
              </Button>
            )}
          </div>
        </>
      ) : !current ? (
        <div className="study-panel">
          <div className="panel-icon">
            <Check />
          </div>
          <h2>Занятие завершено</h2>
          <p>Карточек пройдено — {session.index}. Следующее повторение назначено для каждой отдельно.</p>
          <Button onClick={stop}>К выбору карточек</Button>
        </div>
      ) : (
        <div className="study-panel exercise" key={current.id}>
          <div className="study-info">
            <span>
              {modes[current.kind]} <Level card={current} />
            </span>
            <span>
              {session.index + 1} из {session.queue.length}
            </span>
          </div>
          <Progress label="Повторено карточек" value={session.index} max={session.queue.length} />
          <div className="hero-char" lang="ja">
            {current.text}
          </div>
          {answer ? (
            <>
              <Answer card={answer} />
              <div className="grades">
                {choices.map(({ grade, interval, label }) => (
                  <Button
                    key={grade}
                    variant={grade === 'good' ? 'default' : 'outline'}
                    onClick={() => rate(grade)}
                  >
                    {label}
                    <small>{interval ? interval + ' дн.' : '10 мин.'}</small>
                  </Button>
                ))}
              </div>
            </>
          ) : (
            <Button size="lg" onClick={showAnswer}>
              Показать ответ
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
