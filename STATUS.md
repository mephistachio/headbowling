# Status

**Milestone:** M0. Foundation, core feel and playtest
**State:** IN PROGRESS
**Last task:** M0-04 and M0-05 (rope tension and spin) were merged into `main` in PR #1 (merge commit `2daaafa`, feature commit `1c9e0d1`). Report: `reports/2026-12-11-M0-04-05.md`. Retroactive `qa-engineer` review is being added on branch `task/M0-04-05-qa`.
**Next task:** M0-01 (CI, Pages, Node 24 Actions, npm audit fix per Q-B); then M0-02 and M0-03 sequentially, with M0-06 and M0-07 running in parallel on their own branches (per supervisor note, 2026-12-12).

## Owner decision needed
- Q-003 in `docs/DECISIONS.md` (store name).

## Known issues
- With a golden release the Noseless Marquis rolls off tracks 2 and 3 in the bot simulation. Intended as the speed-versus-control trade-off (GDD → "Rope tension"); confirm in the playtest that it feels fair rather than random.
- The rope meter stays on screen while the head rolls (it shows the pull at release). Unchanged from before; revisit with the UI style in M3.
