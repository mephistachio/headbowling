# Reports

One file per task: `YYYY-MM-DD-<ID>.md` (e.g. `2026-12-03-M0-02.md`).
At a milestone gate: `YYYY-MM-DD-GATE-M<n>.md`.

Every report starts with "What the player will notice" (D-007, 2026-12-15): 2–4 bullets in plain words, no jargon. "Nothing a player will notice" is a valid answer for infrastructure or docs tasks — say it so.

## Template

```markdown
# <ID>: <task title>

**Branch:** task/<ID>-...   **PR:** <link or "no gh">
**Done by:** <subagents>

## What the player will notice
- …

## What was done
- …

## Changed files
- `src/...`: what and why

## How it was verified
| Command | Result |
|---|---|
| npm test | 72 passed |
| npm run check:assets | ✓ |
| npm run build | game bundle 31 KB gzip |

## Assets
| File | Source | License |
|---|---|---|

## QA verdict
<copied from qa-engineer>

## Deviations from the plan
- …

## Manual check for the owner
1. …

## Open questions
- …
```
