# Orion Campus Map: Final Pain Points, Solutions and Evidence

Team Orion · 25 November 2026 · Design Week (Product Design) · with agreed priorities

This file merges the team's four research outputs into one list. Pain points or solutions that several members described in different words are combined into one entry. Every pain point links to several solutions, and most solutions address several pain points. All evidence is listed at the end, with links. Section 1 holds the priority levels the team agreed on 25 November.

**Source documents merged**

| Code | Document | Contents |
|---|---|---|
| **PPR** | *Pain Point Research.docx* | Reddit-based pain points and features (Vidia); facility-status research, app-store reviews and a hands-on test of the official map (Kevin); feature ideas (XiyunLiu); *CampusAlive Multiuser Pain Point Research v2* (24 problem themes P01–P24, 41 sources) |
| **UNS** | *Orion Campus User Needs Synthesis, 24 Nov 2026* (PDF) | 22 user needs (N01–N22) across six user groups, 40 sources |
| **CMA** | *Community Maps & Architecture Research.docx* (Kevin) | How community maps (Waze, OpenStreetMap, Google Maps, FixMyStreet and others) keep their data accurate, plus suggested architecture |
| **PSE** | *Campus Map Project: Pain Points, Solutions and Evidence.md* | Literature review: 5 pain points and 1 design risk, 6 dropped pain points |

**How evidence strength is rated here**

- **Strong:** at least two external studies with participant data, plus local accounts.
- **Moderate:** several independent local accounts, or one study with participant data.
- **Weak:** a single account, institutional documents only, or a team hypothesis.

No project interviews have been done yet. Local accounts (mostly r/universityofauckland) are self-selected and don't show how common a problem is. Every rating below should be re-checked after the user interviews.

---

## 1. Priorities (agreed by the team, 25 November 2026)

### Pain-point levels

Level 0 is the highest priority. PP3 is at Level 0 because the survey showed strong demand for finding study spaces.

| Level | Pain points |
|---|---|
| **0** | **PP3** Study spaces |
| **1** | **PP1** Find facilities · **PP2** Working now? |
| **2** | **PP4** Room codes and entrances · **PP6** Practical details · **PP8** Stale information · **PP9** Reporting |
| **3** | **PP5** Location · **PP7** Accessible routes |
| **4** | **PP10** Fit into the day |
| **5** | **PP11** Discovery and people |

The design risk (DR) isn't ranked on its own. It is handled with PP8 at Level 2.

### Solution levels

**How they were set:** each solution takes the level of the highest-priority pain point it **mainly** solves (● in the map in section 3). Partial help (○) only orders solutions within a level: those serving more and higher-level pain points at lower cost come first.

| Level | Solution | Mainly solves | Also helps | Cost |
|---|---|---|---|---|
| **0** | **S7** Study-space finder: tags (quiet, outlets, group, computers) and floor-level "busy now" reports that expire | PP3 | — | Low |
| **1** | **S3** Status confirmations: "Still working?", last-confirmed time, expiry | PP2, PP8 | PP3, DR | Low–Medium |
| | **S1** Search in everyday words and room codes | PP1, PP4 | PP3, PP6, PP10 | Low |
| | **S6** Nearest free or working alternative | PP2 | PP3, PP10 | Low |
| | **S2** Facility cards | PP1, PP6 | PP4, PP7 | Low |
| **2** | **S9** Link to UoA Maps, plus an entrance-to-floor guide | PP4 | PP5 | Low |
| | **S13** Temporary notices that expire | PP8 | PP2, PP6, PP7 | Low |
| | **S8** Snap to add, with moderation | PP8, DR | PP1, PP9 | Medium |
| **3** | **S10** Low-cost location aids: choose a start point, floor indicator, marked entrances | PP5 | PP4 | Low |
| | **S12** Accessible route options | PP7 | PP6 | Medium |
| **4** | **S14** Break planner | PP10 | PP1 | Medium |
| **5** | **S15** Discovery: tips, tours, events | PP11 | PP1 | Medium |
| | **S16** "Join Me!" meetups | PP11 | — | Medium, privacy risk |

### Wait list

| Solution | Why it waits | What would bring it back |
|---|---|---|
| **S4** QR codes on facilities | Stickers need permission from building or facility managers | A facilities or library contact agrees to a small pilot |
| **S5** Reports routed to the repair team | There's no known contact or system to send reports to | Property Services or IT accepts reports by email or form |
| **S11** Beacon positioning | Needs Wi-Fi or Bluetooth infrastructure the team can't install | The university offers positioning data, e.g. through MapsIndoors |

### Notes for building

1. **S7 can't stand alone at Level 0.** "Busy now" reports work like S3's status confirmations (quick answer, timestamp, expiry), and users need S1 search to find study spaces. Build the shared reporting mechanism and basic search together with S7.
2. **PP9 (Reporting, Level 2) has no main solution** while S4 and S5 wait; S8 helps only partly. *Open proposal, not yet agreed:* when someone marks a facility "not working" in S3, the card shows the fault to everyone and links to the University's existing maintenance-reporting page [U12]. This needs no repair-team contact.
3. **PP2 relies on in-app reporting without QR codes.** Updates go through the facility card, so S3 must stay to one or two taps.
4. **PP5 relies on S10 only.** Users pick their start point by hand.
5. **S8 is part of the original vision but sits at Level 2.** That works if the team adds the pilot facilities and study spaces itself before launch.
6. **The design risk is covered by S3 and S8 only.** Their expiry, confirmations and admin review carry the weight.
7. **The levels are provisional.** Re-check them against the full survey summary (#57) and the interviews.

---

## 2. Summary

### Pain points (11 + 1 design risk)

| # | Priority | Pain point | Main users | Evidence | Merged from | Linked solutions |
|---|---|---|---|---|---|---|
| **PP1** | L1 | Everyday facilities (microwaves, printers, water, toilets, parent rooms) are hard to find | Students, new students, caregivers | Moderate | Vidia 2 · Kevin 2 · Xiyun 1 · UNS N01, N13 · PPR P09 · PSE 3 (part) | S1, S2, S4, S8, S14, S15 |
| **PP2** | L1 | Can't tell whether a facility works or is usable right now | Students, facilities staff | Moderate | Kevin 1 · Xiyun 2 · Vidia 2 (queues) · UNS N19 · PPR P10 | S3, S4, S6, S5, S13 |
| **PP3** | L0 | Study spaces are full or unsuitable, with no way to check before going | Students | Moderate | Vidia 1, 4 · Kevin 3 · Xiyun 3 · UNS N02 · PPR P11 | S7, S1, S3, S6 |
| **PP4** | L2 | Room codes, building numbers and entrances are confusing | New and exchange students, visitors, staff | **Strong** | Vidia 3 · Kevin 4 · UNS N05 · PPR P01, P02 · PSE 1 | S1, S9, S2, S10 |
| **PP5** | L3 | Location is unreliable indoors, between indoors and outdoors, and across floors | All map users | **Strong** | PSE 2 · Kevin 5 (location dot) | S10, S11, S4, S9 |
| **PP6** | L2 | Practical details are missing or scattered (entrances, lifts, hours, equipment, who may use it, what's needed first) | All users, especially visitors | **Strong** | PSE 3 · Xiyun 1 · Kevin hands-on test · UNS N07, N09 · PPR P04, P06 | S2, S1, S12, S13 |
| **PP7** | L3 | Routes ignore accessibility needs and personal preferences | Disabled users, caregivers, all walkers | Moderate | PSE 5 · Xiyun (accessibility users) · UNS N11 · PPR P07 | S12, S2, S11, S13 |
| **PP8** | L2 | Map information goes stale and is hard to correct | All users, information owners | Moderate | Vidia 5 · Kevin 5 · Xiyun 6 · PSE 4 · UNS N16, N20 · PPR P18, P23 | S8, S3, S13, S5 |
| **PP9** | L2 | No clear way to report broken facilities or follow the repair | Students, facilities staff | Moderate | Kevin 6 · Xiyun 4 · UNS N14 · PPR P17 | S5, S4, S8 |
| **PP10** | L4 | Hard to fit meals, printing and study into the gaps between classes | Commuters, students between classes | Weak | Xiyun 5 · UNS N03 · PPR P12 · PSE dropped "time pressure" | S14, S6, S1 |
| **PP11** | L5 | Hard to discover useful places, activities and people to join | New students, commuters | Weak | Vidia 6, 7 · Xiyun 7 · UNS N04 · PPR P22 · PSE dropped "events" | S15, S16 |
| **DR** | — | *Design risk:* contributors forget, duplicate reports or get things wrong | The app itself | Moderate | PSE 6 · Kevin crowdsourcing lessons · CMA · UNS N20 | S8, S3, S4, S5 |

### Solutions (16)

| # | Priority | Solution | Pain points addressed | Evidence for the solution | Cost |
|---|---|---|---|---|---|
| **S1** | L1 | Search in everyday words: "microwave", "printer", building or room codes, with near-miss matching (303 vs 303S) | PP1, PP3, PP4, PP6, PP10 | Moderate | Low |
| **S2** | L1 | Facility cards: building, floor, room, photo, equipment, hours, who may use it, prerequisites, entrance and step-free access in one place | PP1, PP4, PP6, PP7 | Moderate | Low |
| **S3** | L1 | Live status from quick confirmations ("Still working?"), showing when it was last confirmed and expiring old answers | PP2, PP3, PP8, DR | Moderate | Low–Medium |
| **S4** | Wait list | QR code on each facility: opens its page without an app download, confirms status, reports a problem, and tells the app where the user is | PP1, PP2, PP5, PP9, DR | Moderate | Low |
| **S5** | Wait list | Problem reports sent to the responsible team, with duplicate checks and Unresolved / In progress / Fixed tracking | PP2, PP8, PP9, DR | Moderate | Medium |
| **S6** | L1 | Suggest the nearest working alternative when the first choice is broken, busy or closed | PP2, PP3, PP10 | Weak | Low |
| **S7** | L0 | Study-space finder: tags (quiet, power outlets, group, computers) and "busy now" reports by floor; sensors only as a later option | PP3 | Moderate | Low (reports) / High (sensors) |
| **S8** | L2 | Community add and edit with moderation: snap a photo to add a facility, confirmations, admin review, edit history and undo, university sign-in, light rewards; the team fills in pilot facilities before launch | PP1, PP8, PP9, DR | Moderate | Medium |
| **S9** | L2 | Wayfinding that reuses existing maps: link to UoA Maps for indoor and outdoor directions; add building photos and an entrance-to-floor guide | PP4, PP5 | Moderate | Low |
| **S10** | L3 | Low-cost location aids: choose a start point, floor indicator, automatic map rotation, marked entrances | PP4, PP5 | Weak (suggested by participants, untested) | Low |
| **S11** | Wait list | Hybrid indoor positioning with Wi-Fi or Bluetooth beacons plus GPS | PP5, PP7 | Moderate (tested with 6 users) | **High** |
| **S12** | L3 | Route options and accessibility: shortest, sheltered or step-free routes, full-route preview, accessible entrances and lifts marked | PP6, PP7 | Moderate | Medium |
| **S13** | L2 | Temporary notices that expire: closures, broken lifts, changed entrances, works | PP2, PP6, PP7, PP8 | Moderate | Low |
| **S14** | L4 | Timetable-aware break planner: next class plus facilities reachable in the break, with walking times | PP1, PP10 | Weak (team idea) | Medium |
| **S15** | L5 | Discovery: student tips and hidden gems, self-guided campus tours, campus events | PP1, PP11 | Weak | Medium |
| **S16** | L5 | "Join Me!" short location-based meetups for study, lunch or coffee | PP11 | Weak (team idea, privacy risk) | Medium |

---

## 3. Pain point × solution map

● = main solution · ○ = partial help

| | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 | S10 | S11 | S12 | S13 | S14 | S15 | S16 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **PP1** Find facilities | ● | ● | | ○ | | | | ○ | | | | | | ○ | ○ | |
| **PP2** Working now? | | | ● | ● | ○ | ● | | | | | | | ○ | | | |
| **PP3** Study spaces | ○ | | ○ | | | ○ | ● | | | | | | | | | |
| **PP4** Codes & entrances | ● | ○ | | | | | | | ● | ○ | | | | | | |
| **PP5** Location | | | | ○ | | | | | ○ | ● | ● | | | | | |
| **PP6** Practical details | ○ | ● | | | | | | | | | | ○ | ○ | | | |
| **PP7** Accessible routes | | ○ | | | | | | | | | ○ | ● | ○ | | | |
| **PP8** Stale information | | | ● | | ○ | | | ● | | | | | ● | | | |
| **PP9** Reporting | | | | ● | ● | | | ○ | | | | | | | | |
| **PP10** Fit into the day | ○ | | | | | ○ | | | | | | | | ● | | |
| **PP11** Discovery & people | | | | | | | | | | | | | | | ● | ● |
| **DR** Contributor risk | | | ○ | ○ | ○ | | | ● | | | | | | | | |

**What the map shows:** S1–S5 and S8 each address 4–5 pain points, and together they cover the four facility pain points (PP1, PP2, PP8, PP9) plus the design risk. That matches what CMA found: no existing campus app shows whether everyday facilities are working right now. Navigation (PP4, PP5, PP7) has the strongest evidence, but UoA Maps already covers much of it, so S9 (reuse it) is the cheapest route.

---

## 4. Pain points in detail

### PP1 · Everyday facilities are hard to find

**Priority:** Level 1
Students regularly ask where microwaves, printers, water fountains and toilets are. Some are hidden, and the official map has no category for them.

**Evidence**
- Students ask on Reddit where to find microwaves, printers and water fountains [R2, R3, R5, R6, R7]. One needed two tries to reach the 201E basement microwaves (PPR, Kevin).
- None of the official map's 10 facility categories covers microwaves or printers. Searching "printer" returns nothing, and "microwave" returns only kitchens and parents' rooms [R25].
- Toilets were the most searched object type in MazeMap's logs, followed by computer and study rooms [A1].
- ROAMer added defibrillator and drinking-water layers after launch because the university's IT department requested them [A8].
- Kitchen and parent-room details sit on separate official pages, with hours and access listed elsewhere [U3, U13].
- Other universities have built microwave maps [X9]. Lost On Campus marks free microwaves but updates slowly (PPR, Kevin).

**Solutions:** S1 ● S2 ● · S4 ○ S8 ○ S14 ○ S15 ○

### PP2 · Can't tell whether a facility works or is usable right now

**Priority:** Level 1
Students only find out a microwave, printer or socket is broken when they arrive, then have to look for another.

**Evidence**
- Kate Edger has 8–10 microwaves, but often only one is usable, and queues are long [R1].
- Printers jam, print blank pages or go down, especially in deadline weeks [R4].
- Library power sockets fail repeatedly, and students only find out by trying them [R8]. A binding machine was broken and students got contradictory advice [R9].
- Library hours include floor-specific times and temporary notices, so being listed doesn't mean being open now [U6].
- In the CAMPUS study, 40.1% of 177 student reports were live status updates [A9].
- Existing campus maps only show live status where sensors or university systems exist (meeting rooms, parking, desks). None lets students confirm or correct status (PPR, Kevin; CMA) [X7, X10].

**Solutions:** S3 ● S4 ● S6 ● · S5 ○ S13 ○

### PP3 · Study spaces are full or unsuitable, with no way to check

**Priority:** Level 0
The library and Kate Edger are often full, seats are held with bags, and students aren't sure which empty rooms they may use. "Suitable" covers different needs: quiet, group work, power, desk space, booking and permission.

**Evidence**
- Students describe full study spaces and long searches for a seat [R10, R11, R12], requests for quiet alternatives [R13], booked-out study rooms [R14], and the need for desk space and quiet [R15].
- Official booking and library rules show that eligibility and booking differ by space [U7, U8].
- Universities that show live study-space occupancy use sensors, which are accurate but expensive [X7].
- *Caution:* prayer rooms, community spaces and disability resource rooms are not spare study seats [U16, U17, U18].

**Solutions:** S7 ● · S1 ○ S3 ○ S6 ○

### PP4 · Room codes, building numbers and entrances are confusing

**Priority:** Level 2
Six-digit room codes (e.g. 302-150), similar building numbers (303 vs 303S), connected buildings, and a hillside campus where different entrances lead to different floors.

**Evidence**
- Local accounts describe students unable to find tutorial rooms, confusion between building identifiers, and getting lost in the first days [R16, R17, R18, R19].
- A 2024 University report recognises that campus complexity is hard for new staff and students [U15]. Sheffield's consultation found inconsistent naming across information channels [A12].
- MazeMap logs (about 20,000 devices, 19 months): wayfinding requests peak at the start of each semester, and over 70% are inside buildings [A1].
- Building search, entry and exit points, floor layouts and room search were all challenges for 22 participants [A2]. Students struggled to find buildings and services [A3]. 57.1% of 35 students had difficulty locating classrooms [A4]. Observed tasks took 3–5 minutes with existing aids [A5]. First-year students struggle to find class buildings [A6].

**Solutions:** S1 ● S9 ● · S2 ○ S10 ○

### PP5 · Location is unreliable indoors, at transitions and across floors

**Priority:** Level 3
GPS is weak in and around buildings, so the "blue dot" can't be trusted, and users don't know which floor they're on.

**Evidence**
- QUT Nav: location was shown inaccurately, especially indoors, and 7 of 8 participants rotated their phones to match their surroundings [A3].
- MazeMap often showed "?" instead of the user's position indoors, and didn't set the user's location as the route start [A2].
- GPS is weak around buildings, and apps work either indoors or outdoors, so users must switch apps [A7].
- MazeMap's 5–10 m accuracy relied on more than 1,800 Wi-Fi access points [A1, X11].
- Observed participants felt anxious at floor changes because nothing showed which floor they were heading to [A5].
- App-store reviews of other campus apps say the location dot doesn't follow the user (PPR, Kevin) [X15].

**Solutions:** S10 ● S11 ● · S4 ○ S9 ○

### PP6 · Practical details are missing or scattered

**Priority:** Level 2
Users need to know which entrance, whether there's a lift, the opening hours, the equipment, who may use a place and what's needed first (account, card, booking). Today this sits on separate pages, or nowhere.

**Evidence**
- 6 of 8 QUT Nav participants said entrance types (lift or stairs) mattered to their route, and the focus group wanted opening hours [A3].
- Participants asked for access information, marked lifts and door opening hours. MazeMap users following a route were frustrated by card-access doors [A2].
- Google Maps lacked correct building entrances, so blind users could end up at a prohibited emergency exit [A7].
- Official map place pages show only room number, category, floor and directions: no hours, equipment, photos, status or report button [R25].
- Printing requires authentication, account funds and the right Wi-Fi, beyond finding a printer [U4, U5]. Facilities are open, controlled or restricted [U11].
- Students must look up location, floor, hours and access separately (PPR, Xiyun) [U3, U6].

**Solutions:** S2 ● · S1 ○ S12 ○ S13 ○

### PP7 · Routes ignore accessibility needs and personal preferences

**Priority:** Level 3
One step-free entrance doesn't make a whole journey accessible, and many users prefer sheltered or familiar routes over the given one.

**Evidence**
- QUT Nav: shortest (mean 4.75 of 5) and sheltered (4.38) routes were rated significantly useful. 5 of 8 didn't follow the given route, and 7 of 8 previewed the whole route first [A3].
- Participants asked for alternative routes, such as shortest or accessible, and for lifts to be shown [A2].
- CityGuide routed with accessible-entrance flags, because an exit suited to a blind user may not suit a wheelchair user [A7].
- A wheelchair user had to check campus routes and entrances in person (2021) [U14]. An accessibility audit of 17 spaces found obstructions and gaps in continuous access [A15]. UoA's accessible-entry information is venue-specific [U9].

**Solutions:** S12 ● · S2 ○ S11 ○ S13 ○

### PP8 · Map information goes stale and is hard to correct

**Priority:** Level 2
Campuses change (renovations, moved equipment, closures), official data lags behind, and students have no easy way to fix it.

**Evidence**
- Some official map layouts are outdated (e.g. B201 before renovation), and students criticise the map apps [R21].
- The UoA Kāhu app shut down on 1 August 2025, and students say rooms are harder to find since [R20, U2].
- In CAMPUS, 17% of reports were problem areas such as broken floors and repair work blocking access [A9].
- Campus layouts change often, and a university's own geodatabase is costly to maintain and quickly becomes outdated [A8].
- Naming is inconsistent across information channels [A12].
- Students have no easy way to update a moved microwave or a fixed printer (PPR, Xiyun).

**Solutions:** S3 ● S8 ● S13 ● · S5 ○

### PP9 · No clear way to report broken facilities or follow the repair

**Priority:** Level 2
Students don't know whom to tell when a socket, printer or binding machine breaks, so they post on Reddit, where staff may never see it.

**Evidence**
- A student asks whom to contact about broken library sockets [R8]. A broken binding machine was discussed only on Reddit [R9].
- Property-maintenance requests are separate from injury or incident reporting [U12].
- CAMPUS participants wanted their reports sent to the university [A9].
- FixMyStreet sends reports to the council responsible and asks the reporter later whether it's fixed. Reporters reopen problems marked fixed when they aren't [X4].
- Reporters need to identify the exact equipment and describe where it is, and can't track the repair (PPR, Xiyun).

**Solutions:** S4 ● S5 ● · S8 ○

### PP10 · Hard to fit tasks into the gaps between classes *(weak)*

**Priority:** Level 4
Commuters and students between classes have to plan meals, printing and study around travel and timetables. A broken first choice can upset the rest of the day.

**Evidence**
- Commuter students describe travel time, fatigue and different choices about staying on campus [R22, R23].
- Students know where their next class is but search separately for food, printing or study (PPR, Xiyun; team hypothesis).
- Time pressure appears in one study only [A2], which is why PSE dropped it.

**Solutions:** S14 ● · S1 ○ S6 ○

### PP11 · Hard to discover useful places, activities and people *(weak)*

**Priority:** Level 5
New students struggle to find quiet spots, events and companions, and joining unfamiliar groups can feel intimidating.

**Evidence**
- Students describe loneliness, difficulty finding study partners, and varied commuter social lives [R24, R22].
- Activity information is spread across platforms (PPR, Vidia; team hypothesis).
- PSE dropped this because only one small study supports it [A5]. Nothing shows that a map improves belonging (UNS N04).

**Solutions:** S15 ● S16 ●

### DR · Design risk: contributors forget, duplicate or get things wrong

**Priority:** Not ranked; handled together with PP8 (Level 2)
This isn't a user pain point, but it decides whether a community-updated map (the answer to PP2, PP8 and PP9) can work.

**Evidence**
- CAMPUS: participants created duplicate pins, forgot to report, and asked for points. Of 2,289 actions, 84.6% were views and about 7.7% new reports [A9].
- ROAMer limits edits to registered users, with a supervisor reviewing them [A8].
- Waze users complain that stale reports linger and that one "not there" can remove a real one [X1]. Google moderates every edit with machine learning plus people [X3]. OpenStreetMap volunteers undo vandalism [X13].
- Reputation and aggregation techniques improve crowdsourced accessibility data (abstract only) [A10]. Volunteer editing improved accuracy, and volunteers earned badges [A11].
- Rewards help people contribute but don't keep data accurate (CMA). Campus apps are fragile: Kāhu was shut down [U2].

**Solutions:** S8 ● · S3 ○ S4 ○ S5 ○

---

## 5. Solutions in detail

### S1 · Search in everyday words

**Priority:** Level 1
Search by facility type the way students talk ("microwave", "printer", "water", "quiet study"), by building name or room code, with near-miss matching (303 vs 303S), and without internal labels like "Non Usable Area".
- **Addresses:** PP1 ●, PP4 ●, PP3 ○, PP6 ○, PP10 ○
- **Evidence:** QUT Nav recommended building-name and room-number search plus building photos [A3]. The official map's search fails for "printer" and mixes in staff kitchens [R25]. Students rated an all-in-one navigation app highly (small, self-reported survey) [A4].
- **Proposed by:** Kevin, XiyunLiu, Vidia ("Smart Campus Search"), PSE

### S2 · Facility cards

**Priority:** Level 1
One card per facility or room: building, floor, room, photo, equipment, hours, who may use it, prerequisites (account, card, booking), entrance type and step-free access.
- **Addresses:** PP1 ●, PP6 ●, PP4 ○, PP7 ○
- **Evidence:** Users asked for these fields directly [A2, A3, A7]. ROAMer extended its points of interest after launch [A8]. Wheelmap's simple traffic-light rating shows that short fields work [X5]. Field effects weren't tested directly (PSE).
- **Proposed by:** XiyunLiu, Kevin, PSE

### S3 · Live status from quick confirmations

**Priority:** Level 1
Ask people who are already there one quick question ("Still working?"). Show working / not working / busy / unknown, with "last confirmed X ago". Answers expire, are re-checked on a schedule that fits the facility type, and one vote can't change a status.
- **Addresses:** PP2 ●, PP8 ●, PP3 ○, DR ○
- **Evidence:** Waze confirmations extend or shorten a report's life [X1]. StreetComplete re-asks questions on a schedule that depends on how quickly that information changes [X2]. In CAMPUS, once confirmations pass a threshold, resolved reports are archived automatically [A9]. Google asks yes/no questions about visited places [X3].
- **Proposed by:** Kevin, XiyunLiu, CMA

### S4 · QR code on each facility

**Priority:** Wait list (see section 1)
A sticker on each microwave or printer opens its page in the browser without an app download. It confirms status, reports a problem with the equipment ID already filled in, and gives the app the user's location.
- **Addresses:** PP2 ●, PP9 ●, PP1 ○, PP5 ○, DR ○
- **Evidence:** MazeMap opens from a link or QR code [X11]. Refill solved its empty-map problem at launch by putting stickers in windows [X6]. UoA teaching rooms already use QR codes for urgent equipment support (PPR P05) [U24]. Asking at the right moment beats asking for full reports [A9].
- **Proposed by:** Kevin, XiyunLiu

### S5 · Problem reports with repair tracking

**Priority:** Wait list (see section 1)
One-tap reports with predefined types and a check for existing reports, sent to the responsible team. States: Unresolved, In progress, Fixed. The reporter is asked later whether it was fixed and can reopen it.
- **Addresses:** PP9 ●, PP2 ○, PP8 ○, DR ○
- **Evidence:** FixMyStreet routes reports to the responsible council and follows up every four weeks [X4]. Open311 is an open standard for sending problem reports [X14]. CAMPUS duplicate pins show why a check for existing reports is needed [A9]. ROAMer uses predefined report options [A8].
- **Proposed by:** Kevin, XiyunLiu, PSE

### S6 · Nearest working alternative

**Priority:** Level 1
When the first choice is broken, busy or closed, show the nearest alternative that is known to be working.
- **Addresses:** PP2 ●, PP3 ○, PP10 ○
- **Evidence:** Students describe looking for another one after finding equipment broken [R1, R9]. UNS N19 frames the need as "find a suitable alternative". Untested.
- **Proposed by:** XiyunLiu

### S7 · Study-space finder

**Priority:** Level 0
Filter by quiet, power outlets, group-friendly or computers. Compare floors using quick "busy now" reports. Sensors or noise detection are a later, costly option.
- **Addresses:** PP3 ●
- **Evidence:** Sensor-based occupancy works at UW–Madison and other universities but needs hardware [X7]. Live busyness from location data only works at Google's scale [X3]. MazeMap offers free-desk sensors (PPR, Kevin).
- **Proposed by:** Kevin, XiyunLiu, Vidia ("Quietness Map", "Noise Level Detection")

### S8 · Community add and edit, with moderation

**Priority:** Level 2
- Snap a photo to add a facility.
- Others confirm it before it goes live, and an admin reviews permanent changes.
- Edit history and undo.
- Sign-in with a university email.
- Light rewards (points, recognition).
- The team adds the pilot facilities itself before launch.
- **Addresses:** PP8 ●, DR ●, PP1 ○, PP9 ○
- **Evidence:** ROAMer is in live use with user reports reviewed by a supervisor [A8]. CAMPUS was tested with 10 students [A9]. OpenStreetMap volunteers undo bad edits [X13]. Google moderates edits [X3]. Wheelmap runs mapping events and Refill signs up businesses to avoid an empty map at launch [X5, X6]. Volunteers earn badges in National Map Corps [A11].
- **Proposed by:** Kevin, XiyunLiu, Vidia ("Community Contributions"), PSE, CMA

### S9 · Wayfinding that reuses existing maps

**Priority:** Level 2
Link to UoA Maps (MapsIndoors) for indoor and outdoor directions instead of rebuilding them. Add building photos and an entrance-to-floor guide for hillside buildings. A full 3D or custom indoor map stays optional.
- **Addresses:** PP4 ●, PP5 ○
- **Evidence:**
  - UoA Maps already offers room search and indoor directions in the browser [U1, X10].
  - MazeMap builds indoor maps from CAD files [X11].
  - A student-built 3D UoA map already exists [X8].
  - *Conflict:* students still find the official map clunky and partly outdated [R21, R20], so linking to it doesn't fully solve PP4.
- **Proposed by:** Kevin (CMA), Vidia ("3D Indoor Navigation")

### S10 · Low-cost location aids

**Priority:** Level 3
Let users pick their start building or entrance, show a floor indicator, rotate the map automatically, and mark entrances and exits.
- **Addresses:** PP5 ●, PP4 ○
- **Evidence:** Recommended by QUT Nav participants (phone rotation, entrances) [A3]. Floor-change anxiety [A5]. Missing route start point in MazeMap [A2]. These came from participants' suggestions and weren't tested (PSE).
- **Proposed by:** PSE

### S11 · Hybrid indoor positioning *(costly)*

**Priority:** Wait list (see section 1)
Wi-Fi or Bluetooth beacons plus GPS for an automatic indoor "blue dot".
- **Addresses:** PP5 ●, PP7 ○
- **Evidence:** CityGuide cut navigation time by 52% on average (SD 40%) with 6 participants on one route [A7]. MazeMap needed more than 1,800 access points, and Cisco Wi-Fi positioning is licensed per access point, with a minimum of 50 [A1, X11]. Not realistic for a student project without university infrastructure.
- **Proposed by:** PSE

### S12 · Route options and accessibility

**Priority:** Level 3
Shortest, sheltered and step-free routes; a full-route preview; accessible entrances, lifts and path attributes (covered, step-free, surface).
- **Addresses:** PP7 ●, PP6 ○
- **Evidence:** QUT Nav route ratings with 8 participants [A3]. Requests for alternative routes and lifts [A2]. Accessible-entrance routing [A7]. Concept3D offers fastest or wheelchair-accessible routes [X12].
- **Proposed by:** PSE, XiyunLiu (step-free directions)

### S13 · Temporary notices that expire

**Priority:** Level 2
Pin closures, broken lifts, changed entrances and works to the map, with an end date or automatic expiry unless someone confirms them.
- **Addresses:** PP8 ●, PP2 ○, PP6 ○, PP7 ○
- **Evidence:** ROAMer event posts expire after five days [A8]. CAMPUS problem-area reports cover broken floors and repair work [A9]. UoA guidance requires communicating temporary route changes (UNS N16) [U19, U20].
- **Proposed by:** UNS N16, PPR P18, CMA

### S14 · Timetable-aware break planner

**Priority:** Level 4
Show the next class plus nearby facilities reachable in the break, with walking times and step-free options.
- **Addresses:** PP10 ●, PP1 ○
- **Evidence:** Commuter and between-class accounts only [R22, R23]. Team idea, untested.
- **Proposed by:** XiyunLiu

### S15 · Discovery: tips, tours and events

**Priority:** Level 5
Student tips and hidden gems, self-guided orientation quests, stories behind landmarks, campus events.
- **Addresses:** PP11 ●, PP1 ○
- **Evidence:** Experienced students already share tips on Reddit [R7, R12]. Lost On Campus "secret spots" are rated 4.7/5 (PPR, Kevin). Open Day already uses wayfinding volunteers [U26]. Evidence that this improves belonging is missing.
- **Proposed by:** Vidia ("Campus Event Discovery", "Interactive Campus Tours"), XiyunLiu, Kevin

### S16 · "Join Me!" meetups

**Priority:** Level 5
Short, location-based invitations for study sessions, coffee or lunch.
- **Addresses:** PP11 ●
- **Evidence:** Loneliness and shared-study accounts only [R24]. *Risk:* being findable can reveal routines (UNS N22, PPR C06) [U22].
- **Proposed by:** Vidia

---

## 6. Not carried forward (needs interviews first)

These came mainly from the multiuser research (UNS, PPR P-themes) and PSE's dropped list. The sources document rules or responsibilities, not user difficulties, or there's only one weak source. Several become **design constraints** instead.

| Topic | Source IDs | Why not carried forward | How it is still used |
|---|---|---|---|
| Visitor and host arrival coordination | UNS N06 · PPR P03 | Institutional roles only [U26, A14] | Interview hosts and visitors |
| Staff preparing a room after arrival | UNS N08 · PPR P05 | Documented workflow, no failures shown [U23, U24] | Out of scope |
| Emergencies and closures | UNS N10 · PPR P20 | Responsibilities documented [U20, U11]; unsafe to simulate | Out of scope; S13 covers planned closures |
| Contractors and deliveries | UNS N15 · PPR P16 | Historical guidance only [U19] | Out of scope |
| Event coordination | UNS N17 · PPR P14 | Coordination documented, conflicts unproven [U22, U30] | Partly in S15 |
| Caregiving visits | UNS N13 · PPR P09 | Facility listings only [U13, U28] | Parent rooms included in PP1 and S2 |
| Research participant visits | PPR P13 | Stakeholder context only [U27] | Interview later |
| Language, sensory and signage barriers | UNS N12 · PPR P08 · PSE dropped | External studies only [A13, A14, A16] | Clear, plain labels in S1 and S2 |
| Purpose and appropriate use of spaces | UNS N18 · PPR P15, P24 | Documented differences, no exclusion shown [U16, U17, U18, U8] | **Constraint:** don't list these as spare study seats (S7) |
| Using the map without the expected digital setup | UNS N21 · PPR P19 | Prerequisites documented, exclusion unmeasured [U21, U1] | **Constraint:** no-download, lightweight web app (S4) |
| Privacy of visits and contributions | UNS N22 · PPR P21 · PSE dropped | Hypothesis only [U22, U25] | **Constraint:** minimal data, no visit histories (S8, S16) |
| Low adoption of campus apps | PSE dropped | Abstract and vendor surveys only [A17]; Kāhu shutdown [U2] | **Constraint:** keep the scope small and useful from day one |

---

## 7. Evidence register

IDs in this file are new and don't match the R- or S-numbers inside UNS and PPR. The last column shows which pain points (PP) and solutions (S) each source supports.

### Local accounts (self-selected; don't show how common a problem is)

| ID | Source | Origin | Supports |
|---|---|---|---|
| R1 | [Microwave hoggers at Kate Edger](https://www.reddit.com/r/universityofauckland/comments/1mqmx0z/microwave_hoggers_at_kate_edgar) | PPR | PP2, S6 |
| R2 | [Microwaves at uni](https://www.reddit.com/r/universityofauckland/comments/1jvmla7/microwaves_at_uni) | PPR | PP1 |
| R3 | [Microwaves and eating areas](https://www.reddit.com/r/universityofauckland/comments/1vrdgov/) | PPR | PP1 |
| R4 | [Printers down at Kate Edger](https://www.reddit.com/r/universityofauckland/comments/1xhasnt/printers/) | PPR | PP2 |
| R5 | [Any printers in the Science building](https://www.reddit.com/r/universityofauckland/comments/1mdqdqy/any_printers_in_science_building) | PPR | PP1 |
| R6 | [Water fountains in the library or closest](https://www.reddit.com/r/universityofauckland/comments/15nrxfr/water_fountains_in_the_library_or_closest/) | PPR, UNS | PP1 |
| R7 | [Best water fountain](https://www.reddit.com/r/universityofauckland/comments/1kgjj3b/best_water_fountain/) | PPR | PP1, S15 |
| R8 | [Library power sockets](https://www.reddit.com/r/universityofauckland/comments/wgnmze/library_power_sockets/) | PPR, UNS | PP2, PP9 |
| R9 | [Binding machine broken](https://www.reddit.com/r/universityofauckland/comments/1e3ndli/binding) | PPR, UNS | PP2, PP9, S6 |
| R10 | [No study space (rant-ish)](https://www.reddit.com/r/universityofauckland/comments/1ch9sl8/no_study_space_rant_ish/) | PPR, UNS | PP3 |
| R11 | [People hogging spaces again](https://www.reddit.com/r/universityofauckland/comments/1ot4lz8/people_hogging_spaces_again/) | PPR | PP3 |
| R12 | [Best places to study on campus](https://www.reddit.com/r/universityofauckland/comments/1ikzog1/best_places_to_study_on_campus/) | PPR | PP3, S15 |
| R13 | [Quiet place for studying](https://www.reddit.com/r/universityofauckland/comments/1vldy8i/quiet_place_for_studying/) | PPR, UNS | PP3, PP4 |
| R14 | [Study rooms](https://www.reddit.com/r/universityofauckland/comments/1vg4pv7/) | PPR | PP3 |
| R15 | [Study cubicles besides KEIC and GenLib](https://www.reddit.com/r/universityofauckland/comments/1wqst4r/study_cubicles_besides_keic_and_genlib/) | PPR | PP3 |
| R16 | [Can't locate tutorial and class rooms](https://www.reddit.com/r/universityofauckland/comments/1bdax4k/cant_locate_tutorial_and_class_rooms) | PPR | PP4 |
| R17 | [We NEED an online map, 3D map](https://www.reddit.com/r/universityofauckland/comments/1rihfkk/we_need_a_online_map_3d_map/) | PPR, UNS | PP4 |
| R18 | [Finding buildings](https://www.reddit.com/r/universityofauckland/comments/1ea1abh/) | PPR | PP4 |
| R19 | [Exchange student blog: getting lost at UoA](https://www.iesabroad.org/blogs/lisa-penfield/my-first-48-hours-university-auckland-getting-lost-classes-and-club-expo) | PPR | PP4 |
| R20 | [What's been a pain since Kāhu got shut down](https://www.reddit.com/r/universityofauckland/comments/1t9pv4t/whats_been_a_pain_since_k%C4%81hu_got_shut_down/) | PPR | PP8, S9 |
| R21 | [Opinions on the online university campus map](https://www.reddit.com/r/universityofauckland/comments/19etdik/what_are_your_opinions_on_the_online_university/) | PPR, UNS | PP8, S9 |
| R22 | [Commuter students: how is your social life so far](https://www.reddit.com/r/universityofauckland/comments/1ctxkgn/commuter_students_how_is_your_social_life_so_far/) | PPR, UNS | PP10, PP11, S14 |
| R23 | [Making friends](https://www.reddit.com/r/universityofauckland/comments/1rsezr8/making_friends/) | PPR | PP10, S14 |
| R24 | [Getting lonely at uni very fast](https://www.reddit.com/r/universityofauckland/comments/1rld0ig/getting_lonely_at_uni_very_fast/) | PPR, UNS | PP11, S16 |
| R25 | Team's hands-on test of the official UoA map (no link; described in PPR, Kevin) | PPR | PP1, PP6, S1 |

### University of Auckland sources (document services and rules, not user difficulty)

| ID | Source | Supports |
|---|---|---|
| U1 | [Maps (wayfinding guide)](https://www.auckland.ac.nz/en/on-campus/our-campuses/campus-maps/maps.html) | S9; constraint |
| U2 | [Kāhu app shutdown notice](https://www.auckland.ac.nz/en/news/notices/2025/kahu-app-shutdown.html) | PP8, DR |
| U3 | [Te Kāuta Student Kitchen and Lounge](https://www.auckland.ac.nz/en/on-campus/facilities-and-services/kate-edger-information-commons/student-kitchen-and-lounge.html) | PP1, PP6 |
| U4 | [Printing, copying and scanning](https://www.auckland.ac.nz/en/students/digital-tools-support/student-it-hub/printing-copying-scanning.html) | PP6 |
| U5 | [Printing with Windows devices](https://www.auckland.ac.nz/en/students/digital-tools-support/student-it-hub/printing-copying-scanning/printing-with-windows.html) | PP6 |
| U6 | [Library locations and hours](https://www.auckland.ac.nz/en/library/hours.html) | PP2, PP6 |
| U7 | [Book a group study room](https://www.auckland.ac.nz/en/students/student-hubs/book-a-group-study-room.html) | PP3 |
| U8 | [Library and Information Commons rules](https://www.auckland.ac.nz/en/library/library-information-commons-rules-directions.html) | PP3; constraint |
| U9 | [Accessible spaces and car parking](https://www.auckland.ac.nz/en/about-us/about-the-university/equity-diversity-inclusion/facilities-spaces/accessible-spaces-parking.html) | PP7 |
| U10 | [Parking information](https://www.auckland.ac.nz/en/on-campus/our-campuses/parking-information.html) | PP4 (arrival) |
| U11 | [Access to University Facilities Policy](https://www.auckland.ac.nz/en/about-us/about-the-university/policy-hub/enabling-environment/general/resource-facility-management/access-to-university-facilities-policy.html) | PP6 |
| U12 | [Report an injury, incident or observation](https://www.auckland.ac.nz/en/health-safety-wellbeing/report-concerns-hazards/injury-incidents-observations-reporting.html) | PP9 |
| U13 | [Parenting and breastfeeding spaces](https://www.auckland.ac.nz/en/about-us/about-the-university/equity-diversity-inclusion/facilities-spaces/parenting-breastfeeding.html) | PP1 |
| U14 | [Applying social innovation learnings to disability activism (2021)](https://www.auckland.ac.nz/en/news/2021/03/18/social-innovation-disability-activism.html) | PP7 |
| U15 | [University Council agenda and Vice-Chancellor report, Oct 2024](https://www.auckland.ac.nz/assets/about-us/about-the-university/the-university/governance-and-committees/university-council/agenda/2024/Part%20A%20Council%20Agenda%20and%20attachments%20For%20public%20and%20press%2009.10.2024%202.pdf) | PP4 |
| U16 | [Prayer rooms and Wāhi Āio](https://www.auckland.ac.nz/en/about-us/about-the-university/equity-diversity-inclusion/facilities-spaces/prayer-quiet.html) | Constraint (PP3) |
| U17 | [AUSA Our Spaces](https://ausa.org.nz/find-support/spaces/) | Constraint (PP3) |
| U18 | [Study and resource rooms (Student Disability Services)](https://www.auckland.ac.nz/en/students/student-support/personal-support/students-with-disabilities/support-for-current-students/study-and-resource-rooms.html) | Constraint (PP3) |
| U19 | [Contractors Health and Safety Booklet (2022)](https://cdn.auckland.ac.nz/assets/auckland/health-safety-wellbeing/health-safety-topics/resources/health-and-safety-induction-booklet-19-08-22.pdf) | S13; set aside |
| U20 | [Fire Safety Standard](https://www.auckland.ac.nz/en/about-us/about-the-university/policy-hub/people-culture/health-safety-wellbeing/fire-safety-standard.html) | S13; set aside |
| U21 | [University WiFi](https://www.auckland.ac.nz/en/students/digital-tools-support/wifi-on-campus.html) | Constraint |
| U22 | [Campus services for events](https://www.auckland.ac.nz/en/on-campus/facilities-and-services/event-and-conference-services/event-management-guidelines-for-special-events/campus-services.html) | S16 risk; set aside |
| U23 | [Room booking for events](https://www.auckland.ac.nz/en/on-campus/facilities-and-services/event-and-conference-services/event-management-guidelines-for-special-events/room-booking.html) | Set aside |
| U24 | [Teaching space recordings and room equipment support](https://teachwell.auckland.ac.nz/learning-technologies/recording-taught-content/ltr/) | S4; set aside |
| U25 | [Visitor access guidelines for restricted facilities](https://www.auckland.ac.nz/en/about-us/about-the-university/policy-hub/enabling-environment/general/resource-facility-management/visitor-access-it-systems-data-restricted-facilities-policy-procedures/visitor-access-guidelines.html) | Constraint |
| U26 | [Open Day volunteers](https://www.auckland.ac.nz/en/on-campus/life-on-campus/whats-on/open-day-volunteers.html) | S15; set aside |
| U27 | [FMHS Clinical Research Centre](https://www.auckland.ac.nz/en/research/research-resources/research-infrastructure/research-platforms/fmhs-clinical-research-centre.html) | Set aside |
| U28 | [Babies and Children on Campus Guidelines](https://www.auckland.ac.nz/en/about-us/about-the-university/policy-hub/university-governance/equity/babies-children-on-campus-guidelines.html) | Set aside |
| U29 | [Personal safety](https://www.auckland.ac.nz/en/about-us/emergency-information/personal-safety.html) | Set aside |
| U30 | [Hosting inclusive events and conferences](https://www.auckland.ac.nz/en/about-us/about-the-university/equity-diversity-inclusion/dei-every-day/hosting-events-conferences.html) | Set aside |
| U31 | [Staff Campus Cards](https://www.auckland.ac.nz/en/students/newstudents/campus-card/Staff.html) | Set aside |

### Academic and external research

| ID | Source | Sample / limits | Supports |
|---|---|---|---|
| A1 | [MazeMap usage logs (Biczók et al.)](https://arxiv.org/pdf/1401.5297) | ~20,000 devices, 19 months, 2011–2013 | PP1, PP4, PP5, S11 |
| A2 | [Tahir & Krogstie (2023)](https://research.gold.ac.uk/id/eprint/39470) | 22 participants; about two-thirds read | PP4, PP5, PP6, PP7, PP10, S10, S12 |
| A3 | [QUT Nav field study (Wang et al., 2013)](https://www.doi.org/10.1145/2541016.2541039) | 7-person focus group, 8-person field test | PP4, PP5, PP6, PP7, S1, S10, S12 |
| A4 | [UUM Navigate (Yahaya et al., 2024)](https://e-journal.uum.edu.my/index.php/jdsd/article/download/24689/4494/85845) | 35-student survey | PP4, S1 |
| A5 | [Ma & Zhang (2025), Leeds](https://eprints.whiterose.ac.uk/id/eprint/236973/1/VL-59-3-Ma-8857.pdf) | 5 interviews, 3 observations | PP4, PP5, PP11, S10 |
| A6 | [ASEE campus map project (2024)](https://peer.asee.org/campus-interactive-map-application.pdf) | Student project, ~50 responses; not peer-reviewed | PP4, PP8 |
| A7 | [CityGuide (Cheraghi et al., 2023)](https://par.nsf.gov/servlets/purl/10438335) | 6 blind or low-vision participants | PP5, PP6, PP7, S2, S11, S12 |
| A8 | [ROAMer (ISPRS 2026)](https://isprs-annals.copernicus.org/articles/XI-5-2026/25/2026/isprs-annals-XI-5-2026-25-2026.pdf) | Live system; users not formally evaluated | PP1, PP8, DR, S2, S5, S8, S13 |
| A9 | [CAMPUS (Chung et al., CSCW 2022)](https://people.cs.nycu.edu.tw/~armuro/pubs/chung-et-al-2022-cscw-ea.pdf) | 10 students, 177 reports; preliminary | PP2, PP8, PP9, DR, S3, S4, S5, S8, S13 |
| A10 | [Liu et al. (2018)](https://arodes.hes-so.ch/record/2821/files/Liu_2018_how_motivate.pdf?version=1) | Abstract only | DR |
| A11 | [USGS National Map Corps](https://www.citizenscience.gov/the-national-map-corps) | Not a campus project | DR, S8 |
| A12 | [University of Sheffield Wayfinding and Signage Strategy (2024)](https://sheffield.ac.uk/media/56251/download?attachment=) | Staff and student consultation | PP4, PP8 |
| A13 | [Iftikhar et al. (2020), campus wayfinding signage](https://ira.lib.polyu.edu.hk/bitstream/10397/105052/1/Iftikhar_Efficacy_Campus_Wayfinding.pdf) | 170 students and visitors, self-report | Set aside |
| A14 | [Kwon et al. (2025), spatial cognition for wayfinding design](https://www.mdpi.com/2220-9964/14/10/406) | 24 students from one course | Set aside |
| A15 | [UAlberta Student Spaces Accessibility Audit (2023)](https://www.su.ualberta.ca/media/uploads/1143/StudentSpacesAccessibilityAudit2023.pdf) | 17 spaces, another campus | PP7 |
| A16 | [Salzburg landmarks experiment](https://link.springer.com/content/pdf/10.1007%2F978-3-642-15300-6_14.pdf) | 20 participants, abstract only | Set aside |
| A17 | [Lumor et al. (2020)](https://jyx.jyu.fi/bitstreams/8dfa3a5c-ac4a-4c40-80b2-7334e1a74836/download) | Abstract only | Constraint |

### Existing products and platforms (show how others solve it, not user need)

| ID | Product | Links | Supports |
|---|---|---|---|
| X1 | Waze hazard reports | [Help](https://support.google.com/waze/answer/13739290) · [Forum: invalid reports](https://www.waze.com/discuss/t/invalid-reports/164413) | DR, S3 |
| X2 | OpenStreetMap + StreetComplete | [OSM Wiki](https://wiki.openstreetmap.org/wiki/StreetComplete) · [GitHub](https://github.com/streetcomplete/StreetComplete) | S3 |
| X3 | Google Maps contributions and busyness | [Popular times](https://blog.google/products/maps/maps101-popular-times-and-live-busyness-information/) · [Local Guides](https://support.google.com/local-guides/answer/6225851?hl=en-GB) · [Fake content](https://blog.google/products/maps/how-google-maps-protects-against-fake-content/) | DR, S3, S7, S8 |
| X4 | FixMyStreet | [FAQ](https://www.fixmystreet.com/faq) · [Example report](https://fixmystreet.bristol.gov.uk/report/5958462) | PP9, S5 |
| X5 | Wheelmap | [Wikipedia](https://en.wikipedia.org/wiki/Wheelmap.org) | S2, S8 |
| X6 | Refill | [About](https://refill.org.uk/about/) | S4, S8 |
| X7 | Occuspace / Waitz | [UW–Madison: How busy is College Library?](https://www.library.wisc.edu/college/2023/04/27/how-busy-is-college-library) | PP2, PP3, S7 |
| X8 | UoA World Model (student-built 3D map) | [Site](https://campusworldmodel.com/uoa/) | S9 |
| X9 | University of Minnesota microwave map | [Map](https://ocl.umn.edu/campus-microwave-map) | PP1 |
| X10 | UoA Maps (MapsIndoors) | [NGIS case study](https://ngis.com.au/case-studies/university-auckland/) · [MapsIndoors SDKs](https://docs.mapsindoors.com/sdks-and-frameworks) | PP2, S9 |
| X11 | MazeMap | [MazeMap and Cisco](https://news-blogs.cisco.com/networking/mazemap-and-cisco-lead-the-way) | PP5, S4, S9, S11 |
| X12 | Concept3D | [API FAQs](https://help.concept3d.com/hc/en-us/articles/360016590393-API-FAQs) | S12 |
| X13 | OpenStreetMap moderation and architecture | [Vandalism](https://wiki.openstreetmap.org/wiki/Vandalism) · [Component overview](https://wiki.openstreetmap.org/wiki/Component_overview) | DR, S8 |
| X14 | Open311 | [mySociety: Open311](https://www.mysociety.org/2013/01/10/open311-introduced/) | S5 |
| X15 | App-store reviews of 5 campus map apps (UQ Maps, Lost On Campus and others) | No link; summarised in PPR (Kevin) | PP5 |

---

## 8. Next steps

1. **Interviews:** test PP1–PP3, PP8 and PP9 first, since that's where Orion differs from UoA Maps. Ask about the last time the user looked for a facility, found it broken, or wanted to report it. Use the follow-up questions in UNS.
2. **Re-rate:** update each Evidence column with interview results. Narrow or drop pain points the interviews don't support.
3. **MVP scope:** start with the Level 0–1 solutions (S7, S3, S1, S6, S2), then Level 2 (S9, S13, S8). S4, S5 and S11 stay on the wait list until a facilities contact or university infrastructure is available. Sensor-based study occupancy isn't realistic for now.
