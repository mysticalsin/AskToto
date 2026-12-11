/**
 * Gemini's streaming SDK throws from chunk.text() when a chunk has no text
 * parts — typically the trailing finishReason chunk, or a safety-blocked
 * candidate. Calling text() unguarded aborts streamChat after tokens were
 * already shown, so LLMRouter treats a successful answer as a provider
 * failure (error overlay / fallback mix).
 */
export interface GeminiStreamChunk {
  text?: () => string
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> }
    finishReason?: string
  }>
}

export function geminiChunkText(chunk: GeminiStreamChunk): string {
  try {
    const fromGetter = chunk.text?.()
    if (typeof fromGetter === 'string' && fromGetter.length > 0) {
      return fromGetter
    }
  } catch {
    // SDK: "Text not available" when parts are missing
  }

  const parts = chunk.candidates?.[0]?.content?.parts
  if (!parts?.length) return ''
  return parts.map((part) => part.text || '').join('')
}
