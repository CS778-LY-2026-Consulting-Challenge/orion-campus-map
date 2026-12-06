# AGENTS.md

When you receive a goal or a new task, follow docs/guides/from-goal-to-done.md.

`code-review` means `mattpocock-skills:code-review`, including when `/implement` or `/implement-spec` calls it.

## Code style

- Keep assistant attribution out of source files, documentation, commit messages,
  and pull requests. Do not add AI bylines, `Co-authored-by` trailers, or
  generated-by notices.
- Validate external data (APIs, user input, URLs, files, stored data) once,
  where it enters, using a schema or typed library. Inside that boundary,
  trust the types.
- Add a check only for a case that can really happen. State required values
  in the type.
- Let unexpected errors surface. Catch an error only where you can handle it.
- Write the simplest code that meets the ticket and its tests.
- Keep security, permission and privacy checks.

## Public repository

This repository is public: anyone can read the code, the issues, the pull
requests and every commit's history, and copies stay online after a change.

- Never commit secrets: API keys, tokens, passwords, private keys or
  connection strings. Put them in GitHub Actions secrets or an ignored `.env`
  file. `VITE_` variables are built into the web app and visible in the
  browser, so they must never hold secrets.
- Never commit personal information: real names beyond GitHub usernames,
  student IDs, email addresses, phone numbers, or usability notes, recordings
  and screenshots that identify a person.
- Never commit raw University map data. The map adapter reads it at runtime
  (S1-AC09). Tests use made-up data.
- Commit with your GitHub no-reply email address, not a personal one.
- Before pushing, check `git status` and the staged diff for files that should
  be ignored.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `CS778-LY-2026-Consulting-Challenge/orion-campus-map`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.
