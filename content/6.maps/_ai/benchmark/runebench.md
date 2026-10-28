---
title: RuneBench
description: 用 RuneScape 长程玩法测 coding agent 的基准，峰值 XP 速率、harness 漂移与每小时成本三条口径
---

## 评测形态

#### RuneBench：把 RuneScape 交给 agent 自己写脚本玩

RuneBench（runescape-bench）给 coding agent 一个 8 倍速、无头的 RuneScape 服务器（基于 LostCity 的 2004scape 实现），
agent 通过 MCP 的 execute_code 写 TypeScript 片段，经 rs-sdk 读游戏状态、发动作，另配一份从游戏 wiki 抽出的
markdown 资料库（技能攻略、物品属性、NPC 位置）供它检索。任务是 16 个单技能训练（15 分钟与 30 分钟两档）
加 8 个金币积累任务（4 种开局 × 两档时长），单技能分数取任意 15 秒窗口内的最高 XP 速率，跨技能聚合时对速率取对数平均。
整套跑在 Harbor（Terminal-Bench 团队出的沙盒评测框架）上，trial 结果同时记 token 开销，所以榜面天然是
「分数 × 每小时花费」两个维度。到 2026 年 10 月已有上百个模型配置入库，作者 9 月称 GPT-6 一代已把它打到接近饱和，
之后的讨论重心转向便宜模型的成本前沿。

见：[runescape-bench README](https://github.com/MaxBittker/rs-bench)

## 评分口径

#### 按总量打分会把智能体驯化成刷子

最初的任务是在固定时间内累计尽可能多的 XP，结果高分轨迹全部收敛成同一种形态：挑一个够近的资源点，
不间断地刷到时间结束，任何换目标、跑图、试新方法的探索都在拖低分数。作者把指标改成任意 15 秒窗口内的
峰值速率，才让「发现更高级打法」重新变得有回报。这套口径的工程细节比指标名更值得抄：tracker 采样间隔是
15 秒，任何短于 12 秒的窗口都会被丢弃，因为那多半是 tracker 重启或重复启动切出来的伪影而非真实速率
（12 秒留了 3 秒余量）；这个常量在提取脚本、两个校验脚本与前端常量里各存一份，靠
check-xp-normalization-sync.ts 守漂移。分数还要再除以 200（8 倍服务器速度 × 25 倍经验倍率）还原成真游戏的
XP/min，换环境时漏掉这层归一化，数字会和真实进度差两个数量级。工程上应当把峰值与稳定产能拆成两条曲线看：
峰值测的是策略上限，能不能持续跑得住要另算。

见：[extract-utils.ts](https://github.com/MaxBittker/RuneBench/blob/main/shared/extract-utils.ts)

#### 同一个模型的名次会随 harness 与镜像版本漂移

翻这张榜会发现，同代模型之间的差距有时小于同一模型不同配置之间的差距：GPT-6.1 Sol 在 low 档的平均峰值约
1311 XP/min，high 档约 1938，而榜单上相邻名次之间常常只差几十。更麻烦的是时间轴。SDK 不是中立的量尺，
作者用「跑一批任务、归类失败、补 SDK 能力」的循环把它养出来，早期模型拿低分可能只是工具面缺了某个操作，
不是策略差；镜像版本一换（经验归一化改动前后的 v40 与 v52、v53），历史分数与新分数就不在同一坐标系，
旧批次被整批归档、不计入当前榜。所以这张榜适合横向看同一批次的相对位置，不适合把某模型半年前的名次拿来比。

见：[RuneBench 官网](https://maxbittker.github.io/runebench/)

## 成本轴

#### 饱和之后，区分度落在每小时花费上

2026 年 10 月 26 日作者的判断是 GPT-6.1 Terra 在 ~$2/hr 档帕累托最优，而 GPT-6.1 Sol 只贵 1.5 倍。
这个 $/hr 的口径是把每个 trial 的 cost_usd（result.json 里的 agent_result.cost_usd，缺失时用 token 数按
shared/pricing.ts 价目反算）除以实际 wall-clock 时长；30 分钟的任务在 8 倍速下覆盖 4 小时游戏时间，
所以它衡量的是「把 agent 挂着跑一小时」的 token 钱，不含容器与游戏服务器的算力。价目表与实际开销还会脱钩：
GPT-6.1 Terra 在默认档位写出了 2.2 倍于 Sol 的 reasoning token，单价便宜一半最后只便宜三成。
选型时按实测的边际 $/score 判断更可靠，多花 50% 的钱只买到 20% 的峰值提升时，便宜那档划算；
同一批 30 分钟数据里 Terra 约 $2.28/hr、Sol 约 $3.45/hr，平均峰值 1125 对 1361。

见：[max on X](https://x.com/maxbittker/status/2114813754529767498)、
[GPT-6.1 Sol, Terra and Luna: Benchmarks, Pricing and Tests](https://computingforgeeks.com/gpt-6-sol-luna-released-features-benchmarks)
