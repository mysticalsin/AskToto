import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { wrapCallbacksForFallback } from './fallbackStream.ts'
import type { StreamCallbacks } from './types.ts'

function collect(): {
  callbacks: StreamCallbacks
  chunks: string[]
  restarts: number
  completed: string[]
  errors: string[]
} {
  const chunks: string[] = []
  const completed: string[] = []
  const errors: string[] = []
  let restarts = 0

  return {
    chunks,
    completed,
    errors,
    get restarts() { return restarts },
    callbacks: {
      onChunk: (c) => chunks.push(c),
      onComplete: (t) => completed.push(t),
      onError: (e) => errors.push(e),
      onStreamRestart: () => {
        restarts++
        chunks.length = 0
      },
    },
  }
}

describe('wrapCallbacksForFallback', () => {
  it('does not restart when the provider failed before emitting tokens', () => {
    const sink = collect()
    const { notifyProviderFailed } = wrapCallbacksForFallback(sink.callbacks)

    notifyProviderFailed()

    assert.equal(sink.restarts, 0)
    assert.deepEqual(sink.chunks, [])
  })

  it('restarts and drops partial output after a provider emitted then failed', () => {
    const sink = collect()
    const { wrapped, notifyProviderFailed } = wrapCallbacksForFallback(sink.callbacks)

    wrapped.onChunk('Hello from OpenAI')
    wrapped.onChunk(' that got cut off')
    assert.deepEqual(sink.chunks, ['Hello from OpenAI', ' that got cut off'])

    notifyProviderFailed()

    assert.equal(sink.restarts, 1)
    assert.deepEqual(sink.chunks, [])
  })

  it('lets the fallback provider stream a clean answer after restart', () => {
    const sink = collect()
    const first = wrapCallbacksForFallback(sink.callbacks)

    first.wrapped.onChunk('partial openai')
    first.notifyProviderFailed()

    const second = wrapCallbacksForFallback(sink.callbacks)
    second.wrapped.onChunk('Full Anthropic answer')
    second.wrapped.onComplete('Full Anthropic answer')

    assert.equal(sink.restarts, 1)
    assert.deepEqual(sink.chunks, ['Full Anthropic answer'])
    assert.deepEqual(sink.completed, ['Full Anthropic answer'])
    assert.deepEqual(sink.errors, [])
  })

  it('does not restart twice if the failed provider never emitted after a prior reset', () => {
    const sink = collect()
    const { wrapped, notifyProviderFailed } = wrapCallbacksForFallback(sink.callbacks)

    wrapped.onChunk('partial')
    notifyProviderFailed()
    notifyProviderFailed()

    assert.equal(sink.restarts, 1)
  })
})
