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
- **Release in the zone:** a "clean drop": launch speed bonus (start: +15%), blade glint, a satisfying "ting", no launch wobble.
- **Above the zone the rope strains:** it creaks, frays and shakes. Staying above the zone for longer than `strainTime` (start: 1.0 s) **snaps the rope**: the blade drops at once, no bonus, the head launches with a random sideways wobble.
- **Below the zone:** a normal drop, exactly as now.
- Design promise: a golden-zone release is the best launch. A full pull is never better on average (checked by a balance test).
- The zone may shift slightly per attempt (start: ±4%) so it stays a skill, not muscle memory. Tune after the playtest.
- Upgrades interact: **Rope** raises the maximum pull, so the zone sits higher in speed terms; **Sharpness** reduces the snap wobble.
- All numbers live in `TUNING` (`goldenZoneMin`, `goldenZoneMax`, `goldenBonus`, `strainTime`, `snapWobble`, `zoneJitter`).

## Spin (release scope)
- While dragging the rope down, the finger's **horizontal offset at release** sets spin from −1 to +1 (start: a quarter of the screen width is full spin). On desktop: hold ← or → while releasing Space.
- Spin is stored with the head and has **almost no effect while rolling** (steering stays the player's), then acts as a **hook on the bowling lane**: a sideways force that curves the head into the pins.
- Steering on the lane is reduced (start: 35% of normal) so the hook matters. `TUNING`: `spinScreenFraction`, `hookForce`, `laneSteerMul`.
- A thin curved arrow on the rope screen previews the spin direction.
- Design promise: with the same entry point, a hooked throw knocks down a different set of pins than a straight one, and a well-aimed hook strikes more often on track 1 (checked by a balance test).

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
