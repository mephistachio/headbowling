# Roadmap to a minimal release

Goal: the game on Google Play and the App Store. 10 tracks, 6 heads, 2 upgrades, rope tension with a golden zone, spin, a juice pass, currency, head shop, ads with GDPR consent.
Pace: ~10 hours of human attention per week, ~16 weeks. Every milestone ends with a **gate**: report, supervisor review, `go`.

Marks: `[ ]` not started, `[~]` in progress, `[x]` done, `[H]` owner action needed, `[S]` stretch.

**Stretch tasks `[S]`** are skipped by default. Do them only after `SUPERVISOR: go stretch <ID>` or explicit owner permission, usually when the milestone is on schedule. Otherwise they move to the post-release backlog at the gate.

## M0. Foundation, core feel and playtest (weeks 1–2)
The guillotine phase gets a real decision **before** the playtest, so the playtest measures the loop we will ship (D-004). After M0-01, infrastructure is frozen (D-007): no new tooling or process tasks unless something is broken. The remaining M0 tasks are about what the player sees.
- [x] **M0-01** CI green on GitHub, Pages live, game link in the README. Update GitHub Actions to versions that run on Node 24 (the current ones log a Node 20 deprecation warning). Also: `npm audit fix` (D-005 scope, per supervisor Q-B); split CI concurrency so the `pages` group is on the deploy job only and a `test-${{ github.ref }}` group on tests never cancels a PR run on a push to `main`. (`release-engineer`)
- [x] **M0-04** Rope tension (GDD → "Rope tension"): golden zone on the meter, clean-drop bonus, strain feedback, rope snap with wobble, zone jitter. Numbers in `TUNING`. Unit tests for the release rules; balance test "a golden-zone release is never slower than a full pull". (`gameplay-dev` + `level-designer`)
- [x] **M0-05** Spin (GDD → "Spin"): horizontal offset at release sets spin, desktop keys, preview arrow, hook force on the lane, reduced lane steering. Spin support in `src/sim/simulate.js`; balance test "a hooked throw knocks a different pin set than a straight one from the same entry". (`gameplay-dev` + `level-designer`)
- [ ] **M0-10** Make spin noticeable (D-007). The owner played the first build and did not notice spin at all: (a) one-time coach hint on the rope screen for the first two attempts ("Drag down to pull. Swipe sideways while pulling to curve the head."), dismissable, remembered per viewer with a `try/catch` around storage; (b) a visible trail behind the head on the lane that shows the hook's curve; (c) stronger hook: retune so full spin moves the Peasant at least **1.0 m** and every head at least **0.4 m** at the first pin row on track 1 (raise the D-006 balance thresholds to match — stronger, never weaker — and update the numbers in `docs/GDD.md`); (d) fold in the former M0-09 (lane-entry sampling + lane-entry equality test for spin, `rollZone` width invariant with a widened-zone test, `updateBlade`/`updateBowl` writing to the DOM only when text/meter/spin state changes). (`gameplay-dev` + `level-designer`)
- [ ] **M0-11** Juice pass (moved from M2-06 per D-007). Slow motion for ~0.8 s as the head gets within ~3 m of the first pin, with a camera push-in; a strike replay (2 s side camera, tap to skip); `navigator.vibrate` haptics on Android web with an on/off toggle (this is the haptics toggle previously in M0-03, now owned here); head reactions (eyes widen with speed, dizzy stars after a hard hit). **Slow motion must not change simulation results**; the smoke test stays green. Only the frame step is scaled. (`gameplay-dev`)
- [ ] **M0-06** `docs/PLAYTEST.md`: how to hand the game to 5–10 people, a results template, and questions: Where was it unclear? Where was it boring? Did you want one more go? Did you notice the golden zone and the spin without being told? (`qa-engineer`)
- [H] **M0-08** Owner runs the playtest and picks the style. Results go into `docs/DECISIONS.md`.

(The standalone M0-02, M0-03 and M0-07 were moved to the start of M1 as M1-07, M1-08 and M1-09 per D-007. M0-09 was absorbed into M0-10. M2-06 moved into M0-11.)

## M1. Systems (weeks 3–4)
Moved to the start of M1 from M0 (D-007, infrastructure freeze does not apply at a milestone boundary):
- [ ] **M1-07** Debug overlay behind `?debug` (was M0-02): FPS, phase, speed, track index, nose state, rope tension and zone, spin, "restart track" button. (`gameplay-dev`)
- [ ] **M1-08** Settings (was M0-03, minus the haptics toggle which lives in M0-11): volume (stub for now), tilt sensitivity, "recalibrate" button, saved. (`gameplay-dev`)
- [ ] **M1-09** Moodboard (was M0-07): 3 CC0 low-poly style options in `docs/moodboard/`. (`asset-scout`)

Then the systems work:
- [ ] **M1-01** Save v2: one schema with `version`, migration from the old key, protection from corrupted data. (`gameplay-dev`)
- [ ] **M1-02** "Crowns" currency: per pin, bonus for strike and spare, economy tests. (`gameplay-dev`)
- [ ] **M1-03** Head shop: purchases, the starting 3 heads unlocked, pick 3 heads per track from the unlocked ones. (`gameplay-dev`)
- [ ] **M1-04** Guillotine upgrades: rope length (max blade height) and blade sharpness (less wobble at launch and after a snap), 3 levels each. (`gameplay-dev` + `level-designer`)
- [ ] **M1-05** Track select with stars and best result. (`gameplay-dev`)
- [ ] **M1-06** Milestone review and test plan. (`qa-engineer`)

## M2. Content and juice (weeks 5–6)
- [ ] **M2-01** Tracks as data (sections) + port the 3 existing tracks without changing how they feel. (`level-designer`)
- [ ] **M2-02** New elements: jump ramp, puddle, narrow bridge, moving obstacle. Physics, placeholder visuals, tests. (`level-designer`)
- [ ] **M2-03** 10 tracks following `docs/GDD.md`. (`level-designer`)
- [ ] **M2-04** 3 new heads from the GDD, each with its own mechanic. (`gameplay-dev` + `level-designer`)
- [ ] **M2-05** Balance: balance tests for all 10 tracks × 6 heads, including golden-zone and spin promises, table in the report. (`level-designer` + `qa-engineer`)
- [S] **M2-07** Missions (GDD → "Missions"): 3 per track as data, pure checker functions with tests, display on track select, crown rewards. (`gameplay-dev` + `level-designer`)

(M2-06 removed: the juice pass moved to M0-11 per D-007 so the playtest sees it.)

## M3. Art (weeks 7–9)
- [ ] **M3-01** Art needs list for the chosen style, search and CC0 verification. (`asset-scout`)
- [ ] **M3-02** Model loader with cache, loading screen, fallback to procedural meshes. (`asset-integrator`)
- [ ] **M3-03** Track environment: cobbles, walls, houses, lamps, crowd silhouettes. (`asset-scout` + `asset-integrator`)
- [ ] **M3-04** Guillotine (including a rope meter with a golden zone that fits the style) and pins. (`asset-scout` + `asset-integrator`)
- [ ] **M3-05** 6 heads in style (models, or improved procedural heads with CC0 accessories), keeping the reaction animations. (`asset-integrator`)
- [ ] **M3-06** Consistent UI style, 1024² app icon. (`asset-scout` + `gameplay-dev`)
- [ ] **M3-07** Performance on a low-end Android: FPS and size report, including slow motion and replay. (`qa-engineer`)

## M4. Audio (weeks 10–11)
- [ ] **M4-01** Sound event list from the GDD (including strain creak, golden "ting", rope snap, head voices); find CC0 SFX and 2 music loops. (`asset-scout`)
- [ ] **M4-02** Audio manager, mute, volume, iOS unlock. (`asset-integrator`)
- [ ] **M4-03** Wire up every event, dynamic rolling sound. (`asset-integrator`)

## M5. Mobile build (weeks 12–14)
- [ ] **M5-01** Capacitor Android and iOS, orientation, safe areas, gyro, audio and haptics (Capacitor Haptics plugin) in the WebView. (`release-engineer`)
- [H] **M5-02** Owner creates Google Play Console, Apple Developer and AdMob accounts.
- [ ] **M5-03** AdMob with test IDs, UMP consent form, rewarded and interstitial by the rules. (`release-engineer`)
- [ ] **M5-04** Device testing on 3–4 phones following the test plan, report. (`qa-engineer`, `[H]` owner taps the buttons)
- [H] **M5-05** Start the Google Play closed test (12+ testers, 14 days). **Start as early as possible.**
- [S] **M5-06** Second chance (GDD → "Second chance"): rewarded ad to retry a failed head, once per track. (`release-engineer` + `gameplay-dev`)

## M6. Stores (weeks 15–16)
- [ ] **M6-01** Localisation: `src/i18n/uk.js` and `src/i18n/es.js`, language picker, store texts in UA/ES. (`gameplay-dev`)
- [ ] **M6-02** Store listing texts, screenshots, short video. (`release-engineer`)
- [ ] **M6-03** Privacy policy draft, age-rating questionnaires. (`release-engineer`)
- [ ] **M6-04** Final release checklist and full regression. (`qa-engineer`)
- [H] **M6-05** Owner publishes.

## After release
Do not start before M6. The prioritised backlog and the deliberate out-of-scope list are in `docs/GDD.md` → "Post-release backlog" and "Out of scope". Unfinished `[S]` tasks join that backlog.

## Schedule risk
M0 is heavier than before (rope tension and spin in, plus the juice pass pulled from M2 and spin-visibility work added per D-007). If M0 runs past week 2, the agent reports it at the gate with options: drop M0-11 slow-motion polish to "good enough for the playtest" and keep the full juice pass for M1, or accept a one-week slip. The owner decides.
