# How this project is built with Claude

This project is built with Claude Code. Claude drafts, reviews and writes most of the code; I own
the decisions, the rules, the scope and every merge. This page describes the loop, from the brief
to a merged pull request.

## 1. Design before code

Claude read the brief and the dataset and drafted an implementation design: architecture, data
model, authentication, endpoints, tests, deployment. I then challenged it section by section, and
the design changed where my answer differed from the draft. A few of those calls:

- **Prisma over Kysely.** I have to explain every line in a demo, so the ORM I know wins over a
  lighter one I do not.
- **Permissions, not role checks.** A user has one role, but routes and the UI check permissions
  read from one matrix: a new right is one line, a new role one migration and one line.
- **Authentication and authorization apart.** Who you are and what you may do change for different
  reasons, so they live in separate modules with separate guards.
- **A tree that shows intent.** Nest and React conventions, one folder per kind of thing.
- **Revocable tokens without new infrastructure.** Access tokens are bound to a session row that
  one statement can revoke; Redis is named as the scaling step, not built.

The result is [`docs/superpowers/specs/`](docs/superpowers/specs/).

## 2. Rules before code

The engineering rules were written into the design (§2) before any code and are handed to every
agent: simplicity first (no speculative abstraction, standard library and framework before custom
code), a structure that shows intent, clean code, no magic strings or numbers, comments only for a
why, no hacks, tests at every level, Conventional Commits, and a definition of done.

## 3. Review rounds on the design

The design went through four reviews, each by a fresh Claude agent with a narrow brief:

1. **A general challenge**: hacks, naive choices, gaps against the brief.
2. **A final pass**: brief coverage line by line, SOLID, KISS, DRY, security.
3. **Security and bugs**: thinking like a pentester, and like the CTO who will review the demo.
4. **Over-engineering**: every mechanism kept, simplified or cut, with the risk that cutting
   accepts.

I triaged every report: accepted, adapted, or refused with a reason. I also changed my mind when
the stakes changed. I first kept client-side sorting and no pagination: 230 rows sort instantly.
Later, reviewing the API, I reversed that call myself. What is judged is an API that scales, so
pagination (keyset, behind the brief's array) and sorting moved to the server.

## 4. Simplify, and name what is left out

The security round added mechanisms for rare cases: a grace window on token rotation, a signed
proxy header for rate limiting, a second throttle tier. The last round cut them back. One example:
a table of refresh tokens became a single hash on the session row, with the same theft detection.
Every case left out is listed in the design's §15, with why not now and what we would do: a scope
chosen on purpose, not an oversight.

## 5. A plan in reviewable blocks

The [implementation plan](docs/superpowers/plans/) splits the work into blocks, each one
pull request small enough to review in one sitting. It started with thirteen, 0 to 12; the API
reference (5b), pagination (6b) and a polish pass (9b) came in along the way, then routes (13),
seventeen in all. It fixes the names, signatures, constants and tests once, so blocks written
separately fit together.

## 6. One agent per block

Block 0, the first commit, was the main session's. Every later block is implemented by a fresh
Claude agent that receives the design, the rules and its block's tasks. It works test-first and
commits in small, conventional steps. Before opening the pull request, it:

1. runs lint, type checks, unit and end-to-end tests;
2. re-reads its diff against the rules;
3. re-reads the design and its block, to check it delivered exactly what was asked, nothing more.

Once the pull request is open, it waits for CI to pass.

## 7. Review, iterate, merge

- The main Claude session checks the pull request first: CI green, nothing outside the block.
- I review the blocks where the risk is (authentication, sessions, the web app's architecture) on
  GitHub and leave my comments there. I then ask Claude to read them: for each one it proposes and
  applies a fix, or says why not, answers the thread in one line and resolves it. A targeted fix is folded into the commit it belongs to, so the history stays clean.
  On block 1, for example, I asked for a 403 message built from the roles allowed rather than a
  fixed string, and for the database settings split into separate variables; both were applied
  and their threads closed. The loop repeats until I approve. Docs and mechanical pull requests
  merge after a skim once CI is green. A staff-level review agent then read the whole repository,
  and its findings went into dedicated pull requests.
- I merge with "Rebase and merge", so each reviewed commit lands on `main` as written. After the
  first commit, nothing reaches `main` without a pull request; agents push only their own branch.

## 8. Guardrails

- Secrets never appear in prompts, code or history.
- Every AI-assisted commit carries a `Co-Authored-By: Claude` trailer, so the history shows it.
- Each decision is recorded in the design (§13) with its reason, the alternative it beat and its
  cost, so I can defend it.
