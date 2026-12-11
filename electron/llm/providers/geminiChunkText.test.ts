import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { geminiChunkText } from './geminiChunkText.ts'

describe('geminiChunkText', () => {
  it('returns text() when the SDK getter succeeds', () => {
    assert.equal(
      geminiChunkText({ text: () => 'Hello from Gemini' }),
      'Hello from Gemini'
    )
  })

  it('does not throw on a trailing finish chunk with no text parts', () => {
    const chunk = {
      text: () => {
        throw new Error('Text not available. Use candidate.finishReason.')
      },
      candidates: [{ finishReason: 'STOP' }],
    }
    assert.equal(geminiChunkText(chunk), '')
  })

  it('does not throw on a safety-blocked chunk with no parts', () => {
    const chunk = {
      text: () => {
        throw new Error('Text not available.')
      },
      candidates: [{ finishReason: 'SAFETY' }],
    }
    assert.equal(geminiChunkText(chunk), '')
  })

  it('reads candidate parts when text() throws', () => {
    const chunk = {
      text: () => {
        throw new Error('Text not available.')
      },
      candidates: [{ content: { parts: [{ text: 'recovered' }, { text: ' tokens' }] } }],
    }
    assert.equal(geminiChunkText(chunk), 'recovered tokens')
  })

  it('returns empty string for an empty chunk so the stream can continue', () => {
    assert.equal(geminiChunkText({}), '')
    assert.equal(geminiChunkText({ text: () => '' }), '')
  })
})
