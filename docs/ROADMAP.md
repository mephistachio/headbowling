# Roadmap to a minimal release

Goal: the game on Google Play and the App Store. 10 tracks, 6 heads, 2 upgrades, currency, head shop, ads with GDPR consent.
Pace: ~10 hours of human attention per week, ~16 weeks. Every milestone ends with a **gate**: report, supervisor review, `go`.

Marks: `[ ]` not started, `[~]` in progress, `[x]` done, `[H]` owner action needed.

## M0. Foundation and playtest (weeks 1–2)
- [ ] **M0-01** CI green on GitHub, Pages live, game link in the README. (`release-engineer`)
- [ ] **M0-02** Debug overlay behind `?debug`: FPS, phase, speed, track index, nose state, "restart track" button. (`gameplay-dev`)
- [ ] **M0-03** Settings: volume (stub for now), tilt sensitivity, "recalibrate" button, saved. (`gameplay-dev`)
- [ ] **M0-04** `docs/PLAYTEST.md`: how to hand the game to 5–10 people, 3 questions, a results template. (`qa-engineer`)
- [ ] **M0-05** Moodboard: 3 CC0 low-poly style options in `docs/moodboard/`. (`asset-scout`)
- [H] **M0-06** Owner runs the playtest and picks the style. Results go into `docs/DECISIONS.md`.

## M1. Systems (weeks 3–4)
- [ ] **M1-01** Save v2: one schema with `version`, migration from the old key, protection from corrupted data. (`gameplay-dev`)
- [ ] **M1-02** "Crowns" currency: per pin, bonus for strike and spare, economy tests. (`gameplay-dev`)
- [ ] **M1-03** Head shop: purchases, the starting 3 heads unlocked, pick 3 heads per track from the unlocked ones. (`gameplay-dev`)
- [ ] **M1-04** Guillotine upgrades: rope length (max blade height) and blade sharpness (less wobble at launch), 3 levels each. (`gameplay-dev` + `level-designer`)
- [ ] **M1-05** Track select with stars and best result. (`gameplay-dev`)
- [ ] **M1-06** Milestone review and test plan. (`qa-engineer`)

## M2. Content (weeks 5–6)
- [ ] **M2-01** Tracks as data (sections) + port the 3 existing tracks without changing how they feel. (`level-designer`)
- [ ] **M2-02** New elements: jump ramp, puddle, narrow bridge, moving obstacle. Physics, placeholder visuals, tests. (`level-designer`)
- [ ] **M2-03** 10 tracks following `docs/GDD.md`. (`level-designer`)
- [ ] **M2-04** 3 new heads from the GDD, each with its own mechanic. (`gameplay-dev` + `level-designer`)
- [ ] **M2-05** Balance: balance tests for all 10 tracks × 6 heads, table in the report. (`level-designer` + `qa-engineer`)

## M3. Art (weeks 7–9)
- [ ] **M3-01** Art needs list for the chosen style, search and CC0 verification. (`asset-scout`)
- [ ] **M3-02** Model loader with cache, loading screen, fallback to procedural meshes. (`asset-integrator`)
- [ ] **M3-03** Track environment: cobbles, walls, houses, lamps, crowd silhouettes. (`asset-scout` + `asset-integrator`)
- [ ] **M3-04** Guillotine and pins in style. (`asset-scout` + `asset-integrator`)
- [ ] **M3-05** 6 heads in style (models, or improved procedural heads with CC0 accessories). (`asset-integrator`)
- [ ] **M3-06** Consistent UI style, 1024² app icon. (`asset-scout` + `gameplay-dev`)
- [ ] **M3-07** Performance on a low-end Android: FPS and size report. (`qa-engineer`)

## M4. Audio (weeks 10–11)
- [ ] **M4-01** Sound event list from the GDD; find CC0 SFX and 2 music loops. (`asset-scout`)
- [ ] **M4-02** Audio manager, mute, volume, iOS unlock. (`asset-integrator`)
- [ ] **M4-03** Wire up every event, dynamic rolling sound. (`asset-integrator`)

## M5. Mobile build (weeks 12–14)
- [ ] **M5-01** Capacitor Android and iOS, orientation, safe areas, gyro and audio in the WebView. (`release-engineer`)
- [H] **M5-02** Owner creates Google Play Console, Apple Developer and AdMob accounts.
- [ ] **M5-03** AdMob with test IDs, UMP consent form, rewarded and interstitial by the rules. (`release-engineer`)
- [ ] **M5-04** Device testing on 3–4 phones following the test plan, report. (`qa-engineer`, `[H]` owner taps the buttons)
- [H] **M5-05** Start the Google Play closed test (12+ testers, 14 days). **Start as early as possible.**

## M6. Stores (weeks 15–16)
- [ ] **M6-01** Localisation: `src/i18n/uk.js` and `src/i18n/es.js`, language picker, store texts in UA/ES. (`gameplay-dev`)
- [ ] **M6-02** Store listing texts, screenshots, short video. (`release-engineer`)
- [ ] **M6-03** Privacy policy draft, age-rating questionnaires. (`release-engineer`)
- [ ] **M6-04** Final release checklist and full regression. (`qa-engineer`)
- [H] **M6-05** Owner publishes.

## After release (do not start before M6)
Skins, daily rewards, leaderboards, in-app purchases, more tracks and heads, more languages.
