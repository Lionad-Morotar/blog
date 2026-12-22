---
title: 单仓测试
description: 单仓协同下测试的担保分层、影响面选择、缓存假绿灯与结构约束
---

一份 CI 全绿可能在哪一层失真？答案分五层：执行真实性、影响面、结构约束、语义验证、人的带宽回收。

#### 单仓里测试的职责从证明变成担保

一个人改 `packages/core` 时，不知道有哪几十个包依赖它。单仓协作里，测试不是「证明我的代码是对的」，
而是让那几十个下游不必各自读他的 diff。与两个邻居的分工：类型系统在编译期管形状；测试管类型表达不了的
东西——时序、跨进程、真实 IO、性能、用户可达性；代码评审管改动该不该存在，但人的带宽固定，量涨上去后
只能退化成看验证产物。不能靠加人吸收增量，只能把判断写进机器，这正是把传统测试接进单仓的起点。

见：[All Code Is Slop (Except Mine)](https://www.youtube.com/watch?v=O_zcc6Xl12g)

#### 测试绿票的五层可信度

第 0 层执行真实性：绿不等于跑过，缓存命中、跳过、空匹配和真跑通过长得一样。第 1 层影响面选择：只跑被牵连
的包，依赖图不准或改动落在图外时选中的集合偏小，偏小的集合同样跑出绿色。第 2 层结构约束：不该存在的依赖
写出来能跑、跑到某天炸。第 3 层语义验证：用例盖具体路径，属性测试盖没写过的路径组合，TLA+ 与 Lean 盖状态
空间本身。第 4 层人的带宽回收：前几层叠够后，评审才从读 diff 退化为看产物——视频、截图、状态机图、验证报告。

见：[All Code Is Slop (Except Mine)](https://www.youtube.com/watch?v=O_zcc6Xl12g)

#### 缓存命中等于没跑过测试

Turborepo 的假设是任务确定性：只要它知道的输入没变，输出必然不变；它不知道的输入会打破这个假设。指纹分两层：
全局哈希含根 `turbo.json` 的任务定义、根 lockfile、`globalDependencies` 列出的文件、`globalEnv` 列出的变量值、
根 `package.json` 依赖的内部包源码；任务哈希默认取该包目录下所有受版本控制的文件，可用 `inputs` 收窄。
`outputs` 是可选项，不声明文件产物时它只回放日志、不缓存文件。所以影响测试结果的环境变量必须显式进 `env` 或
`globalEnv`，否则缓存会把别人机器上的「通过」原样搬给你。判断这次是不是真跑过：`turbo run test --dry=json`，
看 `tasks[].cache.status` 的 HIT / MISS，`cache.local` / `cache.remote` 说明命中来自哪一侧，`hash` 与 `inputs`
用来对指纹；`--dry` 只报计划不执行。

见：[Caching | Turborepo](https://turborepo.dev/docs/crafting-your-repository/caching)

#### no-restricted-imports 只拦静态 import

官方 Rule Details 写明它只作用于静态 import，不作用于动态 import：动态 `import()` 是 `ImportExpression`，
CommonJS `require()` 是 `CallExpression`，两者都逃得掉；TS 的 `import x = require('...')` 只能整体禁，不能按
`importNames` 做名字粒度。这个门挡的是顺手的错误，挡不住为了延迟加载写下的动态导入。要把结构门做实，换成
按解析后路径判依赖图的工具：`dependency-cruiser`（有 `dynamic-import` 依赖类型，规则里可用 `dynamic` 字段）
或 `eslint-plugin-boundaries`；留在 ESLint 里就补 `no-restricted-syntax` 的 `ImportExpression` 选择器。

见：[no-restricted-imports - ESLint](https://eslint.org/docs/latest/rules/no-restricted-imports)

#### 属性测试的失败是自带的反例

属性测试不跑固定样例：它生成输入、检查性质；性质被破时，框架留下导致失败的那条输入（seed 或交互轨迹），并
收缩（shrink）到最小。所以失败天然是一份可重放的证据：同一 seed、同一条序列，再跑一遍应当再次失败。它的
价值在于你拿到一条自己原本想不出来的输入：手写用例只断言一个场景，一个反例证明的是存在某条长度为 n 的序列
让性质不成立，代表一整类输入。同一 seed 重跑却不复现，说明系统里还残留非确定性（时钟、竞态、随机源），那是
要修的真缺陷，不是标 flaky 屏蔽的理由。

见：[Bombadil](https://github.com/antithesishq/bombadil)

#### 不该用测试硬顶的改动

一次性迁移脚本、脚手架、生成器跑一次就废，该做成可重放、可回滚。纯配置与纯样式要断言用户可见结果（DOM
文本、截图），不要断言 class 名这类实现信号。需求还在探索期的原型，测试会锁死错误的接口形状。反过来，任何
「错了不会立刻响」的东西（跨进程时序、并发、GC、缓存失效、时区 locale）和任何会被照抄的模式该靠测试；
需要分寸感的东西别靠 lint 的二值规则，写不成规则的靠 API 形状去堵。

见：[All Code Is Slop (Except Mine)](https://www.youtube.com/watch?v=O_zcc6Xl12g)

#### 现状：单仓测试的工具版图

任务编排与缓存：Turborepo（缓存、remote cache、`turbo query affected`）、Nx、pnpm/npm workspaces。结构约束：
`eslint-plugin-boundaries`、`dependency-cruiser`、`no-restricted-imports`。运行时验证：Playwright 加 CDP；
Bombadil 把属性测试带进 UI。形式化：TLA+ 做协议模型检查，Lean 做算法性质证明。这些不是「更好的单测」，
是不同担保等级的独立层，当成覆盖率工具用只会得到更贵的 flaky。

见：[All Code Is Slop (Except Mine)](https://www.youtube.com/watch?v=O_zcc6Xl12g)
