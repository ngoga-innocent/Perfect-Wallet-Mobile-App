/**
 * Lightweight bridge between the non-React API layer and the UI.
 *
 * The base query runs outside React, so it cannot show an alert or navigate.
 * When a session can no longer be recovered it calls `emitSessionExpired`,
 * and `SessionExpiredListener` (mounted in the root layout) shows the error
 * and returns the user to the login screen.
 */

type SessionExpiredListener = (message: string) => void;

const listeners = new Set<SessionExpiredListener>();

/**
 * Several requests can fail with 401 at the same time (for example the
 * dashboard fires multiple queries). We only want one "session expired"
 * alert and one redirect, so duplicate events inside this window are ignored.
 */
const NOTICE_THROTTLE_MS = 2000;

let lastEmittedAt = 0;

export const SESSION_EXPIRED_MESSAGE =
  "Your session has expired. Please sign in again.";

export function subscribeToSessionExpired(listener: SessionExpiredListener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function emitSessionExpired(
  message: string = SESSION_EXPIRED_MESSAGE,
) {
  const now = Date.now();

  if (now - lastEmittedAt < NOTICE_THROTTLE_MS) {
    return;
  }

  lastEmittedAt = now;

  listeners.forEach((listener) => {
    try {
      listener(message);
    } catch (error) {
      console.error("Session expiry listener failed:", error);
    }
  });
}
