/**
 * Overlay pointer vs keyboard focus.
 *
 * The overlay is a fullscreen transparent window. Mouse-leave on the widget
 * enables click-through so the meeting underneath can be used. That must not
 * call setFocusable(false) while the overlay still has keyboard focus, or
 * keystrokes (typed Assist queries) are delivered to the meeting app.
 */
export function shouldKeepOverlayFocusable(
  passthrough: boolean,
  hasKeyboardFocus: boolean
): boolean {
  if (!passthrough) return true
  return hasKeyboardFocus
}
