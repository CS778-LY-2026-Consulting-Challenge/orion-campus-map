---
status: accepted
---

# Optional accounts give Volunteers and Admins their roles, and keep nothing about where people go

Agreed by the team on #316, 15 December 2026, for #313. The full design is in [Sign-in and roles](../design/2026-12-15-sign-in-and-roles.md).

ADR 0002 says the database keeps nothing about people. That made the shared team passphrase the only way to check changes: we could not give a Volunteer access without giving them everything, tell who made a decision, or take access away from one person.

We now let anyone sign in with Google, and nobody has to. An account holds an account number from the company, a role, dates, and, for Volunteers and Admins, a name the person types. If the person chooses, it also holds their saved places and followed facilities. It never holds an email address, full name or photo from the company.

Updated 17 December 2026: Google is the only way to sign in. The team first chose Google and Microsoft; Microsoft was dropped on #323, and no other way is planned (#322). The first Admin now comes from an invitation made with the passphrase, not from a role set in the database (#358).

## What changes in ADR 0002

- **There is now an account table.** "No user table, IP address, device or name is stored" becomes: no IP address or device is stored, and the only name is the one a Volunteer or Admin types for the team.
- **The event history stays anonymous.** `facility_events` stores no account. `actor` gains `volunteer`, used only when a Volunteer or Admin verifies a state, which settles it at once. `team` means a check or an undo by a Volunteer or an Admin.
- **Who sent and who decided a lasting change** is kept on `lasting_changes`, and deleted 30 days after the decision.
- **Quick updates, confirmations and thanks are never linked to an account,** even when the person is signed in: the web app sends them without the session cookie, and the API does not read one on them.
- **A Volunteer's or an Admin's own lasting change goes live at once,** and an Admin can undo it. Everyone else's waits for a check, in one queue in the order changes arrive.
- **The team passphrase is retired** once every Team member has signed in as Admin. The first Admin comes from an invitation link made with the passphrase.

## Rules

- Everything that works without an account today keeps working without one.
- Saved places and follows reach the server only if a signed-in person turns on **Use on all my phones**. Routines are never kept on the account, because they are a visit history.
- The session is a cookie that scripts cannot read. For that, the web app moves from GitHub Pages to a host that forwards `/api` to the API, so the browser sees one site.
- Admins suspend accounts; only the owner deletes one.
- An account nobody has signed in to for 90 days is deleted, except the last Admin who is not suspended, and so is everything when the project ends, unless someone agrees to run the app and tells the account holders.

## Considered Options

- **Keep the passphrase only.** Simple, but no Volunteer role is possible.
- **Accounts required for every update.** Our personas avoid sign-in, and the everyday action in Wheelmap, OpenStreetMap and FixMyStreet needs no account.
- **Coins for confirmed quick updates.** The server would have to link an update to an account until it is confirmed, which records where a person was and when.
- **Session token in local storage.** Any GitHub Pages site in our organisation, and any script on our page, could read it.
- **The API serves the web app.** One site, but the map would wait about a minute whenever Render's free service has been asleep.

## Consequences

- #292, #299 and the glossary change, as the [issue plan](../design/2026-12-15-sign-in-issue-plan.md#text-changed-on-existing-issues) lists.
- The web app gets a new address. Links to the old GitHub Pages address need a notice or a redirect.
- The Google registration needs owners and a shared contact address, not a personal one.
- A University Google account and a personal one both sign in (#339).
