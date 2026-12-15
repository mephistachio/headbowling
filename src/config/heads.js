// Names and descriptions live in src/i18n under head.<id>.name / head.<id>.desc.
// mass/lin/ang: body physics; speed: speed-assist multiplier; steer: steering multiplier; hook: multiplier on the lane hook force (fast, light heads need more to curve visibly).
// nose: physical nose (bounces); wig: wig shape; prosthetic: nose that falls off mid-track.
export const HEADS = Object.freeze([
  {
    id: 'peasant', emoji: '🧑‍🌾',
    nose: true, skin: 0xf0c29a, hair: 0x5a3a22,
    mass: 4, lin: 0.03, ang: 0.08, speed: 1, steer: 1, hook: 1
  },
  {
    id: 'marquis', emoji: '🎩',
    noseHole: true, prosthetic: true, skin: 0xe4c9ae, hair: 0xe8e2d4,
    mass: 3.5, lin: 0.01, ang: 0.03, speed: 1.3, steer: 0.85, hook: 2
  },
  {
    id: 'antoinette', emoji: '👑',
    nose: true, wig: true, skin: 0xf5d5bd, hair: 0xf2eee6,
    mass: 5.5, lin: 0.12, ang: 0.15, speed: 0.9, steer: 1.1, hook: 1
  }
]);
