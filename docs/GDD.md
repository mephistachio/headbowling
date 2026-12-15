# Head Bowling: game design document

Working title: **Head Bowling** (Ukrainian: «Головобоулінг»). Final store name: see `docs/DECISIONS.md`.

## Core
A mobile game with ~30-second attempts. The player pulls the guillotine rope, lets the blade drop, the severed head rolls down a curvy track, the player steers by tilting the phone, and at the end the head bowls into the pins. Each track gives three heads with different physics to knock down all 10 pins.

Tone: dark humour, cartoon, 18th-century France. **No blood**: the blade hit produces confetti, feathers, stars. Heads blink and pull faces.

## Loop
1. Choose a track → choose a head from the unlocked ones (3 per track, each used once).
2. **Guillotine:** drag down to raise the blade; let go any time. Height sets the launch speed and the speed-assist threshold. Releasing in the **golden zone** gives a bonus; holding too long at the top snaps the rope (see "Rope tension"). A sideways swipe at release adds **spin** (see "Spin").
3. **Rolling:** tilt the phone (calibrated at the moment of the cut) or hold a finger left or right. Rolling off the track or stopping burns the attempt.
4. **Bowling:** 10 pins in a triangle. Spin set at the guillotine pays off here as a hook. Knocked pins are cleared between attempts.
5. Result: strike ★★★ (1 head), spare ★★ (2), all down ★ (3). Crowns for pins and stars.

## Design pillar: every phase has a decision
Producer review (D-004) found the weakest moment is the guillotine: today "pull to the max" is almost always right, and the first 3 seconds decide whether a player tries again. Every phase must ask the player for a choice:
- **Guillotine:** how hard to pull (golden zone vs. snap risk) and which way to spin.
- **Rolling:** where to steer, when to push.
- **Bowling:** where the spin and the entry angle will land the head in the pins.
- **Between attempts:** which head next.

## Rope tension (release scope)
- The rope meter shows a **golden zone**, a band near the top (start: 72–88% of the pull).
- **Release in the zone:** a "clean drop": the launch counts as if released at the top of the zone, plus a bonus (start: +15%) on the launch and on the speed assist for the whole run. Blade glint, a satisfying "ting", no launch wobble.
- **Above the zone the rope strains:** it creaks, frays and shakes, and the extra pull adds **no speed** (the launch counts as the top of the zone, without the bonus). The longer it strains, the more sideways wobble the launch gets. Staying above the zone for longer than `strainTime` (start: 1.0 s) **snaps the rope**: the blade drops at once, no bonus, full sideways wobble. Strain decays twice as fast as it builds when the pull drops back.
- **Below the zone:** a normal drop, exactly as now.
- Design promise: a golden-zone release is the fastest launch. Whenever both reach the pins, golden beats a full pull, and a snap never beats golden (checked by balance tests).
- Fastest is not always safest: the Noseless Marquis is too fast to hold after a golden release on the curvy tracks 2–3, while a softer pull gets him there. This is the intended speed-versus-control decision (a balance test checks that such a trade-off exists).
- The zone may shift slightly per attempt (start: ±4%) so it stays a skill, not muscle memory. Tune after the playtest.
- Upgrades interact: **Rope** raises the maximum pull, so the zone sits higher in speed terms; **Sharpness** reduces the snap wobble.
- All numbers live in `TUNING` (`goldenZoneMin`, `goldenZoneMax`, `goldenBonus`, `strainTime`, `snapWobble`, `zoneJitter`).

## Spin (release scope)
- While dragging the rope down, the finger's **horizontal offset at release** sets spin from −1 to +1 (start: a quarter of the screen width is full spin). Small drift under 20% of full spin is ignored, so a slightly crooked vertical drag gives no spin. On desktop: hold ← or → while releasing Space.
- Spin is stored with the head and has **no effect while rolling** (steering stays the player's), then acts as a **hook on the first 9 m of the bowling lane**: a constant sideways force that curves the head into the pins. Fast heads hook less, like a fast bowling ball, so the Noseless Marquis has a `hook` multiplier in `config/heads.js` that makes up for it.
- Steering on the lane is reduced (start: 35% of normal) so the hook matters. `TUNING`: `spinScreenFraction`, `hookForce`, `laneSteerMul`.
- A **trail** (cream core with a red edge, so it reads on the brass lane) follows the head on the lane (bowl phase only), so the curve of a hook is visible from behind. A one-time **coach hint** on the rope screen explains the sideways swipe on the first two attempts a player ever starts (`TUNING.coachAttempts`, counter saved under `headbowl-coach-spin`).
- A thin curved arrow on the rope screen previews the spin direction.
- Design promise: the hook visibly curves the head (on track 1, at full spin, the Peasant crosses the first pin row at least 1.0 m to the side of a straight throw and every head at least 0.4 m), it changes which pins fall, and it never changes the run before the lane (checked by balance tests). Whether players strike more often with a hook is a playtest question, not a simulation one.

## Juice (release scope)
Cheap feedback that turns a physics demo into a game:
- **Slow motion** for ~0.8 s as the head gets within ~3 m of the first pin, with a camera push-in. Only the frame step is scaled; the simulation used by tests is unaffected.
- **Strike replay:** after a strike, a 2-second replay from a side camera (ring buffer of head and pin transforms). Tap to skip.
- **Haptics:** blade hit, nose bounce (light), pin hits, strike (pattern), rope snap. `navigator.vibrate` on Android web; the Capacitor Haptics plugin in the app build (M5). On/off in settings.
- **Head reactions:** eyes widen with speed, mouth opens when airborne, dizzy stars after a hard hit and after reaching the pins, blinking between attempts. Short gibberish "voice" sounds come with the audio milestone (M4).

## Missions (stretch)
Three per track, shown on the track select screen, each pays crowns once. Use only existing systems, for example:
- Strike with a specific head.
- Clear the track with every release in the golden zone.
- Clear the track keeping the blade below half.
- Clear the track using at most two heads.
- Knock down the last pin with a hook.
Missions are track data, checked by pure functions in `src/game/`.

## Second chance (stretch)
When an attempt fails by rolling off or stopping, offer once per track: "Watch an ad to retry this head". Rewarded format only, never during rolling. Hidden until ads exist (M5); a debug stub before that.

## Heads (release: 6)
| Head | Trick | Best track |
|---|---|---|
| Peasant | His nose bounces him every turn, average speed | any, starter |
| The Noseless Marquis | Silver prosthetic falls off mid-track, then the head is faster and harder to steer | straight and fast |
| Marie Antoinette | The wig slows her down, but she is stable and heavy | narrow and twisty |
| Hooded Executioner | Heaviest head, slow to accelerate, knocks pins over even sideways | short with hills |
| Pirate | His tricorn acts as a keel: rolls straight while the hat holds; a hard hit knocks it off | long straights |
| Court Jester | Hat bells cause chaotic bounces; highest crown multiplier | risky crown farming |

Historical figures and archetypes only, **no real living people**.

## Guillotine upgrades
- **Rope** (3 levels): higher maximum blade height, so a higher launch speed.
- **Blade sharpness** (3 levels): a cleaner cut, so less chaotic spin at launch.
Behaviour changes, not "+10%". Paid in crowns.

## Tracks (release: 10)
Each introduces one idea.
1. Castle Courtyard: straight with gentle bends, tutorial.
2. Market Square: sharper bends.
3. Moat Bridge: hills and a narrower track.
4. Narrow Bridge: a very narrow section.
5. The Ramp: first jump.
6. Puddles: sections that slow you down.
7. Serpentine: fast S-bends.
8. Barrels: a moving obstacle rolling towards you.
9. Cathedral Steps: a series of drops.
10. Finale: everything together.

### Lane edges (D-008)
Each track declares how its bowling lane ends at the sides, in level data: `laneEdge: 'gutter' | 'open'`. Tracks 1 and 2 are gutters, track 3 (Moat Bridge) is open. Harder tracks choose per design.
- **Gutter**: a channel on each side of the lane, with an outer wall. A head that drops in usually rolls past the pins; its nose and ears can bounce it back onto the lane (possible but uncommon for the Peasant, rare for round heads). Toasts "Gutter!" and "Back on the lane!". The channel is shallow on purpose (`TUNING.gutterDepth`), and the playing surface is narrower than on an open lane (`laneWidthGutter` vs `laneWidthOpen`).
- **Open**: no rails. A head that rolls off the side falls, which ends that head's run; pins already knocked still count. Each open track has its own toast, `laneEdge.fell.<level id>` ("Into the moat!" on track 3), with "Lost!" as the fallback.
- **Camera**: when the head leaves the lane surface (into a gutter, off the side, or off the far end past the pins) the camera stops following it and frames the pins. The attempt ends as usual once the pins settle (`TUNING.fellSettleTime` after a fall).
- Tests: on gutter tracks no head, spin or pull may produce a fall; on the open track a hands-off full-spin run can fall and still returns a clean result. Bounce-out counts are printed by `npm run balance` for the playtest.

## Balance targets
See `.claude/agents/level-designer.md` → "Balance targets".

## Economy (starting values, to be tuned)
- 1 crown per pin, +10 for a strike, +5 for a spare.
- Heads in the shop: 40–120 crowns. Upgrades: 30 / 60 / 100.
- A rewarded ad doubles the crowns for a track.
- Stretch: missions pay 10–25 crowns each, once.

## Art style
Low-poly, flat colours, no photoreal textures. Night town: purple sky, warm lamps.
UI palette: blue `#22336a`, cream `#f3e9d6`, red `#c0342b`, brass `#e0a93a`, night `#2a1e3b`.
Fonts: Unbounded (headings) and Rubik (body), see Q-001.

## Audio
Cartoonish: rope creak that rises with strain, a "ting" for a golden-zone release, a rope snap, blade swoosh, a funny chop, rolling that follows speed, bounces, the clink of the prosthetic, short gibberish head "voices", pin hits, strike fanfare. Music: two loops (menu and gameplay), baroque or harpsichord.

## Localisation
Source language is English (`src/i18n/en.js`). Ukrainian and Spanish are added in M6.

## Post-release backlog (priority order)
Do not start before release. Re-prioritise with real player data.
1. **Share clip.** After a strike, a "Share" button builds an 8-second vertical clip (blade drop, scream, flight, strike) with the game name as a watermark. The concept is a meme by itself, so this is the main free marketing channel.
2. **Daily execution.** One daily track, the same for everyone, with a friends leaderboard.
3. **Head gallery.** A collection with short funny bios for every head. Cheap content that hooks collectors.
4. **Cosmetics for crowns.** Hats, blade skins, confetti types. Monetisation without pay-to-win.
5. **Seasonal events.** Halloween pumpkin heads, Christmas snowmen. Brings lapsed players back.
6. **New worlds.** Tower of London, a pirate harbour, each with its own obstacles and special pins (heavy guards, a golden bonus pin).
7. **Head editor.** Build your own head from ready-made noses, hairstyles and hats.
8. **Async duels.** Only if the daily execution takes off.

## Out of scope (deliberately)
- **Real-time multiplayer.** Expensive, complex, and unnecessary for 30-second attempts.
- **Story campaign.** This game is about "one more try", not a story.
- **Selfie faces on heads.** Viral, but players would immediately put politicians' faces on them: the real-people problem and a store-review risk. The head editor covers the same wish safely.
