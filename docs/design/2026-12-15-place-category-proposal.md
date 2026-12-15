# Place Category Proposal / 地点分类提案

**Status / 状态:** Revised draft for team review; not an approved specification. / 修订评审草稿，尚未批准。

**Date / 日期:** 16 December 2026 / 2026 年 12 月 16 日

**Related issues / 关联任务:** [#300](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/300), #301, #302, #304, #307

## Decision summary / 决策摘要

**For agreement now:** seven browse groups, the source-backed first-release subtypes in the table below, exclusions and category-level state/seat eligibility. **For later:** retain the detailed subtype catalogue without promising data, filters or icons. The optional study shortcut is tracked separately in [#346](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/346), proposed P1 after Sprint 2 P0; priority and release remain a team decision.

**本次确认：**七个查找大类、下表有来源依据的首版子类、排除规则及类别层面状态座位资格。**后续保留：**细致子类目录，不承诺已有数据、筛选或图标。可选学习入口单独跟踪于 [#346](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/346)，建议 P1、排在 Sprint 2 P0 之后，优先级与版本待团队确认。

**Study default:** native `Study spaces` establishes designated study use; no new manual verification gate for every such record. Apply privacy, publication, access and protected-purpose exclusions, and hold known specific-purpose conflicts (including the reviewed lobby cases) for review. Moving another source type into Study space requires a recorded purpose check. This matches the designated-use basis of [Open study space](../../GLOSSARY.md) without weakening protected-space exclusions.

**学习默认规则：**原生 `Study spaces` 作为指定学习用途依据，不要求每条重新人工核验；仍执行隐私、发布、访问及受保护用途排除，已知具体用途冲突（含评审指出的 lobby）单列待查。其他类型转入学习空间须记录用途核查。不放宽受保护空间排除。

### First-release reverse mapping and protected-purpose exceptions / 首版反向对应表及受保护用途例外

All rows require section 6 discovery gates. **Conditional state** means only an established public-facing destination with known access conditions; it is not enabled merely by group membership. **Study seats** means category eligibility, with Open/Closed/Unknown and freshness decided by #304. No row asserts live availability.

各行均执行第 6 节查找门槛。**条件状态**仅指用途及访问条件明确的公共目的地，不能仅凭分组启用。**学习座位**仅指类别资格，开放、关闭、未知及有效期由 #304 决定。表格不表示实时可用。

| Group / 大类 | First-release subtype / 首版子类 | Source types / 来源类型 | State? / 状态？ | Seats? / 座位？ |
| --- | --- | --- | --- | --- |
| Learning spaces / 学习与教学 | Study space / 学习空间 | Study spaces; checked corrections from other types / 其他类型需核实修正 | Yes / 可 | Study seats / 学习座位 |
| Learning spaces / 学习与教学 | Library / 图书馆 | Library; not bulk Information Serv / 不整批转换 Information Serv | Own opening / 自身开放 | No whole-library seats / 无整馆座位 |
| Learning spaces / 学习与教学 | Teaching space; Lecture theatre / 教学空间、阶梯教室 | Teaching spaces; Lecture theatres | No initially / 首版无 | No / 无 |
| Learning spaces / 学习与教学 | Computer room / 计算机房 | Computer labs | Conditional / 条件 | No initially / 首版无 |
| Learning spaces / 学习与教学 | Specialist lab; Research lab; Postgraduate lab; Undergraduate lab; Music space; Media space / 专业、研究、研究生、本科实验室、音乐、媒体空间 | Laboratories; Lab-Research; Lab-Postgrad; Lab-Undergrad; Lab-Music; Lab-Media respectively / 依次对应 | No initially / 首版无 | No / 无 |
| Toilets and Showers / 卫生间与淋浴 | Toilet; Shower / 卫生间、淋浴 | Female; Male; Unisex; Accessible; Gender Diverse; Squat; Shower. Provision retained as attributes / 配置保留为属性 | Conditional / 条件 | No / 无 |
| Food and Drink / 餐饮 | Food venue, unspecified; Bar / 未细分餐饮、酒吧 | Cafes and Restaurants; Bars; eligible General Facility with source Food and Drink membership / 合格且来源归餐饮的通用设施 | Conditional / 条件 | No / 无 |
| Student Services / 学生服务 | Student Hub; Health and counselling; Disability support; Parenting/breastfeeding / 学生事务、医疗咨询、残障支持、育儿哺乳 | Student hubs; Health and counselling; Disability services; Parent Space respectively / 依次对应 | Conditional for ordinary services; no generic state for disability resource rooms / 一般服务条件启用，残障资源室无通用状态 | No / 无 |
| Student Services / 学生服务 | Kitchen / 厨房 | Kitchen; fallback here if categories empty / 空分类回退至此 | Conditional / 条件 | No / 无 |
| Things to do / 活动与休闲 | Gym / 健身房 | Gyms, excluding unresolved toilet-purpose conflicts / 排除待查卫生间用途冲突 | Conditional / 条件 | No / 无 |
| Shopping / 购物 | Grocery/convenience; Pharmacy; Postal service; Other retail / 食品便利、药房、邮政、其他零售 | Groceries; Pharmacy; Post; eligible General Facility with Shopping membership respectively / 依次对应，通用设施须合格且来源归购物 | Conditional / 条件 | No / 无 |
| Parking / 停车 | Bike storage; Vehicle parking / 单车存放、汽车停车 | Bike Store; Parking For Vehicles | No initially / 首版无 | No / 无 |
| Things to do / 活动与休闲 | Community space / 社区空间 | Student spaces; established association/community use in General Facility or Teaching spaces / 通用或教学类型中已明确的协会社区用途 | No initially / 首版无 | Never / 永不 |
| Student Services / 学生服务 | Programme support / 项目支持 | Checked programme-support use in Teaching spaces or General Facility / 核实为项目支持用途的教学或通用类型 | No initially / 首版无 | Never / 永不 |
| Student Services / 学生服务 | Prayer space (later vocabulary) / 祈祷空间（后续词汇） | No observed source records; only after separate evidence/intake agreement / 未发现来源记录，须另行确认依据及接入 | No initially / 首版无 | Never / 永不 |

**Membership exceptions:** keep additional non-conflicting source memberships, deduplicated by place ID. Kitchen has one subtype: fallback Student Services; Food and Drink or Things to do only when explicitly source-marked, never added because a kitchen handles food. Library replaces Things to do with Learning spaces in display only. No standalone Accommodation group.

**分组例外：**保留无冲突的其他来源分组并按地点 ID 去重。厨房只有一个子类，空分类回退学生服务，仅来源明确标记时额外归餐饮或活动休闲，不能因处理食物自动归餐饮。图书馆仅在展示中以学习与教学替换活动休闲。不单设住宿大类。

**Protected-purpose placement:** programme/support service → Student Services / Programme support; association or dedicated community venue → Things to do / Community space; prayer → Student Services / Prayer space; disability resource → Student Services / Disability support. These overrides replace conflicting Learning spaces memberships while preserving source metadata. `Student spaces` is a community default, not a study default. Mixed/unclear community purposes use Community space until a checked support-service refinement. All four exclude study and seats; no initial generic room state. Existing privacy/publication exclusions still apply. Prayer is later vocabulary: no records were observed.

**受保护用途归属：**项目支持服务→学生服务／项目支持；协会及专用社区场所→活动休闲／社区空间；祈祷→学生服务／祈祷空间；残障资源→学生服务／残障支持。这些展示例外替换冲突的学习分组，来源元数据保留。`Student spaces` 默认社区而非自习；混合或不明确社区用途先归社区空间，核实支持服务后再细分。四者始终排除学习及座位，首版无通用房间状态，隐私及发布排除继续有效。祈祷仅为后续词汇，评审未发现记录。

## 1. Purpose and scope / 目的与范围

Agree the classification required by #300. This PR changes documentation only. The current ten `RoomKind` values and `MAP_ROOM_KINDS` do not express this full proposal. #301 must choose and implement a compatible model, changing RoomKind or adding group/subtype fields as needed, and align all consumers. No promise is made to preserve the enum unchanged.

确认 #300 所需分类。本 PR 只改文档，当前十种 `RoomKind` 与 `MAP_ROOM_KINDS` 无法完整表达本提案。#301 需选择并实现兼容模型，按需要修改 RoomKind 或增加大类子类字段，同时调整所有使用方，不承诺枚举不变。

#304 owns state/seat interactions and expiry; #307 owns student correction storage and approval; #302 owns first-release icons. Additional subtype evidence and initial purpose checks are not silently assigned to #307. No code, ingestion, permission or schema change is made here. The shortcut is optional scope in #346, not a prerequisite for #300 agreement.

状态座位交互与有效期属于 #304，学生修正存储审批属于 #307，首版图标属于 #302；不把新增子类证据及初始用途核查默认为 #307 工作。本文不修改代码、接入、权限或数据结构。快捷入口属于 #346 可选范围，不作为 #300 通过前提。

## 2. Evidence and limitations / 依据与限制

This revision uses the [first review](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343030594), the [source-data review](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343688780), the [latest implementation review](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6360364750), the [discovery-rule review](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343981702), the current adapter and the linked issue requirements. A supplementary read-only check of City Campus category/type/status combinations confirmed that categories can be multiple or empty. It did not independently repeat every count or on-site check in the review. The unlinked email screenshot is no longer used as a formal source.

本修订依据[首次评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343030594)、[源数据评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343688780)、[最新落地评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6360364750)、[查找规则评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343981702)、现有适配器及关联任务要求。另一次 City Campus 分类、类型和发布状态组合的只读核查确认，categories 可多选也可为空；没有独立复查评审中的所有数量或实地情况。不再将未提供公开链接的邮件截图作为正式依据。

The adapter currently admits only locationType room into room listings, explicitly maps 38 source types and discards categories and status during conversion. Some source types still fall into other. Source categories, record kinds and publication status need to be preserved and validated at the input boundary by #301 before these rules can be implemented. Preserve existing childcare, residential-floor and restricted-place exclusions.

当前适配器只将 locationType 为 room 的记录纳入房间列表，明确映射 38 种源类型，转换时未保留 categories 和 status；另有类型落入 other。实施这些规则前，#301 需在输入边界验证并保留分类、记录种类和发布状态。现有幼教、住宿楼层与受限地点排除规则继续有效。

The review's observations are a dated snapshot, not a documented upstream API contract. “Not observed” below means absent from the reviewed data, not absent from campus. No raw University records, room inventories, geometry or screenshots are copied into this proposal.

评审中的观察是有日期的数据快照，不是上游 API 的正式契约。下文“未发现”仅指评审数据中未发现，不表示校园内不存在。本文不复制学校原始记录、房间清单、几何数据或截图。

Code evidence / 代码依据: [adapter](../../web/src/map/adapter.ts), [furniture](../../web/src/map/floor3d/diorama/furniture.ts), [labels](../../web/src/shared/placeLabels.ts), [floor overview](../../web/src/features/places/floorOverview.ts), [eligibility](../../web/src/shared/placeEligibility.ts).

## 3. Fields have different jobs / 各字段的职责

| Field / 字段 | Proposed responsibility / 建议职责 | Limits / 限制 |
| --- | --- | --- |
| categories | Candidate browse memberships; preserve original multiple/empty categories and finer source facets / 提供候选分组，保留原始多选或空分类及细分类面 | Subject to discovery exclusions and explicit display overrides; not evidence of public access or study-seat eligibility / 服从查找排除及明确的展示例外，不证明公开使用或座位资格 |
| type | Default subtype, icon and office/internal/circulation exclusions where explicit / 明确时提供默认子类、图标及办公、内部、通行排除依据 | Broad or inconsistent types need review; a verified purpose correction can override a wrong type / 宽泛或不一致类型需核查，核实后的用途修正可覆盖错误类型 |
| name | Display label when specific; evidence for a reviewed refinement / 具体时作为展示名称，可为核实细分提供线索 | A stale generic source-type label does not override an explicit type / 过时的通用源类型名称不能推翻明确类型 |
| status | Publication/discovery gate, distinct from geometry and access / 发布与查找门槛，与几何及访问权限分开 | Observed 1/3 behaviour must be checked on implementation; never treat it as Open/Closed / 实施时核对已观察的 1、3 行为，不能当作开放或关闭状态 |
| locationType | Distinguish room, area and poi coverage / 区分房间、区域、点位的数据覆盖 | Current room conversion does not ingest all areas or POIs / 当前房间转换不接入所有区域或点位 |
| description; aliases | Evidenced attributes and search synonyms / 有依据的属性和搜索同义词 | Descriptions are sparse and aliases are often type-generated; neither is a general-purpose classifier / 描述稀少，同义词常由类型生成，均不作为通用分类器 |

Keep original metadata as provenance even when deriving a clearer display label. Category, subtype, label, discovery eligibility and access are separate decisions. A room can belong to multiple browse groups without becoming duplicate rooms or being counted twice within a result set.

即使生成更清楚的展示名称，也保留原始元数据作为依据。大类、子类、名称、查找资格和访问条件分别判断。一个房间可属于多个分组，但不能因此变成多个房间，或在同一结果集中重复计数。

## 4. A study shortcut and seven browsing groups / 学习空间快捷入口与七个查找大类

### 4.1 Optional proposal: Find a study space (#346) / 可选提案：找学习空间（#346）

Make **Find a study space / 找学习空间** a prominent, one-tap entry beside general place discovery, rather than requiring students to open Learning spaces and search among teaching rooms and labs. The review found only eight Study spaces-typed rooms among roughly 1,700 Learning spaces results under the previous rules; these are review observations, not a promised result count. The shortcut is a filtered view of existing places, not another source category, duplicate record or eighth mandatory browse group.

将**找学习空间 / Find a study space**作为醒目的一次点击入口，与一般地点查找并列，避免学生进入 Learning spaces 后再从教学和实验场所中寻找自习地点。按旧规则，评审在约 1,700 个 Learning spaces 结果中仅找到八条 Study spaces 类型记录；这是评审观察，不是承诺展示数量。快捷入口是已有地点的筛选视图，不新增来源分类、重复记录或第八个必选大类。

Only places that pass section 6 and have designated public-study eligibility enter this view: native Study spaces by default, or a checked purpose correction from another type. Known conflicting records remain pending. Learning spaces membership, a study-like name, computers, desks, a library's opening or source status 3 alone is insufficient. Community/programme, prayer and disability resource rooms remain excluded, including mixed use. Ordinary teaching rooms, labs, offices and unverified Information Serv records do not enter it. Whole libraries remain Library destinations; only separately designated study places qualify for the shortcut and their own seat eligibility.

通过第 6 节规则后，原生 Study spaces 默认具有指定学习用途资格；其他类型需核实用途修正。已知冲突记录仍待查。仅有 Learning spaces 分组、类似学习的名称、电脑、书桌、图书馆开放或来源 status 3 均不足。社区项目、祈祷和残障资源空间包括多用途时仍排除；普通教学、实验、办公及用途待核实的 Information Serv 不进入。整馆保留图书馆目的地，只有单独指定的学习地点才能进入快捷入口并判断自身座位资格。

If #346 is accepted, open the same map/results view with the broad study filter selected. Open-plan, individual-room and group-room subfilters are later scope under section 4.3, not launch requirements. Use the same stable place IDs, labels, eligibility and deduplicated counts as general discovery. A place may appear through both entry points without being counted twice in one result set. This shortcut makes no claim that a place is currently open or has free seats; #304 owns those states.

若 #346 获同意，点击后进入同一地图和结果视图，默认选中宽泛学习筛选；开放式区、独立室、小组室细分属于第 4.3 节后续范围，不作为首版要求。与一般查找使用相同稳定地点 ID、名称、资格及去重数量。同一地点可从两个入口找到，但同一结果集不重复计数。快捷入口不代表当前开放或有空位；这些状态由 #304 负责。

On mobile, keep this entry visible without opening a long category menu. Show the selected filter and a clear way to return to all places. If the current area has no eligible results, show “No study spaces in this area” (English UI; Chinese explanation: 此区域暂无学习空间); do not fill the list with labs or unverified rooms. Final layout and state treatment need design review; this document does not claim a tested interface.

手机端无需展开长分类菜单即可看到该入口。进入后显示已选筛选，并提供清楚的返回全部地点操作。当前区域无合格结果时显示英文界面文案“No study spaces in this area”（中文仅解释：此区域暂无学习空间），不能用实验室或待核实房间补数。最终布局和状态展示仍需设计评审，本文不宣称界面已通过测试。

### 4.2 General discovery and detailed subtypes / 一般查找与细致子类

Propose seven general browse groups: keep useful familiar source groupings, explicitly place libraries with learning resources, and omit a standalone Accommodation group. Its only remaining room in the review is an accommodation-services office also categorised Student Services; residential floors and their receptions remain hidden. A verified public-facing accommodation service can be a Student Services subtype, subject to the office exception in section 6. These are product choices for team agreement, not an eight-group recommendation from the reviewer. Show only groups and subfilters with eligible results in the current view.

建议保留七个一般查找大类：沿用有用且熟悉的来源分组，明确将图书馆放入学习资源，并取消独立住宿大类。评审中住宿组仅剩一条同时归学生服务的住宿事务办公室；住宿楼层及其前台仍隐藏。已核实面向学生的住宿事务服务，可按第 6 节办公例外归学生服务子类。这是待团队同意的产品选择，不表示评审者推荐过八个大类。只展示当前范围内有合格结果的大类及子类筛选。

The following is a **later refinement catalogue**, not the first-release filter list. First-release choices are defined in the summary reverse mapping. Preserve every detailed option for design discussion, but do not require glossary agreement, distinct icons or empty filters for later options. Do not infer them from keywords or furniture. Source group membership still cannot bypass section 6.

以下是**后续细分目录**，不是首版筛选清单；首版以顶部摘要反向表为准。保留全部细分供设计讨论，后续选项不要求本轮确认术语、设计独立图标或展示空筛选，不从关键词或家具推断。来源分组仍不能绕过第 6 节。

| Display browse group / 展示查找大类 | Retained refinement vocabulary, not all launch scope / 保留细分词汇，并非全部首版范围 |
| --- | --- |
| Learning spaces / 学习与教学空间 | Study space: open-plan area, individual room, group room / 学习空间：开放式区、独立室、小组室; Library / 图书馆; Classroom / 普通教室; Lecture theatre / 阶梯教室; Seminar or tutorial room / 研讨或辅导室; Training room / 培训室; Meeting room / 会议室; Computer room / 计算机房; Teaching lab / 教学实验室; Research lab / 研究实验室; Music space / 音乐空间; Media space / 媒体空间; Workshop / 工作坊 |
| Toilets and Showers / 卫生间与淋浴 | Toilet / 卫生间; Shower / 淋浴间; Combined toilet and shower / 合用卫生间与淋浴; retain sex/gender, accessible and squat provision as source-backed attributes / 性别、无障碍与蹲式等作为有来源依据的属性 |
| Food and Drink / 餐饮 | Café / 咖啡厅; Tea or drink shop / 茶饮店; Restaurant / 餐厅; Fast food or takeaway / 快餐或外带; Bar / 酒吧; Food venue, unspecified / 未细分餐饮地点; Kitchen where supported by membership / 分组依据支持时的厨房 |
| Student Services / 学生服务 | Information/help desk / 咨询服务台; Building reception / 楼宇前台; Faculty reception / 学院前台; Student Hub / 学生事务中心; IT help desk / IT 服务台; Health service / 医疗服务; Counselling / 心理咨询; Disability support / 残障支持; Parenting/breastfeeding / 育儿哺乳; Programme support / 项目支持; Prayer space / 祈祷空间; Accommodation service / 住宿事务服务; Kitchen / 厨房; Security or other verified public-facing service / 安保或其他已核实面向公众的服务 |
| Things to do / 活动与休闲 | Gym / 健身房; Sports venue / 运动场馆; Esports space / 电竞空间; Public lounge / 公共休息区; Student club or association / 学生社团或协会; Community space / 社区空间; Cultural space / 文化空间; source-marked shared facilities / 来源标记的共享设施 |
| Shopping / 购物 | Grocery/convenience store / 食品便利店; Other retail / 其他零售; Pharmacy / 药房; Postal service / 邮政服务; additional source-marked shops or services / 来源标记的其他商店或服务 |
| Parking / 停车 | Vehicle parking / 汽车停车; Bike storage / 单车存放 |

### 4.3 Refinement and maintenance / 细分与维护

Later-only splits include open-plan/individual/group study, classroom/seminar/training/meeting/workshop, teaching-lab refinement, café/restaurant/tea/takeaway, combined toilet-and-shower, separate health/counselling, information/building/faculty reception/IT help, accommodation service, sports/esports/lounge/cultural/security and prayer. A name is a review cue, not an automatic classifier. Broad source-backed subtypes remain usable before these splits exist.

仅后续细分包括开放区／独立室／小组学习室，普通教室／研讨／培训／会议／工作坊，教学实验细分，咖啡／餐厅／茶饮／外带，合用卫生淋浴，医疗与咨询拆分，咨询台／楼宇前台／学院前台／IT、住宿事务、运动／电竞／休息／文化／安保及祈祷。名称只是核查线索，不自动分类；细分未实现时继续使用有来源依据的宽泛首版子类。

**Before promoting a later subtype:** a follow-up issue must name an owner, evidence source, permitted collection method, affected stable IDs, proposed purpose/access decision and acceptance criteria. A designated team reviewer checks authoritative information or a permitted on-site check. #301 must provide a typed, reviewed override representation with provenance, date and reason before applying purpose corrections; no raw University inventory is committed. Its precise persistence mechanism is an implementation decision, not an existing facility of this proposal. Until then, native types keep their broad subtype and unresolved corrections remain pending, without state/seats.

**后续子类进入实现前：**单独任务需写明负责人、证据来源、允许的收集方式、相关稳定 ID、建议用途访问结论及验收条件。指定团队评审者核查权威信息或获许可的实地结果。#301 应先提供带来源、日期及原因的有类型、可评审用途覆盖机制，再应用用途修正，不提交学校原始清单。具体存储方案由实现决定，本文不假设已有此功能。此前原生类型继续使用宽泛子类，待核实修正不启用状态座位。

Use the same review path when a region changes function: preserve source metadata and the previous approved purpose until reviewed, then update the resolved classification and all consumers together. Student-suggested lasting changes follow #307; initial classification checks need their own owner and evidence. No later subtype becomes launch scope without a separately recorded team decision.

区域用途改变时沿用此核查流程：保留来源元数据，审批前保留原已确认用途；核查后统一更新最终分类及所有界面。学生建议的持久修改走 #307；初始分类核查另有负责人和证据。未经单独团队决定，后续子类不自动进入首版。

Navigation-only lifts, stairs, entrances, corridors and lobbies remain wayfinding features where permitted, without becoming another browse group. Office, storage, plant, ancillary and void geometry is not automatically a student destination. Microwaves, printers and vending remain equipment separate from their containing room; #300 does not change their ingestion or reporting model.

电梯、楼梯、入口、走廊、大厅等纯通行要素在允许范围内保留用于认路，不新增查找大类。办公室、储藏、设备、辅助区域及空洞几何不自动成为学生目的地。微波炉、打印机、售货机仍为独立于所属房间的设备；#300 不改变其接入和上报模型。

## 5. Mapping and data availability / 类型对应与数据覆盖

Availability labels / 覆盖标记:

- **Room / 房间:** source record kind/current conversion coverage, not approval for discovery; all section 6 gates apply and fine subtypes still need evidence. / 仅说明来源记录种类及当前转换覆盖，不代表批准查找；仍需通过第 6 节全部门槛，细分用途仍需依据。
- **Review / 待核实:** usable records may exist, but purpose, group or fine subtype is unresolved. / 记录可能可用，但用途、分组或细分类尚未确定。
- **POI/Area / 点位或区域:** source data exists outside the current room conversion; no new ingestion is approved here. / 来源有数据，但当前房间转换不接入；本文不批准新增接入。
- **Hidden / 隐藏:** privacy exclusions apply before classification. / 分类前先执行隐私排除。
- **Not observed / 未发现:** no records identified in the reviewed snapshot; retain only as a deferred vocabulary option. / 评审快照未找到记录，仅保留为延后的词汇选项。
- **Equipment / 设备:** separate app facility records, not a room subtype inferred from furniture. / 独立的应用设施记录，不从家具推断房间子类。

| Source type or candidate / 来源类型或候选 | Subtype and grouping rule / 子类与分组规则 | Availability and limits / 覆盖与限制 |
| --- | --- | --- |
| Study spaces | Study space; Learning spaces fallback when categories are empty; designated study use by default subject to exclusions and known conflicts / 学习空间，空分类回退学习与教学；默认指定学习用途，执行排除及已知冲突核查 | Room; open-plan/individual/group refinement needs evidence; the reviewed lobby conflicts remain pending; other native records need no blanket re-verification / 房间；开放区、独立室、小组室属后续细分，评审 lobby 冲突待查，其他原生记录不要求统一重核 |
| Library | Library; explicit display override to Learning spaces, replacing Things to do even when source categories are populated / 图书馆；明确展示在学习与教学，即使来源分类非空也替换 Things to do | Room plus Area: review found one Library-typed room and a General Library area; the latter is skipped by current conversion. Preserve source categories; do not reclassify all Information Serv / 房间及区域：评审发现一条 Library 房间及 General Library 区域，后者当前转换不接入；保留来源分类，不整批转换 Information Serv |
| Information Serv | Preserve the source type and specific label; no automatic Student Services mapping and no bulk Library or Study space conversion / 保留源类型及具体名称，不自动归学生服务，也不整批改为图书馆或学习空间 | Room + Review: reported floor coverage suggests library space, but on-site confirmation is outstanding; unresolved membership/subtype stays pending / 房间并待核实：楼层覆盖提示图书馆空间，但实地确认未完成；分组和子类不确定时留待核实 |
| Teaching spaces; Lecture theatres | Teaching space or explicit lecture theatre; Learning spaces fallback; refine classroom, seminar, training or meeting only with evidence / 教学或明确阶梯教室，回退学习与教学；其他细分需依据 | Room; check community/programme and specific study-use exceptions before ordinary teaching classification / 房间；先检查社区、项目及明确学习用途例外 |
| Computer labs | Computer room; Learning spaces fallback / 计算机房，回退学习与教学 | Room; computers do not establish public access / 房间，电脑不证明公开使用 |
| Laboratories; Lab-Research; Lab-Postgrad; Lab-Undergrad; Lab-Music; Lab-Media | Specialist lab, research, music or media subtype where explicit; Learning spaces fallback / 明确时归专业实验、研究、音乐或媒体，回退学习与教学 | Room; teaching lab/workshop refinement requires evidence; postgraduate/undergraduate qualifiers are retained, not converted to public computer rooms / 房间；教学实验或工作坊需依据，保留研究生或本科限定，不改为公共计算机房 |
| Student hubs | Student Hub; IT refinement later; preserve non-conflicting categories, Student Services fallback when empty / 学生事务，IT 细分属后续，保留无冲突来源分组，空分类回退学生服务 | Room + Review; fallback covers the three uncategorised rooms noted by the reviewer, but study-named conflicts still need purpose verification / 房间并待核实，回退覆盖评审提到的三条空分类记录，学习名称冲突仍需核实用途 |
| Accommodation Reception | Reception vocabulary only / 仅保留前台子类词汇 | Hidden: all such rooms in the reviewed snapshot are on excluded residential floors; no currently discoverable reception is implied / 隐藏：评审中的此类房间全部在排除住宿楼层，不表示当前有可查前台 |
| Health and counselling; Pharmacy | Health/counselling, combined unless evidence supports finer separation; Student Services fallback for Health and counselling. Pharmacy keeps its source Shopping membership / 医疗咨询无细分依据时保留合并服务，空分类回退学生服务；药房保留来源 Shopping 分组 | Room; the review reports 22 of 23 Health and counselling records with empty categories. Publication/access gates still apply; opening is not appointment availability / 房间，评审报告 23 条医疗咨询中 22 条分类为空；仍执行发布访问门槛，开放不代表可预约 |
| Disability services; Parent Space | Disability support; Parenting/breastfeeding; Student Services fallback / 残障支持、育儿哺乳，回退学生服务 | Room; dedicated-purpose restrictions, never general study seats / 房间，保留专用限制，禁止普通自习座位 |
| Cafes and Restaurants | Food venue; Food and Drink fallback; café/restaurant fine subtype only when evidenced / 餐饮地点，回退餐饮；有依据再拆咖啡厅和餐厅 | Room + Review for finer subtypes / 房间，细分待核实 |
| Groceries; Bars | Grocery/convenience store; Bar; preserve multiple source memberships / 食品便利店、酒吧，保留多个来源分组 | Room; source Food and Drink/Shopping memberships need no new shop data / 房间，现有餐饮和购物分组无需新增商店数据 |
| General Facility with Shopping or Food and Drink membership | Other retail or unspecified food venue supported by category and a meaningful name; finer splits later / 按来源分类及具体名称归其他零售或未细分餐饮，细分后续处理 | Room; Other retail already has source-backed examples, not a future-data-only subtype / 房间，其他零售已有来源依据，不再标作仅未来扩展 |
| Kitchen | Kitchen; preserve Student Services/Things to do memberships; Student Services fallback when empty / 厨房，保留学生服务或活动休闲来源分组，空分类回退学生服务 | Room + Review; the proposed fallback covers three uncategorised records. It does not establish public access: verify staff-only restrictions before listing; label Student kitchen only with evidence. No forced Food and Drink fallback / 房间并待核实，建议回退覆盖三条空分类记录；不证明公开使用，列出前核实员工专用限制，有依据才称学生厨房，不强制归餐饮 |
| Post | Postal service; preserve Shopping membership / 邮政服务，保留购物分组 | Room / 房间 |
| ATM | ATM; group pending source membership or agreed fallback / ATM，分组依据来源或待商定回退 | POI only in the reviewed snapshot; currently skipped by room conversion / 评审中仅点位，当前房间转换跳过 |
| Female; Male; Unisex; Accessible; Gender Diverse; Shower; Squat | Toilet/shower and supported provision attributes; Toilets and Showers fallback / 卫生或淋浴子类及相应属性，回退卫生间与淋浴 | Room; trust explicit type over a stale generic name, and confirm combined facilities rather than infer them / 房间，明确类型优先于过时通用名称，合用需确认 |
| Gyms | Gym initially; sports venue/esports refinements later; Things to do fallback, subject to specific-purpose conflict review / 首版健身房，运动场馆或电竞后续细分，回退活动休闲，服从具体用途冲突核查 | Room + Review; generic old names use the explicit type. For the reviewed toilet-name + Toilets and Showers category conflict, verify the correction before assigning Toilet; do not keep it as Gym solely because of type / 房间并待核实，旧通用名称使用明确类型；评审指出的具体卫生间名称与卫生分类一致时，核实修正后再归卫生间，不能仅凭类型继续归健身房 |
| Student spaces; community or programme use under General Facility or Teaching spaces | Community space → Things to do by default; checked programme-support service → Student Services; replace conflicting Learning spaces display membership / 默认社区空间归活动休闲；核实的项目支持服务归学生服务；替换冲突的学习展示分组 | Room + Review; the only Student spaces record and three Tuākana rooms in the review have status 1, so exist in data but are not discoverable. About 30 General Facility records, including common/meeting rooms, are also status-excluded. Never Study space, including mixed use / 房间并待核实，评审中唯一 Student spaces 及三间 Tuākana 为 status 1，数据存在但不可查；约 30 条通用设施含公共休息和会议室也被发布规则排除，包括多用途时也不归学习空间 |
| Elevator; Stairs | Lift; Stairs; wayfinding features without a new browse group / 电梯、楼梯，作为认路要素，不新增大类 | Room; not proof of a fully accessible route / 房间，不证明完整无障碍路线 |
| Bike Store | Bike storage; preserve source categories, Parking fallback when empty / 单车存放，保留来源分类，空分类回退停车 | Room; fallback covers the one uncategorised record in the review; it does not imply public access, available capacity or an accessible route / 房间，回退覆盖评审中的一条空分类记录，不代表公开使用、余量或无障碍路线 |
| Parking For Vehicles | Vehicle parking; Parking fallback / 汽车停车，回退停车 | Mostly Area, some Room; room-only coverage does not represent the full carpark dataset / 以区域为主、少量房间；房间覆盖不代表完整停车数据 |
| Emergency | Preserve specific security/service identity when verified; source Student Services membership is supported / 核实后保留具体安保或服务用途，已有学生服务分组依据 | Room + Review; Emergency is not AED or a generic first-aid guarantee / 房间并待核实，不等于 AED 或急救服务保证 |
| Office Accommodation | Exclude ordinary offices, including postgraduate offices, from student destination discovery regardless of source category. Only a verified public-facing reception/help/accommodation service may be reclassified to its service subtype and Student Services / 普通及研究生办公室无论来源分类均退出学生目的地查找；仅已核实面向学生的前台、咨询或住宿事务服务可改归服务子类及学生服务 | Room; a specific office/reception name is a review cue, not automatic permission. Keep source metadata; publication, floor and access exclusions cannot be overridden / 房间，具体办公室或前台名称只是核查线索，不自动授权；保留来源元数据，不得推翻发布、楼层与访问排除 |
| General Facility; Ancillary Area; Unclassified Facilities | Verified specific purpose may support meeting, kitchen, lounge, cultural/support, storage or equipment subtype / 核实的具体用途可支持会议、厨房、休息、文化支持、储藏或设备细分 | Room + Review; a category alone never rescues a generic label. The 57 Learning spaces-categorised Unclassified Facilities noted in the review stay geometry-only unless a destination is independently verified; internal/storage purposes still excluded / 房间并待核实，仅分类不能挽救通用名称；评审中的 57 条学习分类通用记录未独立核实为目的地前仅保留几何，内部储藏用途仍排除 |
| Non Usable Area; Nonasgn Rentable; Lab-Circulation spaces | Non-usable/internal/circulation records are excluded before category placement, including specifically named lab corridors. Only a verified correction to a real destination purpose can change that classification / 不可用、内部、通行记录先于分组排除，包括有具体名称的实验室走廊；只有核实为真实目的地的用途修正才能改变分类 | Room; the five generic Nonasgn Rentable records categorised Toilets and Showers are a separate pending-verification set, not usable-toilet results. No inferred sex/gender, accessibility, shower provision or availability / 房间，五条归卫生淋浴的通用 Nonasgn Rentable 单列待核实，不作为可用卫生间结果，不推断性别、无障碍、淋浴或可用状态 |
| Void; Void 2.0 test | Non-destination geometry / 非目的地区域 | Geometry only; preserve rendering needs and all privacy exclusions / 仅几何，保留绘制需要及隐私排除 |
| Drinking fountain | Drinking-water equipment / 饮水设备 | POI in source, skipped by current room conversion; app-added water records are separate Equipment / 来源是点位，房间转换跳过；应用补充饮水记录属于独立设备 |
| Microwave; printer/copy/scan; vending / 微波炉、打印复印扫描、售货机 | Everyday equipment vocabulary / 日常设备词汇 | Equipment; scan/copy capabilities require evidence; not new official room subtypes / 独立设备，复印扫描能力需依据，不新增官方房间子类 |
| Information/help desk; building/faculty reception / 咨询台、楼宇或学院前台 | Retain specific service subtype when verified / 核实后保留具体服务子类 | Review; a meaningful name may be under Office Accommodation; adding missing desk points remains deferred / 待核实，具体名称可能在办公室类型下；缺失前台点位新增继续延后 |
| Prayer; tea/drink shop; takeaway; AED; ramp / 祈祷、茶饮、外带、AED、坡道 | Deferred fine vocabulary; never invent records or infer these from unrelated types / 延后词汇，不造记录，不从无关类型推断 | Not observed in the reviewed snapshot; no campus-wide absence claim / 评审快照未发现，不声称全校不存在 |
| Entrance; other useful lobby/corridor / 入口、其他有用大厅走廊 | Wayfinding layer or specifically identified destination / 认路图层或明确目的地 | Mixed source coverage; separate from the proposed room browse list and generic non-destination geometry / 来源覆盖混合，与房间查找列表和通用非目的地区域分开 |
| Unknown source types / 未知源类型 | Keep metadata; review useful destinations, retain only geometry for generic non-destinations / 保留元数据，有用目的地待核实，通用非目的地仅几何 | Review; never automatically publish or turn into study / 待核实，不自动发布或改作学习空间 |

The new empty-category fallbacks use the explicit purpose: health/counselling and Student hubs are student services; a Kitchen is an everyday campus service, not automatically a food business; Bike Store is a mobility/parking facility. These fallbacks apply only when categories are empty, preserve existing non-conflicting memberships, and do not prove public access. Information Serv deliberately has no fallback pending purpose checks.

新增空分类回退依据明确用途：医疗咨询及 Student hubs 属于学生服务；厨房属于日常校园服务，不自动当成餐饮商家；单车存放属于出行停车设施。仅分类为空时使用回退，已有无冲突分组继续保留，回退不证明公开访问。Information Serv 核实用途前有意不设回退。

## 6. Discovery, labels and conflict rules / 查找、名称与冲突规则

Apply the following precedence before browse placement, subtype filters, the study shortcut or state/seat eligibility. Display corrections never grant public access, reopen publication-excluded records or expose a hidden floor. Discovery and rendering remain separate: removing a destination from lists is not permission to render excluded geometry.

在展示分组、子类筛选、学习快捷入口或状态座位资格之前，按下列优先关系处理。展示修正不能授予公开访问、重新发布已排除记录或暴露隐藏楼层。查找和绘制分别处理；地点退出列表不表示允许绘制已排除几何。

1. **Privacy and access first.** Keep hidden residential-floor, childcare and restricted-place exclusions. / **隐私与访问优先。** 保留住宿楼层、幼教及受限地点排除。
2. **Publication status gates discovery.** Propose status 3 as eligible for further checks, status 1 as excluded from search/lists/filters/destination counts, matching the review's public-map observations. Missing or other values require investigation, not automatic promotion. This is publication state, not opening or access permission. Geometry may remain only if otherwise permitted. #301 must verify the interpretation and validate the field at ingestion. Existing but status-excluded services/community rooms must not be described as absent from the dataset. / **发布状态控制查找资格。** 根据评审对公开地图的观察，建议 status 3 进入后续判断，status 1 排除搜索、列表、筛选及目的地数量；缺失或其他值需调查，不自动公开。这不是开放状态或访问许可，其他规则允许时才可保留几何。#301 实施前核实含义并在接入边界验证。数据存在但被发布规则排除的服务或社区房间，不能写成数据不存在。
3. **Internal and circulation exclusions override categories.** Ordinary Office Accommodation, Lab-Circulation spaces and other confirmed office/internal/storage/plant/void areas are not student destinations, even with a Learning spaces category or specific corridor/office name. Keep permitted geometry/wayfinding separately. A verified public-facing reception, help desk or accommodation service may receive a purpose correction to its service subtype and Student Services; an office name or source category alone is insufficient. A verified correction can fix a wrong internal type, but cannot bypass rules 1–2. / **内部与通行排除优先于分类。** 普通办公室、实验室通行及其他已确认办公、内部、储藏、设备、空洞区域，即使标记学习分类或有具体走廊办公室名称，也不成为学生目的地；允许的几何或认路用途另保留。已核实面向学生的前台、咨询或住宿事务可修正用途，归服务子类及学生服务；仅办公室名称或来源分类不足。核实修正可纠正错误内部类型，但不能绕过前两条。
4. **A category alone cannot rescue a generic record.** For broad/generic types, a name repeating a generic label without independently verified destination information remains geometry-only. This includes Unclassified Facilities named Unclassified Facilities even with Learning spaces membership. Do not place these in an Other list, name search, filters or destination counts. The five Nonasgn Rentable records with Toilets and Showers membership remain a separate review set: exclude them from ordinary discovery and usable-toilet recommendations until purpose is verified. If verified only as a toilet, use the general Toilet subtype and leave unsupported provision/access attributes unknown. / **仅分类不能挽救通用记录。** 宽泛通用类型若名称重复通用标签，且无独立核实的目的地信息，仅保留几何，包括虽归学习分类却名为 Unclassified Facilities 的记录。不放入其他列表、名称搜索、筛选或目的地数量。五条归卫生淋浴的 Nonasgn Rentable 单列核查，用途核实前退出普通查找及可用卫生间推荐；若只能核实为卫生间，则使用一般卫生间子类，未知配置和访问属性继续未知。
5. **Normalise stale generic labels for every explicit type.** Compare trimmed, case-normalised names against Nonasgn Rentable, Unclassified Facilities, Non Usable Area, General Facility and Ancillary Area. Apply this across all explicit types, not just toilets/showers. Derive a readable label from a specific recognised type, such as Gym, Lift, Stairs, Office or Accessible toilet; retain the original name as provenance. A generic name is not a contradictory specific purpose. This label rule neither rescues broad generic types under rule 4 nor overrides office/internal exclusions or turns navigation into browse results. / **全部明确类型统一处理旧通用名称。** 名称去首尾空格、统一大小写后，与上述五个通用标签比较，适用于全部明确类型，不限卫生淋浴。对具体可识别类型生成健身房、电梯、楼梯、办公室或无障碍卫生间等易读名称，原名保留。通用名称不构成具体用途冲突；名称处理既不挽救第 4 条宽泛通用类型，也不推翻办公内部排除或把通行要素变为查找结果。
6. **Review specific purpose conflicts; type is a default, not infallible.** A specific name and matching category can jointly indicate a wrong type: the reviewed Gyms record with a sex-specific toilet name and Toilets and Showers category needs verification, then a recorded correction to Toilet rather than Gym. Do not apply that change to all Gyms. Information Serv/Student hubs named Study area or Study Space also need purpose checks. Until resolved, retain source metadata and the specific label, mark use/subtype unverified, and exclude the record from disputed subtype filters, the study shortcut and state/seat features. Any retained specific-name search result must meet all other discovery gates and show its use is unverified. A name/category agreement is review evidence, not automatic access or keyword classification. / **具体用途冲突需核实，类型只是默认依据。** 具体名称与分类一致时可共同提示类型错误：评审中的 Gyms 若名称为具体性别卫生间且分类为卫生淋浴，需核实后记录修正为卫生间，不继续归健身房，也不整批修改 Gyms。Information Serv 或 Student hubs 中名为 Study area、Study Space 的记录同样需核实。解决前保留来源元数据和具体名称，标记用途子类待核实，排除冲突子类筛选、学习快捷入口及状态座位功能。若保留具体名称搜索，必须通过其他全部门槛并显示用途待核实。名称与分类一致只是核查依据，不自动授权或按关键词分类。
7. **Protected purpose overrides ordinary teaching/study interpretation.** Tuākana programme-support rooms, student association/community spaces, prayer rooms and disability resource rooms use the protected-purpose group/subtype mapping in the summary even when type says Teaching spaces, General Facility or Student spaces. Replace conflicting Learning spaces display membership and retain use conditions; always exclude them from the study shortcut and general seat reporting, including mixed use. Publication-excluded examples remain excluded. / **受保护用途优先于普通教学或学习解释。** Tuākana 项目、学生协会社区、祈祷及残障资源空间，即使源类型为教学或通用设施，也按摘要的受保护用途表明确归属，替换冲突的学习展示分组并保留使用条件，但包括多用途情形在内，始终排除学习快捷入口及普通空位上报。发布规则排除的实例继续排除。
8. **Resolve display membership explicitly.** After exclusions and purpose checks, use non-conflicting source categories, the Library and protected-purpose display overrides in the summary, and section 5's explicit empty-category fallbacks. Do not display Accommodation as its own group. Keep all original categories, including overridden/omitted memberships, as provenance; deduplicate by place ID. A proposed fallback changes navigation, not public-access or state/seat permission. / **明确生成展示分组。** 排除和用途核查后，使用无冲突来源分类、摘要中图书馆及受保护用途展示例外与第 5 节空分类回退。不单设住宿组，所有原始分类含被替换或省略的成员关系仍保留，并按地点 ID 去重。建议回退改变导航位置，不赋予公开使用或状态座位权限。
9. **No substring classification.** Case Study is teaching, not study space because it contains study. Study Area under Teaching spaces and Informal/Informal Space require purpose checks; do not automatically convert them to public study, lounges or community spaces. A Study spaces record named lobby also needs access/purpose review. Furniture never supplies this evidence. / **禁止子串分类。** Case Study 不能因含 study 而归学习空间。教学类型下 Study Area 及 Informal、Informal Space 需核实，不自动改为公共学习、休息或社区空间。学习类型下名为 lobby 的记录也需核实用途和访问。家具不提供此类依据。
10. **Keep outputs consistent.** General search, the study shortcut, filters, cards, counts, icons and 3D labels consume the same resolved classification and eligibility. Specific labels may survive a subtype correction. Type-generated aliases are search aids, descriptions are evidenced attributes, and broad furniture-name rules must not silently reclassify rooms. / **统一界面结果。** 一般搜索、学习快捷入口、筛选、卡片、数量、图标和 3D 标签共用最终分类与资格。修正子类可保留具体名称；类型同义词用于搜索，描述作为有依据属性，家具名称规则不能悄悄改变分类。

## 7. Category-level state and seat eligibility / 类别层面的状态与座位资格

This is the eligibility list #300 requires, not a room-card interaction specification. All entries remain proposals for team agreement. Publication status 3, Learning spaces membership, a library opening, visible desks or an unrestricted-looking name alone enables neither state nor seats.

这是 #300 要求的类别资格清单，不是房间卡片交互规范。所有条目均待团队同意。仅有发布状态 3、Learning spaces 分组、图书馆开放、可见书桌或看似无访问限制的名称，均不自动启用状态或座位。

| Resolved subtype / 最终子类 | State eligibility / 状态资格 | Seat eligibility / 座位资格 |
| --- | --- | --- |
| Designated public study space / 指定公共学习空间 | Eligible / 可启用 | Eligible for this designated place under the native-type/correction rule / 按原生类型或用途修正规则，仅此指定地点可启用 |
| Library / 图书馆 | Eligible for its own opening state / 可启用图书馆自身开放状态 | Not at whole-library level; separately designated study places need their own eligibility / 整馆不启用，独立指定学习地点另判 |
| General public-facing student/IT/admin or health service, café/restaurant/bar, shop/pharmacy/post, public kitchen, toilet/shower, public sport facility / 面向公众的一般学生、IT、行政或医疗服务、餐饮酒吧、商店药房邮政、公共厨房、卫生淋浴、公共运动设施 | Eligible where the service/place and access are verified / 地点或服务及访问条件核实时可启用 | No by category alone / 仅此分类不启用 |
| Computer room / 计算机房 | Eligible only with verified access conditions / 核实访问条件后可启用 | Not initially / 首版不启用 |
| Teaching/meeting/specialist lab, dedicated community/programme/support, prayer/disability resource, office/internal, navigation-only or safety destination / 教学会议、专业实验、社区项目支持、祈祷残障资源、办公内部、纯通行或安全地点 | Not included in the initial generic room-state set / 不纳入首版通用房间状态集合 | No; community, prayer and disability resource exclusions always apply / 不启用；社区、祈祷与残障资源排除始终有效 |
| Unverified purpose, publication-ineligible or generic non-destination / 用途待核实、不满足发布资格或通用非目的地 | No / 不启用 | No / 不启用 |
| Equipment / 设备 | Existing independent equipment model, outside this room-category decision / 既有独立设备模型，不在房间分类决策内 | Not room-seat reporting / 不作房间空位上报 |

#304 owns Open/Closed/Unknown presentation, when seat reports may be submitted or displayed, expiry, stale reports and reopening. The first review's “seats only while Open; hide on Closed/Unknown; do not inherit library opening” example is a handoff question for #304, not a newly approved behaviour in this PR.

#304 负责开放、关闭、未知的展示、座位提交及显示条件、有效期、旧报告和重新开放。首次评审提出的“仅开放时显示座位，关闭或未知时隐藏，不继承整馆开放”的示例移交 #304 确认，不在本 PR 中视为新批准行为。

## 8. Labels, icons and attributes / 名称、图标与属性

Use the resolved display groups for browse placement and the resolved type/subtype for the icon; source membership remains provenance, subject to the exclusions and explicit exceptions above. Keep a specific original place/shop name; derive a human-readable subtype label only when the name is generic. Preserve source data and verification uncertainty without showing opaque internal type labels as the main student-facing title.

查找位置使用最终展示分组，图标使用最终类型或子类；来源分组保留为依据，服从上述排除与明确例外。保留具体地点或店名；只有名称通用时才生成易读的子类名称。保留来源和核实状态，不把难懂的内部类型标签作为主要标题。

#302 designs first-release icons only: study/library, teaching/lecture theatre, computer/specialist lab, food/bar/retail, student services and toilet/shower. Later refinements reuse a broad icon until data and scope are agreed; café/restaurant or reception/IT do not need distinct icons now. Use icon plus text, compare at 20–24 px, in greyscale and on 320/375 px screens. Add only agreed first-release terms to GLOSSARY.md; the later catalogue remains here.

#302 仅设计首版图标：学习／图书馆、教学／阶梯教室、计算机／专业实验、餐饮／酒吧／零售、学生服务及卫生／淋浴。后续细分在数据和范围确认前沿用宽泛图标，本轮不要求区分咖啡餐厅或前台 IT。图标配文字，在 20–24 像素、灰度及 320/375 像素屏幕下比较。GLOSSARY.md 仅纳入已同意首版术语，后续目录保留本文。

| Attribute / 属性 | Treatment / 处理 |
| --- | --- |
| Access and affiliation / 使用条件与归属 | Public-facing, designated users, booking, faculty/building; separate from purpose and preserve exclusions / 面向公众、指定人群、预约、学院楼宇与用途分开，保留排除规则 |
| Study setting / 学习环境 | Quiet, collaboration and computers only with evidence; not permission or seat availability / 安静、协作、配电脑需依据，不代表许可或空位 |
| Toilets and accessibility / 卫生与无障碍 | Preserve supported sex/gender, accessible, squat and shower combinations; a lift does not prove an accessible route / 保留有依据的性别、无障碍、蹲式、淋浴组合，电梯不证明无障碍路线 |
| Capacity and equipment / 容量与设备 | Keep maximum capacity, equipment quantity and seat reports distinct; furniture is illustrative / 最大容量、设备数量和空位报告分别处理，家具仅示意 |
| Descriptions and aliases / 描述与同义词 | Attributes and search terms, including evidenced amenities; no general-purpose classification override / 用作属性和搜索词，包括有依据的设施信息，不通用覆盖分类 |

## 9. Team decisions and handoff / 团队决策与后续任务

Review the summary first; detailed rules below it explain edge cases. Each decision remains open until recorded by the team. Later vocabulary is retained, not approved for implementation.

先评审摘要，再按需要看边界细则。以下决定均待团队记录；后续词汇保留不表示批准开发。

- [ ] Agree seven browse groups. / 确认七个查找大类。
- [ ] Agree first-release subtypes in the reverse mapping. / 确认反向表中的首版子类。
- [ ] Agree native Study spaces default and known-conflict handling. / 确认原生学习默认资格及已知冲突处理。
- [ ] Agree display overrides for libraries and protected purposes. / 确认图书馆及受保护用途展示例外。
- [ ] Agree kitchen membership and empty-category fallbacks. / 确认厨房分组及空分类回退。
- [ ] Agree privacy, access, publication and non-destination exclusions. / 确认隐私、访问、发布及非目的地排除。
- [ ] Agree generic-label and specific-purpose conflict rules. / 确认通用名称及具体用途冲突规则。
- [ ] Agree category-level state/seat eligibility. / 确认类别状态座位资格。
- [ ] Retain Information Serv and the five generic toilet-category records pending checks. / Information Serv 与五条通用卫生分类记录继续待查。
- [ ] Agree the evidence/owner requirement before later refinements. / 确认后续细分前的证据与负责人要求。
- [ ] Record decisions on #300; update agreed first-release glossary terms. / 在 #300 记录决定，更新已同意首版术语。

The optional shortcut's accept/defer/reject decision, priority and release are recorded separately on #346. Neither its implementation nor agreement on every later subtype blocks #300 classification agreement.

快捷入口的接受、延期或拒绝、优先级及版本单独记录于 #346；其实现及全部后续细分的同意均不阻塞 #300 分类确认。

| Next issue / 后续任务 | Boundary / 边界 |
| --- | --- |
| #301 | Validate/preserve source fields and stable IDs; choose RoomKind changes or additional typed group/subtype fields, implement first-release exclusions, grouping, labels, reviewed overrides and shared study eligibility; reconcile search, counts, labels and furniture classification / 验证保留来源字段及稳定 ID，选择 RoomKind 调整或新增有类型的大类子类字段，实现首版排除分组名称、核实覆盖机制及共用学习资格，统一搜索计数标签及家具分类 |
| #302 | Design and developer-review first-release subtype icons, decorations and legend; defer later-only icon splits, with Figma link / 仅设计评审首版子类图标、装饰及图例，后续细分图标延后，附 Figma 链接 |
| #304 | Room-card fields and interaction design, state/seat display and submission rules, expiry and stale reports / 房间卡片字段交互、状态座位显示与提交规则、有效期及旧报告 |
| #307 | Agreed room-detail correction workflow, permissions, persistence and approval behaviour / 已同意的房间详情修正流程、权限、存储和审批行为 |
| #346 (proposed P1, not release-committed / 建议 P1，未承诺版本) | Decide shortcut scope/priority/release before assigning layout and mobile review; missing desk points and broader POI/area ingestion remain separate intake decisions, with no synthetic official records or expanded data permission / 先决定快捷入口范围、优先级和版本，再分配布局及手机评审；缺失前台点位及更多点位区域接入仍需单独决定，不伪造官方记录，不扩大数据授权 |

Do not close #300 just because the document merges. Approval of this proposal does not resolve outstanding on-site checks or decide #304/#307 implementation. No repair workflow, account design or data-permission change is introduced.

不能仅因文档合并就关闭 #300。批准提案不代表完成实地核查，也不决定 #304、#307 的实现。不新增维修流程、账号设计或数据权限变更。

## References / 参考

- [Implementation review / 落地评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6360364750)
- [Optional study shortcut / 可选学习入口 #346](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/346)

- [Category agreement / 分类任务 #300](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/300)
- [Discovery-rule review / 查找规则评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343981702)
- [Source-data review / 源数据评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343688780)
- [Initial review / 首次评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343030594)
- [Room-card design / 房间卡片 #304](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/304)
- [Room corrections / 房间修正 #307](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/307)
- [Prioritised research / 研究与优先级](../research/Orion_Pain_Points_and_Solutions_Prioritised.md)
- [Project workflow / 项目流程](../guides/from-goal-to-done.md)
- [Current shared terms / 当前术语](../../GLOSSARY.md)
