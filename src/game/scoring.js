import { PIN_COUNT } from '../config/constants.js';

export function stars(used, totalHeads) {
  const filled = Math.max(0, totalHeads + 1 - used);
  return '★'.repeat(filled) + '☆'.repeat(totalHeads - filled);
}

/** i18n key for the win title, bowling style. */
export function winTitleKey(used) {
  return used === 1 ? 'result.strike' : used === 2 ? 'result.spare' : 'result.cleared';
}

/**
 * What happens after an attempt. Returns i18n keys, not text.
 * standing: pins still up; knockedNow: pins knocked by this attempt.
 */
export function evaluateAttempt({ standing, knockedNow, headsLeft, used, totalHeads, levelIdx, levelCount, unlocked, reason = null }) {
  if (standing === 0) {
    const hasNext = levelIdx + 1 < levelCount;
    return {
      type: 'win',
      titleKey: winTitleKey(used), titleParams: {},
      stars: stars(used, totalHeads),
      score: PIN_COUNT,
      hasNext,
      unlocked: hasNext ? Math.max(unlocked, levelIdx + 2) : unlocked
    };
  }
  if (headsLeft === 0) {
    return { type: 'lose', titleKey: 'result.headsOut', titleParams: {}, score: PIN_COUNT - standing, standing, reason, unlocked };
  }
  return {
    type: 'next',
    titleKey: reason ? 'result.didNotMakeIt' : knockedNow ? 'result.knocked' : 'result.missed',
    titleParams: { n: knockedNow },
    standing, reason, unlocked
  };
}
