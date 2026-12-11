# Owner decisions

The agent only reads this file and adds items to "Open questions". The owner records decisions.

## Decided
- **D-000** Minimal release: 10 tracks, 6 heads, 2 upgrades, currency, head shop, ads. ~16 weeks.
- **D-001** Media assets are CC0-1.0 only, no attribution.
- **D-002** The agent runs in Claude Code; the supervisor reviews reports on GitHub.
- **D-003** All repository content is in English (code, docs, reports, commits, UI strings via `src/i18n/en.js`). Translations come later (M6). The agent talks to the owner in Ukrainian in the chat.
- **D-004** Producer review (2026-12-11). Release scope adds three core-feel features: **rope tension with a golden zone**, **spin with a hook on the lane**, and a **juice pass** (slow motion, strike replay, haptics, head reactions). Rope tension and spin go into M0, before the playtest. **Missions** and **second chance** (rewarded retry) are stretch `[S]`. Post-release backlog and the out-of-scope list (no real-time multiplayer, no story campaign, no selfie faces) are in `docs/GDD.md`.

## Open questions
- **Q-001 Fonts.** Unbounded and Rubik from Google Fonts use the OFL license (free for commercial use, but not CC0). Options: (a) allow OFL for fonts only; (b) switch to Kenney's CC0 fonts. Agent recommendation: (a).
- **Q-002 Code licenses.** The CC0 rule covers media. Allow MIT, BSD, ISC and Apache-2.0 for npm libraries? Agent recommendation: yes (three.js and cannon.js are MIT).
- **Q-003 Store name** in English and Ukrainian. Working title: "Head Bowling".
