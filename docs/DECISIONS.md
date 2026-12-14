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

## Open questions
- **Q-003 Store name** in English and Ukrainian. Working title: "Head Bowling".
