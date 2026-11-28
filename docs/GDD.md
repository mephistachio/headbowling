# Head Bowling: game design document

Working title: **Head Bowling** (Ukrainian: «Головобоулінг»). Final store name: see `docs/DECISIONS.md`.

## Core
A mobile game with ~30-second attempts. The player pulls the guillotine rope, lets the blade drop, the severed head rolls down a curvy track, the player steers by tilting the phone, and at the end the head bowls into the pins. Each track gives three heads with different physics to knock down all 10 pins.

Tone: dark humour, cartoon, 18th-century France. **No blood**: the blade hit produces confetti, feathers, stars. Heads blink and pull faces.

## Loop
1. Choose a track → choose a head from the unlocked ones (3 per track, each used once).
2. **Guillotine:** drag down to raise the blade; let go any time. Height sets the launch speed and the speed-assist threshold.
3. **Rolling:** tilt the phone (calibrated at the moment of the cut) or hold a finger left or right. Rolling off the track or stopping burns the attempt.
4. **Bowling:** 10 pins in a triangle. Knocked pins are cleared between attempts.
5. Result: strike ★★★ (1 head), spare ★★ (2), all down ★ (3). Crowns for pins and stars.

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

## Art style
Low-poly, flat colours, no photoreal textures. Night town: purple sky, warm lamps.
UI palette: blue `#22336a`, cream `#f3e9d6`, red `#c0342b`, brass `#e0a93a`, night `#2a1e3b`.
Fonts: Unbounded (headings) and Rubik (body), see Q-001.

## Audio
Cartoonish: rope creak, blade swoosh, a funny chop, rolling that follows speed, bounces, the clink of the prosthetic, pin hits, strike fanfare. Music: two loops (menu and gameplay), baroque or harpsichord.

## Localisation
Source language is English (`src/i18n/en.js`). Ukrainian and Spanish are added in M6.
