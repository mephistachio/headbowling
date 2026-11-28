import { t, headName, headDesc, levelName } from '../i18n/index.js';

/** Menu, head picker and result screens. Markup and handlers only. */

export function showMenu(dom, { levels, unlocked, isTouch, onStart }) {
  const best = Math.min(unlocked, levels.length) - 1;
  const buttons = levels.map((l, i) => {
    const open = i < unlocked;
    return `<button class="btn ${i === best ? '' : 'ghost'}" data-l="${i}" ${open ? '' : 'disabled'}>${open ? '' : '🔒 '}${levelName(l)}</button>`;
  }).join('');
  dom.show(`<div class="card">
    <h1>${t('game.title')}</h1>
    <p>${t('menu.intro')}</p>
    <div class="levels">${buttons}</div>
    <p class="small">${t(isTouch ? 'menu.controlsTouch' : 'menu.controlsDesktop')}</p>
  </div>`);
  dom.on('[data-l]', b => onStart(+b.dataset.l));
}

export function showHeadPicker(dom, { title, text, standing, heads, headsLeft, onPick, onMenu }) {
  const list = headsLeft.map(k => {
    const H = heads[k];
    return `<button class="btn ghost head" data-h="${k}"><b>${H.emoji} ${headName(H)}</b><span>${headDesc(H)}</span></button>`;
  }).join('');
  dom.show(`<div class="card">
    <h2>${title}</h2>
    <p>${text}</p>
    <p class="small">${t('picker.stats', { standing, heads: headsLeft.length })}</p>
    <div class="levels">${list}</div>
    <button class="btn ghost" data-a="menu">${t('button.menu')}</button>
  </div>`);
  dom.on('[data-h]', b => onPick(+b.dataset.h));
  dom.on('[data-a="menu"]', onMenu);
}

export function showResult(dom, { title, score, text, hasNext, onNext, onRetry, onMenu }) {
  dom.show(`<div class="card">
    <h2>${title}</h2>
    ${score != null ? `<div class="score">${score}/10</div>` : ''}
    <p>${text}</p>
    ${hasNext ? `<button class="btn" data-a="next">${t('button.next')}</button>` : ''}
    <button class="btn ${hasNext ? 'ghost' : ''}" data-a="retry">${t('button.retry')}</button>
    <button class="btn ghost" data-a="menu">${t('button.menu')}</button>
  </div>`);
  dom.on('[data-a="retry"]', onRetry);
  dom.on('[data-a="menu"]', onMenu);
  if (hasNext) dom.on('[data-a="next"]', onNext);
}
