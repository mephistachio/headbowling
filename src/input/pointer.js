export function attachPointer(el, game) {
  el.addEventListener('pointerdown', e => {
    if (el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } }
    game.pointerDown(e.clientX, e.clientY);
  });
  el.addEventListener('pointermove', e => game.pointerMove(e.clientX, e.clientY));
  el.addEventListener('pointerup', () => game.pointerUp());
  el.addEventListener('pointercancel', () => game.pointerUp());
}
