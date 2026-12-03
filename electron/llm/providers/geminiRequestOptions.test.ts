import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  GEMINI_REQUEST_TIMEOUT_MS,
  geminiRequestOptions,
  throwIfAborted,
} from './geminiRequestOptions.ts'

describe('geminiRequestOptions', () => {
  it('always sets a 60s timeout so Gemini cannot hang Assist', () => {
    const opts = geminiRequestOptions()
    assert.equal(opts.timeout, 60_000)
    assert.equal(opts.timeout, GEMINI_REQUEST_TIMEOUT_MS)
    assert.equal(opts.signal, undefined)
  })

  it('forwards the abort signal used by LLMRouter', () => {
    const controller = new AbortController()
    const opts = geminiRequestOptions(controller.signal)
    assert.equal(opts.signal, controller.signal)
    assert.equal(opts.timeout, GEMINI_REQUEST_TIMEOUT_MS)
  })
})

describe('throwIfAborted', () => {
  it('does nothing when the signal is live', () => {
    const controller = new AbortController()
    assert.doesNotThrow(() => throwIfAborted(controller.signal))
  })

  it('throws AbortError so LLMRouter treats a cancelled Gemini call as user abort', () => {
    const controller = new AbortController()
    controller.abort()
    assert.throws(
      () => throwIfAborted(controller.signal),
      (err: unknown) => err instanceof Error && err.name === 'AbortError'
    )
  })
})
