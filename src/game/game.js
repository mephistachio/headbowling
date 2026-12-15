import * as THREE from 'three';
import { LEVELS } from '../config/levels.js';
import { HEADS } from '../config/heads.js';
import { Y0, BLADE_LOW, BLADE_HIGH, HEAD_START, PIN_COUNT, TUNING } from '../config/constants.js';
import { clamp, lerp } from '../core/math.js';
import { createPhysics, addLayoutBoxes } from '../physics/world.js';
import { generateTrackPoints, trackLayout, trackDir, laneHalfWidth } from '../physics/track.js';
import { pinLayout, createPinBody, isKnocked } from '../physics/pins.js';
import { createHeadBody, launchHead, detachProsthetic, createLooseNose, watchHardImpacts } from '../physics/head.js';
import { readSteering, applySteering, applyAssist, applyHook, headParam } from '../physics/control.js';
import { rollStep, progressPct, createLaneEdgeState, laneEdgeStep, bowlEnded } from '../physics/rules.js';
import { evaluateAttempt } from './scoring.js';
import { loadUnlocked, saveUnlocked } from './progress.js';
import { loadCoachCount, saveCoachCount, shouldCoach } from './coach.js';
import { createState, resetRound } from './state.js';
import { rollZone, classifyPull, stepStrain, strainLevel, releaseOutcome, spinFromDrag, spinFromKeys } from './release.js';
import { createStage } from '../render/stage.js';
import { createCameraRig } from '../render/cameraRig.js';
import { disposeGroup } from '../render/materials.js';
import { makeHeadMesh, animateNervous, makeLooseNoseMesh } from '../render/headMesh.js';
import { makePinMesh } from '../render/pinMesh.js';
import { buildGuillotine, setBlade, setRopeStrain, setRopeSnapped, setGlint } from '../render/guillotine.js';
import { buildLevelMeshes } from '../render/levelMeshes.js';
import { createConfetti } from '../render/confetti.js';
import { createTrail, TRAIL_LIFT } from '../render/trail.js';
import { createDom } from '../ui/dom.js';
import * as screens from '../ui/screens.js';
import { t, hasKey, levelName } from '../i18n/index.js';


/**
 * The whole game without a WebGL renderer: scene, physics, phases, UI.
 * main.js adds the renderer and the frame loop; tests drive tick() directly.
 */
export function createGame({
  doc = globalThis.document,
  isTouch = false,
  storage = globalThis.localStorage,
  gyro = { state: { on: false, g: 0, b: 0, g0: 0, b0: 0 }, enable: async () => 'unsupported', calibrate() {} },
  viewport = () => ({ w: globalThis.innerWidth || 1, h: globalThis.innerHeight || 1 }),
  rng = Math.random
} = {}) {
  const stage = createStage(rng);
  const { scene, camera } = stage;
  const rig = createCameraRig(camera, rng);
  const dom = createDom(doc);
  const fx = createConfetti(scene, rng);
  const trail = createTrail(scene);
  const { S, input } = createState();

  const G = {
    world: null, mats: null, levelGroup: null,
    level: null, levelIdx: 0, pts: [], laneStart: null,
    pins: [], gil: null, headBody: null, noseObj: null,
    headVis: makeHeadMesh(HEADS[0]),
    unlocked: loadUnlocked(storage),
    coachCount: loadCoachCount(storage),     // attempts started so far, ever; kept in memory too if storage is unavailable
    lastHint: null, lastMeter: null, lastSpin: null,  // last values written to the DOM, to skip identical writes
    wantHint: null, coachVisible: false,              // the hint the game wants now, and whether the coach chip is up (it hides the HUD hint)
    laneEdge: createLaneEdgeState(), headLost: false, // lane edge events (D-008); once the head is lost the camera frames the pins
    pinFocus: null
  };
  scene.add(G.headVis.group);

  /* ---------- DOM writes: skip when nothing changed ---------- */

  /** While the coach chip is up the HUD hint stays as it was (it would repeat the coach); the wanted text is kept and replayed on dismiss. */
  function setHint(text) {
    G.wantHint = text;
    if (G.coachVisible) return;
    if (text !== G.lastHint) { G.lastHint = text; dom.hint(text); }
  }
  function setMeter(kind, strain) {
    const key = kind + '|' + strain.toFixed(2);
    if (key !== G.lastMeter) { G.lastMeter = key; dom.meter(kind, strain); }
  }
  function setSpin(v) { if (v !== G.lastSpin) { G.lastSpin = v; dom.spin(v); } }
  function resetDomCache() { G.lastHint = G.lastMeter = G.lastSpin = null; }

  /* ---------- level ---------- */

  function setHeadVisual(H) {
    scene.remove(G.headVis.group);
    G.headVis = makeHeadMesh(H);
    scene.add(G.headVis.group);
    placeHeadAtStart();
  }

  function placeHeadAtStart() {
    G.headVis.group.position.set(HEAD_START.x, HEAD_START.y, HEAD_START.z);
    G.headVis.group.quaternion.set(0, 0, 0, 1);
  }

  function buildLevel(li) {
    G.levelIdx = li;
    G.level = LEVELS[li];
    if (G.levelGroup) { scene.remove(G.levelGroup); disposeGroup(G.levelGroup); }
    G.levelGroup = new THREE.Group();
    scene.add(G.levelGroup);

    ({ world: G.world, mats: G.mats } = createPhysics());
    G.pts = generateTrackPoints(G.level);
    const layout = trackLayout(G.level, G.pts);
    G.laneStart = layout.laneStart;
    addLayoutBoxes(G.world, G.mats, layout.boxes);
    buildLevelMeshes(G.levelGroup, { boxes: layout.boxes, level: G.level, laneStart: G.laneStart });

    const layoutPins = pinLayout(G.laneStart);
    G.pinFocus = {
      x: layoutPins.reduce((a, p) => a + p.x, 0) / layoutPins.length, y: G.laneStart.y + 0.5,
      z: layoutPins.reduce((a, p) => a + p.z, 0) / layoutPins.length
    };
    G.pins = layoutPins.map(pos => {
      const body = createPinBody(G.world, G.mats.pin, pos);
      const mesh = makePinMesh();
      G.levelGroup.add(mesh);
      return { body, mesh, baseY: pos.y };
    });

    G.gil = buildGuillotine(G.levelGroup);
    G.headBody = null;
    G.noseObj = null;
    placeHeadAtStart();
    resetRound(S);
    rig.fwd.set(0, 0, -1);
    setBlade(G.gil, BLADE_LOW);
    syncPins();
    dom.level(levelName(G.level));
    dom.progress(0);
  }

  function syncPins() {
    G.pins.forEach(p => { p.mesh.position.copy(p.body.position); p.mesh.quaternion.copy(p.body.quaternion); });
  }

  function clearKnocked() {
    const keep = [];
    let n = 0;
    G.pins.forEach(p => {
      if (isKnocked(p.body, p.baseY)) { n++; G.world.removeBody(p.body); G.levelGroup.remove(p.mesh); } else keep.push(p);
    });
    G.pins = keep;
    return n;
  }

  /* ---------- screens ---------- */

  function showMenu() {
    S.phase = 'menu';
    dom.hud(false); dom.power(false);
    screens.showMenu(dom, { levels: LEVELS, unlocked: G.unlocked, isTouch, onStart: startLevel });
  }

  function backToMenu() { buildLevel(G.levelIdx); showMenu(); }

  function startLevel(i) {
    gyro.enable().then(r => { if ((r === 'denied' || r === 'error') && isTouch) dom.toast(t('toast.noGyro')); });
    buildLevel(i);
    S.headsLeft = HEADS.map((_, k) => k);
    S.used = 0;
    showPicker(null);
  }

  function showPicker(note) {
    S.phase = 'pick';
    dom.hud(false); dom.power(false);
    screens.showHeadPicker(dom, {
      title: note ? note.title : levelName(G.level),
      text: note ? note.text : t('picker.intro'),
      standing: G.pins.length, heads: HEADS, headsLeft: S.headsLeft,
      onPick: beginAttempt, onMenu: backToMenu
    });
  }

  function beginAttempt(k) {
    S.headsLeft = S.headsLeft.filter(x => x !== k);
    S.used++;
    S.head = HEADS[k];
    if (G.headBody) { G.world.removeBody(G.headBody); G.headBody = null; }
    if (G.noseObj) { G.world.removeBody(G.noseObj.body); G.levelGroup.remove(G.noseObj.mesh); G.noseObj = null; }
    S.noseOff = false;
    G.laneEdge = createLaneEdgeState();
    G.headLost = false;
    setHeadVisual(S.head);
    resetRound(S);
    rig.reset();
    rig.setShake(0);
    S.zone = rollZone(rng);
    setBlade(G.gil, BLADE_LOW);
    setRopeSnapped(G.gil, false);
    setRopeStrain(G.gil, 0, 0);
    setGlint(G.gil, 0);
    dom.zone(S.zone);
    resetDomCache();
    setMeter('below', 0);
    setSpin(0);
    dom.progress(0);
    dom.level(t('hud.levelHead', { level: levelName(G.level), n: S.used, total: HEADS.length }));
    dom.hide();
    dom.hud(true); dom.power(true);
    S.phase = 'aim';
    G.coachVisible = shouldCoach(G.coachCount);
    dom.coach(G.coachVisible ? t(isTouch ? 'coach.spinTouch' : 'coach.spinDesktop') : null);
    G.coachCount++;
    saveCoachCount(storage, G.coachCount);
    setHint(t(isTouch ? 'hint.aimTouch' : 'hint.aimDesktop'));
    trail.reset();
  }

  function endAttempt({ reason = null } = {}) {
    S.phase = 'between';
    trail.reset();
    const knockedNow = clearKnocked();
    const r = evaluateAttempt({
      standing: G.pins.length, knockedNow, headsLeft: S.headsLeft.length, used: S.used,
      totalHeads: HEADS.length, levelIdx: G.levelIdx, levelCount: LEVELS.length, unlocked: G.unlocked, reason
    });
    if (r.unlocked !== G.unlocked) { G.unlocked = r.unlocked; saveUnlocked(storage, G.unlocked); }

    if (r.type === 'win') {
      fx.burst({ x: G.laneStart.x, y: G.laneStart.y + 1.5, z: G.laneStart.z - 6.5 }, 90);
      showResultScreen({
        title: t(r.titleKey, r.titleParams), score: r.score, hasNext: r.hasNext,
        text: t('result.winText', { stars: r.stars, used: S.used, next: t(r.hasNext ? 'result.nextUnlocked' : 'result.lastTrack') })
      });
    } else if (r.type === 'lose') {
      showResultScreen({
        title: t(r.titleKey, r.titleParams), score: r.score, hasNext: false,
        text: t('result.loseText', { reason: reason ? reason + ' ' : '', standing: r.standing })
      });
    } else {
      showPicker({ title: t(r.titleKey, r.titleParams), text: reason || t('picker.chooseNext', { standing: r.standing }) });
    }
  }

  function showResultScreen(opts) {
    S.phase = 'result';
    dom.power(false);
    screens.showResult(dom, {
      ...opts,
      onNext: () => startLevel(G.levelIdx + 1),
      onRetry: () => startLevel(G.levelIdx),
      onMenu: backToMenu
    });
  }

  /* ---------- guillotine ---------- */

  /** The coach hint goes away on the first input on the rope screen, not only on release. */
  function dismissCoach() {
    dom.coach(null);
    if (!G.coachVisible) return;
    G.coachVisible = false;
    if (G.wantHint !== null) setHint(G.wantHint);       // the hint resumes with whatever the game wants to show now
  }

  /** Lets go of the rope. snapped: the rope gave way on its own (GDD → "Rope tension"). */
  function release(snapped = false) {
    if (S.phase !== 'aim') return;
    if (!snapped && S.lift < TUNING.minLift) { S.lift = 0; dom.toast(t('toast.pullRope')); return; }
    const out = releaseOutcome({ lift: S.lift, zone: S.zone, strainT: S.strainT, snapped, rng });
    S.phase = 'drop';
    S.bladeV = 0;
    S.bladeFalling = true;
    S.dragging = false;
    input.space = false;
    S.releaseLift = S.lift;
    S.releaseKind = out.kind;
    S.dropLift = out.launchLift;
    S.launchMul = out.speedMul;
    S.launchWobble = out.wobble;
    S.dropSpin = S.spin;
    setRopeStrain(G.gil, 0, 0);
    dismissCoach();
    setMeter('below', 0);
    if (out.kind === 'golden') { S.glint = 1; dom.toast(t('toast.cleanDrop')); }
    if (out.kind === 'snap') { S.ropeSnapped = true; setRopeSnapped(G.gil, true); rig.setShake(0.3); dom.toast(t('toast.ropeSnapped')); }
    setHint('…');
  }

  function updateBlade(dt) {
    if (S.phase === 'aim') {
      if (input.space) {
        S.lift = clamp(S.lift + dt * TUNING.liftKeySpeed, 0, 1);
        S.spin = spinFromKeys(input);
      }
      S.bladeY = lerp(BLADE_LOW, BLADE_HIGH, S.lift);
      const st = stepStrain(S.strainT, S.lift, S.zone, dt);
      S.strainT = st.strainT;
      const kind = classifyPull(S.lift, S.zone);
      const strain = strainLevel(S.strainT);
      setMeter(kind, strain);
      setSpin(S.spin);
      setRopeStrain(G.gil, kind === 'above' ? strain : 0, S.t);
      if (kind === 'above' && strain > 0) setHint(t('hint.strain'));
      else setHint(t(isTouch ? 'hint.aimTouch' : 'hint.aimDesktop'));
      if (st.snapped) release(true);
    }
    if (S.bladeFalling) {
      S.bladeV += TUNING.bladeGravity * dt;
      S.bladeY -= S.bladeV * dt;
      if (!S.cut && S.bladeY <= Y0 + TUNING.cutHeight) cut();
      if (S.bladeY <= Y0 + TUNING.bladeRest) { S.bladeY = Y0 + TUNING.bladeRest; S.bladeFalling = false; }
    }
    setBlade(G.gil, S.bladeY);
    dom.powerLevel((S.phase === 'aim' ? S.lift : S.releaseLift) * 100);
  }

  function cut() {
    S.cut = true;
    G.headBody = createHeadBody(G.world, G.mats.head, S.head);
    launchHead(G.headBody, S.dropLift, { speedMul: S.launchMul, wobble: S.launchWobble });
    setSpin(0);
    fx.burst({ x: HEAD_START.x, y: HEAD_START.y + 0.2, z: HEAD_START.z + 0.4 }, 45);
    rig.setShake(0.35);
    S.phase = 'roll';
    S.idx = 0; S.stopT = 0; S.rollT = 0;
    S.noseOff = !S.head.prosthetic;
    S.nosePending = false;
    S.noseAt = TUNING.noseAtMin + rng() * TUNING.noseAtRange;
    if (S.head.prosthetic) {
      watchHardImpacts(G.headBody, () => { if (!S.noseOff && S.rollT >= TUNING.noseMinTime) S.nosePending = true; });
    }
    gyro.calibrate();
    setHint(t(gyro.state.on ? 'hint.rollGyro' : isTouch ? 'hint.rollTouch' : 'hint.rollDesktop'));
  }

  function dropNose() {
    S.noseOff = true;
    S.nosePending = false;
    const wp = detachProsthetic(G.headBody);
    if (G.headVis.protoNose) G.headVis.group.remove(G.headVis.protoNose);
    if (G.headVis.band) G.headVis.group.remove(G.headVis.band);
    const body = createLooseNose(G.world, G.mats.pin, wp, G.headBody.velocity, rng);
    const mesh = makeLooseNoseMesh();
    G.levelGroup.add(mesh);
    G.noseObj = { body, mesh };
    fx.burst(wp, 14);
    rig.setShake(0.25);
    dom.toast(t('toast.noseOff'));
  }

  /* ---------- rolling and bowling ---------- */

  function steer(mul = 1) {
    const { s, f } = readSteering({ gyro: gyro.state, input, width: viewport().w });
    applySteering(G.headBody, rig.fwd, s, f, headParam(S.head, S.noseOff, 'steer') * mul);
  }

  function updateRoll(dt) {
    steer();
    applyAssist(G.headBody, trackDir(G.pts, S.idx), S.dropLift, S.head, S.noseOff, S.launchMul);
    S.rollT += dt;
    const res = rollStep({
      pos: G.headBody.position, speed: G.headBody.velocity.length(),
      pts: G.pts, laneStart: G.laneStart, idx: S.idx, stopT: S.stopT, dt
    });
    S.idx = res.idx;
    S.stopT = res.stopT;
    if (!S.noseOff && (S.nosePending || S.idx > (G.pts.length - 1) * S.noseAt)) dropNose();
    dom.progress(progressPct(S.idx, G.pts));

    if (res.outcome === 'fell') endAttempt({ reason: t('reason.fell') });
    else if (res.outcome === 'stopped') endAttempt({ reason: t('reason.stopped') });
    else if (res.outcome === 'lane') { S.phase = 'bowl'; S.bowlT = 0; trail.reset(); }
  }

  function updateBowl(dt) {
    steer(TUNING.laneSteerMul);              // weaker steering on the lane so the hook matters
    applyHook(G.headBody, S.dropSpin, G.laneStart, S.head.hook);
    S.bowlT += dt;
    trail.update(dt, G.headBody.position, G.laneStart.y + TRAIL_LIFT);
    for (const e of laneEdgeStep(G.laneEdge, { pos: G.headBody.position, laneStart: G.laneStart, half: laneHalfWidth(G.level), edge: G.level.laneEdge, time: S.bowlT })) onLaneEvent(e);
    const n = G.pins.filter(p => isKnocked(p.body, p.baseY)).length;
    setHint(t('hint.knocked', { n: PIN_COUNT - G.pins.length + n, total: PIN_COUNT }));
    dom.progress(100);
    if (bowlEnded({ bowlT: S.bowlT, allDown: n === G.pins.length, lostAt: G.laneEdge.lostAt })) endAttempt();
  }

  /** Toasts for lane edge events. Once the head leaves the lane surface the camera stops following it and frames the pins. */
  function onLaneEvent(e) {
    if (e.type === 'gutterIn') dom.toast(t('toast.gutter'));
    else if (e.type === 'gutterOut') dom.toast(t('toast.backOnLane'));
    else if (e.type === 'fell') {
      const key = `laneEdge.fell.${G.level.id}`;
      dom.toast(t(hasKey(key) ? key : 'laneEdge.fell.default'));
    }
    if (e.type !== 'gutterOut') G.headLost = true;
  }

  /* ---------- frame ---------- */

  function tick(dt) {
    S.t += dt;
    if (S.phase === 'aim' || S.phase === 'drop' || S.bladeFalling) updateBlade(dt);
    if (!G.headBody) animateNervous(G.headVis, Math.min(1, S.lift + strainLevel(S.strainT) * 0.5), S.t);
    if (S.glint > 0) { S.glint = Math.max(0, S.glint - dt * 1.5); setGlint(G.gil, S.glint); }

    if (G.world && (S.phase === 'roll' || S.phase === 'bowl' || S.phase === 'result')) {
      G.world.step(TUNING.physicsStep, dt, TUNING.maxSubSteps);
    }
    if (G.headBody) {
      G.headVis.group.position.copy(G.headBody.position);
      G.headVis.group.quaternion.copy(G.headBody.quaternion);
    }
    if (S.phase === 'roll') updateRoll(dt);
    else if (S.phase === 'bowl') updateBowl(dt);

    syncPins();
    if (G.noseObj) { G.noseObj.mesh.position.copy(G.noseObj.body.position); G.noseObj.mesh.quaternion.copy(G.noseObj.body.quaternion); }
    fx.update(dt);
    rig.update(dt, { headBody: G.headBody, phase: S.phase, pts: G.pts, idx: S.idx, t: S.t, focus: G.headLost ? G.pinFocus : null });
    stage.follow(G.headLost ? G.pinFocus : G.headBody ? G.headBody.position : HEAD_START);
  }

  /* ---------- input ---------- */

  function pointerDown(x, y) {
    if (S.phase === 'aim') { dismissCoach(); S.dragging = true; S.dragStartX = x; S.dragStartY = y; S.dragBase = S.lift; }
    else if (S.phase === 'roll' || S.phase === 'bowl') { input.touch = true; input.touchX = x; }
  }
  function pointerMove(x, y) {
    if (S.dragging) {
      S.lift = clamp(S.dragBase + (y - S.dragStartY) / (viewport().h * TUNING.liftDragScreens), 0, 1);
      S.spin = spinFromDrag(x - S.dragStartX, viewport().w);
    }
    if (input.touch) input.touchX = x;
  }
  function pointerUp() {
    if (S.dragging) { S.dragging = false; release(); }
    input.touch = false;
  }
  function setKey(name, down) { input[name] = down; }
  function spaceDown() { if (S.phase === 'aim') { dismissCoach(); input.space = true; } }
  function spaceUp() { if (input.space) { input.space = false; release(); } }

  function init() {
    buildLevel(Math.min(G.unlocked, LEVELS.length) - 1);
    showMenu();
  }

  return {
    scene, camera, fit: stage.fit, init, tick,
    pointerDown, pointerMove, pointerUp, setKey, spaceDown, spaceUp,
    startLevel, beginAttempt, release, showMenu,
    state: S, internals: Object.assign(G, { rigFwd: rig.fwd, trail })
  };
}
