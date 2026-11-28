const SAVE_KEY = 'headbowl-unlocked';

export function loadUnlocked(storage) {
  try { return Math.max(1, parseInt(storage?.getItem(SAVE_KEY) || '1', 10) || 1); } catch (_) { return 1; }
}

export function saveUnlocked(storage, n) {
  try { storage?.setItem(SAVE_KEY, String(n)); } catch (_) { /* private mode etc. */ }
}
