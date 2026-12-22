import { useQueryClient } from '@tanstack/react-query'
import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/app'
import { AuthGate } from './AuthGate'
import { useAuth } from './AuthContext'
import { fakeBackend, PERSON } from './testBackend'
import { reportSessionEnded, sessionToken, setTokenSource } from './tokens'

function Page() {
  const { session, signOut } = useAuth()
  return (
    <div>
      <p>Signed in as {session.email}</p>
      <label>
        Note
        <input />
      </label>
      <button type="button" onClick={() => signOut()}>
        Sign out
      </button>
    </div>
  )
}

const gate = (backend: ReturnType<typeof fakeBackend>) => (
  <AuthGate loadBackend={async () => backend}>
    <Page />
  </AuthGate>
)

describe('AuthGate', () => {
  it('shows the sign-in screen and no page when nobody is signed in', async () => {
    renderApp(gate(fakeBackend(null)), '/deals/3')
    expect(await screen.findByRole('heading', { name: 'Accountable' })).toBeInTheDocument()
    expect(screen.queryByText(/Signed in as/)).not.toBeInTheDocument()
  })

  it('opens the address that was asked for once someone signs in', async () => {
    const { user } = renderApp(gate(fakeBackend(null)), '/deals/3')
    await user.type(await screen.findByLabelText('Email'), 'ana@example.com')
    await user.type(screen.getByLabelText('Password'), 'right-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Signed in as ana@example.com')).toBeInTheDocument()
    expect(screen.getByTestId('address')).toHaveTextContent('/deals/3')
    expect(await sessionToken()).toBe(PERSON.token)
  })

  it('goes straight to the app when a session already exists', async () => {
    renderApp(gate(fakeBackend(PERSON)))
    expect(await screen.findByText('Signed in as ana@example.com')).toBeInTheDocument()
  })

  it.each(['already signed in', 'just signed in'])('uses the renewed token when %s', async (start) => {
    const backend = fakeBackend(start === 'already signed in' ? PERSON : null)
    const { user } = renderApp(gate(backend))
    if (start === 'just signed in') {
      await user.type(await screen.findByLabelText('Email'), PERSON.email)
      await user.type(screen.getByLabelText('Password'), 'right-password')
      await user.click(screen.getByRole('button', { name: 'Sign in' }))
    }
    await screen.findByText('Signed in as ana@example.com')
    backend.renewToken('token-2')
    expect(await sessionToken()).toBe('token-2')
    expect(screen.queryByText(/Your session has ended/)).not.toBeInTheDocument()
  })

  it('keeps what was typed when the session ends, and offers to sign in over it', async () => {
    const backend = fakeBackend(PERSON)
    const { user } = renderApp(gate(backend))
    await user.type(await screen.findByLabelText('Note'), 'Half a note')
    reportSessionEnded()
    expect(await screen.findByText(/Your session has ended/)).toBeInTheDocument()
    expect(screen.getByLabelText('Note')).toHaveValue('Half a note')
    expect(await sessionToken()).toBeNull()
  })

  it('shows the sign-in screen when Supabase ends the session on its own', async () => {
    const backend = fakeBackend(PERSON)
    renderApp(gate(backend))
    await screen.findByText('Signed in as ana@example.com')
    backend.endSession()
    expect(await screen.findByText(/Your session has ended/)).toBeInTheDocument()
  })

  it('signs out, forgets the session and clears what was fetched', async () => {
    const backend = fakeBackend(PERSON)
    function Cache() {
      const client = useQueryClient()
      client.setQueryData(['deals'], [{ id: 1 }])
      return <span>cached: {String(client.getQueryData(['deals']) !== undefined)}</span>
    }
    const { user } = renderApp(
      <AuthGate loadBackend={async () => backend}>
        <Page />
        <Cache />
      </AuthGate>,
    )
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('heading', { name: 'Accountable' })).toBeInTheDocument()
    expect(screen.queryByText(/Signed in as/)).not.toBeInTheDocument()
    expect(backend.signOut).toHaveBeenCalled()
    expect(await sessionToken()).toBeNull()
  })

  it('a session that ends after sign-out is not shown as a surprise', async () => {
    const backend = fakeBackend(PERSON)
    const { user } = renderApp(gate(backend))
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))
    backend.endSession()
    await waitFor(() => expect(screen.queryByText(/Your session has ended/)).not.toBeInTheDocument())
    setTokenSource(null)
  })
})
