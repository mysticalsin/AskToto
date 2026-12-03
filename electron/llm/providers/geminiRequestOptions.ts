/** Match OpenAI/Anthropic/Kimi client timeouts so Gemini cannot hang Assist indefinitely. */
export const GEMINI_REQUEST_TIMEOUT_MS = 60_000

export interface GeminiRequestOptions {
  timeout: number
  signal?: AbortSignal
}

export function geminiRequestOptions(signal?: AbortSignal): GeminiRequestOptions {
  return signal ? { timeout: GEMINI_REQUEST_TIMEOUT_MS, signal } : { timeout: GEMINI_REQUEST_TIMEOUT_MS }
}

export function throwIfAborted(signal: AbortSignal): void {
  if (!signal.aborted) return
  const err = new Error('Aborted')
  err.name = 'AbortError'
  throw err
}
