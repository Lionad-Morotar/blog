---
title: Zeabur
description: git push 即上线的 PaaS：平台定位与资源模型、自建 zeabur-like 的四层结构、停运归因与资安入口
---

#### Zeabur：git push 即上线的 PaaS

Zeabur 是一个 PaaS（平台即服务，Platform as a Service）云部署平台：推送代码后自动检测语言与框架
（Node.js、Python、Go、Java、.NET、Rust 等）并选择构建策略，git push 即触发构建与部署，
无需自管服务器与 CI/CD 配置。资源模型为项目（Project）→ 服务（Service）→ 环境（Environment），
一个项目内可同时部署前端、后端、数据库与消息队列，服务间走私网通信、环境变量可相互引用，
多环境（如生产与预发布）完全隔离。它与 Vercel-like 方案的分界在于：Vercel 以前端与边缘函数为核心，
Zeabur 是 Heroku 式全栈一站式托管。语境提示：「zeabur-like 方案」指复刻出这样一层平台，
而不是「部署到 Zeabur 的方案」。

见：[Zeabur 平台概览](https://zeabur.com/docs/zh-CN/get-started/platform-overview)

#### 自建 zeabur-like 平台的四层问题

复刻一层 PaaS 要依次解决四层问题：抽象层定义资源模型（项目、服务、多环境隔离），是产品体验的核心；
构建层把代码变成镜像（自动语言检测、Buildpack/Nixpacks 或 Dockerfile、git push 触发 CI/CD、
部署按钮与模板市场）；运行与流量层负责容器编排、网关（域名、自动 TLS、路由）与服务内网；
配套与商业层提供数据库一键开通、监控日志回滚、团队与用量计费。这四层天然可拆为独立工作流，
是多智能体并行开发的适用场景；并行多个 agent 的 token 消耗远超单代理，
这类项目因此也是消耗大额 API 额度的典型。

见：[Zeabur 平台概览](https://zeabur.com/docs/zh-CN/get-started/platform-overview)

#### Zeabur 停运：价格结构性劣势叠加两次资安事件

2026-10-17 创办人林沅霖宣布 Zeabur 逐步停运：12/1 起共享集群暂停所有运行中服务、
专用服务器依到期日陆续关闭，12/31 全面关闭。公开信给出的原因是 AI 工具快速降低部署门槛、增长遇到瓶颈；
更早就存在的结构性原因，官方在 2026-02 共享集群退场公告中已自己承认：
在别人的基础设施上再叠一层，永远无法在价格上与底层云竞争，当时共享集群的用量计费低于成本、由公司补贴运营。
迁移方向上，托管平台 Railway 与 Render 最接近原有体验，Fly.io 需要网络层知识，
Vercel 只覆盖前端，Cloudflare 控制权最大但要学 Workers 体系；
开源自托管方案 Coolify、Dokku、CapRover 则是「现成的 zeabur-like」。

见：[Zeabur 宣布停止營運（3C 傻狗）](https://3cdogs.com/report/zeabur-shutdown-dec31/)

#### 退场中的系统是多租户平台的资安跳板

Zeabur 2026-08 事件的攻击链从共享集群一个含 CVE-2026-7644 漏洞的 NextChat 服务开始：
攻击者取得容器内执行权后，经内网路由缓存拿到一把 Zeabur Legacy API Key，逐步升权至团队管理员密钥
与 AWS root 权限，最终读取正式数据库，外泄范围覆盖用户环境变量中的
OpenAI、Anthropic、AWS、GitHub、Stripe 等第三方密钥。官方报告自认：
共享集群与 Legacy API Key 虽已进入退场阶段，仍应确保它们在停止运作前具备足够的隔离与存取限制。
10 月事件的初报称专用服务器未受影响，4 小时 40 分后改口部分 Google Cloud 专用服务器遭未授权存取、
平台数据库可被读取。两次事件的共同入口特征是退场中或遗留系统的隔离不足；
多租户平台把第三方密钥集中在环境变量里，一旦被穿透，外泄是批量性的，
密钥轮替与最小权限隔离需要在系统退役全程维持，而不是到下线为止。

见：[Zeabur 宣布停止營運（3C 傻狗）](https://3cdogs.com/report/zeabur-shutdown-dec31/)
