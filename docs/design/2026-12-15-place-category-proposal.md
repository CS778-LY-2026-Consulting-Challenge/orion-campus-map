# Place Category Proposal / 地点分类提案

**Status / 状态:** Revised draft for team review; not an approved specification. / 修订评审草稿，尚未批准。

**Date / 日期:** 15 December 2026 / 2026 年 12 月 15 日

**Related issues / 关联任务:** [#300](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/300), #301, #302, #304, #307

## 1. Purpose and scope / 目的与范围

Agree the browsing groups, detailed subtypes, display labels, discovery exclusions and category-level eligibility for state and seats required by #300. Preserve detailed subtypes while aligning the top level with the University's eight browse groups. This replaces the earlier six-group and 13-group drafts; it does not add eight mandatory home-screen buttons or change the application's RoomKind enum.

确定 #300 所需的查找分组、细致子类、展示名称、查找排除规则，以及类别层面的状态与座位资格。保留细致子类，上层对齐学校的八个查找分组。本版本替代此前六组和十三组草稿；不要求首页固定展示八个按钮，也不修改应用的 RoomKind 枚举。

#300 does not decide state expiry, Closed/Unknown transitions, seat-report submission behaviour, editable room fields, correction storage or approval permissions. Those belong to #304 and #307. #302 owns final icon design. No application code, schema, ingestion or API changes are included here.

#300 不决定状态有效期、关闭或未知时的转换、座位提交行为、房间可修改字段、修正存储或审批权限；这些属于 #304、#307。最终图标设计属于 #302。本文不包含应用代码、数据库、数据接入或 API 改动。

## 2. Evidence and limitations / 依据与限制

This revision uses the [first review](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343030594), the [source-data review](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343688780), the current adapter and the linked issue requirements. A supplementary read-only check of City Campus category/type/status combinations confirmed that categories can be multiple or empty. It did not independently repeat every count or on-site check in the review. The unlinked email screenshot is no longer used as a formal source.

本修订依据[首次评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343030594)、[源数据评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343688780)、现有适配器及关联任务要求。另一次 City Campus 分类、类型和发布状态组合的只读核查确认，categories 可多选也可为空；没有独立复查评审中的所有数量或实地情况。不再将未提供公开链接的邮件截图作为正式依据。

The adapter currently admits only locationType room into room listings, explicitly maps 38 source types and discards categories and status during conversion. Some source types still fall into other. Source categories, record kinds and publication status need to be preserved and validated at the input boundary by #301 before these rules can be implemented. Preserve existing childcare, residential-floor and restricted-place exclusions.

当前适配器只将 locationType 为 room 的记录纳入房间列表，明确映射 38 种源类型，转换时未保留 categories 和 status；另有类型落入 other。实施这些规则前，#301 需在输入边界验证并保留分类、记录种类和发布状态。现有幼教、住宿楼层与受限地点排除规则继续有效。

The review's observations are a dated snapshot, not a documented upstream API contract. “Not observed” below means absent from the reviewed data, not absent from campus. No raw University records, room inventories, geometry or screenshots are copied into this proposal.

评审中的观察是有日期的数据快照，不是上游 API 的正式契约。下文“未发现”仅指评审数据中未发现，不表示校园内不存在。本文不复制学校原始记录、房间清单、几何数据或截图。

Code evidence / 代码依据: [adapter](../../web/src/map/adapter.ts), [furniture](../../web/src/map/floor3d/diorama/furniture.ts), [labels](../../web/src/shared/placeLabels.ts), [floor overview](../../web/src/features/places/floorOverview.ts), [eligibility](../../web/src/shared/placeEligibility.ts).

## 3. Fields have different jobs / 各字段的职责

| Field / 字段 | Proposed responsibility / 建议职责 | Limits / 限制 |
| --- | --- | --- |
| categories | Browse-group membership; preserve multiple memberships and finer source facets / 决定查找分组，可多选，保留来源的细分类面 | Not evidence of public access or study-seat eligibility; not every category key is a top-level group / 不证明公开使用或座位资格，并非每个分类键都是顶层分组 |
| type | Default subtype and icon where explicit / 明确时决定默认子类与图标 | Broad or inconsistent types need review, particularly Information Serv / 宽泛或不一致类型需核查，尤其 Information Serv |
| name | Display label when specific; evidence for a reviewed refinement / 具体时作为展示名称，可为核实细分提供线索 | A stale generic source-type label does not override an explicit type / 过时的通用源类型名称不能推翻明确类型 |
| status | Publication/discovery gate, distinct from geometry and access / 发布与查找门槛，与几何及访问权限分开 | Observed 1/3 behaviour must be checked on implementation; never treat it as Open/Closed / 实施时核对已观察的 1、3 行为，不能当作开放或关闭状态 |
| locationType | Distinguish room, area and poi coverage / 区分房间、区域、点位的数据覆盖 | Current room conversion does not ingest all areas or POIs / 当前房间转换不接入所有区域或点位 |
| description; aliases | Evidenced attributes and search synonyms / 有依据的属性和搜索同义词 | Descriptions are sparse and aliases are often type-generated; neither is a general-purpose classifier / 描述稀少，同义词常由类型生成，均不作为通用分类器 |

Keep original metadata as provenance even when deriving a clearer display label. Category, subtype, label, discovery eligibility and access are separate decisions. A room can belong to multiple browse groups without becoming duplicate rooms or being counted twice within a result set.

即使生成更清楚的展示名称，也保留原始元数据作为依据。大类、子类、名称、查找资格和访问条件分别判断。一个房间可属于多个分组，但不能因此变成多个房间，或在同一结果集中重复计数。

## 4. Eight browsing groups with detailed subtypes / 八个查找大类及细致子类

Use the University's browse groups instead of inventing more top-level groups. This reduces navigation changes and gives categories already present in the source a direct destination. Detail moves into subtype filters, not more home-screen groups. Show only groups with eligible results in the current view; Accommodation may have none after privacy exclusions.

采用学校已有查找分组，不再增加顶层大类。这样减少导航变化，也为源数据现有分类提供直接对应。细致程度放在子类筛选中，不继续增加首页大类。仅展示当前范围内有合格结果的分组；执行隐私排除后，Accommodation 可能没有结果。

The table is a subtype vocabulary, not a claim that every subtype has usable data. Existing source memberships take precedence: a pharmacy or postal service marked Shopping remains there; a kitchen marked Student Services and Things to do keeps both. Related-purpose groupings in the subtype vocabulary must not silently rewrite those memberships. Empty categories use only an agreed, explicit-type fallback from section 5; otherwise leave the group unresolved for review. Useful ungrouped destinations can still be found by name; Other/unverified is a fallback designation, not a ninth home-screen group.

下表是子类词汇表，不代表每个子类已有可用数据。现有来源分组优先：标为 Shopping 的药房、邮政保留在购物，标为 Student Services 和 Things to do 的厨房保留两个分组。词汇表中的用途关联不能悄悄改写来源分组。categories 为空时，只使用第 5 节经同意的明确类型回退；否则分组留待核实。有用但未分组的目的地仍可按名称找到；其他或待核实是回退标记，不是第九个首页分组。

| Source browse group / 来源查找大类 | Detailed subtype vocabulary / 细致子类词汇 |
| --- | --- |
| Learning spaces / 学习与教学空间 | Study space: open-plan area, individual room, group room / 学习空间：开放式区、独立室、小组室; Library / 图书馆; Classroom / 普通教室; Lecture theatre / 阶梯教室; Seminar or tutorial room / 研讨或辅导室; Training room / 培训室; Meeting room / 会议室; Computer room / 计算机房; Teaching lab / 教学实验室; Research lab / 研究实验室; Music space / 音乐空间; Media space / 媒体空间; Workshop / 工作坊 |
| Toilets and Showers / 卫生间与淋浴 | Toilet / 卫生间; Shower / 淋浴间; Combined toilet and shower / 合用卫生间与淋浴; retain sex/gender, accessible and squat provision as source-backed attributes / 性别、无障碍与蹲式等作为有来源依据的属性 |
| Food and Drink / 餐饮 | Café / 咖啡厅; Tea or drink shop / 茶饮店; Restaurant / 餐厅; Fast food or takeaway / 快餐或外带; Bar / 酒吧; Food venue, unspecified / 未细分餐饮地点; Kitchen where supported by membership / 分组依据支持时的厨房 |
| Student Services / 学生服务 | Information/help desk / 咨询服务台; Building reception / 楼宇前台; Faculty reception / 学院前台; Student Hub / 学生事务中心; IT help desk / IT 服务台; Health service / 医疗服务; Counselling / 心理咨询; Disability support / 残障支持; Parenting/breastfeeding / 育儿哺乳; Community or programme support / 社区或项目支持; Kitchen, security or other service where source membership supports it / 来源分组支持的厨房、安保或其他服务 |
| Things to do / 活动与休闲 | Gym / 健身房; Sports venue / 运动场馆; Esports space / 电竞空间; Public lounge / 公共休息区; Student club or association / 学生社团或协会; Dedicated community space / 专用社区空间; Cultural space / 文化空间; source-marked shared facilities / 来源标记的共享设施 |
| Shopping / 购物 | Grocery/convenience store / 食品便利店; Other retail / 其他零售; Pharmacy / 药房; Postal service / 邮政服务; additional source-marked shops or services / 来源标记的其他商店或服务 |
| Parking / 停车 | Vehicle parking / 汽车停车; Bike storage only where membership or an agreed fallback supports it / 分组或已同意回退支持时的单车存放 |
| Accommodation / 住宿 | Retain the upstream group but no hidden residential rooms, floors or receptions / 保留上游大类，但不展示隐藏住宿房间、楼层或前台 |

Learning spaces includes research labs and postgraduate offices. It is never a shortcut to Study space or seat eligibility. Community/programme purpose is also not lost when the source membership is Learning spaces: keep the browse membership, but resolve the subtype to community/support rather than public study or ordinary teaching.

Learning spaces 也包含研究实验室和研究生办公室，绝不能直接等同于学习空间或座位资格。社区或项目用途也不能因来源分组是 Learning spaces 就被抹掉：保留查找分组，但子类归社区或支持，不归公共学习或普通教学。

Navigation-only features such as lifts, stairs, entrances, corridors and lobbies stay available for wayfinding where appropriate without becoming a ninth browse group. Office, storage, plant, ancillary and void geometry is not automatically a student destination. Equipment such as microwaves, printers and vending remains separate from its containing room; #300 does not change its ingestion or reporting model.

电梯、楼梯、入口、走廊、大厅等通行要素可按需要保留用于认路，不新增第九个查找分组。办公室、储藏、设备、辅助区域及空洞几何不自动作为学生目的地。微波炉、打印机、售货机等设备与所属房间分开；#300 不改变它们的接入和上报模型。

## 5. Mapping and data availability / 类型对应与数据覆盖

Availability labels / 覆盖标记:

- **Room / 房间:** room records are admitted by the current adapter; fine subtypes still need evidence. / 当前适配器接入房间记录，细分用途仍需依据。
- **Review / 待核实:** usable records may exist, but purpose, group or fine subtype is unresolved. / 记录可能可用，但用途、分组或细分类尚未确定。
- **POI/Area / 点位或区域:** source data exists outside the current room conversion; no new ingestion is approved here. / 来源有数据，但当前房间转换不接入；本文不批准新增接入。
- **Hidden / 隐藏:** privacy exclusions apply before classification. / 分类前先执行隐私排除。
- **Not observed / 未发现:** no records identified in the reviewed snapshot; retain only as a deferred vocabulary option. / 评审快照未找到记录，仅保留为延后的词汇选项。
- **Equipment / 设备:** separate app facility records, not a room subtype inferred from furniture. / 独立的应用设施记录，不从家具推断房间子类。

| Source type or candidate / 来源类型或候选 | Subtype and grouping rule / 子类与分组规则 | Availability and limits / 覆盖与限制 |
| --- | --- | --- |
| Study spaces | Study space under Learning spaces when no source group is present / 无来源分组时回退 Learning spaces 下学习空间 | Room; open-plan/individual/group refinement needs evidence; a generic lobby name does not prove public study use / 房间；开放区、独立室、小组室需依据，通用 lobby 名称不证明公共学习用途 |
| Library | Library; Learning spaces fallback / 图书馆，回退学习与教学 | Room plus Area: the review found only one Library-typed room; the General Library itself is an area skipped by current conversion / 房间及区域：评审仅发现一条 Library 类型房间，General Library 本体是当前转换跳过的区域 |
| Information Serv | Preserve the source type and specific label; no automatic Student Services mapping and no bulk Library or Study space conversion / 保留源类型及具体名称，不自动归学生服务，也不整批改为图书馆或学习空间 | Room + Review: reported floor coverage suggests library space, but on-site confirmation is outstanding; unresolved membership/subtype stays pending / 房间并待核实：楼层覆盖提示图书馆空间，但实地确认未完成；分组和子类不确定时留待核实 |
| Teaching spaces; Lecture theatres | Teaching space or explicit lecture theatre; Learning spaces fallback; refine classroom, seminar, training or meeting only with evidence / 教学或明确阶梯教室，回退学习与教学；其他细分需依据 | Room; check community/programme and specific study-use exceptions before ordinary teaching classification / 房间；先检查社区、项目及明确学习用途例外 |
| Computer labs | Computer room; Learning spaces fallback / 计算机房，回退学习与教学 | Room; computers do not establish public access / 房间，电脑不证明公开使用 |
| Laboratories; Lab-Research; Lab-Postgrad; Lab-Undergrad; Lab-Music; Lab-Media | Specialist lab, research, music or media subtype where explicit; Learning spaces fallback / 明确时归专业实验、研究、音乐或媒体，回退学习与教学 | Room; teaching lab/workshop refinement requires evidence; postgraduate/undergraduate qualifiers are retained, not converted to public computer rooms / 房间；教学实验或工作坊需依据，保留研究生或本科限定，不改为公共计算机房 |
| Student hubs | Student Hub/IT service when specifically identified; preserve source groups / 明确识别时归学生事务或 IT 服务，保留来源分组 | Room + Review; study-named examples need purpose verification, not blanket conversion / 房间并待核实，学习名称例外需核实用途，不整批转换 |
| Accommodation Reception | Reception vocabulary only / 仅保留前台子类词汇 | Hidden: all such rooms in the reviewed snapshot are on excluded residential floors; no currently discoverable reception is implied / 隐藏：评审中的此类房间全部在排除住宿楼层，不表示当前有可查前台 |
| Health and counselling; Pharmacy | Health/counselling where distinguishable; Pharmacy is explicit. Preserve categories, including Shopping for the observed pharmacy / 有依据再拆医疗与咨询，药房明确；保留来源分组，包括观察到的药房 Shopping 分组 | Room; combined service records remain combined, and opening is not appointment availability / 房间，合并服务保留，不把开放当成可预约 |
| Disability services; Parent Space | Disability support; Parenting/breastfeeding; Student Services fallback / 残障支持、育儿哺乳，回退学生服务 | Room; dedicated-purpose restrictions, never general study seats / 房间，保留专用限制，禁止普通自习座位 |
| Cafes and Restaurants | Food venue; Food and Drink fallback; café/restaurant fine subtype only when evidenced / 餐饮地点，回退餐饮；有依据再拆咖啡厅和餐厅 | Room + Review for finer subtypes / 房间，细分待核实 |
| Groceries; Bars | Grocery/convenience store; Bar; preserve multiple source memberships / 食品便利店、酒吧，保留多个来源分组 | Room; source Food and Drink/Shopping memberships need no new shop data / 房间，现有餐饮和购物分组无需新增商店数据 |
| General Facility with Shopping or Food and Drink membership | Retail or food/bar subtype supported by category and a meaningful name / 按来源分类及具体名称归零售或餐饮酒吧子类 | Room; Other retail already has source-backed examples, not a future-data-only subtype / 房间，其他零售已有来源依据，不再标作仅未来扩展 |
| Kitchen | Kitchen; Student kitchen only after access/purpose verification. Preserve Student Services/Things to do where provided / 厨房，核实后才称学生厨房；保留已有学生服务或活动休闲分组 | Room + Review; categories may be empty; no forced Food and Drink fallback and no staff-tea-room promotion / 房间并待核实；分类可能为空，不强制回退餐饮，不把员工茶水间公开 |
| Post | Postal service; preserve Shopping membership / 邮政服务，保留购物分组 | Room / 房间 |
| ATM | ATM; group pending source membership or agreed fallback / ATM，分组依据来源或待商定回退 | POI only in the reviewed snapshot; currently skipped by room conversion / 评审中仅点位，当前房间转换跳过 |
| Female; Male; Unisex; Accessible; Gender Diverse; Shower; Squat | Toilet/shower and supported provision attributes; Toilets and Showers fallback / 卫生或淋浴子类及相应属性，回退卫生间与淋浴 | Room; trust explicit type over a stale generic name, and confirm combined facilities rather than infer them / 房间，明确类型优先于过时通用名称，合用需确认 |
| Gyms | Sport facility; gym/sports venue/esports only where supported; Things to do fallback / 运动设施，有依据再分健身、场馆或电竞，回退活动休闲 | Room + Review; inconsistent names do not establish access / 房间并待核实，不一致名称不证明访问资格 |
| Student spaces; community or programme use under General Facility or Teaching spaces | Community/association/programme-support subtype; preserve source categories / 社区、协会或项目支持子类，保留来源分组 | Room + Review; explicitly recognise Tuākana support rooms and association spaces; never Study space, including mixed use / 房间并待核实，明确识别 Tuākana 支持项目和协会空间，包括多用途时也不归学习空间 |
| Elevator; Stairs | Lift; Stairs; wayfinding features without a new browse group / 电梯、楼梯，作为认路要素，不新增大类 | Room; not proof of a fully accessible route / 房间，不证明完整无障碍路线 |
| Bike Store | Bike storage; preserve source category; missing browse membership needs an agreed fallback / 单车存放，保留来源分类，缺失分组的回退需商定 | Room / 房间 |
| Parking For Vehicles | Vehicle parking; Parking fallback / 汽车停车，回退停车 | Mostly Area, some Room; room-only coverage does not represent the full carpark dataset / 以区域为主、少量房间；房间覆盖不代表完整停车数据 |
| Emergency | Preserve specific security/service identity when verified; source Student Services membership is supported / 核实后保留具体安保或服务用途，已有学生服务分组依据 | Room + Review; Emergency is not AED or a generic first-aid guarantee / 房间并待核实，不等于 AED 或急救服务保证 |
| Office Accommodation | Office; retain source membership and restrictions. A specific reception label can be reviewed separately / 办公室，保留来源分组和限制，具体前台名称可另核实 | Room; publication status and access exclusions still apply / 房间，仍执行发布与访问排除 |
| General Facility; Ancillary Area; Unclassified Facilities | Specific category/name may support meeting, kitchen, lounge, cultural/support, storage or equipment subtype / 具体分类或名称可支持会议、厨房、休息、文化支持、储藏或设备细分 | Room + Review; generic records without destination information are geometry-only, not an Other list / 房间并待核实，缺少目的地信息的通用记录仅保留几何，不堆进其他列表 |
| Non Usable Area; Nonasgn Rentable; Lab-Circulation spaces | Retain circulation/geometry role; review only specifically identified useful destinations / 保留通行或几何用途，仅核查具体识别的有用目的地 | Room; generic records excluded from discovery; do not infer usable lab / 房间，通用记录排除查找，不推断可用实验室 |
| Void; Void 2.0 test | Non-destination geometry / 非目的地区域 | Geometry only; preserve rendering needs and all privacy exclusions / 仅几何，保留绘制需要及隐私排除 |
| Drinking fountain | Drinking-water equipment / 饮水设备 | POI in source, skipped by current room conversion; app-added water records are separate Equipment / 来源是点位，房间转换跳过；应用补充饮水记录属于独立设备 |
| Microwave; printer/copy/scan; vending / 微波炉、打印复印扫描、售货机 | Everyday equipment vocabulary / 日常设备词汇 | Equipment; scan/copy capabilities require evidence; not new official room subtypes / 独立设备，复印扫描能力需依据，不新增官方房间子类 |
| Information/help desk; building/faculty reception / 咨询台、楼宇或学院前台 | Retain specific service subtype when verified / 核实后保留具体服务子类 | Review; a meaningful name may be under Office Accommodation; adding missing desk points remains deferred / 待核实，具体名称可能在办公室类型下；缺失前台点位新增继续延后 |
| Prayer; tea/drink shop; takeaway; AED; ramp / 祈祷、茶饮、外带、AED、坡道 | Deferred fine vocabulary; never invent records or infer these from unrelated types / 延后词汇，不造记录，不从无关类型推断 | Not observed in the reviewed snapshot; no campus-wide absence claim / 评审快照未发现，不声称全校不存在 |
| Entrance; other useful lobby/corridor / 入口、其他有用大厅走廊 | Wayfinding layer or specifically identified destination / 认路图层或明确目的地 | Mixed source coverage; separate from the proposed room browse list and generic non-destination geometry / 来源覆盖混合，与房间查找列表和通用非目的地区域分开 |
| Unknown source types / 未知源类型 | Keep metadata; review useful destinations, retain only geometry for generic non-destinations / 保留元数据，有用目的地待核实，通用非目的地仅几何 | Review; never automatically publish or turn into study / 待核实，不自动发布或改作学习空间 |

## 6. Discovery, labels and conflict rules / 查找、名称与冲突规则

Apply these independently from rendering: hiding a destination from discovery is not permission to expose an excluded floor's geometry.

下列规则与绘制分别处理：目的地退出查找，不表示允许展示已被隐私规则排除的楼层几何。

1. **Privacy and access first.** Keep all existing hidden residential-floor, childcare and restricted-place exclusions. / **隐私与访问优先。** 保留住宿楼层、幼教及受限地点排除。
2. **Publication status gates discovery.** Propose status 3 as eligible for further discovery checks, status 1 as excluded from search/lists/filters/destination counts, matching the review's public-map observations. Missing or other values require investigation, not automatic promotion. This is publication state, not room opening or access permission. Geometry may remain only if otherwise permitted. #301 must verify this interpretation and validate the field before implementation. / **发布状态控制查找资格。** 根据评审对公开地图的观察，建议 status 3 进入后续资格判断，status 1 排除搜索、列表、筛选及目的地数量；缺失或其他值需调查，不自动公开。这不是房间开放状态或访问许可。其他规则允许时才可保留几何。实施前 #301 需核实含义并验证字段。
3. **Generic non-destinations stay geometry-only.** For broad types such as Non Usable Area, Void, Unclassified Facilities, Ancillary Area and Nonasgn Rentable, a name that merely repeats a generic type, with no meaningful category or description establishing a destination, does not create an Other result. Keep permitted shapes for the floor plan; omit the record from search, lists, filters and destination counts. A specific useful destination under a broad type is reviewed separately. / **通用非目的地仅保留几何。** 对上述宽泛类型，名称仅重复通用类型，且没有有效分类或描述支持目的地时，不生成“其他”结果。允许的形状留作底图，记录不进入搜索、列表、筛选和目的地数量；宽泛类型中具体有用的目的地另行核查。
4. **A generic stale label is not a conflict.** Compare trimmed, case-normalised names against the source's generic type-label vocabulary. If a toilet/shower has a name such as Nonasgn Rentable or Unclassified Facilities, retain its explicit toilet/shower subtype and derive a clear label such as Accessible toilet. Preserve the original name as provenance; do not move it to Unverified use. This does not make a generic non-destination discoverable. / **过时通用名称不算冲突。** 对名称去除首尾空格、统一大小写后，与来源通用类型标签比较。卫生或淋浴记录若名称只是其他通用类型标签，仍保留明确子类，并生成“无障碍卫生间”等清楚名称；原名留作依据，不改为用途待核实。此规则不让通用非目的地获得查找资格。
5. **Specific conflicting names need review.** An Information Serv or Student hubs record specifically called Study area/Study Space is not the generic-label case. Keep its specific name and source groups, mark the subtype unverified, and exclude it from Study space/seat eligibility until its designated purpose is verified. The fallback does not create a new home-screen group. / **具体名称冲突需核实。** Information Serv 或 Student hubs 中具体叫 Study area/Study Space 的记录不属于通用标签情形。保留具体名称和来源分组，子类标为待核实；用途核实前不进入学习空间或座位资格，不新增首页大类。
6. **Recognise protected-purpose spaces explicitly.** Tuākana programme-support rooms, student association/community spaces, prayer rooms and disability resource rooms resolve to their community/support subtype even when source type says Teaching spaces, General Facility or Student spaces. Preserve their original browse membership and use conditions, but always exclude them from the Study space filter and general seat reporting, including mixed-use places. / **明确识别受保护用途。** Tuākana 项目支持、学生协会或社区、祈祷及残障资源空间，即使源类型为教学或通用设施，也按社区或支持用途细分。保留原查找分组及使用条件，但包括多用途情形在内，始终排除学习空间筛选和普通空位上报。
7. **No substring classification.** Case Study is teaching, not study space merely because of the word study. Study Area under Teaching spaces and Informal/Informal Space require purpose checks; do not automatically convert them to public study, lounges or community spaces. A Study spaces record named lobby also needs access/purpose review before public study eligibility. Furniture never supplies this evidence. / **禁止子串分类。** Case Study 不能因含 study 而归学习空间。教学类型下的 Study Area，以及 Informal/Informal Space，需要核实用途，不自动改成公共学习、休息或社区空间。学习类型下名为 lobby 的记录也需核实用途和访问条件。家具不提供此类证据。
8. **Keep UI outputs consistent.** Search, filters, cards, counts, subtype icons and 3D labels consume the same resolved classification and eligibility. Specific labels may survive a subtype correction. Type-generated aliases are search aids, and descriptions are evidenced attributes; broad name-based furniture rules must not silently reclassify rooms. / **统一界面结果。** 搜索、筛选、卡片、数量、子类图标及 3D 标签共用最终分类与资格；修正子类可保留具体名称。类型生成的同义词用于搜索，描述作为有依据的属性，家具名称规则不能悄悄改变分类。

## 7. Category-level state and seat eligibility / 类别层面的状态与座位资格

This is the eligibility list #300 requires, not a room-card interaction specification. All entries remain proposals for team agreement. Publication status 3, Learning spaces membership, a library opening, visible desks or an unrestricted-looking name alone enables neither state nor seats.

这是 #300 要求的类别资格清单，不是房间卡片交互规范。所有条目均待团队同意。仅有发布状态 3、Learning spaces 分组、图书馆开放、可见书桌或看似无访问限制的名称，均不自动启用状态或座位。

| Resolved subtype / 已核实子类 | State eligibility / 状态资格 | Seat eligibility / 座位资格 |
| --- | --- | --- |
| Designated public study space / 指定公共学习空间 | Eligible / 可启用 | Eligible only for this verified place / 仅此已核实地点可启用 |
| Library / 图书馆 | Eligible for its own opening state / 可启用图书馆自身开放状态 | Not at whole-library level; separately designated study places need their own eligibility / 整馆不启用，独立指定学习地点另判 |
| General public-facing student/IT/admin or health service, café/restaurant/bar, shop/pharmacy/post, public kitchen, toilet/shower, public sport facility / 面向公众的一般学生、IT、行政或医疗服务、餐饮酒吧、商店药房邮政、公共厨房、卫生淋浴、公共运动设施 | Eligible where the service/place and access are verified / 地点或服务及访问条件核实时可启用 | No by category alone / 仅此分类不启用 |
| Computer room / 计算机房 | Eligible only with verified access conditions / 核实访问条件后可启用 | Not initially / 首版不启用 |
| Teaching/meeting/specialist lab, dedicated community/programme/support, prayer/disability resource, office/internal, navigation-only or safety destination / 教学会议、专业实验、社区项目支持、祈祷残障资源、办公内部、纯通行或安全地点 | Not included in the initial generic room-state set / 不纳入首版通用房间状态集合 | No; community, prayer and disability resource exclusions always apply / 不启用；社区、祈祷与残障资源排除始终有效 |
| Unverified purpose, publication-ineligible or generic non-destination / 用途待核实、不满足发布资格或通用非目的地 | No / 不启用 | No / 不启用 |
| Equipment / 设备 | Existing independent equipment model, outside this room-category decision / 既有独立设备模型，不在房间分类决策内 | Not room-seat reporting / 不作房间空位上报 |

#304 owns Open/Closed/Unknown presentation, when seat reports may be submitted or displayed, expiry, stale reports and reopening. The first review's “seats only while Open; hide on Closed/Unknown; do not inherit library opening” example is a handoff question for #304, not a newly approved behaviour in this PR.

#304 负责开放、关闭、未知的展示、座位提交及显示条件、有效期、旧报告和重新开放。首次评审提出的“仅开放时显示座位，关闭或未知时隐藏，不继承整馆开放”的示例移交 #304 确认，不在本 PR 中视为新批准行为。

## 8. Labels, icons and attributes / 名称、图标与属性

Use the source group for browse placement and the resolved type/subtype for the icon. Keep a specific original place/shop name; derive a human-readable subtype label only when the name is generic. Preserve source data and verification uncertainty without showing opaque internal type labels as the main student-facing title.

查找位置使用来源分组，图标使用最终类型或子类。保留具体地点或店名；只有名称通用时才生成易读的子类名称。保留来源和核实状态，不把难懂的内部类型标签作为主要标题。

#302 should distinguish critical subtype pairs: study/library, classroom/meeting, computer/research lab, café/restaurant/retail, information/reception/IT help, and toilet/shower. Use icon plus text, not colour alone. Compare at 20–24 px, in greyscale and on 320/375 px screens before acceptance. These are design directions, not validated icon assets.

#302 应区分学习与图书馆、教室与会议、计算机与研究实验室、咖啡餐厅零售、咨询前台 IT、卫生间与淋浴等易混对子。图标配文字，不能只靠颜色。接受前在 20–24 像素、灰度、320/375 像素屏幕下比较。以上是设计方向，不是已验证图标。

| Attribute / 属性 | Treatment / 处理 |
| --- | --- |
| Access and affiliation / 使用条件与归属 | Public-facing, designated users, booking, faculty/building; separate from purpose and preserve exclusions / 面向公众、指定人群、预约、学院楼宇与用途分开，保留排除规则 |
| Study setting / 学习环境 | Quiet, collaboration and computers only with evidence; not permission or seat availability / 安静、协作、配电脑需依据，不代表许可或空位 |
| Toilets and accessibility / 卫生与无障碍 | Preserve supported sex/gender, accessible, squat and shower combinations; a lift does not prove an accessible route / 保留有依据的性别、无障碍、蹲式、淋浴组合，电梯不证明无障碍路线 |
| Capacity and equipment / 容量与设备 | Keep maximum capacity, equipment quantity and seat reports distinct; furniture is illustrative / 最大容量、设备数量和空位报告分别处理，家具仅示意 |
| Descriptions and aliases / 描述与同义词 | Attributes and search terms, including evidenced amenities; no general-purpose classification override / 用作属性和搜索词，包括有依据的设施信息，不通用覆盖分类 |

## 9. Team decisions and handoff / 团队决策与后续任务

The proposal now chooses eight source-aligned browse groups because the data already carries them. Detailed subtype filters preserve the requested granularity without adding more top-level navigation. The team still needs to accept this choice, fallbacks and the intended release scope.

本提案改为八个与来源一致的大类，因为数据已有这些分组。细致子类筛选保留所需粒度，不增加顶层导航。团队仍需确认这一选择、回退规则和本轮范围。

- [ ] Agree the eight browse groups, multi-membership, empty-category fallbacks and relevant populated-group display. / 确认八个大类、多分组、空分类回退及仅显示相关有内容分组。
- [ ] Agree detailed subtype names and which are room-backed, POI/area-backed, hidden, unverified or deferred. / 确认子类名称及房间、点位区域、隐藏、待核实或延后的覆盖状态。
- [ ] Agree status-based discovery gating, geometry-only exclusions, generic labels versus specific conflicts and deduplicated destination counts. / 确认发布状态门槛、仅几何排除、通用名称与具体冲突区别、目的地去重计数。
- [ ] Keep Information Serv unresolved until its purpose is verified; do not map all such records to services, libraries or study. / Information Serv 用途核实前留待确定，不整批归服务、图书馆或学习。
- [ ] Agree explicit community/programme exclusions and the category-level state/seat eligibility table. / 确认明确的社区项目排除及类别层面状态座位资格。
- [ ] Record the team decision on #300; add accepted terms to GLOSSARY.md after agreement. / 团队同意后在 #300 记录决定，并更新接受的术语。

| Next issue / 后续任务 | Boundary / 边界 |
| --- | --- |
| #301 | Validate/preserve source fields; implement agreed grouping, subtypes, label fallback and discovery rules; reconcile search, labels and furniture classification / 验证保留来源字段，实现已同意分组、子类、名称回退及查找规则，统一搜索标签与家具分类 |
| #302 | Design and developer-review subtype icons, decorations and legend, with Figma link / 设计并评审子类图标、装饰及图例，附 Figma 链接 |
| #304 | Room-card fields and interaction design, state/seat display and submission rules, expiry and stale reports / 房间卡片字段交互、状态座位显示与提交规则、有效期及旧报告 |
| #307 | Agreed room-detail correction workflow, permissions, persistence and approval behaviour / 已同意的房间详情修正流程、权限、存储和审批行为 |
| Separate scope decision / 独立范围决策 | Missing desk points and broader POI/area ingestion; no synthetic official records or expansion of data permission / 缺失前台点位及更多点位区域接入，不伪造官方记录，不扩大数据授权 |

Do not close #300 just because the document merges. Approval of this proposal does not resolve outstanding on-site checks or decide #304/#307 implementation. No repair workflow, account design or data-permission change is introduced.

不能仅因文档合并就关闭 #300。批准提案不代表完成实地核查，也不决定 #304、#307 的实现。不新增维修流程、账号设计或数据权限变更。

## References / 参考

- [Category agreement / 分类任务 #300](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/300)
- [Source-data review / 源数据评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343688780)
- [Initial review / 首次评审](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/320#pullrequestreview-6343030594)
- [Room-card design / 房间卡片 #304](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/304)
- [Room corrections / 房间修正 #307](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/307)
- [Prioritised research / 研究与优先级](../research/Orion_Pain_Points_and_Solutions_Prioritised.md)
- [Project workflow / 项目流程](../guides/from-goal-to-done.md)
- [Current shared terms / 当前术语](../../GLOSSARY.md)
