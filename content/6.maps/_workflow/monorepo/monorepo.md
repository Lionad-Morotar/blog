---
title: Monorepo
description: Monorepo 是一种将多个项目放在同一个代码仓库中的管理方式，旨在提高团队协作和代码复用效率
original_path: "/_workflow/monorepo.md"
---

## TODO

* [现代 Monorepo 工程技术选型，聊聊我的思考](https://juejin.cn/post/7102452341210611720)
* [Monorepo Tools](https://monorepo.tools/)
* [Monorepo 的这些坑，我们帮你踩过了](https://juejin.cn/post/6972139870231724045)

## 简介

#### monorepo 是什么？

monorepo 对应 multi-repo，是"把多个仓库放到一个仓库中来管理"这种技术的统称，它可以给不同项目带来一致的工作流，使团队协作更加容易，减小项目的开发和维护成本。

#### 仓库结构而非运行时结构，与单体应用正交

monorepo 描述的是仓库布局而非部署形态，同一个仓库可以容纳多个独立部署、独立发布节奏的应用，与单体应用（monolith）
是两个正交概念。三种最易混淆的相邻方案：git submodule 与 subtree 仍是多仓库，跨仓变更没有原子性；npm link 加私有
registry 复制了安装成本与版本漂移问题；工作区（workspace）是包管理器的机制层，monorepo 是仓库策略层，前者是后者
的实现手段之一。

#### 按五个核心问题分层理解 monorepo 工具链

monorepo 工具链可按五个核心问题分层，每层选型互相独立、可单独替换：包间引用（链接层，workspace 协议与 catalog）、
依赖安装（安装层，单一 lockfile 与严格 node_modules）、任务调度（编排层，Turborepo 与 Nx 的哈希缓存、受影响过滤）、
版本发布（发布层，changesets 与 workspace 协议替换）、规模治理（治理层，边界规则、CODEOWNERS 与 Git 性能工具）。
遇到 monorepo 症状时，工程上应先判断属于哪一层，再谈方案。

#### 使用 monorepo 能解决什么问题？

* 重复编码：不同项目需要维护多套基础建设（Husky、Linter、Test、CI、Sentry、Sonar）
* 简化调试：多仓共享及调试代码成本高昂
* 版本管理：公共部分代码一定是最新版本，所以便于调试和发版

#### 使用 monorepo 带来了什么问题？

* 幽灵依赖：除非使用 pnpm 严格限制依赖，不然很容易碰到幽灵依赖的问题
* 按需构建：需要手动使用 yarn lerna:changed 找出变化的项目进行按需构建
* 提交记录混乱：需要使用更规范的分支管理及提交信息管理

## 主题

### Monorepo 工具

* [Turborepo](/maps/_workflow/monorepo/turborepo) - Vercel 推出的 Monorepo 构建系统，提供任务管道和远程缓存
* [Monorepo 工具横评：pnpm、Turborepo、Nx、Rush](https://mp.weixin.qq.com/s/iOMaCN3n6h8e8g2o6JNOjw) - 按严格依赖布局、受影响分析、任务编排与缓存、发布编排、导航与边界、AI 友好度六项能力逐项对照的选型分析

#### 2026 年 10 月的 monorepo 工具版图

截至 2026 年 10 月：pnpm 12.x 保持每周发版、11.x 维护线并行，并长出了 pipeline 编排命令，包管理器与编排器的边界
在松动；Turborepo 2.11（2026-10-20 发版）仍为 2.x 稳进迭代；Nx 24 刚发布，23.3 引入 Task-Based Affected，方向明显
agent 化（Polygraph 元 harness、动态任务打包与 Ultracache）；changesets 3.0（2026-08-11）在 publish 时委托各包
管理器 CLI 处理 workspace 协议；Lerna 10 与 Yarn 4 仍在维护；TypeScript 7（原生编译器）已是 npm latest、7.1 beta
滚动中，全仓 tsc 的编译成本模型被改写，编排工具的缓存收益需要重新计算。

见：[Releases · pnpm](https://github.com/pnpm/pnpm/releases)

## Rush

* [Rush 工具详解：概念、使用场景与优势分析](https://blog.csdn.net/i042416/article/details/145900916)

#### subspaces 拆分 lockfile 是冲突面转移而非消除

subspaces 把单个大 lockfile 拆成多个子空间各自管理，常被当作超大仓的无痛分治手段。
Rush 的 RFC-4230 自己写明：拆分确实缓解了单点协调问题（不相关包的依赖升级互相牵制、lockfile
合并冲突），但会引入新的协调成本，且麻烦随子空间数量增长——跨子空间仍共享同一个 workspace，
workspace: 协议仍可跨子空间依赖，版本约定与公共依赖升级仍需全局治理。选型时应把它理解为
「把冲突面从一份文件转移到多份文件的边界上」，而不是冲突的消除。

见：[RFC-4230: Rush Subspaces](https://github.com/microsoft/rushstack/blob/main/common/docs/rfcs/rfc-4230-rush-subspaces.md)

## Lerna

见：[Lerna Doc](https://lerna.js.org/docs/introduction)

#### lerna 如何管理项目间的依赖？

使用 lerna bootstrap --use-workspaces 指令将会使 lerna 代理包管理器的依赖 linking 过程（类似 yarn 的 pnp 模式）；如果不带 --use-workspaces 指令，
将会使用传统的符号链接进行依赖管理。

#### lerna 如何管理并行任务的依赖关系？

可以在 nx.json 中启用 targetDefaults 配置指定任务间的依赖关系。

```js
{
  ...
  "targetDefaults": {
    "build": {
      "dependsOn": ["^build", "prebuild"]
    },
    "test": {
      "dependsOn": ["build"]
    }
  }
}
```

![[Command Execution](https://lerna.js.org/docs/concepts/task-pipeline-configuration)](https://mgear-image.oss-cn-shanghai.aliyuncs.com/image/other/20221005225436.png)

#### lerna 的任务缓存哈希来源？

可以在任务中启用任务的缓存，如果项目源文件、项目依赖、全局配置、执行环境（NodeJS Version）、命令行参数等条件都没有改变，则这个项目的任务就会命中上一次缓存。

## Turborepo

Turborepo 是 Vercel 推出的 Monorepo 构建系统，专注于提供极速的构建体验。它通过智能的任务管道、本地缓存和远程缓存机制，大幅提升 Monorepo 项目的构建效率。

详细内容见：[Turborepo](/maps/_workflow/monorepo/turborepo)

