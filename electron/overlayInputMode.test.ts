import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { shouldKeepOverlayFocusable } from './overlayInputMode.ts'

describe('shouldKeepOverlayFocusable', () => {
  it('keeps the overlay focusable while hovering (passthrough off)', () => {
    assert.equal(shouldKeepOverlayFocusable(false, false), true)
    assert.equal(shouldKeepOverlayFocusable(false, true), true)
  })

  it('keeps the overlay focusable after mouse-leave if it still has keyboard focus', () => {
    assert.equal(shouldKeepOverlayFocusable(true, true), true)
  })

  it('drops focusable on mouse-leave when the overlay is not focused', () => {
    assert.equal(shouldKeepOverlayFocusable(true, false), false)
  })
})
