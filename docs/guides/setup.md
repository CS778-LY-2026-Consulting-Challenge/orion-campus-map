# Setup

Setup for [From Goal to Done](from-goal-to-done.md). **You** are the team member and **the agent** is your AI agent.

## Each member, once

1. Install Claude Code, Git and the GitHub CLI.
2. Sign in to GitHub and clone the repository:

   ```bash
   gh auth login
   ```

   ```bash
   gh repo clone CS778-LY-2026-Consulting-Challenge/orion-campus-map
   ```

3. Install the one required plugin, Matt Pocock's skills:

   ```bash
   claude plugin install mattpocock-skills@claude-plugins-official
   ```

   For other agents, follow the [installation instructions](https://github.com/mattpocock/skills). Command names and session controls in the guide are for Claude Code.

4. Open your sessions in the repository folder. Type `/` to find a skill. Choose `mattpocock-skills:code-review`, because Claude Code has its own `/code-review`. Claude Code's `/init` writes its own `CLAUDE.md`, so skip it: ours only imports `AGENTS.md`.

**Done when:** `gh auth status` shows you are signed in, and typing `/` lists the `mattpocock-skills` skills.

## Once for the repository (one member)

1. **You type** `/setup-matt-pocock-skills`. Choose GitHub and the default triage labels. The skill prefers to edit `CLAUDE.md`, so tell it to put the `## Agent skills` block in `AGENTS.md`.
2. Ask the agent to create any missing wayfinder labels: `wayfinder:map`, `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` and `wayfinder:task`.
3. Check that `AGENTS.md` has these three things, and add any that are missing:
   - The line that points agents to the guide:

     ```text
     When you receive a goal or a new task, follow docs/guides/from-goal-to-done.md.
     ```

   - The line that picks the plugin's review, also when `/implement` calls it:

     ```text
     `code-review` means `mattpocock-skills:code-review`, including when `/implement` or `/implement-spec` calls it.
     ```

   - A `## Code style` section.
4. Merge these changes by pull request.

**Done when:** `main` has `docs/agents/` and the three items in `AGENTS.md`, and `gh label list` shows the five triage labels and five wayfinder labels.

Once this is done, shorten this section to its **Done when** line.
