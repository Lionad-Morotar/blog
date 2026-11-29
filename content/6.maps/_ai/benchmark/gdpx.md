---
title: GDPx
description: SemiAnalysis 的前沿智能体基准，11 个高价值域与 206 条长程任务，域等权口径、分类器记零与每任务成本轴
---

## 评测形态

#### GDPx 按「前沿模型最可能变现的域」选域

GDPx 由 SemiAnalysis 于 2026 年 11 月 1 日发布（v1.0），覆盖 11 个域：芯片设计、网络安全、生物、金融、法律、
量化交易、递归自我改进（RSI）、硬件设计、材料科学、对齐、软件工程，刻意排除政府、房地产与保险。选域依据是
「前沿智能体最可能被部署的域」，而非经济总量：作者认为按 GDP 占比或 O*NET 职业表选域，会把评测摊薄到 AI
短期难以变现的行业。任务不自己造：14 家域内数据合作方各出若干条，合计 206 条。单任务默认预算 8 小时，尽量跑
模型自带的外壳（Opus 5.5 用 Claude Code、GPT-6 Astra 用 Codex、Gemini 4 Carbon 用 Antigravity），无原生
外壳的退化到 OpenCode，全部跑最高推理档，每个任务三次尝试取平均。它被定位为活榜，计划每 3 到 6 个月一版。

见：[GDPx 官方站](https://gdpx.semianalysis.com)、[GDPx 发布文](https://newsletter.semianalysis.com/p/gdpx-measuring-frontier-model-capabilities)

#### GDPx 与 GDPval 的四个不可互译

两个榜都叫「GDP 系」，但四个层面都不通用。选域：GDPval 按占美国 GDP 5% 以上的 9 个行业取 44 个知识工作职业，
共 1,320 条任务（开源 gold 220 条）；GDPx 按前沿模型最可能变现的 11 个域取任务，刻意排除政府、房地产、保险。
形态：GDPval 是 one-shot，prompt 与参考文件把上下文喂到嘴边；GDPx 把模型丢进真实工作环境（数千文件的交易
数据室、真实零日、模拟实验室），默认 8 小时。判分：GDPval 靠专家盲评两两比较加 rubric；GDPx 靠合作方自建的
确定性 verifier 与 rubric，二元与连续混用。读数：GDPval 报「与专家打平或更好的任务占比」，GDPx 报跨域平均
通过率。把两个百分比放进同一张图比较是错的。

见：[GDPx 发布文](https://newsletter.semianalysis.com/p/gdpx-measuring-frontier-model-capabilities)、[GDPval 官方页](https://openai.com/index/gdpval/)

## 评分口径

#### 域等权让单条任务的话语权差出数倍

GDPx 总分是 11 个域的算术平均，每域占 1/11，而域内任务数并不相等（RSI 10 条，对齐 18 条，共 206 条）。
一条任务若三次尝试都通过，在 10 条任务的域里给总分贡献 (1/10)/11 约 0.9 个分点，在 18 条的域里只有约 0.5 个，
单条话语权相差近一倍。这也解释了「最强模型只完成 12% 高价值任务」这类标题为什么不准确：分母不是任务数，
既不按任务等权，又混了部分分与三次尝试的均值。总分移动 3 个点，大致相当于那个 10 条任务的域里翻过 3 条多。

见：[GDPx 官方站](https://gdpx.semianalysis.com)、[GDPx 发布文](https://newsletter.semianalysis.com/p/gdpx-measuring-frontier-model-capabilities)

#### 换口径与换配置造成的位移比一代模型进步还大

同一个模型同一天，把 Metric 从 Score 切到 Partial 并剔除网络安全、生物、对齐三域，GPT-6.2 Astra 从 19.3
升到 32.2，Claude Fable 5.2 从 16.4 升到 29.9，13 个点。作为对照，同一时段榜首从发布日的 12.0 抬到
11 月 26 日的 19.3，只有 7 个点。所以看到 3 点以内的移动，先怀疑口径与运行配置（官方外壳还是 OpenCode、
推理档、8 小时预算），再去看 per-domain 雷达图确认是不是域间再分配，最后才轮到「模型变强了」这个结论。

见：[GDPx 更新文](https://newsletter.semianalysis.com/p/evaluating-recent-model-releases)

#### 安全分类器把拒答直接记成零分

网络安全、生物、对齐这三域里，模型因安全分类器拒答就记 0 分，于是总分把「不会做」与「不肯做」算进了同一个
格子。作者自己也给出剔除这三域、改用部分分的第二个口径，并说明两版都可以算「正确的 GDPx 榜」。剔除后头部两家
的绝对分几乎翻倍，排序却没变（32.2 对 29.9，原榜 19.3 对 16.4）。拿这张榜做安全敏感域的选型时，要看 per-domain
而不是总分，因为总分里混着拒绝行为。

见：[GDPx 发布文](https://newsletter.semianalysis.com/p/gdpx-measuring-frontier-model-capabilities)、[GDPx 更新文](https://newsletter.semianalysis.com/p/evaluating-recent-model-releases)

## 成本与读法

#### 同分区间的每任务成本差五十倍

官方榜面给每任务成本与输出 token 两列，量级差得比分数还厉害：Claude Opus 5.5 约 51.41 美元与 548K 输出
token，Gemini 4 Carbon 约 16.29 与 594K，GPT-6 Astra 约 53.99 与 275K，DeepSeek 4.1 Flash 约 0.94 与
246K，GPT-6 Luna 约 0.92。同分区间里成本可以差五十倍。贵的一侧还在变贵：Claude Fable 5.2 约 88 美元与
1.23M token，用 1.9 倍成本与 3.9 倍输出 token 换来更低的分。跑一整轮全榜，Gemini 4 Neon 花了 15,286 美元，
若缓存命中率达到 Opus 5.5 的水平可省 18%。工程上应当按边际 $/score 选型，而不是只看分数。

见：[GDPx 官方站](https://gdpx.semianalysis.com)、[GDPx 更新文](https://newsletter.semianalysis.com/p/evaluating-recent-model-releases)

#### 榜面数字会滞后一整个版本，引用要带三个限定

榜单表是客户端渲染的，服务端快照会停在上一版。实测同一天走两条抓取通路：一条拿到的仍是 v1.0 的 13 个模型
（Opus 5.5 居首，12.0），另一条拿到的实时前沿图已含 26 个模型（GPT-6.2 Astra 居首，19.3）。
这与 [RuneBench](./runebench.md) 的经验同构：榜面是模型加 harness 的组合，名次随外壳与批次漂移。
所以引用 GDPx 的数字必须连同日期、版本（v1.0 或 v2）与 Metric（Score 或 Partial）一起写出来，
否则三个月后连自己都还原不出当时在比什么。

见：[GDPx 官方站](https://gdpx.semianalysis.com)、[GDPx 更新文](https://newsletter.semianalysis.com/p/evaluating-recent-model-releases)
