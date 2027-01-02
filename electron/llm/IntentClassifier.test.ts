import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { IntentClassifier } from './IntentClassifier.ts'

describe('IntentClassifier', () => {
  const classifier = new IntentClassifier()

  it('does not treat unprompted Assist as question_answer', () => {
    const intent = classifier.classify({
      transcript: 'We should ship the API v1.2.3 patch tomorrow.',
      hasScreenshot: true,
    })
    assert.equal(intent, 'general')
  })

  it('classifies a trailing question in the transcript as question_answer', () => {
    const intent = classifier.classify({
      transcript: 'What is the rollback plan if this fails?',
    })
    assert.equal(intent, 'question_answer')
  })

  it('classifies an explicit "what should I say" query', () => {
    const intent = classifier.classify({
      query: 'What should I say right now?',
      transcript: 'The client asked about pricing.',
    })
    assert.equal(intent, 'what_should_i_say')
  })
})
