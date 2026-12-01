# Sprint 2 personas for issue #84 / Sprint 2 用户画像（#84 方向）

2 December 2026 · @77

[English](#english) · [中文](#中文)

## English

This document supports the Sprint 2 main journey: outdoor map → building → 3D floor → card, including contribution and echo. These personas are scenario-based assumptions, not research findings, and need interview or survey validation. People are fictional representatives of user groups.

Relationship to the broad Week 1 personas: [to align after those personas are supplied]. See the companion [user journey](2026-12-02-sprint-2-user-journey.md). Proposed interactions remain subject to team agreement.

### Persona 1: regular student rushing to class (primary user)

| Item | Description |
| --- | --- |
| Representative | Xiao Lin, a second-year undergraduate moving between three buildings each day |
| Context | Ten minutes between classes to get water, heat food or find a study seat |
| Goal | Find a facility that is usable now and get there quickly |
| Biggest concern | Arriving to find the facility broken or missing, wasting a trip |
| Journey behaviour | Selects a building quickly in steps 1–2; often wants to skip 3D and open a facility card directly; focuses on state and last updated |
| Willingness to contribute | Yes, if it takes one tap without sign-in, such as “Still right” or “It changed” |
| Motivation | A small action when noticing a problem can spare the next student a wasted trip |
| Design requirements | State readable at a glance; Unknown explicitly labelled; mascot never interrupts wayfinding; contribution one step away on the card |
| Success measure | Only a few taps from opening the map to reading a state; no more than two taps to confirm a state |

### Persona 2: building regular (verifier and contributor)

| Item | Description |
| --- | --- |
| Representative | Xiao Chen, a postgraduate who spends most days in one building and passes the same facilities |
| Core behaviour | Checks first, then contributes: checks usability before visiting and updates differences on site. Viewing and contributing are consecutive parts of one visit, not separate tasks |
| Context | Checks whether a microwave or study room's recorded state is still right; corrects it on arrival if not |
| Goal | Confirm usability now, then share what was actually observed |
| Biggest concerns | Stale information and wasted trips; sign-in or typing for a confirmation; nobody seeing an update; comparison or ranking |
| Journey behaviour | Often opens a floor or facility directly, rarely the outdoor map; reads state and time; taps “Still right” or “It changed” and chooses a state; adds missing facilities when needed (sign-in in this draft) |
| Frequency | High: repeatedly checks the same facilities; useful for examining return visits |
| Motivation | Relies on the same information personally and wants visible evidence that contributions helped |
| Design requirements | State and time first; “Still right / It changed” next to state, on the same screen; no sign-in for confirmation; truthful echo hidden at zero; undo; no points or ranking |
| Success measure | Viewing plus confirmation within two taps; real echo a few days later; prompts are not disabled because they interrupt |

### How the two personas use the journey

| Steps | Xiao Lin (rushing) | Xiao Chen (verifier and contributor) |
| --- | --- | --- |
| 1–2 Outdoor map and building | Selects quickly, recognising the building by its prop | Rarely used; often returns to the last building |
| 3–4 3D floor and switching | Often wants to skip | Often used to check facilities on a floor |
| 5–6 Facility and card | Core steps: reads state and last updated | Checks familiar facilities daily and confirms on the same screen |
| 7–13 Contribution and echo | Occasional quick confirmation | Frequent confirmation, full updates, additions and echo |

### Design decisions arising from these personas

- Cards are central: state and last updated first, other details under “More”.
- Put “Still right / It changed” next to state so checking and confirmation share a screen.
- Building props identify buildings; poses express information progress.
- Remember the last floor when returning to a building.
- Ask mascot questions only after closing a card or leaving a floor, at most once per visit.
- Echo counts only demonstrable help; no points, levels or ranking.
- Quick confirmation needs no sign-in; additions and gap answers require sign-in in the supplied draft.

### To validate

- [ ] Interview five students: when did they last waste a trip looking for a campus facility, and what did they do?
- [ ] Would they update information to help someone else? Under what conditions would or would they not?
- [ ] Would “3 people were looking for this; now they can find it” encourage another contribution?
- [ ] Would they sign in to add a facility?
- [ ] Should later personas include new students focused on wayfinding and students with accessibility needs? Involve actual users.

## 中文

配套资料见[用户旅程](2026-12-02-sprint-2-user-journey.md)。提议的交互仍需团队确认。

这份文档只服务 Sprint 2 的主旅程：室外地图 → 建筑 → 3D 楼层 → 卡片，以及旅程里的贡献和回声。画像是基于场景的假设，不是调研结论，要用访谈或问卷验证。人物为虚构，只用来代表一类人。

与第 1 周的宏观画像的关系：\[待补，贴第 1 周画像后对齐\]

### 画像 1：赶课的常规学生（主要使用者）

| 项目 | 内容 |
| --- | --- |
| 代表人物 | 小林，本科二年级，每天在 3 栋楼之间赶课 |
| 场景 | 两节课之间只有 10 分钟，想接水、热饭或找一个能坐的自习位 |
| 目标 | 最快找到一个现在能用的设施，并走过去 |
| 最怕 | 走到才发现设施坏了或根本不存在，白跑一趟 |
| 在旅程中怎么用 | 步骤 1–2 很快选楼；常想跳过 3D 楼层，直接看设施卡片；重点看“状态”和“最后更新” |
| 会不会贡献 | 会，前提是一步点完、不用登录，比如卡片上点“还对”或“变了” |
| 贡献的动机 | 顺手，看到问题时举手之劳；知道自己的一点反馈能让下一个人少白跑 |
| 对设计的要求 | 状态一眼看懂；未知就写“未知”；吉祥物不打断找路；贡献入口在卡片上一步可达 |
| 怎么算做对了 | 从打开地图到看到设施状态不超过几次点击；确认一次状态不超过 2 次点击 |

### 画像 2：熟悉楼的老手（核实者兼贡献者）

| 项目 | 内容 |
| --- | --- |
| 代表人物 | 小陈，研究生，常年待在同一栋楼，几乎每天路过同样的几个设施 |
| 核心行为 | “先查后补”：每次去用设施前先打开确认现在能不能用，发现和实际不一样就顺手更新。查看和贡献是同一次使用里连着发生的两步，不是两个独立任务 |
| 场景 | 要用微波炉或自习室之前，先看地图上的状态是否还对；到了发现不一样，就当场改 |
| 目标 | 先确认设施此刻可用，再把自己看到的真实情况告诉别人 |
| 最怕 | 地图上的状态过期、白跑；确认一个状态还要登录、填很多字；提交后没人看到；被比较或排名 |
| 在旅程中怎么用 | 常直接进到楼层或设施，较少用室外地图；看卡片上的状态和最后更新；状态还对就点“还对”，不对就点“变了”选新状态；楼里缺设施才新增（需要登录） |
| 使用频率 | 高，同样的设施会反复查看，是最能检验“回头率”的用户 |
| 贡献的动机 | 自己每天也靠这份信息，所以愿意维护；想看到“我的信息真的帮到了人” |
| 对设计的要求 | 状态和最后更新放最前，“还对 / 变了”紧贴状态，查看和确认在同一屏完成；确认状态不需要登录；回声必须真实，数字为 0 不显示；可撤销；不做积分和排名 |
| 怎么算做对了 | 一次使用里查看加确认不超过 2 次点击；几天后收到真实的回声；没有因为被打扰而关掉提示 |

### 两个画像在旅程中的分工

| 旅程步骤 | 小林（赶课） | 小陈（核实者兼贡献者） |
| --- | --- | --- |
| 1–2 室外地图、选楼 | 快速选楼，靠道具认楼 | 很少用，常直接回到上次的楼 |
| 3–4 3D 楼层、切换 | 常跳过 | 常用，核对本层设施的状态 |
| 5–6 点设施、看卡片 | 核心步骤，看状态和更新时间 | 每天查看熟悉的设施，同一屏就确认 |
| 7–13 贡献与回声 | 偶尔的轻量确认：“还对”“变了” | 经常确认，也会完整更新、新增设施、看回声 |

### 这两个画像带来的设计决定

- 卡片是核心：状态和最后更新放在最前，其余放在“更多”里。
- “还对 / 变了”紧贴状态，让查看和确认在同一屏完成，对应小陈的“先查后补”。
- 建筑名牌要让人一眼认出是哪栋楼，所以用吉祥物手里的道具区分建筑，用姿势表示信息完整度。
- 返回同一栋楼时记住上次看的楼层，减少老用户的重复点击。
- 吉祥物的提问不在找路时出现，只在关闭卡片或离开楼层后出现，每次最多一次。
- 回声只统计能证明的帮助，不做积分、等级、排名。
- 轻量确认不需要登录，新增设施和回答缺口才需要登录。

### 待验证

- [ ] 访谈 5 位同学：上一次在校园里找设施白跑是什么时候，当时怎么解决？
- [ ] 你会不会为了帮别人而更新信息？什么情况下会，什么情况下不会？
- [ ] 看到“有 3 人在找这个，现在他们能找到了”，会不会更愿意再贡献？
- [ ] 愿不愿意为了新增一个设施登录？
- [ ] 是否需要后续补充：新生画像（以找路为主）和有无障碍需求的同学（需要真实用户参与）。
