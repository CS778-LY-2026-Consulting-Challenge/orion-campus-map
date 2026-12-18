# Repair Reports: Front Desk Interviews, Users and Value

# 设施报修：前台访谈、用户与价值

Date 日期: 18 December 2026

**Status:** interview findings and user analysis. This is not a design. It recommends a direction; the team decides **build, change or drop**.

**状态：** 访谈结果和用户分析。这不是设计稿。本文建议一个方向，由团队决定 **build、change 或 drop**。

**What counts as evidence here.** We cite first-hand evidence (**[I]** interviews, **[S]** survey, **[C1]** access check) and public sources that anyone can open (numbers). Our own planning documents are not evidence, so they are not cited. Our own reasoning starts with "We infer".

**什么算证据。** 本文引用一手证据（**[I]** 访谈、**[S]** 问卷、**[C1]** 访问检查）和任何人都能打开的公开资料（数字）。团队内部文档不算证据，因此不引用。我们自己的推理以"我们推断"开头。

## Summary 摘要

- **Students have no general online way to report a broken facility.** All four staff said so [I]. A student account could not open the maintenance request form or SuperUoA [C1], the routes the University gives for repairs [1], [2]. Two kinds of problem do have a student route: printing faults go to the Student IT Hub [3], and safety problems go through QR codes on posters [4].

  **学生没有通用的线上途径来报告设施损坏。** 四位员工都这样说 [I]。学生账号打不开维修申请表和 SuperUoA [C1]，而这两条正是学校提供的报修途径 [1]、[2]。有两类问题学生有渠道：打印故障找 Student IT Hub [3]，安全问题扫海报上的二维码 [4]。

- **The survey agrees.** Of 34 respondents who had met a fault, 21 told no one responsible and 7 wanted to report but didn't know where or how. Students also ask on Reddit whom to tell about broken sockets and a binding machine [12], [13]. 6 told a staff member nearby, and 7 used a University channel, which the survey didn't ask them to name [S].

  **问卷结果一致。** 34 位遇到过故障的受访者中，21 人没有告诉任何负责人，7 人想报告却不知道去哪里或怎么报。学生也在 Reddit 上询问插座和装订机坏了该找谁 [12]、[13]。6 人告诉了附近的员工，7 人使用了学校渠道，但问卷没有问是哪个渠道 [S]。

- **Staff check reports in person.** They compare reports to find duplicates, then someone confirms on site whether the fault is real, where exactly it is and what may cause it [I]. In the Faculty of Science, a fault that comes back is raised as a new job, and the reporter adds the old number [2].

  **员工会亲自核实报告。** 他们互相比对报告来找出重复，然后有人到现场确认故障是否真实、具体在哪里，以及可能的原因 [I]。在理学院，再次出现的故障要作为新工单提交，并由报告人填上旧单号 [2]。

- **Nobody we asked could explain the whole repair chain.** A report passes through a front desk, a building's own system, a staff check, a staff-only central system and a contractor [I]. Public documents show the same spread: Campus Environment must authorise building work [5], several groups of staff used the Maximo system [6], and outside contractors do maintenance [7], [8], [9].

  **我们问过的人都说不清整个维修流程。** 一份报告要经过前台、大楼自己的系统、员工核实、员工专用的中央系统，最后到承包商 [I]。公开文件也显示出同样的分散：建筑工程须由 Campus Environment 批准 [5]，多个部门的员工使用 Maximo 系统 [6]，维修由外部承包商进行 [7]、[8]、[9]。

- **Staff find about half of the faults themselves.** Staff estimated that daily checks and student reports each find about half [I]. The University also finds faults through software alerts, after-hours walks [10] and planned servicing [8].

  **约一半的故障是员工自己发现的。** 员工估计，日常检查和学生报告各发现大约一半的故障 [I]。学校还通过软件提醒、下班后巡查 [10] 和定期保养 [8] 发现故障。

- **Staff tools are an important goal of Orion.** The interviews show what they need to do: let staff view, check and export reports that are already grouped and carry an exact location [I]. The tools are planned to work beside the systems staff already use. Whether to adopt and promote them is the University's decision; our part is to have them ready.

  **员工工具是 Orion 的一个重要目标。** 访谈说明了它们需要做到什么：让员工查看、核实和导出已归并且位置准确的报告 [I]。这些工具计划与员工现有的系统并行。是否采用和推广由学校决定，我们要做的是把工具准备好。

## What is well supported, and what is in doubt 哪些有据可依，哪些存疑

| Conclusion 结论 | Status 状态 | Evidence or reason 证据或原因 |
|---|---|---|
| Students have no general online route for broken facilities<br>学生没有通用的线上途径报告设施损坏 | Strong<br>强 | [I], [C1], [S] |
| Many faults are never reported to anyone responsible<br>许多故障没有报告给任何负责人 | Moderate<br>中 | [S]: 21 of 34<br>[S]：34 人中 21 人 |
| Staff receive duplicate reports<br>员工会收到重复报告 | Strong<br>强 | [I], [19], [20] |
| Staff receive vague locations and check on site<br>员工收到模糊的位置，并到现场核实 | Moderate<br>中 | [I]. Edinburgh asks reporters for the exact location [21]<br>[I]。爱丁堡大学要求报告人提供精确位置 [21] |
| Faults can stay for weeks or months<br>故障可能持续数周或数月 | Weak<br>弱 | One student post [14]<br>一篇学生帖子 [14] |
| Students and staff each find about half of the faults<br>学生和员工各发现约一半的故障 | In doubt<br>存疑 | The staff's own estimate, not a count [I]<br>员工自己的估计，不是统计 [I] |
| Staff re-type reports between systems<br>员工在系统之间重复录入 | In doubt<br>存疑 | We infer it from reports moving between systems [I]. Nobody said so directly<br>根据报告在系统间流转推断 [I]，没有人直接这样说 |
| The central system is Maximo<br>中央系统是 Maximo | In doubt<br>存疑 | The University's maintenance link opens Maximo [1], but the staff didn't name the system [I]<br>学校的维修链接会打开 Maximo [1]，但员工没有说出系统名称 [I] |
| Not even senior staff can explain the whole flow<br>连高级员工也说不清整个流程 | In doubt<br>存疑 | Our guess. We haven't asked any senior staff<br>我们的猜测，还没有问过高级员工 |
| Orion's export fits every building's system<br>Orion 的导出适用于每栋楼的系统 | Open<br>待确认 | We don't yet know which fields and file formats each system accepts<br>还不知道各系统接受哪些字段和文件格式 |

## Method 方法

A team member held four in-person interviews on 17 December 2026, with the teaching team's approval. To protect staff privacy, we did not record the interviews or keep names or contact details. The interviewer wrote notes on the same day, and this note reports roles and totals only.

一名团队成员在 2026 年 12 月 17 日进行了四次面对面访谈，并事先获得教学团队批准。为保护员工隐私，我们没有录音，也没有记录姓名和联系方式。访谈者当天整理了笔记，本文只报告职位和人数。

| Role 职位 | Where 地点 | Interviews 人数 |
|---|---|---|
| Student Hub adviser<br>Student Hub 顾问 | Student Hub | 2 |
| Front desk staff<br>前台员工 | Hiwa, the sport and recreation centre<br>Hiwa 体育与休闲中心 | 1 |
| Student IT Hub staff<br>Student IT Hub 员工 | Student IT Hub | 1 |
| **Total 合计** | | **4** |

We then compared each finding with our survey [S] and with public sources, and reopened the sources to check what they say.

之后，我们把每条发现与问卷 [S] 和公开资料进行对照，并重新打开资料核对其内容。

## What we heard 访谈发现

1. **There is no official online platform for students to report faults** [I]. We also found no University page that tells students how to report a broken facility. Students are given separate routes for printing [3], safety [4] and general questions [11].

   **学校没有让学生报告故障的官方线上平台** [I]。我们也没有找到任何告诉学生如何报告设施损坏的学校页面。学生只有分别针对打印 [3]、安全 [4] 和一般问题 [11] 的途径。

2. **Students report in person or by phone,** mostly at the front desk of the building where the fault is [I]. Melbourne described something similar before it adopted an app: students told their tutors or lecturers [22].

   **学生当面或打电话报告，** 大多找故障所在大楼的前台 [I]。墨尔本大学在使用 App 之前也有类似情况：学生会告诉导师或讲师 [22]。

3. **Staff receive duplicate reports.** A few staff compare reports among themselves to decide whether a new report is a fault they already know about [I]. Others meet the same problem: Snap Send Solve can show up to three possible matches before it accepts a report [20], and students in the CAMPUS study pinned the same thing several times [19].

   **员工会收到重复报告。** 几位员工只能在内部互相比对，判断新报告是不是已知的问题 [I]。其他地方也有同样的问题：Snap Send Solve 可以在接收报告前显示最多三个可能重复的报告 [20]，CAMPUS 研究中的学生也多次标记同一件事 [19]。

4. **Student reports are often vague about location.** After a report is logged, a staff member checks it on site. They confirm the fault is real, find the exact room or facility, and look for a likely cause [I]. Edinburgh's guide asks reporters for the exact building, floor and room, and a brief description [21]. Checking first is normal elsewhere too: Amap, a Chinese map with a report button, says it confirms traffic reports before showing them [23].

   **学生报告的位置常常比较模糊。** 报告录入后，会有员工到现场核实：确认问题真实存在，找到具体的房间或设施，并了解可能的原因 [I]。爱丁堡大学的指南要求报告人提供具体的楼、楼层和房间，以及简短描述 [21]。先核实再处理在其他地方也很常见：带上报按钮的高德地图表示，会先确认路况报告再显示 [23]。

5. **Area problems need more work.** For example, if Wi-Fi is very weak in part of a building, staff first work out the extent and location, write a more detailed description, and then pass it on [I].

   **区域性问题更费工夫。** 例如某个区域 Wi-Fi 信号很弱，员工要先确定范围和位置，写下更详细的描述，再上报等待处理 [I]。

6. **A report passes through several systems** [I]:

   **一份报告要经过多个系统** [I]：

   ```text
   Student → front desk → building's own system → duplicate check
           → on-site check: real? exact place? likely cause?
           → staff-only central system creates a ticket → contractor fixes it
   ```

   ```text
   学生 → 前台 → 大楼自己的系统 → 查重
        → 现场核实：是否真实？具体位置？可能原因？
        → 员工专用的中央系统生成工单 → 承包商维修
   ```

   We infer that the central system is Maximo, because the University's maintenance request link opens it [1]. The staff didn't name it.

   我们推断中央系统是 Maximo，因为学校的维修申请链接会打开它 [1]。员工没有说出系统名称。

7. **Many buildings have their own management system,** and the central system links them with outside maintenance companies [I]. The University contracts maintenance out, including a 2025 tender for the City Campus and accommodation [7] and a 2020 contract for all 122 lifts [8].

   **很多大楼有自己的管理系统，** 中央系统把它们与外部维修公司连接起来 [I]。学校把维修外包，包括 2025 年针对 City Campus 和宿舍的招标 [7]，以及 2020 年覆盖全部 122 部电梯的合同 [8]。

8. **Nobody we spoke to could explain the whole flow** [I]. Each public source covers one part only: a faculty [2], a policy [5], a contractor [9] or a tender [7]. We infer that few people, if any, can see all of it, but we haven't asked senior staff. So Orion's direction should not depend on knowing the whole flow.

   **受访者中没有人能说清整个流程** [I]。每份公开资料都只涉及其中一部分：某个学院 [2]、某项政策 [5]、某个承包商 [9] 或某次招标 [7]。我们推断，能看到全貌的人很少，甚至没有，但我们还没有问过高级员工。所以 Orion 的方向不应依赖于了解整个流程。

9. **About half of the faults come from student reports and about half from staff daily checks** [I]. This is the staff's estimate, not a count.

   **约一半故障来自学生报告，一半来自员工日常检查** [I]。这是员工的估计，不是统计数据。

10. **The most common faults differ by desk** [I]. Public sources mention two of the three:

    **各个前台最常收到的故障不同** [I]，其中两类在公开资料中也有提及：

    | Desk 前台 | Most common reports 最常见的报告 | Public sources say 公开资料 |
    |---|---|---|
    | Hiwa | Bathrooms<br>卫生间 | A student post from January 2025 listed accessible bathrooms out of order at the Recreation Centre. It may describe the centre before Hiwa opened [15]<br>2025 年 1 月的学生帖子提到 Recreation Centre 的无障碍卫生间无法使用，可能指 Hiwa 开放之前的旧场馆 [15] |
    | Student Hub | Toilets<br>厕所 | None found<br>没有找到 |
    | Student IT Hub | Printers<br>打印机 | The University confirmed printing faults that kept coming back, and sends students to the Student IT Hub [3]<br>学校确认打印故障反复出现，并让学生找 Student IT Hub [3] |

## What this changes 这意味着什么

We had expected faculty facilities coordinators to be the main receivers. The interviews show that **front desks are where a student's report starts**, and that staff then work on three things: finding duplicates, finding the exact place and describing the problem [I].

我们原本以为学院的设施协调员是主要接收者。访谈表明，**学生的报告从前台开始**，之后员工要做三件事：找出重复、找到具体位置、描述清楚问题 [I]。

We infer that Orion can't send alerts into the University's repair system: it needs a staff sign-in [C1], and we found no public way in. Melbourne could, because the university itself linked the app to its service system [22]. So instead of alerts for repair staff, we suggest tools that staff can use at once, without any connection.

我们推断 Orion 无法把提醒发进学校的维修系统：它需要员工账号 [C1]，我们也没有找到公开的接入方式。墨尔本大学能做到，是因为学校自己把 App 接入了服务系统 [22]。因此，我们建议不做面向维修人员的提醒，而是提供员工无需接入即可使用的工具。

But all three jobs depend on information Orion already has or can collect: an exact indoor location, other reports on the same facility, and reports across an area. So we infer that Orion could help staff without connecting to anything. Whether it reaches staff across the University depends on the University adopting and promoting it. The team's job is to provide good tools that are ready to adopt at any time.

但这三件事都依赖 Orion 已有或能收集的信息：精确的室内位置、同一设施的其他报告，以及一个区域内的报告。所以我们推断，Orion 不接入任何系统也能帮到员工。能否推广到全校员工，取决于学校是否采用和推广。团队要做的，是提供好用、随时可以采用的工具。

## Users 用户

| User 用户 | Goal 目标 | What they do today 现在的做法 | Sources 来源 |
|---|---|---|---|
| Student<br>学生 | Get a fault fixed, or find a working facility now<br>让故障被修好，或马上找到能用的设施 | Tell a front desk or phone, often vague about the location; many tell no one<br>告诉前台或打电话，位置常常说不清；很多人谁也没告诉 | [I], [S] |
| Front desk staff<br>前台员工 | Take reports and pass them on correctly<br>接收报告并正确转交 | Log reports in the building's system and compare them by hand for duplicates<br>把报告录入大楼系统，人工比对重复 | [I] |
| Checking staff<br>核实员工 | Confirm the fault, its exact place and its cause<br>确认故障、具体位置和原因 | Go on site, work out the extent, write a detailed description<br>到现场确定范围，写详细描述 | [I] |
| Staff on daily checks<br>日常巡查员工 | Find faults before students do<br>在学生之前发现故障 | Walk the building; find about half of all faults<br>巡查大楼，发现约一半的故障 | [I], [10] |
| Faculty facilities staff<br>学院设施员工 | Raise jobs and chase them<br>提交并跟进维修工单 | Raise jobs on SuperUoA; a repeat fault becomes a new job<br>在 SuperUoA 提交工单；重复故障要重新提交 | [2] |
| Contractor<br>承包商 | Find and fix the fault<br>找到并修好故障 | Work from tickets, through their own helpdesk<br>通过自己的服务台按工单工作 | [7], [9] |

## Pain points 痛点

| User 用户 | Pain point 痛点 | Sources 来源 |
|---|---|---|
| Student<br>学生 | No online way to report; must go to a front desk or phone. In the survey, 21 of 34 who met a fault told no one responsible<br>没有线上报告途径，只能去前台或打电话。问卷中 34 位遇到故障的人里有 21 人没有告诉任何负责人 | [I], [C1], [S] |
| Student<br>学生 | Doesn't know where to report; each kind of problem has a different route. In the survey, 7 of 34 wanted to report but didn't know where or how, and 8 of 28 didn't know whom to contact<br>不知道该向哪里报告；不同问题走不同渠道。问卷中 34 人里有 7 人想报告却不知道去哪或怎么报，28 人里有 8 人不知道该联系谁 | [3], [4], [11], [S], [12], [13] |
| Student<br>学生 | Faults can stay for weeks or months. One student post describes this, so it is weak evidence<br>故障可能持续数周甚至数月。仅有一篇学生帖子提到，证据较弱 | [14] |
| Student<br>学生 | Finds out only on arrival that something is broken, closed or too busy (8 of 28)<br>到了才发现设施故障、关闭或人太多（28 人中 8 人） | [S], [3], [16], [17], [18] |
| Front desk staff<br>前台员工 | Compare duplicate reports by hand<br>人工比对重复报告 | [I], [2] |
| Front desk staff<br>前台员工 | Take reports by voice or phone, with vague locations<br>口头或电话接收报告，位置模糊 | [I], [21] |
| Front desk staff<br>前台员工 | Pass reports between separate systems. We infer that this means re-typing<br>在不同系统间转交报告。我们推断这需要重复录入 | [I] |
| Checking staff<br>核实员工 | Must go on site to confirm the fault and find the exact place<br>要到现场确认故障并找到具体位置 | [I] |
| Checking staff<br>核实员工 | Must work out the extent of area problems, such as weak Wi-Fi<br>要自己确定区域性问题（如 Wi-Fi 弱）的范围 | [I] |
| Staff on daily checks<br>日常巡查员工 | Daily checks take staff time<br>日常检查占用员工时间 | [I], [10] |
| Contractor<br>承包商 | Must find the exact room or facility. We infer this from the vague locations above.<br>要自己找到具体房间或设施。这是我们根据上述位置模糊问题推断的。 | [I], [9] |

## User stories 用户故事

Each story links to a pain point and its sources. Priority is for the team to set.

每个故事都对应一个痛点及其来源。优先级由团队决定。

### Students 学生

| ID | Story 故事 | Sources 来源 |
|---|---|---|
| S1 | As a student who finds a broken facility, I want to report it online from where I stand, so that I don't have to find a front desk or phone.<br>作为发现设施损坏的学生，我希望就地在线报告，这样就不必去找前台或打电话。 | [I], [C1], [S] |
| S2 | As a student, I want to choose the exact facility on the map, so that staff know where the fault is without asking me.<br>作为学生，我希望在地图上选中具体设施，这样员工不用再问我就知道故障在哪。 | [I], [21] |
| S3 | As a student, I want to see whether a fault is already reported, so that I can add "still broken" instead of reporting it again.<br>作为学生，我希望看到故障是否已被报告，这样我可以补一句"仍然坏着"，而不是重复报告。 | [I], [19], [20] |
| S4 | As a student, I want to know where my report goes and whether the University has been told, so that I don't assume a repair was requested.<br>作为学生，我希望知道报告会去哪里、学校是否已收到，这样我不会误以为已经报修。 | [S], [C1] |
| S5 | As a student who needs a toilet or printer, I want to see which ones are broken and find the nearest working one, so that I don't waste time.<br>作为需要厕所或打印机的学生，我希望看到哪些坏了并找到最近能用的，这样就不浪费时间。 | [S], [3], [18] |
| S6 | As a student who sees a hazard, I want to be sent to Security or the safety QR code, so that urgent problems reach the right people fast.<br>作为看到安全隐患的学生，我希望被引导到 Security 或安全二维码，这样紧急问题能尽快到达合适的人。 | [4], [11] |

### Front desk staff 前台员工

| ID | Story 故事 | Sources 来源 |
|---|---|---|
| F1 | As front desk staff, I want reports on the same facility grouped together with a count, so that I don't have to compare duplicates with colleagues by hand.<br>作为前台员工，我希望同一设施的报告自动归并并显示次数，这样就不用和同事人工比对重复。 | [I], [20] |
| F2 | As front desk staff, I want each report to carry the exact location chosen on the map, so that I don't have to question students or guess.<br>作为前台员工，我希望每份报告都带着在地图上选定的精确位置，这样不用追问学生或靠猜。 | [I], [21] |
| F3 | As front desk staff, I want to copy a report as text with a map link, so that I can paste it into our building's system without re-typing.<br>作为前台员工，我希望把报告连同地图链接复制成文本，这样可以直接粘贴到大楼系统里，不用重新录入。 | [I] |
| F4 | As front desk staff, I want to see how many reports my building received today and which are still open, so that I can plan the day's checks.<br>作为前台员工，我希望看到大楼今天收到多少报告、哪些还没处理，这样能安排当天的核实工作。 | [I] |

### Checking staff and daily checks 核实与巡查员工

| ID | Story 故事 | Sources 来源 |
|---|---|---|
| K1 | As staff checking a report, I want a map link that opens the exact facility and the student's report, so that I can find it quickly.<br>作为核实报告的员工，我希望地图链接能直接打开对应设施和学生的报告，这样能很快找到。 | [I] |
| K2 | As staff checking an area problem such as weak Wi-Fi, I want to see all reports in that area on the map, so that I can judge the extent before I go.<br>作为核实区域性问题（如 Wi-Fi 弱）的员工，我希望在地图上看到该区域的所有报告，这样出发前就能判断范围。 | [I] |
| K3 | As staff on a daily check, I want to log faults I find in the same place as student reports, so that all of my building's faults are in one list.<br>作为日常巡查的员工，我希望把自己发现的故障和学生报告记在同一个地方，这样大楼所有故障都在一个列表里。 | [I], [10] |
| K4 | As staff, I want to close a report when it is dealt with, and let a new report reopen it, so that the list stays current.<br>作为员工，我希望处理完后关闭报告，并且新报告可以重新打开它，这样列表始终是最新的。 | [2], [24] |

### Faculty facilities staff and contractors 学院设施员工与承包商

| ID | Story 故事 | Sources 来源 |
|---|---|---|
| R1 | As a contractor, I want the map link in the ticket, so that I can find the exact room or facility.<br>作为承包商，我希望工单里有地图链接，这样能找到具体的房间或设施。 | [I], [9] |
| R2 | As faculty facilities staff, I want to see a facility's earlier reports, so that I can show a fault has come back.<br>作为学院设施员工，我希望看到某个设施以前的报告，这样能证明故障又出现了。 | [2] |

## Product value 产品价值

| Pain point 痛点 | How Orion helps 如何帮助 | Value 价值 | Stories 故事 | Sources 来源 |
|---|---|---|---|---|
| No online route<br>没有线上渠道 | Report by choosing the facility on the map<br>在地图上选中设施直接报告 | Report from where you stand. Melbourne logged 676 reports in three months with its app<br>就地完成报告。墨尔本大学使用 App 三个月记录了 676 份报告 | S1 | [S], [I], [22] |
| Vague locations<br>位置模糊 | Every report carries an exact indoor location<br>每份报告都带精确的室内位置 | Fewer site visits just to find the place<br>减少仅为找位置而跑的现场 | S2, F2, K1 | [I], [21] |
| Duplicates compared by hand<br>人工比对重复 | Reports on the same facility merge, with a count<br>同一设施的报告自动归并并计数 | Less checking; the count shows how serious it is<br>减少比对工作；次数反映严重程度 | S3, F1 | [I], [19], [20] |
| Extent of area problems<br>区域性问题的范围 | Reports shown together on the map<br>报告在地图上集中显示 | We infer the extent is visible before anyone goes on site<br>我们推断，到现场前就能看到范围 | K2 | [I] |
| Reports passed between systems<br>报告在系统间转交 | Copy a report as text, or export several, with a map link<br>把报告连同地图链接复制成文本或批量导出 | Works beside each building's system, with no connection needed. Formats still to be agreed with staff<br>与各楼系统并行，无需接入。格式仍需与员工确认 | F3, R1 | [I] |
| Daily check load<br>日常检查负担 | Staff log their own finds in the same list<br>员工把自己发现的故障记在同一列表 | One list for the building<br>一栋楼一个列表 | K3, F4 | [I], [10] |
| Repeat faults lose their history<br>重复故障丢失历史 | Each facility keeps its own report history<br>每个设施保留自己的报告记录 | Repeat faults are easy to see<br>重复故障一目了然 | R2 | [2] |
| No feedback for students<br>学生收不到反馈 | Fault status on the map, with "fixed" and "reopen"<br>地图上显示故障状态，可标记"已修好"或"重新打开" | We infer that students repeat reports less. FixMyStreet shows status and may let reporters reopen a problem<br>我们推断学生会减少重复报告。FixMyStreet 会显示状态，并可能允许报告人重新打开问题 | S3, S4, K4 | [24] |
| Broken facility found only on arrival<br>到了才发现设施坏了 | Broken facilities marked, with the nearest working one suggested<br>标出坏的设施，并推荐最近能用的 | Less time wasted<br>少浪费时间 | S5 | [S] |
| Wrong route for hazards<br>隐患走错渠道 | Hazards sent to Security or the safety QR codes<br>隐患引导到 Security 或安全二维码 | Safety routes are kept<br>保留安全渠道 | S6 | [4], [11] |

**What we hope to offer, not yet proven 我们希望提供的价值（尚未证明）：**

- **Students:** an online way to report that is easy to use, gives feedback and finds a working alternative now.

  **学生：** 一个容易使用、有反馈、还能马上找到替代设施的线上报告途径。

- **Building staff:** reports that arrive with an exact location, already grouped and ready to paste into their own system.

  **大楼员工：** 收到的报告自带精确位置、已经归并，可以直接粘贴到自己的系统里。

- **The University:** a way in for student reports that works beside current systems and needs no change to them.

  **学校：** 一个与现有系统并存、无需改动系统的学生报告入口。

**What Orion can't promise.** Orion can make faults quicker to report, group and locate. Whether repairs get faster depends on the University's own process. The Faculty of Science tells staff to expect most repairs within a week, and up to a month when parts are needed [2].

**Orion 无法承诺的。** Orion 能让故障更快地被报告、归并和定位。但维修本身会不会变快，取决于学校自己的流程。理学院告诉员工，大多数维修预计在一周内完成，需要零件时最长一个月 [2]。

## Direction, not a design 方向，而非设计

These ideas follow from the stories. Design waits until the team agrees on the stories.

以下想法来自用户故事。等团队认可用户故事后，再开始设计。

- Building staff can join Orion for the buildings they look after. Students' reports for those buildings go straight to them. Front desks are where reports start [I]. A simpler option is to send students to the right place, as Otago does with a public request form and a phone number [25].

  大楼员工可以为自己负责的大楼加入 Orion，这些大楼的学生报告会直接发给他们。报告本来就从前台开始 [I]。更简单的做法是把学生引导到正确的地方，奥塔哥大学就提供了公开的申请表和电话 [25]。

- Copying one report as text with a map link comes first. Exporting several reports, filtered by date, open status, building or area, comes next, as a spreadsheet or JSON. We will ask staff which fields they need.

  先做"把单份报告连同地图链接复制成文本"，之后再做按日期、未处理状态、大楼或区域筛选的批量导出，格式为表格或 JSON。我们会询问员工需要哪些字段。

- The tools work on their own from the start. If the University later wants a direct connection, the same report data, with its ID, location and status, can be the starting point.

  这些工具从一开始就能独立使用。如果学校之后希望直接接入，同样的报告数据（含编号、位置和状态）可以作为起点。

- For a building with no staff on Orion, the report form says: "Reported on Orion only. The University has not been told." It also tells the student where to report in person.

  对没有员工加入 Orion 的大楼，报告表单会提示："Reported on Orion only. The University has not been told."，并告诉学生可以去哪里当面报告。

**What a later design must handle 之后的设计必须考虑的问题：**

| Risk 风险 | Rule 规则 | Sources 来源 |
|---|---|---|
| Students expect an urgent response<br>学生以为会有紧急响应 | Hazards always go to Security or the safety QR codes. Each building shows how often its staff check reports.<br>安全隐患一律引导到 Security 或安全二维码；每栋楼显示员工多久查看一次报告。 | [4], [11] |
| Someone pretends to be building staff<br>有人冒充大楼员工 | Staff are approved before they see a building's reports. How to approve them is still open.<br>员工需先获批准才能查看大楼报告；如何批准仍待决定。 | Our judgement<br>我们的判断 |
| Copied text or exports leak personal data<br>复制的文本或导出数据泄露个人信息 | Leave out the student's identity<br>不包含学生身份信息 | 6 of 35 would be put off by privacy worries [S]<br>35 人中 6 人会因隐私顾虑而不愿报告 [S] |
| Automatic closing hides faults that aren't fixed<br>自动关闭会掩盖没修好的故障 | Label it "Closed automatically, not confirmed fixed", and let a new report reopen it<br>标注"Closed automatically, not confirmed fixed"，并允许新报告重新打开 | [24] |

## Still unknown 尚待了解

| Question 问题 | How to find out 如何了解 |
|---|---|
| Can building systems take pasted text or imports? Which fields do they need?<br>大楼系统能否接收粘贴文本或导入？需要哪些字段？ | Ask the same front desks, and a faculty facilities coordinator for SuperUoA [2]<br>询问同一批前台；SuperUoA 的需求可问学院设施协调员 [2] |
| Does the half-and-half split hold in other buildings?<br>"各占一半"在其他大楼是否成立？ | Ask more front desks<br>询问更多前台 |
| Where do students go first, and why?<br>学生最先去哪里报告？为什么？ | Interview students<br>采访学生 |
| Should building staff approve map changes?<br>大楼员工是否应审核地图修改？ | Ask front desks and facilities coordinators<br>询问前台和设施协调员 |

We do not list "the whole repair flow" as a question that blocks us, because Orion's direction does not depend on it.

我们没有把"完整的维修流程"列为阻碍我们的问题，因为 Orion 的方向不依赖于它。

## Next step 下一步

1. The team reviews the users, pain points, user stories and value.

   团队审阅用户、痛点、用户故事和价值。

2. Ask the open questions above when the chance comes. They refine the stories but don't block them.

   有机会时询问上述待解决的问题。它们会让用户故事更完善，但不会阻碍现有的故事。

3. Only then turn the agreed stories into a design.

   之后再把认可的用户故事转化为设计。

## Limits 局限

- Four people, all at front desks, on one day. They described what they see, not how the central system works.

  四位受访者都在前台，且只访谈了一天。他们描述的是自己看到的情况，而不是中央系统如何运作。

- The half-and-half split is the staff's estimate, not a count.

  "各占一半"是员工的估计，不是统计数据。

- Some public sources are old: [6], [8] and [9] date from about 2010 to 2020, and processes may have changed.

  部分公开资料较旧：[6]、[8]、[9] 大约来自 2010 至 2020 年，流程可能已有变化。

- Student posts and articles [14], [15], [16] show that problems happen, not how common they are.

  学生的帖子和文章 [14]、[15]、[16] 只能说明问题存在，不能说明问题有多普遍。

- The user stories have not been shown to any staff or students yet.

  用户故事还没有给任何员工或学生看过。

## Sources 来源

**First-hand evidence 一手证据**

- **[S]** Campus Experience Survey, our own survey. 35 anonymous responses, 24 November – 14 December 2026. The totals for every question are in the [journal](2026-12-18-journal-stakeholders-pain-points-value.md), section 5. 我们自己的匿名问卷，共 35 份回复，各题统计见项目日志第 5 节。

- **[I]** Front desk interviews. Four staff at the Student Hub (2), Hiwa (1) and the Student IT Hub (1), in person, 17 December 2026. Interviewer's notes; no names or recordings, to protect staff privacy. 前台访谈，共四位员工，面对面进行；为保护隐私，不记录姓名，也不录音。

- **[C1]** Access check, 17 December 2026. A team member tried to open the maintenance request form and SuperUoA with a student account; neither opened. 用学生账号尝试打开维修申请表和 SuperUoA，两者都打不开。

**Public sources 公开资料.** The note after each one says how much of it we read. 每条资料后注明了我们读过多少。

University of Auckland and its suppliers 奥克兰大学及其供应商

1. University of Auckland, [Saving water](https://www.auckland.ac.nz/en/about-us/about-the-university/the-university/sustainability-and-environment/sustainable-campus-and-operations/sustainable-practices/water.html). Its maintenance request link opens Maximo (read)
2. University of Auckland Faculty of Science, [Raising Jobs](https://bpb-ap-se2.wpmucdn.com/blogs.auckland.ac.nz/dist/0/594/files/2024/06/Raising-Jobs.pdf), June 2024 (read)
3. University of Auckland, [Intermittent printing issues](https://www.auckland.ac.nz/en/news/notices/2026/intermittent-printing-issues.html), 30 November 2026 (read)
4. University of Auckland, [Report an injury, incident or observation](https://www.auckland.ac.nz/en/health-safety-wellbeing/report-concerns-hazards/injury-incidents-observations-reporting.html) (read)
5. University of Auckland, [Work on Buildings and Services Policy](https://www.auckland.ac.nz/en/about-us/about-the-university/policy-hub/enabling-environment/general/resource-facility-management/work-buildings-services-policy.html) (read)
6. Certus Solutions, [University of Auckland minimises asset risks with IBM Maximo](https://cdn2.hubspot.net/hubfs/505413/Case%20studies%20documents/UniversityofAucklandCSDM.pdf), undated, about 2010. Written by the supplier (read)
7. GETS, [PS25-03-03 Facilities Maintenance City Campus & Accommodation Buildings](https://www.gets.govt.nz/UA/ExternalTenderDetails.htm?id=32525080), 2025 (read)
8. GETS, [Supply of Lift Maintenance Services](https://www.gets.govt.nz/UA/ExternalTenderDetails.htm?id=22803924), 2020 (read)
9. Cushman & Wakefield, [University of Auckland](https://www.cushmanwakefield.com/en/new-zealand/stories/2019/08/university-of-auckland), 2019. Written by the contractor (read)
10. University of Auckland, [Saving energy](https://www.auckland.ac.nz/en/about-us/about-the-university/the-university/sustainability-and-environment/sustainable-campus-and-operations/sustainable-practices/energy.html) (read)
11. University of Auckland, [Contact us](https://www.auckland.ac.nz/en/about-us/connect-with-us/contact-us.html) (read)

Student voices 学生的声音

12. Reddit, [Library power sockets](https://www.reddit.com/r/universityofauckland/comments/wgnmze/library_power_sockets/) (checked by the team)
13. Reddit, [Binding](https://www.reddit.com/r/universityofauckland/comments/1e3ndli/binding) (checked by the team)
14. Reddit, [Piss poor maintenance](https://www.reddit.com/r/universityofauckland/comments/1mt2aya/piss_poor_maintenence/), 18 August 2025 (checked by the team)
15. Reddit, [Rec Centre quality and cleanliness](https://www.reddit.com/r/universityofauckland/comments/1i3x3k6/rec_centre_quality_and_cleanliness/), 18 January 2025 (checked by the team)
16. Craccum, [Issue 4, 2025](https://storage.ghost.io/c/7c/28/7c284d1c-8619-42a7-b650-d47e949894c7/content/files/2025/04/Craccum-04-for-Web.pdf), PDF page 6. Opinion piece on the Kate Edger kitchen (read)
17. Reddit, [Microwave hoggers at Kate Edger](https://www.reddit.com/r/universityofauckland/comments/1mqmx0z/microwave_hoggers_at_kate_edgar) (checked by the team)
18. Reddit, [Printers](https://www.reddit.com/r/universityofauckland/comments/1xhasnt/printers/) (checked by the team)

Studies 研究

19. Chung et al., [CAMPUS: A University Crowdsourcing Platform](https://people.cs.nycu.edu.tw/~armuro/pubs/chung-et-al-2022-cscw-ea.pdf), CSCW Companion 2022. 10 students in Taiwan, who were asked to complete at least 50 activities (read)

Products, standards and other universities 产品、标准与其他大学

20. Snap Send Solve, [How are duplicate reports handled?](https://help.snapsendsolve.com/en/articles/11560117-how-are-duplicate-reports-handled), 2025 (read)
21. University of Edinburgh, [Maintenance Service Guide](https://edwebcontent.ed.ac.uk/sites/default/files/atoms/files/maintenance_service_guide_march_2020.pdf), March 2020 (read)
22. iTWire, [Snap Send Solve mobile app adopted by University of Melbourne](https://itwire.com/your-it-news/mobility/snap-send-solve-mobile-app-adopted-by-university-of-melbourne), 5 July 2018 (read)
23. Amap on Sina, [学会高德地图"上报"功能](https://k.sina.cn/article_5728560566_15572e5b6001002z6y.html), 31 October 2017. Written by Amap (read)
24. FixMyStreet, [FAQ](https://www.fixmystreet.com/faq) (read)
25. University of Otago, [Report an electrical fault](https://ask.otago.ac.nz/knowledgebase/article/KA-10005741) (read)
