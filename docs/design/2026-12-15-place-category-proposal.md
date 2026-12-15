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

## 3. Category hierarchy / 分层分类

Use browsing group → subtype → place, with independent attributes. This replaces the earlier six-group, 17-category proposal. The groups below describe an information architecture, not 13 mandatory home-screen buttons or new values for the existing RoomKind enum. Show populated, relevant options progressively; keep internal areas out of ordinary discovery. The team can merge groups before implementation.

采用“查找大类 → 子类 → 地点”，另设独立属性。本版本替代此前的六组、17 类方案。下表是信息架构，不代表首页必须有 13 个按钮，也不直接规定现有 RoomKind 枚举。逐层显示当前范围内有内容且相关的选项，内部区域不进入普通查找入口。实施前团队仍可合并大类。

The broader runtime inspection found additional source types that currently fall back to other. Names can suggest a more specific purpose, but cannot establish access or seat eligibility. Some proposed subtypes require reviewed data and may be deferred. No raw records or actual room-name inventory is stored in this document.

较广范围的运行时核查发现，还有一些源类型目前统一落入 other。名称可提供细分用途线索，但不能证明访问权限或座位上报资格。部分建议子类需要经核实的数据，可延后实施。本文不保存原始记录或实际房间名称清单。

### A. Groups and subtypes / 大类与子类

| Browsing group / 查找大类 | Proposed subtypes / 建议子类 |
| --- | --- |
| Study and libraries / 学习与图书馆 | Open-plan study area / 开放式学习区; Individual study room / 独立学习室; Group study room / 小组学习室; Library / 图书馆 |
| Teaching and meetings / 教学与会议 | Classroom / 普通教室; Lecture theatre / 阶梯教室; Seminar or tutorial room / 研讨或辅导室; Training room / 培训室; Meeting room / 会议室 |
| Computing and specialist spaces / 计算机与专业空间 | Computer room / 计算机房; Teaching lab / 教学实验室; Research lab / 研究实验室; Music space / 音乐空间; Media space / 媒体空间; Workshop / 工作坊 |
| Student services / 学生服务 | Information or help desk / 综合咨询台; Building reception / 楼宇前台; Faculty reception / 学院前台; Student Hub / 学生事务中心; IT help desk / IT 服务台; Other administrative service / 其他行政服务 |
| Health and support / 健康与支持 | Health service / 医疗服务; Counselling / 心理咨询; Pharmacy / 药房; Disability support / 残障支持; Parenting or breastfeeding space / 育儿或哺乳空间; Prayer space / 祈祷空间; Dedicated quiet space / 专用安静空间 |
| Food and shopping / 餐饮与购物 | Café / 咖啡厅; Tea and drink shop / 茶饮店; Restaurant / 餐厅; Fast food or takeaway / 快餐或外带; Bar / 酒吧; Grocery or convenience store / 食品或便利店; Other retail / 其他零售 |
| Everyday facilities / 生活设施 | Student kitchen / 学生厨房; Drinking water / 饮水点; Microwave / 微波炉; Printing, copying and scanning / 打印、复印与扫描; Vending machine / 自动售货机; Postal service / 邮政服务; ATM / 自动取款机 |
| Toilets and showers / 卫生设施 | Toilet / 卫生间; Shower / 淋浴间; Combined toilet and shower / 卫生间兼淋浴 |
| Sport and community / 运动与社区 | Gym / 健身房; Sports venue / 运动场馆; Esports space / 电竞空间; Public lounge / 公共休息区; Student club space / 学生社团空间; Dedicated community space / 专用社区空间; Cultural space / 文化空间 |
| Access and transport / 通行与交通 | Entrance / 入口; Lift / 电梯; Stairs / 楼梯; Ramp / 坡道; Lobby / 大厅; Corridor / 走廊; Vehicle parking / 汽车停车; Bike storage / 单车存放 |
| Safety and help / 安全与帮助 | Campus security / 校园安保; First-aid service point / 急救服务点; Verified AED equipment / 经核实的 AED 设备 |
| Offices and internal areas / 办公与内部区域 | Office / 办公室; Storage / 储藏室; Plant or equipment room / 设备或机房; Internal ancillary area / 内部辅助区域 |
| Other and unverified / 其他与待核实 | Unspecified purpose / 用途不明; Unverified use / 用途待核实 |

Keep a general subtype when the finer distinction is unsupported, such as Study space, Food venue, Kitchen, Teaching space, Specialist lab, Reception or Sport facility. Do not force a guessed leaf category. A café serving meals may have a primary subtype and a verified additional use. A public lounge is not automatically a study space.

无法支持更细区分时，保留“学习空间”“餐饮地点”“厨房”“教学空间”“专业实验室”“前台”“运动设施”等宽泛子类，不强行猜测最细类别。提供餐食的咖啡厅可有一个主要子类及经核实的附加用途。公共休息区不自动视为学习空间。

### B. Source mapping / 来源对应

Direct means a source type supports the broad use, not that public access or the finest subtype is verified. Name-led refinement is a review candidate; a verified correction takes precedence. Type/name conflicts remain unverified until resolved.

“直接对应”只表示来源支持大致用途，不代表公开可用或最细子类已经确定。依据名称细分属于待核查候选；已核实的修正优先。类型和名称冲突时，核实前保留待确认状态。

| Source type / 源类型 | Initial destination / 初始归类 | Refinement and limits / 细分与限制 |
| --- | --- | --- |
| Study spaces | Study and libraries → Study space / 学习与图书馆 → 学习空间 | Area, individual or group only with evidence; access checked separately / 有依据再分开放区、独立室或小组室，另查访问条件 |
| Library | Study and libraries → Library / 学习与图书馆 → 图书馆 | Not a whole-library seat report / 不提供整馆空位推断 |
| Teaching spaces; Lecture theatres | Teaching and meetings / 教学与会议 | Lecture theatre is explicit; classroom, seminar, training and meeting require clearer names or review / 阶梯教室可明确对应，其他细分依名称或核查 |
| Computer labs | Computing → Computer room / 计算机空间 → 计算机房 | No assumption of public access / 不推断公众可用 |
| Laboratories; Lab-Research; Lab-Postgrad; Lab-Undergrad; Lab-Music; Lab-Media | Computing and specialist spaces / 计算机与专业空间 | Preserve explicit research/music/media purpose; verify teaching use; postgraduate is an access qualifier, not a public computer-room category / 保留明确研究、音乐、媒体用途，教学用途需核实，研究生限定是访问条件 |
| Information Serv; Student hubs | Student services when purpose is consistent; otherwise Unverified use / 用途一致时归学生服务，否则用途待核实 | Names may indicate IT help, reception or study; never bulk-convert hubs to study / 名称可提示 IT、前台或学习用途，不能整批改成学习区 |
| Accommodation Reception | Student services → Reception, if on an eligible visible floor / 允许展示的楼层上归学生服务 → 前台 | Never reveal a hidden residential floor / 不暴露住宿隐藏楼层 |
| Health and counselling; Pharmacy | Health and support / 健康与支持 | Split health/counselling only if evidence distinguishes them; Pharmacy is explicit / 有依据再拆医疗与咨询，药房可直接对应 |
| Disability services; Parent Space | Health and support → Dedicated support subtype / 健康与支持 → 专用支持子类 | Never general study seats / 禁止作为普通自习空位 |
| Cafes and Restaurants | Food and shopping → Food venue / 餐饮与购物 → 餐饮地点 | Café, tea, restaurant or takeaway require evidence; shop names alone may be ambiguous / 咖啡、茶饮、餐厅、快餐需依据，不能仅凭店名猜测 |
| Groceries; Bars | Food and shopping → Grocery or convenience store; Bar / 餐饮与购物 → 食品便利店、酒吧 | Other retail is a proposed extension, not established by Groceries / 其他零售是扩展方向，不能由 Groceries 直接推断 |
| Kitchen | Everyday facilities → Kitchen / 生活设施 → 厨房 | Verify student use; staff tea rooms are not student kitchens / 核实学生可用，员工茶水间不归学生厨房 |
| Post; ATM | Everyday facilities → Postal service; ATM / 生活设施 → 邮政、ATM | Preserve service identity / 保留服务名称 |
| Female; Male; Unisex; Accessible; Gender Diverse; Shower; Squat | Toilets and showers / 卫生设施 | Preserve explicit shower type and source attributes; combined subtype requires evidence / 保留淋浴类型及来源属性，合用子类需依据 |
| Gyms | Sport and community → Sport facility / 运动与社区 → 运动设施 | Gym, sports venue or esports only where supported; conflicting names require review / 有依据再分健身、场馆、电竞，名称冲突需核查 |
| Student spaces | Other and unverified pending purpose review / 核实前归其他与待核实 | Can become a specific community subtype; never assume study / 可核实为具体社区空间，不默认学习用途 |
| Elevator; Stairs | Access and transport → Lift; Stairs / 通行与交通 → 电梯、楼梯 | Not evidence of a complete accessible route / 不证明整条路线无障碍 |
| Bike Store; Parking For Vehicles | Access and transport → Bike storage; Vehicle parking / 通行与交通 → 单车存放、汽车停车 | Access restrictions remain / 保留使用限制 |
| Emergency | Safety and help, only after purpose review / 核实后归安全与帮助 | Security, first aid and AED are different; do not infer AED / 安保、急救、AED 不同，禁止推断 AED |
| Office Accommodation | Offices and internal areas → Office / 办公与内部区域 → 办公室 | A reception-like name is a candidate service destination, not automatic public access / 前台名称提示服务用途，但不自动公开 |
| General Facility | Other and unverified / 其他与待核实 | Names suggest meeting, kitchen, lounge, first aid or cultural/support use; require refinement review / 名称可能提示会议、厨房、休息、急救、文化或支持用途，需核实细分 |
| Ancillary Area; Unclassified Facilities | Other and unverified / 其他与待核实 | May be storage, workshop, tea room, parking or equipment area; neither automatically public nor automatically internal / 可能是储藏、工作坊、茶水间、停车或设备区域，不一概公开或一概内部 |
| Non Usable Area; Nonasgn Rentable | Other and unverified; retain geometry role separately / 其他与待核实，几何用途单独保留 | May include lobby, corridor, ramp, plant or void; do not treat every record as a destination / 可能含大厅、走廊、坡道、设备或空洞，不把每条当作目的地 |
| Lab-Circulation spaces | Circulation candidate pending review / 待核实的通行区域候选 | Not a usable lab by default / 不默认可使用实验室 |
| Void 2.0 test | Non-destination geometry pending confirmation / 待确认的非目的地区域 | Do not advertise as a room; do not discard geometry blindly / 不作为房间推荐，也不盲删几何 |
| Unknown source types / 未知类型 | Other and unverified / 其他与待核实 | Keep original name, source type and existing privacy exclusions / 保留原名、来源类型及现有隐私排除规则 |

Water, microwaves, printers and vending remain separate equipment records. Entrance and ramp subtypes may require a different source layer; prayer, retail, first-aid and AED subtypes need verified records. Their inclusion in the hierarchy does not assert complete coverage or authorise new ingestion.

饮水、微波炉、打印机及售货机仍是独立设备记录。入口和坡道可能来自其他数据层；祈祷、零售、急救及 AED 子类需有核实记录。列入架构不代表数据完整，也不授权新增数据接入。

### C. Classification precedence / 分类优先顺序

1. Apply existing hidden-floor, childcare and restricted-place exclusions first. / 首先执行现有隐藏楼层、幼教和受限地点排除规则。
2. Apply a reviewed purpose correction if one exists. / 存在经审核的用途修正时优先采用。
3. Use a consistent explicit source type; refine only as far as evidence supports. / 采用一致且明确的源类型，只细分到证据支持的程度。
4. For broad types, use names/descriptions to propose a subtype for review. For conflicts, keep the original name and show Unverified use under Other and unverified. / 宽泛类型结合名称和描述提出待核查子类；冲突时保留原名，归其他与待核实，并显示用途待核实。

Do not implement a universal keyword rule such as study → public study space or computer → public computer room. Keep the resolved hierarchy consistent across search, cards, map labels and icons.

不要实施“含 study 就是公共学习空间”或“含 computer 就是公共计算机房”的通用关键词规则。搜索、卡片、地图标签和图标统一使用最终分层分类。

### D. State and seats / 状态与座位

| Place or equipment / 地点或设备 | Proposed reporting / 建议上报规则 |
| --- | --- |
| Verified designated public study space / 已核实的指定公共学习空间 | Open/Closed/Unknown; accept and display seats only while currently Open / 可报开放、关闭、未知；仅当前开放时接受及显示座位 |
| Library, public-facing student/health service, food/shop, public kitchen, toilet/shower or public sport facility / 图书馆、面向公众的学生或健康服务、餐饮商店、公共厨房、卫生或运动设施 | Open/Closed/Unknown where applicable and verified; no seat reporting from this category alone / 用途和访问条件已核实时可报开放状态，仅此分类不启用座位上报 |
| Computer room / 计算机房 | Open/Closed/Unknown only with verified access; no seats initially / 核实访问条件后可报开放状态，首版不报座位 |
| Teaching, meeting, specialist, support/community, circulation, safety, office/internal and unverified places / 教学、会议、专业、专用支持或社区、通行、安全、办公内部及待核实地点 | Details initially; specialised reporting requires a separate decision / 首版仅详情，专门上报另行决定 |
| Added equipment / 补充设备 | Existing working/presence reporting remains separate from room opening / 沿用独立设备工作和存在状态，不与房间开放混用 |

Open is an operational state, not permission to enter. Seats mean Many/Few/No seats, not maximum capacity. Prayer rooms, community spaces and disability resource rooms stay out of the Study space filter, including mixed-use places. Excluded/restricted places retain all existing restrictions.

开放是运行状态，不是进入许可。座位指多、少、无，不是最大容量。祈祷室、社区空间和残障资源室，包括多用途地点，均不得进入学习空间筛选。排除或受限地点保留全部现有限制。

Review example for #301: a Student hubs room named “Study area” with no verified purpose stays Other and unverified → Unverified use, retains its name, and has state and seats disabled. Once designated public study use is verified, classify it as Study space and apply the study eligibility rules.

#301 评审示例：源类型为 Student hubs、名为“Study area”但用途未核实的房间，归“其他与待核实 → 用途待核实”，保留名称，不启用状态和座位。核实为指定公共学习用途后，归学习空间并执行学习资格规则。

Review example for #304: Closed or Unknown hides the previous seat report and rejects new seat submissions. Reopening must not automatically revive an old seat report. Agree expiry and the need for a fresh report in #304. A library being Open does not enable reports for its study areas: each area needs its own eligibility and current Open state.

#304 评审示例：关闭或未知时隐藏旧座位报告，并拒绝新座位提交。重新开放不能自动恢复旧座位报告；有效期及新报告规则由 #304 确定。图书馆开放不自动启用馆内学习区座位报告，每个区域需独立满足资格且当前开放。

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

Defer adding missing service desks until the team agrees how to represent a point inside a room. Any later supplemental destinations must be verified; do not invent official map records. The present added-facility types do not cover service desks explicitly. Agree a shared contract and separate implementation scope before adding them. This document proposes the category, not a completed submission feature.

地图遗漏服务台的新增应延后，待团队确定房间内点位的表示方式；后续补充地点必须核实，不能伪造官方地图记录。当前新增设施类型没有明确覆盖服务台；新增前需商定共享数据结构和独立实施范围。本文只建议分类，不表示补充入口已经实现。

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

| Group / 大类 | Subtype icon direction / 子类图标方向 |
| --- | --- |
| Study and libraries / 学习与图书馆 | Book, individual desk, group table, bookshelf / 书、独立书桌、小组桌、书架 |
| Teaching and meetings / 教学与会议 | Board, lecture seating, meeting table / 教学板、阶梯座位、会议桌 |
| Computing and specialist spaces / 计算机与专业空间 | Monitor, flask, music note, camera, tools / 显示器、烧瓶、音符、相机、工具 |
| Student services / 学生服务 | Information, reception counter, IT support / 信息符号、前台、IT 支持 |
| Health and support / 健康与支持 | Health, counselling, pharmacy and distinct purpose labels / 医疗、咨询、药房及明确专用标签 |
| Food and shopping / 餐饮与购物 | Cup, drink, cutlery, takeaway, bar, grocery bag, storefront / 咖啡杯、饮料、餐具、外带、酒吧、购物袋、店铺 |
| Everyday facilities / 生活设施 | Kitchen, water, microwave, printer, vending, post, ATM / 厨房、水、微波炉、打印机、售货机、邮政、ATM |
| Toilets and showers / 卫生设施 | WC, shower, combined label; attributes alongside / WC、淋浴、合用标签，另列属性 |
| Sport and community / 运动与社区 | Sport, game controller, lounge, community or culture label / 运动、手柄、休息、社区或文化标签 |
| Access and transport / 通行与交通 | Entrance, lift arrows, steps, ramp, parking, bicycle / 入口、电梯箭头、阶梯、坡道、停车、自行车 |
| Safety and help / 安全与帮助 | Security, first aid, verified AED with explicit text / 安保、急救、核实 AED 并配文字 |
| Offices and internal areas / 办公与内部区域 | Office, storage, equipment; not promoted as public destinations / 办公、储藏、设备，不作为公共目的地推荐 |
| Other and unverified / 其他与待核实 | Neutral pin and visible Unverified use label / 中性定位针和可见用途待核实标签 |

These are candidates, not validated icons. #302 should compare critical pairs at 20–24 px, in greyscale, on 320/375 px screens; review with a developer and record the Figma link. Use lightweight 3D signs where appropriate; do not imply measured furniture or seats.

以上是候选方向，尚未验证识别效果。#302 应在 20–24 像素、灰度和 320/375 像素屏幕下比较易混类别，经开发者评审并记录 Figma 链接。3D 可采用轻量标识，不暗示家具或座位经过实际测量。

## 8. Independent attributes and equipment / 独立属性与设备

Attributes refine a place without multiplying categories. Multiple attributes may coexist and must retain their evidence and uncertainty. Unknown is not a negative claim.

属性用于补充地点，不无限增加类别。多个属性可同时存在，须保留依据和不确定性；未知不表示不具备。

| Attribute / 属性 | Examples and limits / 示例与限制 |
| --- | --- |
| Study setting / 学习环境 | Quiet, collaborative, computers; only when evidenced / 安静、协作、配电脑，均需依据 |
| Access / 使用条件 | Public-facing, designated users, booking required; restricted-place exclusions still apply / 面向公众、指定人群、需要预约，仍执行受限地点排除 |
| Accessibility / 无障碍 | Verified step-free entrance or accessible toilet; lift presence does not prove an accessible route / 核实的无台阶入口、无障碍卫生间；电梯不证明路线无障碍 |
| Toilet provision / 卫生间信息 | Preserve Female, Male, Unisex, Gender Diverse, Accessible and Squat source information; support combinations when evidenced / 保留女性、男性、通用、多元性别、无障碍、蹲式来源信息，有依据时组合 |
| Affiliation / 归属 | Faculty, building or service; not a substitute for purpose / 学院、楼宇或服务机构，不替代用途 |
| Capacity and quantity / 容量与数量 | Maximum capacity, equipment quantity and reported free seats are separate / 最大容量、设备数量、报告空位分别维护 |
| Provenance / 依据 | Source type, reviewed correction and last verification date / 来源类型、审核修正、最近核实日期 |

Equipment remains separate from its containing room. A kitchen may contain several microwaves and water points without becoming several rooms. Browsing groups can include both places and equipment, but each result must retain its record kind and reporting rules. Postal service belongs to Everyday facilities even if the source previously mapped it to service. AED and missing service-desk records require separate scope and data-contract approval.

设备与所属房间分开。厨房里有多台微波炉和饮水设备，不代表多个房间。查找分组可同时包含地点和设备，但每个结果保留记录种类及上报规则。邮政归生活设施，即使来源此前被映射为服务。AED 与缺失服务台记录需另行确认范围和数据结构。

## 9. Decisions requested / 请团队评审

- [ ] Accept, rename, merge or defer the browsing groups and detailed subtypes in section 3; decide which are in this sprint. / 接受、改名、合并或延后第 3 节大类与子类，并确定本轮范围。
- [ ] Agree source mappings, review-required subtypes, type/name conflict handling and non-destination geometry treatment. / 确认来源对应、待核实子类、类型名称冲突及非目的地区域处理。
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
