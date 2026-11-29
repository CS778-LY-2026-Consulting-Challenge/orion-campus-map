# From Goal to Done

How Orion members and their AI agents turn a blurry goal into tested work.

**Status:** draft, 29 November 2026. Not yet agreed by the team.

In this guide, **you** are the team member and **the agent** is your AI agent. In the prompts you paste, "I" means you and "you" means the agent.

New machine, a missing skill, or a repository not yet set up: read [setup.md](setup.md).

## Rules for the agent

The agent:

1. Finds the current stage with [Where am I?](#where-am-i), tells you, and works on that stage only. It moves on when the stage's **Done when** is met and you agree.
2. Finds the facts, recommends an answer and waits. You make the decisions.
3. Gives you the command and prompt to paste for a skill marked **You type**. Only you can start those.
4. Commits, pushes, opens pull requests, merges or changes GitHub issues only when you ask for it, or run a prompt or skill that says it will.
5. Asks to commit and push the files a stage saved, at the end of that stage.

## Project rules

Follow these when planning or building.

- The evidence is in `docs/research/`. The release scope is in the newest `*-release-plan-proposal.md` there. It is a proposal until the team agrees it.
- Use the school's map data only within the permission recorded in that file, under **Data use and permission**. If that record is blank, ask before publishing anything built from the data.
- List only designated or user-marked study spaces. Prayer rooms, community spaces and disability resource rooms are never listed as spare study seats.
- Collect as little personal data as possible and keep no visit histories.
- Keep passwords and API keys out of the repository.

Code style rules are in `AGENTS.md`, under **Code style**.

## Receiving a goal

Each goal is a GitHub issue with one owner. Whoever hands it out fills in this card:

```markdown
## Goal
<the outcome wanted, not the solution>
## Why
<who it helps and what problem it solves>
## Constraints
<what must stay true; what other work it depends on>
## Out of scope
## Done when
<something a teammate can check>
## Owner and time box
<name; date to report back, even if unfinished>
```

Unknown fields are allowed: write "to be decided". Settling them is the first job.

The owner assigns the issue to themselves and creates a branch:

```bash
git switch -c goal/short-name
```

**Done when:** every card field is filled in or marked "to be decided", the owner is assigned, and the branch exists.

### Team check-ins

| After | Show the team | The team decides |
|---|---|---|
| Idea | Scope, open questions | Is this the right problem? |
| PRD | The spec | Is it worth building, and does it fit others' work? |
| QA | QA results, pull request | Can it merge? |

Write each decision on the goal issue.

Take these to the team as soon as they arise: tech stack, shared data or interfaces, release scope, data permission, and work that overlaps another goal.

## The loop

```text
Idea → Research? → Prototype? → PRD → Kanban → Implementation → QA / Code Review
                                                   ↑                   │
                                                   └─ failed checks ───┘
```

`?` marks an optional step. Run Idea, PRD and Kanban in **one session**, so the spec and tickets keep the full discussion. After a team check-in or a prototype, resume that session (`claude --resume`). If it nears about 150,000 tokens before Kanban ends, **you type** `/compact` between stages. Use a **new session for each ticket**.

### Where am I?

Check from the top and stop at the first match.

| What exists for this goal | Stage |
|---|---|
| The pull request is merged and every ticket is Done | Finished: close the spec and goal issues |
| A wayfinder map that is not clear yet | 1. Idea |
| The tickets for the next pull request are in Review / QA, QA incomplete | 7. QA / Code Review |
| Tickets in Blocked, Ready or In progress | 6. Implementation |
| A spec, and no team decision on it yet | 4. PRD |
| A spec the team agreed, no tickets | 5. Kanban |
| Decisions settled and the Idea check-in recorded, no spec | 4. PRD (first do 2 or 3 if a question is still open) |
| An open factual question | 2. Research |
| An open question about look or behaviour | 3. Prototype |
| Anything earlier, such as only the goal card | 1. Idea |

## 1. Idea

- **Aim:** turn the goal into clear scope and decisions.
- **Why:** a misunderstanding is cheapest to fix before any code exists.
- **Skill:** **You type** `/grill-with-docs`. It uses `grilling` and `domain-modeling`.

```text
/grill-with-docs
My goal is <issue link>. Read it and docs/research/. Tell me which questions
need research, a prototype or a team decision, and list those on the goal
issue.
```

If the goal is too big and unclear for one session, **you type** `/wayfinder` instead:

```text
/wayfinder
My goal is <issue link>. Read it and docs/research/.
```

`/wayfinder` plans the work. It creates a map issue with decision tickets. In each later session, type `/wayfinder <map link>` to settle the next ticket. The map is clear when nothing is left to decide. Then go to step 4 in a new session. `/to-spec` writes from the conversation, so first ask the agent to read the map and its resolved tickets.

- **Done when:** every question is answered, or listed on the goal issue for research, prototype or the team (with wayfinder, the map is clear); you have confirmed the summary; and the team's check-in decision is on the goal issue.
- **Saved in:** the goal issue (open questions, team decision), `GLOSSARY.md` (shared terms), `docs/adr/` (hard-to-reverse decisions).

## 2. Research (optional)

- **Aim:** answer factual questions, such as what an API returns or what a licence allows.
- **Why:** later sessions reuse the answer instead of exploring again.
- **When:** building would otherwise involve difficult exploring.
- **Skill:** `research`.

```text
Use the research skill to answer: <question>. Say what is unconfirmed. Save
the result to docs/research/<date>-<topic>.md.
```

- **Done when:** each question has a cited answer or is marked unknown.
- **Saved in:** `docs/research/`.

## 3. Prototype (optional)

- **Aim:** answer how something should look or behave, using rough code.
- **Why:** people judge a working example better than a description.
- **Skill:** `prototype`. To use a separate session, **you type** `/handoff` first and again to bring the result back.

```text
Use the prototype skill to answer: <one design question>. Show me options I
can try. Record my verdict and what implementation can reuse on goal issue
<link>. Keep the code on a prototype/<name> branch and leave the real code for
the implementation stage. Ask before committing or pushing.
```

- **Done when:** you have tried it, and your verdict is on the goal issue.
- **Saved in:** the prototype branch, with a link and verdict on the goal issue.

## 4. PRD

- **Aim:** describe the destination: problem, solution, user stories, implementation and testing decisions, out of scope.
- **Why:** implementation and review need one agreed description to check against.
- **Skill:** **You type** `/to-spec`. It writes from this conversation, so finish step 1 first. It asks you to confirm the **test seams** (where tests observe behaviour).

```text
/to-spec
Link the spec to goal <issue link>. Also save a copy in docs/specs/. Apply no
triage label until the team agrees it.
```

When the team agrees the spec, ask the agent to label it `ready-for-agent`.

- **Done when:** you agree with the user stories and test seams, and the team's decision to build it is on the goal issue.
- **Saved in:** a GitHub issue, with a copy in `docs/specs/`. The issue is the current version if the copy differs.

## 5. Kanban

- **Aim:** split the spec into tickets with blocking relationships.
- **Why:** small, thin end-to-end slices fit one session, can be checked alone, and show what can run in parallel.
- **Skill:** **You type** `/to-tickets`.

```text
/to-tickets <spec link>
Mark each ticket HITL (needs a human) or AFK (an agent can do it alone). Label
HITL tickets ready-for-human and AFK tickets ready-for-agent. List the user
stories each ticket covers. If the repository has no automatic checks yet,
make the first ticket set up strict type checking, linting, tests and checks
on each pull request. Add approved tickets to our project board.
```

- **Done when:** every user story is covered by a ticket, blockers are linked, and you approved the list.
- **Saved in:** GitHub issues, one per ticket, on the project board.
- **Board:** Blocked → Ready → In progress → Review / QA → Done. A ticket is Ready when every blocker is in Review / QA or Done. GitHub still shows it as blocked until the pull request closes the blocker: follow the board.

## 6. Implementation

- **Aim:** finish all the tickets, in a loop.
- **Why:** one tested ticket at a time keeps mistakes small and the agent's context fresh.
- **Skills:** `/implement` (**You type**), which uses `tdd` and `code-review`.

Take a Ready ticket, assign it, check you are on the goal branch, open a new session and run:

```text
/implement <ticket link>
Commit before the code review, and review against the commit you started from.
Commit any fixes. When the ticket passes, move it to Review / QA and keep it
open.
```

Repeat until no tickets remain, or until the tickets for one small pull request are done (see step 7). The pull request closes each ticket later.

A person handles HITL tickets.

After a few tickets have worked by hand, you can automate the AFK ones. **You type** `/implement-spec`. It runs tickets in parallel and reviews them once, at the end.

```text
/implement-spec <spec link>
Use my current goal branch as the integration branch. Work only on the AFK
tickets. Before merging a ticket, run the type check, lint, tests and build,
and show the output. Move each finished ticket to Review / QA, keep it open,
and treat it as complete for the tickets it blocks. In the final review,
compare against main, fix spec problems and broken project standards, and list
code smells for me. Ask me before you push, open a pull request or close a
ticket. Stop and ask me if a ticket fails or needs a decision.
```

- **Done when:** every ticket meets its acceptance criteria and is in Review / QA, and the type check, lint, tests and build pass, with the output shown.
- **Saved in:** commits on the goal branch, and ticket status on the board.

## 7. QA / Code Review

- **Aim:** check the code, then let a **human** check that it works for students.
- **Why:** passing tests does not show that the feature is right or usable.
- **Skill:** `code-review`, in a new session. It reports on two axes: Standards and Spec. No plugin skill writes the QA plan, so ask directly.

```text
Use mattpocock-skills:code-review to review this branch against main, with
spec <link>. After both reports, list what to fix: spec problems and broken
project standards. Mark code smells as optional.
```

```text
Create a QA plan for a human to test the work against spec <link>. For each
user story, give steps, the expected result and a pass/fail box. Include
phone screens and failure cases. Save it to docs/qa/. Leave every box blank.
```

A teammate other than the owner follows the plan. If no teammate can do it within the time box, the owner follows it and says so in the pull request. Turn each failure into a ticket linked to the spec, and return to step 6.

When all boxes pass, open a pull request with `Closes #<number>` for each ticket it delivers. The agent uses the `pr` skill to write the description. Keep it small: for a large goal, review, check and merge one ticket or a few related tickets at a time.

- **Done when:** every box in the QA plan is marked pass, each review finding is fixed or listed in the pull request as accepted by the owner, and the pull request is merged.
- **Saved in:** `docs/qa/`, and the pull request.

## When something else happens

| Situation | What to do |
|---|---|
| A bug or idea arrives from a teammate or tester, outside your tickets | **You type** `/triage` |
| A hard bug | `diagnosing-bugs` |
| A session went badly, such as a hard bug or a failed QA round | **You type** `/retro` in that session, before you clear it. It suggests better checks and instructions. |
| A merge conflict | The session that wrote the change resolves it: read each side's commits, pull request and ticket, keep both intents, and run the checks before finishing the merge. |
| Unsure where a module boundary belongs | `codebase-design` |
| End of a sprint, or code is getting hard to change | **You type** `/improve-codebase-architecture`. It reports options. Take your choice into step 1. |
| You need knowledge from another person | **You type** `/to-questionnaire` |
| Editing instructions for agents | `writing-for-agents` |
| Accounts, secrets or setup only a human can do | `wizard` |
| A reply is unclear | **You type** `/wait-what` |
| Unsure which skill fits | **You type** `/ask-matt` |
| Learning a technique, in a folder outside this repository | **You type** `/teach` |

At any other break between pieces of work, continue in the same session if there is room. **You type** `/clear` if nothing carries over. **You type** `/handoff` if the work moves (a new tool, a new folder, a teammate, or a side task found mid-phase), and link to saved files. Otherwise **you type** `/compact`.

Why we work this way, with sources: [code-quality.md](code-quality.md). Read it before changing this guide or questioning a practice.
