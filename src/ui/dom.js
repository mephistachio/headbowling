/** Thin wrapper over the HUD and overlay so game logic never touches the DOM directly. */
export function createDom(doc) {
  const $ = id => doc.getElementById(id);
  const overlay = $('overlay');
  let toastTimer = 0;

  return {
    overlay,
    hud(on) { $('hud').classList.toggle('hidden', !on); },
    power(on) { $('power').classList.toggle('hidden', !on); },
    powerLevel(pct) { $('power').firstElementChild.style.height = pct + '%'; },
    progress(pct) { $('progress').firstElementChild.style.width = pct.toFixed(1) + '%'; },
    level(text) { $('level').textContent = text; },
    hint(text) { $('hint').textContent = text; },
    toast(text) {
      const el = $('toast');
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
