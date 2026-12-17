import { Collapsible } from '@base-ui/react/collapsible'
import { ChevronDown } from 'lucide-react'
import { conjugate, type Conjugation } from '../model/grammar'
const rows = [
  ['Непрошедшее', 'plain', 'polite'],
  ['Отрицание', 'negative', 'politeNegative'],
  ['Прошедшее', 'past', 'politePast'],
  ['Отрицание в прошлом', 'negativePast', 'politeNegativePast'],
] as const

function FormCell({ forms, field }: { forms: Conjugation; field: keyof Conjugation['kana'] }) {
  return (
    <td colSpan={field === 'te' ? 2 : 1} lang="ja">
      {forms[field]}
      {forms.kana[field] !== forms[field] && <small>{forms.kana[field]}</small>}
    </td>
  )
}

export function VerbForms({ text, reading, group }: { text: string; reading: string; group: string }) {
  const forms = conjugate(text, reading, group)
  if (!forms) return null
  return (
    <Collapsible.Root className="grammar-forms">
      <Collapsible.Trigger className="disclosure">
        Формы · {forms.label} <ChevronDown size={16} />
      </Collapsible.Trigger>
      <Collapsible.Panel>
        <table className="grammar-table" aria-label={'Формы слова ' + text}>
          <thead>
            <tr>
              <th scope="col">Форма</th>
              <th scope="col">Простая</th>
              <th scope="col">Вежливая</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, plain, polite]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <FormCell forms={forms} field={plain} />
                <FormCell forms={forms} field={polite} />
              </tr>
            ))}
            <tr>
              <th scope="row">{forms.kind === 'verb' ? 'Форма て' : 'Связующая'}</th>
              <FormCell forms={forms} field="te" />
            </tr>
          </tbody>
        </table>
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
