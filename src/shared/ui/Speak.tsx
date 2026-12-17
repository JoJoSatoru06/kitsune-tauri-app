import { Toggle } from '@base-ui/react/toggle'
import { Volume2, Square, CircleAlert } from 'lucide-react'
import { useSpeak } from '@/shared/hooks/useSpeak'

export function Speak({ reading, label }: { reading: string; label?: string }) {
  const { playing, error, text, play } = useSpeak(reading)
  const title = (playing ? 'Остановить' : 'Озвучить') + ' · ' + (label ?? reading)
  return (
    <Toggle
      type="button"
      className="speak"
      title={title}
      aria-label={title}
      pressed={playing}
      onPressedChange={play}
    >
      {error ? (
        <CircleAlert size={17} />
      ) : playing ? (
        <Square size={13} fill="currentColor" />
      ) : (
        <Volume2 size={17} />
      )}
      {error && (
        <span role="alert" className="voice-error">
          {text ? 'Проверьте японский голос в настройках системы.' : 'Укажите чтение по-японски.'}
        </span>
      )}
    </Toggle>
  )
}
