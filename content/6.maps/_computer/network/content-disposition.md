---
title: Content-Disposition
description: HTTP 下载响应头：处置类型与文件名的正交关系、中文文件名的 filename* 编码、跨域可见性与表单编码陷阱。
---

#### Content-Disposition 是 MIME 参数头在 HTTP 的注册

它只回答「这段字节怎么处置、存成什么名字」，不回答「这段字节是什么」：后者归 Content-Type，类型决定解析与渲染，
处置类型决定内联展示还是落盘。出身是 MIME 的 RFC 2183，RFC 2616 时代它只是被借用并明说「不在 HTTP/1.1 标准内」，
RFC 6266（2011）才接管、重新注册并写清国际化；RFC 8187（2017）取代 RFC 5987 定义 ext-value 编码；RFC 9110
重写 HTTP 语义时没有重定义这个字段，IANA 字段注册表仍指向 RFC 6266。两处载体要分开看：响应里的头归这套规则，
multipart/form-data 部件头里的同名字段是表单字段语义（RFC 7578），不适用 filename* 的写法。

见：[RFC 6266](https://www.rfc-editor.org/rfc/rfc6266.html)、[RFC 8187](https://www.rfc-editor.org/rfc/rfc8187.html)

#### 处置类型与文件名参数是两条正交的轴

inline 表示按默认方式处理，attachment 表示提示保存，未知类型接收方按 attachment 处理。attachment 可以不带文件名，
inline 也可以带文件名，后者决定「另存为」时的默认名。文件名在规范里只是建议值：接收方要剥掉除最后一段之外的路径、
清掉控制字符与首尾空白、提防 .exe 这类可执行扩展名与设备名，遇到非法值宽容回退而不是拒收整条响应。浏览器侧还有
一层覆盖关系：HTML 的 download 属性只在同源（含同源 blob:、data:）生效，跨域会被忽略并退回普通导航，而服务端的
filename 参数反过来会覆盖 download 上写的名字。

见：[RFC 6266](https://www.rfc-editor.org/rfc/rfc6266.html)、[MDN: a 元素](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a)

#### 非 ASCII 文件名只能走 filename* 的 ext-value

HTTP 头字段默认只能装 US-ASCII，所以国际化的解法不是给 filename 加一个 charset 参数，而是换参数名再换编码：
filename* 的值必须是 ext-value，形如 charset'language'percent-encoded，charset 必填、生产者必须用 UTF-8，
language 可省略。ext-value 里能原样出现的只有 attr-char（字母数字加 !#$&+-.^_`|~），星号、单引号、百分号与空格
都必须编码，因此空格只能写 %20，写成 + 会被当作字面加号。发送方策略是双参数：filename 给只认老写法的接收方兜底
且放前面，filename* 给精确值；文件名本身还要避开 %HH 样式的子串，因为有的实现会把它当转义再解一次。

见：[RFC 8187](https://www.rfc-editor.org/rfc/rfc8187.html)、[RFC 6266](https://www.rfc-editor.org/rfc/rfc6266.html)

#### 跨域响应里拿不到下载文件名

前端取回 blob 后想用服务端给的名字，`response.headers.get('content-disposition')` 却返回 null，只能退回 URL 末段，
下载名变成 download?id=xxx。机制是 Fetch 只把 CORS 安全列表内的响应头暴露给脚本，列表里是 Cache-Control、
Content-Language、Content-Length、Content-Type、Expires、Last-Modified、Pragma 这七个，Content-Disposition
不在其中，必须由服务端用 Access-Control-Expose-Headers 显式点名。带凭据的请求还有一层：Expose-Headers 的 *
只在无凭据请求里算通配，带 cookie 或 HTTP 认证时它被当作字面头名，等于什么都没暴露。同源代理会把问题藏住，
一旦前端直连后端（开发端口跨域、独立域名部署）就静默失效，下载名退回 URL 末段。

见：[MDN: Access-Control-Expose-Headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Expose-Headers)

#### 表单编码的函数不能喂给 filename*

Java 的 URLEncoder.encode 与 Go 的 url.QueryEscape 实现的是 application/x-www-form-urlencoded 规则，
空格编成 +；前端用 decodeURIComponent 还原时只处理 %XX，+ 原样留在文件名里，「季度 报表.xlsx」因此变成
「季度+报表.xlsx」。而 RFC 8187 的 attr-char 包含 +，意味着 + 在 ext-value 里是字面加号，把表单编码结果塞进
filename* 在规范上就已经错了。Go 里可换成 url.PathEscape（空格编成 %20）或 mime.FormatMediaType（直接产出
attachment; filename*=utf-8''...）；按目标参数选函数：filename* 只能吃百分号编码，表单编码只该喂 urlencoded 请求体。

见：[RFC 8187](https://www.rfc-editor.org/rfc/rfc8187.html)、[MDN: decodeURIComponent](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/decodeURIComponent)

#### 二进制端点的响应头要在注册期声明

把处理函数输出结构体映射成 OpenAPI 的框架里，响应头是 operation 注册的一部分（OpenAPI Response Object 的
headers 字段），不是运行时才决定的东西。麻烦在失败路径：业务错误发生在成功响应头写出之前，统一错误渲染器手里
既没有已发出的 Content-Disposition 可读，根级 []byte 又被登记成 base64 字符串、没有二进制媒体类型可查。
能用的判据只剩注册产物，2xx 响应里声明过 Content-Disposition 的 operation 才算二进制端点，保留真实状态码；
没声明的一律套旧层 HTTP 200 加 {code,message} 包络。漏声明的症状只出现在用户拿到的文件里：浏览器照常保存，
打开是一段错误 JSON，服务端日志一切正常。

见：[OpenAPI 3.1 Response Object](https://spec.openapis.org/oas/v3.1.0#response-object)
