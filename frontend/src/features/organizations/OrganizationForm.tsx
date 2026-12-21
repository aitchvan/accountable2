import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useSaveRecord } from '../../api/queries'
import type { Organization } from '../../api/types'
import { InputField, TextField } from '../../components/Field'
import { say } from '../../components/Messages'
import { SidePanelForm, showErrors } from '../../components/SidePanelForm'
import { blankToNull, websiteLink } from '../../lib/input'
import { nameRule } from '../rules'

const rules = z.object({
  name: nameRule,
  website: z
    .string()
    .trim()
    .refine((text) => !text || websiteLink(text), 'Enter a web address such as example.com.'),
  industry: z.string().max(200, 'Use 200 characters or fewer.'),
  notes: z.string(),
})
type Fields = z.infer<typeof rules>

type OrganizationFormProps = { organization?: Organization; onClose: () => void }

export function OrganizationForm({ organization, onClose }: OrganizationFormProps) {
  const save = useSaveRecord('organization')
  const form = useForm<Fields>({
    resolver: zodResolver(rules),
    defaultValues: {
      name: organization?.name ?? '',
      website: organization?.website ?? '',
      industry: organization?.industry ?? '',
      notes: organization?.notes ?? '',
    },
  })
  const { errors } = form.formState

  async function onSave({ name, website, industry, notes }: Fields) {
    try {
      const values = { name, website: blankToNull(website), industry: blankToNull(industry), notes: blankToNull(notes) }
      await save.mutateAsync({ id: organization?.id, values })
      say(organization ? 'Organization saved' : 'Organization added')
      onClose()
    } catch (error) {
      showErrors(form, error, 'organization')
    }
  }

  return (
    <SidePanelForm
      title={organization ? 'Edit organization' : 'Add organization'}
      submitLabel={organization ? 'Save' : 'Add organization'}
      form={form}
      onSave={onSave}
      onClose={onClose}
    >
      <InputField label="Name" error={errors.name?.message} required {...form.register('name')} />
      <InputField
        label="Website"
        placeholder="example.com"
        error={errors.website?.message}
        {...form.register('website')}
      />
      <InputField label="Industry" error={errors.industry?.message} {...form.register('industry')} />
      <TextField label="Notes" rows={5} error={errors.notes?.message} {...form.register('notes')} />
    </SidePanelForm>
  )
}
