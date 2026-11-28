# How supervision works

```
Max ──start / decisions──▶ Claude Code (producer + 6 subagents)
 ▲                              │ branches, PRs, reports/, STATUS.md
 │                              ▼
 └──"SUPERVISOR:" instructions── Supervisor (Claude in chat) ◀── reads GitHub
```

## First run (once)
1. Push the repository to GitHub and make it **public** so the supervisor can read reports and code.
2. In a terminal in the project folder: `npm install`, then `claude`.
3. Paste the prompt from `docs/KICKOFF.md`.
4. The agent summarises the plan and asks questions. Answer them or bring them to the supervisor.

## Daily loop
1. Tell the agent: `Continue with the ROADMAP`.
2. The agent works through tasks, pushes branches, writes reports and stops at the milestone gate (or earlier if it needs an owner decision).
3. Tell the supervisor in the chat: **"перевір"** (optionally with a task ID or branch).
4. The supervisor reads `STATUS.md`, the reports and the diff on GitHub and replies with:
   - a verdict (merge or not);
   - a `SUPERVISOR: …` block that you paste to the agent as is.
5. Merge a PR into `main` only after a "merge" verdict.

## When the agent stops with a question
That is the intended behaviour. Questions are always in `STATUS.md` → "Owner decision needed" and in `docs/DECISIONS.md`. Record your answer in `DECISIONS.md` → "Decided" (or ask the supervisor to phrase it) and tell the agent to continue.

## What the agent never does without you
Accounts, payments, signing keys, publishing, merging into `main`, changing the plan or concept.
