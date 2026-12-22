import {
  columnFacetingFeature,
  columnFilteringFeature,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, Pencil, Search, Trash2 } from 'lucide-react'
import { memo, useDeferredValue, useMemo, type ReactNode } from 'react'
import { Button } from './Button'
import { inputLook } from './Field'
import { useTableAddress } from './useTableAddress'

export type Column<T> = {
  id: string
  label: string
  /** The share of the table's width. */
  width: number
  /** The text shown in the cell, which is what the search box looks through. */
  text: (row: T) => string
  /** What to sort by, when it isn't the text. Null is blank, and always comes last. */
  sortBy?: (row: T) => string | number | null
  /** How the cell looks, when it's more than its text. */
  cell?: (row: T) => ReactNode
  figure?: boolean
}

type Filter = { column: string; label: string; options: readonly string[] }

type DataTableProps<T> = {
  what: string
  rows: T[]
  columns: Column<T>[]
  firstSort: string
  filter?: Filter
  onEdit: (row: T) => void
  onDelete: (row: T) => void
}

// More than fit on a tall screen.
const FIRST_ROWS = 40

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  columnFacetingFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  sortedRowModel: createSortedRowModel(),
})

const words = new Intl.Collator('en', { sensitivity: 'base', numeric: true })

function compare(a: unknown, b: unknown): number {
  return typeof a === 'number' && typeof b === 'number' ? a - b : words.compare(String(a), String(b))
}

export function DataTable<T extends { id: number; name: string }>({
  what,
  rows,
  columns,
  firstSort,
  filter,
  onEdit,
  onDelete,
}: DataTableProps<T>) {
  const address = useTableAddress(
    columns.map((column) => column.id),
    firstSort,
    filter?.options,
  )
  const definitions = useMemo(
    () =>
      columns.map((column): ColumnDef<typeof features, T> => {
        const sortBy = column.sortBy ?? column.text
        return {
          id: column.id,
          accessorFn: (row) => {
            const value = sortBy(row)
            return value === null || value === '' ? undefined : value
          },
          sortFn: (a, b, id) => compare(a.getValue(id), b.getValue(id)),
          sortUndefined: 'last',
          filterFn: (row, _id, wanted) => column.text(row.original) === wanted,
        }
      }),
    [columns],
  )
  const text = useMemo(() => new Map(columns.map((column) => [column.id, column.text])), [columns])
  const table = useTable({
    features,
    data: rows,
    columns: definitions,
    getRowId: (row) => String(row.id),
    globalFilterFn: (row, id, wanted: string) => text.get(id)!(row.original).toLowerCase().includes(wanted),
    getColumnCanGlobalFilter: () => true,
    state: {
      globalFilter: address.search.trim().toLowerCase(),
      columnFilters: filter && address.filter ? [{ id: filter.column, value: address.filter }] : [],
      sorting: [{ id: address.sort, desc: address.descending }],
    },
  })
  const shown = table.getRowModel().rows
  // A long table draws the rows on screen first and the rest straight after, so it can be used sooner.
  const drawn = useDeferredValue(Infinity, FIRST_ROWS)
  const counts = countByText(filter && table.getColumn(filter.column)?.getFacetedRowModel().rows, columns, filter)

  return (
    <>
      <div className="mb-4 flex items-center gap-4">
        <div className="relative w-80">
          <Search size={16} className="text-ink-soft absolute top-1/2 left-3 -translate-y-1/2" aria-hidden />
          <input
            type="search"
            aria-label={`Search ${what}`}
            placeholder={`Search ${what}`}
            value={address.typed}
            onChange={(event) => address.setSearch(event.target.value)}
            className={`${inputLook} pl-9`}
          />
        </div>
        {filter && (
          <div role="group" aria-label={filter.label} className="flex gap-1">
            {['', ...filter.options].map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={address.filter === option}
                onClick={() => address.setFilter(option)}
                className="rounded-control text-ink-soft hover:bg-line aria-pressed:bg-primary-tint aria-pressed:text-ink px-3 py-2 font-medium aria-pressed:font-semibold"
              >
                {option || 'All'}{' '}
                <span className="num text-small">{option ? (counts.get(option) ?? 0) : counts.get('')}</span>
              </button>
            ))}
          </div>
        )}
        <p role="status" className="text-ink-soft ml-auto">
          {shown.length === rows.length ? `${rows.length} ${what}` : `${shown.length} of ${rows.length} ${what}`}
        </p>
      </div>
      {shown.length === 0 ? (
        <div className="panel px-5 py-14 text-center">
          <h2 className="mb-4">No {what} match</h2>
          <Button look="plain" onClick={address.clear}>
            {filter ? 'Clear search and filter' : 'Clear search'}
          </Button>
        </div>
      ) : (
        <div className="panel px-3 pb-2">
          <table className="w-full table-fixed">
            <colgroup>
              {columns.map((column) => (
                <col key={column.id} style={{ width: `${column.width}%` }} />
              ))}
              <col className="w-20" />
            </colgroup>
            <thead className="bg-surface sticky top-14 z-10">
              <tr>
                {columns.map((column) => {
                  const sorted = address.sort === column.id
                  const Arrow = address.descending ? ArrowDown : ArrowUp
                  return (
                    <th
                      key={column.id}
                      scope="col"
                      aria-sort={sorted ? (address.descending ? 'descending' : 'ascending') : undefined}
                      className={`pt-3 pb-1.5 ${column.figure ? 'text-right' : 'text-left'}`}
                    >
                      <button
                        type="button"
                        onClick={() => address.toggleSort(column.id)}
                        className={`rounded-label text-small hover:bg-page inline-flex max-w-full items-center gap-1 px-2 py-1 font-semibold ${
                          sorted ? 'text-ink' : 'text-ink-soft'
                        }`}
                      >
                        <span className="truncate">{column.label}</span>
                        {sorted && <Arrow size={13} className="flex-none" aria-hidden />}
                      </button>
                    </th>
                  )
                })}
                <th scope="col">
                  <span className="sr-only">Edit or delete</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.slice(0, drawn).map((row) => (
                <Row key={row.id} row={row.original} columns={columns} onEdit={onEdit} onDelete={onDelete} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

/** Counts each filter choice among the rows that match the search. '' counts them all. */
function countByText<T>(rows: { original: T }[] | undefined, columns: Column<T>[], filter?: Filter) {
  const counts = new Map<string, number>([['', rows?.length ?? 0]])
  const text = columns.find((column) => column.id === filter?.column)?.text
  for (const row of text ? (rows ?? []) : []) {
    const value = text!(row.original)
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return counts
}

type RowProps<T> = Pick<DataTableProps<T>, 'columns' | 'onEdit' | 'onDelete'> & { row: T }

// Kept from redrawing while its record is unchanged, so searching 500 rows stays quick.
const Row = memo(function Row<T extends { id: number; name: string }>({ row, columns, onEdit, onDelete }: RowProps<T>) {
  return (
    <tr className="group">
      {columns.map((column, index) => {
        const content = column.cell ? column.cell(row) : column.text(row)
        const Cell = index === 0 ? 'th' : 'td'
        return (
          <Cell
            key={column.id}
            scope={index === 0 ? 'row' : undefined}
            title={column.text(row)}
            className={`group-hover:bg-page h-11 truncate px-2 font-normal first:rounded-l-lg ${
              column.figure ? 'num text-right' : 'text-left'
            }`}
          >
            {content}
          </Cell>
        )
      })}
      <td className="group-hover:bg-page rounded-r-lg pr-2 text-right whitespace-nowrap">
        <Button look="icon" aria-label={`Edit ${row.name}`} title="Edit" onClick={() => onEdit(row)}>
          <Pencil size={15} aria-hidden />
        </Button>
        <Button look="icon" aria-label={`Delete ${row.name}`} title="Delete" onClick={() => onDelete(row)}>
          <Trash2 size={15} aria-hidden />
        </Button>
      </td>
    </tr>
  )
}) as <T extends { id: number; name: string }>(props: RowProps<T>) => ReactNode
