import { Button as Action } from '@base-ui/react/button'
import { Toggle } from '@base-ui/react/toggle'
import { Progress } from '@/shared/ui/progress'
import { Select } from '@/shared/ui/select'
import { ArrowRight, Check, ListRestart, RotateCcw, X } from 'lucide-react'
import { useGrammarPractice } from '../hooks/useGrammarPractice'
import { useGrammar, type GrammarProps } from '../hooks/useGrammar'
import { lessons, parts, type Lesson } from '../model/grammar-lessons'
import { Speak } from '@/shared/ui/Speak'
import { Button } from '@/shared/ui/button'
import './grammar.css'

export function Grammar({ progress, record }: GrammarProps) {
  const { lesson, practice, nextLesson, choose, openTheory, openPractice, openNext } = useGrammar()
  const score = progress[lesson.key]
  return (
    <section className="grammar-page">
      <header className="heading">
        <h1>Грамматика</h1>
        <Select
          label="Тема грамматики"
          value={lesson.key}
          onChange={choose}
          items={lessons.map((l) => ({ value: l.key, label: l.title }))}
        />
      </header>
      <div className="tabs">
        <div className="modes" role="group" aria-label="Режим изучения">
          <Toggle pressed={!practice} onPressedChange={openTheory}>
            Теория
          </Toggle>
          <Toggle pressed={practice} onPressedChange={openPractice}>
            Практика <span>{lesson.questions.length}</span>
          </Toggle>
        </div>
        {score && (
          <span className="grammar-score" title="Все ответы по этой теме">
            <span>Всего по теме</span>
            <Check size={16} aria-label="Верно" />
            {score.correct}
            <X size={15} aria-label="Ошибок" />
            {score.wrong}
          </span>
        )}
      </div>
      <div className="grammar-layout">
        <article>
          <h2>{lesson.title}</h2>
          {practice ? (
            <Practice key={lesson.key} lesson={lesson} record={record} />
          ) : (
            <Theory lesson={lesson} openPractice={openPractice} />
          )}
          {nextLesson && (
            <Action className="grammar-next" onClick={openNext}>
              Следующая тема · {nextLesson.title} <ArrowRight size={16} />
            </Action>
          )}
        </article>
        <div className="grammar-topics" role="group" aria-label="Темы грамматики">
          <h3>Темы</h3>
          {lessons.map(({ key, title }, index) => (
            <Toggle key={key} pressed={key === lesson.key} onPressedChange={() => choose(key)}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              {title}
            </Toggle>
          ))}
        </div>
      </div>
    </section>
  )
}

function Sentence({ text, blank = false }: { text: string; blank?: boolean }) {
  const { before, answer, after } = parts(text)
  return (
    <span className="grammar-sentence" lang="ja">
      {before}
      {blank ? (
        <span lang="ru" aria-label="Пропуск" className="grammar-gap">
          …
        </span>
      ) : (
        <strong>{answer}</strong>
      )}
      {after}
    </span>
  )
}

function Theory({ lesson, openPractice }: { lesson: Lesson; openPractice: () => void }) {
  const [sentence, reading, translation] = lesson.example
  return (
    <>
      <p className="grammar-intro">{lesson.intro}</p>
      <div className="grammar-example">
        <div>
          <Sentence text={sentence} />
          <small lang="ja">{reading}</small>
          <p>{translation}</p>
        </div>
        <Speak reading={reading} label={translation} />
      </div>
      {lesson.sections.map(({ title, note, table }) => (
        <section key={title} className="grammar-section">
          <h3>{title}</h3>
          <p>{note}</p>
          {table && (
            <table className="grammar-table" aria-label={title}>
              <thead>
                <tr>
                  {table[0].map((cell) => (
                    <th key={cell} scope="col">
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.slice(1).map((row) => (
                  <tr key={row.join('')}>
                    {row.map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ))}
      <Button size="lg" onClick={openPractice}>
        К упражнениям <ArrowRight />
      </Button>
    </>
  )
}

function Practice({ lesson, record }: { lesson: Lesson; record: GrammarProps['record'] }) {
  const {
    index,
    count,
    current,
    choice,
    answered,
    correct,
    mistakes,
    prompt,
    saveError,
    answer,
    next,
    restart,
    retryMistakes,
  } = useGrammarPractice(lesson, record)

  if (!current) {
    return (
      <section className="grammar-quiz grammar-results">
        <h3 tabIndex={-1} ref={prompt}>
          Верно {count - mistakes.length} из {count}
        </h3>
        <div className="grammar-actions">
          {mistakes.length > 0 && (
            <Button onClick={retryMistakes}>
              <ListRestart />
              Повторить ошибки ({mistakes.length})
            </Button>
          )}
          <Button variant={mistakes.length ? 'outline' : 'default'} onClick={restart}>
            <RotateCcw />
            Вся тема заново
          </Button>
        </div>
        {mistakes.map(([text, task, , reason]) => (
          <div className="grammar-review" key={text}>
            <p>{task}</p>
            <Sentence text={text} />
            <p>{reason}</p>
          </div>
        ))}
      </section>
    )
  }
  const [text, task, options, reason] = current
  const solution = parts(text).answer
  return (
    <section className="grammar-quiz">
      <div className="study-info">
        <span>
          Задание {index + 1} из {count}
        </span>
        <span>Ошибок {mistakes.length}</span>
      </div>
      <Progress label="Выполнено заданий" value={index + Number(answered)} max={count} />
      <h3 tabIndex={-1} ref={prompt}>
        {task}
      </h3>
      <Sentence text={text} blank={!answered} />
      <div className="grammar-options" role="group" aria-label="Вставьте пропущенное">
        {options.map((option) => {
          const right = answered && solution === option
          const wrong = !right && option === choice
          return (
            <Action
              key={option}
              className={right ? 'right' : wrong ? 'wrong' : ''}
              disabled={answered}
              onClick={() => answer(option)}
            >
              <span lang="ja">{option}</span>
              {right && <Check size={16} aria-label="Правильный ответ" />}
              {wrong && <X size={16} aria-label="Ваш ответ" />}
            </Action>
          )
        })}
      </div>
      {saveError && <p role="alert">Ответ не сохранён. Повторите выбор.</p>}
      <div role="status" aria-atomic="true">
        {answered && (
          <div className="grammar-feedback">
            <strong className={correct ? 'right' : 'wrong'}>
              {correct ? (
                'Верно'
              ) : (
                <>
                  Верный ответ — <span lang="ja">{solution}</span>
                </>
              )}
            </strong>
            <p>{reason}</p>
          </div>
        )}
      </div>
      {answered && (
        <Button onClick={next}>
          {index + 1 === count ? 'Результаты' : 'Дальше'} <ArrowRight />
        </Button>
      )}
    </section>
  )
}
