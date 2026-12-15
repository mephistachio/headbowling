// Names live in src/i18n under level.<id>.name.
// segs: segment count; amp/freq: curviness; slope: downhill grade; bump: hills; width: track width.
// laneEdge: 'gutter' (channels on both sides of the bowling lane) or 'open' (no rails, a head can fall off). GDD -> "Lane edges".
export const LEVELS = Object.freeze([
  { id: 'castle', segs: 55, amp: 2.0, freq: 0.06,  slope: 0.09,  bump: 0.0, width: 3.6, laneEdge: 'gutter' },
  { id: 'market', segs: 60, amp: 3.4, freq: 0.085, slope: 0.095, bump: 0.4, width: 3.5, laneEdge: 'gutter' },
  { id: 'bridge', segs: 75, amp: 4.6, freq: 0.1,   slope: 0.095, bump: 0.7, width: 3.1, laneEdge: 'open' }
]);
