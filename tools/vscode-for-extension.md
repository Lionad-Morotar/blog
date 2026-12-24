# 🪟 Close Host Window

> 让终端里的 Claude Code 自己关掉 VSCode 窗口的插件

## 简介

[Close Host Window](https://github.com/Lionad-Morotar/vscode-extension-for-agent) 是一个 VSCode 插件，让集成终端里的进程（比如 Claude Code）能关闭承载它的那个窗口，全程不抢焦点、不切 Space。

使用场景：让 Agent 在后台并行干活，干完各自关掉自己的窗口，不用我一个个手动收。

## 为什么需要插件

外部进程想关 VSCode 窗口，常规路径都走不通：

- AppleScript / Accessibility API：关窗前必须把窗口激活，焦点被抢，macOS 还会切 Space
- 直接杀进程：绕过 VSCode 的状态保存，脏编辑器可能丢数据
- CDP（Chrome DevTools Protocol）：需要 VSCode 以 debug 参数启动，日常环境不可用

只有扩展内部能调 `workbench.action.closeWindow` 这个官方命令，安静地关窗。所以只能自己写一个。

## 用法

插件激活后，新开的终端自带环境变量 `$VSC_WINDOW_CLOSE_HOOK`，指向一个 Unix socket。终端里的进程想关窗时，往 socket 写一行自己的 PID：

```bash
echo $$ | nc -U "$VSC_WINDOW_CLOSE_HOOK"
```

拿到 PID 后，插件先给目标进程组发 SIGTERM，等 5 秒让 Claude Code 跑完 SessionEnd hooks（保存会话、清理状态），再执行关窗。

老终端拿不到环境变量的话，可以在 workspace 根目录 touch 一个哨兵文件触发，精度差一些（同 workspace 多窗口会广播），能拿 socket 就别用哨兵。

我在 shell rc 里常驻了一个 `vsc-close` 函数封装这两种通道，Agent 的 prompt 里直接告诉它"干完活调用 vsc-close"就行。

## 已知限制

- 仅 macOS / Linux（依赖 Unix domain socket 和 `nc -U`）
- tmux 里的进程不在终端进程组，关窗时杀不到
- 同窗口多个 Claude 会话会被一起杀掉，所以一个窗口只跑一个会话

项目没发 marketplace，`vsce package` 打成 vsix 本地安装，自用足够。

> [https://github.com/Lionad-Morotar/vscode-extension-for-agent](https://github.com/Lionad-Morotar/vscode-extension-for-agent)

<style>

html pre.shiki code .sptTA, html code.shiki .sptTA{--shiki-light:#6182B8;--shiki-default:#005CC5;--shiki-dark:#79B8FF}html pre.shiki code .s_hVV, html code.shiki .s_hVV{--shiki-light:#90A4AE;--shiki-default:#005CC5;--shiki-dark:#79B8FF}html pre.shiki code .smGrS, html code.shiki .smGrS{--shiki-light:#39ADB5;--shiki-default:#D73A49;--shiki-dark:#F97583}html pre.shiki code .sbgvK, html code.shiki .sbgvK{--shiki-light:#E2931D;--shiki-default:#6F42C1;--shiki-dark:#B392F0}html pre.shiki code .stzsN, html code.shiki .stzsN{--shiki-light:#91B859;--shiki-default:#005CC5;--shiki-dark:#79B8FF}html pre.shiki code .sjJ54, html code.shiki .sjJ54{--shiki-light:#39ADB5;--shiki-default:#032F62;--shiki-dark:#9ECBFF}html pre.shiki code .su5hD, html code.shiki .su5hD{--shiki-light:#90A4AE;--shiki-default:#24292E;--shiki-dark:#E1E4E8}html .light .shiki span {color: var(--shiki-light);background: var(--shiki-light-bg);font-style: var(--shiki-light-font-style);font-weight: var(--shiki-light-font-weight);text-decoration: var(--shiki-light-text-decoration);}html.light .shiki span {color: var(--shiki-light);background: var(--shiki-light-bg);font-style: var(--shiki-light-font-style);font-weight: var(--shiki-light-font-weight);text-decoration: var(--shiki-light-text-decoration);}html .default .shiki span {color: var(--shiki-default);background: var(--shiki-default-bg);font-style: var(--shiki-default-font-style);font-weight: var(--shiki-default-font-weight);text-decoration: var(--shiki-default-text-decoration);}html .shiki span {color: var(--shiki-default);background: var(--shiki-default-bg);font-style: var(--shiki-default-font-style);font-weight: var(--shiki-default-font-weight);text-decoration: var(--shiki-default-text-decoration);}html .dark .shiki span {color: var(--shiki-dark);background: var(--shiki-dark-bg);font-style: var(--shiki-dark-font-style);font-weight: var(--shiki-dark-font-weight);text-decoration: var(--shiki-dark-text-decoration);}html.dark .shiki span {color: var(--shiki-dark);background: var(--shiki-dark-bg);font-style: var(--shiki-dark-font-style);font-weight: var(--shiki-dark-font-weight);text-decoration: var(--shiki-dark-text-decoration);}

</style>

---

- [vscode-extension-for-agent](https://github.com/Lionad-Morotar/vscode-extension-for-agent)
