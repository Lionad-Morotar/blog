---
title: Claude Managed Agents
description: Anthropic 的托管智能体运行时，在 Messages API 之上封装 agent 生命周期，以脑手分离架构支撑多智能体编排、持久记忆与纵深安全。
---

# Claude Managed Agents

#### 定位：Messages API 之上的托管 agent 运行时

Claude Managed Agents 是 Anthropic 于 2026 年 4 月发布的托管智能体运行时（public beta），在 Messages API 之上封装了 agent 的完整生命周期。
API 只暴露四个概念：agent（版本化配置）、environment（运行沙箱）、session（一次执行实例）、events（执行事件流）。
session 是 append-only 的事件日志而非上下文窗口本身，sleep/wake 恢复、审计与事件切片因此是原生能力而非工程外挂。
有状态的多租户设计也带来合规边界：官方文档明示不支持 Zero Data Retention 与 HIPAA BAA。

见：[Managed Agents overview](https://platform.claude.com/docs/en/managed-agents/overview)

#### 脑手分离：session、harness 与沙箱三接口

Anthropic 工程博客把该运行时的设计哲学概括为脑手分离（decoupling the brain from the hands）：推理模型与执行环境通过三个最小接口解耦。
session 接口提供 wake 恢复与事件切片读取；harness 接口把所有工具调用收敛为 execute(name, input) 的单一形态，使同一模型可跨 harness 迁移；
sandbox 接口按牲口不是宠物（pets vs cattle）对待沙箱，可随时丢弃重建。
凭证代理（credential brokering）是解耦的动机之一：凭证经 egress 侧 vault 注入而不进入模型上下文，kill switch 部署在远离沙箱的基础设施层，出站默认拒绝。
官方给出的收益是首次 token 延迟 p50 降低约 60%。

见：[Scaling Managed Agents: Decoupling the brain from the hands](https://www.anthropic.com/engineering/managed-agents)

#### memory store 与不可变版本

agent memory（research preview）以 memory store（memstore_ 前缀）为单位挂载到 session，单个 session 最多挂 8 个 store，
每条 memory 上限 100KB（约 2.5 万 token），官方建议存多而小的条目而非单一巨文件。
每次写入产生不可变的 memory version（memver_ 前缀），支撑审计、回滚与 redact 合规清除（保留修改者与时间戳、抹去内容本身）。
并发写入靠乐观锁：precondition 支持 not_exists 与 content_sha256 两种前置条件，冲突时返回 409。

见：[Managed Agents Memory](https://platform.claude.com/docs/en/managed-agents/memory)

#### 多智能体策略：tokens should have jobs

Anthropic 平台工程负责人 Katelyn Lesse 在 Vercel Ship 2026 分享中给出的策略框架：多智能体不是默认选项，每种 token 花费都要有明确职责。
Anthropic 在金融任务上以固定预算对比各策略拿到满分的运行占比（Opus 4.8）：纯执行仅 21%，
grading（先定评分标准、评分 agent 不合格打回重做）39%，advising（小模型执行、难题问大模型）44%，dreaming（回顾历史归纳新记忆写回）71%。
做梦领先一大截意味着：比起实时多叫几个 agent，把过往会话经验离线沉淀为记忆的持续学习收益更高。

见：[indigo 整理的分享全文](https://x.com/indigox/status/2111003858801705308)

#### 多智能体的 15 倍 token 税

成本与收益同源。Anthropic 多智能体研究系统的数据：多智能体系统约消耗单次聊天 15 倍的 token，单 agent 带工具调用约 4 倍；
token 用量能解释 BrowseComp 上约 80% 的性能方差，多智能体带来 90.2% 的相对提升。
这组数据改变了争论走向：Cognition 在 2025 年 6 月发文《Don't Build Multi-Agents》反对多智能体，
约十个月后以《Multi-Agents: What's Actually Working》修正立场，分歧焦点从该不该用转为上下文工程如何做对。

见：[How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)

#### dynamic workflows：agent 自写工作流并启动 runs

2026 年 10 月上线的 dynamic workflows 让 agent 自己编写 workflow 并启动 runs，由 agent 配置的 multiagent 编排开关启用。
分享中给出的数据：单次 workflow 最多编排约 1000 个 agent、并发约 64；
对 70 个 bug 的实验中单 agent 平均找出 14 至 27 个，dynamic workflow 找到 66 个。
机制上是把编排代码从人写给模型写：模型生成确定性流程，运行时再廉价地批量执行。

见：[Managed Agents Workflow runs](https://platform.claude.com/docs/en/managed-agents/workflow-runs)

#### 缩权不是结构性安全解

给 agent 减少工具与权限看似安全，实则把防线建立在「模型不会做某事」的行为假设上，而该假设随模型版本更替必然过时。
工程博客的实证：某缺陷在 Sonnet 4.5 上表现为 context anxiety（上下文焦虑），靠在长上下文特定位置插入 resets 修复；
到 Opus 4.5 同一行为消失，那些 resets 成了死代码。
结构性解法是把防线建在模型之外：基础设施层出站默认拒绝、在线分类器与跨会话离线审查等纵深防御，而非依赖模型当前的行为习惯。

见：[Scaling Managed Agents: Decoupling the brain from the hands](https://www.anthropic.com/engineering/managed-agents)
