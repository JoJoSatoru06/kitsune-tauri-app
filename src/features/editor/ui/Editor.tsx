import { Field } from '@base-ui/react/field'
import { Button as Action } from '@base-ui/react/button'
import { Toggle } from '@base-ui/react/toggle'
import { Form } from '@base-ui/react/form'
import { Select } from '@/shared/ui/select'
import { Sparkles, Plus, X } from 'lucide-react'
import { levels } from '@/entities/library/model/model'
import { parts, partNames, type Part } from '@/entities/library/model/parts'
import type { StringField } from '../model/form'
import { useEditor, type EditorProps } from '../hooks/useEditor'
import { Button } from '@/shared/ui/button'
import { DialogContent, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'

export function Editor(props: EditorProps) {
  const { library, card, close } = props
  const c = useEditor(props)
  const { entry, alternatives, error, change, suggestion } = c
  const isChar = entry.kind === 'kanji'
  function field(key: StringField, label: string, placeholder: string, limit = 150) {
    return (
      <Field.Root className="field" invalid={!!c.errors[key]}>
        <Field.Label>{label}</Field.Label>
        <Input
          {...c.register(key)}
          aria-invalid={!!c.errors[key]}
          value={entry[key]}
          placeholder={placeholder}
          autoFocus={key === 'text'}
          autoComplete="off"
          maxLength={limit}
          onChange={(e) => change(key, e.target.value)}
        />
      </Field.Root>
    )
  }
  return (
    <DialogContent aria-describedby={undefined} className="editor sm:max-w-[554px]">
      <DialogTitle>{card ? 'Изменить карточку' : 'Новая карточка'}</DialogTitle>
      <Form onSubmit={c.submit}>
        {!card && (
          <div className="switcher">
            {(['kanji', 'word'] as const).map((type) => (
              <Toggle
                type="button"
                key={type}
                pressed={type === entry.kind}
                onPressedChange={() => c.changeKind(type)}
              >
                {type === 'kanji' ? 'Кандзи' : 'Слово'}
              </Toggle>
            ))}
          </div>
        )}
        <div className="fields">
          {field('text', isChar ? 'Кандзи' : 'Слово', isChar ? '猫' : '日本語', 60)}
          {field('meaning', 'Перевод', 'Необязательно')}
        </div>
        {!card && (
          <p className="hint" aria-live="polite">
            <Sparkles size={14} />
            {c.status}
          </p>
        )}
        {suggestion.meaning && suggestion.meaning !== entry.meaning && (
          <div className="editor-sense">
            Словарь · {suggestion.meaning}
            <Action type="button" onClick={c.applyMeaning}>
              Использовать
            </Action>
          </div>
        )}
        {alternatives.length > 1 && (
          <div className="reading-options" role="group" aria-label="Варианты чтения">
            {alternatives.map((reading) => (
              <Toggle
                type="button"
                key={reading}
                lang="ja"
                pressed={entry.reading === reading}
                onPressedChange={() => change('reading', reading)}
              >
                {reading}
              </Toggle>
            ))}
          </div>
        )}
        {c.sameReading.length > 1 && (
          <div className="reading-options" role="group" aria-label="Значения чтения">
            {c.sameReading.map((s) => (
              <Toggle
                type="button"
                key={s.id}
                pressed={s.id === suggestion.senseId}
                onPressedChange={() => c.chooseSense(s.id)}
              >
                {s.meaning}
              </Toggle>
            ))}
          </div>
        )}
        {isChar ? (
          <div className="fields">
            {field('on', 'Онъёми · 音読み', 'Катакана')}
            {field('kun', 'Кунъёми · 訓読み', 'Хирагана')}
          </div>
        ) : (
          <div className="fields">
            {field('reading', 'Чтение', 'Хирагана или катакана')}
            <div className="field">
              Часть речи
              <Select
                label="Часть речи"
                value={entry.part ?? ''}
                onChange={(v) => c.setPart((v || undefined) as Part | undefined)}
                items={[
                  {
                    value: '',
                    label: suggestion.part ? partNames[suggestion.part] + ' (словарь)' : 'Не указана',
                  },
                  ...parts.map((value) => ({ value, label: partNames[value] })),
                ]}
              />
            </div>
          </div>
        )}
        <div className="fields">
          <div className="field">
            Коллекция
            <Select
              label="Коллекция"
              value={entry.collection}
              onChange={(v) => change('collection', v)}
              items={[
                { value: '', label: 'Без коллекции' },
                ...library.collections.map((value) => ({ value, label: value })),
              ]}
            />
          </div>
          <div className="field">
            Уровень JLPT
            <Select
              label="Уровень JLPT"
              value={entry.level}
              onChange={(v) => change('level', v)}
              items={[...levels].reverse().map((value) => ({ value, label: value || 'Не указан' }))}
            />
          </div>
        </div>
        {field('example', 'Пример', 'Предложение на японском', 350)}
        {field('translation', 'Перевод примера', 'Предложение по-русски', 350)}
        <div className="more-examples">
          {c.more.map((row, i) => (
            <div className="fields" key={row.id}>
              <label className="field">
                Пример {i + 2}
                <Input maxLength={350} {...c.register(`moreExamples.${i}.text`)} />
              </label>
              <label className="field">
                Перевод {i + 2}
                <Input maxLength={350} {...c.register(`moreExamples.${i}.meaning`)} />
              </label>
              <Button
                variant="ghost"
                type="button"
                size="icon"
                aria-label={'Удалить пример ' + (i + 2)}
                onClick={() => c.removeExample(i)}
              >
                <X />
              </Button>
            </div>
          ))}
          {c.more.length < 8 && (
            <Button type="button" variant="outline" onClick={c.addExample}>
              <Plus />
              Ещё пример
            </Button>
          )}
        </div>
        {field('note', 'Заметка', 'Ассоциация или подсказка', 500)}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <footer className="actions">
          <Button type="button" variant="outline" onClick={close}>
            Отмена
          </Button>
          <Button type="submit">{card ? 'Сохранить' : 'Добавить карточку'}</Button>
        </footer>
      </Form>
    </DialogContent>
  )
}
