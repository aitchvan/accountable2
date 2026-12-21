import { Link } from 'react-router'
import type { ActivityEntry, TimelineEntry } from '../../api/types'
import { formatMoment } from '../../lib/format'
import { DueLabel, FollowUpTick, activityText } from '../activities/FollowUp'
import { EntryIcon, entryText } from '../activities/Timeline'

export function FollowUps({ entries, today }: { entries: ActivityEntry[]; today: string }) {
  if (entries.length === 0) {
    return <p className="text-ink-soft">Nothing to follow up. Add a date to an activity to be reminded here.</p>
  }
  return (
    <ul aria-label="Follow-ups to do">
      {entries.map((entry) => (
        <li key={entry.id} className="flex gap-[11px] py-[9px]">
          <FollowUpTick entry={entry} />
          <EntryText entry={entry} text={activityText(entry)} />
          <span className="flex-none">
            <DueLabel entry={entry} today={today} />
          </span>
        </li>
      ))}
    </ul>
  )
}

export function RecentActivity({ entries, today }: { entries: TimelineEntry[]; today: string }) {
  if (entries.length === 0) {
    return <p className="text-ink-soft">Nothing yet. Notes, calls, emails and stage changes show here.</p>
  }
  return (
    <ul aria-label="Latest activity">
      {entries.map((entry) => (
        <li key={`${entry.kind}-${entry.id}`} className="flex gap-[11px] py-2">
          <EntryIcon entry={entry} />
          <EntryText entry={entry} text={entryText(entry)} />
          <span className="num text-small text-ink-soft flex-none">{formatMoment(entry.at, today)}</span>
        </li>
      ))}
    </ul>
  )
}

const ABOUT = 'text-small text-ink-soft hover:underline'

/** What happened, over a link to the deal or contact it's about. */
function EntryText({ entry, text }: { entry: TimelineEntry; text: string }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="line-clamp-2 break-words">{text}</p>
      <p className="break-words">
        {entry.deal ? (
          <Link className={ABOUT} to={`/deals/${entry.deal.id}`}>
            {entry.deal.name}
          </Link>
        ) : (
          entry.contact && (
            <Link className={ABOUT} to={`/contacts/${entry.contact.id}`}>
              {entry.contact.name}
            </Link>
          )
        )}
      </p>
    </div>
  )
}
