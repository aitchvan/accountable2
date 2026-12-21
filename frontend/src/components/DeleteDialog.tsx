import { useDeleteImpact, useDeleteRecord, useRefreshAll } from '../api/queries'
import type { DeleteImpact, RecordKind } from '../api/types'
import { plural } from '../lib/format'
import { say, sayError } from './Messages'
import { Confirm } from './SidePanelForm'

const list = (parts: string[]) => parts.join(' and ')

/** Says what will happen to everything linked to a record, with the real counts. */
export function describeImpact(kind: RecordKind, impact: DeleteImpact): string {
  const count = (number: number, word: string) => (number ? [plural(number, word)] : [])
  const linked = [...count(impact.contacts, 'contact'), ...count(impact.deals, 'deal')]
  const lost = [
    ...(impact.activities ? [impact.activities === 1 ? '1 activity' : `${impact.activities} activities`] : []),
    ...count(impact.stage_changes, 'stage change'),
  ]
  const sentences = []
  if (linked.length) {
    const link = kind === 'organization' ? 'organization' : 'main contact'
    sentences.push(`${kind === 'contact' ? 'Their' : 'Its'} ${list(linked)} will be kept, with no ${link}.`)
  }
  if (lost.length) {
    const place = kind === 'contact' ? ' logged on this contact' : ''
    sentences.push(`${kind === 'contact' ? 'The' : 'Its'} ${list(lost)}${place} will be deleted too.`)
  }
  if (!sentences.length) sentences.push('Nothing else will be affected.')
  return [...sentences, "This can't be undone."].join(' ')
}

const NAMES = { organization: 'Organization', contact: 'Contact', deal: 'Deal' }

type DeleteDialogProps = {
  kind: RecordKind
  record: { id: number; name: string }
  onClose: () => void
  /** Leaves the record's page, if it's open. */
  onDeleted?: () => void
}

export function DeleteDialog({ kind, record, onClose, onDeleted }: DeleteDialogProps) {
  const impact = useDeleteImpact(kind, record.id)
  const remove = useDeleteRecord(kind)
  const refresh = useRefreshAll()

  function confirm() {
    remove.mutate(record.id, {
      onSuccess: () => {
        onDeleted?.()
        onClose()
        say(`${NAMES[kind]} deleted`)
        void refresh({ kind, id: record.id })
      },
      onError: (error) => sayError(`Couldn't delete ${record.name}. ${error.message}`),
    })
  }

  return (
    <Confirm
      open
      title={`Delete ${record.name}?`}
      action="Delete"
      busy={!impact.data || remove.isPending}
      onCancel={onClose}
      onConfirm={confirm}
    >
      {impact.data
        ? describeImpact(kind, impact.data)
        : impact.error
          ? `Couldn't check what's linked to this ${kind}. ${impact.error.message}`
          : 'Checking what this is linked to...'}
    </Confirm>
  )
}
