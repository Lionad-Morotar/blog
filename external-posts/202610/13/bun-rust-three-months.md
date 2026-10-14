---
title: Bun 重写三个月后：时间挤掉了叙事里的水分
description: 7 月 Jarred 与 Kelley 的争论里，技术论点被语气骂战淹没。三个月后 v1.4.0 到 v1.4.3 的公开数据逐项复核：靶心兑现了，营销归因蒸发了，双方各有失实。
created: 2026-10-13
---

7 月 8 日，Bun 作者 Jarred Sumner 发了一篇《Rewriting Bun in Rust》。数字很扎眼：50 个 Claude Code 动态工作流、11 天、约 53.5 万行 Zig 机械翻译成 Rust、约 16.5 万美元 API 成本，测试套件在六个平台全绿，0 删除 0 跳过。第二天，Zig 作者 Andrew Kelley 以《My Thoughts on the Bun Rust Rewrite》回应。Hacker News 上那条 707 评论的线程里，绝大多数在吵「stinky manager」算不算人身攻击、个人博客该不该更体面，真正落到技术论点的没几条。

三个月过去，情绪退了潮，数据浮了上来。v1.4.0 在 8 月 20 日正式发布，到 10 月 10 日的 v1.4.3 已经四个版本；Claude Code 从 6 月 17 日起就在生产环境跑 Rust 版 Bun，Prisma Compute 公测也押在 canary 上。把这三个月能拿到的公开数据逐项复核，可以重新裁定那场争论里谁说了什么、什么兑现了、什么蒸发了。

## 靶心兑现：一类 bug 从语言里消失了，崩溃没从产品里消失

Jarred 给重写的核心理由是稳定性。他列了一串 v1.3.14 修掉的 bug：node:zlib 的 heap-use-after-free、node:http2 重入回调触发的 use-after-free、UDPSocket.send 里 valueOf 回调 detach ArrayBuffer 导致的越界写、crypto.scrypt 的内存泄漏、CSS parser 的 double-free。这些大多属于同一类：手动管理内存与垃圾回收值混用时，生命周期没对齐。他的论点是，在 safe Rust 里，use-after-free、double-free、错误路径忘记释放会变成编译错误，而不是靠风格指南加 code review 去防。

这一项兑现了。复核 crash issue 标题，Rust 时代 37 条里 use-after-free / double-free 出现 0 次；官方四份 release notes（v1.4.0 到 v1.4.3）里这两个词也出现 0 次，对比重写长文列举 v1.3.14 修复清单时该词密集出现。逐条甄别后，8 月以后真正属于 UAF/DF 语义的 issue 只剩 2-3 条，且全部位于 C/C++ 边界：node:http2 跨 TLS 升级 Duplex 的 use-after-free（已修）、N-API finalizer 场景下 libsql 的 double sqlite3_close_v2（第三方库边界）、JSC GC 内部崩溃（C++ 引擎层）。这跟博客自认的约 4% unsafe 代码（约 1.3 万处 / 78 万行）位置一致，残余问题集中在 Rust 与 C/C++ 交接的地方。

内存泄漏侧有生产硬数据。Prisma 把 Compute 公测押在 Rust canary 上，给的实测依据是：S3 ArrayBuffer 泄漏在 v1.3.14 上大约第 96 次迭代就越过 900 MiB 直到容器 OOM，Rust canary 跑 4096 次迭代峰值约 118 MiB。博客自己的 Bun.build() 泄漏表也对得上：2000 次构建，v1.3.14 涨到 6745 MB，v1.4.0 稳在 609 MB。生产侧也有正面信号：Claude Code 切到 Rust 版 Bun 后，Linux 启动 p50 从 517ms 降到 464ms，用博客的话说「基本无人察觉」。

但「消灭了一类 bug」不等于「消灭了崩溃」。最公平的对照是各版本发布后 30 天窗口的 crash 报告数：v1.3.11、v1.3.12 各 12 条，v1.3.14 是 7 条，而 v1.4.0 是 26 条，v1.4.1 是 24 条。发布潮强度约为 Zig 版对照的 2-3.7 倍。9 月（Rust 首个完整月）crash 占当月全部 issue 的 4.2%，与 Zig 历史最差发布月（2026-04）持平；10 月前 13 天回落到 1.7% 的常态区间。图景是「发布期恶化、随后回落」，不是改善。

对 8 月 20 日以后的 37 条 crash 逐条分类，剩余崩溃的主体是：bun test 新引入的并行/隔离功能约 8 条（22%）、JavaScriptCore/GC 崩溃 5-6 条、N-API/C 边界 3 条、standalone executable 模式 4 条、Windows 平台特有 5-6 条。剩下的崩溃集中在 C++ 引擎层、新功能的 bug 和平台边界，恰好是「换语言」覆盖不到的区域。

这里有一个必须先声明的方法论断层：crash label 的口径在 2025-12-01 出现断崖（从每月 100-350 条骤降到 5-44 条），时间与 Anthropic 收购（12-02 宣布）后的仓库管理变化重合，无法外部确证具体机制。所以全部对照只用断崖后的同口径区间，断崖前的数据不参与比较。

## 归因挤水分：体积、LTO、性能的承诺没扛住数据

博客的承诺不止稳定性。体积、性能、链接优化也被写进了「Bun is better in Rust」的叙事。三个月后逐项看，水分不小。

体积是最先蒸发的。重写长文说「~20%」，基于 canary（Linux 70 MB / Windows 76 MB）；发布博客改口「up to 17%」并承认 macOS 大约 1 MB；直接下载官方 release artifact 实测（MiB），到 v1.4.3 已经变成：linux-x64 从 88.46 到 84.86（-4.1%），windows-x64 从 93.92 到 91.92（-2.1%），darwin-arm64 从 60.17 到 67.21（+11.7%）。v1.4.2 到 v1.4.3 三平台体积回涨 11.9-13.9%。归因不难找：v1.4.3 内建了 bun check（兼容 tsc 的类型检查器）等新功能，一个功能带来的体积增量（约 +9 MB）盖过了整个 Rust 重写的语言收益（博客自述重写本体贡献 Linux -6.8 MB）。而且「~20%」从始至终没在正式产物上成立过，v1.4.0 实测是 -12.9% / -9.8% / macOS +0.7%，官方也自认其中一部分来自 ICU 懒解压与 Identical Code Folding，这些本可以独立于重写进行。这正是 Kelley「体积与语言无关、是工程决策」论点的最强注脚。

LTO 的归因也不成立。博客说「Rust 支持跨语言 link-time optimization，能跨语言内联」，暗示为语言优势。但跨语言 LTO 是 LLVM 系的能力，Zig 同享：Zig 自 2021 年 1 月（PR #7856，andrewrk 本人）就支持跨 Zig↔C/C++ 的 LTO，release 模式曾启发式默认开启，2025 年 1 月因「LLD has too many LTO bugs」关闭默认。措辞是 LLD 而非泛 LLVM，但 Bun 的 Rust 构建同样用 ld.lld 做 ThinLTO 链接，这个 bug 两边都吃。更关键的是，Jarred 自 2023 年起就在反复为 Bun 启用 LTO（#6625、#12290、#17139、#18348），重写之前 #29618（2026-04-23 合入）已让 Zig 编出的 bitcode 参与跨语言 LTO，v1.3.14 的 CI 最终链接实测带 Full LTO（链接耗时 16m35s）。所以「Rust 才有跨语言 LTO」在技术上是误导。

性能 +2-5% 的方向没被证伪，但归因和幅度被削弱。HTTP 吞吐 +2.8~4.8%、build +2.2~4.7% 这组数字没有第三方独立复现，也没人提出反驳数据。但社区普遍指出，这个幅度在 LLM 辅助优化时代不构成语言证据——simonw 的看法是，把同样的 16.5 万美元花在 Zig 版本上跑 Fable，大概也能换来这 5%。v1.4.0 发布博客里更大的性能数字（CPU -2x、内存 -13~48%、启动 2x）主因是 mimalloc 统一、GC 定时器优化、JSC 升级，全是工程优化而非语言特性，这一点 Jarred 在发布博客里没把它们归于 Rust，叙事是克制的。

编译速度是 Kelley 的第四问，也是博客全文回避的一项（通读确认无此节）。Kelley 问：Zig 编译器项目约 60 万行，跟重写前的 Bun 差不多大，他 clean cache 从零构建 16 秒、增量编译每次编辑 90 毫秒，Bun 重写后对应数字是多少？发文后六周内的实测给了分裂的答案：CI/发布构建 Rust 快 5 倍以上（30m06s → 5m37s，独立复现 24m24s vs 5m40s，Zig 侧 Full LTO 链接独占 16m35s 是主因）；但开发者本地构建 Zig 反而快（clean release 3m36s vs 5m50s，增量 48.6s vs 65.4s）。Rust 的 CI 优势主因是 90 多个 crate 可并行加 ThinLTO 的低链接成本，不是语言本身。旁证是 Zig 分叉 Buz：用 Zig 0.16 的真增量编译重做构建、清掉 1.1 万行死代码，实现亚秒级增量构建，Zig 核心成员 kristoff_it 评论说这证明了 Bun 本可以一直拥有快构建。

## 各有失实：指控被证据反杀，承诺没全部兑现

争论里双方都有站不住的地方。

Kelley 最重的一条指控是 fuzzing。他写：「博客声称他们在 fuzz Zig 代码，而我们通话时整个 Bun 团队说他们没在 fuzz 任何东西。这看起来是 outright fabrication（彻头彻尾的编造）。」Jarred 本人到 HN 线程贴了证据链：Fuzzilli 集成 PR #24826，以及多条修复 Fuzzilli 在 Bun Zig 代码里发现问题的 PR（#28926、#28934、#29255、#29210、#29199）。mtlynch 的裁定评论下了「unfounded claim（无根据的指控）」的结论。之后 Kelley 悄悄把原文里的「outright fabrication」删掉了，没有标注编辑，原版与更新版的 archive.is 快照都在线程里贴着。时间线上有弹性：Fuzzilli 集成 2025-11-20 合入，收购 12-03 宣布，通话发生在两者之间还是之前，双方对「fuzz 的定义和范围」可能各说各话。但「fabrication」这个词，证据不支持。

Kelley 另一条暗示也无据。他说「我们大概试图告诉你启用 LTO，你没听」，但 Bun 仓库里查不到 andrewrk 任何 LTO 相关记录；相反，Jarred 自 2023 年起一直在自主推进 LTO，v1.3.14 已实际带 Full LTO。「不听劝」这个叙事，公开记录撑不起来。

Jarred 侧也有没兑现的。稳定性总量的改善没有任何数据支持（见前述发布潮 2-3.7 倍、9 月占比持平历史最差月）。「逐步去 unsafe」的承诺，simonw 的 unsafe 曲线显示合并日 13907 到 7 月 16 日 13995，两个月零下降，这侧面证实「从忠实 Zig 移植逐步重构为地道 Rust」尚无进展。重写自身也引入了回归：Jarred 承认 19 个已知回归（均已修），v1.4.1 的 release notes 有 15 处「regression in 1.4.0」，v1.4.2 是隔日热修（专修 v1.4.1 引入的 Elysia 构建回归与 AsyncLocalStorage 内存泄漏），v1.4.3 有 25 处 regression 提及，其中 bun pm pack 失败时的 int cast panic 带着典型 Rust panic 文案「range end index out of range」，缺陷直接产生于 Rust 代码。修复吞吐维持高位（v1.4.1 修 202 个、v1.4.3 修 166 个，对照 Zig 时代单版 82-155 个），但「测试全绿」和「没有回归」是两回事。

## 治理代价：先合并后解释，下游开始解耦

争论里唯一获得跨阵营共识的减分项，是治理。

Rust 移植 5 月 14 日 merge 进 main，但 merge 不等于发版。tomlockwood 在 HN 质疑：合并六周仍无 release tag，robobun 在仓库里有近 1300 个开放 PR，重写工作 5 月初就开始了，所以更像是一个进行了两个月、远未完成的重写，而不是「11 天完工」。v1.4.0 正式发布是 8 月 20 日，距离 merge 三个月。这中间的 canary 期，是 Claude Code 和 Prisma Compute 在生产替你试错。

Zig 侧，Bun 维护的 Zig 分叉（曾让编译快 4 倍）被弃修，没有 LTS，没有 CVE 支持流程。下游开始用脚投票：yt-dlp 弃用了 Bun 支持，Electrobun 2.0 选择与 Bun 解耦。这些是争论之外真实发生的成本。

## 共同回避：崩溃大头不在 Rust 层，百万行代码没人能审

双方都没正面回答两个问题。

一是换语言收益的天然上限。剩余崩溃的主体在 JavaScriptCore（C++）和 unsafe/C 边界。只要 Bun 继续用 JSC、uWebSockets、BoringSSL、SQLite 这些 C/C++ 库，它的 unsafe 就会比纯 Rust 项目多，这是博客自己也承认的天花板。语言重写把 Rust 层的 UAF 消灭了，但产品崩溃的大头本来就不在 Rust 层。

二是 100 万行 LLM 代码的长期可维护性与可审查性。HN 上最锐利的方法论批评至今无人正面回答：当测试套件是爬坡式全量通过的，「测试全过」就不再提供泛化证据，应该留一个 hold-out 集。重写靠的是语言无关的 TypeScript 测试套件加对抗式审查，但对抗式审查者也是 Claude，审查的质量边界没有外部基准。unsafe 约 4%（1.3 万处 / 78 万行，78% 是单行）是起点不是终点，两个月零下降说明「逐步重构为地道 Rust」这件事，比合并一个 PR 难。

## 三个月后的判决

对 Jarred：11 天百万行重写作为工程事件真实且可控（测试全绿、0 删除跳过、生产两处运行验证），「safe Rust 把 UAF/double-free/忘记释放变成编译错误」的靶心承诺在数据上兑现，Drop 驱动的泄漏修复有前后对照。但稳定性总量的改善无数据支持，「逐步去 unsafe」两个月零进展，体积、LTO、性能三项营销归因被拆穿——收益来自重写加一批本可独立进行的工程优化的组合，语言因素的独立贡献小于博客暗示的规模。

对 Kelley：体积工程与重写无关、博客回避编译速度、「问题的主战场不在语言特性」这三点成立，且在崩溃结构数据上反复被验证。但 fuzzing「fabrication」指控被证据反杀并暗中删改，「试图告诉你启用 LTO」在 Bun 仓库无任何记录。

三个月后的回答可以归结成一句话：Rust 重写成功地把一类 bug 从语言里消灭了，但没有把崩溃从产品里消灭；而产品承诺里被营销放大的部分，三个月的数据已经把水分挤掉了大半。

[^origin]: [Rewriting Bun in Rust](https://bun.com/blog/bun-in-rust)：Jarred Sumner，2026-07-08；[My Thoughts on the Bun Rust Rewrite](https://andrewkelley.me/post/my-thoughts-bun-rust-rewrite.html)：Andrew Kelley，2026-07-09
[^hn]: [HN 讨论：My thoughts on the Bun Rust rewrite](https://news.ycombinator.com/item?id=48843352)：817 分 / 707 评论，含 Jarred 贴 Fuzzilli PR 实证、mtlynch 的 unfounded claim 裁定、Kelley 暗改原文的 archive.is 对照
[^prisma]: [Prisma 博客](https://www.prisma.io/blog)：Prisma Compute 公测押 Rust canary 的实测依据
[^buz]: [Buz: a drop-in replacement for Bun using modern Zig](https://ziggit.dev/t/buz-a-drop-in-replacement-for-bun-using-modern-zig-with-sub-1s-incremental-builds/16891)：2026-07-24，HN 305 分
[^verdict]: 本文数据复核自 [Bun Rust 重写终审判决](../../../docs/research/2026-10-13-bun-rust-verdict.md)，原始材料归档于 zRefs/bun-rust-verdict/
