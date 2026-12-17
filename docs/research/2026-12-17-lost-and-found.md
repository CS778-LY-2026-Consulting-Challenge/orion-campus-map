# Lost and found on the map (#315)

Date: 17 December 2026

**Status:** desk research for #315, under #293. It tests the [lost and found design draft](../design/sprint2-lost-and-found.md) and recommends; the team decides **build, change or drop** on #315. No survey or interview was run: #293 asks us to check with the teaching team before surveys or staff interviews, so AUSA has not been contacted.

## Questions

1. How often do students lose things on campus?
2. What is hard about the current process?
3. Would students use a map for it?
4. Would AUSA Reception work with us?

#315 also asks: would showing only pickup points and opening hours be enough, and what are the privacy and safety risks of showing found items?

## Short answer

- **How often, and whether students would use it: unknown.** We found no campus figures, and the general surveys we found are commercial polls (finding 1).
- **What is hard is knowing where to look.** City Campus has at least six places that take in lost property, items are often handed in somewhere other than where they were lost, and none of them lists online what it holds (finding 2).
- **Pickup points with their hours are enough for a first version.** They are useful with no posts at all, need nobody to cooperate, and carry almost none of the risks of showing found items (findings 3 and 4).
- **Showing found items carries real risks.** Mostly these are false claims, personal details in photos, and pointing people to unattended valuables. It also only works if AUSA logs items, which we cannot assume (finding 4).
- **Recommendation: change.** Build the pickup-point layer now; drop posting and matching found items until AUSA agrees to take part. See [Recommendation](#recommendation).

## Findings

### 1. How often students lose things: no campus data

- AUSA's lost property page gives no numbers ([AUSA](https://ausa.org.nz/find-support/lostproperty)).
- The surveys we found are commercial polls of the general public, and they count things misplaced at home. For example, one found that Americans spend about 2.5 days a year looking for misplaced things ([Pixie survey, PR Newswire](https://prnewswire.com/news-releases/lost-and-found-the-average-american-spends-25-days-each-year-looking-for-lost-items-collectively-costing-us-households-27-billion-annually-in-replacement-costs-300449305.html)). None of them tells us how often a student loses something on campus.
- The design draft already flags the problem: losses are rare for any one student, "one or two a semester" (§12.2, an estimate). Rare use matters less for a feature inside a map that students already open for other things.
- **Unknown:** weekly volume and the most common items. Only AUSA Reception can tell us.

### 2. What is hard today: many desks, no list

From AUSA's lost property page ([AUSA](https://ausa.org.nz/find-support/lostproperty), also at [quick links](https://ausa.org.nz/quicklinks/lost-property/)):

- AUSA "collects and stores lost property from across the University of Auckland city campus", at Main AUSA Reception, Level 1, 4 Alfred Street, **9 am–4.30 pm on weekdays**.
- Items are also handed in at Campus Security, the Hiwa Recreation Centre, He Āhuru Mōwai, faculty receptions and the Assessment Services Centre. If an item reached one of these, "there's a good chance it'll find its way" to AUSA. The page gives no hours or contacts for those desks.
- AUSA advises: "Check All Locations", because "items are often found at a different location from where they were lost", and "Act Promptly", because "not all lost items are turned in".
- To report a loss, students fill in a form. To collect, they bring a description and, if asked, proof such as unlocking a device.
- The page does not say how long items are kept, and there is **no online list or photos** of what has been handed in.

**So the hard parts are:** knowing which desks exist and when they are open, walking between them, and not knowing whether an item is still on its way to AUSA. The first two are exactly what a map with hours solves.

### 3. Would students use a map for it? Others think so, but nobody has measured it.

- **Duke University** keeps a map of where to drop off or look for lost items. It listed 25 locations with contacts in 2015 and 33 in 2023, after asking departments to update it ([Duke Today, 2023](https://today.duke.edu/2023/11/lost-something-heres-map-find-it-campus); [2015](https://today.duke.edu/2015/02/lostandfound)). A university thought a map of desks worth maintaining for eight years. We did not find usage figures.
- **Crowdfind** gives universities an online catalogue of found items. The University of Nebraska–Lincoln, Iowa and Michigan use it, and staff log each item ([UNL](https://news.unl.edu/article/university-police-launch-new-lost-and-found-system); [Michigan](https://campusinfo.umich.edu/article/university-unions-lost-found)). A post on the forum of ACUI, an association for college union staff, says the main challenge is that "students need to know it exists" ([ACUI forum](https://communitiesstaging.acui.org/communities/open-forum/forum/discussion/lost-and-found-promotion/)). A map that students already use could help with exactly that.
- **Unknown:** whether our students would look on Orion first. A usability session could test whether they find the pickup points, and #172 already covers usability testing.

### 4. Showing found items: privacy and safety risks

| Risk | Why it matters | What would reduce it |
|---|---|---|
| **False claims** | A public photo or description shows a stranger what to describe at the desk. Lost-property offices check each claim before handing an item over: Wilkes University uses a claim form, and UNL validates that the claimant is the owner ([Wilkes University](https://www.wilkes.edu/campus-life/safety-security/lost-and-found/index.aspx); [UNL](https://news.unl.edu/article/university-police-launch-new-lost-and-found-system)). | Show only a category and a place ("a black backpack, at AUSA Reception"). Keep photos and details private, as the draft's "double-blind" matching does (§6–7), and keep the final check at the desk. |
| **Personal information in photos** | Student ID cards, bank cards, names on laptops, papers and screens identify people. Under the Privacy Act 2020, information about an identifiable person, including a photo of their ID card, is personal information ([Privacy Commissioner](https://www.privacy.org.nz/privacy-act-2020/privacy-principles/)), and the app is public. | Never show photos of ID cards, cards, documents or screens. ID items appear only as "an ID card", as the draft says. |
| **Pointing thieves to valuables** | A post saying "laptop left on Level 2, table by the window" invites anyone to take it before the owner does. | Post only items already handed in to a desk, never items left where they were found. |
| **Tracing people** | Where and when something was lost can reveal a person's routine. | Show the desk, not the place found. No public names or profiles, and no visit history, as in the team rules. |
| **Abuse of posts** | Fake or offensive posts. | Posting needs a Member account, and Admins can suspend authors (#322, from the sign-in decision #313). |
| **Stale information** | An item claimed or moved to AUSA still shows on the map, sending an owner to the wrong desk. | Only workable if desks mark items returned or moved. Without AUSA, we cannot keep it true. |

**Showing only pickup points and hours avoids every risk above.** It shows places and times, nothing about any item or person.

### 5. AUSA cooperation: unknown

- We have not contacted AUSA, as #293 requires a check with the teaching team before staff interviews.
- The design draft's own analysis is that the whole item layer depends on "where the items come from" (§12.4). Without desks logging items, few finders will post and owners will see an empty map.
- **Unknown:** whether AUSA would log items, confirm returns, or let us link to its report form. That is the first question for an interview once the teaching team agrees.

## Similar products

| Product | What works | What does not |
|---|---|---|
| **Duke lost and found map** | One map of all 33 places to look, with contacts, kept up to date by the university. | Static: it does not show what each place holds. |
| **Crowdfind** (UNL, Iowa, Michigan) | Staff log each item, students browse a campus-wide catalogue, and claims are checked against staff records. | Paid by institutions and run by staff. Students have to know it exists. There is no map. |
| **NotLost, Chargerback** (from the design draft) | Staff tools with photo recognition and matching. | Built for staff; the student side is a web form. |
| **Lost Map and student projects** (from the design draft) | Lost and found items as map pins. | Few users and no official backing, and student projects stop when their authors graduate. |
| **AUSA today** | One hub, a report form, and proof of ownership at the desk. | Several desks, weekday hours only, and no list online. |

## Does it truly help our users?

- **Pickup points with hours: yes, and with no risk.** Every student who loses something has to find the right desk at the right time, and AUSA itself tells them to check several places. Today that takes reading a web page and walking around.
- **A found-item catalogue: only if it is kept true.** Without desks logging items it would mostly be empty or out of date, and it brings the risks in finding 4.
- **Unknown:** how often our students need it, and whether they would think to look in Orion.

## How it makes our map stronger

- **It is a new reason to open the map.** Losing something is stressful, and the map can answer "where do I go?" in one place.
- **It needs no new system.** A pickup point can be a facility with opening hours on the existing map and 3D floors, with the same cards and directions.
- **It keeps the map honest.** It shows places and hours, which change rarely, so it stays true without daily updates.

## Recommendation

**Change.** Build the pickup-point layer now. Leave the found-item catalogue, matching and claim codes until AUSA agrees to log items.

**Smallest useful version:**

1. **Lost property points on the map:** AUSA Reception and each other desk AUSA lists, with opening hours, as a facility type with its own icon. Show them on the campus map and on their 3D floor, and include them in search ("lost property").
2. **One card with the advice students need:** "Items are often handed in somewhere else and many end up at AUSA Reception. Check here first", with a link to AUSA's report form, and directions to the desk.
3. **No found items, photos or posts** in this version.

**Before building:** confirm each desk's location and hours, since AUSA's page gives hours for its own Reception only.

**Later, only with AUSA:** ask the teaching team about an interview, then ask AUSA about volumes, holding periods, and whether they would log items. If they would, revisit the draft's catalogue and matching, keeping the safeguards in finding 4.

## What is still unknown

- How many items are handed in each week, and which kinds (AUSA).
- How long items are kept, and what happens to unclaimed ones (AUSA's page does not say).
- The opening hours and exact locations of the other desks.
- Whether students would look in Orion first (usability sessions).
- Whether AUSA would cooperate at all.
