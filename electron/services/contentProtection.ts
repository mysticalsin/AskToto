/**
 * Undetectable mode must be a single boolean. Dashboard General, overlay,
 * and Shortcuts each had their own React state and never persisted, so
 * turning it off in Settings left the overlay icon showing ON while
 * screen-share protection was actually disabled.
 */
export function contentProtectionEnabled(value: unknown, fallback = true): boolean {
  return typeof value === 'boolean' ? value : fallback
}
