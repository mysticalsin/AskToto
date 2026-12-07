import type { StreamCallbacks } from './types'

/**
 * Wraps stream callbacks so a failed provider that already emitted tokens
 * can restart the UI stream before the next provider is tried.
 */
export function wrapCallbacksForFallback(callbacks: StreamCallbacks): {
  wrapped: StreamCallbacks
  notifyProviderFailed: () => void
} {
  let emitted = false

  return {
    wrapped: {
      onChunk: (chunk: string) => {
        emitted = true
        callbacks.onChunk(chunk)
      },
      onComplete: callbacks.onComplete,
      onError: callbacks.onError,
      onStreamRestart: callbacks.onStreamRestart,
    },
    notifyProviderFailed: () => {
      if (!emitted) return
      emitted = false
      callbacks.onStreamRestart?.()
    },
  }
}
