export const HEAD_R = 0.5;
export const STEP = 2;            // length of one track segment, metres
export const Y0 = 0;
export const PIN_COUNT = 10;

// guillotine
export const BLADE_LOW = 1.1;
export const BLADE_HIGH = 3.7;
export const CROSS_BOTTOM = 5.22;
export const HEAD_START = Object.freeze({ x: 0, y: HEAD_R + 0.02, z: 0.3 });

// cannon.js collision groups (defaults are group = 1, mask = 1)
export const COLLISION = Object.freeze({
  WORLD: 1,          // track, head, pins
  NOSE: 4,           // detached prosthetic
  WORLD_MASK: 1 | 4  // track and pins see both the head and the prosthetic
});

// every gameplay magic number in one place
export const TUNING = Object.freeze({
  launchBase: 2.5, launchPerLift: 8, launchPop: 1.2,
  bladeGravity: 38, cutHeight: 0.55, bladeRest: 0.3,
  minLift: 0.03, liftDragScreens: 0.45, liftKeySpeed: 0.8,
  steerForce: 18, pushForce: 9, gyroRange: 22,
  assistForce: 14, assistBase: 4.5, assistPerLift: 3.5,
  stopSpeed: 0.4, stopTime: 1.8, fallDepth: 2.5,
  bowlTime: 4.5, bowlEarly: 1.8,
  noseMinTime: 2, noseImpact: 4.5, noseAtMin: 0.3, noseAtRange: 0.35,
  physicsStep: 1 / 60, maxSubSteps: 4,

  // rope tension (GDD → "Rope tension"); pull values are fractions of the full pull, 0..1
  goldenZoneMin: 0.72, goldenZoneMax: 0.88, zoneJitter: 0.04,
  goldenBonus: 0.15,                 // launch and speed-assist multiplier for a clean drop
  strainTime: 1.0, strainDecay: 2,   // seconds above the zone before the rope snaps; decay rate below it
  strainWobble: 0.35, snapWobble: 1, // launch wobble for a strained release (at full strain) and for a snap
  wobbleSideSpeed: 1.6, wobbleSpin: 4,

  // spin (GDD → "Spin")
  spinScreenFraction: 0.25,          // horizontal drag, as a fraction of screen width, for full spin
  spinDeadzone: 0.2,                 // ignore small drift on a normal vertical drag
  hookForce: 13,                     // newtons of sideways force on the lane at full spin
  hookZone: 9,                       // metres from the start of the lane where the hook acts
  laneSteerMul: 0.35,                // steering strength on the lane, so the hook matters

  // coaching and feedback for spin (D-007)
  coachAttempts: 2,                  // the spin hint shows on the first N attempts a player ever starts
  trailSeconds: 1.2, trailWidth: 0.35, trailOpacity: 0.85,   // hook trail behind the head on the lane
  trailMinStep: 0.08, trailMaxPoints: 256                    // metres between trail points; ring buffer size
});
