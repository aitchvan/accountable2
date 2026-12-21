import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Contact, Deal, Organization, RecordKind, RecordOf } from '../api/types'
import { ContactForm } from '../features/contacts/ContactForm'
import { DealForm } from '../features/deals/DealForm'
import { OrganizationForm } from '../features/organizations/OrganizationForm'
import { DeleteDialog } from './DeleteDialog'

type Opened =
  | { [K in RecordKind]: { mode: 'form'; kind: K; record?: RecordOf[K]; start?: Partial<RecordOf[K]> } }[RecordKind]
  | { mode: 'delete'; kind: RecordKind; record: { id: number; name: string }; onDeleted?: () => void }

type RecordForms = {
  /** Opens the form for a new record, with some fields already filled in. */
  add: <K extends RecordKind>(kind: K, start?: Partial<RecordOf[K]>) => void
  edit: <K extends RecordKind>(kind: K, record: RecordOf[K]) => void
  /** Asks before deleting. */
  remove: (kind: RecordKind, record: { id: number; name: string }, onDeleted?: () => void) => void
}

const Context = createContext<RecordForms | null>(null)

export function useRecordForms(): RecordForms {
  const forms = useContext(Context)
  if (!forms) throw new Error('useRecordForms needs RecordFormsProvider above it')
  return forms
}

/** Lets any screen open the side panel to add or edit a record, or the dialog to delete one. */
export function RecordFormsProvider({ children }: { children: ReactNode }) {
  const [opened, setOpened] = useState<Opened | null>(null)
  const forms = useMemo<RecordForms>(
    () => ({
      add: (kind, start) => setOpened({ mode: 'form', kind, start } as Opened),
      edit: (kind, record) => setOpened({ mode: 'form', kind, record } as Opened),
      remove: (kind, record, onDeleted) => setOpened({ mode: 'delete', kind, record, onDeleted }),
    }),
    [],
  )
  const close = () => setOpened(null)
  return (
    <Context value={forms}>
      {children}
      {opened?.mode === 'delete' && <DeleteDialog {...opened} onClose={close} />}
      {opened?.mode === 'form' && opened.kind === 'organization' && (
        <OrganizationForm organization={opened.record as Organization | undefined} onClose={close} />
      )}
      {opened?.mode === 'form' && opened.kind === 'contact' && (
        <ContactForm contact={opened.record as Contact | undefined} start={opened.start} onClose={close} />
      )}
      {opened?.mode === 'form' && opened.kind === 'deal' && (
        <DealForm deal={opened.record as Deal | undefined} start={opened.start} onClose={close} />
      )}
    </Context>
  )
}
