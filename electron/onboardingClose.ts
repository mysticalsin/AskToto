/**
 * Closing the onboarding window used to destroy it without ever creating
 * the overlay. The app stayed in the tray, but Assist/recording had no
 * window and tray "Show Overlay" did nothing.
 *
 * Convert that close into finishOnboarding() unless:
 * - the overlay already exists (happy path already called finishOnboarding)
 * - we are already finishing (re-entrant close from finishOnboarding itself)
 * - the app is quitting (must not recreate the overlay and block shutdown)
 */
export function shouldFinishOnboardingOnClose(
  overlayExists: boolean,
  finishing: boolean,
  quitting = false
): boolean {
  return !overlayExists && !finishing && !quitting
}
