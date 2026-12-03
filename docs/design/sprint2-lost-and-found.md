# Orion Lost & Found — Feature Design (Sprint 2)

# Orion 校园失物招领 —— 功能设计（Sprint 2）

> **Status:** Draft for team review · **Owner:** Team Orion · **Last updated:** 2026-12-04
> **Related:** Sprint 2 intention-based navigation; facility data & Contribute flow from Sprint 1
>
> **状态：** 草稿，待团队评审 · **负责：** Team Orion · **更新：** 2026-12-04
> **相关：** Sprint 2 意图导航；Sprint 1 的设施数据与 Contribute 流程

Items marked **[TBC]** are recommendations the team has not yet confirmed. See [§13 Open decisions](#13-open-decisions--待确认的决定).

标有 **[TBC]** 的条目是推荐方案，团队尚未确认。见 [§13 待确认的决定](#13-open-decisions--待确认的决定)。

---

## Contents · 目录

1. [Summary · 概要](#1-summary--概要)
2. [Glossary · 术语表](#2-glossary--术语表)
3. [Personas · 用户画像](#3-personas--用户画像)
4. [Journey maps · 用户旅程地图](#4-journey-maps--用户旅程地图)
5. [Core features · 核心功能](#5-core-features--核心功能)
6. [Matching logic · 匹配逻辑](#6-matching-logic--匹配逻辑)
7. [Verification logic · 认领验证逻辑](#7-verification-logic--认领验证逻辑)
8. [Lifecycle & rules · 生命周期与规则](#8-lifecycle--rules--生命周期与规则)
9. [Game mechanics · 玩法机制](#9-game-mechanics--玩法机制)
10. [Screens & entry points · 界面与入口](#10-screens--entry-points--界面与入口)
11. [Scope by sprint · 分阶段范围](#11-scope-by-sprint--分阶段范围)
12. [Competitors, value & risks · 竞品、价值与风险](#12-competitors-value--risks--竞品价值与风险)
13. [Open decisions · 待确认的决定](#13-open-decisions--待确认的决定)
14. [Sources · 参考来源](#14-sources--参考来源)

---

## 1. Summary · 概要

Orion does not build a new lost-property service. It puts the university's **existing** lost-property points on the map and adds a searchable layer showing **what has been handed in where**. Items still go to official desks, and the final identity check still happens at the desk. Orion's job is to save owners from going desk to desk, and to let finders do a good deed in 30 seconds.

Orion 不另起炉灶做失物招领，而是把学校**现有的**失物点放上地图，再加一层可搜索的"**哪里收到了什么**"。东西照样交到官方前台，最终核验也照样由前台完成。Orion 负责让失主少跑冤枉路，让捡到的人 30 秒内把好事做完。

**Why it matters / 为什么要做**

- AUSA Reception is the main lost-property hub for City Campus and works with Campus Security, Hiwa, He Āhuru Mōwai, faculty receptions and the Assessment Services Centre. AUSA itself tells students to check every location, because items are often handed in somewhere other than where they were lost. No single place shows online what each point has received.
- It reuses Orion's 3D floor view, facility data (a pickup point is a kind of facility), the Contribute sheet and the echo feedback, and fits the "kind campus" theme.
- It brings new users to Orion at the moment they most need help.

- AUSA 主前台是城市校区的失物中心，和 Campus Security、Hiwa、He Āhuru Mōwai、各学院前台、Assessment Services Centre 都有合作。AUSA 自己也提醒学生要把每个点都问一遍，因为东西经常在别处被交上来。目前没有任何地方能在线看到各点收到了什么。
- 复用 Orion 的 3D 楼层视图、设施数据（领取点本身就是一种设施）、Contribute 面板和 echo 回响，契合"善意校园"主题。
- 在用户最着急的时刻把新用户带进 Orion。

**Core idea in one line / 一句话核心机制**

Finders and owners fill in the **same structured private fields**; the system compares them in the background ("double-blind matching"); passing gives the owner the real photo, the pickup point and a claim code; the desk does the final ID check.

捡到的人和失主填**同一套结构化私密字段**，系统在后台比对（"双盲匹配"）；通过后失主拿到真实照片、领取点和领取码；最终由前台核验学生证。

```mermaid
flowchart LR
    F["Finder: photo + post<br/>捡到：拍照登记<br/>(item handed to official desk)"] --> M{"Double-blind match<br/>双盲匹配<br/>category · time · location"}
    L["Owner: Lost Report<br/>失主：丢失登记<br/>or 'This is mine' / 或'这是我的'"] --> M
    M --> V{"Claim check<br/>认领验证<br/>private fields 2 of 3"}
    V -- pass / 通过 --> C["Real photo + pickup point + claim code<br/>真实照片 + 领取点 + 领取码"]
    V -- fail / 未通过 --> D["Go to desk in person with student ID<br/>带学生证去前台当面描述"]
    C --> K["Desk checks student ID → returned<br/>前台核验学生证 → 领回"]
    K --> E["Echo to finder<br/>给捡到的人发 echo"]
```

---

## 2. Glossary · 术语表

Use these terms consistently in UI copy, issues and code.

UI 文案、issue 和代码中统一使用以下术语。

| Term | Meaning | Not to be confused with |
| --- | --- | --- |
| **Found Item** | A record posted by a finder: public layer + private layer + the pickup point holding it | Not a Lost Report; not a facility |
| **Lost Report** | A record posted by an owner, using the same private fields as a Found Item | Never shown publicly |
| **Pickup Point** | An official lost-property desk (AUSA Reception, Campus Security, Hiwa, faculty receptions…). A facility type | Not a place where a finder keeps the item |
| **Public layer** | Category, building + floor, anchor, time found, status. Visible to anyone | Contains no field used for verification |
| **Private layer** | Main colour, brand/model, feature tags, real photo. Used only for matching and verification | Never shown publicly |
| **Anchor** | An existing facility on that floor used to describe location, e.g. "next to the L2 microwave" | Not an exact coordinate |
| **Match** | The system pairing a Lost Report with a Found Item | A match is not a passed verification |
| **Claim Check** | The owner answers the private fields; 2 of 3 must match | Not the final check — that happens at the desk |
| **Claim Code** | 6-character code issued after passing, shown at the desk | Not proof of identity; student ID is still required |
| **Returned / Transferred** | The two end states: the owner got it back / it expired and is assumed moved to AUSA Reception | Not deletion |
| **Reunion** | A confirmed return. The only event that earns game rewards | Posting alone is not a reunion |

| 术语 | 含义 | 不是什么 |
| --- | --- | --- |
| **Found Item（捡到登记）** | 捡到的人发布的记录：公开层 + 私密层 + 当前所在领取点 | 不是 Lost Report；不是设施 |
| **Lost Report（丢失登记）** | 失主发布的记录，私密字段和 Found Item 同一套 | 永不公开展示 |
| **Pickup Point（领取点）** | 学校官方失物点（AUSA 主前台、Campus Security、Hiwa、各学院前台等），属于一种设施 | 不是捡到的人自己保管的地方 |
| **公开层** | 类别、楼栋+楼层、锚点、捡到时间、状态，任何人可见 | 不含任何验证用字段 |
| **私密层** | 主颜色、品牌/型号、特征标签、真实照片，只用于匹配和验证 | 永不公开 |
| **锚点（Anchor）** | 该楼层已有的设施，用来描述位置，如"L2 微波炉旁" | 不是精确坐标 |
| **匹配（Match）** | 系统把一条 Lost Report 和一条 Found Item 配对 | 匹配不等于验证通过 |
| **认领验证（Claim Check）** | 失主回答私密字段，3 项对 2 项 | 不是最终核验，最终核验在前台 |
| **领取码（Claim Code）** | 验证通过后生成的 6 位码，到前台出示 | 不是身份证明，仍需学生证 |
| **已归还 / 已移交** | 两种结束状态：失主领回了 / 到期后视为已转到 AUSA 主前台 | 不是删除 |
| **团聚（Reunion）** | 一次确认归还。唯一能获得玩法奖励的事件 | 单纯发帖不算 |

---

## 3. Personas · 用户画像

The **primary persona is the finder**: the whole feature works only if finders are willing to spend 30 seconds posting. Both personas share one item so the pitch can tell a single story.

**主 persona 是捡到的人**：整个功能能不能转起来，取决于他愿不愿意花 30 秒发一条。两个 persona 用同一件物品串成一个完整故事，方便 pitch。

### 3.1 Primary persona — Ethan, the finder · 主 persona —— Ethan，捡到的人

| | |
| --- | --- |
| **Profile** | 20, Year 2 Software Engineering, domestic student, commutes by bus. Already uses Orion to find microwaves and quiet study spaces. |
| **Context** | Finds a white earbud case with a kiwi sticker on a study desk, General Library Level 2. His lecture starts in 10 minutes. |
| **Goals** | Help without being late; make sure the item actually gets back to its owner. |
| **Frustrations** | Doesn't know which desk to use or when it closes; worries about being seen taking it; never learns what happened afterwards. |
| **Behaviours** | Phone always in hand; abandons any form that takes more than a few taps; responds well to light, visible recognition. |
| **Quote** | "I'd hand it in, but I've got 10 minutes and no idea where to take it." |
| **What Orion must do** | Post in ≤30 s, all taps; point to the nearest open desk; tell him later that it got home. |

| | |
| --- | --- |
| **基本信息** | 20 岁，软件工程二年级本地学生，坐公交通勤。平时已经用 Orion 找微波炉和安静的自习位。 |
| **场景** | 在图书馆 L2 自习桌上发现一个贴着 kiwi 贴纸的白色耳机盒，离下节课还有 10 分钟。 |
| **目标** | 帮上忙又不迟到；确保东西真的能回到主人手里。 |
| **痛点** | 不知道该交给哪个前台、几点关门；担心拿走会被误会；交了之后永远不知道结果。 |
| **行为特征** | 手机不离手；表单超过几步就放弃；对轻量、看得见的认可反应积极。 |
| **原话** | "我是想交的，可只有 10 分钟，也不知道该交到哪。" |
| **Orion 要做到** | 30 秒内点选发完；指向最近且开着的前台；事后告诉他东西回家了。 |

### 3.2 Secondary persona — Mei, the owner · 次 persona —— Mei，丢东西的人

| | |
| --- | --- |
| **Profile** | 19, Year 1 Commerce, international student in her first semester, English is her second language. Lives in student accommodation. |
| **Context** | Back at her room in the evening, realises her earbud case is gone. She remembers visiting the library, the Engineering building and Kate Edger today. |
| **Goals** | Find out quickly whether it has been handed in, where, and how to get it back. |
| **Frustrations** | Doesn't know the lost-property points exist; would have to visit each one; describing the item face-to-face in English is stressful; fears someone else will claim it. |
| **Behaviours** | Searches online first; prefers structured choices to free text; plans trips around class times. |
| **Quote** | "I don't even know who to ask, and I'm scared someone already took it." |
| **What Orion must do** | One report covers every desk at once; notify her on a match; tell her exactly what to bring before she goes. |

| | |
| --- | --- |
| **基本信息** | 19 岁，商科一年级国际学生，第一个学期，英语是第二语言，住学生宿舍。 |
| **场景** | 傍晚回宿舍发现耳机盒不见了，只记得今天去过图书馆、Engineering 楼和 Kate Edger。 |
| **目标** | 尽快知道东西有没有被交上来、在哪、怎么拿回来。 |
| **痛点** | 不知道有失物点；要一个个去问；用英语当面描述有压力；担心被别人领走。 |
| **行为特征** | 先上网查；比起自由填写更喜欢选项；按课表安排出行。 |
| **原话** | "我都不知道该问谁，还怕已经被人拿走了。" |
| **Orion 要做到** | 一次登记就等于同时"问遍"所有前台；有匹配就提醒；出发前就知道要带什么。 |

---

## 4. Journey maps · 用户旅程地图

The two journeys meet at the pickup point. Ethan's low point is "I don't know who to give it to"; Mei's is "I don't know where to look". Orion places a key touchpoint at each low point.

两条旅程在领取点交汇。Ethan 的低点是"不知道交给谁"，Mei 的低点是"不知道去哪找"。Orion 在这两个低点各放一个关键触点。

Emotion score: 1 = very negative, 5 = very positive. 情绪分：1 = 很负面，5 = 很正面。

### 4.1 Ethan (finder) · Ethan（捡到的人）

| Stage | Actions | Thoughts / feelings | Emotion | Pain points | Orion touchpoint | Opportunity |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Discover | Sees the earbud case on the L2 desk | "Whose is this? Will someone take it?" Hesitant | 3 | Only 10 minutes | "I found something" button on Lost & Found tab; suggestion card in Contribute sheet | One-tap entry from anywhere |
| 2. Decide | Opens Orion, looks for the nearest desk | "Where do I take it? Is it on my way?" | 2 (low) | Doesn't know desks or hours | Pickup points highlighted with open/closed status and distance | Default to nearest open desk |
| 3. Post | Takes photo, confirms floor, picks traits, picks desk | "Hurry up" | 3 | Long forms → abandon | Photo auto-detects category; GPS suggests building; all taps | ≤4 steps, ≤30 s |
| 4. Hand in | Drops it at AUSA Reception on the way to class | "Done" — relieved but unsure | 4 | "Will the owner ever know?" | Success screen: "Possible owners have been notified" | Reassure immediately |
| 5. Echo | Gets a notification days later | "It really got back to them!" | 5 (high) | Today he would never find out | Reunion echo + owner's preset thank-you; counts in Me | Make the good deed visible |

| 阶段 | 行为 | 想法 / 情绪 | 情绪分 | 痛点 | Orion 触点 | 机会点 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 发现 | 在 L2 自习桌上看到耳机盒 | "谁的？放着会不会被拿走？" 犹豫 | 3 | 只有 10 分钟 | 失物 tab 的"我捡到了"按钮；Contribute 面板的建议卡片 | 任何地方一键进入 |
| 2 决定 | 打开 Orion 找最近的前台 | "交到哪？顺路吗？" | 2（低点） | 不知道有哪些前台、几点关门 | 地图高亮领取点，显示开关状态和距离 | 默认推荐最近且开着的 |
| 3 登记 | 拍照、确认楼层、选特征、选前台 | "快点弄完" | 3 | 表单长就放弃 | 拍照自动识别类别；GPS 推荐楼栋；全部点选 | 不超过 4 步、30 秒 |
| 4 交付 | 顺路交到 AUSA 主前台 | "搞定" 轻松但没底 | 4 | "失主会知道吗？" | 发布成功页："已帮你通知可能的失主" | 立刻给确定感 |
| 5 回响 | 几天后收到通知 | "真的回到主人手里了！" | 5（高点） | 现在的流程里永远不知道结果 | 团聚 echo + 失主的预设感谢，计入 Me 页 | 让善意被看见 |

### 4.2 Mei (owner) · Mei（丢东西的人）

| Stage | Actions | Thoughts / feelings | Emotion | Pain points | Orion touchpoint | Opportunity |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Realise | Searches her bag at home, can't find it | "Where did I lose it?" Anxious | 2 | Only roughly remembers buildings | "I lost something" button | Calm, guided start |
| 2. Search | Checks the map for similar items | "Has anyone found it?" | 1 (low) | Doesn't know the desks; would visit each one | Filter Found Items by category + area; public cards show category, location, time only | All desks in one view |
| 3. Report / claim | Posts a Lost Report, or taps "This is mine" on a card | "I hope it matches" Hopeful | 3 | Not sure where she lost it | Possible areas pre-filled from "Recently visited"; same private fields as the quiz | Report = verification, no extra quiz |
| 4. Matched | Gets a notification, sees the real photo | "That's it!" | 5 (high) | Still needs a trip | Pickup point, opening hours, claim code, "bring your student ID" | Navigate there via intention navigation |
| 5. Collect | Shows claim code + student ID at the desk | "Easier than I expected" Relieved | 5 | Describing in English is stressful | Verified description in app can be shown to staff; taps "Got it back", optional preset thanks | Close the loop for the finder |

| 阶段 | 行为 | 想法 / 情绪 | 情绪分 | 痛点 | Orion 触点 | 机会点 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 发现丢失 | 回宿舍翻包找不到 | "丢在哪了？" 焦虑 | 2 | 只大概记得去过哪些楼 | "我丢了"按钮 | 平静、有引导的开始 |
| 2 搜寻 | 先看地图上有没有同类物品 | "有人捡到吗？" | 1（低点） | 不知道有哪些失物点，只能逐个去问 | 按类别 + 区域筛选 Found Item；公开卡片只显示类别、位置、时间 | 一屏看全所有前台 |
| 3 登记 / 认领 | 发 Lost Report，或在卡片上点"这是我的" | "希望能对上" 期待 | 3 | 不确定丢在哪 | 从"最近去过"预填可能区域；私密字段就是验证题 | 登记即验证，不用额外答题 |
| 4 匹配通过 | 收到通知，看到真实照片 | "就是它！" | 5（高点） | 还得自己跑一趟 | 领取点、开放时间、领取码、"请带学生证" | 用意图导航直接带过去 |
| 5 领回 | 到前台出示领取码 + 学生证 | "比想的顺利" 安心 | 5 | 用英语当面描述有压力 | App 内已验证的描述可直接给前台看；点"已领回"，可选预设感谢 | 给捡到的人闭环 |

---

## 5. Core features · 核心功能

### F1. Pickup Point layer · 领取点图层

**EN**
- Official lost-property desks are added as a facility type: AUSA Reception (Level 1, 4 Alfred Street), Campus Security (24 Symonds Street), Hiwa, He Āhuru Mōwai, faculty receptions, Assessment Services Centre. **[TBC with AUSA]**
- Each shows opening hours and a live open/closed state, plus a note: "Items here may later be moved to AUSA Reception."
- Useful even with zero posts: owners see every desk and its hours in one view.

**中文**
- 把官方失物点作为一种设施加入地图：AUSA 主前台（4 Alfred Street 一楼）、Campus Security（24 Symonds Street）、Hiwa、He Āhuru Mōwai、各学院前台、Assessment Services Centre。**[待和 AUSA 确认]**
- 每个点显示开放时间和实时开关状态，并附说明："这里的东西之后可能会转到 AUSA 主前台。"
- 即使没有任何人发帖也有用：失主一屏就能看到所有前台及其开放时间。

### F2. Post a Found Item · 发布捡到登记

**User story:** As a finder in a hurry, I want to post in under 30 seconds so I can help without being late.
**用户故事：** 作为赶时间的捡到者，我想 30 秒内发完，这样帮了忙也不迟到。

| Step | EN | 中文 |
| --- | --- | --- |
| 1 | **Photo** — category auto-detected (reuses the facility photo-recognition interaction), editable | **拍照** —— 自动识别类别（复用"拍照识别设施"的交互），可手动修改 |
| 2 | **Location** — GPS suggests building → pick floor → optional anchor (a facility on that floor) | **位置** —— GPS 推荐楼栋 → 选楼层 → 可选锚点（该层已有设施） |
| 3 | **Private traits** — main colour, brand/model, feature tags; all taps, no free text | **私密特征** —— 主颜色、品牌/型号、特征标签；全部点选，无自由文本 |
| 4 | **Pickup point** — required: "where I handed it in"; defaults to nearest open desk | **领取点** —— 必选"我交到了哪"；默认最近且开着的前台 |
| 5 | **Publish** — matching runs immediately | **发布** —— 立即运行一次匹配 |

**Acceptance criteria / 验收标准**
- Login required. 需登录。
- No free-text field anywhere in the flow. 整个流程无自由文本。
- ID-type categories (student ID, bank card, passport, driver licence) skip the photo step and must choose AUSA Reception or Campus Security. 证件类跳过拍照，且只能选 AUSA 主前台或 Campus Security。
- Finder can mark "not sure" for brand. 品牌可选"不确定"。
- Time found defaults to now, editable back up to 24 h. 捡到时间默认现在，可往前改 24 小时内。

### F3. Post a Lost Report · 发布丢失登记

**User story:** As an owner, I want one report to cover every desk so I don't have to visit each one.
**用户故事：** 作为失主，我想一次登记就覆盖所有前台，不用一个个去问。

- Fields: category; possible areas (multi-select buildings/floors, pre-filled from Me → "Recently visited"); time window lost; the same private traits.
  字段：类别；可能区域（多选楼栋/楼层，从 Me 页"最近去过"预填）；丢失时间段；同一套私密特征。
- Login required so we can notify. Never shown publicly.
  需登录以便通知；永不公开。
- Private traits are **locked after posting** (see §7.5).
  私密特征**发布后锁定**（见 §7.5）。

### F4. Browse & filter · 浏览与筛选

- Map mode: pickup points with a special "Keeper Kiwi" icon; Found Items as small kiwi icons holding the category's prop. List mode toggle. Category chips on top.
  地图模式：领取点用特殊的"守门 kiwi"图标；Found Item 用拿着对应类别道具的小 kiwi 图标。可切换列表模式，顶部有类别标签。
- **Public card** shows only: kiwi category illustration, category, building + floor + anchor, time found, status, "This is mine" button. **No photo, not even blurred**, because blur still leaks colour and shape.
  **公开卡片**只显示：kiwi 类别插画、类别、楼栋+楼层+锚点、捡到时间、状态、"这是我的"按钮。**不放任何照片，模糊照也不放**，因为模糊照仍会泄露颜色和形状。
- Browsing needs no login. 浏览无需登录。

### F5. Matching · 匹配
See §6. 见 §6。

### F6. Claim check & claim code · 认领验证与领取码
See §7. 见 §7。

### F7. Collect & close · 领取与关闭

- Owner shows claim code + student ID at the desk, then taps **"Got it back"** → status `Returned` → finder gets a reunion echo.
  失主到前台出示领取码 + 学生证，领回后点**"已领回"** → 状态变 `Returned` → 给捡到的人发团聚 echo。
- Not confirmed 3 days after passing → one reminder. Not confirmed 7 days after → auto-close as `Returned (unconfirmed)`; no game reward. **[TBC]**
  验证通过 3 天未确认 → 提醒一次；7 天仍未确认 → 自动关闭为"已归还（未确认）"，不发玩法奖励。**[TBC]**
- Owner collects without using Orion: not detectable without a staff view; the post ends at expiry.
  失主没用 Orion 直接在前台领走：没有工作人员端时无法感知，帖子按期限结束。

### F8. Notifications · 通知

| Trigger | Recipient | Message (EN) | 文案（中文） |
| --- | --- | --- | --- |
| Match passes threshold | Owner | "Something that looks like your earbuds was handed in at AUSA Reception." | "有一件很像你耳机的东西被交到了 AUSA 主前台。" |
| Owner passes claim check | Finder | "Someone has verified they own the item you found." | "有人已通过验证，确认是你捡到的东西的主人。" |
| Returned | Finder | "Your find is home. 🥝 Mei says: 'Thank you so much!'" | "你捡到的东西回家了。Mei 说：'太感谢了！'" |
| 2 days before expiry | Both | "Your post ends in 2 days." | "你的登记 2 天后到期。" |
| Lost Report expiring | Owner | "Still looking? Renew with one tap." | "还在找吗？一键续期。" |

- Sprint 2: in-app notifications (red dot on tab + notification list). Push & email later.
  Sprint 2：站内通知（tab 红点 + 通知列表）。推送和邮件之后再做。

---

## 6. Matching logic · 匹配逻辑

**EN** — Matching runs (a) when a Found Item is published, against all active Lost Reports, and (b) when a Lost Report is published, against all active Found Items.

**中文** —— 匹配在两个时刻运行：(a) 新 Found Item 发布时，扫描所有活跃的 Lost Report；(b) 新 Lost Report 发布时，扫描所有活跃的 Found Item。

| Dimension · 维度 | Rule · 规则 | Role · 作用 |
| --- | --- | --- |
| Category · 类别 | Must be equal · 必须一致 | Hard filter · 硬过滤 |
| Time · 时间 | `found_at` within `[lost_from − 2h, lost_to + 2h]` · 捡到时间落在丢失时间段内（前后放宽 2 小时） | Hard filter · 硬过滤 |
| Location · 位置 | Score: same anchor 1.0 · same floor 0.8 · same building other floor 0.6 · adjacent building 0.3 · other 0 · 同锚点 1.0、同楼层 0.8、同楼不同层 0.6、相邻楼栋 0.3、其他 0 | Ranking · 排序 |
| Private traits · 私密特征 | Claim-check rule, §7.2 · 认领验证规则，见 §7.2 | Gate, not ranking · 门槛，不参与排序 |

- If a Lost Report lists several possible areas, use the **highest** location score.
  Lost Report 选了多个可能区域时，取**最高**的位置分。
- "Adjacent buildings" is a hand-maintained list per building. **[TBC]**
  "相邻楼栋"由团队按楼栋手动维护。**[TBC]**
- Owner is notified only when private traits pass the gate. Candidates are ranked by location score, then by most recent `found_at`.
  只有私密特征过了门槛才通知失主；候选按位置分排序，再按捡到时间从新到旧。

```text
on publish(found):
  for lost in activeLostReports where lost.category == found.category
                                and found.foundAt in [lost.from - 2h, lost.to + 2h]:
      if pairAlreadyEvaluated(lost.owner, found): continue
      result = claimCheck(lost.private, found.private)        // §7.2
      markPairEvaluated(lost.owner, found, result)
      if result == PASS:
          issueClaim(lost.owner, found)                        // §7.4
          notify(lost.owner, "possible match", rank = locationScore(lost.areas, found.location))
```

---

## 7. Verification logic · 认领验证逻辑

### 7.1 Principle · 原则

**EN** — The in-app check is a **speed bump, not the final defence**. It filters out casual false claims and tells the real owner where to go. The final check is the desk staff matching student ID (and, if needed, unlocking a device). This matches what AUSA already asks for: a description, where it was lost, and proof of ownership if requested.

**中文** —— App 内验证是**减速带，不是最终防线**。它筛掉随手冒领，并告诉真失主去哪里；最终核验是前台核对学生证（必要时解锁设备）。这与 AUSA 现在的要求一致：描述物品、说明在哪丢的、必要时证明所有权。

Two entry points, one form: an automatic match (from a Lost Report) and a manual "This is mine" (filling the private fields on the spot = creating a Lost Report).

两个入口，同一张表：自动匹配（来自 Lost Report）和手动点"这是我的"（当场填私密字段 = 现填一张 Lost Report）。

### 7.2 The 2-of-3 rule · 三项对两项

| Field · 字段 | Finder input · 捡到的人填 | Owner input · 失主填 | Counts as match when · 判定为对 |
| --- | --- | --- | --- |
| Main colour · 主颜色 | 1 of 12 colours (+ not sure) · 12 色选 1（可选不确定） | 1 of 12 colours (+ not sure) · 同左 | Same colour or same colour family (e.g. navy ↔ blue) · 同色或同色系（如藏青↔蓝） |
| Brand / model · 品牌/型号 | Category-specific list + Other + not sure · 按类别的列表 + 其他 + 不确定 | Same list · 同左 | Exact option match · 选项完全一致 |
| Feature tags · 特征标签 | Up to 3 from category list (sticker, keyring, scratch, contents…) · 从类别列表选最多 3 个（贴纸、挂件、划痕、内含物品…） | Up to 3 · 最多 3 个 | At least 1 overlap · 至少 1 个重合 |

**Comparable fields / 可比字段**
- A field the **finder** marked "not sure" is excluded.
  捡到的人选了"不确定"的字段不参与比对。
- A field the **owner** marked "not sure" counts as **not matched** (otherwise "not sure" everywhere would be a free pass).
  失主选"不确定"的字段算**不对**（否则全选不确定就能白拿）。

**Pass threshold / 通过门槛**

| Comparable fields · 可比字段数 | Needed to pass · 通过需要 |
| --- | --- |
| 3 | 2 matched · 对 2 项 |
| 2 | 2 matched · 两项都对 |
| ≤1 | Cannot verify in app → "Go to the desk with your student ID" · 无法 App 内验证 → "带学生证去前台" |

A finder must leave at least 2 comparable fields when posting; the form will not submit with only one. 捡到的人发布时至少要留 2 个可比字段，否则无法提交。

```text
claimCheck(owner, finder):
  comparable = [f for f in [colour, brand, tags] if finder[f] != NOT_SURE]
  if len(comparable) <= 1: return NEEDS_DESK
  matched = 0
  for f in comparable:
      if owner[f] == NOT_SURE: continue
      if f == colour and sameFamily(owner.colour, finder.colour): matched += 1
      if f == brand  and owner.brand == finder.brand:             matched += 1
      if f == tags   and overlap(owner.tags, finder.tags) >= 1:   matched += 1
  return PASS if matched >= 2 else FAIL
```

### 7.3 Anti-guessing limits · 防猜规则

| Rule · 规则 | Value · 数值 |
| --- | --- |
| Attempts per (account, item) pair, across both entry points · 每个（账号，物品）组合的机会，两个入口共用 | 1 |
| Claim checks per account per 24 h · 每账号 24 小时内认领次数 | 3 **[TBC]** |
| Failed checks in 7 days before claiming is paused for 7 days · 7 天内失败多少次后暂停认领 7 天 | 5 **[TBC]** |
| Max feature tags per answer · 每次最多选特征标签 | 3 |
| Options come from the full list, never a short multiple choice · 选项来自完整列表，而不是四选一 | Always · 始终 |

**On failure / 失败时**: never say which field was wrong. Show: "We couldn't confirm this online. If it's yours, take your student ID to the pickup point and describe it in person." 不提示哪一项错，只显示："我们无法在线确认。如果是你的，请带学生证到领取点当面描述。"

### 7.4 After passing · 通过之后

The owner sees: real photo · pickup point + opening hours + "Navigate here" (Sprint 2 intention navigation) · 6-character claim code · "Bring your student ID" · a summary of their verified description to show staff.

失主可见：真实照片 · 领取点 + 开放时间 + "导航过去"（Sprint 2 意图导航）· 6 位领取码 · "请带学生证" · 可直接给前台看的已验证描述摘要。

- The claim code stays valid until the Found Item closes. 领取码在 Found Item 关闭前一直有效。
- Each verified owner gets their own code. 每位通过验证的失主有自己的码。

### 7.5 Edge cases · 边界情况

| Case · 情况 | Handling · 处理 |
| --- | --- |
| Two people both pass for one item · 两人都通过同一件物品 | Item marked **Contested**. Both get codes, both are told "More than one person verified; staff will ask for extra proof." Finder is not involved. · 物品标为**有争议**，两人都拿到码，并被告知"不止一人通过验证，前台会要求额外证明"。不牵涉捡到的人。 |
| Owner edits a Lost Report to fish for answers · 失主改 Lost Report 试答案 | Private traits are locked after posting. A new report never re-tests an already-evaluated (account, item) pair. · 私密特征发布后锁定；新报告也不会重新比对已评估过的（账号，物品）组合。 |
| Finder posts, then the owner happens to pick it up at the desk directly · 发帖后失主直接在前台领走 | Not detectable without a staff view; ends at expiry. · 没有工作人员端时无法感知，到期结束。 |
| Item with a name on it (student ID, named notebook) · 带名字的物品 | Treated as an ID item in Sprint 2 (no photo, official desk only). Direct "notify the named person" is a later feature. · Sprint 2 按证件处理（不拍照，只能交官方前台）；"直接通知本人"以后再做。 |
| Desk says the item isn't there · 前台说没有这件 | Owner can report "Desk doesn't have it" (preset reason). 2 such reports → post hidden pending review. · 失主可用预设原因"前台说没有"举报；累计 2 次 → 帖子先隐藏待审。 |
| Finder posts fake items · 捡到的人发假帖 | Same report path; posting itself earns no reward (§9), so there is nothing to farm. · 同样的举报路径；单纯发帖没有任何奖励（§9），没东西可刷。 |

---

## 8. Lifecycle & rules · 生命周期与规则

### 8.1 Found Item states · 捡到登记的状态

```mermaid
stateDiagram-v2
    [*] --> Active: publish / 发布
    Active --> Claimed: owner passes check / 失主通过验证
    Active --> Contested: 2+ owners pass / 两人以上通过
    Claimed --> Contested: another owner passes / 又有人通过
    Claimed --> Returned: owner taps "Got it back" / 失主点"已领回"
    Contested --> Returned: an owner taps "Got it back" / 某位失主点"已领回"
    Claimed --> ReturnedUnconfirmed: 7 days, no confirmation / 7 天未确认
    Active --> Transferred: expiry / 到期
    Active --> Hidden: 2 reports / 2 次举报
    Hidden --> Active: review OK / 审核通过
    Hidden --> Removed: review fails / 审核不通过
    Returned --> [*]
    ReturnedUnconfirmed --> [*]
    Transferred --> [*]
    Removed --> [*]
```

### 8.2 Lost Report states · 丢失登记的状态

`Active → Matched → Resolved` · `Active → Expired → (Renew) → Active`

`活跃 → 已匹配 → 已解决` · `活跃 → 已过期 →（续期）→ 活跃`

### 8.3 Expiry · 过期期限

| Record · 记录 | Period · 期限 | After expiry · 到期后 |
| --- | --- | --- |
| Found Item — general · 普通 | 14 days · 14 天 | `Transferred`: "Probably moved to AUSA Reception" + link to AUSA Lost Property · "可能已转到 AUSA 主前台" + 官方链接 |
| Found Item — valuable / ID · 贵重 / 证件 | 30 days · 30 天 | Same · 同上 |
| Lost Report | 30 days, renewable once with one tap · 30 天，可一键续期一次 | Closed · 关闭 |

**EN** — New Zealand law sets no fixed holding period for found property; Police aim to finish owner inquiries within about one month. These periods are recommendations to align with AUSA's real process after the interview. **[TBC]**

**中文** —— 新西兰法律没有规定失物的保管期限；警方查找失主的目标时长约一个月。以上天数是建议值，访谈 AUSA 后与其实际流程对齐。**[TBC]**

### 8.4 Login & privacy · 登录与隐私

| Action · 操作 | Login · 登录 |
| --- | --- |
| Browse map, pickup points, public cards · 浏览地图、领取点、公开卡片 | No · 否 |
| Post Found Item / Lost Report, claim, receive notifications · 发帖、认领、收通知 | Yes · 是 |

- Real photos are visible only to the poster and verified owners; deleted 30 days after the post closes. **[TBC]**
  真实照片只对发布者和通过验证的失主可见；帖子关闭 30 天后删除。**[TBC]**
- No personal contact details are ever exchanged between finder and owner; all handover goes through the desk.
  捡到的人和失主之间永不交换个人联系方式，交接全部经过前台。
- ID-type items are never photographed.
  证件类物品永不拍照。

---

## 9. Game mechanics · 玩法机制

**Design rule: rewards come only from a confirmed reunion, never from posting.** This keeps the incentive pointed at the real outcome and leaves nothing to farm with fake posts. Lost & Found does **not** affect floor completeness or the building kiwi's pose; those stay about facility information.

**设计原则：奖励只来自确认的团聚，从不来自发帖。** 这样激励始终指向真实结果，假帖也无利可图。失物招领**不影响**楼层完整度和楼栋 kiwi 的姿态，那些仍只代表设施信息。

### M1. Reunion echo · 团聚回响
**EN** — When an item is `Returned`, the finder gets an echo card: a short kiwi animation (a kiwi carrying the item home) plus the owner's optional preset thank-you ("Thank you so much!", "You saved my exam week!", "Kia ora, legend!"). No free text.
**中文** —— 物品变为"已归还"时，捡到的人收到一张 echo 卡片：一段 kiwi 小动画（kiwi 把东西送回家）+ 失主可选的预设感谢（"太感谢了！""你救了我的考试周！""Kia ora，大好人！"）。不开放自由文本。

### M2. Keeper Kiwi at pickup points · 领取点的守门 kiwi
**EN** — Pickup points use a special kiwi with a lantern prop. **Awake** when the desk is open, **asleep** when closed, so status reads at a glance. A small badge shows how many items are currently waiting there.
**中文** —— 领取点用一只提着灯笼的特殊 kiwi。前台开着时 kiwi **醒着**，关门时 kiwi **睡着**，一眼就能看出状态。旁边的小角标显示当前有多少件东西在等主人。

### M3. Kindness record & titles · 善意记录与称号
**EN** — Me page shows "Reunions: N" with a timeline. Titles unlock on confirmed reunions: 1 → *Helper Kiwi*, 3 → *Trusty Kiwi*, 10 → *Campus Guardian*. **[TBC names]** Unconfirmed returns don't count.
**中文** —— Me 页显示"团聚次数：N"和时间线。称号按确认的团聚解锁：1 次 → *Helper Kiwi*，3 次 → *Trusty Kiwi*，10 次 → *Campus Guardian*。**[名称 TBC]** 未确认的归还不计入。

### M4. Collective counter · 集体进度
**EN** — Lost & Found home shows "Items reunited on campus this week: N". On the Lost & Found layer only, each building shows its reunion count. This links to the existing "collective progress" idea without touching facility completeness.
**中文** —— 失物 tab 首页显示"本周校园团聚：N 件"；仅在失物图层上，每栋楼显示它的团聚数。呼应已有的"集体进度"想法，但不影响设施完整度。

### M5. "Keep an eye out" nudge · "帮忙留意一下"提示
**EN** — When a user opens a building or floor that has an active Lost Report, a gentle card appears: "Someone lost earbuds on this floor today — keep an eye out?" Only category + floor, never private traits. Max one nudge per user per day. This is the demand-triggered gap pattern applied to lost items, and it turns ordinary Orion users into potential finders.
**中文** —— 用户打开某栋楼或某层，而那里有活跃的 Lost Report 时，弹出一张温和的卡片："今天有人在这层丢了耳机，帮忙留意一下？" 只显示类别和楼层，绝不显示私密特征；每人每天最多一次。这是把"需求触发的信息缺口"用在失物上，让普通 Orion 用户变成潜在的捡到者。

### M6. Pay it forward · 传递善意
**EN** — After an owner confirms "Got it back", offer one optional micro-mission: "Help the next person — confirm a facility near you." It routes into the Sprint 1 Contribute flow and turns a grateful owner into a contributor.
**中文** —— 失主确认"已领回"后，提供一个可选的微任务："帮帮下一个人 —— 确认一下你附近的一个设施。" 引导进入 Sprint 1 的 Contribute 流程，让心怀感激的失主变成贡献者。

### M7. Intention navigation hook · 接入意图导航
**EN** — "I lost something" and "I found something" become intents in Sprint 2 navigation. "I found something" routes to the nearest open pickup point; "I lost something" opens the Lost Report flow and then routes to the matched desk.
**中文** —— "我丢了东西"和"我捡到了东西"作为 Sprint 2 意图导航的两个意图。"我捡到了东西"导航到最近且开着的领取点；"我丢了东西"先打开丢失登记，匹配后再导航到对应前台。

| Mechanic · 机制 | Rewards · 奖励对象 | Trigger · 触发 | Sprint 2? |
| --- | --- | --- | --- |
| M1 Reunion echo · 团聚回响 | Finder · 捡到的人 | Returned · 已归还 | Yes · 做 |
| M2 Keeper Kiwi · 守门 kiwi | Everyone · 所有人 | Desk hours · 开放时间 | Yes · 做 |
| M3 Titles · 称号 | Finder · 捡到的人 | Confirmed reunions · 确认团聚 | Yes · 做 |
| M4 Collective counter · 集体进度 | Community · 集体 | Returned · 已归还 | Yes · 做 |
| M5 Keep an eye out · 帮忙留意 | Potential finders · 潜在捡到者 | Active Lost Report nearby · 附近有活跃丢失登记 | Optional · 可选 **[TBC]** |
| M6 Pay it forward · 传递善意 | Owner → contributor · 失主 → 贡献者 | Returned · 已归还 | Yes · 做 |
| M7 Intention navigation · 意图导航 | Both · 双方 | Intent selected · 选择意图 | Yes · 做 |

---

## 10. Screens & entry points · 界面与入口

Lost & Found is the **4th bottom tab**: Explore / Contribute / Lost & Found / Me. **[TBC]** Prototype continues the current Google Maps–style look in Figma Make.

失物是**底部第 4 个 tab**：Explore / Contribute / Lost & Found / Me。**[TBC]** 原型在 Figma Make 中延续现有 Google Maps 风格。

| # | Screen · 屏幕 | Key content · 关键内容 |
| --- | --- | --- |
| 1 | Lost & Found home · 失物首页 | Map/list toggle, Keeper Kiwi pickup points, Found Item kiwi pins, category chips, weekly reunion counter, "I found something" / "I lost something" buttons · 地图/列表切换、守门 kiwi 领取点、Found Item 的 kiwi 图钉、类别标签、本周团聚数、"我捡到了"/"我丢了"按钮 |
| 2 | Public card · 公开卡片 | Category illustration, location, time, status, "This is mine" · 类别插画、位置、时间、状态、"这是我的" |
| 3 | Post Found Item · 发布捡到登记 | 4 tap steps (photo → location → traits → pickup point) · 4 步点选 |
| 4 | Post Lost Report · 发布丢失登记 | Category → possible areas → time window → traits · 类别 → 可能区域 → 时间段 → 特征 |
| 5 | Claim check · 认领验证 | Shares the trait component with #4; pass and fail states · 与第 4 屏共用特征组件；通过态与失败态 |
| 6 | Claim details · 领取详情 | Real photo, pickup point + hours + navigate, claim code, "bring student ID", "Got it back" · 真实照片、领取点+时间+导航、领取码、"带学生证"、"已领回" |
| 7 | Reunion echo · 团聚回响 | Kiwi animation, preset thank-you, title progress · kiwi 动画、预设感谢、称号进度 |

**Other entry points / 其他入口**
- Contribute sheet: suggestion card "Found something? Help it get home in 30 seconds." → screen 3.
  Contribute 面板：建议卡片"捡到东西了？30 秒帮它回家" → 第 3 屏。
- Me page: "My lost & found" list with status; reunion count and titles.
  Me 页："我的失物"列表及状态；团聚次数和称号。
- Intention navigation: "I lost / found something" (M7).
  意图导航："我丢了 / 捡到了东西"（M7）。

---

## 11. Scope by sprint · 分阶段范围

| Capability · 能力 | Sprint 1 (by 11 Dec) | Sprint 2 | Later / pitch · 之后 / pitch |
| --- | --- | --- | --- |
| AUSA interview + class survey · AUSA 访谈 + 班级问卷 | Do (offline) · 做（线下） | — | — |
| Pickup points on map · 领取点上地图 | Optional, as a facility type · 可选，作为设施类型 | Do, with hours · 做，含开放时间 | — |
| Post Found Item / Lost Report · 发帖 | — | Do · 做 | — |
| Matching + claim check + claim code · 匹配 + 验证 + 领取码 | — | Do · 做 | Image-similarity assist · 图像相似度辅助 |
| Game mechanics M1–M4, M6, M7 · 玩法 | — | Do · 做 | M5 if not in S2 · M5 若 S2 未做 |
| Desk confirms receipt / return / transfer · 前台确认 | — | Simple confirm page if AUSA cooperates; otherwise one pitch screen · AUSA 配合就做最简确认页，否则 pitch 画一屏 | Full staff view, system integration · 完整工作人员端、系统对接 |
| Notifications · 通知 | — | In-app · 站内 | Push, email · 推送、邮件 |
| Items with names · 带名字的物品 | — | As ID items · 按证件处理 | Notify named person · 直接通知本人 |
| Possible areas · 可能区域 | — | Pre-fill from "Recently visited" · 从"最近去过"预填 | Replay today's route · 回溯当天路线 |

**Success metrics / 成功指标** (Sprint 2 demo + pilot)
- Median time to post a Found Item ≤ 30 s. 发布捡到登记的中位时长 ≤ 30 秒。
- % of Found Items that reach `Returned`. 最终"已归还"的 Found Item 比例。
- Median time from Lost Report to reunion. 从丢失登记到团聚的中位时长。
- Claim-check pass rate and failed-claim rate (watch for abuse). 认领验证通过率与失败率（监控滥用）。
- Reports per item ("desk doesn't have it"). 每件物品的举报数。

---

## 12. Competitors, value & risks · 竞品、价值与风险

**Verdict / 结论:** worth building **as a feature inside Orion, not as a standalone product**. It is a pitch highlight, not the core. The biggest risk is not low usage but **where the items come from**.

值得做，但**作为 Orion 里的功能，而不是独立产品**。它是 pitch 的亮点，不是核心。最大风险不是用得少，而是**东西从哪里来**。

### 12.1 What exists · 现有方案

| Type · 类型 | Examples · 代表 | Does · 做到了 | Missing · 缺少 |
| --- | --- | --- | --- |
| Institutional lost-property software (B2B) · 机构失物管理系统 | NotLost, Chargerback, Crowdfind (used by Univ. of Nebraska–Lincoln) | Photo recognition, auto-matching, campus-wide online catalogue · 拍照识别、自动匹配、全校在线目录 | Built for staff; student side is a web form; no map, no finder role · 面向工作人员；学生端只是网页表单；没有地图和捡到的人这个角色 |
| Generic peer-to-peer map apps · 通用点对点地图 App | Lost Map | Lost/found items on a map · 失物上地图 | Almost no users; no official backing · 几乎没人用；没有官方背书 |
| University lost-property maps · 学校失物点地图 | Duke (33 locations) | Where to look · 告诉你去哪找 | Static; doesn't show what each point holds · 静态，看不到各点收到了什么 |
| Student / hackathon projects · 学生项目 | UCSC, UC Irvine | Map pins for lost items · 地图标记失物 | No official partner; stop when authors graduate · 没有官方合作；作者毕业就停 |

### 12.2 Why none has succeeded · 为什么一直没做成

| EN | 中文 |
| --- | --- |
| **Low frequency** — one or two losses a semester; nobody keeps an app for that. | **频率低** —— 一学期丢一两次，没人为此专门装 App。 |
| **Cold start** — both sides must be on one platform to match. | **冷启动** —— 两边都得在同一个平台上才能匹配。 |
| **Split needs** — B2B tools are paid for by institutions and ignore student UX; student projects lack official trust. | **需求割裂** —— B2B 由机构付费，不在乎学生体验；学生项目缺少官方信任。 |
| **Valuables already covered** — Find My / AirTag handle phones and earbuds. | **贵重物品已有替代** —— Find My / AirTag 管住了手机和耳机。 |
| **No maintenance** — student projects die at graduation (inference). | **无人维护** —— 学生项目毕业即停（推断）。 |

### 12.3 Why it works inside Orion · 为什么在 Orion 里成立

- Low frequency doesn't kill a **feature**: students already open Orion for facilities. 低频对**功能**不致命：学生本来就会为查设施打开 Orion。
- Acquisition at the moment of need: lose something → find Orion → stay for facilities. 在最着急的时刻拉新：丢东西 → 发现 Orion → 留下来查设施。
- Official desks give trust; the desk does the final check. 官方前台带来信任；最终核验在前台。
- Fits the kind-campus theme and the contribution loop. 契合善意校园主题与贡献闭环。

### 12.4 The real risk: where do items come from? · 真正的风险：东西从哪来？

**EN** — The design depends on finders posting voluntarily, which is the "depends on users actively submitting" pattern the team wanted to avoid. If a finder doesn't use Orion and just hands the item in, the app shows nothing, and an owner who checks sees an empty map. Three layers answer this:

1. **Useful with zero posts:** all desks, hours and the "items move to AUSA" note on one map already save trips.
2. **Finder posts are a bonus:** they let owners know sooner; without them, layer 1 still works.
3. **Long term, desks log items:** AUSA logs on receipt and finder posts become a supplement. NotLost-style tools solve the staff side; Orion solves the student side. They integrate rather than compete.

Judges will almost certainly ask "who posts?". Answer with these three layers.

**中文** —— 现在的设计依赖捡到的人主动发帖，这正是团队之前想避开的"依赖用户主动提交"。捡到的人没用 Orion、直接交给前台，App 里就没有记录，失主来查只会看到一片空白。三层应对：

1. **零发帖时也有用：** 所有前台、开放时间和"东西会转到 AUSA"的说明放在一张地图上，本身就能省掉来回跑。
2. **捡到的人发帖是加分项：** 让失主更早知道；没有它，第 1 层照样成立。
3. **长期由前台录入：** AUSA 收件时顺手录入，捡到的人发帖只作补充。NotLost 这类工具解决工作人员一侧，Orion 解决学生一侧，两者对接而非竞争。

评委几乎一定会问"谁来发帖？"，用这三层回答。

### 12.5 When not to build · 什么情况下不该做

- Sprint 1's facility loop isn't stable yet — Lost & Found must not take people from the core. Sprint 1 的设施闭环还没跑稳 —— 失物招领不能抢主线人手。
- AUSA receives very few items a week or won't cooperate → keep it as a pitch "future direction". AUSA 每周收件很少或不愿配合 → 只放进 pitch 当"未来方向"。

---

## 13. Open decisions · 待确认的决定

- [ ] Primary persona is the finder (Ethan) · 主 persona 是捡到的人（Ethan）
- [ ] Structured 2-of-3 verification instead of finder-written questions · 结构化三项对两项验证，而不是捡到的人自己出题
- [ ] Items always go to an official desk; finders never keep them · 物品一律交官方前台，不允许自己保管
- [ ] ID-type items are never photographed · 证件类不拍照
- [ ] Public cards show no photo at all · 公开卡片不放任何照片
- [ ] Expiry 14 / 30 / 30 days · 过期 14 / 30 / 30 天
- [ ] Lost & Found is the 4th bottom tab · 失物是底部第 4 个 tab
- [ ] Anti-guessing numbers (3 per 24 h; 5 fails → 7-day pause) · 防猜数值（24 小时 3 次；失败 5 次暂停 7 天）
- [ ] Title names and thresholds (1 / 3 / 10) · 称号名称与门槛（1 / 3 / 10）
- [ ] Whether M5 "Keep an eye out" ships in Sprint 2 · M5"帮忙留意"是否在 Sprint 2 做

**Offline tasks during Sprint 1 / Sprint 1 期间的线下任务**
- [ ] Interview AUSA Reception: holding periods per item type; how often faculty desks transfer to AUSA; how they verify owners today; weekly volume and top categories; willingness to use a simple staff confirm page.
  访谈 AUSA 前台：各类物品保管多久；学院前台多久转一次到 AUSA；现在怎么核验失主；每周收件量和最常见类别；是否愿意用一个简单的工作人员确认页。
- [ ] Class survey: lost anything last semester? How did you get it back? How long did it take?
  班级问卷：上学期丢过东西吗？怎么找回的？花了多久？
- [ ] Decide from the numbers whether Sprint 2 builds the full loop or only the pickup-point layer plus a pitch demo.
  根据数据决定 Sprint 2 做完整闭环，还是只做领取点图层加 pitch 展示。

---

## 14. Sources · 参考来源

- AUSA Lost Property: https://ausa.org.nz/find-support/lostproperty
- AUSA — how to retrieve lost items: https://ausa.org.nz/quicklinks/lost-property/
- NZ Herald — Police target about one month for owner inquiries on handed-in cash: https://nzherald.co.nz/hawkes-bay-today/news/the-honesty-policy-what-happens-when-lost-cash-is-handed-into-police/FEFHNPTOYJFM5BEYHAGLAYL5MM
- Univ. of Nebraska–Lincoln adopts Crowdfind: https://news.unl.edu/article/university-police-launch-new-lost-and-found-system
- NotLost product overview (G2): https://www.g2.com/products/notlost/reviews
- Lost Map (App Store): https://apps.apple.com/bs/app/lost-map/id6744515001
- Duke lost & found location map: https://today.duke.edu/2023/11/lost-something-heres-map-find-it-campus
- UCSC "Lost and Slugged": https://devpost.com/software/lost-and-slugged
- UC Irvine GIS lost & found concept: https://community.esri.com/t5/esri-young-professionals-network-blog/from-missing-beats-to-mapping-streets-my-gis/ba-p/1339907
