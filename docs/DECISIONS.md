# Owner decisions

The agent only reads this file and adds items to "Open questions". The owner records decisions.

## Decided
- **D-000** Minimal release: 10 tracks, 6 heads, 2 upgrades, currency, head shop, ads. ~16 weeks.
- **D-001** Media assets are CC0-1.0 only, no attribution.
- **D-002** The agent runs in Claude Code; the supervisor reviews reports on GitHub.
- **D-003** All repository content is in English (code, docs, reports, commits, UI strings via `src/i18n/en.js`). Translations come later (M6). The agent talks to the owner in Ukrainian in the chat.
- **D-004** Producer review (2026-12-11). Release scope adds three core-feel features: **rope tension with a golden zone**, **spin with a hook on the lane**, and a **juice pass** (slow motion, strike replay, haptics, head reactions). Rope tension and spin go into M0, before the playtest. **Missions** and **second chance** (rewarded retry) are stretch `[S]`. Post-release backlog and the out-of-scope list (no real-time multiplayer, no story campaign, no selfie faces) are in `docs/GDD.md`.
- **D-005** Licenses (2026-12-12). Fonts may use OFL (keep Unbounded for headings and Rubik for body). Code libraries (npm) may use MIT, BSD, ISC or Apache-2.0. The CC0-only rule stays for media (models, textures, images, sounds, music). Closes Q-001 and Q-002.
- **D-006** Hook promise (2026-12-12). The tested promise for spin is: "the hook visibly curves the head, changes which pins fall and never affects the run before the lane". Whether a hook raises the strike rate is a playtest question for M0-08, not a balance test. Supersedes the GDD line "a well-aimed hook strikes more often on track 1".
- **D-008** Lane edges (2026-12-15). Each track declares its lane edge type in level data (`laneEdge` in `src/config/levels.js`): `'gutter'` or `'open'`. Tracks 1 and 2 are `'gutter'`, track 3 (Moat Bridge) is `'open'`; future harder tracks choose per design. **Gutter**: physical channels on both sides of the lane. A head that drops in usually rolls past the pins, but because it is a head (nose, ears) a bounce can pop it back onto the lane; tuned to be possible but uncommon for the Peasant and rare for round heads. Toasts: "Gutter!" on drop-in, "Back on the lane!" on bounce-out. **Open**: no rails, the head can fall off. Falling ends that head's run, pins already knocked still count; toast on track 3: "Into the moat!" (one i18n key per open track, `laneEdge.fell.<level id>`, fallback "Lost!"). **Camera**: when the head leaves the lane surface the camera stops following it and frames the pins; the attempt ends as usual once the pins settle. The simulation reports edge events (`laneEvents`). Gutter tracks must never produce a fall in the balance tests; open tracks must allow one and still end cleanly. Bounce-out frequency is a playtest question, reported as numbers by `npm run balance`, not a pass/fail test.

## Open questions
- **Q-003 Store name** in English and Ukrainian. Working title: "Head Bowling".
