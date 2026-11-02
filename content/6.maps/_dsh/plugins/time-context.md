---
title: DSH time-context
description: DeepSeek Harness 内置时钟上下文插件：pre-step 注入、投影状态与浏览器时区政策
---

#### time-context 是被动注入的持久时钟读数

`@deepseek-ai/dsh-time-context` 属于请求上下文插件：它不定义工具，只在每一步请求准备时向会话历史追加一条 user 角色的读数。
读数三行，分别是带数字偏移与 IANA 时区名的 ISO 形状时间戳、本请求的浏览器时区政策、自上一个基线以来的经过时长。
消息来源写成 `{ kind: 'time-context', form: 'snapshot', sections }`，客户端据此渲染成可折叠的上下文注入行，
而不是用户气泡；它和普通消息一样进入历史，压缩时一并被遮蔽。

见：[time-context README](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/context/time-context/README.zh.md)

#### 注入只在进入步骤且超过刷新间隔时发生

插件挂在 `agent/pre-step` 瀑布上，先 `await next()` 让下游组装系统提示和其他上下文，
只有决策为「进入步骤」且信号未中止时才追加读数。
`refreshIntervalMs` 是同一条会话里两次持久注入的最小间隔，默认 600000 毫秒，也就是十分钟；
设成 0 则每个合格步骤都注入。读数 append-only，间隔既压住了每一步都加消息的成本，
也意味着十分钟内新开的轮次拿不到新的时间戳与时区政策。

见：[time-context 源码](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/context/time-context/src/index.ts)

#### 经过时长的基线按步骤切换

第 1 步的基线是上一条已提交的模型可见消息时间，覆盖 user、assistant 与 tool result 三类事件；
第 2 步及之后改用本轮上一次注入的时间，所以同一轮里能看到 step 与 step 的间隔。
没有基线时写 `unavailable`，挂钟倒退则钳制为零，时间戳与时长都只显示到整秒。

见：[time-context 源码](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/context/time-context/src/timestamp.ts)

#### 浏览器时区决定读数的时区与澄清政策

浏览器通过 user-rpc 消息上报 `clientTimeZone`，宿主按 IANA 规则校验。
本轮只有一个时区时，读数按它格式化，并指示模型按这个时区解释未限定的日期时间；
同一轮出现多个时区时列出全部并要求模型反问；缺失时用配置的 `timeZone` 或进程时区做显示回退，
但政策文本仍然要求澄清。显示时区和政策是两件事，回退值不会替用户作主。

见：[request-zone 源码](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/context/time-context/src/request-zone.ts)

#### timeContext 投影让重启与回放保持同一节奏

插件注册 `timeContext` 投影，从会话事件里折叠最近一条模型可见消息时间、上次注入时间与本轮注入时间，
重启或回放时由事件日志重建，不依赖进程内的计时器。
上游 0.2.2-alpha.2 把本轮浏览器时区也折进投影，状态版本升到 3，检查点恢复只需读后缀而不必回扫前缀；
发行版内置的 0.2.1-rc.5 仍是版本 2。

见：[time-context 源码](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/context/time-context/src/index.ts)

#### time-context 的适用边界

它适合让模型理解用户本地时区的自然语言时间，不适合承担精确调度（提醒与定时任务归 schedule 插件）
或充当机器可读时间源。发行版基础 web-app 组合不挂载它，`standard`、`cordis`、`ptc` 三个 preset 才声明，
`minimal` 不声明。配置面只有 `timeZone` 与 `refreshIntervalMs` 两个字段。

见：[time-context README](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/context/time-context/README.zh.md)
