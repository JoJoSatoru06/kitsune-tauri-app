import { Download, Upload, Undo2 } from 'lucide-react'
import { useBackup, type BackupProps } from '../hooks/useBackup'
import { Button } from '@/shared/ui/button'

export function Backup(props: BackupProps) {
  const {
    input,
    recovering,
    busy,
    message,
    error,
    progress,
    current,
    preview,
    canUndo,
    save,
    openFile,
    readFile,
    confirm,
    cancel,
    undo,
  } = useBackup(props)
  return (
    <section className="backup">
      <h3>Резервная копия</h3>
      <p className="caption">
        {recovering
          ? 'Можно выгрузить исходные данные для диагностики и восстановить словарь из исправной копии.'
          : `В JSON сохранятся все карточки, коллекции, избранное, настройки и прогресс занятий. ${progress}`}
      </p>
      <input
        hidden
        ref={input}
        type="file"
        accept=".json,application/json"
        aria-label="Выберите копию Kitsune"
        onChange={readFile}
      />
      <div className="transfer-actions">
        <Button variant="outline" disabled={busy} onClick={save}>
          <Download />
          {recovering ? 'Сохранить исходные данные' : 'Экспорт JSON'}
        </Button>
        <Button variant="outline" disabled={busy || !!preview} onClick={openFile}>
          <Upload />
          Импорт JSON
        </Button>
      </div>
      {busy && (
        <p className="caption" role="status">
          Работа с файлом…
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="caption">
          {message}
        </p>
      )}
      {preview ? (
        <div className="restore-preview">
          <h3>Заменить текущие данные?</h3>
          <p>
            <b>Сейчас</b> · {recovering ? 'Не удалось прочитать данные' : current}
          </p>
          <p>
            <b>В копии</b> · {preview}
          </p>
          <p>
            {recovering
              ? 'Импорт заменит нечитаемые данные. Отменить замену нельзя. Сначала сохраните исходный файл.'
              : 'Импорт заменит все данные и завершит текущее занятие. Сначала можно экспортировать текущую версию.'}
          </p>
          <div className="actions">
            <Button variant="outline" disabled={busy} onClick={cancel}>
              Отмена
            </Button>
            <Button disabled={busy} onClick={confirm}>
              Заменить данные
            </Button>
          </div>
        </div>
      ) : (
        canUndo && (
          <Button disabled={busy} variant="outline" onClick={undo}>
            <Undo2 />
            Отменить импорт
          </Button>
        )
      )}
    </section>
  )
}
