/**
 * Thin wrapper over the HUD and overlay so game logic never touches the DOM directly.
 * Every method tolerates a missing element, so tests and older markup never crash the game.
 */
export function createDom(doc) {
  const $ = id => doc.getElementById(id);
  const overlay = $('overlay');
  let toastTimer = 0;

  return {
    overlay,
    hud(on) { $('hud')?.classList.toggle('hidden', !on); },
    power(on) {
      $('power')?.classList.toggle('hidden', !on);
      if (!on) this.spin(0);
    },
    powerLevel(pct) { const fill = $('power')?.firstElementChild; if (fill) fill.style.height = pct + '%'; },
    /** Golden band on the rope meter. zone: { min, max } as 0..1. */
    zone(zone) {
      const band = $('power')?.querySelector('.zone');
      if (!band) return;
      band.style.bottom = (zone.min * 100).toFixed(1) + '%';
      band.style.height = ((zone.max - zone.min) * 100).toFixed(1) + '%';
    },
    /** Meter state while pulling: 'below' | 'golden' | 'above', plus strain 0..1. */
    meter(kind, strain) {
      const el = $('power');
      if (!el) return;
      el.classList.toggle('golden', kind === 'golden');
      el.classList.toggle('strain', kind === 'above' && strain > 0);
      el.style.setProperty('--strain', strain.toFixed(2));
    },
    /** Spin preview arrow. v -1..1; 0 hides it. */
    spin(v) {
      const el = $('spin');
      if (!el) return;
      const on = Math.abs(v) > 0.01;
      el.classList.toggle('hidden', !on);
      if (on) {
        el.style.setProperty('--dir', v < 0 ? -1 : 1);
        el.style.setProperty('--amount', Math.abs(v).toFixed(2));
      }
    },
    /** One-time coach hint on the rope screen. Pass null to hide it. */
    coach(text) {
      const el = $('coach');
      if (!el) return;
      if (text) el.textContent = text;
      el.classList.toggle('hidden', !text);
      $('hint')?.classList.toggle('under-coach', !!text);   // the coach says nearly the same thing: hide the HUD line while it is up
    },
    progress(pct) { const fill = $('progress')?.firstElementChild; if (fill) fill.style.width = pct.toFixed(1) + '%'; },
    level(text) { const el = $('level'); if (el) el.textContent = text; },
    hint(text) { const el = $('hint'); if (el) el.textContent = text; },
    toast(text) {
      const el = $('toast');
      if (!el) return;
      el.textContent = text;
      el.classList.add('on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('on'), 1600);
    },
    show(html) { overlay.innerHTML = html; overlay.classList.remove('hidden'); },
    hide() { overlay.classList.add('hidden'); },
    on(selector, handler) { overlay.querySelectorAll(selector).forEach(b => b.addEventListener('click', () => handler(b))); }
  };
}
