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
- **D-007** Visible progress first (2026-12-15). Owner played the first build and noticed only the rope tension; spin went unnoticed. Too much of M0 so far was invisible process. From M0-01 onwards, infrastructure is frozen: no new tooling or process tasks unless something is broken. The remaining M0 work is about what the player sees. M0 is re-ordered: **M0-10** (make spin noticeable — coach hint, lane trail, stronger hook, folds in the former M0-09 QA follow-ups) → **M0-11** (juice pass moved from M2-06 — slow motion, strike replay, haptics with on/off toggle, head reactions) → M0-06 (playtest pack) → M0-08 (owner playtest). The former M0-02 (debug overlay), M0-03 (settings, minus the haptics toggle which lives in M0-11) and M0-07 (moodboard) move to the start of M1 as M1-07, M1-08, M1-09. M2-06 is removed. Every task report now starts with a "What the player will notice" section (2–4 bullets in plain words; "nothing noticeable" is a valid answer and must be said so).

## Open questions
- **Q-003 Store name** in English and Ukrainian. Working title: "Head Bowling".
