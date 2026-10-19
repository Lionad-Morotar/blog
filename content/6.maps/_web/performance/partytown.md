---
title: Partytown
description: 把第三方脚本搬进 Web Worker 的同步假象：双通道会合、源码重写、单向阻塞与静默降级
---

## 定位

#### Partytown 移动的是执行位置，不是执行时机

async、defer、交互后再注入解决的是下载与执行时机，脚本一旦开始执行仍旧占着主线程；Partytown 改的是执行位置，
脚本照旧第一时间执行，但执行发生在 Worker 线程，主线程只留给自己的代码。这决定了两者不可互换：它不会让第三方
脚本变快，只把代价从主线程挪走。判断一个脚本适不适合上 Partytown，看的是它是否只做采集与上报，而不是它的体积，
因为每次 DOM 读写都要过一次线程边界，UI 越重的脚本（自建弹窗、地图、客服窗）损失越大。

见：[Partytown](https://partytown.qwik.dev/)：定位、Use-Cases 与 Trade-Offs 三节的取舍标准

## 机制

#### 同步假象靠一条真正阻塞的会合通道

Worker 里没有 DOM，Partytown 用 Proxy 把 window、document 与各类 HTML 元素重建成转发层，每次属性读取或方法调用
都被序列化后发往主线程，等结果回来再反序列化。难点在于第三方脚本不写 await，调用必须看起来是阻塞的，于是有两
条会合通道：能跨源隔离时走 Atomics，Worker 用 Atomics.store 写入请求、postMessage 唤醒主线程，再 Atomics.wait
原地阻塞，主线程写回结果后 notify；否则走 Service Worker，Worker 发一个同步 XHR 到 /~partytown/proxytown，被
onfetch 截住转成异步消息去问主线程，拿到结果后补上响应体。这条请求不出网，所以 network 面板里成百上千条
proxytown 都是本地拦截，可以用 -url:proxytown 过滤掉。两条通道都不通时回退到主线程执行。

见：[How Does Partytown Work](https://partytown.qwik.dev/how-does-partytown-work/)

#### 源码重写是它像原站自己在跑的原因，也是 CSP 的暗礁

脚本不是直接 eval，而是先做一遍源码重写：裸 this 被改写成 (thi$(this)?window:this)，整体包进 with(this){...}
再交给 new Function 执行，this 指向那个伪造的 window Proxy。于是脚本里所有未声明的全局引用都落到假 window 上，
行为与在主线程执行时一致。代价是它硬依赖动态代码编译能力：站点若不允许 unsafe-eval，或启用了
require-trusted-types-for 而策略没覆盖到，这条路径会抛错并被运行时吞掉，现象是脚本标了类型却什么也没发生。
这属于 Worker 内部执行失败，不触发回退，埋点会静默丢失，排查时别只盯着 fallback。

见：[QwikDev/partytown](https://github.com/QwikDev/partytown)：sandbox 侧的源码重写与 new Function 执行路径

## 边界

#### 阻塞能力是单向的，反向接口全部失守

Worker 可以卡住自己等主线程回答，主线程不能卡住自己等 Worker，这条不对称决定了全部限制。Worker 里的事件处理器
调 event.preventDefault() 无效，因为事件转发到 Worker 时浏览器已经走完默认行为。页面卸载时（真实导航、刷新、
关标签，SPA 路由切换不受影响）主线程转发完事件就继续卸载，Worker 随页面销毁，pagehide、visibilitychange、
beforeunload 里的上报常常跑不完；即便跑起来，handler 里任何一次 DOM 读取也要问一个已经没有机会回答的主线程。
GA4 自动的 user_engagement 事件因此在 Partytown 下收不到，需要退出上报的脚本应留在主线程。

见：[Trade-Offs](https://partytown.qwik.dev/trade-offs/)：Events Cannot Prevent Default 与 Page Exit Events 两节

#### 降级是静默的，验收要看 script 元素的 type

启动失败（库文件路径错、Service Worker 注册失败、Atomics 与 Service Worker 能力都不满足）统一走 fallbackTimeout
兜底，默认约 10 秒，设 0 可关闭。到点后 snippet 把所有 text/partytown 的 script 重建为普通脚本塞回 head，并撤掉
forward 在 window 上打的补丁，于是整站指标毫无变化、控制台一片安静。可靠判据在 script 元素上：成功执行过的脚本
type 变为 text/partytown-x，回退的脚本 type 是正常的 text/javascript，执行失败的带 data-pterror 属性。查一条
document.querySelectorAll('script[type="text/partytown"]').length 就能区分三种状态。

见：[Partytown Scripts](https://partytown.qwik.dev/partytown-scripts/)：type 改写的两个阶段与 ptupdate 重扫机制

#### Atomics 的十倍速要拿全站跨源行为换

Atomics 通道比 Service Worker 通道快约一个数量级，代价不在 Partytown 配置里而在站点响应头。让 crossOriginIsolated
为 true 需要 COOP: same-origin 加 COEP（require-corp 或 credentialless）。COOP same-origin 会把页面与跨源窗口隔进
不同浏览上下文组，window.opener 关系被切断，OAuth 与支付弹窗的回调通信随之失效。COEP 一侧更麻烦：Safari 不支持
credentialless，想进隔离态通常只能 require-corp，而它会拦下所有未带 CORP 头的跨源资源，图片、字体、CDN 脚本
一起挂，得逐个补 crossorigin 属性。多数内容站算不过这笔账，会继续留在 Service Worker 通道，慢但没有副作用。

见：[Atomics](https://partytown.qwik.dev/atomics/)：通道收益与两个响应头的前置条件

## 现状

#### 2026 年才结束 beta，包名已经迁移

项目长期停在 beta（0.x 一直标 prerelease），2026-10-10 才发布 1.0.0，四天后 1.0.1；仓库从 BuilderIO 转到 QwikDev，
维护活跃。同时包名从 @builder.io/partytown 迁到 @qwik.dev/partytown，旧包在 npm 上已标记 deprecated 且停在 0.10.3，
照旧教程安装会装到一个废弃版本。官方给出一份已验证可用的服务清单（GTM、GA4、Facebook Pixel、FullStory、
Hubspot、Intercom、Klaviyo、TikTok Pixel、Mixpanel），同时明确不针对具体服务硬编码，能否运行需要自己测。
Atomics 通道在文档中仍标注为 experimental。

见：[QwikDev/partytown Releases](https://github.com/QwikDev/partytown/releases)：v1.0.0 结束 beta 与包名迁移
