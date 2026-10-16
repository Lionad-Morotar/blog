---
title: FDE
description: 前沿部署工程师（Forward Deployed Engineer），AI 落地交付岗位的角色边界、市场爆发、面试形态与薪酬现实。
---

#### FDE：驻场把模型交付成生产系统的 AI 落地角色

前沿部署工程师（Forward Deployed Engineer, FDE）是嵌入客户环境、把大模型交付成可运行生产系统并对结果负责的工程师。
Palantir 在 2000 年代中期为情报客户首创这一角色：客户数据高度机密、需求说不清，逼出了把工程师派驻客户现场的模式。

其定义性特征是端到端所有权：第一天梳理问题的人，就是上线后系统故障被半夜叫醒的人。顾问交付报告，解决方案工程师配置已有产品，FDE 交付并在生产环境继续持有系统；普通工程师用一个能力服务所有客户，FDE 为一个客户动用所有能力。

角色存在的根因是两坨知识分处合同两侧：客户团队掌握数据结构、合规规则与遗留系统，模型公司掌握提示模式、
检索增强生成（RAG）策略与评测框架，没有一边同时拥有两坨。企业 AI 项目的高阵亡率放大了这一缺口：
MIT NANDA 实验室 2025 年报告估计，全球企业在生成式 AI 上投入三四百亿美元，约 95% 的项目没有产生可写进财务报表的价值。

市场在 2024 至 2026 年爆发：OpenAI 于 2024 年底建制 FDE 团队，Anthropic 在 Applied AI 组设「founding FDE」，
Google Cloud、Databricks、Scale AI 跟进。LinkedIn 2026 年 1 月全球劳动力报告显示该岗位自 2023 年增长 42 倍
（同期 AI Engineer 为 13 倍）；Indeed 平台岗位数从 2025 年 4 月的 643 个涨到 2026 年 4 月的 5330 个，
被《华尔街日报》称为科技行业最热门的工作。国内字节、腾讯也已放出 FDE 岗位，另有为中小企业做定制落地的独立 FDE 生态；
岗位尚无全球统一定义，各家对其序列归属与职责切分仍在漂移。

见：[前线部署工程师（范冰，免费全书）](https://github.com/xdash/FDE-the-Guidance-Book-of-Forward-Deployed-Engineer)

#### FDE 面试筛的是问题分解与需求发现，不是算法

各家 FDE 面试把编码当作门槛而非区分项，重心放在把模糊问题拆成可执行方案、对非工程师讲清技术取舍。
Palantir 设分解轮（Decomposition Round），不写代码，把一个真实世界的模糊挑战拆成数据结构、API 与组件；
另有学习轮，现场读懂陌生系统并扩展。OpenAI 的流程含约一周的带回家项目（如为产品目录搭语义检索）加现场答辩，
评估重点是能否用平实语言解释技术选择、并在客户需求变化时调整设计。

Anthropic 面试分五关：动机面（为什么选驻场而非传统研发）、Claude 加 MCP 工具链的部署推演、编码轮、
客户模拟轮（面试官扮演不懂技术的高管与挑剔架构师，候选人不打开编辑器、全靠提问完成需求发现）、
使命轮（道德冲突题，公认最难）。

见：[Forward-Deployed AI Engineer: Role, Pay, and Path](https://aiengineerinsights.com/blog/forward-deployed-ai-engineer/)、
[36kr：硅谷最火的新岗位](https://36kr.com/p/3960032943504520)

#### FDE 薪酬溢价在股权，天花板低于研究工程岗

2026 年美国区薪酬带（Levels.fyi 等招聘数据口径）：Google Cloud FDE base 约 $127K–183K；
Palantir FDSE 总包约 $171K–295K，中位约 $211K；OpenAI mid-level base 约 $160K–280K；
Anthropic FDE 年薪约 188 万至 215 万美元。相对同级软件工程师的溢价几乎全部在股权，
而头部 AI 公司均为未上市私司，股权是纸面财富，兑现依赖 IPO 或并购。对照职级带，
FDE 薪酬上限刚好碰到高级软件工程师的起点，核心模型、训练、评测等研究工程岗位仍更高，最热门岗位不等于最高薪岗位。

国内现实明显更凉：钛媒体 2026 年 8 月访谈五位一线从业者，传闻中的百万年薪几乎无人真正拿到，
有从业者拿的仍是产品经理薪资，FDE 实习生日薪 200 元、每周工作近 50 小时，
独立从业者的项目报价还要自担获客、返工与运维成本。受访者的共同观察：国外客户愿为过程付费，国内只对结果买单。

见：[钛媒体：第一批做 FDE 的人，离高薪差远了](https://www.tmtpost.com/8094851.html)、
[Forward-Deployed AI Engineer: Role, Pay, and Path](https://aiengineerinsights.com/blog/forward-deployed-ai-engineer/)
