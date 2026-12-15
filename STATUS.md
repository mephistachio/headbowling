# Status

**Milestone:** M0. Foundation, core feel and playtest
**State:** IN PROGRESS
**Last task:** M0-10 "Make spin noticeable" (coach hint, hook trail, stronger hook with per-head multiplier, folds in the former M0-09). Branch `task/M0-10-spin-visible`. Report: `reports/2026-12-15-M0-10.md`. `qa-engineer` PASS WITH NOTES, 0 blockers. Awaiting supervisor review (gameplay feel per D-007).
**Next task:** M0-11 (juice pass: slow motion, strike replay, haptics toggle, head reactions), then M0-06 (playtest pack), then M0-08 (owner playtest). The replan itself is on branch `task/M0-replan` (docs-only PR, owner-merge per D-007).

## Owner decision needed
- Q-003 in `docs/DECISIONS.md` (store name).

## Known issues
- With a golden release the Noseless Marquis rolls off tracks 2 and 3 in the bot simulation. Intended as the speed-versus-control trade-off (GDD → "Rope tension"); confirm in the playtest that it feels fair rather than random.
- The rope meter stays on screen while the head rolls (it shows the pull at release). Unchanged from before; revisit with the UI style in M3.
- At full spin on track 1, the Peasant now overshoots the pins (deliberate: full spin is a commitment). Needs playtest confirmation that this feels like a trade-off rather than a punishment.
