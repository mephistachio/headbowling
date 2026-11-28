const KEYMAP = {
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down'
};

export function attachKeyboard(target, game) {
  target.addEventListener('keydown', e => {
    if (KEYMAP[e.key]) { game.setKey(KEYMAP[e.key], true); e.preventDefault(); }
    if (e.code === 'Space') { e.preventDefault(); game.spaceDown(); }
  });
  target.addEventListener('keyup', e => {
    if (KEYMAP[e.key]) game.setKey(KEYMAP[e.key], false);
    if (e.code === 'Space') game.spaceUp();
  });
}
