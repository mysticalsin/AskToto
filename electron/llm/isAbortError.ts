/**
 * True when a provider failed because the user (or a newer Assist call)
 * cancelled the request — not because the model/API is broken.
 *
 * Anthropic's SDK rejects aborted streams with APIUserAbortError, not
 * DOMException AbortError. Treating that as a normal failure makes
 * LLMRouter fall through to the next provider while a newer request is
 * already streaming, mixing both answers in the overlay.
 */
export function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const name = (err as { name?: unknown }).name
  return name === 'AbortError' || name === 'APIUserAbortError'
}

/** Stop the fallback chain: the attempt was cancelled, not a provider outage. */
export function shouldAbandonProviderAttempt(err: unknown | undefined, signal: AbortSignal): boolean {
  return signal.aborted || isAbortError(err)
}
