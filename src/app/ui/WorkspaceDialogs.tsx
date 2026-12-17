import type { Workspace } from '@/app/hooks/useWorkspace'
import { Dialog } from '@/shared/ui/dialog'
import { Editor } from '@/features/editor/ui/Editor'
import { Details } from '@/features/study/ui/Details'
import { NewCollection, Settings } from '@/widgets/settings/ui/Settings'

export function WorkspaceDialogs({ workspace: w }: { workspace: Workspace }) {
  const { library, dialogs } = w
  const { modal, details, editor, close } = dialogs
  return (
    <Dialog
      open={!!modal}
      onOpenChange={(visible) => {
        if (!visible) close()
      }}
    >
      {modal === 'settings' && <Settings library={library} change={w.persist} restore={w.restore} />}
      {modal === 'collection' && <NewCollection names={library.collections} create={w.create} />}
      {editor && (
        <Editor library={library} {...editor} collection={w.route.collection} save={w.save} close={close} />
      )}
      {details && (
        <Details
          now={w.now}
          card={details}
          edit={() => dialogs.dialog({ type: 'edit', id: details.id })}
          remove={() => w.remove(details)}
          bookmark={() => w.actions.bookmark(details)}
        />
      )}
    </Dialog>
  )
}
