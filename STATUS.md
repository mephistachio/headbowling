# Status

**Milestone:** M0. Foundation, core feel and playtest
**State:** IN PROGRESS
**Last task:** M0-01 (CI on Node 24, Pages live, README link, `npm audit fix`, split CI concurrency). Branch `task/M0-01-ci`. Report: `reports/2026-12-14-M0-01.md`.
**Next task:** M0-02 (debug overlay behind `?debug`), then M0-03 (settings), then M0-09 (QA follow-ups from M0-04/05). M0-06 (playtest doc) and M0-07 (moodboard) run in parallel on their own branches.

## Owner decision needed
- Q-003 in `docs/DECISIONS.md` (store name).

## Known issues
- With a golden release the Noseless Marquis rolls off tracks 2 and 3 in the bot simulation. Intended as the speed-versus-control trade-off (GDD → "Rope tension"); confirm in the playtest that it feels fair rather than random.
- The rope meter stays on screen while the head rolls (it shows the pull at release). Unchanged from before; revisit with the UI style in M3.
