import { TUNING } from '../config/constants.js';

/**
 * One-time spin coaching: the hint is shown on the first TUNING.coachAttempts attempts a player ever starts.
 * The counter lives in storage under its own key (apart from the 'headbowl-unlocked' save). Pure functions.
 */
export const COACH_KEY = 'headbowl-coach-spin';

export function loadCoachCount(storage) {
  try {
    const n = parseInt(storage?.getItem(COACH_KEY) ?? '0', 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch (_) { return 0; /* storage unavailable, degrade silently */ }
}

export function saveCoachCount(storage, n) {
  try { storage?.setItem(COACH_KEY, String(n)); } catch (_) { /* storage unavailable, degrade silently */ }
}

/** True while the player has started fewer than coachAttempts attempts. */
export function shouldCoach(count, T = TUNING) {
  return count < T.coachAttempts;
}
