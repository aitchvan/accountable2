import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Attribution } from '../api/types'
import { renderApp } from '../test/app'
import { AddedBy, SAMPLE_DATA } from './AddedBy'
import { Details } from './RecordPage'

const CREATED = '2026-12-01T10:00:00Z'
const CHANGED = '2026-12-03T15:30:00Z'

const record = (values: Partial<Attribution> = {}): Attribution => ({
  created_at: CREATED,
  updated_at: null,
  added_by: 'Ana Lee',
  changed_by: null,
  ...values,
})

const show = (values: Partial<Attribution>) =>
  renderApp(
    <Details>
      <AddedBy record={record(values)} />
    </Details>,
  )

describe('who added and changed a record', () => {
  it('shows who added it, with the date', () => {
    show({})
    expect(screen.getByText('Added by')).toBeInTheDocument()
    expect(screen.getByText(/Ana Lee, .*2026/)).toBeInTheDocument()
  })

  it('says sample data, with the date, when there is no person behind the record', () => {
    show({ added_by: null })
    expect(screen.getByText(new RegExp(`^${SAMPLE_DATA}, .*2026`))).toBeInTheDocument()
    expect(screen.queryByText('Last changed by')).not.toBeInTheDocument()
  })

  it('shows the last change only once there has been one', () => {
    show({})
    expect(screen.queryByText('Last changed by')).not.toBeInTheDocument()
  })

  it('shows who last changed it, and when', () => {
    show({ changed_by: 'Ben Ortiz', updated_at: CHANGED })
    expect(screen.getByText('Last changed by')).toBeInTheDocument()
    expect(screen.getByText(/Ben Ortiz, .*2026/)).toBeInTheDocument()
  })

  it('treats a change at the same moment as the addition as no change', () => {
    show({ changed_by: 'Ana Lee', updated_at: CREATED })
    expect(screen.queryByText('Last changed by')).not.toBeInTheDocument()
  })
})
