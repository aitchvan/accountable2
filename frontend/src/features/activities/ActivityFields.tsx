import { Mail, Phone, StickyNote, type LucideIcon } from 'lucide-react'
import type { UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import type { ActivityValues } from '../../api/queries'
import type { ActivityEntry, ActivityType } from '../../api/types'
import { InputField, TextField } from '../../components/Field'
import { momentToInput } from '../../lib/format'
import { blankToNull } from '../../lib/input'

export const TYPE_ICONS: Record<ActivityType, LucideIcon> = { Note: StickyNote, Call: Phone, Email: Mail }
const TYPES: ActivityType[] = ['Note', 'Call', 'Email']

export const activityRules = z.object({
  type: z.enum(['Note', 'Call', 'Email']),
  description: z.string(),
  occurred_at: z
    .string()
    .min(1, 'Enter when it happened.')
    .refine(
      (text) => !text || new Date(text) <= new Date(),
      "This can't be in the future. Use a follow-up date for what comes next.",
    ),
  follow_up_date: z.string(),
  done: z.boolean(),
})
export type ActivityFieldValues = z.infer<typeof activityRules>

export const startingValues = (entry?: ActivityEntry): ActivityFieldValues => ({
  type: entry?.type ?? 'Note',
  description: entry?.description ?? '',
  occurred_at: momentToInput(entry ? new Date(entry.at) : new Date()),
  follow_up_date: entry?.follow_up_date ?? '',
  done: entry?.done ?? false,
})

/** What to send. A time the user left alone isn't sent, because the field only holds whole minutes. */
export function toValues(fields: ActivityFieldValues, timeChanged: boolean): ActivityValues {
  return {
    type: fields.type,
    description: blankToNull(fields.description),
    follow_up_date: blankToNull(fields.follow_up_date),
    done: fields.done && fields.follow_up_date !== '',
    ...(timeChanged && { occurred_at: new Date(fields.occurred_at).toISOString() }),
  }
}

type ActivityFieldsProps = { form: UseFormReturn<ActivityFieldValues>; isEditing?: boolean; onTimeTyped?: () => void }

export function ActivityFields({ form, isEditing, onTimeTyped }: ActivityFieldsProps) {
  const { errors } = form.formState
  return (
    <>
      <fieldset>
        <legend className="sr-only">Type</legend>
        <div className="flex gap-1">
          {TYPES.map((type) => {
            const Icon = TYPE_ICONS[type]
            return (
              <label
                key={type}
                className="rounded-control text-ink-soft hover:bg-page has-checked:bg-primary-tint has-checked:text-ink has-focus-visible:outline-info flex cursor-pointer items-center gap-2 px-3 py-1.5 font-medium has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
              >
                <input type="radio" value={type} className="sr-only" {...form.register('type')} />
                <Icon size={15} aria-hidden />
                {type}
              </label>
            )
          })}
        </div>
      </fieldset>
      <TextField
        label="Description"
        rows={isEditing ? 5 : 2}
        placeholder="What happened, or what to do next"
        error={errors.description?.message}
        {...form.register('description')}
      />
      <div className={isEditing ? 'grid gap-4' : 'grid grid-cols-2 gap-4'}>
        <InputField
          label="When it happened"
          type="datetime-local"
          max={momentToInput(new Date())}
          error={errors.occurred_at?.message}
          {...form.register('occurred_at', { onChange: onTimeTyped })}
        />
        <InputField
          label="Follow-up date"
          type="date"
          max="9999-12-31"
          error={errors.follow_up_date?.message}
          {...form.register('follow_up_date')}
        />
      </div>
      {isEditing && form.watch('follow_up_date') && (
        <label className="flex items-center gap-2.5">
          <input type="checkbox" className="accent-primary-dark size-4.5" {...form.register('done')} />
          Follow-up is done
        </label>
      )}
    </>
  )
}
