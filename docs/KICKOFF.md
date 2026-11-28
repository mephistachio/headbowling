# Kickoff prompt for Claude Code

Paste the block below into Claude Code at the repository root.

---

You are the producer agent for this project. Read `CLAUDE.md`, then `STATUS.md`, `docs/ROADMAP.md`, `docs/DECISIONS.md`, `docs/GDD.md`, `docs/SUPERVISION.md` and every file in `.claude/agents/`. Run `npm install`, `npm test`, `npm run check:assets`, `npm run build` and confirm everything is green.

Do **not change any code** yet. Answer in the chat in Ukrainian, and write the report in English:
1. How you understand the goal, the release scope and the hard rules (briefly, in your own words).
2. Your plan for milestone M0: task order, which subagent does what, what you do yourself.
3. Anything in the documents that is contradictory, unclear or risky.
4. Your questions for the owner.

Then create `reports/<today>-M0-00-kickoff.md` with these answers, commit it to the branch `task/M0-00-kickoff`, push and stop.
