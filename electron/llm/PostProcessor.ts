import type { IntentType } from './IntentClassifier'

/**
 * Sanitizes and formats LLM responses.
 * Strips filler prefixes and cleans markdown artifacts.
 * Intent is accepted for call-site compatibility; conciseness is left to the prompt.
 */
export class PostProcessor {
  process(response: string, _intent: IntentType): string {
    let result = response

    // 1. Strip common LLM filler prefixes
    result = result.replace(/^(Sure|Of course|Certainly|Absolutely|Great question)[!,.]?\s*/i, '')
    result = result.replace(/^(Here'?s?|I'?d suggest|Let me|I think)\s+(a|the|my|some|that|you)?\s*/i, '')
    result = result.replace(/^(Based on (the|what I|your)|Looking at (the|your)|From (the|what))\s+/i, '')

    // 2. Clean up markdown artifacts
    result = result.replace(/```\n\n```/g, '')  // empty code blocks
    result = result.replace(/\n{3,}/g, '\n\n')   // excessive newlines
    result = result.replace(/^\n+/, '')           // leading newlines
    result = result.replace(/\n+$/, '')           // trailing newlines

    // Do not slice on /[^.!?]+/ — that splits version numbers, URLs, and
    // identifiers (e.g. "v1.2.3", "api.example.com") and was applied to every
    // unprompted Assist via IntentClassifier's question_answer default, so the
    // persisted meeting record was a garbled prefix of the streamed answer.
    // Conciseness is enforced in the system prompt instead.

    // Ensure code blocks are properly closed
    result = this.ensureCodeBlocksClosed(result)

    return result.trim()
  }

  private ensureCodeBlocksClosed(text: string): string {
    const backtickCount = (text.match(/```/g) || []).length
    if (backtickCount % 2 !== 0) {
      return text + '\n```'
    }
    return text
  }
}
