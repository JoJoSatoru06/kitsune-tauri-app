import { isBook } from '@/entities/library/model/textbooks'
import { Button as Action } from '@base-ui/react/button'
import { Toggle } from '@base-ui/react/toggle'
import { Progress } from '@/shared/ui/progress'
import { Select } from '@/shared/ui/select'
import { ArrowLeft, ArrowRight, Check, Headphones, RotateCcw, ListChecks, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useQuiz, type QuizProps } from '../hooks/useQuiz'
import { quizModes, prompts, decks } from '../model/quiz'
import { modes } from '@/entities/library/model/model'
import { Speak } from '@/shared/ui/Speak'
import { Button } from '@/shared/ui/button'
import './quiz.css'

export function Quiz(props: QuizProps) {
  const c = useQuiz(props)
  const filterLabel = isBook(c.deck) ? 'Урок' : c.deck === 'collection' ? 'Коллекция' : 'Отбор материала'
  const { current: q, round, mode, choice, missed } = c
  return (
    <section className="quiz">
      <header className="heading">
        <h1>Тесты</h1>
        {round && (
          <Button variant="outline" onClick={c.stop}>
            <ArrowLeft />К настройкам
          </Button>
        )}
      </header>
      {!round ? (
        <div className="quiz-setup">
          <div className="quiz-settings">
            <h2>Что проверим?</h2>
            <div className="quiz-types" role="group" aria-label="Режим теста">
              {c.modes.map((m) => (
                <Toggle key={m} pressed={mode === m} onPressedChange={() => c.change('mode', m)}>
                  <b>{quizModes[m]}</b>
                  <span>
                    {
                      {
                        meaning: '猫 → кошка',
                        reading: '猫 → ねこ',
                        reverse: 'Кошка → 猫',
                        audio: 'Голос → 猫',
                        on: '山 → サン',
                        kun: '山 → やま',
                      }[m]
                    }
                  </span>
                </Toggle>
              ))}
            </div>
            <div className="fields">
              <div className="field">
                Источник
                <Select
                  label="Источник"
                  value={c.deck}
                  onChange={(v) => c.change('deck', v)}
                  items={Object.entries(decks).map(([value, label]) => ({ value, label }))}
                />
              </div>
              {(c.filters.length > 0 || c.deck === 'collection') && (
                <div className="field">
                  {filterLabel}
                  <Select
                    label={filterLabel}
                    value={c.filter}
                    onChange={(v) => c.change('filter', v)}
                    items={
                      c.deck === 'collection'
                        ? c.filters
                        : [{ value: '', label: isBook(c.deck) ? 'Все уроки' : 'Все' }, ...c.filters]
                    }
                  />
                </div>
              )}
              {c.personal && !['on', 'kun'].includes(mode) && (
                <div className="field">
                  Карточки
                  <Select
                    label="Карточки"
                    value={c.kind}
                    onChange={(v) => c.change('kind', v)}
                    items={c.kinds.map((k) => ({ value: k, label: modes[k] }))}
                  />
                </div>
              )}
              <div className="field">
                Вопросов за раунд
                <Select
                  label="Вопросов за раунд"
                  value={String(c.count)}
                  onChange={(v) => c.change('count', v)}
                  items={['5', '10', '20'].map((value) => ({ value, label: value }))}
                />
              </div>
            </div>
          </div>
          <div className="quiz-info">
            <div className="panel-icon">
              <ListChecks />
            </div>
            <h2>
              {c.failed
                ? 'Ошибка загрузки'
                : c.loading
                  ? 'Подготовка…'
                  : 'Доступно карточек — ' + c.amount.toLocaleString('ru-RU')}
            </h2>
            {c.failed ? (
              <p>Откройте раздел заново.</p>
            ) : c.amount < 2 && !c.loading ? (
              <p>
                Нужны хотя бы две карточки с разными ответами. Измените отбор или{' '}
                <Link to="/catalog">откройте каталог</Link>.
              </p>
            ) : (
              <p>
                До {Math.min(c.count, c.amount)} вопросов. В конце можно повторить ошибки. Сроки повторения
                останутся прежними.
              </p>
            )}
            <Button size="lg" disabled={c.amount < 2} onClick={() => c.begin()}>
              Начать тест <ArrowRight />
            </Button>
            {c.error && (
              <p role="alert" className="error">
                {c.error}
              </p>
            )}
            <div className="quiz-stats">
              <span>Все тесты</span>
              <strong>
                {c.stats.correct} из {c.stats.correct + c.stats.wrong} верно
              </strong>
            </div>
          </div>
        </div>
      ) : q ? (
        <div className="study-panel quiz-round" key={round.index}>
          <div className="study-info">
            <span>
              {quizModes[mode]} · {modes[q.item.kind]}
            </span>
            <span>
              {round.index + 1} из {round.questions.length}
            </span>
          </div>
          <Progress max={round.questions.length} value={round.answers.length} label="Ответов" />
          <p>{prompts[mode]}</p>
          {mode === 'audio' ? (
            <div className="listen">
              <Headphones />
              <Speak reading={q.prompt} label="Вопрос" />
            </div>
          ) : (
            <div
              className={'hero-char' + (mode === 'reverse' || q.prompt.length > 4 ? ' phrase' : '')}
              lang={mode === 'reverse' ? 'ru' : 'ja'}
            >
              {q.prompt}
            </div>
          )}
          <div className="quiz-answers">
            {q.options.map((option) => (
              <Action
                key={option}
                disabled={!!choice}
                lang={mode === 'meaning' ? 'ru' : 'ja'}
                className={choice && option === q.correct ? 'correct' : choice === option ? 'missed' : ''}
                onClick={() => c.answer(option)}
              >
                {option}
                {choice && option === q.correct ? (
                  <Check size={18} />
                ) : choice === option ? (
                  <X size={18} />
                ) : null}
              </Action>
            ))}
          </div>
          {choice && (
            <div className="quiz-feedback" role="status">
              <div>
                <strong>{choice === q.correct ? 'Верно!' : 'Правильный ответ — ' + q.correct}</strong>
                <p>
                  <span lang="ja">
                    {q.item.text} · {q.item.reading}
                  </span>{' '}
                  {q.item.meaning} <Speak reading={q.item.reading} />
                </p>
              </div>
              <Button onClick={c.next} autoFocus>
                {round.index + 1 === round.questions.length ? 'Результат' : 'Далее'}
                <ArrowRight />
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="study-panel quiz-result">
          <div className="panel-icon">
            <Check />
          </div>
          <h2 role="status">
            Верно {round.questions.length - missed.length} из {round.questions.length}
          </h2>
          {missed.map((question) => (
            <div key={question.prompt} className="quiz-mistake">
              <strong lang="ja">{question.item.text}</strong>
              <span>
                {question.item.reading} · {question.item.meaning}
              </span>
              <Speak reading={question.item.reading} />
            </div>
          ))}
          <Button onClick={() => c.begin(!!missed.length)}>
            <RotateCcw />
            {missed.length ? 'Повторить ошибки' : 'Ещё один тест'}
          </Button>
        </div>
      )}
    </section>
  )
}
