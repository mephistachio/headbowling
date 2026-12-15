// Source language. Translations (uk, es) will be added as sibling files with the same keys.
export default {
  'game.title': 'Head Bowling',

  'menu.intro': 'Pull the rope, let the blade drop and roll the head into the pins. You get three heads per track to knock down all 10.',
  'menu.controlsTouch': 'Tilt your phone to steer, holding it upright. Your finger works too.',
  'menu.controlsDesktop': 'On desktop: hold Space to pull the rope, hold ← or → as you let go for spin, arrow keys ← → to steer.',

  'picker.intro': 'Three heads for 10 pins. Choose which one goes first.',
  'picker.stats': 'Pins standing: {standing}. Heads left: {heads}.',
  'picker.chooseNext': '{standing} still standing. Choose the next head.',

  'button.menu': 'Menu',
  'button.retry': 'Try again',
  'button.next': 'Next track',

  'hud.levelHead': '{level}, head {n} of {total}',
  'hint.aimTouch': 'Drag down to pull the rope and let go in the gold zone. Drag sideways for spin.',
  'hint.aimDesktop': 'Hold Space and let go in the gold zone. Hold ← or → as you let go for spin.',
  'coach.spinTouch': 'Drag down to pull. Swipe sideways while pulling to curve the head.',
  'coach.spinDesktop': 'Hold Space to pull. Hold ← or → as you let go to curve the head.',
  'hint.strain': 'The rope is straining! Let go!',
  'hint.rollGyro': 'Tilt your phone to steer',
  'hint.rollTouch': 'Hold your finger on the left or right',
  'hint.rollDesktop': '← → to steer, ↑ to push',
  'hint.knocked': 'Knocked: {n}/{total}',

  'toast.pullRope': 'Pull the rope down',
  'toast.noGyro': 'Tilt is unavailable, steer with your finger',
  'toast.noseOff': 'The nose fell off!',
  'toast.cleanDrop': 'Clean drop!',
  'toast.ropeSnapped': 'The rope snapped!',

  'toast.gutter': 'Gutter!',
  'toast.backOnLane': 'Back on the lane!',
  // one line per open track when the head falls off the lane: laneEdge.fell.<level id>; laneEdge.fell.default is the fallback
  'laneEdge.fell.bridge': 'Into the moat!',
  'laneEdge.fell.default': 'Lost!',

  'reason.fell': 'The head rolled off the track. Keep it closer to the centre on bends.',
  'reason.stopped': 'The head stopped. Raise the blade higher for more speed.',

  'result.strike': 'Strike!',
  'result.spare': 'Spare!',
  'result.cleared': 'All pins down',
  'result.headsOut': 'Out of heads',
  'result.didNotMakeIt': "Didn't make it",
  'result.knocked': 'Knocked {n}',
  'result.missed': 'Missed the pins',
  'result.winText': '{stars}<br>Heads used: {used}. {next}',
  'result.nextUnlocked': 'Next track unlocked.',
  'result.lastTrack': 'That was the last track of the prototype.',
  'result.loseText': '{reason}{standing} still standing. Try again with a different head order.',

  'head.peasant.name': 'Peasant',
  'head.peasant.desc': 'His nose makes him bounce on every turn. Average speed, predictable.',
  'head.marquis.name': 'The Noseless Marquis',
  'head.marquis.desc': 'Syphilis took his nose, so he starts with a silver prosthetic. Once it falls off, the head races smoothly and fastest of all, but is hard to hold.',
  'head.antoinette.name': 'Marie Antoinette',
  'head.antoinette.desc': 'The towering wig slows her down, but she almost never rolls off the track.',

  'level.castle.name': 'Track 1 · Castle Courtyard',
  'level.market.name': 'Track 2 · Market Square',
  'level.bridge.name': 'Track 3 · Moat Bridge'
};
