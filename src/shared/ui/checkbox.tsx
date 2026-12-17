import { Checkbox as Primitive } from '@base-ui/react/checkbox'
import { Check } from 'lucide-react'
export function Checkbox({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <Primitive.Root
      checked={checked}
      onCheckedChange={onChange}
      className="flex size-4 items-center justify-center rounded border border-input data-checked:border-primary data-checked:bg-primary data-checked:text-white"
    >
      <Primitive.Indicator>
        <Check size={14} />
      </Primitive.Indicator>
    </Primitive.Root>
  )
}
