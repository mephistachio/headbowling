// @vitest-environment jsdom
// The whole game with a DOM but no WebGL: menu → head picker → guillotine → rolling → result.
import { describe, it, expect, beforeEach } from 'vitest';
import { createGame } from '../src/game/game.js';
import { autopilot } from '../src/sim/simulate.js';

const MARKUP = `
  <div id="stage"></div>
  <div id="hud" class="hidden"><div id="level"></div><div id="hint"></div><div id="progress"><i></i></div></div>
  <div id="power" class="hidden"><i></i></div>
  <div id="overlay"></div><div id="toast"></div>`;

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const click = sel => document.querySelector(`#overlay ${sel}`).click();
const DT = 1 / 60;

function drive(game, maxSeconds, until) {
  const G = game.internals, S = game.state;
  for (let t = 0; t < maxSeconds; t += DT) {
    if (G.headBody && (S.phase === 'roll' || S.phase === 'bowl')) {
      const { s } = autopilot({ pos: G.headBody.position, vel: G.headBody.velocity, pts: G.pts, idx: S.idx, fwd: { x: 0, z: -1, ...game.internals.rigFwd }, phase: S.phase, laneStart: G.laneStart });
      game.setKey('left', s < -0.25);
      game.setKey('right', s > 0.25);
    }
    game.tick(DT);
    if (until()) return true;
  }
  return false;
}

function throwHead(game, { lift }) {
  const pullTo = 1000 * 0.45 * lift; // viewport height is 1000
  game.pointerDown(100, 100);
  game.pointerMove(100, 100 + pullTo);
  game.tick(DT);
  game.pointerUp();
}

describe('game from menu to result', () => {
  let game, storage;
  beforeEach(() => {
    document.body.innerHTML = MARKUP;
    storage = memory();
    game = createGame({ doc: document, storage, viewport: () => ({ w: 400, h: 1000 }), rng: () => 0.5 });
    game.init();
  });

  it('menu shows three tracks with only the first unlocked', () => {
    expect(game.state.phase).toBe('menu');
    const btns = document.querySelectorAll('#overlay [data-l]');
    expect(btns).toHaveLength(3);
    expect(btns[0].disabled).toBe(false);
    expect(btns[1].disabled).toBe(true);
  });

  it('choosing a track opens a picker with three heads', () => {
    click('[data-l="0"]');
    expect(game.state.phase).toBe('pick');
    expect(document.querySelectorAll('#overlay [data-h]')).toHaveLength(3);
  });

  it('rope: pull down to raise the blade; a tiny pull does not drop it', () => {
    click('[data-l="0"]');
    click('[data-h="0"]');
    expect(game.state.phase).toBe('aim');
    game.pointerDown(100, 100);
    game.pointerMove(100, 110);
    game.pointerUp();
    expect(game.state.phase).toBe('aim');           // below the minimum
    expect(document.getElementById('toast').textContent).toContain('rope');
    throwHead(game, { lift: 0.8 });
    expect(game.state.phase).toBe('drop');
    expect(game.state.dropLift).toBeCloseTo(0.8, 2);
  });

  it('a full attempt ends in the head picker or the result screen', () => {
    click('[data-l="0"]');
    click('[data-h="0"]');
    throwHead(game, { lift: 0.5 });
    const done = drive(game, 60, () => ['pick', 'result'].includes(game.state.phase));
    expect(done).toBe(true);
    expect(game.state.used).toBe(1);
    expect(game.state.headsLeft).toEqual([1, 2]);
    // the used head is gone from the list
    if (game.state.phase === 'pick') expect(document.querySelector('#overlay [data-h="0"]')).toBeNull();
  });

  it("the marquis's nose falls off and becomes a separate body", () => {
    click('[data-l="0"]');
    click('[data-h="1"]');
    throwHead(game, { lift: 0.5 });
    const dropped = drive(game, 40, () => game.internals.noseObj !== null);
    expect(dropped).toBe(true);
    expect(game.state.noseOff).toBe(true);
    expect(game.internals.headBody.shapes).toHaveLength(3);
    expect(document.getElementById('toast').textContent).toBe('The nose fell off!');
  });

  it('three heads in a row finish the track, and a win unlocks the next one', () => {
    click('[data-l="0"]');
    for (const h of [1, 0, 2]) {
      if (game.state.phase !== 'pick') break;
      click(`[data-h="${h}"]`);
      throwHead(game, { lift: 0.3 });
      drive(game, 60, () => ['pick', 'result'].includes(game.state.phase));
    }
    expect(game.state.phase).toBe('result');
    const won = game.internals.pins.length === 0;
    expect(storage.getItem('headbowl-unlocked')).toBe(won ? '2' : null);
  });
});
