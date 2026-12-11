# Sprint 1 user journey — issue #113 / Sprint 1 用户旅程 — #113

2 December 2026  · @77

[English](#english) · [中文](#中文)

## English

This document records the Stage 1 journey for #84 within Sprint 1: outdoor map → building → 3D floor → card, followed by the supplied contribution and echo design. Week 1 personas have not yet been supplied and remain to be aligned. See the companion [personas](2026-12-02-sprint-1-personas.md).

Sprint numbering has been changed to Sprint 1 throughout. “Stage 1” remains a stage label. Duplicate paste-ready summaries have been consolidated; the design content and open questions are retained. This is a design handoff, not a statement that proposed features are implemented or team-approved. Sign-in, echo, data collection and mascot rules must be reconciled with the agreed specifications before implementation.

### Main journey

Phone-first. Each step says what the user does and what the system shows. Persona: \[to fill from week 1\].

| # | Step | User does | System shows |
| --- | --- | --- | --- |
| 1 | Open outdoor map | Opens the app | Campus map with all buildings as markers. Loading state until map data arrives. |
| 2 | Select building | Taps a building marker (or searches its name) | Building details sheet: name, number of floors, short summary, button "Enter floors". Other markers dim. |
| 3 | Enter 3D floor | Taps "Enter floors" | 3D view of the default floor (ground) with rooms and facility icons. Floor switcher and a Back to outdoor map button. |
| 4 | Switch floor | Taps a floor in the switcher | The 3D view changes to that floor. The current floor is highlighted. Facility icons update. |
| 5 | Tap room or facility | Taps a room or a facility icon | The tapped item is highlighted and a card opens at the bottom: facility card for a facility, room card for a room. |
| 6 | View detail card | Reads the card, or closes it | Card shows name and type, building, floor, room code, details, state and last updated. Unknown state has no date. Close returns to the 3D floor with the selection kept. |

### Loading, error and Unknown states

| Step | Loading | Error | Empty or Unknown |
| --- | --- | --- | --- |
| 1 Outdoor map | Skeleton map with a spinner | "Can't load the map. Retry" | No buildings: "No buildings yet" |
| 2 Building sheet | Placeholder lines | "Can't load this building. Retry" | No floor data: hide "Enter floors" and say floors are not available yet |
| 3-4 3D floor | Floor outline appears first, rooms fill in | "Can't load this floor. Retry" and a link back to the building | Floor with no rooms: "Nothing recorded on this floor yet" |
| 5-6 Card | Card opens at once with title, details load | "Can't load details. Retry" | State Unknown, shown without a date |

### Card fields (from #84)

| Field | Facility card | Room card | Note |
| --- | --- | --- | --- |
| Name and type | Yes | Yes | Type: water fountain, microwave, study space, toilet, room |
| Building, floor, room code | Yes | Yes | Shown as one location line |
| Details | Yes | Yes | Facility attributes, room use |
| State and last updated | Yes | Optional | State values come from #79 |
| Unknown state | Shows "Unknown", no date | Same | Never show a made-up date |

### Contribution and echo

A second flow, started from a card or from the mascot. The mascot is a kiwi character in the style of the reference art, not a star. Stage 1 has no points, ranks or names. The reward is a visible, true effect on other students.

**Loop:** see a question → answer with one tap → instant reaction → later learn who it helped → the floor mascot grows.

#### Entry points

| Where | What the user sees | Rules |
| --- | --- | --- |
| A card whose info needs a check | "Still right? Last checked 20 days ago." Buttons: Yes, still right / It changed | Most common and fastest path. No login. |
| Any card | An "Update" button | Opens the fixed-option form. |
| After closing a card or leaving a floor | The mascot asks one question, e.g. "Is there a microwave on this floor?" Yes / No / Not sure, with a small close button | Once per visit. Closed means not asked again that day. |
| A gap someone searched for | "Someone was looking for a microwave here. Do you know where it is?" | Shown by the mascot. Needs login to answer. |

#### Contribution flow

| # | Step | User does | System shows |
| --- | --- | --- | --- |
| 7 | Trigger | Taps "Yes, still right", "It changed", "Update", or answers the mascot | Fixed options only. No free text. |
| 8 | Answer | Picks a state (Available / Faulty / Not sure), or Yes / No / Not sure for a gap, or a type and a room for a new facility | One question per screen. A "No" asks "Sure there is none on this whole floor?" |
| 9 | Sign in | Signs in only when the action needs it (new facility, answering a gap, reporting removed) | Short prompt. After signing in, the user returns to the same card with the choice kept. Confirming a state needs no login. |
| 10 | Submit | Taps "Submit" | The card updates at once: new state and "just now". A toast with Undo for 10 minutes. |
| 11 | Thanks | Nothing | The mascot hops and says one short thanks, e.g. "Thanks! The next student will find this faster." It also changes state if the floor progress changed. Skippable, no blocking dialog. |
| 12 | If it fails | Taps Retry | "Not saved yet. Your choice is kept." Offline: the same message, Submit disabled until online. The mascot stays neutral. |
| 13 | Echo | Opens the card or the app later | See Echo below. Nothing appears when there is nothing to report. |

#### Echo

**What counts as "helped".** Only things we can show are true:

| Source | Counts as helped | Wording |
| --- | --- | --- |
| Someone searched, found nothing, and later opened your updated card | Yes, automatic | "3 people were looking for this. Now they can find it." |
| A viewer taps "This helped" on the card | Yes, said by the viewer | "2 students said this helped." |
| The card was opened | No, shown separately | "Viewed 8 times since your update." |

**Where it appears.** Under the state on the card you updated (visible only to you), and once as a mascot message the next time you open the app. No push or email in Stage 1.

**Rules.**

- Show only when the number is above 0. One person is worth saying: "helped 1 student".
- Count each person once per fact. Repeated edits do not multiply the count.
- Your own views and offline views do not count.
- Counts only. No names, no ranking, no comparing users.
- If a contribution is undone, its echo is removed. If it is later replaced by a newer report, the earlier "helped" stays, because it was true at the time.

#### What the viewer sees

| Where | What | Rules |
| --- | --- | --- |
| Card corner | "Updated by a student, 2 hours ago" and a small "This helped" button | Optional. Does not cover the card. One tap, then "Thanks sent". |
| After tapping | A short thanks to the sender, anonymous | One tap per card per day per device. |

#### Mascot behaviour

| Moment | Reaction |
| --- | --- |
| Submit | A short hop and a thanks line |
| Undo | Calm return to the earlier look |
| Info needs a check | Looks through a magnifier, curious, never sad |
| Echo arrives | A speech bubble with the echo line |
| Reduced motion on | Static pose and text only |

| Floor info lit | State | Look |
| --- | --- | --- |
| 0 of 4 | Asleep | Eyes closed, still |
| 1 of 4 | Waking | Eyes open, small wave |
| 2 to 3 of 4 | Happy | Smiling, holding the palette |
| 4 of 4 | Glowing | Sparkles around the palette |

Floor state only follows the lit count. Everything else is an instant reaction.

#### Data needed

- Contribution id, card id, time, and a random device id for de-duplication. No personal data in the echo.
- Card view events after an update.
- Searches that found nothing, with floor, facility type and time.
- "This helped" taps.

#### Open decisions

- [ ] Is the "This helped" button in Stage 1, or only the automatic "someone was looking" count?
- [ ] Final echo wording and the mascot's name and art (style guide #83).
- [ ] Do stars stay as small progress marks, or are they replaced?
- [ ] Undo time: 10 minutes is a default.

### Earlier persona exploration (draft, to validate)

This early exploration is retained for reference. The separate [Sprint 1 personas](2026-12-02-sprint-1-personas.md) document takes precedence and keeps only two personas: the regular student rushing to class and the building regular.

| | New student | Regular student rushing to class | Building regular | Student with accessibility needs (to validate) |
| --- | --- | --- | --- | --- |
| Context | First weeks, using a timetable to find unfamiliar rooms | Ten minutes between classes to get water, heat food or find a seat | Knows the building and which water fountain is broken | Needs step-free routes, accessible toilets and lifts |
| Goal | Find the right building, floor and room | Find a usable facility quickly | Help others avoid wasted trips | Check routes and facilities before leaving |
| Journey | Steps 1–6; uses 3D to recognise locations | Prefers a direct facility card, skipping 3D if possible | Mainly updates incorrect information | Focuses on accessibility details and report age |
| Concerns | Wrong building or wasted trip | Broken or missing facility on arrival | Sign-in, typing and no visible impact | Outdated information and wasted trips |
| Contribution | Rare until the app is easy to use | Willing if one tap and no sign-in | Most willing if real help is visible | Willing to confirm with little effort |
| Design needs | Clear floors and easy return | Speed, readable state, no interruptions | Truthful echo, no points or ranking | Truthful timestamps and explicit Unknown |

Design implications:

- Mascot questions target rushing students and regulars; do not interrupt new students finding their way.
- Contributions must be one step away on the card.
- Echo mainly serves regulars; it must be truthful and absent at zero.
- Including accessibility needs as a Stage 1 persona requires team agreement and interviews with actual users.

### Outdoor building mascots (selected design in the supplied draft)

Floors are 3D. The outdoor map has a game-map style, with the selected building name at the side or top. A mascot's prop identifies the building, while its pose expresses information progress. Name-tag shape and art style depend on #83.

- **Separate identity from progress.** Each building has a fixed prop: a book for the library, a flask for science, a cup for the student centre, or a wrench for engineering. At 0/4 the mascot curls up asleep; at 1/4 it sits up rubbing its eyes; at 2–3/4 it stands holding its prop; at 4/4 it raises the prop with sparkles.
- **Asset count.** Make four kiwi poses plus N separately layered building props, rather than 4×N images. Sprint 1 covers only a few buildings.
- Props should match building use, so buildings can be recognised without names.
- Do not rely on poses alone: a selected name tag still says “3/4 lit”. Poses may replace a progress ring, never the number.
- The same kiwi and prop appear on floors. The floor pose represents that floor; the outdoor name tag represents the building. The building/floor relationship still needs team confirmation.
- Props never change with progress; only poses change.
- Stars are no longer separate progress markers; poses and text express progress.

### Journey map details

This section turns steps 1 to 13 into screens, components and interaction rules. Designers draw from it and developers split tasks from it. Items marked "suggested" are proposals the team has not confirmed. The matching Chinese sections appear below.

#### Screens and components

| ID | Screen / component | Step | Main content | Entry | Exit |
| --- | --- | --- | --- | --- | --- |
| P1 | Outdoor map | 1 | Game-style campus map, building name tags (mascot prop + pose), search entry (undecided) | Open the app | Tap a building to P2 |
| P2 | Building sheet (bottom sheet) | 2 | Building name, floor count, summary, lit progress, "Enter floors" | Tap a name tag | Collapse to P1, or go to P3 |
| P3 | 3D floor | 3-4 | 3D view of the default floor, rooms and facility icons, floor switcher, back button, floor mascot | Tap "Enter floors" | Back to P2 or P1 |
| P4 | Facility card / room card (bottom sheet, two heights) | 5-6 | Name and type, state, last updated, "Still right / It changed", more info, "Update", "This helped" | Tap a facility or room | Swipe down to P3 |
| P5 | Update form (sheet) | 7-8 | Fixed options: state, exists or not, new facility type and room | Tap "It changed" or "Update" | Submit or cancel to P4 |
| P6 | Sign-in prompt | 9 | One line on why sign-in is needed, return to where the user was | An action that needs sign-in | Signed in, or cancel |
| C1 | Mascot prompt bar | 7, 11, 13 | One question, thanks, echo line, close button | After closing a card or leaving a floor | Answer or close |
| C2 | Undo bar | 10 | "Updated. Undo", 10 minutes | After submit | Timeout or undo |
| C3 | Loading, error, offline notices | All | Skeleton, "Retry", offline note | Data loading or failing | Loaded or retried |

#### Step-by-step interaction logic

| Step | Trigger | System response | Next | Back / cancel |
| --- | --- | --- | --- | --- |
| 1 Open outdoor map | Open the app | Show P1, skeleton until data arrives | Tap a building | None |
| 2 Select building | Tap a name tag or building | Building highlighted, others dim, P2 rises, name tag expands | Tap "Enter floors" | Tap empty space or swipe down to collapse |
| 3 Enter 3D floor | Tap "Enter floors" | Show P3, outline first then rooms, default floor is ground (suggested: last viewed floor on return) | Switch floor or tap a facility | Back button to P2 |
| 4 Switch floor | Tap the floor switcher | View changes, current floor highlighted, icons and floor mascot pose update | Tap a facility, or switch again | Back button to P2 |
| 5 Tap room or facility | Tap an icon or room | Item highlighted, P4 rises at first height (name, state, last updated, "Still right / It changed") | Swipe up for more, or tap "Still right / It changed" | Tap empty space or swipe down, selection kept |
| 6 View detail card | Swipe up on P4 | P4 expands to second height: room code, details, "Update", "This helped" | Close, or start a contribution | Swipe down to first height, again to close |
| 7 Start contribution | Tap "Still right", "It changed", "Update", or answer the mascot | "Still right" is recorded directly, no form. "It changed" and "Update" open P5 | Choose an answer | Cancel back to P4 |
| 8 Answer | Choose fixed options in P5 | One question per screen, "No" asks about the whole floor | Submit | Cancel back to P4, choices kept |
| 9 Sign in | Do an action that needs sign-in | Show P6, return to the same action after sign-in, choices kept | Submit | Cancel back to P5 |
| 10 Submit | Tap "Submit" | P4 shows the new state and "just now" at once, C2 appears | Mascot thanks | Tap Undo to restore |
| 11 Thanks | None | Mascot hops and says one line, changes pose only if progress changed, skippable | Keep using | None |
| 12 Failure | Tap "Retry" | "Not saved yet. Your choice is kept." Submit is off while offline | Same as step 10 after retry | Cancel, choices kept for next time |
| 13 Echo | Open the card or app later | Echo shown in the card and once by the mascot, only when the number is above 0 | End | Close the bubble |

#### Journey emotions and design opportunities

| Step | What the user thinks | Possible friction | Design opportunity |
| --- | --- | --- | --- |
| 1-2 | Where is the building I need? | Slow map load, hard to tell buildings apart | Skeleton first, mascot props help recognise buildings |
| 3-4 | What is on this floor? | 3D view disorienting, facilities hard to find | Fixed default view, floor switcher always visible, icons differ by type |
| 5-6 | Can I use it now? | State unclear, date out of date without warning | State in words and colour, Unknown shown as Unknown, never an invented date |
| 7-10 | That is wrong, let me fix it | Sign-in, typing, no way to undo a mistake | Fixed options, light confirmation without sign-in, 10-minute undo |
| 11 | I sent it | No feedback, unsure it worked | Card updates at once, mascot says thanks |
| 13 | Did anyone use it? | A tiny number can discourage | Show only real help, show nothing at 0 |

#### Navigation, back and state rules

- Every level has a one-tap back: card to floor, floor to building sheet, building sheet to outdoor map.
- Closing a card returns to the floor and keeps the selection, so the user can look at neighbouring facilities.
- Returning to the same building remembers the last floor (suggested).
- On failure or cancel, chosen answers are kept and are still there when the user returns to the same card.
- After sign-in the user returns to the same card and action, not to the home screen.
- The mascot asks at most once per visit, after a card is closed or a floor is left. Closing it means no more questions that day.
- Offline, saved information can be viewed. Submit is off and says why.

#### Typical paths for the two personas

- **Xiao Lin (rushing to class):** open the app, recognise the building by its mascot prop, tap it, often skip the 3D view and open a facility card, read the state and last updated, sometimes tap "Still right" or "It changed".
- **Xiao Chen (checks first, then contributes):** open the app, return to the last building and floor (suggested), tap a familiar facility, read the state, tap "Still right" or "It changed" on the same screen, add a missing facility after signing in, see the echo a few days later.

#### Interactions the team still has to decide

- Name tag at the side or the top of the outdoor map (leaning to the game-map style, shape undecided).
- Whether the outdoor map has a search entry, and whether the building sheet lists facilities so people in a hurry can skip the 3D view.
- What goes in each of the two card heights.
- Which gestures the 3D floor supports: rotate, zoom, pan, or only a fixed view with zoom.
- Whether to remember the last floor, and whether the app reopens at the last position.
- Whether the room card shows a state (waiting for #79).
- The mascot poses and props (waiting for #83).

### Suggestions and open questions

1. **Add "Back" at every step.** Card back to floor, floor back to building, building back to outdoor map. The 6-step chain is long, so going back must be one tap.
2. **Make step 3 optional for facility search.** Let the building sheet list facilities (water, microwave, study, toilet) and open a card directly, so a user in a hurry skips the 3D view.
3. **Keep the card light.** Show name, state and last updated first; put room code and details under "More". Fits a phone and the laptop layout.
4. **Show the state in plain words** and keep Unknown visibly different from Available or Faulty, without a date.
5. **Remember the last floor** when the user returns to a building.
6. **Contribution has its own flow, see Contribution and echo.** Updating a state or adding a facility is a separate flow, and the card should leave room for an "Update" button later.

#### Needs input

- [ ] Week 1 personas and journey: which persona and goal does Stage 1 serve?
- [ ] \#79: the list of state values and wording.
- [ ] \#83: style guide for markers, floor switcher and card.
- [ ] Does the room card show a state, or only the facility card?
- [ ] Is search in scope for step 2, or only tapping a marker?


#### Remaining handoff inputs

- [ ] Week 1 personas and journey aligned.
- [ ] State values and wording from #79.
- [ ] Marker, floor-switcher, card and mascot style guide from #83.
- [ ] Whether room cards show states.
- [ ] Whether step 2 supports search or only marker selection.
- [ ] Clickable prototype link for #84, to add when the prototype exists.

## 中文

本文记录 Sprint 1 内 #84 的 Stage 1 旅程：室外地图 → 建筑 → 3D 楼层 → 卡片，以及原稿的贡献与回声设计。第 1 周画像尚未提供，仍待对齐。配套资料见[用户画像](2026-12-02-sprint-1-personas.md)。

全文 Sprint 编号已改为 Sprint 1；Stage 1 仍表示阶段。重复的可粘贴摘要已合并，设计内容与待确认项保留。本文件是设计交接，不代表其中的提议已经实现或获得团队同意；登录、回声、数据收集和吉祥物规则需要在实施前与团队规格对齐。


**一句话：** 手机优先，用户从室外地图走到设施或房间卡片，共 6 步，每步都要有加载和出错状态。

| 步骤 | 用户做什么 | 系统显示什么 |
| --- | --- | --- |
| 1 打开室外地图 | 打开应用 | 带建筑标记的校园地图；数据未到时显示加载状态 |
| 2 选择建筑 | 点建筑标记 | 建筑详情：名称、楼层数、简介、“进入楼层”按钮 |
| 3 进入 3D 楼层 | 点“进入楼层” | 默认楼层的 3D 视图，有房间、设施图标、楼层切换条、返回室外地图按钮 |
| 4 切换楼层 | 点楼层切换条 | 3D 视图换成该层，当前楼层高亮，设施图标更新 |
| 5 点房间或设施 | 点房间或设施图标 | 选中项高亮，底部打开设施卡片或房间卡片 |
| 6 查看详情卡片 | 阅读或关闭卡片 | 名称和类型、建筑、楼层、房间号、详情、状态和最后更新时间；状态未知时不显示日期；关闭后回到该楼层并保留选中 |

#### 逐步加载、错误与空状态

| 步骤 | 加载 | 错误 | 空或未知 |
| --- | --- | --- | --- |
| 1 室外地图 | 地图骨架与加载图标 | “无法加载地图。重试” | 无建筑时显示“暂无建筑” |
| 2 建筑详情 | 占位文字 | “无法加载此建筑。重试” | 无楼层数据时隐藏“进入楼层”，说明楼层尚不可用 |
| 3–4 楼层 | 先轮廓，后房间 | “无法加载此楼层。重试”，并可返回建筑 | 无房间时显示“此楼层尚无记录” |
| 5–6 卡片 | 先打开标题，再加载详情 | “无法加载详情。重试” | 状态未知，不显示日期 |

#### 卡片字段（来自 #84）

| 字段 | 设施卡片 | 房间卡片 | 备注 |
| --- | --- | --- | --- |
| 名称与类型 | 有 | 有 | 饮水机、微波炉、学习空间、厕所、房间 |
| 建筑、楼层、房间号 | 有 | 有 | 合为一行位置 |
| 详情 | 有 | 有 | 设施属性、房间用途 |
| 状态与最后更新 | 有 | 可选 | 状态值来自 #79 |
| 未知状态 | “未知”，无日期 | 同左 | 不编造日期 |

#### 各状态

- **加载：** 地图和楼层先显示骨架，卡片先开标题再补详情。
- **出错：** 每步给“重试”，楼层加载失败时可返回建筑。
- **为空：** 没有建筑、没有楼层数据、楼层没有房间时，分别给出说明，不留空白。
- **状态未知：** 显示“未知”，不显示日期，不编造日期。

#### 优化建议

1. 每一步都有一键返回，6 步链路较长。
2. 建筑详情页直接列出设施，赶时间的人可跳过 3D 视图（待团队决定）。
3. 卡片先显示名称、状态、最后更新，房间号和详情放在“更多”里。
4. 返回建筑时记住上次看的楼层。
5. 贡献（更新状态、新增设施）是另一条流程，卡片预留“更新”按钮的位置。

#### 贡献与回声（第二条流程）

吉祥物是 kiwi 风格的角色（参考团队提供的形象），不是星星。Stage 1 没有积分、等级、排名、用户名。奖励是“看得见的、真实的、对别人的帮助”。

**闭环：** 看到问题 → 一步操作 → 立刻反应 → 稍后知道帮到了谁 → 楼层吉祥物一起成长。

**入口**

| 位置 | 用户看到什么 | 规则 |
| --- | --- | --- |
| 信息需要复查的卡片 | “还对吗？上次确认是 20 天前”，按钮：对 / 变了 | 最常用、最快，不需要登录 |
| 任意卡片 | “更新”按钮 | 打开固定选项表单 |
| 关闭卡片或离开楼层后 | 吉祥物问一个问题，如“这层有微波炉吗？”是 / 没有 / 不确定，带小关闭按钮 | 每次访问最多一次，关掉后当天不再问 |
| 有人搜过的缺口 | “有同学在找这层的微波炉，你知道在哪吗？” | 吉祥物提示，回答需登录 |

**贡献流程**

| 步骤 | 用户做什么 | 系统显示什么 |
| --- | --- | --- |
| 7 触发 | 点“对”“变了”“更新”，或回答吉祥物的问题 | 只给固定选项，没有自由输入 |
| 8 回答 | 选状态（可用 / 故障 / 不确定）；缺口选 是 / 没有 / 不确定；新设施选类型和房间 | 一屏一个问题；选“没有”会再问“整层都没有吗？” |
| 9 登录 | 仅在需要时登录（新增设施、回答缺口、报告已移除） | 简短提示，登录后回到同一张卡片，已选内容保留；确认状态不需要登录 |
| 10 提交 | 点“提交” | 卡片立刻显示新状态和“刚刚”；弹出可撤销提示，10 分钟内可撤销 |
| 11 感谢 | 无 | 吉祥物跳一下并说一句简短感谢，如“谢谢！下一位同学能更快找到了”；楼层进度变了就换状态；可跳过，不弹阻断窗口 |
| 12 失败 | 点“重试” | “还没保存，你的选择已保留”；离线时同样提示，提交按钮暂不可用；吉祥物保持平静 |
| 13 回声 | 稍后打开卡片或应用 | 见下；没有可报告的内容就什么都不显示 |

**回声：只算能证明的帮助**

| 来源 | 是否算“帮到” | 文案 |
| --- | --- | --- |
| 有人搜过但没查到，之后看到了你更新的卡片 | 算，自动统计 | “有 3 人在找这个，现在他们能找到了” |
| 查看者点了卡片上的“有帮助” | 算，来自查看者自己 | “2 位同学说这条信息有帮助” |
| 卡片被打开 | 不算，单独显示 | “你更新后被查看了 8 次” |

- **显示位置：** 你更新过的卡片状态下方（只有你能看到），以及下次打开应用时吉祥物说一次。Stage 1 不做推送和邮件。
- 数字大于 0 才显示，1 个人也值得说：“帮到了 1 位同学”。
- 同一个人对同一条信息只算一次，重复编辑不叠加。
- 自己的查看和离线查看不算。
- 只显示数量，不显示姓名，不排名，不比较用户。
- 撤销后回声一并删除；之后被更新的报告替换时，之前的“帮到”保留，因为当时是真实的。

**查看者一侧**

- 卡片角落显示“由一位同学更新，2 小时前”，旁边有一个小的“有帮助”按钮，可选，不遮挡卡片。
- 点一下后显示“已转达”，匿名转达给更新者；同一设备同一卡片每天一次。

**吉祥物表现**

| 时刻 | 反应 |
| --- | --- |
| 提交 | 跳一下并说谢谢 |
| 撤销 | 平静回到原样 |
| 信息需要复查 | 拿放大镜，好奇，不难过 |
| 收到回声 | 气泡显示回声文案 |
| 系统开启“减少动效” | 静态姿势加文字 |

楼层状态：点亮 0/4 打盹；1/4 苏醒；2–3/4 开心；4/4 发光。楼层状态只跟点亮数量走，其他都是即时反应。

**需要的数据：** 贡献编号、卡片编号、时间、随机设备号（去重），回声里没有个人信息；更新后的卡片查看记录；“搜了但没查到”的记录（楼层、设施类型、时间）；“有帮助”点击。

**时间紧时的取舍：** 先只做“有人在找这个，现在能找到了”这一类自动回声，“有帮助”按钮可放到后面。

**待团队确认：** “有帮助”按钮是否进 Stage 1；回声文案、吉祥物名字和画风（#83）；星星是否保留为小的进度标记；撤销时长 10 分钟是否合适。

#### 旅程地图细节（决定要设计的页面和交互）

这一节把第 1–13 步拆成页面、组件和交互规则，设计师据此画页面，开发据此拆任务。标“建议”的是我的提议，还没有团队确认。

##### 页面和组件清单

| 编号 | 页面 / 组件 | 出现在 | 主要内容 | 进入方式 | 离开方式 |
| --- | --- | --- | --- | --- | --- |
| P1 | 室外地图页 | 步骤 1 | 游戏风格的校园地图、建筑名牌（吉祥物道具 + 姿势）、搜索入口（待定） | 打开应用 | 点建筑进入 P2 |
| P2 | 建筑详情面板（底部抽屉） | 步骤 2 | 建筑名、楼层数、简介、点亮进度、“进入楼层”按钮 | 点建筑名牌 | 收起回到 P1，或进入 P3 |
| P3 | 3D 楼层页 | 步骤 3–4 | 默认楼层的 3D 视图、房间和设施图标、楼层切换条、返回按钮、本层吉祥物 | 点“进入楼层” | 返回 P2 或 P1 |
| P4 | 设施卡片 / 房间卡片（底部抽屉，两档高度） | 步骤 5–6 | 名称和类型、状态、最后更新、“还对 / 变了”、更多信息、“更新”按钮、“有帮助” | 点设施或房间 | 下滑关闭回到 P3 |
| P5 | 更新表单（抽屉） | 步骤 7–8 | 固定选项（状态、是否存在、新增设施的类型和房间） | 点“变了”或“更新” | 提交或取消回到 P4 |
| P6 | 登录提示 | 步骤 9 | 一句话说明为什么要登录，登录后回到原处 | 需要登录的操作 | 登录成功或取消 |
| C1 | 吉祥物提示条 | 步骤 7、11、13 | 一个问题、感谢、回声文案、关闭按钮 | 关闭卡片或离开楼层后 | 回答或关闭 |
| C2 | 撤销提示条 | 步骤 10 | “已更新，撤销”，10 分钟内可撤销 | 提交后 | 超时或点撤销 |
| C3 | 加载、错误、离线提示 | 全部 | 骨架屏、“重试”、离线说明 | 数据加载中或失败 | 加载成功或重试 |

##### 逐步交互逻辑

| 步骤 | 触发 | 系统响应 | 下一步 | 返回 / 取消 |
| --- | --- | --- | --- | --- |
| 1 打开室外地图 | 打开应用 | 显示 P1，数据到之前显示骨架 | 点建筑 | 无 |
| 2 选择建筑 | 点名牌或建筑 | 选中的建筑高亮，其他变暗，P2 从底部升起，名牌展开 | 点“进入楼层” | 点空白处或下滑，收起 P2 |
| 3 进入 3D 楼层 | 点“进入楼层” | 进入 P3，先显示轮廓再填充房间，默认楼层为首层（建议：返回过的建筑回到上次楼层） | 切换楼层或点设施 | 返回按钮回到 P2 |
| 4 切换楼层 | 点楼层切换条 | 视图换成该层，当前楼层高亮，设施图标更新，本层吉祥物按本层进度换姿势 | 点设施，或继续切换 | 返回按钮回到 P2 |
| 5 点房间或设施 | 点图标或房间 | 选中项高亮，P4 以第一档高度升起（名称、状态、最后更新、“还对 / 变了”） | 上滑看更多，或点“还对 / 变了” | 点空白处或下滑，关闭 P4，选中保留 |
| 6 查看详情卡片 | 上滑 P4 | P4 展开到第二档，显示房间号、详情、“更新”、“有帮助” | 关闭，或进入贡献 | 下滑回到第一档，再下滑关闭 |
| 7 触发贡献 | 点“还对”“变了”“更新”，或回答吉祥物的问题 | “还对”直接记录，不开表单；“变了”和“更新”打开 P5 | 选择答案 | 取消回到 P4 |
| 8 回答 | 在 P5 选固定选项 | 一屏一个问题，选“没有”时追问整层 | 提交 | 取消回到 P4，已选内容保留 |
| 9 登录 | 做需要登录的操作 | 弹出 P6，登录后回到原操作，已选内容保留 | 提交 | 取消回到 P5 |
| 10 提交 | 点“提交” | P4 立即显示新状态和“刚刚”，C2 弹出 | 吉祥物道谢 | 点撤销恢复原状态 |
| 11 感谢 | 无 | 吉祥物跳一下并说一句话，进度变了才换姿势，可跳过 | 继续使用 | 无 |
| 12 失败 | 点“重试” | “还没保存，你的选择已保留”，离线时提交按钮暂不可用 | 重试成功后同步骤 10 | 取消，选择保留到下次 |
| 13 回声 | 之后打开卡片或应用 | 在卡片里显示回声，并由吉祥物说一次，数字大于 0 才显示 | 结束 | 关闭气泡 |

##### 旅程情绪和设计机会

| 步骤 | 用户此刻想什么 | 可能的不爽 | 设计机会 |
| --- | --- | --- | --- |
| 1–2 | 我要去的楼在哪 | 地图加载慢，认不出建筑 | 先出骨架，名牌用道具帮助认楼 |
| 3–4 | 这一层有什么 | 3D 视图转得头晕，找不到设施 | 默认视角固定，楼层切换条常驻，设施图标按类型区分 |
| 5–6 | 现在能用吗 | 状态看不懂，日期过期没提示 | 状态用文字加颜色，未知就写未知，不编造日期 |
| 7–10 | 不对，我改一下 | 要登录、要填字、点错了没法撤回 | 固定选项，轻量确认不登录，10 分钟内可撤销 |
| 11 | 提交了 | 没反馈，不知道有没有成功 | 立刻更新卡片，吉祥物道谢 |
| 13 | 有人用上吗 | 数字太小反而打击积极性 | 只显示真实的帮助，为 0 不显示 |

##### 导航、返回和状态保持规则

- 每一层都有一键返回：卡片到楼层、楼层到建筑详情、建筑详情到室外地图。
- 关闭卡片后回到楼层，选中状态保留，方便继续看旁边的设施。
- 返回同一栋楼时记住上次的楼层（建议）。
- 提交失败或中途取消，已选内容保留，下次回到同一张卡片时仍在。
- 登录后回到原来的卡片和操作，不回到首页。
- 吉祥物的提问只在关闭卡片或离开楼层后出现，每次访问最多一次，关掉后当天不再出现。
- 离线时可以查看已保存的信息，但提交按钮暂不可用，并说明原因。

##### 两个画像的典型路径

- **小林（赶课）：** 打开应用 → 靠道具认楼，点建筑 → 常跳过 3D，直接看设施卡片 → 看状态和更新时间 → 偶尔点“还对”或“变了”。
- **小陈（核实者兼贡献者）：** 打开应用，回到上次的楼和楼层（建议）→ 点熟悉的设施 → 看状态和更新时间 → 一屏内点“还对”或“变了” → 缺设施时登录新增 → 几天后在卡片里看到回声。

##### 待团队决定的交互

- 建筑名牌显示在侧边还是顶部（已倾向游戏地图风格，形式未定）。
- 室外地图是否要搜索入口，建筑详情面板是否直接列出设施，让赶时间的人跳过 3D。
- 卡片两档高度具体放哪些内容。
- 3D 楼层的手势：旋转、缩放、平移是否都支持，还是只支持固定视角加缩放。
- 是否记住上次的楼层，应用重新打开时是否直接回到上次的位置。
- 房间卡片是否显示状态（等 #79）。
- 吉祥物具体姿势和道具画法（等 #83）。

#### 待补充和待确认

- [ ] 第 1 周用户画像和旅程
- [ ] \#79 状态值与文案
- [ ] \#83 风格指南
- [ ] 房间卡片是否显示状态
- [ ] 第 2 步是否支持搜索，还是只能点标记
- [ ] 可点击原型链接（#84 要求）

### 本方向用户画像（草稿，待访谈验证）

这是早期草稿。针对 Sprint 1 的正式画像已经单独成文档（“Sprint 1 用户画像（#84 方向）”，只保留 2 个画像：赶课的常规学生和熟悉楼的老手），以那份为准。下表保留作参考。

|  | 刚入学的新生 | 赶课的常规学生 | 熟悉楼的“老手” | 有无障碍需求的同学（待验证） |
| --- | --- | --- | --- | --- |
| 场景 | 开学头几周，拿着课表找教室，不知道楼里怎么走 | 两节课之间只有 10 分钟，想接水、热饭、找座位 | 在这栋楼待了一两年，知道哪台饮水机坏了 | 需要无台阶路线、无障碍卫生间、电梯 |
| 主要目标 | 找到正确的楼、楼层和房间 | 最快找到一个现在能用的设施 | 帮别人少走弯路 | 出发前确认路线和设施可用 |
| 走旅程的方式 | 完整走 1→6 步，常用 3D 楼层确认位置 | 尽量跳过 3D，直接看设施卡片（建议见上面第 2 条） | 偶尔看，主要在发现信息不对时更新 | 重点看卡片里的无障碍信息和状态时间 |
| 最怕 | 走错楼、白跑 | 到了发现设施坏了或不存在 | 要登录、填很多字、没人在意 | 信息过期，白跑一趟 |
| 会贡献吗 | 很少，先要用得顺 | 愿意，前提是一步点完、不登录 | 最愿意，需要看到“帮到了人” | 愿意确认，但门槛要低 |
| 对产品的要求 | 地图和楼层清楚，返回方便 | 快、状态一眼看懂、不被打扰 | 回声要真实，不要积分排名 | 状态时间必须真实，未知就写未知 |

**对设计的影响**

- 吉祥物的提问只给“赶课的人”和“老手”看，新生在找路时不打断。
- 贡献入口要在卡片上一步可达，对应“赶课的人”。
- 回声主要服务“老手”，所以必须真实，数字为 0 时不显示。
- “有无障碍需求的同学”是否作为 Stage 1 画像，需要团队确认，也需要真实用户参与访谈。

### 室外地图建筑吉祥物（已选方案）

已定：楼层是 3D。室外地图做成游戏地图风格，选中建筑后在侧边或顶部显示建筑名。进度标记采用“吉祥物道具 + 姿势”的方案：道具分建筑，姿势表示信息完整度。具体名牌形状和画风等风格指南（#83）。

- **这两件事分开表达：** 哪栋楼由手里的道具决定，每栋楼固定不变（例如图书馆拿书、理学院拿烧瓶、学生中心拿杯子、工程楼拿扳手）。信息完整度由姿势决定：0/4 蜷着睡，1/4 坐起来揉眼睛，2–3/4 站着举着道具，4/4 举高道具、周围有闪光。
- **素材量：** 先做一套 kiwi 的 4 个姿势，再单独做每栋楼的道具，叠在姿势上。素材是 4 个姿势加 N 个道具，不是 4×N 张图。Sprint 1 只有少数建筑，工作量可控。
- **道具和楼的用途对得上：** 没有名字时也能认出是哪栋楼。
- **不要只靠姿势：** 选中时名牌仍写“3/4 已点亮”。姿势可以替代进度环，但不能替代数字，也照顾看不清细节的用户。
- **和楼层吉祥物的关系：** 楼层里用同一套 kiwi 加道具，姿势只反映本层进度，外面的名牌反映整栋楼。（待团队确认是这个意思）
- **道具不随进度变：** 进度只变姿势，避免用户混淆。
- **星星：** 不再单独做进度标记，点亮由姿势和文字表达。


#### 补充规则与待确认项

- 如贡献被后来的报告替换，原先真实发生的帮助回声仍保留；撤销贡献则删除其回声。
- 回声不显示姓名、不排名、不比较用户；同一人对同一条事实只计一次，重复编辑不增加数量。
- 回声出现时使用真实计数，不把普通查看直接称为帮助。
- [ ] “有帮助”按钮是否纳入 Stage 1，还是先只做“有人在找”的自动回声。
- [ ] 最终回声文案、吉祥物名字与画风（#83）。
- [ ] 星星是否保留为小进度标记，还是完全由姿势与文字替代（原稿仍有此待确认项）。
- [ ] 撤销时间是否采用默认的 10 分钟。

“直接列设施以跳过 3D”属于建议，尚未决定；卡片应先展示名称、状态与更新时间，再通过“更多”展示房间号和详情。第 1 周画像与旅程尚待补充对齐。
