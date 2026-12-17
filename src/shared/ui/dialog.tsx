import { Dialog as Primitive } from '@base-ui/react/dialog'
import { XIcon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

export const Dialog = Primitive.Root

export function DialogTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return (
    <Primitive.Title
      data-slot="dialog-title"
      className={cn('text-lg leading-none font-semibold', className)}
      {...props}
    />
  )
}

export function DialogContent({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <Primitive.Portal>
      <Primitive.Backdrop
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0"
      />
      <Primitive.Popup
        data-slot="dialog-content"
        className={cn(
          'fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border bg-background p-6 shadow-lg outline-none sm:max-w-lg',
          className,
        )}
        {...props}
      >
        {children}
        <Primitive.Close
          data-slot="dialog-close"
          className="absolute top-4 right-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <XIcon size={17} />
          <span className="sr-only">Закрыть</span>
        </Primitive.Close>
      </Primitive.Popup>
    </Primitive.Portal>
  )
}
