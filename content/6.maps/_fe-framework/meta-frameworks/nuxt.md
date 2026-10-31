---
title: Nuxt
description: Nuxt 是一个基于 Vue.js 全栈框架
original_path: /maps/_fe-framework/nuxt/nuxt.md
---

## 模块

* [Nuxt Security](nuxt-security): 自动通过使用 HTTP 头和中间件配置您的应用程序遵循 OWASP 安全模式和原则。

## 实践

* [开发效率提升 50% 以上，爱奇艺官网主站的 Nuxt 实践](https://xie.infoq.cn/article/d07a41f7f19ee210e3838af73)

#### Nuxt 3 与 Nuxt 4 混装时的报错具有误导性

当 Nuxt 3 项目因模块解析污染意外加载到 Nuxt 4 时，崩溃点往往出现在 Nuxt 4 的 `initNuxt` 读取
`nuxt.options.server.builder` 处，而 Nuxt 3 的配置对象没有该字段，于是报错变成
`Cannot read properties of undefined (reading 'builder')`。
这条消息没有指向版本冲突，容易让人误以为是配置缺失或类型错误。排查时应优先确认运行时实际加载的 `nuxt` 包路径，而不是被报错位置带偏去检查 builder 配置。

见：[shushi.86links.com commit d07358b](https://gitee.com/ChinaLinks/shushi.86links.com/commit/d07358b)

#### NUXT_ 前缀环境变量在运行时覆盖 runtimeConfig

Nuxt 约定以 `NUXT_` 前缀的环境变量自动覆盖 `runtimeConfig` 中已声明的同名 key：camelCase 的 key 对应
SNAKE_CASE 的变量名（`apiSecret` ↔ `NUXT_API_SECRET`），`public` 命名空间对应 `NUXT_PUBLIC_` 前缀
（`public.apiBase` ↔ `NUXT_PUBLIC_API_BASE`）。覆盖在服务器启动时生效，无需重新构建，同一份构建产物可以
靠注入不同环境变量部署到多个环境。只有预先在 `nuxt.config` 的 `runtimeConfig` 中声明过的 key 才会被匹配
覆盖，未声明的 `NUXT_` 变量不会凭空出现在配置里。普通无前缀的环境变量不参与该机制，只能在服务端代码里
通过 `process.env` 手动读取；客户端代码中的 `process.env` 在构建时被静态替换，拿不到运行时值。Nitro 层另有
一套平行的 `NITRO_` 前缀，用于覆盖 Nitro 自身配置。

见：[Nuxt Runtime Config](https://nuxt.com/docs/4.x/guide/going-further/runtime-config)

#### NUXT_PUBLIC_ 变量的值会随 payload 暴露到浏览器

`runtimeConfig.public` 下的值会被序列化进 HTML payload 发往客户端，因此 `NUXT_PUBLIC_` 前缀的环境变量
本质上是公开信息。密钥、令牌等敏感值应放在 `runtimeConfig` 的私有 key 中（仅服务端可用），不能图方便塞进
`public`，这是 Nuxt 应用密钥泄露的高发点。

见：[Nuxt Configuration](https://nuxt.com/docs/4.x/getting-started/configuration)

## 优化

* [Nuxt](https://dev.to/jacobandrewsky/improving-performance-of-nuxt-with-fontaine-5dim)

## Nitro

#### Nitro v3 的迁移要点

Nitro v3 于 2026-03-11 进入 public beta，2026-10-22 发布 RC，API 已稳定。包名从 `nitropack`
改为 `nitro`，导入面收敛到 `nitro/*`；HTTP 层升级到 H3 v2，完全重写到 web 标准（`Request`、
`Response`、`Headers`、`URL`），`eventHandler` 改成 `defineHandler`，`createError` 改成
`HTTPError`，`event.req` 改用原生 headers 与 body API。

构建侧把前端那套搬到后端：路由在构建期编译，没有运行时 router，最小 server bundle 小于 10kB，
直接依赖从 338 降到 6，安装体积小约 15 倍。Vite 成为一等公民，Vite 配置里加 `nitro()` 就有
API 路由与 SSR，一次 `vite build` 出前后端合一的 `.output/`。此外内置 storage、cache、database
三个可选原语，提供 runtime mode（`nitro serve` 跳过构建直接起生产服务，实验性）与零配置 Vitest。

平台预设重整：`cloudflare_durable` 并入 `cloudflare_module`，`deno_deploy` 改成 `deno_server`，
`platform_sh` 改成 `upsun`；Node 最低 22.22。Nuxt 5 将内置 Nitro v3 与 H3 v2，Nuxt 4.6 的
`nuxt/server` 就是为这段迁移铺路，服务端代码对着它写可在 Nitro v2 与 v3 下通用。

见：[Nitro v3 Release Candidate](https://nitro.build/blog/v3-rc)
