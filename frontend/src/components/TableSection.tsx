import type { UseQueryResult } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'
import { DataTable, type Column } from './DataTable'
import { Page } from './Frame'
import { Empty, LoadError, Loading } from './States'

type TableSectionProps<T> = {
  title: string
  /** One record, such as "contact". */
  one: string
  query: UseQueryResult<T[]>
  columns: Column<T>[]
  firstSort: string
  filter?: { column: string; label: string; options: readonly string[] }
  empty: ReactNode
  onAdd: () => void
  onEdit: (row: T) => void
  onDelete: (row: T) => void
}

/** A section's table, with its loading, error and empty states. */
export function TableSection<T extends { id: number; name: string }>({
  title,
  one,
  query,
  empty,
  onAdd,
  ...table
}: TableSectionProps<T>) {
  const what = `${one}s`
  const add = (
    <Button onClick={onAdd}>
      <Plus size={16} strokeWidth={2.4} aria-hidden />
      Add {one}
    </Button>
  )
  return (
    <Page title={title} actions={query.data?.length ? add : undefined}>
      {!query.data && query.error ? (
        <LoadError what={what} onRetry={() => void query.refetch()} />
      ) : !query.data ? (
        <Loading what={what} rows={10} />
      ) : query.data.length === 0 ? (
        <Empty title={`No ${what} yet`} action={add}>
          {empty}
        </Empty>
      ) : (
        <DataTable what={what} rows={query.data} {...table} />
      )}
    </Page>
  )
}
