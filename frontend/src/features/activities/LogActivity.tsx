import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useSaveActivity } from '../../api/queries'
import type { ActivityEntry } from '../../api/types'
import { Button } from '../../components/Button'
import { say } from '../../components/Messages'
import { FormError, SidePanelForm, showErrors, submitForm } from '../../components/SidePanelForm'
import { momentToInput } from '../../lib/format'
import { ActivityFields, activityRules, startingValues, toValues, type ActivityFieldValues } from './ActivityFields'

/** The form at the top of a timeline. */
export function LogActivity({ kind, id }: { kind: 'contact' | 'deal'; id: number }) {
  const save = useSaveActivity()
  const form = useForm<ActivityFieldValues>({ resolver: zodResolver(activityRules), defaultValues: startingValues() })
  const { errors, isSubmitting } = form.formState
  // Comparing with the starting time isn't enough, because the user may type that very time.
  const timeTyped = useRef(false)

  // Until a time is typed the activity is happening now, so the field keeps up with the clock.
  useEffect(() => {
    const timer = setInterval(() => {
      const now = momentToInput(new Date())
      if (!timeTyped.current && form.getValues('occurred_at') !== now) form.setValue('occurred_at', now)
    }, 1000)
    return () => clearInterval(timer)
  }, [form])

  async function onSave(fields: ActivityFieldValues) {
    const values = { occurred_at: new Date().toISOString(), ...toValues(fields, timeTyped.current) }
    try {
      await save.mutateAsync({ values: { ...values, [`${kind}_id`]: id } })
      say(`${fields.type} logged`)
      timeTyped.current = false
      form.reset(startingValues())
    } catch (error) {
      showErrors(form, error, 'activity')
    }
  }

  return (
    <form
      noValidate
      aria-label="Log an activity"
      className="mb-6 grid gap-3"
      onSubmit={(event) => submitForm(event, form, onSave)}
    >
      <FormError message={errors.root?.message} />
      <ActivityFields form={form} onTimeTyped={() => (timeTyped.current = true)} />
      <Button type="submit" className="justify-self-end" disabled={isSubmitting}>
        Log activity
      </Button>
    </form>
  )
}

export function EditActivity({ entry, onClose }: { entry: ActivityEntry; onClose: () => void }) {
  const save = useSaveActivity()
  const form = useForm<ActivityFieldValues>({
    resolver: zodResolver(activityRules),
    defaultValues: startingValues(entry),
  })
  // Read here so that the form keeps track of it.
  const timeChanged = Boolean(form.formState.dirtyFields.occurred_at)

  async function onSave(fields: ActivityFieldValues) {
    try {
      await save.mutateAsync({ id: entry.id, values: toValues(fields, timeChanged) })
      say('Activity saved')
      onClose()
    } catch (error) {
      showErrors(form, error, 'activity')
    }
  }

  return (
    <SidePanelForm title="Edit activity" submitLabel="Save" form={form} onSave={onSave} onClose={onClose}>
      <ActivityFields form={form} isEditing />
    </SidePanelForm>
  )
}
