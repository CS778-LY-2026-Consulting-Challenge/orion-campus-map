# Kindness theme: design summary and team questions / “互助善意”主题：设计总结与团队讨论问题

[English](#english) · [中文](#中文)

---

## English

Date: 1 December 2026

**Status:** a proposal from planning interviews with one team member. The team has not agreed to it. The English and Chinese parts say the same thing. Terms are defined in the [glossary](../../GLOSSARY.md).

### 1. Theme

**A campus map kept alive by students' kindness.** Students help the next student with up-to-date campus information, and learn that their help was welcomed. A kiwi mascot is the voice of the map. The 3D view is how students see it.

This replaces "a living 3D campus map" as the main innovation.

#### Why it could matter

- Our [research](Orion_Pain_Points_and_Solutions_Prioritised.md) found no existing campus map that lets students confirm or correct whether a facility works.
- [campus-world-model](https://github.com/pengqianhan/campus-world-model), the student-built 3D map we studied, has no backend that we found.
- In experiments on four Wikipedia language editions, [thanking contributors raised two-week retention by about 2 points](https://niemanlab.org/?p=184355). We read news coverage only, and Wikipedia editors are not students using a map.
- **Not proven:** that this gives emotional support. Our research found nothing showing that a map improves belonging.

#### An example

1. Mia finds a broken microwave and marks it *not working*. The card says "Uncertain: 3 minutes ago, someone marked it as not working". The kiwi thanks Mia.
2. Ben taps *Still the same*. The card changes to *Not working*.
3. Another student taps *Say thanks*.
4. Next time Mia opens the app, the kiwi says that 1 student agreed and 1 student said thanks for the update Mia helped with.

### 2. Design

#### Kiwi mascot

- Speaks at these moments: a short greeting on the first visit, a thank-you after an update, news of confirmations and thanks on the next visit, and occasional encouragement at those moments.
- On a room or facility card: one short line under the facts, built only from the card's details and students' updates. With no updates: "Be the first to help the next student." It never makes up a fact or opinion.
- It never covers the map, and students can turn it off.
- It speaks fixed lines written by the team. No typing to it and no AI chat.
- Story, shown under "About me": "I studied here. When I graduated, I left a little of myself online to help the next students."

#### Two kinds of update

Help between students is information only. There are no messages, reviews or free comments. New facilities and room details use **fixed choices only** (type, yes or no, pick lists). If typing ever becomes necessary, the text stays hidden until the team approves it.

| Kind | Examples | Sign-in |
|---|---|---|
| **Quick update** (wears off with time) | Working or not working, busy-now, tags | Not needed |
| **Lasting change** (stays) | New facility, new room details | Needed. Until sign-in exists, shown as *unconfirmed* for the team to check |

#### When a facility or room state changes

Room states follow the same rule as facility states. The table uses a facility.

| Card shows | Next update | Card then shows |
|---|---|---|
| Working | Person A: not working | **Uncertain**, with when it was reported |
| Uncertain | Person B: not working | **Not working** |
| Uncertain | Person B: working | **Working** |

- The same applies from *Not working* back to *Working*.
- A first update on *Unknown* shows *Uncertain*. If a second person disagrees, it stays *Uncertain*, showing both answers and their times, until a third matches one of them.
- If nobody responds before a single update expires, the card shows *Unknown*.
- Each *Still the same* restarts the 3-day countdown.
- A second answer from the same phone replaces its first. One phone never counts as two people.

#### Flags and checking

- Anyone can tap **"This looks wrong"** to ask the team to check. It removes nothing, and the card looks the same to others until checked.
- The goal owner checks flags and unconfirmed changes at least once a week.

#### How long information lasts

Starting values, untested, kept as adjustable settings.

| Information | Lasts | How it shows |
|---|---|---|
| Busy-now | 1 hour | Latest answer with its age |
| Working or not working | 3 days, restarted by a confirmation | The rule above; then *Unknown* |
| Tags (quiet, power outlets, good for groups) | 30 days | A count, such as "3 updates say it's quiet" |
| Room details | Until corrected | Current value |

#### Positive feedback

- Two separate buttons: **Still the same** says the update is true and affects the state. **Say thanks** says it helped and has no effect on the state.
- One phone counts once for each, and cannot confirm or thank its own update.
- *Say thanks* appears on states, tags and lasting changes, not on busy-now.
- Messages count only real taps, such as "3 students agreed with your update" or "2 students said thanks". Views are never turned into "helped 10 users".
- **Shared credit:** when several students gave the same answer or tag, each receives the news, worded "2 students said thanks for the update you helped with".
- No sign-in needed. The phone privately remembers its own updates and reads their counts from the ordinary map data.
- The kiwi tells the student on the next visit, in one short message that can be dismissed. No phone notifications. Turning off the kiwi turns this off.
- With no good news, or if others disagree, the kiwi says nothing about it. The card still shows the current state.
- Feedback lasts as long as the update. For a lasting change, the phone remembers it for 30 days.
- Thanks and confirmations do not count towards badges.

#### Privacy

- Quick updates are never linked to an account.
- To tell "someone else" apart without sign-in, a phone sends a **different random code for each place**. The code is deleted when the update expires.
- The phone's list of its own updates stays on the phone and is cleared as described above.
- The author of a lasting change is kept for up to **30 days**, to trace abuse.
- No visit histories, public profiles or leaderboards.
- **Limits:** someone can still count twice by using two phones or clearing the browser. Hosting logs may keep network addresses that connect updates.

#### Sign-in, badges and favourites

- Viewing the map and sending quick updates never need sign-in.
- After a student's first saved update, the kiwi invites them once to sign in and keep a badge. "Not now" is remembered; then only a small sign-in button remains. No blocking and no guilt wording.
- An account holds sign-in details, an update count and badges.
- Badge count: at most **2 quick updates a day** count, stored only as a number. Lasting changes count once the team accepts them.
- Favourite places are kept on the phone, without sign-in. They are lost if browser data is cleared.

#### Study spaces and indoor markers

- The pilot building must have at least one open study space.
- **No crowd prediction for now.** Students send *busy-now* updates for open study spaces: *Many seats*, *Few seats* or *Full*. Prediction is later research.
- Tags are positive only. A student who disagrees uses *This looks wrong*.
- Prayer rooms, community spaces and disability resource rooms are never listed as study seats.
- The team records a few indoor markers on site, to be drawn as simple 3D shapes. Student photo uploads and photo-to-3D come later.

### 3. What happens when

| Work | Items |
|---|---|
| **Existing sprint cards** | Continue as planned |
| **Change to existing cards** | Fixed choices only in the add-facility and room forms |
| **Add to the build, if developers say it fits** | Kiwi greeting and immediate thank-you; *Uncertain* rule for facilities and rooms; expiry of unmatched updates; code per place; *unconfirmed* label |
| **Research and design only** | Positive feedback (both buttons and next-visit news), sign-in, badges, favourites, tags, flags, busy-now, kiwi card lines, encouragement, story, indoor markers |
| **Later** | Building positive feedback, crowd prediction, student photo uploads, photo-to-3D |

Dates on the board are flexible and the team is allowed to delay. If the new build items do not fit, keep expiry and the last-updated time first. No new Kanban cards until the team agrees.

### 4. Questions to discuss with the team

Tick each one when the team decides, and write the decision under it. Numbers are kept from the first version, so some are out of order.

#### Direction

- [ ] **T1. Theme.** Do we make "students' kindness" the main innovation? *Suggestion: yes.*
- [ ] **T2. Scope.** Is the split in section 3 right? The team ranked the study-space finder highest on 25 November, but busy-now is design only here.
- [ ] **T3. Capacity.** Who researches and designs the new ideas? Designers already have many Stage 1 and 2 cards.

#### Updates and trust

These change the Stage 2 spec, where one update changes the state. See #78, #79 and #145–#151, #156, #157.

- [ ] **T4. Uncertain rule.** Do we adopt it? Developers: how much extra work is it, and does restarting the countdown fit this sprint? *Suggestion: adopt if it fits.*
- [ ] **T5. Room states.** Do they follow the same rule? Which states a room has is decided on #79. *Suggestion: same rule.*
- [ ] **T6. Disagreement on Unknown.** Stay *Uncertain* until a third answer matches one? *Suggestion: yes.*
- [ ] **T7. Starting values.** Are 1 hour, 3 days, 30 days, 2 badge updates a day and the 30-day author record acceptable?
- [ ] **T8. Checking.** Does the goal owner check flags and unconfirmed changes weekly, with the card unchanged meanwhile? *Suggestion: yes.*
- [ ] **T16. Fixed choices.** Can the field list (#127) cover what students need to say without typing? This affects #142, #143, #149 and #150. *Suggestion: fixed choices only.*

#### Privacy and technology

- [ ] **T9. Rule wording.** Change the [team guide](../guides/from-goal-to-done.md) rule to "Keep no visit histories; the author of a lasting change is kept for up to 30 days"? *Suggestion: yes.*
- [ ] **T10. Feasibility.** Developers: can the chosen backend support the code per place and feedback without sign-in, and what do hosting logs keep?
- [ ] **T11. Sign-in method.** Which sign-in can a student project use, and does it need University approval? *Unconfirmed; our stack research notes are not uploaded yet.*

#### Study spaces and positive feedback

- [ ] **T12. Pilot building.** Require at least one open study space? *Suggestion: yes.*
- [ ] **T18. Busy-now and tags.** Use *Many seats*, *Few seats*, *Full*, and positive tags only? *Suggestion: yes.*
- [ ] **T17. Positive feedback.** Design now and build later? Does *Still the same* also appear on tags and lasting changes? *The second part is not discussed yet. Suggestion: states only.*

#### Kiwi and testing

- [ ] **T13. Name and look.** Designers bring two or three sketches and names.
- [ ] **T14. Cultural care.** The kiwi is a taonga (treasured) species for Māori. Who can advise us on using it as a character?
- [ ] **T15. Usability test.** Should the five sessions (#152–#154) ask "Did you feel your update would help someone?" and "Was the kiwi welcome or in the way?" Five students can reveal problems but cannot prove emotional benefit.

**Still open from before:** the map data permission record (#80).

---

## 中文

日期：2026 年 12 月 1 日

**状态：** 这是根据与一位团队成员的规划访谈整理的提案，团队尚未同意。中英文内容一致。术语定义见[术语表](../../GLOSSARY.md)（英文）。

### 1. 主题

**一张靠同学们的善意保持鲜活的校园地图。** 同学们提供最新的校园信息，帮助下一位同学，并得知自己的帮助受到欢迎。几维鸟（kiwi）吉祥物是地图的“声音”，3D 视图是同学们看地图的方式。

它取代原来的“鲜活的 3D 校园地图”，成为主要创新点。

#### 为什么可能有价值

- 我们的[研究](Orion_Pain_Points_and_Solutions_Prioritised.md)没有发现任何现有校园地图能让学生确认或更正设施是否可用。
- 我们研究过的学生自制 3D 地图 [campus-world-model](https://github.com/pengqianhan/campus-world-model)，没有发现后端。
- 在维基百科四个语言版本上的实验中，[向贡献者道谢使两周留存率提高约 2 个百分点](https://niemanlab.org/?p=184355)。我们只看了新闻报道，而且维基百科编辑者不等于使用地图的学生。
- **尚未证实：** 它能带来情感支持。研究中没有证据表明地图能提升归属感。

#### 举例

1. Mia 发现一台微波炉坏了，标记为“不可用”。卡片显示“待确认：3 分钟前有人标记它不可用”。几维鸟向 Mia 道谢。
2. Ben 点击“仍然如此”。卡片变为“不可用”。
3. 另一位同学点击“说声谢谢”。
4. Mia 下次打开应用时，几维鸟告诉 Mia：对于 Mia 参与的这条更新，有 1 位同学表示同意，1 位同学道了谢。

### 2. 设计

#### 几维鸟吉祥物

- 在这些时刻说话：首次访问时简短问候；提交更新后道谢；下次访问时告知收到的确认和感谢；偶尔在这些时刻给予鼓励。
- 在房间或设施卡片上：事实信息下方显示一句短话，只根据卡片详情和学生更新生成。没有更新时显示“来做第一个帮助下一位同学的人吧”。它从不编造事实或评价。
- 它不遮挡地图，学生可以关闭它。
- 只说团队写好的固定台词。不能向它打字，也没有 AI 聊天。
- 背景故事（点“关于我”才显示）：“我曾在这里读书。毕业时，我把一小部分自己留在网上，帮助之后的同学。”

#### 两类更新

学生之间的帮助只限于信息，没有私信、评价或自由留言。新增设施和房间详情**只使用固定选项**（类型、是/否、下拉选择）。如果将来确实需要打字，文字在团队批准前保持隐藏。

| 类型 | 例子 | 是否需要登录 |
|---|---|---|
| **快速更新**（会随时间失效） | 可用/不可用、当前拥挤度、标签 | 不需要 |
| **长期修改**（会一直保留） | 新增设施、修改房间详情 | 需要。登录功能上线前，显示为“未审核”，等团队检查 |

#### 设施或房间状态如何变化

房间状态与设施状态使用同一规则。下表以设施为例。

| 卡片当前显示 | 下一条更新 | 之后显示 |
|---|---|---|
| 可用 | 甲：不可用 | **待确认**，并显示上报时间 |
| 待确认 | 乙：不可用 | **不可用** |
| 待确认 | 乙：可用 | **可用** |

- 从“不可用”改回“可用”适用同样规则。
- “未知”状态收到第一条更新时，显示“待确认”。如果第二个人意见相反，保持“待确认”，显示两个回答及其时间，直到第三个回答与其中一方一致。
- 如果单条更新过期前无人回应，卡片显示“未知”。
- 每次“仍然如此”都会让 3 天倒计时重新开始。
- 同一部手机的第二次回答会替换第一次。一部手机永远不算两个人。

#### 纠错与审核

- 任何人都可以点“**这里好像不对**”请团队检查。它不删除任何内容，审核完成前其他人看到的卡片不变。
- 目标负责人（goal owner）每周至少检查一次纠错提醒和未审核的修改。

#### 信息有效期

以下为未经测试的初始值，做成可调整的设置。

| 信息 | 有效期 | 显示方式 |
|---|---|---|
| 当前拥挤度 | 1 小时 | 最新回答及其时间 |
| 可用/不可用 | 3 天，收到确认后重新计时 | 按上述规则；之后显示“未知” |
| 标签（安静、有插座、适合小组） | 30 天 | 计数，例如“3 条更新认为这里安静” |
| 房间详情 | 直到被更正 | 当前内容 |

#### 正向反馈

- 两个独立按钮：“**仍然如此**”表示更新属实，会影响状态；“**说声谢谢**”表示它帮到了自己，不影响状态。
- 每部手机对每个按钮只计一次，也不能确认或感谢自己的更新。
- “说声谢谢”出现在状态、标签和长期修改上，不出现在当前拥挤度上。
- 消息只统计真实的点击，例如“3 位同学同意你的更新”或“2 位同学向你道谢”。浏览量永远不会被说成“帮到了 10 位用户”。
- **功劳共享：** 多位同学给出同一回答或标签时，每人都会收到消息，措辞为“有 2 位同学对你参与的更新表示感谢”。
- 不需要登录。手机私下记住自己发过的更新，并从普通地图数据中读取它们的计数。
- 几维鸟在学生下次访问时用一条可关闭的短消息告知。不发手机通知。关闭几维鸟也会关闭此功能。
- 没有好消息，或别人意见相反时，几维鸟不提此事。卡片仍显示当前状态。
- 反馈的保留时间与更新相同。长期修改由手机记住 30 天。
- 感谢和确认不计入徽章。

#### 隐私

- 快速更新永远不与账号关联。
- 为了在不登录的情况下区分“另一个人”，手机对**每个地点发送一个不同的随机代码**。更新过期时删除该代码。
- 手机上“自己发过的更新”列表只存在手机里，按上述期限清除。
- 长期修改的作者记录最多保留 **30 天**，用于追查滥用。
- 不保存到访历史，没有公开主页或排行榜。
- **局限：** 使用两部手机或清除浏览器数据仍可重复计数。托管服务的日志可能记录网络地址，从而把多条更新联系起来。

#### 登录、徽章与收藏

- 浏览地图和提交快速更新永远不需要登录。
- 学生第一次成功提交更新后，几维鸟邀请一次：登录以保留徽章。选择“暂不”会被记住，之后只保留一个小的登录按钮。不阻拦，不用让人内疚的措辞。
- 账号只保存登录信息、更新次数和徽章。
- 徽章计数：每天最多 **2 条快速更新**计入，只保存数字。长期修改在团队通过后计入。
- 收藏地点只保存在手机上，不需要登录。清除浏览器数据后会丢失。

#### 自习空间与室内标志物

- 试点楼必须至少有一个开放自习空间。
- **暂不做拥挤度预测。** 学生为开放自习空间提交“当前拥挤度”更新：“座位充足”“座位很少”或“已满”。预测留待以后研究。
- 标签只表示正面描述。不同意的学生使用“这里好像不对”。
- 祈祷室、社区空间和残障支持资源室永远不列为可用自习座位。
- 团队到现场记录少量室内标志物，用简单的 3D 形状呈现。学生上传照片和照片生成 3D 以后再做。

### 3. 工作安排

| 工作 | 内容 |
|---|---|
| **现有冲刺卡片** | 按计划继续 |
| **对现有卡片的改动** | 新增设施和房间表单只使用固定选项 |
| **若开发者认为做得下，加入开发** | 几维鸟问候与即时道谢；设施和房间的“待确认”规则；无人回应的更新过期；按地点区分的代码；“未审核”标签 |
| **只做研究和设计** | 正向反馈（两个按钮和下次访问时的消息）、登录、徽章、收藏、标签、纠错按钮、当前拥挤度、卡片台词、鼓励、背景故事、室内标志物 |
| **以后** | 开发正向反馈、拥挤度预测、学生上传照片、照片生成 3D |

看板日期是灵活的，团队可以延期。如果新增开发内容做不下，优先保留过期机制和“最后更新时间”。团队同意之前不新增看板卡片。

### 4. 需要和团队成员讨论的问题

团队作出决定后打勾，并把决定写在该项下面。编号沿用第一版，因此部分顺序不连续。

#### 方向

- [ ] **T1. 主题。** 是否把“同学们的善意”作为主要创新点？*建议：是。*
- [ ] **T2. 范围。** 第 3 节的划分是否合适？团队在 11 月 25 日把自习空间查找排为最高优先级，但这里“当前拥挤度”只做设计。
- [ ] **T3. 人力。** 谁来研究和设计这些新想法？设计师在第一、二阶段已有很多卡片。

#### 更新与可信度

这些会改变第二阶段规格（目前一条更新就改变状态）。见 #78、#79 以及 #145–#151、#156、#157。

- [ ] **T4. “待确认”规则。** 是否采用？请开发者评估额外工作量，以及“确认后重新计时”能否放进本次冲刺。*建议：做得下就采用。*
- [ ] **T5. 房间状态。** 是否使用同一规则？房间有哪些状态在 #79 决定。*建议：同样规则。*
- [ ] **T6. “未知”状态下的分歧。** 是否保持“待确认”，直到第三个回答与其中一方一致？*建议：是。*
- [ ] **T7. 初始值。** 1 小时、3 天、30 天、每天 2 条计入徽章、作者记录保留 30 天，是否可以接受？
- [ ] **T8. 审核。** 是否由目标负责人每周检查纠错提醒和未审核的修改，期间卡片保持不变？*建议：是。*
- [ ] **T16. 固定选项。** 字段列表（#127）能否让学生不打字就说清需要说的内容？这会影响 #142、#143、#149、#150。*建议：只用固定选项。*

#### 隐私与技术

- [ ] **T9. 规则措辞。** 是否把[团队指南](../guides/from-goal-to-done.md)中的规则改为“不保存到访历史；长期修改的作者最多保留 30 天”？*建议：是。*
- [ ] **T10. 可行性。** 请开发者确认：所选后端能否支持按地点区分的代码和免登录反馈？托管日志会保存什么？
- [ ] **T11. 登录方式。** 学生项目可以使用哪种登录？是否需要大学批准？*尚未确认；相关技术研究笔记尚未上传。*

#### 自习空间与正向反馈

- [ ] **T12. 试点楼。** 是否要求至少有一个开放自习空间？*建议：是。*
- [ ] **T18. 拥挤度与标签。** 是否使用“座位充足”“座位很少”“已满”，且标签只表示正面描述？*建议：是。*
- [ ] **T17. 正向反馈。** 是否现在设计、以后开发？“仍然如此”是否也出现在标签和长期修改上？*第二个问题尚未讨论。建议：只用于状态。*

#### 几维鸟与测试

- [ ] **T13. 名字与形象。** 设计师提供两到三个草图和名字。
- [ ] **T14. 文化考量。** 几维鸟是毛利人珍视的物种（taonga）。谁能就把它做成角色给我们建议？
- [ ] **T15. 可用性测试。** 五场测试（#152–#154）是否加问：“你觉得你的更新能帮到别人吗？”“几维鸟让你觉得亲切，还是碍事？”五名学生能发现问题，但不能证明情感上的益处。

**此前仍未解决：** 地图数据使用许可记录（#80）。
