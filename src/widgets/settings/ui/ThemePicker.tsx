import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { Monitor, Moon, Sun } from 'lucide-react'
import type { Library } from '@/entities/library/model/model'
import './theme.css'

const themes = [
  { value: 'light', title: 'Светлая', Icon: Sun },
  { value: 'dark', title: 'Тёмная', Icon: Moon },
  { value: 'system', title: 'Системная', Icon: Monitor },
] as const

type Theme = Library['theme']
type Props = { value: Theme; onChange: (value: Theme) => void }

export function ThemePicker({ value, onChange }: Props) {
  return (
    <section>
      <h3 id="theme-title">Тема оформления</h3>
      <RadioGroup<Theme>
        className="theme-picker"
        value={value}
        onValueChange={onChange}
        aria-labelledby="theme-title"
      >
        {themes.map(({ value, title, Icon }) => (
          <Radio.Root className="theme-option" key={value} value={value}>
            <Icon size={18} aria-hidden />
            {title}
          </Radio.Root>
        ))}
      </RadioGroup>
    </section>
  )
}
