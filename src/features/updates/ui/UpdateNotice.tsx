import { ArrowUpRight, Bell, X } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { useUpdates } from '../hooks/useUpdates'
import './updates.css'

export function UpdateNotice() {
  const { notice, dismiss, open, failed } = useUpdates()
  if (!notice) return null
  return (
    <section className="update-notice" aria-label="Обновление Kitsune">
      <Bell size={19} aria-hidden />
      <div>
        <div role="status">
          <strong>{notice.title}</strong>
          <p>{notice.detail}</p>
        </div>
        <Button size="sm" variant="outline" onClick={open}>
          {notice.pullNumber ? 'Посмотреть PR' : 'Открыть релиз'} <ArrowUpRight />
        </Button>
        {failed && <p role="alert">Не удалось открыть GitHub.</p>}
      </div>
      <Button size="icon-sm" variant="ghost" aria-label="Скрыть уведомление" onClick={dismiss}>
        <X />
      </Button>
    </section>
  )
}
