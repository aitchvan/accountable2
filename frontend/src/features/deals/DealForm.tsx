import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useRef } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { useList, useSaveRecord, type Values } from '../../api/queries'
import type { Deal, Stage } from '../../api/types'
import { Field, InputField } from '../../components/Field'
import { say } from '../../components/Messages'
import { Picker } from '../../components/Picker'
import { Select } from '../../components/Select'
import { SidePanelForm, showErrors } from '../../components/SidePanelForm'
import { STAGES, USUAL_PROBABILITY, isClosed } from '../../lib/deals'
import { todayDate } from '../../lib/format'
import { blankToNull, dollarsText, parseDollars, parseProbability } from '../../lib/input'
import { nameRule } from '../rules'

const rules = z
  .object({
    name: nameRule,
    organization_id: z.number().nullable(),
    contact_id: z.number().nullable(),
    stage: z.enum(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']),
    value_cents: z.string().superRefine((text, context) => {
      const amount = parseDollars(text)
      if ('error' in amount) context.addIssue({ code: 'custom', message: amount.error })
    }),
    probability: z.string().refine((text) => parseProbability(text) !== null, 'Enter a whole number from 0 to 100.'),
    close_date: z.string(),
  })
  .superRefine(({ stage, close_date }, context) => {
    if (!isClosed(stage)) return
    const problem = !close_date
      ? 'A closed deal needs a close date.'
      : close_date > todayDate()
        ? "A closed deal's date can't be in the future."
        : null
    if (problem) context.addIssue({ code: 'custom', path: ['close_date'], message: problem })
  })
type Fields = z.infer<typeof rules>

function startingValues(deal: Deal | undefined, start: Partial<Deal> | undefined): Fields {
  const from: Partial<Deal> = deal ?? start ?? {}
  const stage = from.stage ?? 'New'
  return {
    name: from.name ?? '',
    organization_id: from.organization_id ?? null,
    contact_id: from.contact_id ?? null,
    stage,
    value_cents: from.value_cents ? dollarsText(from.value_cents) : '',
    probability: String(deal?.probability ?? USUAL_PROBABILITY[stage]),
    close_date: from.close_date ?? (isClosed(stage) ? todayDate() : ''),
  }
}

type DealFormProps = { deal?: Deal; start?: Partial<Deal>; onClose: () => void }

export function DealForm({ deal, start, onClose }: DealFormProps) {
  const save = useSaveRecord('deal')
  const organizations = useList('organization')
  const contacts = useList('contact')
  const from = deal ?? start
  const form = useForm<Fields>({
    resolver: zodResolver(rules),
    defaultValues: startingValues(deal, start),
  })
  const { errors } = form.formState
  const [stage, organizationId, contactId] = useWatch({
    control: form.control,
    name: ['stage', 'organization_id', 'contact_id'],
  })
  // The close date the user typed, if they have, which a stage change mustn't replace.
  const typedDate = useRef<string | null>(null)
  const closeDate = form.register('close_date')

  const contactChoices = useMemo(() => {
    const choices = (contacts.data ?? []).map((contact) => ({
      id: contact.id,
      name: contact.name,
      detail: contact.organization_name,
      theirs: organizationId !== null && contact.organization_id === organizationId,
    }))
    // People at the chosen organization come first.
    return choices.sort((a, b) => Number(b.theirs) - Number(a.theirs))
  }, [contacts.data, organizationId])

  /** Shows what the stage will bring. The user can then change it before saving. */
  function chooseStage(next: Stage) {
    const before = form.getValues('stage')
    if (next === before) return
    const change = { shouldDirty: true, shouldValidate: form.formState.isSubmitted }
    const isUnchanged = deal?.stage === next
    form.setValue('stage', next, change)
    form.setValue('probability', String(isUnchanged ? deal.probability : USUAL_PROBABILITY[next]), change)
    form.setValue('close_date', dateFor(next, isUnchanged), change)
  }

  /** What was typed wins, unless a closed deal can't have it. Otherwise closing brings today, and reopening keeps the date. */
  function dateFor(next: Stage, isUnchanged: boolean): string {
    const typed = typedDate.current
    if (typed !== null && (!isClosed(next) || (typed !== '' && typed <= todayDate()))) return typed
    return isClosed(next) && !isUnchanged ? todayDate() : (from?.close_date ?? '')
  }

  function chooseContact(id: number | null) {
    form.setValue('contact_id', id, { shouldDirty: true })
    const contact = contacts.data?.find((each) => each.id === id)
    if (contact?.organization_id && form.getValues('organization_id') === null) {
      form.setValue('organization_id', contact.organization_id, { shouldDirty: true })
    }
  }

  async function onSave(fields: Fields) {
    const amount = parseDollars(fields.value_cents)
    const values: Values = {
      ...fields,
      value_cents: 'cents' in amount ? amount.cents : 0,
      probability: parseProbability(fields.probability),
      close_date: blankToNull(fields.close_date),
    }
    try {
      await save.mutateAsync({ id: deal?.id, values })
      say(deal ? 'Deal saved' : 'Deal added')
      onClose()
    } catch (error) {
      showErrors(form, error, 'deal')
    }
  }

  return (
    <SidePanelForm
      title={deal ? 'Edit deal' : 'Add deal'}
      submitLabel={deal ? 'Save' : 'Add deal'}
      form={form}
      onSave={onSave}
      onClose={onClose}
    >
      <InputField label="Name" error={errors.name?.message} required {...form.register('name')} />
      <Field label="Organization" error={errors.organization_id?.message}>
        {(control) => (
          <Picker
            {...control}
            value={organizationId}
            onChange={(id) => form.setValue('organization_id', id, { shouldDirty: true })}
            none="No organization"
            what="organizations"
            choices={organizations.data ?? []}
          />
        )}
      </Field>
      <Field label="Main contact" error={errors.contact_id?.message}>
        {(control) => (
          <Picker
            {...control}
            value={contactId}
            onChange={chooseContact}
            none="No main contact"
            what="contacts"
            choices={contactChoices}
          />
        )}
      </Field>
      <InputField
        label="Value in US dollars"
        placeholder="0"
        inputMode="decimal"
        className="num"
        error={errors.value_cents?.message}
        {...form.register('value_cents')}
      />
      <Controller
        control={form.control}
        name="stage"
        render={({ field, fieldState }) => (
          <Field label="Stage" error={fieldState.error?.message}>
            {(control) => <Select {...control} value={field.value} onChange={chooseStage} options={STAGES} />}
          </Field>
        )}
      />
      <div className="grid grid-cols-2 gap-4">
        <InputField
          label="Probability, %"
          inputMode="numeric"
          className="num"
          readOnly={isClosed(stage)}
          hint={isClosed(stage) ? `Always ${USUAL_PROBABILITY[stage]}% for ${stage.toLowerCase()} deals` : undefined}
          error={errors.probability?.message}
          {...form.register('probability')}
        />
        <InputField
          label={isClosed(stage) ? 'Close date' : 'Expected close date'}
          type="date"
          max={isClosed(stage) ? todayDate() : '9999-12-31'}
          error={errors.close_date?.message}
          {...closeDate}
          onChange={(event) => {
            typedDate.current = event.target.value
            return closeDate.onChange(event)
          }}
        />
      </div>
    </SidePanelForm>
  )
}
