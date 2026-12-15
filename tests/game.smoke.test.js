// @vitest-environment jsdom
// The whole game with a DOM but no WebGL: menu → head picker → guillotine → rolling → result.
import { describe, it, expect, beforeEach } from 'vitest';
import { createGame } from '../src/game/game.js';
import { autopilot } from '../src/sim/simulate.js';
import { TUNING } from '../src/config/constants.js';

const MARKUP = `
  <div id="stage"></div>
  <div id="hud" class="hidden"><div id="level"></div><div id="hint"></div><div id="progress"><i></i></div></div>
  <div id="power" class="hidden"><i></i><b class="zone"></b></div>
  <div id="spin" class="hidden"></div><div id="coach" class="hidden"></div>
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

function throwHead(game, { lift, dx = 0 }) {
  const pullTo = 1000 * 0.45 * lift; // viewport height is 1000
  game.pointerDown(200, 100);
  game.pointerMove(200 + dx, 100 + pullTo);
  game.tick(DT);
  game.pointerUp();
}

const toast = () => document.getElementById('toast').textContent;
const startFirstHead = game => { click('[data-l="0"]'); click('[data-h="0"]'); };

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
    throwHead(game, { lift: 0.5 });
    expect(game.state.phase).toBe('drop');
    expect(game.state.releaseLift).toBeCloseTo(0.5, 2);
    expect(game.state.releaseKind).toBe('normal');
    expect(game.state.dropLift).toBeCloseTo(0.5, 2);    // below the golden zone: launch from the actual pull
  });

  it('the golden zone is drawn on the rope meter', () => {
    startFirstHead(game);
    const band = document.querySelector('#power .zone');
    expect(parseFloat(band.style.bottom)).toBeCloseTo(TUNING.goldenZoneMin * 100, 1);
    expect(parseFloat(band.style.height)).toBeCloseTo((TUNING.goldenZoneMax - TUNING.goldenZoneMin) * 100, 1);
  });

  it('releasing inside the golden zone is a clean drop with a bonus', () => {
    startFirstHead(game);
    game.pointerDown(200, 100);
    game.pointerMove(200, 100 + 450 * 0.8);
    game.tick(DT);
    expect(document.getElementById('power').classList.contains('golden')).toBe(true);
    game.pointerUp();
    expect(game.state.releaseKind).toBe('golden');
    expect(game.state.dropLift).toBeCloseTo(TUNING.goldenZoneMax, 6);
    expect(game.state.launchMul).toBeCloseTo(1 + TUNING.goldenBonus, 6);
    expect(toast()).toBe('Clean drop!');
    drive(game, 1, () => game.state.phase === 'roll');
    expect(game.internals.headBody.velocity.z).toBeLessThan(-(TUNING.launchBase + TUNING.goldenZoneMax * TUNING.launchPerLift));
  });

  it('holding the rope above the zone strains it and then snaps it', () => {
    startFirstHead(game);
    game.pointerDown(200, 100);
    game.pointerMove(200, 100 + 450);                 // full pull
    game.tick(DT * 10);
    expect(document.getElementById('power').classList.contains('strain')).toBe(true);
    expect(document.getElementById('hint').textContent).toContain('straining');
    drive(game, TUNING.strainTime + 0.2, () => game.state.phase !== 'aim');
    expect(game.state.releaseKind).toBe('snap');
    expect(game.state.dragging).toBe(false);
    expect(Math.abs(game.state.launchWobble)).toBe(TUNING.snapWobble);
    expect(game.internals.gil.rope.visible).toBe(false);
    expect(toast()).toBe('The rope snapped!');
    game.pointerUp();                                 // lifting the finger afterwards changes nothing
    expect(game.state.releaseKind).toBe('snap');
    // the next head gets a fresh rope
    drive(game, 60, () => ['pick', 'result'].includes(game.state.phase));
    if (game.state.phase === 'pick') {
      click('[data-h="1"]');
      expect(game.internals.gil.rope.visible).toBe(true);
      expect(game.state.strainT).toBe(0);
    }
  });

  it('a sideways drag sets spin and shows the arrow; a vertical drag does not', () => {
    startFirstHead(game);
    game.pointerDown(200, 100);
    game.pointerMove(260, 100 + 450 * 0.5);           // 60 px sideways on a 400 px screen
    game.tick(DT);
    expect(game.state.spin).toBeCloseTo(0.5, 6);
    expect(document.getElementById('spin').classList.contains('hidden')).toBe(false);
    game.pointerUp();
    expect(game.state.dropSpin).toBeCloseTo(0.5, 6);
    drive(game, 1, () => game.state.phase === 'roll');
    expect(document.getElementById('spin').classList.contains('hidden')).toBe(true);
  });

  it('a slightly crooked vertical drag gives no spin', () => {
    startFirstHead(game);
    throwHead(game, { lift: 0.5, dx: 15 });
    expect(game.state.dropSpin).toBe(0);
  });

  it('desktop: hold Space to pull, hold → while letting go for spin', () => {
    startFirstHead(game);
    game.spaceDown();
    game.setKey('right', true);
    drive(game, 0.8 / TUNING.liftKeySpeed, () => false);
    game.spaceUp();
    game.setKey('right', false);
    expect(game.state.releaseKind).toBe('golden');
    expect(game.state.dropSpin).toBe(1);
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

  it('the spin coach shows on the first two attempts ever, then never again', () => {
    const coach = () => !document.getElementById('coach').classList.contains('hidden');
    click('[data-l="0"]');
    click('[data-h="0"]');
    expect(coach()).toBe(true);
    expect(document.getElementById('coach').textContent).toBe('Hold Space to pull. Hold ← or → as you let go to curve the head.');
    game.spaceDown();                                  // first input dismisses it
    expect(coach()).toBe(false);
    game.spaceUp();
    game.state.phase = 'between';                      // skip the throw
    game.beginAttempt(1);
    expect(coach()).toBe(true);                        // second attempt
    game.beginAttempt(2);
    expect(coach()).toBe(false);                       // third attempt: never again
    expect(storage.getItem('headbowl-coach-spin')).toBe('3');
  });

  it('the coach is dismissed by the first drag, not only on release, and remembered across reloads', () => {
    startFirstHead(game);
    expect(document.getElementById('coach').classList.contains('hidden')).toBe(false);
    game.pointerDown(200, 100);
    expect(document.getElementById('coach').classList.contains('hidden')).toBe(true);
    // a reload with the same storage: one attempt already counted, so the next one is still coached
    document.body.innerHTML = MARKUP;
    const again = createGame({ doc: document, storage, viewport: () => ({ w: 400, h: 1000 }), rng: () => 0.5 });
    again.init();
    click('[data-l="0"]');
    click('[data-h="0"]');
    expect(document.getElementById('coach').classList.contains('hidden')).toBe(false);
  });

  it('the touch coach text matches the requested wording', () => {
    document.body.innerHTML = MARKUP;
    const touch = createGame({ doc: document, isTouch: true, storage: memory(), viewport: () => ({ w: 400, h: 1000 }), rng: () => 0.5 });
    touch.init();
    click('[data-l="0"]');
    click('[data-h="0"]');
    expect(document.getElementById('coach').textContent).toBe('Drag down to pull. Swipe sideways while pulling to curve the head.');
  });

  it('broken storage never throws: the coach still shows for the current session', () => {
    const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    document.body.innerHTML = MARKUP;
    const g = createGame({ doc: document, storage: broken, viewport: () => ({ w: 400, h: 1000 }), rng: () => 0.5 });
    expect(() => { g.init(); click('[data-l="0"]'); click('[data-h="0"]'); }).not.toThrow();
    expect(document.getElementById('coach').classList.contains('hidden')).toBe(false);
    g.beginAttempt(1);
    g.beginAttempt(2);                                 // the in-memory counter still stops it after two
    expect(document.getElementById('coach').classList.contains('hidden')).toBe(true);
  });

  it('the hook trail exists only while bowling and is cleared afterwards', () => {
    click('[data-l="0"]');
    click('[data-h="0"]');
    throwHead(game, { lift: 0.5, dx: 100 });
    const trail = game.internals.trail;
    drive(game, 40, () => game.state.phase === 'roll');
    expect(trail.mesh.visible).toBe(false);
    expect(drive(game, 60, () => game.state.phase === 'bowl')).toBe(true);
    drive(game, 0.5, () => false);
    expect(trail.mesh.visible).toBe(true);
    expect(trail.count).toBeGreaterThan(2);
    drive(game, 60, () => ['pick', 'result'].includes(game.state.phase));
    expect(trail.count).toBe(0);
    expect(trail.mesh.visible).toBe(false);
  });

  it('HUD text is not rewritten while it has not changed', () => {
    click('[data-l="0"]');
    click('[data-h="0"]');
    throwHead(game, { lift: 0.5 });
    drive(game, 60, () => game.state.phase === 'bowl');
    const obs = new MutationObserver(() => {});
    obs.observe(document.getElementById('hint'), { childList: true, characterData: true, subtree: true });
    obs.takeRecords();
    for (let i = 0; i < 20; i++) game.tick(DT);        // the head is still far from the pins
    expect(obs.takeRecords().length).toBeLessThanOrEqual(1);
    obs.disconnect();
  });

  /* ---------- feel fixes (supervisor review 2026-12-15) ---------- */

  it('while the coach is up the HUD hint is not written (and hidden); after dismissing it the hint resumes writing', () => {
    const hint = document.getElementById('hint');
    startFirstHead(game);                                       // attempt 1: the coach chip is up
    expect(document.getElementById('coach').classList.contains('hidden')).toBe(false);
    expect(hint.classList.contains('under-coach')).toBe(true);
    const before = hint.textContent;
    const obs = new MutationObserver(() => {});
    obs.observe(hint, { childList: true, characterData: true, subtree: true });
    obs.takeRecords();
    for (let i = 0; i < 30; i++) game.tick(DT);                 // the rope screen asks for its hint every frame
    expect(obs.takeRecords()).toHaveLength(0);
    expect(hint.textContent).toBe(before);
    game.pointerDown(200, 100);                                 // first touch dismisses the coach
    expect(hint.classList.contains('under-coach')).toBe(false);
    expect(hint.textContent).toBe('Hold Space and let go in the gold zone. Hold ← or → as you let go for spin.');
    obs.takeRecords();
    game.pointerMove(200, 100 + 450 * 0.95);                    // into the strain range: new text is written again
    game.tick(DT * 10);
    expect(hint.textContent).toContain('straining');
    expect(obs.takeRecords().length).toBeGreaterThan(0);
    obs.disconnect();
  });

  it('with no coach (attempt 3) the hint is written from the start', () => {
    startFirstHead(game);
    game.beginAttempt(1);
    game.beginAttempt(2);
    expect(document.getElementById('coach').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('hint').classList.contains('under-coach')).toBe(false);
    expect(document.getElementById('hint').textContent).toContain('gold zone');
  });

  const toBowl = (g, track) => {
    g.startLevel(track);
    document.querySelector('#overlay [data-h="0"]').click();
    throwHead(g, { lift: 0.3 });
    expect(drive(g, 60, () => g.state.phase === 'bowl')).toBe(true);
  };

  it('gutter track: dropping into a channel says "Gutter!", the camera stops following and frames the pins; popping out says so', () => {
    toBowl(game, 0);
    const G = game.internals;
    expect(G.headLost).toBe(false);
    G.headBody.position.set(G.laneStart.x + 2.4, G.laneStart.y + 0.05, G.laneStart.z - 3);
    G.headBody.velocity.set(0, 0, 0);
    game.tick(DT);
    expect(toast()).toBe('Gutter!');
    expect(G.headLost).toBe(true);
    G.headBody.position.set(G.laneStart.x + 1.0, G.laneStart.y + 0.5, G.laneStart.z - 3);
    game.tick(DT);
    expect(toast()).toBe('Back on the lane!');
    expect(G.headLost).toBe(true);                              // the camera stays on the pins
    drive(game, 4, () => false);
    expect(game.camera.position.z).toBeCloseTo(G.pinFocus.z + TUNING.pinCamBack, 0);
    expect(drive(game, 10, () => ['pick', 'result'].includes(game.state.phase))).toBe(true);
  });

  it('open track: falling off the lane says "Into the moat!", keeps the pins already knocked, frames the pins and ends the attempt', () => {
    toBowl(game, 2);
    const G = game.internals;
    G.headBody.position.set(G.laneStart.x + 3.3, G.laneStart.y - 0.2, G.laneStart.z - 3);
    G.headBody.velocity.set(2, -3, 0);
    expect(drive(game, 3, () => G.laneEdge.lostAt !== null)).toBe(true);
    expect(toast()).toBe('Into the moat!');
    expect(G.headLost).toBe(true);
    const lostAt = G.laneEdge.lostAt;
    drive(game, TUNING.fellSettleTime - 0.5, () => false);
    expect(game.state.phase).toBe('bowl');                      // the pins get time to settle
    expect(drive(game, 5, () => ['pick', 'result'].includes(game.state.phase))).toBe(true);
    expect(game.state.bowlT - lostAt).toBeLessThan(TUNING.fellSettleTime + 0.5);   // not the full bowl time
    expect(G.headBody.position.y).toBeLessThan(G.laneStart.y - 3);                  // the head is far below...
    expect(game.camera.position.y).toBeGreaterThan(G.laneStart.y);                  // ...and the camera did not go with it
  });

  it('a head that has been knocked into the world never leaves a stale lost flag for the next attempt', () => {
    toBowl(game, 0);
    game.internals.headBody.position.set(game.internals.laneStart.x + 2.4, game.internals.laneStart.y + 0.05, game.internals.laneStart.z - 3);
    game.tick(DT);
    expect(game.internals.headLost).toBe(true);
    drive(game, 10, () => ['pick', 'result'].includes(game.state.phase));
    if (game.state.phase === 'pick') document.querySelector('#overlay [data-h="1"]').click();
    expect(game.internals.headLost).toBe(false);
    expect(game.internals.laneEdge.lostAt).toBeNull();
  });
});
