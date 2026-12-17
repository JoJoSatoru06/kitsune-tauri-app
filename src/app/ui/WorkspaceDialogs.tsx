import type { Workspace } from '@/app/hooks/useWorkspace'
import { Dialog } from '@/shared/ui/dialog'
import { Editor } from '@/features/editor/ui/Editor'
import { Details } from '@/features/study/ui/Details'
import { NewCollection, Settings } from '@/widgets/settings/ui/Settings'

export function WorkspaceDialogs({ workspace: w }: { workspace: Workspace }) {
  const { modal, selected, library, action } = w
  return (
    <Dialog
      open={!!modal}
      onOpenChange={(visible) => {
        if (!visible) w.close()
      }}
    >
      {modal === 'settings' && <Settings library={library} change={w.persist} restore={w.restore} />}
      {modal === 'collection' && <NewCollection names={library.collections} create={w.create} />}
      {action && (action.type === 'add' || action.type === 'edit') && (
        <Editor
          library={library}
          card={selected}
          seed={action.type === 'add' ? action.seed : undefined}
          kind={action.type === 'add' ? action.kind : selected!.kind}
          collection={w.collection}
          save={w.save}
          close={w.close}
        />
      )}
      {action?.type === 'detail' && selected && (
        <Details
          now={w.now}
          card={selected}
          edit={() => w.dialog({ type: 'edit', id: selected.id })}
          remove={() => w.remove(selected)}
          bookmark={() => w.bookmark(selected)}
        />
      )}
    </Dialog>
  )
}
