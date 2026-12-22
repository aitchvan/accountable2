import { ArrowLeftRight, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useDeleteActivity, useTimeline } from '../../api/queries'
import type { ActivityEntry, TimelineEntry } from '../../api/types'
import { Button, TextLink } from '../../components/Button'
import { SAMPLE_DATA } from '../../components/AddedBy'
import { say, sayError } from '../../components/Messages'
import { Panel } from '../../components/RecordPage'
import { Confirm } from '../../components/SidePanelForm'
import { LoadError, Loading } from '../../components/States'
import { formatDate, formatFullMoment } from '../../lib/format'
import { TYPE_ICONS } from './ActivityFields'
import { DueLabel, FollowUpTick, activityText } from './FollowUp'
import { EditActivity, LogActivity } from './LogActivity'

type Opened = { mode: 'edit' | 'delete'; entry: ActivityEntry }

export function Timeline({ kind, id }: { kind: 'contact' | 'deal'; id: number }) {
  const timeline = useTimeline(kind, id)
  const [opened, setOpened] = useState<Opened | null>(null)
  const close = () => setOpened(null)
  return (
    <>
      <Panel title="Timeline">
        <LogActivity kind={kind} id={id} />
        {timeline.data ? (
          <TimelineList
            entries={timeline.data}
            showDeals={kind === 'contact'}
            onEdit={(entry) => setOpened({ mode: 'edit', entry })}
            onDelete={(entry) => setOpened({ mode: 'delete', entry })}
          />
        ) : timeline.error ? (
          <LoadError what="the timeline" onRetry={() => void timeline.refetch()} />
        ) : (
          <Loading what="the timeline" rows={4} />
        )}
      </Panel>
      {opened?.mode === 'edit' && <EditActivity entry={opened.entry} onClose={close} />}
      {opened?.mode === 'delete' && <DeleteActivity entry={opened.entry} onClose={close} />}
    </>
  )
}

type TimelineListProps = {
  entries: TimelineEntry[]
  /** Labels each entry with its deal, on a contact's page. */
  showDeals?: boolean
  onEdit: (entry: ActivityEntry) => void
  onDelete: (entry: ActivityEntry) => void
}

export function TimelineList({ entries, showDeals, onEdit, onDelete }: TimelineListProps) {
  if (entries.length === 0) return <p className="text-ink-soft">Nothing here yet. Log a note, call or email above.</p>
  return (
    <ol aria-label="Timeline entries">
      {entries.map((entry) => (
        <li key={`${entry.kind}-${entry.id}`} className="flex gap-3 py-2.5">
          <EntryIcon entry={entry} />
          <div className="min-w-0 flex-1">
            <p className="break-words whitespace-pre-line">{entryText(entry)}</p>
            <p className="text-small text-ink-soft">
              {entry.kind === 'activity' && entry.description && `${entry.type}, `}
              {formatFullMoment(entry.at)}
              {entry.kind === 'activity' && <> · Logged by {entry.added_by ?? SAMPLE_DATA}</>}
              {showDeals && entry.deal && (
                <>
                  {' on '}
                  <TextLink
                    to={`/deals/${entry.deal.id}`}
                    className="decoration-link-line underline hover:decoration-current"
                  >
                    {entry.deal.name}
                  </TextLink>
                </>
              )}
            </p>
            {entry.kind === 'activity' && entry.follow_up_date && (
              <div className="mt-2 flex items-center gap-2">
                <FollowUpTick entry={entry} />
                <span className={entry.done ? 'text-ink-soft' : ''}>{entry.done ? 'Follow-up done' : 'Follow up'}</span>
                <DueLabel entry={entry} />
              </div>
            )}
          </div>
          {entry.kind === 'activity' && (
            <div className="flex-none">
              <Button look="icon" title="Edit" aria-label={`Edit ${activityText(entry)}`} onClick={() => onEdit(entry)}>
                <Pencil size={15} aria-hidden />
              </Button>
              <Button
                look="icon"
                title="Delete"
                aria-label={`Delete ${activityText(entry)}`}
                onClick={() => onDelete(entry)}
              >
                <Trash2 size={15} aria-hidden />
              </Button>
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

export const entryText = (entry: TimelineEntry) =>
  entry.kind === 'activity' ? activityText(entry) : `Moved from ${entry.from_stage} to ${entry.to_stage}`

export function EntryIcon({ entry }: { entry: TimelineEntry }) {
  const Icon = entry.kind === 'activity' ? TYPE_ICONS[entry.type] : ArrowLeftRight
  return (
    <span className="bg-page rounded-control grid size-7 flex-none place-items-center">
      <Icon size={15} strokeWidth={1.8} aria-hidden />
    </span>
  )
}

function DeleteActivity({ entry, onClose }: { entry: ActivityEntry; onClose: () => void }) {
  const remove = useDeleteActivity()
  function confirm() {
    remove.mutateAsync(entry.id).then(
      () => {
        say('Activity deleted')
        onClose()
      },
      (error: Error) => sayError(`Couldn't delete the activity. ${error.message}`),
    )
  }
  return (
    <Confirm
      open
      title={`Delete this ${entry.type.toLowerCase()}?`}
      action="Delete"
      busy={remove.isPending}
      onCancel={onClose}
      onConfirm={confirm}
    >
      {entry.follow_up_date && `Its follow-up for ${formatDate(entry.follow_up_date)} will be deleted too. `}
      This can't be undone.
    </Confirm>
  )
}
