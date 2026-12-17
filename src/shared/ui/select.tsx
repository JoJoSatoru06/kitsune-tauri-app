import { Select as Primitive } from '@base-ui/react/select'
import { Check, ChevronDown } from 'lucide-react'

type Choice = { label: string; value: string }
interface SelectProps {
  label: string
  items: Choice[]
  value: string
  onChange: (value: string) => void
}

export function Select({ label, items, value, onChange }: SelectProps) {
  const selected = items.find((item) => item.value === value)
  return (
    <Primitive.Root
      items={items}
      value={value}
      onValueChange={(v) => {
        if (v !== null) onChange(v)
      }}
      disabled={!items.length}
    >
      <Primitive.Trigger className="select-trigger" aria-label={label}>
        <Primitive.Value className="truncate">{selected?.label ?? 'Нет вариантов'}</Primitive.Value>
        <Primitive.Icon>
          <ChevronDown size={16} />
        </Primitive.Icon>
      </Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Positioner alignItemWithTrigger={false} align="start" sideOffset={4} className="z-[70]">
          <Primitive.Popup className="max-h-(--available-height) w-(--anchor-width) min-w-40 max-w-(--available-width) overflow-y-auto rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-lg outline-none">
            <Primitive.List>
              {items.map((item) => (
                <Primitive.Item
                  key={item.value}
                  value={item.value}
                  className="relative flex min-h-9 cursor-pointer items-center rounded-lg py-1.5 pr-2 pl-8 outline-none select-none data-highlighted:bg-accent"
                >
                  <Primitive.ItemIndicator className="absolute left-2">
                    <Check size={15} />
                  </Primitive.ItemIndicator>
                  <Primitive.ItemText className="wrap-anywhere">{item.label}</Primitive.ItemText>
                </Primitive.Item>
              ))}
            </Primitive.List>
          </Primitive.Popup>
        </Primitive.Positioner>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
