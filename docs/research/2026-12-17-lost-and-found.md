# Lost and found on the map (#315)

Date: 17 December 2026

**Status:** desk research for #315, under #293. It tests the [lost and found design draft](../design/sprint2-lost-and-found.md) and recommends; the team decides **build, change or drop** on #315. No survey or interview was run: #293 asks us to check with the teaching team before surveys or staff interviews, so AUSA has not been contacted.

In this note a **pickup point** is a place that takes in lost property and gives it back, such as AUSA Reception. AUSA's page calls them "locations"; the design draft calls them pickup points.

## Questions

1. How often do students lose things on campus?
2. What is hard about the current process?
3. Would students use a map for it?
4. Would AUSA Reception work with us?

#315 also asks: would showing only pickup points and opening hours be enough, and what are the privacy and safety risks of showing found items?

## Short answer

- **How often, and whether students would use it: unknown.** We found no campus figures, and the general surveys we found are commercial polls (finding 1).
- **What is hard is knowing where to look.** City Campus has at least six pickup points, items are often handed in somewhere other than where they were lost, and none of them lists online what it holds (finding 2).
- **Pickup points with their hours are enough for a first version, starting with AUSA Reception.** They are useful with no posts at all and carry far fewer risks than showing found items (findings 3 and 4). They still need their details checked and kept current, or the map sends students to the wrong place at the wrong time.
- **Showing found items carries real risks.** Mostly these are false claims, personal details in photos, and pointing people to unattended valuables. It also only works if AUSA logs items, which we cannot assume (finding 4).
- **Recommendation: change.** Put AUSA Reception on the map now, and add the other pickup points once their places and hours are confirmed. Drop posting and matching found items until AUSA agrees to take part. See [Recommendation](#recommendation).

## Findings

### 1. How often students lose things: no campus data

- AUSA's lost property page gives no numbers ([AUSA](https://ausa.org.nz/find-support/lostproperty)).
- The surveys we found are commercial polls of the general public, and they count things misplaced at home. For example, one found that Americans spend about 2.5 days a year looking for misplaced things ([Pixie survey, PR Newswire](https://prnewswire.com/news-releases/lost-and-found-the-average-american-spends-25-days-each-year-looking-for-lost-items-collectively-costing-us-households-27-billion-annually-in-replacement-costs-300449305.html)). None of them tells us how often a student loses something on campus.
- The design draft already flags the problem: losses are rare for any one student, "one or two a semester" (§12.2, an estimate). Rare use matters less for a feature inside a map that students already open for other things.
- **Unknown:** weekly volume and the most common items. Only AUSA Reception can tell us.

### 2. What is hard today: many pickup points, no list

From AUSA's lost property page ([AUSA](https://ausa.org.nz/find-support/lostproperty), also at [quick links](https://ausa.org.nz/quicklinks/lost-property/)):

- AUSA "collects and stores lost property from across the University of Auckland city campus", at Main AUSA Reception, Level 1, 4 Alfred Street, **9 am–4.30 pm on weekdays**.
- Items are also handed in at Campus Security, the Hiwa Recreation Centre, He Āhuru Mōwai, faculty receptions and the Assessment Services Centre. If an item reached one of these, "there's a good chance it'll find its way" to AUSA. The page gives no addresses, hours or contacts for these, and "faculty receptions" is not a list of places.
- AUSA advises: "Check All Locations", because "items are often found at a different location from where they were lost", and "Act Promptly", because "not all lost items are turned in".
- To report a loss, students fill in a form. To collect, they bring a description and, if asked, proof such as unlocking a device.
- The page does not say how long items are kept, and there is **no online list or photos** of what has been handed in.

**So the hard parts are:** knowing which pickup points exist and when they are open, walking between them, and not knowing whether an item is still on its way to AUSA. The first two are what a map with hours solves, as long as its details are right.

### 3. Would students use a map for it? Others think so, but nobody has measured it.

- **Duke University** keeps a map of where to drop off or look for lost items. It listed 25 locations with contacts in 2015 and 33 in 2023, after asking departments to update it ([Duke Today, 2023](https://today.duke.edu/2023/11/lost-something-heres-map-find-it-campus); [2015](https://today.duke.edu/2015/02/lostandfound)). A university thought a map of pickup points worth maintaining for eight years, and kept it current by asking the departments that run them. We did not find usage figures.
- **Crowdfind** gives universities an online catalogue of found items. The University of Nebraska–Lincoln, the University of Iowa and the University of Michigan use it, and staff log each item ([UNL](https://news.unl.edu/article/university-police-launch-new-lost-and-found-system); [Iowa](https://safety.uiowa.edu/lost-and-found); [Michigan](https://campusinfo.umich.edu/article/university-unions-lost-found)). A catalogue only helps students who know to look in it. A map they already open could point them to it, though this is our inference, not a finding.
- **Unknown:** whether our students would look on Orion first. A usability session could test whether they find the pickup points, and #172 already covers usability testing.

### 4. Showing found items: privacy and safety risks

| Risk | Why it matters | What would reduce it |
|---|---|---|
| **False claims** | A public photo or description shows a stranger what to describe at the pickup point. Lost property offices check each claim before handing an item over: Wilkes University uses a claim form, and UNL validates that the claimant is the owner ([Wilkes University](https://www.wilkes.edu/campus-life/safety-security/lost-and-found/index.aspx); [UNL](https://news.unl.edu/article/university-police-launch-new-lost-and-found-system)). | Show only a category and a pickup point ("a black backpack, at AUSA Reception"). Keep photos and details private, as the draft's "double-blind" matching does (§6–7), and keep the final check at the pickup point. |
| **Personal information in photos** | Student ID cards, bank cards, names on laptops, papers and screens identify people. Under the Privacy Act 2020, information about an identifiable person, including a photo of their ID card, is personal information ([Privacy Commissioner](https://www.privacy.org.nz/privacy-act-2020/privacy-principles/)), and the app is public. | Never show photos of ID cards, cards, documents or screens. ID items appear only as "an ID card", as the draft says. |
| **Pointing thieves to valuables** | A post saying "laptop left on Level 2, table by the window" invites anyone to take it before the owner does. | Post only items already handed in at a pickup point, never items left where they were found. |
| **Tracing people** | Where and when something was lost can reveal a person's routine. | Show the pickup point, not the place found. No public names or profiles, and no visit history, as in the team rules. |
| **Abuse of posts** | Fake or offensive posts. | Posting needs a Member account, and Admins can suspend authors (#322, from the sign-in decision #313). |
| **Stale information** | An item claimed or moved to AUSA still shows on the map, sending an owner to the wrong pickup point. | Only workable if pickup points mark items returned or moved. Without AUSA, we cannot keep it true. |

**Showing only pickup points and hours avoids the first five risks.** It shows places and times, nothing about any item or person. **It keeps a smaller version of the last one:** if a pickup point moves or changes its hours and the map does not, students go to a closed or wrong place. Starting with AUSA Reception, whose place and hours AUSA publishes, keeps that risk small, and showing where the hours came from lets students check.

### 5. AUSA cooperation: unknown

- We have not contacted AUSA, as #293 requires a check with the teaching team before staff interviews.
- The design draft's own analysis is that the whole item layer depends on "where the items come from" (§12.4). Without pickup points logging items, few finders will post and owners will see an empty map.
- AUSA Reception can go on the map from its public page alone. The other pickup points need their places and hours confirmed, which may mean asking the offices that run them.
- **Unknown:** whether AUSA would log items, confirm returns, or let us link to its report form. That is the first question for an interview once the teaching team agrees.

## Similar products

| Product | What works | What does not |
|---|---|---|
| **Duke lost and found map** | One map of all 33 pickup points, with contacts, kept up to date by the university. | Static: it does not show what each one holds. |
| **Crowdfind** (UNL, Iowa, Michigan) | Staff log each item, students browse a campus-wide catalogue, and claims are checked against staff records. | Paid by institutions and run by staff. Students have to know it exists. There is no map. |
| **Chargerback** | A cloud lost and found directory. Smith College's libraries use it: people report a lost item and staff search the database ([Smith College](https://libraries.smith.edu/news/have-you-lost-something); [Chargerback](https://chargerback.com/how-it-works.asp)). | Aimed mostly at hotels, airports and transport; staff do the searching. |
| **NotLost** | A staff tool for logging and matching found items, listed in the design draft ([G2](https://www.g2.com/products/notlost/reviews)). | Built for staff; we found nothing about a student-facing map. |
| **Lost Map** | Lost and found items as pins on a map ([App Store](https://apps.apple.com/bs/app/lost-map/id6744515001)). | Open to anyone with no official backing, so there is nobody to check claims. We found no usage figures. |

For comparison, **AUSA today** has one hub, a report form and proof of ownership at the pickup point, but several pickup points, weekday hours only and no list online.

## Does it truly help our users?

- **Pickup points with hours: yes, with a small risk.** Every student who loses something has to find the right pickup point at the right time, and AUSA itself tells them to check several places. Today that takes reading a web page and walking around. The risk is out-of-date details, which starting with AUSA Reception keeps small.
- **A found-item catalogue: only if it is kept true.** Without pickup points logging items it would mostly be empty or out of date, and it brings the risks in finding 4.
- **Unknown:** how often our students need it, and whether they would think to look in Orion.

## How it makes our map stronger

- **It is a new reason to open the map.** Losing something is stressful, and the map can answer "where do I go?" in one place.
- **It reuses what the map already has.** A pickup point is drawn like a facility, with a card, opening hours, its 3D floor and directions. It is its own kind of place, though: GLOSSARY's Facility type covers things students add, such as microwaves and printers.
- **It changes rarely.** Places and hours stay the same for months, so they need occasional checks rather than daily updates.

## What is still unknown

- How many items are handed in each week, and which kinds (AUSA).
- How long items are kept, and what happens to unclaimed ones (AUSA's page does not say).
- The places and opening hours of the other pickup points, and which faculty receptions take lost property.
- Whether students would look in Orion first (usability sessions).
- Whether AUSA would cooperate at all.

## Recommendation

**Change.** Put pickup points on the map, starting with AUSA Reception. Leave the found-item catalogue, matching and claim codes until AUSA agrees to log items.

**Smallest useful version:**

1. **AUSA Reception on the map,** with its hours (9 am–4.30 pm weekdays) and the date they were checked against AUSA's page. Show it on the campus map and on its 3D floor, with its own icon, and include it in search ("lost property").
2. **One card with the advice students need:** "Items are often handed in somewhere else, and many end up here. Also try Campus Security, Hiwa, He Āhuru Mōwai, your faculty reception and the Assessment Services Centre", with a link to AUSA's report form, and directions.
3. **No found items, photos or posts** in this version.

**Then:** add each other pickup point once its place and hours are confirmed, with the same "checked on" date.

**Later, only with AUSA:** ask the teaching team about an interview, then ask AUSA about volumes, holding periods, and whether they would log items. If they would, revisit the draft's catalogue and matching, keeping the safeguards in finding 4.

**If the team picks change:** the Lost and found table in the [sign-in design](../design/2026-12-15-sign-in-and-roles.md) assumes Members post and claim items. It would need updating to pickup points only.
