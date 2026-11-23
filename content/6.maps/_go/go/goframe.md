---
title: GoFrame
description: GoFrame v2 的基础概念定义与工程约定
---

#### GoFrame 定位：对标 Spring Boot 的 Go 全家桶

GoFrame（简称 GF，仓库 `github.com/gogf/gf`，v2 模块路径 `github.com/gogf/gf/v2`）是国产的 Go 基础开发框架，
官方自我定位直接对标 PHP-Laravel 与 Java-SpringBoot。
与 Gin、Echo 这类只提供路由与中间件的框架不同，它把 ORM（gdb）、配置（gcfg）、日志（glog）、
数据校验（gvalid）、缓存（gcache）、Session、I18N、定时任务和 CLI 工具链一并内置，HTTP 服务只是其中一层。
它的价值主张不是单个组件更强，而是这些组件同属一个版本号、共用一套错误与日志约定。

见：[GoFrame 官网](https://goframe.org/)

#### 规范路由：handler 签名由框架约定

规范路由（standard router）是 v2 推荐的接口写法，handler 签名固定为
`func(ctx context.Context, req *Req) (res *Res, err error)`，取代手写的 `func(*ghttp.Request)`。
请求参数如何从 query、form、body 绑定到 Req，如何对 Req 做参数校验，全部由框架反射完成。
路由信息不写在注册代码里，而写在 Req 结构体上：嵌入的 `g.Meta` 用 Go tag 声明 `path`、`method` 等元数据，
再用 `group.Bind(controller)` 一次注册一组接口。接口文档（OpenAPIv3）从同一份元数据生成，与代码同源。

见：[工程目录设计 - GoFrame](https://goframe.org/docs/design/project-structure)

#### 生成物三分：dao、do、entity

`gf gen dao` 读取数据库表结构，生成三个对象的代码。
dao 是数据访问对象，只提供最基础的 CRUD 链式构造器，是业务代码与数据库交互的收口点。
entity 是数据模型，与数据表字段一一对应，用于承接查询结果。
do 是数据对象（Data Object），字段类型为 `any`，用于写库时的输入，未赋值的字段在写库时被自动过滤。
dao、do、entity 三类文件均由工具维护，不允许手动修改。

见：[工程目录设计 - GoFrame](https://goframe.org/docs/design/project-structure)

#### 工程分层：cmd → api → controller → service → dao

请求自上而下穿过五层。cmd 是程序入口，用 gcmd 管理命令、注册路由、启动并阻塞 server。
api 存放对外接口的 Req/Res 结构定义，按版本分目录（如 `api/user/v1`）。
controller 是接口实现层，接收 Req、调用一个或多个 service、把结果封装成 Res。
service 是可复用的业务逻辑封装，业务实现落在这里。
dao 是数据访问收口，只做数据操作，不承载业务逻辑。
官方对 dao 与 service 的边界主张很明确：dao 保持通用、尽量不加方法，
业务逻辑（包括看起来只是查数据的那部分）一律上浮到 service，否则 dao 会随时间不断堆积业务分支。

见：[工程目录设计 - GoFrame](https://goframe.org/docs/design/project-structure)

#### gerror：全组件带堆栈的错误约定

gerror 是框架的错误组件，提供带错误堆栈与错误码的 error 实现。
框架的关键约定是：所有基础组件的 error 返回值都带堆栈，堆栈在错误产生的源头捕获、随错误对象向上传递，
因此业务代码在中间层不需要逐层 Wrap。错误码由 gcode 定义，
框架把小于 1000 的码段保留给自己使用（如 51 校验失败、52 数据库操作错误、65 资源不存在），
业务错误码应从 1000 起编号，避免与内置码语义冲突。

见：[全错误堆栈设计 - GoFrame](https://goframe.org/docs/design/error-stack)

#### 组件面：十三个分类

官方组件列表按用途分类维护，计数为：数据结构 10、系统相关 19、文本处理 2、编码解码 12、数据管理 2、
网络组件 2、加密解密 7、实用工具 7、单元测试 1、错误管理 2、功能调试 1、I18N 1、NoSQL Redis 5。
核心模块由主库 `gogf/gf` 维护、外部依赖极少；社区模块在 `gogf` 空间下与主库同级维护，
多为核心模块某个接口的具体实现（如 Redis 适配与数据库驱动）。
组件之间彼此独立，可以只引入需要的那几个，不必整包引入框架。

见：[组件列表 - GoFrame](https://goframe.org/docs/components)

#### 版本：v2 与 v1 不兼容

当前主线是 v2，模块路径 `github.com/gogf/gf/v2`，最新版本 v2.10.5，最低 Go 版本已提升到 1.25。
v2 是对 v1 的重写而非升级，两者 API 不兼容，网上 v1 时代的示例（如 gmvc 那一套）在 v2 下不能直接使用。
v2 内部小版本向后兼容；工程约定会随版本调整，例如 v2.10 起官方工程目录不再单列 logic 层，
业务实现直接落在 service 下，读旧教程时需要先确认它对应的版本。

见：[GoFrame v2.10.5 发布说明](https://goframe.org/release/v2.10.5)
