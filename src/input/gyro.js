/** Device orientation. On iOS permission can only be requested from a user gesture. */
export function createGyro(win = globalThis.window) {
  const state = { on: false, g: 0, b: 0, g0: 0, b0: 0 };
  let listening = false;

  function onOrient(e) {
    if (e.gamma == null) return;
    state.on = true; state.g = e.gamma; state.b = e.beta;
  }

  /** Returns 'ok' | 'already' | 'unsupported' | 'denied' | 'error'. */
  async function enable() {
    if (listening) return 'already';
    const DOE = win && win.DeviceOrientationEvent;
    if (!DOE) return 'unsupported';
    try {
      if (typeof DOE.requestPermission === 'function') {
        const r = await DOE.requestPermission();
        if (r !== 'granted') return 'denied';
      }
      win.addEventListener('deviceorientation', onOrient);
      listening = true;
      return 'ok';
    } catch (_) {
      return 'error';
    }
  }

  /** Current tilt becomes zero, so you can play in any posture. */
  function calibrate() { state.g0 = state.g; state.b0 = state.b; }

  return { state, enable, calibrate };
}
