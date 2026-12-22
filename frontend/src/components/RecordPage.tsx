import type { UseQueryResult } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useCallback, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { isMissing } from '../api/client'
import { useRecord } from '../api/queries'
import type { DetailOf, RecordKind } from '../api/types'
import { AddedBy } from './AddedBy'
import { Button } from './Button'
import { Page } from './Frame'
import { NotFound } from './NotFound'
import { useRecordForms } from './RecordForms'
import { LoadError, Loading } from './States'

type RecordPageProps<K extends RecordKind> = {
  kind: K
  label?: (record: DetailOf[K]) => ReactNode
  details: (record: DetailOf[K]) => ReactNode
  children: (record: DetailOf[K]) => ReactNode
}

/** A record's page: its details on the left, and its timeline or linked records on the right. */
export function RecordPage<K extends RecordKind>(props: RecordPageProps<K>) {
  const id = useParams().id ?? ''
  const missing = <NotFound what={props.kind} to={`/${props.kind}s`} label={`Go to ${props.kind}s`} />
  // An address such as /deals/abc can't be a record, so there's no need to ask.
  if (!/^[1-9]\d{0,14}$/.test(id)) return missing
  return <Loaded key={id} id={Number(id)} missing={missing} {...props} />
}

function Loaded<K extends RecordKind>({
  kind,
  id,
  label,
  details,
  children,
  missing,
}: RecordPageProps<K> & { id: number; missing: ReactNode }) {
  const query: UseQueryResult<DetailOf[K]> = useRecord(kind, id)
  const forms = useRecordForms()
  const navigate = useNavigate()
  const leave = useCallback(() => void navigate(`/${kind}s`), [navigate, kind])
  const record = query.data

  if (isMissing(query.error)) return missing
  if (!record) {
    return (
      <Page title={kind[0]!.toUpperCase() + kind.slice(1)}>
        {query.error ? (
          <LoadError what={`this ${kind}`} onRetry={() => void query.refetch()} />
        ) : (
          <Loading what={`this ${kind}`} />
        )}
      </Page>
    )
  }
  return (
    <Page
      title={record.name}
      label={label?.(record)}
      actions={
        <>
          <Button look="card" onClick={() => forms.edit(kind, record)}>
            <Pencil size={15} aria-hidden />
            Edit
          </Button>
          <Button look="card" onClick={() => forms.remove(kind, record, leave)}>
            <Trash2 size={15} aria-hidden />
            Delete
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] items-start gap-6">
        <div className="grid gap-6">
          {details(record)}
          <Panel title="History">
            <Details>
              <AddedBy record={record} />
            </Details>
          </Panel>
        </div>
        <div className="grid gap-6">{children(record)}</div>
      </div>
    </Page>
  )
}

type PanelProps = { title: string; action?: ReactNode; children: ReactNode }

export const Panel = ({ title, action, children }: PanelProps) => (
  <section className="panel min-w-0 p-5" aria-label={title}>
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2>{title}</h2>
      {action}
    </div>
    {children}
  </section>
)

export const Details = ({ children }: { children: ReactNode }) => <dl className="grid gap-3.5">{children}</dl>

/** One detail. A blank one shows a dash, so the page keeps its shape. */
export const Detail = ({ label, children }: { label: string; children?: ReactNode }) => (
  <div>
    <dt className="text-small text-ink-soft">{label}</dt>
    <dd className="break-words whitespace-pre-line">{children || <span className="text-ink-soft">Not set</span>}</dd>
  </div>
)
