import type { Attribution } from '../api/types'
import { formatFullMoment } from '../lib/format'
import { Detail } from './RecordPage'

export const SAMPLE_DATA = 'Sample data'

/** Who added a record and who last changed it, each with the date (U9, U12). A change shows only once it has happened. */
export function AddedBy({ record }: { record: Attribution }) {
  return (
    <>
      <Detail label="Added by">
        {record.added_by ? `${record.added_by}, ${formatFullMoment(record.created_at)}` : SAMPLE_DATA}
      </Detail>
      {record.changed_by && record.updated_at && record.updated_at !== record.created_at && (
        <Detail label="Last changed by">{`${record.changed_by}, ${formatFullMoment(record.updated_at)}`}</Detail>
      )}
    </>
  )
}
