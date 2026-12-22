import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../test/app'
import { SignInScreen } from './SignInScreen'
import { WRONG_CREDENTIALS } from './session'

describe('the sign-in screen', () => {
  it('asks for an email and a password, and offers no sign-up', () => {
    renderApp(<SignInScreen onSignIn={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Accountable' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByText(/sign up|create an account|register/i)).not.toBeInTheDocument()
  })

  it('shows the message for a wrong password and keeps the email', async () => {
    const { SignInFailed } = await import('./session')
    const onSignIn = vi.fn(async () => {
      throw new SignInFailed(WRONG_CREDENTIALS)
    })
    const { user } = renderApp(<SignInScreen onSignIn={onSignIn} />)
    await user.type(screen.getByLabelText('Email'), 'ana@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(WRONG_CREDENTIALS)
    expect(screen.getByLabelText('Email')).toHaveValue('ana@example.com')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('says sign-in is unreachable for anything other than a refused password', async () => {
    const onSignIn = vi.fn(async () => {
      throw new TypeError('network down')
    })
    const { user } = renderApp(<SignInScreen onSignIn={onSignIn} />)
    await user.type(screen.getByLabelText('Email'), 'ana@example.com')
    await user.type(screen.getByLabelText('Password'), 'anything')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent("can't reach its sign-in service")
  })

  it('explains an ended session when it opens over the app', () => {
    renderApp(<SignInScreen variant="dialog" onSignIn={vi.fn()} />)
    expect(screen.getByText(/Your session has ended/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  })

  it("waits while signing in, so it can't be sent twice", async () => {
    let finish = () => {}
    const onSignIn = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    const { user } = renderApp(<SignInScreen onSignIn={onSignIn} />)
    await user.type(screen.getByLabelText('Email'), 'ana@example.com')
    await user.type(screen.getByLabelText('Password'), 'right')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled()
    finish()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled())
  })
})
