# Design: sign-in and roles

Date: 15 December 2026. Terms are defined in the [glossary](../../GLOSSARY.md). The reasons for the sign-in methods are in the [research note](../research/2026-12-15-sign-in.md).

**Status: draft.** The rule on #293 is that the team decides first. Nothing here is built, and no build issue is created, until the decision is recorded on #313.

## Goals

- Signing in takes one or two taps and no new password, and nobody depends on one company's account.
- Everything that works without an account today keeps working without one.
- Each person can do only what their role allows, and the server checks it every time.
- We store as little about people as possible.

## Ways to sign in

Two buttons, one account system. Both lead to the same session and roles.

| Method | For whom | What it needs |
|---|---|---|
| **Continue with Google** | University students, whose email is hosted on Gmail; anyone with a Google account | Free registration with Google |
| **Continue with Microsoft** | Staff and anyone with a Microsoft account | Free registration with Microsoft |

Nothing else is built now. A code by email, GitHub or passkeys could be added later without a database change; the [research note](../research/2026-12-15-sign-in.md) compares them.

A person can connect both companies to one account: **Me → Ways to sign in → Add**. They must be signed in to do it. We never join two accounts because their email addresses look the same, because [attackers use that to take over accounts](https://www.microsoft.com/en-us/msrc/blog/2022/05/pre-hijacking-attacks).

## Roles

| Role | Who | How they get it |
|---|---|---|
| **Visitor** | Anyone who is not signed in. Most students | Nothing to do |
| **Member** | Anyone who signed in | Choose a way to sign in |
| **Volunteer** | Someone the team trusts to look after the map: checks changes and follows up broken facilities. A student or a staff member | Invitation link from an Admin |
| **Admin** | A signed-in Team member | Invitation link from an Admin, or the team passphrase for the first one |

An account has one role, and each role can do everything the one before it can. Start with about five Volunteers.

There is no separate Maintainer role. The same people notice what is broken and what is wrong on the map, so a Volunteer does both.

## What each role can do

This covers every feature on the Kanban on 15 December. "Phone" means the data stays in that browser; "account" means it follows the person to other phones.

### Using the map

| Feature | Issue | Visitor | Member | Volunteer | Admin |
|---|---|:-:|:-:|:-:|:-:|
| Map, search, room categories, 3D floors | #284, #300 to #303 | ✓ | ✓ | ✓ | ✓ |
| Directions, outdoors and between floors | #291, #310, #311 | ✓ | ✓ | ✓ | ✓ |
| Turn the kiwi on or off | #314 | Phone | Phone | Phone | Phone |

### Helping other students

| Feature | Issue | Visitor | Member | Volunteer | Admin |
|---|---|:-:|:-:|:-:|:-:|
| Update a facility's state | #281 | ✓ | ✓ | ✓ | ✓ |
| Update a room's state and seats | #149 | ✓ | ✓ | ✓ | ✓ |
| Add a tag, such as "quiet" | #309 | ✓ | ✓ | ✓ | ✓ |
| "Still right?" and "Say thanks" | #296, #297 | ✓ | ✓ | ✓ | ✓ |
| Send a lasting change: add, correct or remove a facility | #305 | Waits for a check | Waits | Waits | Waits |
| Correct a room's details | #307 | Waits for a check | Waits | Waits | Waits |

### Following and getting news

| Feature | Issue | Visitor | Member | Volunteer | Admin |
|---|---|:-:|:-:|:-:|:-:|
| Follow a facility, with alerts inside the app | #299 | Phone | Phone, or account if they choose | Same as Member | Same as Member |
| See how my updates helped | #298 | Phone | Phone | Phone | Phone |
| See whether my lasting changes were approved | New | | ✓ | ✓ | ✓ |
| Alert: a change is waiting for a check | #306 | | | ✓ | ✓ |
| Alert: a facility is confirmed as Not working or Absent | #312 | | | If built | If built |

### Looking after the map

| Feature | Issue | Visitor | Member | Volunteer | Admin |
|---|---|:-:|:-:|:-:|:-:|
| Approve or reject lasting changes and room details | #306, #307 | | | ✓ | ✓ |
| Repair list: what is broken, and mark it working again | #312 | | | If built | If built |
| Recent updates, and undo any update, room state or tag | #283, #149, #309 | | | | ✓ |
| Invite people, see who has a role, remove a role | New | | | | ✓ |

### Lost and found

Only if #315 is decided as "build". This follows its draft design.

| Feature | Visitor | Member | Volunteer | Admin |
|---|:-:|:-:|:-:|:-:|
| See pickup points and public cards | ✓ | ✓ | ✓ | ✓ |
| Post an item, claim one, get match alerts | | ✓ | ✓ | ✓ |
| Review posts that people reported | | | ✓ | ✓ |

### Rules that go with the tables

- **Nobody below Admin checks their own change.** Another Volunteer or an Admin does. We can only recognise a change as someone's own if they were signed in when they sent it.
- **Only Admins undo.** Rejecting deletes the text a student typed and cannot bring it back, so Volunteers see a confirmation first.
- **Quick updates, confirmations and thanks are never linked to an account,** even when the person is signed in. The web app does not send the session with them. So a Volunteer's tap counts as one person, like anyone else's.
- **The server's checks apply to every role.** For example, an Admin cannot add a facility outside the floor either (#238).
- **The repair list is not a repair request.** It says so, because we do not send anything to the University.

## Following, with and without an account

#299 says the followed list "stays in the browser and is never sent to the server". That stays true for everyone who does not ask for more.

| | Without an account | With an account |
|---|---|---|
| Where the list is kept | This browser | This browser, until the person turns on **Use on all my phones** |
| Changing phone or clearing the browser | The list is lost | The list comes back after signing in |
| Alerts | Inside the app, for changes since the last visit | The same, shown once per person instead of once per phone |
| Turning it off | Unfollow | The list is deleted from the server and stays on this phone |

A list of followed places can show where someone usually goes. That is why it is a choice, why nobody else can see it, including Admins, and why it is deleted with the account.

Build #299 as it is written. Keeping the list on an account is its own issue.

**Volunteers do not need to follow anything** to get their alerts. They see every waiting change, and every broken facility if #312 is built.

### The repair list

It needs no new table. A facility is on the list while its current state is a confirmed Not working or Absent (#296). When a Volunteer sees it working, they send the normal "Working" update, and it leaves the list. #312 still decides whether we build this, and whether building staff would use it.

## What people see

### Signing in

1. Open **Me** and tap **Sign in**. The sheet says: "You can use the map without an account. Sign in to see what happened to your changes, or to look after the map as a Volunteer."
2. It also says what we keep: "We keep an account number from Google or Microsoft. We do not keep your name, email or photo."
3. Choose a method, then an account.
4. The app opens again at the same building, floor and card, with any unfinished form still filled in.

| Situation | What the app does |
|---|---|
| The person cancels | Returns to the map: "You are not signed in." |
| The sign-in company or our API fails | "Sign-in did not work. Try again, or use the other button." The map still works |
| Their organisation blocks our app | Explains it, and suggests a personal account or the other button |
| The API was asleep (it can need about a minute) | The buttons show "Getting ready…" and wait, instead of opening an empty page |
| The app was opened inside another app, such as a chat app | Google does not allow sign-in there. "Open this page in Safari or Chrome to sign in", with a button to copy the link |
| The session ended | Ask again only when the next action needs it, and keep what was typed |

The app never opens a sign-in prompt by itself. The kiwi's single invitation after a first update belongs to the mascot research (#314).

### Me, after signing in

- The role, such as "Volunteer"
- **My changes:** lasting changes sent in the last 30 days: Waiting, Approved or Rejected
- **Following**, with the choice **Use on all my phones**
- **Look after the map**, for Volunteers and Admins: waiting changes, and the repair list if it is built
- **Recent updates** and **People**, for Admins
- **Ways to sign in**, **Sign out** and **Delete my account**

### Inviting and removing people

1. An Admin opens **People**, taps **Invite**, and chooses a role.
2. The app shows a link that works once and for 7 days. The Admin sends it privately.
3. The person opens it, signs in with any method, and types the name the team will see. A nickname is fine.
4. They now appear in **People** with that name and role.

To remove someone, an Admin taps **Remove role**. The person becomes a Member, the name is deleted, and their next request to check a change is refused. The last Admin cannot be removed.

The link means we never need to collect or look up anyone's email address.

## How sign-in works

```text
Web app (GitHub Pages)          API (Render)                    Google or Microsoft
1. make a secret, keep it
   in this tab; open    ------> /api/auth/{provider}/start
                                with the secret's hash  ------> choose account
2.                              /signin-{provider}      <------ signed reply
                                find or create account
3. app opens again      <------ redirect with a one-time code
4. send code + secret   ------> POST /api/auth/session
5. keep the session     <------ session token, role
6. Authorization: Bearer <token> on actions that need an account
```

Why it is built this way:

- **The API talks to the sign-in company**, using the Google and Microsoft handlers supplied for ASP.NET Core. No company's script runs on our page, and another method needs only another handler and button.
- **The session is a token in a header, not a cookie.** The web app and the API are on different sites, and Safari blocks cookies between them.
- **The one-time code lasts 2 minutes and needs the secret from the same tab.** Someone who gets hold of the link alone cannot use it, and nobody can trick a student into signing in to another person's account.
- **The session token is never in a web address**, so it does not end up in logs or browser history.
- **The API returns only to addresses on a fixed list** (the live app, the preview, and `localhost` in development).

### Session rules

| | Member | Volunteer, Admin |
|---|---|---|
| Session lasts | 30 days | 12 hours |
| Kept in | The browser's local storage | The same |

- The token is 32 random bytes. The database keeps only its SHA-256 hash.
- The API reads the role from the database on every request, so a removed role stops at once.
- Getting a role ends the person's other sessions.

**Known risk.** OWASP advises [against keeping session tokens in local storage](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html), because any script on the page can read them. The safer choice, a cookie that scripts cannot read, needs the web app and API on one site. We accept the risk for now because the sessions that can change the map for everyone last only 12 hours, and we add a content security policy that limits which scripts can run. All of the organisation's GitHub Pages sites share the same storage, so no other project should be published there. If we get our own web domain, put the web app and the API on it and move to the cookie.

## Database

This builds on the tables from #305 and #306, which are built but not merged yet. Names follow the existing code.

### New tables

```text
Accounts       Id uuid PK
               Role                text: member | volunteer | admin
               TeamName            text, 40, null; typed by the person, only while they have a role
               CreatedAt, LastSignInAt

SignInMethods  (Provider, Subject) PK
                                   Provider: google | microsoft
                                   Subject: the company's account number
               AccountId           FK -> Accounts, ON DELETE CASCADE
               AddedAt

Sessions       TokenHash bytea PK
               AccountId           FK -> Accounts, ON DELETE CASCADE
               CreatedAt, ExpiresAt

Invitations    Id uuid PK
               TokenHash bytea     UNIQUE
               Role                text
               CreatedByAccountId  FK -> Accounts, null, ON DELETE SET NULL
               CreatedAt, ExpiresAt
               UsedAt              null until used

RoleChanges    Id bigint PK
               AccountId           FK -> Accounts, ON DELETE CASCADE
               ByAccountId         FK -> Accounts, null, ON DELETE SET NULL
               OldRole, NewRole, At

Follows        (AccountId, FacilityId) PK            only if the person turns it on
               AccountId           FK -> Accounts, ON DELETE CASCADE
               FacilityId          FK -> Facilities
               LastSeenEventId     so that the same change alerts a person once
```

The methods are in their own table so that one person can use both, and so that adding a method later needs no database change. One-time codes stay in memory, like the rate limits, because there is one API instance. If the API restarts meanwhile, the person starts again.

### Changes to existing tables

```text
LastingChanges  + AuthorAccountId     FK -> Accounts, null, ON DELETE SET NULL
                + DecidedByAccountId  FK -> Accounts, null, ON DELETE SET NULL
                + DecidedAt           null while waiting

FacilityEvents  Actor gains the value 'volunteer'. No account is stored here.
```

`FacilityEvents` is the permanent history, so it stays anonymous. Who sent and who checked a change is kept on `LastingChanges`, where it can be deleted. Room updates (#149, #307) and tags (#309) should follow the same split when their tables are made.

All new columns can be empty, so existing rows need no change, and the current API version keeps working with the new tables during a deploy.

### How long we keep things

| Data | Deleted |
|---|---|
| Account, ways to sign in, sessions, name and follows | At once, when the person deletes the account |
| Follows | Also at once, when the person turns off **Use on all my phones** |
| Account nobody has signed in to | After 90 days |
| Who sent a lasting change | 30 days after it was sent |
| Who decided a lasting change | 30 days after the decision |
| Sessions and unused invitations | When they expire |
| Everything above | When the project ends, unless someone agrees to run the app and tells the account holders |

The clean-up runs when the API starts and once a day. The free API sleeps when nobody uses it, so a deletion can be late until the next visit; expired data is never used or shown meanwhile.

Never copy production accounts into the development database. Tests use made-up accounts.

## API

Errors keep the existing `{error, message}` form. **401** means "sign in", **403** means "your role does not allow this".

| Request | Who | Purpose |
|---|---|---|
| `GET /api/auth/{provider}/start` | Anyone | Go to Google or Microsoft |
| `GET /signin-google`, `/signin-microsoft` | The company | Its reply; handled by the library |
| `POST /api/auth/session` | Anyone with a code | Exchange the code for a session |
| `DELETE /api/auth/session` | Signed in | Sign out |
| `GET /api/me`, `DELETE /api/me` | Signed in | Role and name; delete the account. The last Admin is refused |
| `DELETE /api/me/sign-in-methods/{provider}` | Signed in | Remove a method, but not the only one |
| `GET /api/me/changes` | Signed in | My changes |
| `GET`, `PUT`, `DELETE /api/me/follows` | Signed in | Follows on all my phones |
| `POST /api/invitations` | Admin, or the passphrase | Make a link |
| `POST /api/invitations/accept` | Signed in | Take the role and set the name |
| `GET /api/people`, `DELETE /api/people/{id}/role` | Admin | People with a role; remove a role |
| `GET /api/waiting-changes`, `…/approve`, `…/reject` | Volunteer, Admin, or the passphrase | Existing; `GET` also marks the caller's own changes |
| `GET /api/updates`, `…/undo` | Admin, or the passphrase | Existing |

The existing requests that need no account do not change. `POST /api/facilities`, `PATCH /api/facilities/{id}` and `DELETE /api/facilities/{id}` accept a session if one is sent, only to record the author.

### Code changes to plan for

- `IsTeam` in `FacilityEndpoints.cs` becomes two ASP.NET Core policies, `CanCheck` and `IsAdmin`. A request with the passphrase counts as Admin until the passphrase is retired.
- CORS must allow the `Authorization` header, and the `PUT` method if follows use it.
- The API must trust Render's `X-Forwarded-Proto` as well as `X-Forwarded-For`. Without it, the return address it gives Google starts with `http` and Google refuses it.
- New settings: a client ID and secret for each company. Keep them in user secrets and in Render's environment, never in the repository or a `VITE_` variable.
- Ask Google for the `openid` scope only. Its handler asks for name and email by default, so this must be set; confirm early that it works alone. Microsoft's handler reads a basic profile, so our API receives a name and email for a moment. It must not save or log them.

## The passphrase

| Stage | Passphrase can |
|---|---|
| Now | Do everything the team does |
| Sign-in is live | The same, so nobody is locked out |
| Every Team member has signed in as Admin | Only create an Admin invitation, in case all Admins lose access |

Change the passphrase at the last stage, because it has been shared.

## Testing

- **API:** every row of the role tables that a request controls, for each role, including the refusals. Expired, reused and wrong codes, invitations and sessions. A removed role is refused on the next request.
- **Methods:** the same checks for each way to sign in. A Google and a Microsoft sign-in stay two accounts unless the person joins them.
- **Privacy:** a quick update sent by a signed-in person stores no account. Deleting an account leaves the map unchanged and no link behind. Follows never reach the server unless the person turned that on.
- **No real sign-in company in tests:** the tests replace its reply with a made-up one.
- **Real phones:** Google does not allow [plain HTTP or IP addresses](https://support.google.com/cloud/answer/15549257) as return addresses, except on `localhost`. Sign-in therefore cannot be tested on a phone through the laptop's Wi-Fi address. Use `localhost` on the laptop, then the deployed app on an iPhone and an Android phone.

## Not included

A code by email, other ways to sign in, badges, public profiles, rankings, saved places on several phones, and alerts while the app is closed.

## Conflicts with earlier decisions

These need the team's agreement, not only a code review:

| Earlier decision | What this design changes |
|---|---|
| ADR 0002: "No user table, IP address, device or name is stored" | Adds accounts, and a self-typed name for people with a role. Record it as ADR 0003. The event history stays anonymous |
| #292: "No accounts for students", and student accounts are out of scope | Any student may have an optional account. Nothing that works today starts to need one |
| #299: the followed list "is never sent to the server" | Still true, except for a signed-in person who turns on **Use on all my phones** |
| Kindness design: a lasting change needs sign-in once sign-in exists | Keeps it open to everyone, as agreed for #305 on 15 December |
| Glossary: a Volunteer is a signed-in student who adds facilities and checks changes | A Volunteer can also be staff, and also follows up broken facilities. Anyone can add facilities |
| #312 and #313 speak of maintainers as a separate group | One Volunteer role covers both |

## Decisions for the team

| # | Question | Suggestion |
|---|---|---|
| 1 | Build sign-in as described here? | Yes |
| 2 | Only Google and Microsoft for now? | Yes |
| 3 | One Volunteer role, with no separate Maintainer? | Yes. If #312 finds that repair staff should not check changes, look at this again |
| 4 | May any student have an optional account? | Yes, and update #292 before building |
| 5 | May a signed-in person keep their follows on the server, if they choose to? | Yes |
| 6 | Do a Volunteer's own changes also wait for someone else? | Yes |
| 7 | Are 90 days for unused accounts and 30 days for authors right? | Yes |
| 8 | Who owns the Google and Microsoft registrations, and the public contact address? | Two Team members, with a shared project address instead of a personal one |
| 9 | Who asks the teaching team about University accounts and privacy? | The owner of #313, before real students sign in |
