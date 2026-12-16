# Design: sign-in and roles

Date: 15 December 2026, updated the same day after the review on #316, and on 17 December 2026 when Google became the only way to sign in (#322) and the first Admin became an invitation (#358). Terms are defined in the [glossary](../../GLOSSARY.md). The reasons for the sign-in methods are in the [research note](../research/2026-12-15-sign-in.md), and the decision is recorded in [ADR 0003](../adr/0003-optional-accounts-for-roles-and-saved-places.md).

**Status: agreed.** The team agreed this design on #316 on 15 December 2026. This document describes the final version; the priorities of its issues decide what is built first. What is still open is listed under [Open questions](#open-questions).

## Goals

- Signing in takes one or two taps and no new password.
- Everything that works without an account today keeps working without one.
- Each person can do only what their role allows, and the server checks it every time.
- We store as little about people as possible.
- People come back because the information is fresh, not because of rewards. Sign-in mainly serves Volunteers and Admins, plus students who want their saved places and follows on all their phones.

## Ways to sign in

One button: **Continue with Google**. It is for University students, whose email is hosted on Gmail, and anyone with a Google account. It needs only a free registration with Google (#323).

Nothing else is planned (decision on #322, 17 December 2026). Each other way either costs money or is not reliable enough for us:

| Way | Why not |
|---|---|
| Microsoft | A University account can't create a Microsoft Entra tenant to register the app. The personal routes need a credit card or a teammate's one-time student offer (#323) |
| GitHub | Free, but many students outside computing have no account |
| Email and password | We would keep email addresses, and resetting a password needs an email service and our own domain, which cost money |
| Code by email | Needs the same email service and domain |
| Passkeys | Tied to our address, so moving off `workers.dev` later would break every passkey. We would build them ourselves, and chat apps' browsers often don't support them |

Another way could be added later without a database change, because `SignInMethods` already keeps the company's name; the [research note](../research/2026-12-15-sign-in.md) compares them. With one way to sign in, an account has one Google account, and joining two ways (#333) is not planned.

## Roles

| Role | Who | How they get it | What it adds |
|---|---|---|---|
| **Visitor** | Anyone who is not signed in. Most students | Nothing to do | Everything that works today: the map, quick updates, lasting changes that wait for a check, following. How many thanks their updates received and how many people they helped, kept only in this browser |
| **Member** | Anyone who signed in | Choose a way to sign in | Saved places and follows on the account, if they choose. **My changes.** Reporting, once #312 decides what can be reported |
| **Volunteer** | Someone the team trusts to look after the map. A student or a staff member | Invitation link from an Admin | **Verify** a state. Approve or reject waiting changes. Their own changes go live at once. Later: choose which buildings, facility types and kinds of alert they receive |
| **Admin** | A signed-in Team member | An invitation link: the first one made with the passphrase, then from an Admin | Invite people, remove a role, suspend and lift a suspension. Undo. Handle reports |

In one line each:

- **Visitor** uses the map and helps, and nothing is linked to them.
- **Member** keeps their saved places and follows on all their phones, and sees what happened to their changes.
- **Volunteer** looks after the map.
- **Admin** looks after people and fixes mistakes.

An account has one role, and each role can do everything the one before it can. Start with about five Volunteers.

There is no separate Maintainer role. The same people notice what is broken and what is wrong on the map, so a Volunteer does both. If #312 finds that building staff should not check changes, look at this again.

## What each role can do

This covers every feature on the Kanban on 15 December. "Phone" means the data stays in that browser; "account" means it follows the person to other phones.

### Using the map

| Feature | Issue | Visitor | Member | Volunteer | Admin |
|---|---|:-:|:-:|:-:|:-:|
| Map, search, room categories, 3D floors | #284, #300 to #303 | ✓ | ✓ | ✓ | ✓ |
| Directions, outdoors and between floors | #291, #310, #311 | ✓ | ✓ | ✓ | ✓ |
| Saved places | No issue yet | Phone | Phone, or account if they choose | Same as Member | Same as Member |
| Turn the kiwi on or off | #314 | Phone | Phone | Phone | Phone |

### Helping other students

| Feature | Issue | Visitor | Member | Volunteer | Admin |
|---|---|:-:|:-:|:-:|:-:|
| Update a facility's state | #281 | ✓ | ✓ | ✓ | ✓ |
| Update a room's state and seats | #149 | ✓ | ✓ | ✓ | ✓ |
| Add a tag, such as "quiet" | #309 | ✓ | ✓ | ✓ | ✓ |
| "Still right?" and "Say thanks" | #296, #297 | ✓ | ✓ | ✓ | ✓ |
| **Verify** a state, which settles it at once | New | | | ✓ | ✓ |
| Send a lasting change: add, correct or remove a facility | #305 | Waits for a check | Waits | Live at once | Live at once |
| Correct a room's details | #307 | Waits for a check | Waits | Live at once | Live at once |
| Report a post or a change | With #312 | | ✓ | ✓ | ✓ |

### Following and getting news

| Feature | Issue | Visitor | Member | Volunteer | Admin |
|---|---|:-:|:-:|:-:|:-:|
| Follow a facility, with alerts inside the app | #299 | Phone | Phone, or account if they choose | Same as Member | Same as Member |
| See how my updates helped, and my thanks | #297, #298 | Phone | Phone | Phone | Phone |
| See whether my lasting changes were approved | New | | ✓ | ✓ | ✓ |
| Alert: a change is waiting for a check | #306 | | | ✓ | ✓ |
| Choose which buildings, types and kinds of alert to receive | New, later | | | ✓ | ✓ |
| Alert: a facility is confirmed as Not working or Absent | #312 | | | If built | If built |

### Looking after the map and the people

| Feature | Issue | Visitor | Member | Volunteer | Admin |
|---|---|:-:|:-:|:-:|:-:|
| Approve or reject lasting changes and room details | #306, #307 | | | ✓ | ✓ |
| Repair list: what is broken, and mark it working again | #312 | | | If built | If built |
| Recent updates, and undo any update, room state or tag | #283, #149, #309 | | | | ✓ |
| Invite people, see who has a role, remove a role | New | | | | ✓ |
| Suspend an account, from People or from a change or a report | New | | | | ✓ |
| Handle reports | With #312 | | | | ✓ |
| Delete an account | New | Own only | Own only | Own only | Own only |

### Lost and found

Only if #315 is decided as "build". This follows its draft design.

| Feature | Visitor | Member | Volunteer | Admin |
|---|:-:|:-:|:-:|:-:|
| See pickup points and public cards | ✓ | ✓ | ✓ | ✓ |
| Post an item, claim one, get match alerts | | ✓ | ✓ | ✓ |
| Review posts that people reported | | | ✓ | ✓ |

### Rules that go with the tables

- **One check queue, in the order changes arrive.** Changes from signed-in people do not go first, because that would quietly push students to sign in.
- **A Volunteer's or an Admin's own lasting change goes live at once.** It shows in **Recent updates**, where an Admin can undo it. A change they send while signed out waits like anyone else's. Because their signed-in changes need no check, approving their own signed-out change gains them nothing.
- **Verify is the only way a role changes a state's weight.** A Volunteer taps **Verify** on a card and chooses the state they see. It counts as a check: an Uncertain state (#296) is settled at once. It is the only event whose `Actor` is `volunteer`. The request carries the session so that the server can check the role, but the event stores no account.
- **Quick updates, confirmations and thanks are never linked to an account,** even when the person is signed in. The browser would send the session cookie with every request to our site, so the web app sends these with `credentials: 'omit'`, and the API does not read a session on them either, in case one arrives. So a Volunteer's ordinary tap counts as one person, like anyone else's.
- **Only Admins undo.** Rejecting deletes the text a student typed and cannot bring it back, so Volunteers see a confirmation first.
- **Only the owner deletes an account.** An Admin suspends instead, so an Admin's mistake cannot lose someone's data.
- **The server's checks apply to every role.** For example, an Admin cannot add a facility outside the floor either (#238).
- **The repair list is not a repair request.** It says so, because we do not send anything to the University.

## Saved places and follows, with and without an account

#299 says the followed list "stays in the browser and is never sent to the server". That stays true for everyone who does not ask for more. Saved places work the same way.

| | Without an account | With an account |
|---|---|---|
| Where the lists are kept | This browser | This browser, until the person turns on **Use on all my phones** |
| Changing phone or clearing the browser | The lists are lost | The lists come back after signing in |
| Alerts for followed facilities | Inside the app, for changes since the last visit | The same, shown once per person instead of once per phone |
| Turning it off | Unfollow, or remove the saved place | The lists are deleted from the server and stay on this phone |

Saved places and followed facilities can show where someone usually goes. That is why keeping them on the account is a choice, off until the person turns it on, why nobody else can see them, including Admins, and why they are deleted with the account.

**Routines are never kept on the account.** A routine says where and when someone goes, which is a visit history. If we build routines at all, they stay on the phone.

**Your own update does not alert you only on the phone that sent it.** Quick updates are not linked to an account, so another of the person's phones cannot know the update was theirs, and shows the alert.

Build #299 as it is written. Keeping the lists on an account is its own issue. Saved places on the phone have no issue yet: the **Saved places** item under Me is only a placeholder.

**Volunteers do not need to follow anything** to get their alerts. They see every waiting change, and every broken facility if #312 is built. Narrowing their alerts to buildings, facility types or kinds of alert comes later.

### The repair list

It needs no new table. A facility is on the list while its current state is a confirmed Not working or Absent (#296). When a Volunteer sees it working, they **Verify** it as Working, and it leaves the list. #312 still decides whether we build this, and whether building staff would use it.

### Reports

Members can report something that is wrong or unkind, such as a lost & found post or a change. What can be reported, and who receives it, is decided with #312. This design leaves room for it: reports go to Admins, and an Admin can suspend the author from a report. No table is designed yet.

## What people see

### Signing in

1. Open **Me** and tap **Sign in**. The sheet says: "You can use the map without an account. Sign in to keep your saved places on all your phones, to see what happened to your changes, or to look after the map as a Volunteer."
2. It also says what we keep: "We keep an account number from Google. We do not keep your name, email or photo."
3. Choose a Google account.
4. The app opens again at the same building, floor and card, with any unfinished form still filled in.

| Situation | What the app does |
|---|---|
| The person cancels | Returns to the map: "You are not signed in." |
| Google or our API fails | "Sign-in did not work. Try again." The map still works |
| Their organisation blocks our app | Explains it, and suggests a personal Google account |
| The API was asleep (it can need about a minute) | The buttons show "Getting ready…" and wait, instead of opening an empty page |
| The app was opened inside another app, such as a chat app | Google does not allow sign-in there. "Open this page in Safari or Chrome to sign in", with a button to copy the link |
| The session ended | Ask again only when the next action needs it, and keep what was typed |
| The account is suspended | "Your account is suspended. You can still use the map without signing in." Only **Delete my account** and **Sign out** work |

The app never opens a sign-in prompt by itself. The kiwi's single invitation after a first update belongs to the mascot research (#314).

### Me, after signing in

- The role, such as "Volunteer"
- **My changes:** lasting changes sent while signed in, until 30 days after each was decided: Waiting, Approved, Rejected, or Live for a Volunteer's own
- **Saved places** and **Following**, with the choice **Use on all my phones**
- **Look after the map**, for Volunteers and Admins: waiting changes, and the repair list if it is built
- **Recent updates** and **People**, for Admins
- **Sign out** and **Delete my account**

### Inviting people and removing a role

1. An Admin opens **People**, taps **Invite**, and chooses Volunteer or Admin.
2. The app shows a link that works once and for 7 days. The Admin sends it privately.
3. The person opens it, signs in with any method, and types the name the team will see. A nickname is fine.
4. They now appear in **People** with that name and role.

To remove someone's role, an Admin taps **Remove role**. The person becomes a Member, the name is deleted, and their next request to check a change is refused.

The link means we never need to collect or look up anyone's email address.

### Suspending

Members have no name or email, so an Admin usually starts from what the person did:

- **Suspend this author** on a waiting change, on a lasting change in **Recent updates**, or on a reported post. Quick updates have no author, so they offer no such button.
- **Suspend** next to a person in **People**.

A suspended account's sessions end. The person can still sign in, but only to sign out or delete the account; every other signed-in request is refused. Anything that works without an account still works, because we cannot tell who a Visitor is. Their waiting changes stay in the queue for a Volunteer to decide. An Admin can lift the suspension in **People**, which lists suspended accounts as "Member, suspended" with the date.

Suspending is not a ban: anyone can make another Google account. It stops one account from doing harm now.

### Admins and other Admins

An Admin can remove another Admin's role, or suspend them. The API refuses any change that would leave no Admin who is not suspended, including a last Admin deleting their own account. Every role change and suspension is recorded with who made it, and **People** shows that to all Admins.

## How sign-in works

The web app and the API look like one site to the browser. The web app moves from GitHub Pages to Cloudflare (#338): a Worker serves the web app and forwards `/api/…` and `/signin-…` to the API on Render.

```text
Browser                       Host (web app)             API (Render)              Google
1. Sign in  ----------------> /api/auth/google/start
                              ?returnTo=/building/…  --> start                ---> choose account
2.                            /signin-google  <------------------------------------ signed reply
                                                     --> handler checks it;
                                                         OnTicketReceived finds or
                                                         creates the account and
                                                         makes a session
3. back at returnTo  <------- redirect, with the session cookie
4. requests to /api that need an account send the cookie by themselves.
   Exceptions: quick updates, confirmations and thanks are sent with
   credentials: 'omit', so they never carry the cookie
```

Why it is built this way:

- **One site, so the session is a cookie that scripts cannot read.** Every repository in our GitHub organisation can publish a Pages site at the same address, and those sites share our local storage. A token in local storage could be read by any of them, and by any script on our page. The cookie is `HttpOnly`, `Secure`, `SameSite=Lax`, and named with the `__Host-` prefix so that it belongs to our site only.
- **The API does not serve the web app.** Render's free service sleeps; if the API served the web app, the whole map would take about a minute to open after a quiet spell.
- **The API talks to Google itself**, using the Google handler supplied for ASP.NET Core. No company's script runs on our page, and another method would need only another handler and button.
- **No temporary sign-in cookie.** By default, the handler keeps the sign-in result in a temporary cookie. Instead, the API makes the account and the session in `OnTicketReceived`, sets the session cookie, redirects, and ends the handling there, so that cookie is never written. The handler's short correlation cookie, which holds no personal data, still checks that the reply belongs to the browser that started.
- **Changes are protected against forged requests.** `SameSite=Lax` stops other sites sending the cookie with a form, and the API also refuses any request that changes something unless its `Origin` header is our site.
- **The API returns only to paths on our own site,** never to a full web address given in `returnTo`.
- **The session token is never in a web address**, so it does not end up in logs or browser history.

### Session rules

| | Member | Volunteer, Admin |
|---|---|---|
| Session lasts | 30 days from signing in | 12 hours from signing in |
| Kept in | A cookie that scripts cannot read | The same |

- Using the app does not make a session longer. A stolen session works for a fixed time at most, and the rule is simple to test.
- The token is 32 random bytes. The database keeps only its SHA-256 hash.
- The API reads the role and any suspension from the database on every request, so a removed role or a suspension stops at once.
- Getting or losing a role, and being suspended, end the person's other sessions, in the same transaction as the change. An old session never holds the new role, even for a moment.
- Starting a sign-in, the sign-in reply, and accepting an invitation are rate-limited per IP address, in memory like the existing limits.
- A content security policy, set by the host, limits which scripts can run.

### Hosting

| Option | Verdict |
|---|---|
| **Cloudflare: a Worker with static assets** | **Chosen** (#338). The web app's files are free and unlimited, and a short Worker forwards `/api/…` and `/signin-…` to Render, within 100,000 requests a day. Waiting for a sleeping API does not count as the Worker's CPU time. It builds a preview for each pull request and sends headers from `_headers` |
| Render static site | No: its rewrite cannot add request headers (see below), and whether it waits for a sleeping API is not documented |
| Netlify | No: its free plan's 300 credits a month cover about 20 deploys, against our 80, and a forwarded request times out after 26 seconds |
| Vercel | No: its free Hobby plan is for personal, non-commercial use |
| The API serves the web app | No: the map would wait for the sleeping API |
| Our own web domain for both | Possible later. It costs money and is not needed for one site |
| Stay on GitHub Pages with the token in local storage | No: the organisation's other Pages sites share the storage |

The comparison and its sources are on #338; the team agreed Cloudflare on 16 December. It is a Worker, not Cloudflare Pages, because Pages cannot forward to another site without one anyway. Moving the web app is #324, which also holds these rules:

- **Each caller keeps their own rate limit.** Behind the Worker, every request reaches Render from Cloudflare's servers. The Worker sends the caller's address from `CF-Connecting-IP` in a header with a shared secret, and the API trusts that address only when the secret matches.
- **Previews are read-only.** Each preview has its own address. It forwards to the live API, which refuses changes from any other `Origin`, so a preview shows the map but cannot save. Google also accepts only return addresses that we register, so sign-in is tested on the live site and on `localhost`, not on previews.
- **The API's own address stays.** `keep-api-awake.yml` and `deploy-api.yml` reach Render directly through `VITE_API_BASE_URL`. A Worker Cron Trigger could later take over waking the API, more punctually than GitHub's schedule.
- The site's address is `orion-campus-map.<subdomain>.workers.dev`, where the subdomain is chosen when the team's Cloudflare account is made. The account follows the same rule as the sign-in registrations: two Team members, and a shared contact address.

## Database

This builds on the tables from #305 and #306. Names follow the existing code.

### New tables

```text
Accounts        Id uuid PK
                Role                text: member | volunteer | admin
                TeamName            text, 40, null; typed by the person, only while they have a role
                SuspendedAt         null unless suspended
                CreatedAt, LastSignInAt

SignInMethods   (Provider, Subject) PK
                                    Provider: google
                                    Subject: the company's account number
                AccountId           FK -> Accounts, ON DELETE CASCADE
                AddedAt

Sessions        TokenHash bytea PK
                AccountId           FK -> Accounts, ON DELETE CASCADE
                CreatedAt, ExpiresAt

Invitations     Id uuid PK
                TokenHash bytea     UNIQUE
                Role                text: volunteer | admin
                CreatedByAccountId  FK -> Accounts, null, ON DELETE SET NULL
                CreatedAt, ExpiresAt
                UsedAt              null until used

AccountChanges  Id bigint PK
                AccountId           FK -> Accounts, ON DELETE CASCADE
                ByAccountId         FK -> Accounts, null, ON DELETE SET NULL
                Kind                role | suspend | unsuspend
                OldRole, NewRole    only when Kind is role
                At

SavedPlaces     (AccountId, PlaceKind, PlaceKey) PK      only if the person turns it on
                AccountId           FK -> Accounts, ON DELETE CASCADE
                PlaceKind           building | room | facility
                PlaceKey            building code, Room key (ADR 0001) or facility ID

Follows         (AccountId, FacilityId) PK              only if the person turns it on
                AccountId           FK -> Accounts, ON DELETE CASCADE
                FacilityId          FK -> Facilities
                LastSeenEventId     so that the same change alerts a person once
```

- **Following an Official facility that has no row yet creates its row,** after the same ID check as a first update (ADR 0002). That keeps one facility ID and the foreign key.
- **Saved places have no foreign key,** because buildings and rooms come from the map data, not our database. A saved place that no longer exists is left out when the list is read.
- The methods are in their own table so that one person can use both, and so that adding a method later needs no database change.
- There are no coin or shop tables. See [Left out](#left-out).

### Changes to existing tables

```text
LastingChanges  + AuthorAccountId     FK -> Accounts, null, ON DELETE SET NULL
                + DecidedByAccountId  FK -> Accounts, null, ON DELETE SET NULL
                + DecidedAt           null while waiting; for a Volunteer's own change, when it was sent

FacilityEvents  Actor gains 'volunteer', for Verify only. No account is stored here.
```

`FacilityEvents` is the permanent history, so it stays anonymous. `Actor` `team` keeps meaning a check or an undo, now by a Volunteer or an Admin. Who sent and who decided a change is kept on `LastingChanges`, where it can be deleted. A Volunteer's own change is saved as a lasting change that they sent and decided at once, so it shows in **Recent updates** and can be undone like any approval. Room updates (#149, #307) and tags (#309) should follow the same split when their tables are made.

All new columns can be empty, so existing rows need no change, and the current API version keeps working with the new tables during a deploy.

### How long we keep things

| Data | Deleted |
|---|---|
| Account, ways to sign in, sessions, name, saved places and follows | At once, when the person deletes the account |
| Saved places and follows | Also at once, when the person turns off **Use on all my phones** |
| Account nobody has signed in to, suspended or not | After 90 days, except the last Admin who is not suspended |
| Who sent a lasting change | 30 days after it was decided |
| Who decided a lasting change | 30 days after the decision |
| Sessions and unused invitations | When they expire |
| Everything above | When the project ends, unless someone agrees to run the app and tells the account holders |

- When an account is deleted while its changes wait, the changes stay in the queue and lose their author. They leave **My changes**.
- The clean-up runs when the API starts and once a day. The free API sleeps when nobody uses it, so a deletion can be late until the next visit; expired data is never used or shown meanwhile.
- Never copy production accounts into the development database. Tests use made-up accounts.

## API

Errors keep the existing `{error, message}` form. **401** means "sign in", **403** means "your role does not allow this" or "your account is suspended".

| Request | Who | Purpose |
|---|---|---|
| `GET /api/auth/{provider}/start?returnTo=` | Anyone; rate-limited | Go to Google |
| `GET /signin-google` | Google, through the host; rate-limited | Its reply. Makes the session and sets the cookie |
| `DELETE /api/auth/session` | Signed in | Sign out |
| `GET /api/me`, `DELETE /api/me` | Signed in, also when suspended | Role, name and suspension; delete the account. Refused if it would leave no Admin |
| `GET /api/me/changes` | Signed in | My changes |
| `GET`, `PUT`, `DELETE /api/me/saved` | Signed in | Saved places and follows on all my phones |
| `POST /api/invitations` | Admin, or the passphrase | Make a link |
| `POST /api/invitations/accept` | Signed in; rate-limited | Take the role and set the name |
| `GET /api/people` | Admin | People with a role, and suspended accounts |
| `DELETE /api/people/{id}/role` | Admin | Remove a role |
| `PUT`, `DELETE /api/people/{id}/suspension` | Admin | Suspend, or lift a suspension |
| `POST /api/lasting-changes/{id}/suspend-author` | Admin | Suspend this author. Refused if the change has no author |
| `POST /api/facilities/{id}/verify` | Volunteer, Admin | Verify the state they see |
| `GET /api/waiting-changes`, `…/approve`, `…/reject` | Volunteer, Admin, or the passphrase | Existing; `GET` also marks the caller's own changes |
| `GET /api/updates`, `…/undo` | Admin, or the passphrase | Existing |

The existing requests that need no account do not change. `POST /api/facilities`, `PATCH /api/facilities/{id}` and `DELETE /api/facilities/{id}` accept a session if one is sent: from a Member it records the author, and from a Volunteer or an Admin the change goes live at once.

### Code changes to plan for

- `IsTeam` in `FacilityEndpoints.cs` becomes two ASP.NET Core policies, `CanCheck` and `IsAdmin`. A request with the passphrase counts as Admin until the passphrase is retired.
- The web app calls the API at `/api` on its own site, as the Vite dev server already does with its proxy. Cross-site requests are no longer needed, so CORS can be removed once the move is done.
- The return address given to Google must be on our site, such as `https://<site>/signin-google`. Set the public address in the API's settings and build return addresses from it, rather than trusting forwarded host headers.
- New settings: Google's client ID and secret. Keep them in user secrets and in Render's environment, never in the repository or a `VITE_` variable.
- Ask Google for the `openid` scope only. Its handler asks for name and email by default, so this must be set; confirm early that it works alone.
- The Pages workflow is replaced by the new host's deploy. The site moves from `/orion-campus-map/` to the root of its address.

## The passphrase

| Stage | Passphrase can |
|---|---|
| Now | Do everything the team does |
| Sign-in is live | The same, so nobody is locked out |
| Every Team member has signed in as Admin | Nothing: it is removed from the server |

The first Admin comes from an Admin invitation made with the passphrase, following [Making the first Admin](../guides/shared-saving-api.md#making-the-first-admin). Nobody changes a role in the database by hand. If every Admin loses access after the passphrase is retired, a Team member adds an Admin invitation to the database and sends its link in the same way.

## Testing

- **API:** every row of the role tables that a request controls, for each role, including the refusals. Expired and reused invitations and sessions. A removed role and a suspension are refused on the next request.
- **Cookie and forged requests:** the cookie is `HttpOnly`, `Secure`, `SameSite=Lax` and `__Host-`. A request that changes something without our `Origin` is refused. `returnTo` with a full web address is refused.
- **Method:** Google only. No temporary sign-in cookie is set.
- **Volunteers:** Verify settles an Uncertain state and stores no account. A Volunteer's own change goes live, shows in Recent updates and can be undone.
- **Admins:** suspending from a change, from a report and from People. No change leaves the app without an Admin who is not suspended.
- **Privacy:** a quick update, a confirmation and a thanks sent by a signed-in person carry no cookie, and store no account. Deleting an account leaves the map unchanged and no link behind, and its waiting changes stay without an author. Saved places and follows never reach the server unless the person turned that on.
- **No real sign-in company in tests:** the tests replace its reply with a made-up one.
- **Real phones:** Google does not allow [plain HTTP or IP addresses](https://support.google.com/cloud/answer/15549257) as return addresses, except on `localhost`. Sign-in therefore cannot be tested on a phone through the laptop's Wi-Fi address. Use `localhost` on the laptop, then the live site on an iPhone and an Android phone.

## Left out

These were discussed on #316 and left out.

| Idea | Why |
|---|---|
| **Coins and a mascot shop** | Paying for a confirmed quick update needs a link between the update and the account until the confirmation arrives, which records where a person was and when. That conflicts with ADR 0002 and the rule to keep no visit histories. If the team wants coins later, pay them only for approved lasting changes, which already have an author, and wait for #314 |
| **Routines on the account** | A routine is a visit history. If built, it stays on the phone |
| **Signed-in people's changes first in the queue** | It quietly pushes students to sign in |
| **Admins deleting accounts** | Suspending is enough. Only the owner deletes, so an Admin's mistake cannot lose someone's data |
| A code by email, other ways to sign in | Not needed now; see the research note |
| Badges, public profiles, rankings, alerts while the app is closed | Not part of this design |

What keeps people coming back is fresh information and easy updates, not rewards. Those ideas need no account; see the [Sprint 2 board clean-up](2026-12-15-sprint-2-board-clean-up.md#coming-back).

## Conflicts with earlier decisions

The team agreed these changes on #316. [ADR 0003](../adr/0003-optional-accounts-for-roles-and-saved-places.md) records them, and the issue texts change as the [issue plan](2026-12-15-sign-in-issue-plan.md#text-changed-on-existing-issues) lists.

| Earlier decision | What this design changes |
|---|---|
| ADR 0002: "No user table, IP address, device or name is stored" | Adds accounts, and a self-typed name for people with a role. The event history stays anonymous |
| #292: "No accounts for students", and student accounts are out of scope | Any student may have an optional account. Nothing that works today starts to need one |
| #299: the followed list "is never sent to the server" | Still true, except for a signed-in person who turns on **Use on all my phones** |
| Kindness design: a lasting change needs sign-in once sign-in exists | Keeps it open to everyone, as agreed for #305 on 15 December |
| Glossary: a Volunteer is a signed-in student who adds facilities and checks changes | A Volunteer can also be staff, verifies states and follows up broken facilities. Anyone can add facilities |
| Glossary: the Team is recognised by the passphrase | Team members sign in as Admins; the passphrase is retired |
| #312 and #313 speak of maintainers as a separate group | One Volunteer role covers both |
| The web app is published on GitHub Pages | It moves to a host that forwards `/api` to the API |

## Decisions

This is the only list of the decisions. Agreed on #316 on 15 December 2026.

| # | Question | Decision |
|---|---|---|
| 1 | Build sign-in as described here? | Yes |
| 2 | Only Google and Microsoft for now? | Yes. Changed on 17 December 2026: Google only, and no other way is planned (#322) |
| 3 | One Volunteer role, with no separate Maintainer? | Yes. If #312 finds that repair staff should not check changes, look at this again |
| 4 | May any student have an optional account? | Yes. Update #292 before building |
| 5 | May a signed-in person keep saved places and follows on the server, if they choose to? | Yes. Routines never |
| 6 | Do a Volunteer's own changes wait for someone else? | No. They go live at once, and an Admin can undo them |
| 7 | Are 90 days for unused accounts and 30 days after the decision for authors right? | Yes |
| 8 | Where is the session kept? | In a cookie that scripts cannot read, with the web app moved to a host that forwards `/api` |
| 9 | Do Volunteers get a separate Verify action? | Yes, and it settles an Uncertain state at once |
| 10 | How is the first Admin made? | Set directly in the database. Changed on 17 December 2026: with an invitation link made with the passphrase, so nobody copies a session or changes a role by hand (#358) |
| 11 | Can Admins delete accounts? | No. They suspend; only the owner deletes |
| 12 | Coins and a shop? | Not now. See [Left out](#left-out) |
| 13 | Does the check queue favour signed-in people? | No. One queue, in the order changes arrive |

## Open questions

| Question | Who answers | By |
|---|---|---|
| What can be reported, and who receives it? | #312 | With #312's decision |
| Does the repair list get built, and would building staff use it? | #312 | With #312's decision |

Answered:

- **Owners of the Google registration:** Zachary-8023, wanyan2333 and the team's shared account. The public contact address is the team's shared one (#323).
- **University accounts:** a University Google account and a personal one both signed in on the live site on 17 December 2026 (#339). The team decided not to ask the teaching team.
