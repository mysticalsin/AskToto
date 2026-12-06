import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { shouldFinishOnboardingOnClose } from './onboardingClose.ts'

describe('shouldFinishOnboardingOnClose', () => {
  it('finishes onboarding when the user closes the window before overlay exists', () => {
    assert.equal(shouldFinishOnboardingOnClose(false, false), true)
  })

  it('does not re-enter while finishOnboarding is already closing the window', () => {
    assert.equal(shouldFinishOnboardingOnClose(false, true), false)
  })

  it('lets the window close after the overlay was created by finish-onboarding', () => {
    assert.equal(shouldFinishOnboardingOnClose(true, false), false)
    assert.equal(shouldFinishOnboardingOnClose(true, true), false)
  })

  it('does not recreate the overlay while the app is quitting', () => {
    assert.equal(shouldFinishOnboardingOnClose(false, false, true), false)
  })
})
