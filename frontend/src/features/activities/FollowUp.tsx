import { Check } from 'lucide-react'
import { useSaveActivity } from '../../api/queries'
import type { ActivityEntry } from '../../api/types'
import { AlertLabel, TodayLabel } from '../../components/Labels'
import { say, sayError } from '../../components/Messages'
import { plural, shortDate, todayDate } from '../../lib/format'

export const activityText = (entry: ActivityEntry) => entry.description ?? entry.type

/** When a follow-up is due: overdue, today, or its date. */
export function DueLabel({ entry, today = todayDate() }: { entry: ActivityEntry; today?: string }) {
  if (!entry.follow_up_date) return null
  if (!entry.done && entry.days_overdue > 0) return <AlertLabel>Overdue {plural(entry.days_overdue, 'day')}</AlertLabel>
  if (!entry.done && entry.follow_up_date === today) return <TodayLabel />
  return (
    <span className="num text-small text-ink-soft whitespace-nowrap">{shortDate(entry.follow_up_date, today)}</span>
  )
}

/** Marks a follow-up done, or not done again. */
export function FollowUpTick({ entry }: { entry: ActivityEntry }) {
  const save = useSaveActivity()
  // Shows the new state while it's being saved.
  const done = save.isPending ? !entry.done : entry.done

  function change(next: boolean) {
    // On the dashboard this row disappears once it's done, and callbacks given to mutate would go with it.
    save.mutateAsync({ id: entry.id, values: { done: next } }).then(
      () => say(next ? 'Follow-up done' : 'Follow-up is to do again'),
      (error: Error) => sayError(`Couldn't update the follow-up. ${error.message}`),
    )
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`Follow-up done: ${activityText(entry)}`}
      disabled={save.isPending}
      onClick={() => change(!entry.done)}
      className="border-outline aria-checked:border-primary aria-checked:bg-primary aria-checked:text-ink-on-bright mt-px grid size-4.5 flex-none place-items-center rounded-[5px] border-[1.5px]"
    >
      {done && <Check size={12} strokeWidth={3.5} aria-hidden />}
    </button>
  )
}
