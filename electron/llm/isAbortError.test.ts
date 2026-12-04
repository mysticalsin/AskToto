import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isAbortError, shouldAbandonProviderAttempt } from './isAbortError.ts'

describe('isAbortError', () => {
  it('recognizes a DOM AbortError', () => {
    const err = new Error('Aborted')
    err.name = 'AbortError'
    assert.equal(isAbortError(err), true)
  })

  it('recognizes Anthropic APIUserAbortError so cancelled Assist does not fall back', () => {
    const err = new Error('Request was aborted.')
    err.name = 'APIUserAbortError'
    assert.equal(isAbortError(err), true)
  })

  it('does not treat a normal API failure as abort', () => {
    const err = new Error('rate limited')
    err.name = 'Error'
    assert.equal(isAbortError(err), false)
    assert.equal(isAbortError(null), false)
    assert.equal(isAbortError('aborted'), false)
  })
})

describe('shouldAbandonProviderAttempt', () => {
  it('abandons when the captured abort signal has fired even if the provider returned', () => {
    const controller = new AbortController()
    controller.abort()
    assert.equal(shouldAbandonProviderAttempt(undefined, controller.signal), true)
  })

  it('abandons when Anthropic throws APIUserAbortError', () => {
    const controller = new AbortController()
    const err = new Error('Request was aborted.')
    err.name = 'APIUserAbortError'
    assert.equal(shouldAbandonProviderAttempt(err, controller.signal), true)
  })

  it('continues the fallback chain on a real provider failure', () => {
    const controller = new AbortController()
    const err = new Error('401 Unauthorized')
    assert.equal(shouldAbandonProviderAttempt(err, controller.signal), false)
  })
})
