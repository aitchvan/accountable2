import { act, render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { Messages, clearMessages, say, sayError } from './Messages'

beforeEach(clearMessages)

const shown = () => screen.queryAllByRole('listitem').map((each) => each.textContent)

it('replaces a confirmation with the next, and keeps problems until they are dismissed', () => {
  render(<Messages />)
  act(() => say('Contact added'))
  act(() => sayError("Couldn't move the deal."))
  act(() => say('Deal added'))
  act(() => say('Deal saved'))
  act(() => sayError("Couldn't move the deal."))
  expect(shown()).toEqual(["Couldn't move the deal."])
  act(() => say('Deal deleted'))
  expect(shown()).toEqual(["Couldn't move the deal.", 'Deal deleted'])
  act(() => screen.getAllByRole('button', { name: 'Dismiss' })[0]!.click())
  expect(shown()).toEqual(['Deal deleted'])
})
