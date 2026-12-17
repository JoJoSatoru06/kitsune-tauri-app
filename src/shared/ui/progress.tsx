import { Progress as Primitive } from '@base-ui/react/progress'
export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <Primitive.Root className="progress-meter" aria-label={label} value={value} max={max}>
      <Primitive.Track className="h-full w-full">
        <Primitive.Indicator className="h-full bg-primary transition-[width]" />
      </Primitive.Track>
    </Primitive.Root>
  )
}
