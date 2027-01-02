import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { PostProcessor } from './PostProcessor.ts'

describe('PostProcessor', () => {
  const processor = new PostProcessor()

  it('does not shred technical Assist answers on every period', () => {
    const response = [
      'Ship API v1.2.3 tonight.',
      'Point DNS at api.example.com.',
      'Set foo.bar.baz to 3.14.',
      'Restart the worker.',
      'Call ops if error.rate exceeds 1.0.',
      'Then verify /health.',
      'Finally post in #launch.',
    ].join(' ')

    const processed = processor.process(response, 'question_answer')
    assert.equal(processed.includes('v1.2.3'), true)
    assert.equal(processed.includes('api.example.com'), true)
    assert.equal(processed.includes('#launch'), true)
    assert.equal(processed, response)
  })

  it('still strips filler prefixes without dropping the rest', () => {
    const processed = processor.process(
      'Sure, roll back to v1.2.3 and then restart.',
      'what_should_i_say'
    )
    assert.equal(processed.startsWith('Sure'), false)
    assert.equal(processed.includes('v1.2.3'), true)
  })
})
