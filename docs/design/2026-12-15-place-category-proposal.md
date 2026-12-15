# Place Category Proposal / 地点分类提案

**Status / 状态:** Draft for team review; not an approved specification. / 团队评审草稿，尚未批准。

**Date / 日期:** 15 December 2026 / 2026 年 12 月 15 日
**Related issues / 关联任务:** [#300](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/300), #301, #302, #304, #307

## 1. Purpose and scope / 目的与范围

Agree the categories students use to find places, how source types map to them, and which categories can show state or seats. This proposal supplies the decisions needed by #300. It does not implement categories or complete the issue before team agreement.

确定学生查找地点时使用的分类、学校数据类型的对应关系，以及哪些类别可以显示开放状态或座位。本提案用于讨论 #300 所需决策；不实施功能，也不在团队确认前视为任务完成。

The supplied email screenshot is a scope reference, not an approved feature list. Its search, student services, everyday amenities and specialist resources inform this proposal. Repair management, administration, navigation and multi-campus support are separate features, not room categories.

邮件截图仅作为范围参考，不是已批准的功能清单。本提案参考其中的搜索、学生服务、生活设施及专业资源。维修管理、后台管理、导航和多校区支持属于独立功能，不作为房间分类。

## 2. Why the current categories need review / 为什么要调整

The current adapter has ten kinds: study, teaching, lab, toilet, food, service, office, lift, stairs and other. Library, student services and several unrelated uses share service; computer rooms and specialist labs share lab.

当前适配器有十类：学习、教学、实验室、卫生间、餐饮、服务、办公室、电梯、楼梯及其他。图书馆、学生服务和若干不同用途混在“服务”中；计算机房与专业实验室也混为一类。

A read-only runtime inspection found study-named places under Information Serv and Student hubs. No raw University map records, room lists, geometry or screenshots are included here. The upstream reason for those source types is unknown.

运行时只读核查发现，部分名称为学习区的地点被归在 Information Serv 或 Student hubs 下。本文不包含学校原始地图记录、房间清单、几何数据或截图。上游为何这样分类仍未知。

The app currently uses source type for classification, place name for some 3D furniture, and different wording in floor summaries and cards. A study-looking area can therefore display Service room or be absent from the study filter.

目前，分类依据源类型，部分 3D 家具依据名称，楼层概述与卡片的用词也不同。因此，看起来是学习区的地方可能显示为 Service room，或不出现在学习空间筛选中。

Evidence / 代码依据: [adapter](../../web/src/map/adapter.ts), [furniture](../../web/src/map/floor3d/diorama/furniture.ts), [labels](../../web/src/shared/placeLabels.ts), [floor overview](../../web/src/features/places/floorOverview.ts), [eligibility](../../web/src/shared/placeEligibility.ts).

## 3. Proposed categories / 建议分类

Use six browsing groups containing 17 specific categories. Groups organise discovery; they are not additional room types. Show relevant populated categories progressively rather than 17 permanent home-screen chips. The list below is a proposal to review, not a requirement to implement every category this sprint.

建议使用六个查找分组，包含 17 个具体类别。分组用于组织入口，不是额外房间类型。逐层展示当前范围内有内容的类别，不在首页常驻 17 个按钮。下表待评审，不代表本轮必须实现全部类别。

| Browsing group / 查找分组 | Categories / 具体类别 |
| --- | --- |
| Study and teaching / 学习与教学 | Study space / 学习空间; Library / 图书馆; Teaching room / 教学空间; Computer room / 计算机房; Specialist lab / 专业实验室 |
| Food and everyday needs / 餐饮与生活 | Kitchen / 厨房; Food and shops / 餐饮与商店; Toilets and showers / 卫生间与淋浴 |
| Student support / 学生支持 | Student services / 学生服务; Health and wellbeing / 健康与身心支持; Dedicated support space / 专用支持空间 |
| Recreation and community / 运动与社区 | Sport and recreation / 运动休闲; Community space / 社区空间 |
| Getting around / 楼内通行 | Lift / 电梯; Stairs / 楼梯 |
| Other destinations / 其他地点 | Office / 办公室; Other place / 其他地点 |

### Source mapping and state policy / 来源对应与状态规则

“Open/Closed/Unknown” describes reported access at that time, not permission for everyone to enter. Seats mean Many/Few/No seats, not maximum capacity. All state choices below need team approval; expiry is a separate #304 decision.

“开放／关闭／未知”描述报告时的开放情况，不代表所有人都有进入权限。座位指“多／少／无”，不是最大容量。以下状态建议均待团队确认；有效期由 #304 另行决定。

| Category / 类别 | Source types already handled by the adapter / 现有来源类型 | Proposed state / 建议状态 | Seats / 座位 |
| --- | --- | --- | --- |
| Study space / 学习空间 | Study spaces; reviewed study-use exceptions / 经核实的学习用途例外 | Open/Closed/Unknown for designated public study spaces / 指定公共学习空间可报开放状态 | Only designated public study spaces / 仅指定公共学习空间 |
| Library / 图书馆 | Library | Open/Closed/Unknown / 开放、关闭、未知 | No whole-library inference; separately designated study areas only / 不推断整馆空位，仅独立确认的学习区可报 |
| Teaching room / 教学空间 | Teaching spaces; Lecture theatres | Details initially / 首版仅详情 | No / 否 |
| Computer room / 计算机房 | Computer labs | Open/Closed/Unknown only with verified access conditions / 核实访问条件后可报开放状态 | No initially / 首版否 |
| Specialist lab / 专业实验室 | Laboratories; Lab-Research; Lab-Postgrad; Lab-Undergrad; Lab-Music; Lab-Media | Details initially; preserve restrictions / 首版仅详情，保留限制 | No / 否 |
| Kitchen / 厨房 | Kitchen | Open/Closed/Unknown where publicly usable / 公开可用时可报开放状态 | No / 否 |
| Food and shops / 餐饮与商店 | Cafes and Restaurants; Groceries; Bars | Open/Closed/Unknown; hours separate / 可报开放状态，营业时间另列 | No / 否 |
| Toilets and showers / 卫生间与淋浴 | Female; Male; Unisex; Accessible; Gender Diverse; Shower; Squat | Open/Closed/Unknown; preserve subtypes / 可报开放状态，保留子类型 | No / 否 |
| Student services / 学生服务 | Information Serv; Post; Accommodation Reception; Student hubs only when service purpose is established / Student hubs 需确认服务用途 | Open/Closed/Unknown for public-facing services / 面向公众的服务可报开放状态 | No / 否 |
| Health and wellbeing / 健康与身心支持 | Health and counselling; Pharmacy | Open/Closed/Unknown; not service or appointment availability / 可报开放状态，不表示可立即接受服务或有预约名额 | No / 否 |
| Dedicated support space / 专用支持空间 | Disability services; Parent Space; prayer subtype only with verified purpose / 祈祷空间需核实用途 | Details and access conditions initially / 首版仅详情与使用条件 | Never / 禁止 |
| Sport and recreation / 运动休闲 | Gyms | Open/Closed/Unknown with access conditions / 可报开放状态，另列使用条件 | No / 否 |
| Community space / 社区空间 | Student spaces only after purpose review / 需核实用途 | Details initially / 首版仅详情 | Never / 禁止 |
| Lift / 电梯 | Elevator | Details initially; agree fault reporting separately / 首版仅详情，故障上报另议 | No / 否 |
| Stairs / 楼梯 | Stairs | Details initially; closures separate / 首版仅详情，临时封闭另议 | No / 否 |
| Office / 办公室 | Office Accommodation | Details initially / 首版仅详情 | No / 否 |
| Other place / 其他地点 | ATM; Bike Store; Emergency; unknown or ambiguous types / 未知或含义不明的类型 | Details initially; retain name and subtype / 首版仅详情，保留原名与子类型 | No / 否 |

Student hubs and Student spaces are not automatically study spaces or community spaces. Preserve an ambiguous source label until reviewed. Emergency must not be interpreted as AED. Unknown types fall back to Other without inventing a purpose. Categories do not override hidden-floor or restricted-place rules.

Student hubs 和 Student spaces 不能自动视作学习区或社区空间。含义不明时保留来源标签，等待核查。不能把 Emergency 当成 AED。未知类型归入其他，不猜测用途。分类不能绕过隐藏楼层或受限地点规则。

## 4. Study area and Study space / 学习区名称统一

Use Study space as the category for verified designated study places, whether their original name says Study area or Study space. Keep the original name. Quiet, group work and computers are attributes when supported by evidence, not separate copies of the category.

经核实的指定学习地点，不论原名写 Study area 还是 Study space，类别统一为 Study space，原名保留。有依据时，将安静、小组讨论、配电脑作为属性，不另造重复类别。

Do not convert every Student hub, library or name containing study. A postgraduate study space may still be a study space but must retain its restrictions and must not be advertised as public spare seats. Prayer rooms, community spaces and disability resource rooms never become general study-seat listings.

不能把所有 Student hub、图书馆或名称含 study 的地点都转换。研究生学习空间仍可能属于学习空间，但必须保留访问限制，不能作为公共空位推荐。祈祷室、社区空间和残障资源室不得列为普通自习座位。

Classification, search filters, card labels and category icons should share the resolved category. Furniture is illustrative and must not establish access, capacity or available seats.

分类、搜索筛选、卡片标签及类别图标应共用最终分类。家具仅作示意，不能作为访问权限、容量或空位的依据。

## 5. Information centres and reception / 咨询中心与前台

Include Information/help desk and Reception as named subtypes under Student services. Keep the specific building or faculty context and access conditions. A reception desk may be a point inside a room rather than a separate room.

学生服务下包含 Information/help desk（咨询服务台）与 Reception（接待前台）子类型。保留所属楼宇或学院及访问条件。前台可能是房间内的一个点，不一定是独立房间。

Missing service desks need verified supplemental destinations; do not invent official map records. The present added-facility types do not cover service desks explicitly. Agree a shared contract and separate implementation scope before adding them. This document proposes the category, not a completed submission feature.

地图遗漏的服务台需要经核实的补充地点，不能伪造官方地图记录。当前新增设施类型没有明确覆盖服务台；新增前需商定共享数据结构和独立实施范围。本文只建议分类，不表示补充入口已经实现。

## 6. Changing and mixed uses / 用途变化与多用途

Separate identity and location from purpose and access. Keep the source classification as provenance. Propose reviewed purpose corrections in our own data, linked to the stable place identity; never write changes back to MapsIndoors.

将地点身份与位置、用途、访问条件分开。保留来源分类作为依据。建议在自己的数据中维护经审核的用途修正，关联稳定地点身份，不回写 MapsIndoors。

A long-term conversion changes the purpose after review. A temporary closure or activity changes a time-limited state or notice. A multi-use place can have a primary browsing category and additional verified uses; a teaching-and-study label alone must not enable public seat reporting.

长期改造经审核后修改用途；临时关闭或活动使用有时效的状态或通知。多用途地点可有一个主要查找类别及额外核实用途；仅标记“教学兼学习”不能自动开启公共空位上报。

Maintenance proposal: students suggest changes, the team approves or rejects them, and cards show provenance and last verification date. Start with the pilot building and corrections reported by users. Do not require an exhaustive campus survey. Room corrections extend the existing facility approval approach but are not implemented yet.

维护建议：学生提交修改建议，团队审核，卡片显示来源与最近核实日期。先维护试点楼和用户发现的问题，不要求全面巡查校园。房间修改可复用现有设施审核思路，但尚未实现。

#300 decides these principles only. Editable fields and expiry belong to #304; room correction implementation belongs to #307. The team must reconcile any change to the current rule that official place identity and details come only from the map before implementation.

#300 只确定原则。可修改字段及有效期属于 #304；房间修正实施属于 #307。实施前，团队需明确是否调整当前“官方地点身份和详情仅来自学校地图”的规则。

## 7. Visual direction / 视觉方向

Use an icon plus an explicit label, consistently across filters, lists, cards and the floor legend. Colour supports recognition; it does not replace labels or encode access. Keep status colours distinct from category styling.

筛选、列表、卡片及楼层图例统一使用“图标＋明确名称”。颜色辅助识别，不替代文字，也不代表访问权限。类别样式不应混淆状态颜色。

| Category / 类别 | Icon direction / 图标方向 |
| --- | --- |
| Study space / 学习空间 | Open book / 打开的书 |
| Library / 图书馆 | Books on a shelf / 书架上的书 |
| Teaching room / 教学空间 | Presentation board / 教学板 |
| Computer room / 计算机房 | Monitor / 显示器 |
| Specialist lab / 专业实验室 | Flask / 实验烧瓶 |
| Kitchen / 厨房 | Cooking pot / 锅 |
| Food and shops / 餐饮与商店 | Cup or storefront subtype / 杯子或店铺子类型 |
| Toilets and showers / 卫生间与淋浴 | WC or shower subtype / WC 或淋浴子类型 |
| Student services / 学生服务 | Information symbol; reception subtype retains label / 信息符号，前台保留文字子类型 |
| Health and wellbeing / 健康与身心支持 | Heart with pulse / 心形与脉搏 |
| Dedicated support space / 专用支持空间 | Supporting hands with explicit purpose label / 托举双手，明确具体用途 |
| Sport and recreation / 运动休闲 | Dumbbell / 哑铃 |
| Community space / 社区空间 | People / 人群 |
| Lift / 电梯 | Enclosed vertical arrows / 框内上下箭头 |
| Stairs / 楼梯 | Steps / 阶梯 |
| Office / 办公室 | Briefcase / 公文包 |
| Other place / 其他地点 | Neutral pin with original name / 中性定位针与原名 |

These are candidates, not validated icons. #302 should compare critical pairs at 20–24 px, in greyscale, on 320/375 px screens; review with a developer and record the Figma link. Use lightweight 3D signs where appropriate; do not imply measured furniture or seats.

以上是候选方向，尚未验证识别效果。#302 应在 20–24 像素、灰度和 320/375 像素屏幕下比较易混类别，经开发者评审并记录 Figma 链接。3D 可采用轻量标识，不暗示家具或座位经过实际测量。

## 8. Separate attributes and equipment / 独立属性与设备

- Equipment / 设备: microwave, water, printer and vending retain their own records and states; a kitchen containing them is still one place. AED needs verified data and separate scope approval. / 微波炉、饮水设备、打印机和售货机保留独立记录及状态；厨房仍是一个地点。AED 需核实数据和另行确认范围。
- Accessibility / 无障碍: retain accessible-toilet subtype; step-free access and route accessibility need separate verified facts. A lift alone does not prove an accessible route. / 保留无障碍卫生间子类型；无台阶入口和路线可达性需独立核实，不能仅凭电梯推断。
- Faculty / 学院: affiliation is an attribute, not a replacement for lab, office or teaching type. / 学院归属是属性，不替代实验室、办公室或教学类别。
- Capacity / 容量: maximum capacity, equipment quantity and reported free seats are distinct. / 最大容量、设备数量与报告空位分别维护。

## 9. Decisions requested / 请团队评审

- [ ] Accept, rename, merge or defer the 17 categories and six browsing groups. / 接受、改名、合并或延后上述类别及分组。
- [ ] Agree source mappings, ambiguous-type handling and study-use exceptions. / 确认来源对应、含义不明类型及学习用途例外的处理。
- [ ] Agree which categories have Open/Closed/Unknown and which may show seats. / 确认哪些类别可报开放状态、哪些可报座位。
- [ ] Agree information/help desk and reception subtypes, including missing-map destinations. / 确认咨询台、前台子类型及地图遗漏地点的处理方向。
- [ ] Agree purpose-change principles and reconcile the official-details rule before implementation. / 确认用途维护原则，并在实施前协调官方详情规则。
- [ ] After agreement, record the decision on #300 and add accepted terms to GLOSSARY.md. / 同意后将决定记录到 #300，并补充已接受的术语。

Do not close #300 merely because this document merges. Team agreement and the glossary update are still required. No application code, schema or API changes are included in this proposal.

不能仅因文档合并就关闭 #300；仍需团队确认和术语表更新。本提案不包含应用代码、数据库或 API 改动。

## References / 参考

- [Sprint 2 build scope / 开发范围](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/292)
- [Category agreement / 分类任务](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/300)
- [Prioritised research / 研究与优先级](../research/Orion_Pain_Points_and_Solutions_Prioritised.md)
- [Project workflow / 项目流程](../guides/from-goal-to-done.md)
- [Current shared terms / 当前术语](../../GLOSSARY.md)
