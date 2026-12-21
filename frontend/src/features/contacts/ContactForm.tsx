import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { useList, useSaveRecord } from '../../api/queries'
import type { Contact } from '../../api/types'
import { Field, InputField } from '../../components/Field'
import { say } from '../../components/Messages'
import { Picker } from '../../components/Picker'
import { Select } from '../../components/Select'
import { SidePanelForm, showErrors } from '../../components/SidePanelForm'
import { STATUSES } from '../../lib/deals'
import { blankToNull, isEmail } from '../../lib/input'
import { nameRule } from '../rules'

const rules = z.object({
  name: nameRule,
  email: z
    .string()
    .trim()
    .refine((text) => !text || isEmail(text), 'Enter an email address such as ana@example.com.'),
  phone: z.string(),
  job_title: z.string(),
  status: z.enum(['Lead', 'Qualified', 'Customer']),
  organization_id: z.number().nullable(),
})
type Fields = z.infer<typeof rules>

const startingValues = (from: Partial<Contact>): Fields => ({
  name: from.name ?? '',
  email: from.email ?? '',
  phone: from.phone ?? '',
  job_title: from.job_title ?? '',
  status: from.status ?? 'Lead',
  organization_id: from.organization_id ?? null,
})

type ContactFormProps = { contact?: Contact; start?: Partial<Contact>; onClose: () => void }

export function ContactForm({ contact, start, onClose }: ContactFormProps) {
  const save = useSaveRecord('contact')
  const organizations = useList('organization')
  const form = useForm<Fields>({
    resolver: zodResolver(rules),
    defaultValues: startingValues(contact ?? start ?? {}),
  })
  const { errors } = form.formState

  async function onSave({ email, phone, job_title, ...values }: Fields) {
    try {
      await save.mutateAsync({
        id: contact?.id,
        values: { ...values, email: blankToNull(email), phone: blankToNull(phone), job_title: blankToNull(job_title) },
      })
      say(contact ? 'Contact saved' : 'Contact added')
      onClose()
    } catch (error) {
      showErrors(form, error, 'contact')
    }
  }

  return (
    <SidePanelForm
      title={contact ? 'Edit contact' : 'Add contact'}
      submitLabel={contact ? 'Save' : 'Add contact'}
      form={form}
      onSave={onSave}
      onClose={onClose}
    >
      <InputField label="Name" error={errors.name?.message} required {...form.register('name')} />
      <Controller
        control={form.control}
        name="organization_id"
        render={({ field, fieldState }) => (
          <Field label="Organization" error={fieldState.error?.message}>
            {(control) => (
              <Picker
                {...control}
                value={field.value}
                onChange={field.onChange}
                none="No organization"
                what="organizations"
                choices={organizations.data ?? []}
              />
            )}
          </Field>
        )}
      />
      <InputField label="Job title" error={errors.job_title?.message} {...form.register('job_title')} />
      <InputField label="Email" type="email" error={errors.email?.message} {...form.register('email')} />
      <InputField label="Phone" type="tel" error={errors.phone?.message} {...form.register('phone')} />
      <Controller
        control={form.control}
        name="status"
        render={({ field, fieldState }) => (
          <Field label="Status" error={fieldState.error?.message}>
            {(control) => <Select {...control} value={field.value} onChange={field.onChange} options={STATUSES} />}
          </Field>
        )}
      />
    </SidePanelForm>
  )
}
