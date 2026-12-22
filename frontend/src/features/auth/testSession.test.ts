import { beforeEach, describe, expect, it } from 'vitest'
import { SignInFailed } from './session'
import { TEST_EMAIL, TEST_PASSWORD, testAuthBackend } from './testSession'

describe('the test account', () => {
  beforeEach(() => localStorage.clear())

  it('signs in with its own email and password only', async () => {
    await expect(testAuthBackend.signIn(TEST_EMAIL, 'wrong')).rejects.toBeInstanceOf(SignInFailed)
    const session = await testAuthBackend.signIn(TEST_EMAIL, TEST_PASSWORD)
    expect(session).toMatchObject({ email: TEST_EMAIL, displayName: 'Test Person' })
  })

  it('remembers the session until it signs out', async () => {
    expect(await testAuthBackend.currentSession()).toBeNull()
    await testAuthBackend.signIn(TEST_EMAIL, TEST_PASSWORD)
    expect(await testAuthBackend.currentSession()).not.toBeNull()
    await testAuthBackend.signOut()
    expect(await testAuthBackend.currentSession()).toBeNull()
  })

  it('never ends by itself', () => {
    const stop = testAuthBackend.onSessionEnd(() => {
      throw new Error('should not be called')
    })
    stop()
  })
})
