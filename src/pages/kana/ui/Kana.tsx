import { Toggle } from '@base-ui/react/toggle'
import { Progress } from '@/shared/ui/progress'
import { Select } from '@/shared/ui/select'
import { Speak } from '@/shared/ui/Speak'
import { ArrowLeft, ArrowRight, Check, Play, RotateCcw, X } from 'lucide-react'
import { useKana, type KanaProps } from '../hooks/useKana'
import { sections, allSigns, type Alphabet } from '@/entities/library/model/kana'
import { Button } from '@/shared/ui/button'
import './kana.css'

const alphabets = { hiragana: 'Хирагана', katakana: 'Катакана' }
const particleNotes: Record<string, string> = {
  を: 'Частица を читается как «о»',
  は: 'Частица は читается как «wa»',
  へ: 'Частица へ читается как «e»',
}

export function Kana(props: KanaProps) {
  const {
    alphabet,
    setAlphabet,
    section,
    sectionIndex,
    changeSection,
    total,
    solved,
    selected,
    select,
    score,
    other,
    word,
    meaning,
    start,
    stop,
    exercise,
  } = useKana(props)
  return (
    <section className="kana-page">
      <header className="heading">
        <h1>Азбуки</h1>
        {exercise ? (
          <Button variant="outline" onClick={stop}>
            <ArrowLeft />К таблице
          </Button>
        ) : (
          <div className="kana-training">
            <Button variant="outline" onClick={() => start('group')}>
              Из группы · 10
            </Button>
            <Button onClick={() => start('alphabet')}>
              <Play />
              Вся азбука · {allSigns.length}
            </Button>
          </div>
        )}
      </header>
      {exercise ? (
        <Exercise {...exercise} />
      ) : (
        <>
          <div className="tabs">
            <div className="modes" role="group" aria-label="Азбука">
              {(Object.keys(alphabets) as Alphabet[]).map((key) => (
                <Toggle key={key} pressed={key === alphabet} onPressedChange={() => setAlphabet(key)}>
                  {alphabets[key]}
                </Toggle>
              ))}
            </div>
            <Select
              label="Группа знаков"
              value={String(sectionIndex)}
              onChange={changeSection}
              items={sections.map((s, i) => ({ value: String(i), label: s.title }))}
            />
          </div>
          <div className="kana-workspace">
            <div>
              <div className="kana-meter">
                <span>
                  Угадано {solved.size} из {total}
                </span>
                <Progress label="Угадано знаков" value={solved.size} max={total} />
              </div>
              <div className="kana-chart" role="group" aria-label={section.title}>
                {section.rows.map((row) => (
                  <div className={sectionIndex === 2 ? 'kana-row trio' : 'kana-row'} key={row[0].hiragana}>
                    {row.map((sign) => {
                      const key = sign[alphabet]
                      const correct = solved.has(sign)
                      return (
                        <Toggle
                          key={key}
                          pressed={selected === sign}
                          aria-label={key + ' ' + sign.reading + (correct ? ' · угадано' : '')}
                          onPressedChange={() => select(sign)}
                        >
                          <span lang="ja">{key}</span>
                          {sign.reading}
                          {correct && <Check size={14} aria-hidden="true" />}
                        </Toggle>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
            <section className="kana-detail" aria-label="Выбранный знак">
              <div className="kana-guide" lang="ja">
                {selected[alphabet]}
              </div>
              <div className="kana-pair">
                <strong>
                  {selected.reading} <Speak reading={selected[alphabet]} />
                </strong>
                <span>
                  {alphabets[other]} <span lang="ja">{selected[other]}</span>
                </span>
              </div>
              <div className="kana-example" aria-live="polite">
                <span lang="ja">
                  {word} <Speak reading={word} />
                </span>
                <span>{meaning}</span>
                {particleNotes[selected[alphabet]] && <small>{particleNotes[selected[alphabet]]}</small>}
              </div>
              {score && (
                <div className="kana-score">
                  Верно {score.correct} из {score.correct + score.wrong}
                </div>
              )}
              <Button variant="outline" onClick={() => start('row')}>
                Тренировать ряд
                <ArrowRight />
              </Button>
            </section>
          </div>
        </>
      )}
    </section>
  )
}

type ExerciseProps = NonNullable<ReturnType<typeof useKana>['exercise']>

function Exercise({ round, alphabet, missed, answer, next, again }: ExerciseProps) {
  const { questions, index, answers } = round
  const item = questions[index]
  if (!item) {
    return (
      <div className="study-panel kana-results">
        <div className="panel-icon">
          <Check />
        </div>
        <h2 role="status">
          Верно {questions.length - missed.length} из {questions.length}
        </h2>
        {missed.length > 0 && <p>{missed.map((s) => s[alphabet] + ' ' + s.reading).join(' · ')}</p>}
        <Button autoFocus size="lg" onClick={again}>
          <RotateCcw />
          {missed.length ? 'Повторить ошибки' : 'Ещё одна тренировка'}
        </Button>
      </div>
    )
  }
  const choice = answers[index]
  const correct = item.sign.reading
  const last = index === questions.length - 1
  return (
    <div className="study-panel exercise kana-exercise">
      <div className="study-info">
        <span>
          {alphabets[alphabet]} ·{' '}
          {round.scope === 'alphabet' ? 'Вся азбука' : round.scope === 'row' ? 'Ряд' : 'Группа'}
        </span>
        <span>
          {index + 1} из {questions.length}
        </span>
      </div>
      <Progress label="Пройдено вопросов" value={answers.length} max={questions.length} />
      <div className="hero-char" lang="ja" aria-live="polite">
        {item.sign[alphabet]}
      </div>
      <div
        className="kana-options"
        key={item.sign.hiragana}
        role="group"
        aria-label="Как записать знак латиницей?"
      >
        {item.options.map((option, i) => {
          const right = choice && correct === option
          const wrong = choice === option && correct !== option
          return (
            <Button
              key={option}
              autoFocus={i === 0}
              variant="outline"
              disabled={!!choice}
              className={right ? 'right' : wrong ? 'wrong' : ''}
              onClick={() => answer(option)}
            >
              {option}
              {right ? <Check /> : wrong ? <X /> : null}
            </Button>
          )
        })}
      </div>
      <div className="kana-feedback">
        <span role="status">
          {!choice
            ? 'Выберите запись латиницей'
            : choice === correct
              ? 'Верно!'
              : 'Правильный ответ — ' + correct}
        </span>
        {choice && (
          <Button autoFocus onClick={next}>
            {last ? 'Итоги' : 'Далее'}
            <ArrowRight />
          </Button>
        )}
      </div>
    </div>
  )
}
