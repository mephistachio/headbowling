import { BLADE_LOW } from '../config/constants.js';
import { HEADS } from '../config/heads.js';
import { DEFAULT_ZONE } from './release.js';

export function createState() {
  const S = {
    phase: 'menu',   // menu | pick | aim | drop | roll | bowl | between | result
    t: 0,
    // guillotine
    lift: 0, dragging: false, dragStartX: 0, dragStartY: 0, dragBase: 0,
    bladeY: BLADE_LOW, bladeV: 0, bladeFalling: false, cut: false, dropLift: 0,
    // release (GDD → "Rope tension", "Spin")
    zone: { ...DEFAULT_ZONE }, strainT: 0, spin: 0,
    releaseLift: 0, releaseKind: null, launchMul: 1, launchWobble: 0, dropSpin: 0, glint: 0, ropeSnapped: false,
    // rolling
    idx: 0, stopT: 0, bowlT: 0, rollT: 0,
    // heads
    head: HEADS[0], headsLeft: [], used: 0,
    noseOff: false, nosePending: false, noseAt: 0.5
  };
  const input = { left: false, right: false, up: false, down: false, space: false, touch: false, touchX: 0 };
  return { S, input };
}

export function resetRound(S) {
  Object.assign(S, {
    lift: 0, dragging: false, bladeY: BLADE_LOW, bladeV: 0, bladeFalling: false, cut: false,
    strainT: 0, spin: 0, releaseLift: 0, releaseKind: null, launchMul: 1, launchWobble: 0, dropSpin: 0,
    glint: 0, ropeSnapped: false,
    idx: 0, stopT: 0, bowlT: 0, rollT: 0, nosePending: false
  });
}
