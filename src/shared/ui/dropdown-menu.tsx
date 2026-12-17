import { Menu } from '@base-ui/react/menu'
import { Check } from 'lucide-react'

function Content({ children }: { children: React.ReactNode }) {
  return (
    <Menu.Portal>
      <Menu.Positioner align="end" sideOffset={5} className="z-50">
        <Menu.Popup
          data-slot="dropdown-menu-content"
          className="max-h-(--available-height) min-w-44 overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-md outline-none"
        >
          {children}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  )
}
function ChoiceGroup({
  label,
  children,
  value,
  onValueChange,
}: {
  label?: string
  children: React.ReactNode
  value: string
  onValueChange: (value: string) => void
}) {
  return (
    <Menu.Group>
      {label && (
        <Menu.GroupLabel className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          {label}
        </Menu.GroupLabel>
      )}
      <Menu.RadioGroup value={value} onValueChange={onValueChange}>
        {children}
      </Menu.RadioGroup>
    </Menu.Group>
  )
}
function Choice({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <Menu.RadioItem
      value={value}
      closeOnClick
      data-slot="dropdown-menu-radio-item"
      className="relative flex cursor-default items-center rounded-md py-1.5 pr-2 pl-8 text-sm outline-none select-none data-highlighted:bg-accent"
    >
      <Menu.RadioItemIndicator className="absolute left-2">
        <Check size={14} />
      </Menu.RadioItemIndicator>
      {children}
    </Menu.RadioItem>
  )
}
export const DropdownMenu = { Root: Menu.Root, Trigger: Menu.Trigger, Content, ChoiceGroup, Choice }
