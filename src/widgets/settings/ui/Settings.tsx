import { version } from '@/shared/lib/build'
import { Field } from '@base-ui/react/field'
import { Form } from '@base-ui/react/form'
import { Collapsible } from '@base-ui/react/collapsible'
import { Checkbox } from '@/shared/ui/checkbox'
import { useCollection } from '../hooks/useCollection'
import { Button } from '@/shared/ui/button'
import { ThemePicker } from './ThemePicker'
import { Backup } from '@/features/backup/ui/Backup'
import { DialogContent, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import sourceIcon from '@/shared/assets/original.jpg'
import type { Library } from '@/entities/library/model/model'

export function Settings({
  library,
  change,
  restore,
}: {
  library: Library
  change: (library: Library) => boolean
  restore: (library: Library) => boolean
}) {
  return (
    <DialogContent aria-describedby={undefined}>
      <DialogTitle>Настройки</DialogTitle>
      <ThemePicker value={library.theme} onChange={(theme) => change({ ...library, theme })} />
      <Backup library={library} restore={restore} />
      <h3>Вид карточек в словаре</h3>
      {(['showReading', 'showMeaning'] as const).map((key) => (
        <label className="check" key={key}>
          <Checkbox checked={library[key]} onChange={(checked) => change({ ...library, [key]: checked })} />
          {key === 'showReading' ? 'Показывать чтение' : 'Показывать перевод'}
        </label>
      ))}
      <p className="caption">Карточки и расписание повторений хранятся на этом устройстве.</p>
      <section>
        <label className="check">
          <Checkbox
            checked={library.checkUpdates}
            onChange={(checkUpdates) => change({ ...library, checkUpdates })}
          />
          Проверять обновления при запуске
        </label>
        <p className="caption">
          Проверяем релизы и слияния в main на GitHub. Карточки и статистика остаются на устройстве.
        </p>
      </section>
      <div className="about">
        <div className="studio">
          <img src={sourceIcon} alt="КИЦУНЭ — студия японского и английского языков" />
        </div>
        <div>
          <h3>О приложении</h3>
          <b>Kitsune · {version}</b>
          <p>Словарь и тренажёр японского языка. Уровни JLPT ориентировочные.</p>
        </div>
      </div>
      <Collapsible.Root className="credits">
        <Collapsible.Trigger className="disclosure">Словарные данные и лицензии</Collapsible.Trigger>
        <Collapsible.Panel>
          <p>
            Список 2 136 общеупотребительных кандзи, чтения и число черт взяты из KANJIDIC2. Написания и
            чтения слов — из JMdict, частая лексика — из JMdict-common. Стартовые карточки и разговорные
            примеры составлены для Kitsune.
          </p>
          <p>
            Японские словарные данные © Electronic Dictionary Research and Development Group, CC BY-SA 4.0.
            Использованы отдельные поля выпуска jmdict-simplified от 15.12.2026.
          </p>
          <p>
            www.edrdg.org/edrdg/licence.html
            <br />
            creativecommons.org/licenses/by-sa/4.0/
          </p>
          <p>
            Русские значения взяты из JMdict-rus и дополнены для Kitsune. На переводы действуют отдельные
            условия правообладателей. Перед распространением см. пункт 6 лицензии EDRDG.
          </p>
          <p>
            Примеры Tatoeba · CC BY 2.0 FR. Авторы и номера предложений указаны под каждым примером. Пары
            через английский могут различаться по смыслу. Адрес предложения —
            tatoeba.org/en/sentences/show/номер.
          </p>
          <p>
            Учебные модели составлены автоматически по словарным данным. Они показывают возможную конструкцию.
            Значения и примеры могут требовать уточнения.
          </p>
          <p>
            Шрифты Inter и Zen Old Mincho · SIL OFL. Компоненты shadcn/ui и Base UI · MIT. Документы включены
            в папку licenses.
          </p>
        </Collapsible.Panel>
      </Collapsible.Root>
    </DialogContent>
  )
}

export function NewCollection({ names, create }: { names: string[]; create: (name: string) => void }) {
  const { name, submit, error, isValid } = useCollection(names, create)
  return (
    <DialogContent aria-describedby={undefined}>
      <DialogTitle>Новая коллекция</DialogTitle>
      <Form onSubmit={submit}>
        <Field.Root className="field" invalid={!!error}>
          <Field.Label>Название</Field.Label>
          <Input maxLength={45} {...name} aria-invalid={!!error} placeholder="Например, Путешествия" />
        </Field.Root>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" disabled={!isValid}>
          Создать коллекцию
        </Button>
      </Form>
    </DialogContent>
  )
}
