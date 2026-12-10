import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { contentProtectionEnabled } from './contentProtection.ts'

describe('contentProtectionEnabled', () => {
  it('defaults to on when the setting has never been saved', () => {
    assert.equal(contentProtectionEnabled(undefined), true)
    assert.equal(contentProtectionEnabled(null), true)
  })

  it('honors an explicit off value so dashboard/overlay stay in sync', () => {
    assert.equal(contentProtectionEnabled(false), false)
    assert.equal(contentProtectionEnabled(true), true)
  })

  it('ignores garbage stored values instead of disabling protection', () => {
    assert.equal(contentProtectionEnabled('false'), true)
    assert.equal(contentProtectionEnabled(0), true)
  })
})
