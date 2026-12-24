# 🔤 Fontize

> 按实际渲染文本裁剪字体的 Nuxt 工具，CJK 字体从 17MB 裁到 50KB

## 简介

[Fontize](https://github.com/Lionad-Morotar/fontize) 是字体子集工具包：组件里声明哪些文本会被渲染，它就把字体裁到只含这些字符。
CJK 字体通常从 ~17MB 裁到 ~50KB，剩 0.3%。有[在线演示](https://lionad-morotar.github.io/fontize/)。

![](https://mgear-image.oss-cn-shanghai.aliyuncs.com/image/other/20260729193748431.png)

pnpm monorepo，三个包：`@fontize/core`（文本收集、子集化引擎、内容寻址缓存）、
`@fontize/vue`（`useFontSubset` 组合式函数）、`@fontize/nuxt`（Nuxt 模块，收集端点、产物输出、HTML 注入）。要求 Nuxt 4.5+。

## 用法

`nuxt.config.ts` 注册模块和字体，同别名可以挂多个字重：

```ts
export default defineNuxtConfig({
  modules: ['@fontize/nuxt'],
  fontize: {
    fonts: [
      { alias: 'noto-serif', src: './fonts/NotoSansSC.ttf' },
      { alias: 'noto-serif', src: './fonts/NotoSansSC-Bold.ttf', weight: 700 },
    ],
  },
})
```

组件里用 `useFontSubset` 声明文本，支持 getter 形式接异步数据：

```vue
<script setup lang="ts">
const { data } = useAsyncData('txt', () => $fetch('/api/title'))
const { text } = useFontSubset(() => data.value ?? '', 'noto-serif')
</script>

<template>
  <h1 style="font-family: 'noto-serif', serif" v-text="text" />
</template>
```

文本变化按防抖重新收集（默认 300ms 可配）：dev 下重建子集并热更新，SSG 下由渲染完成后的重估兜底。

## 工作原理

dev 下 SSR 跑在 vite module runner 的隔离 realm，进程内桥不可用，所以 SSR 和浏览器统一走 HTTP 回环上报文本。
更新走 HMR 而非整页刷新：client 收到 `fontize:updated` 后热替换 fonts.css 的 link href，
新 @font-face 指向新 hash woff2（内容寻址规避缓存），组件状态不丢。

build / SSG 时 prerender 在主进程执行，进程内直接收集。字符集在 prerender 完成时达终态，
此刻生成 hash 命名的最终产物进 `.output/public`。

## 使用边界

- 生产 SSR 的动态文本（如 CMS 新文章）不在构建期收集范围内，会缺字；兜底是 `include` 配置注入常用字表
- 同一 alias 的字符集是全站页面并集，不按路由拆分
- 浏览器端生产环境 `useFontSubset` 是 noop，运行时新文本不会扩展子集

> [https://github.com/Lionad-Morotar/fontize](https://github.com/Lionad-Morotar/fontize)

<style>

html pre.shiki code .sVHd0, html code.shiki .sVHd0{--shiki-light:#39ADB5;--shiki-light-font-style:italic;--shiki-default:#D73A49;--shiki-default-font-style:inherit;--shiki-dark:#F97583;--shiki-dark-font-style:inherit}html pre.shiki code .sGLFI, html code.shiki .sGLFI{--shiki-light:#6182B8;--shiki-default:#6F42C1;--shiki-dark:#B392F0}html pre.shiki code .su5hD, html code.shiki .su5hD{--shiki-light:#90A4AE;--shiki-default:#24292E;--shiki-dark:#E1E4E8}html pre.shiki code .sP7_E, html code.shiki .sP7_E{--shiki-light:#39ADB5;--shiki-default:#24292E;--shiki-dark:#E1E4E8}html pre.shiki code .skxfh, html code.shiki .skxfh{--shiki-light:#E53935;--shiki-default:#24292E;--shiki-dark:#E1E4E8}html pre.shiki code .sjJ54, html code.shiki .sjJ54{--shiki-light:#39ADB5;--shiki-default:#032F62;--shiki-dark:#9ECBFF}html pre.shiki code .s_sjI, html code.shiki .s_sjI{--shiki-light:#91B859;--shiki-default:#032F62;--shiki-dark:#9ECBFF}html pre.shiki code .srdBf, html code.shiki .srdBf{--shiki-light:#F76D47;--shiki-default:#005CC5;--shiki-dark:#79B8FF}html .light .shiki span {color: var(--shiki-light);background: var(--shiki-light-bg);font-style: var(--shiki-light-font-style);font-weight: var(--shiki-light-font-weight);text-decoration: var(--shiki-light-text-decoration);}html.light .shiki span {color: var(--shiki-light);background: var(--shiki-light-bg);font-style: var(--shiki-light-font-style);font-weight: var(--shiki-light-font-weight);text-decoration: var(--shiki-light-text-decoration);}html .default .shiki span {color: var(--shiki-default);background: var(--shiki-default-bg);font-style: var(--shiki-default-font-style);font-weight: var(--shiki-default-font-weight);text-decoration: var(--shiki-default-text-decoration);}html .shiki span {color: var(--shiki-default);background: var(--shiki-default-bg);font-style: var(--shiki-default-font-style);font-weight: var(--shiki-default-font-weight);text-decoration: var(--shiki-default-text-decoration);}html .dark .shiki span {color: var(--shiki-dark);background: var(--shiki-dark-bg);font-style: var(--shiki-dark-font-style);font-weight: var(--shiki-dark-font-weight);text-decoration: var(--shiki-dark-text-decoration);}html.dark .shiki span {color: var(--shiki-dark);background: var(--shiki-dark-bg);font-style: var(--shiki-dark-font-style);font-weight: var(--shiki-dark-font-weight);text-decoration: var(--shiki-dark-text-decoration);}html pre.shiki code .sQzsp, html code.shiki .sQzsp{--shiki-light:#E53935;--shiki-default:#22863A;--shiki-dark:#85E89D}html pre.shiki code .s9AJx, html code.shiki .s9AJx{--shiki-light:#9C3EDA;--shiki-default:#6F42C1;--shiki-dark:#B392F0}html pre.shiki code .sbsja, html code.shiki .sbsja{--shiki-light:#9C3EDA;--shiki-default:#D73A49;--shiki-dark:#F97583}html pre.shiki code .s_hVV, html code.shiki .s_hVV{--shiki-light:#90A4AE;--shiki-default:#005CC5;--shiki-dark:#79B8FF}html pre.shiki code .smGrS, html code.shiki .smGrS{--shiki-light:#39ADB5;--shiki-default:#D73A49;--shiki-dark:#F97583}html pre.shiki code .svtyB, html code.shiki .svtyB{--shiki-light:#39ADB5;--shiki-light-font-style:inherit;--shiki-default:#B31D28;--shiki-default-font-style:italic;--shiki-dark:#FDAEB7;--shiki-dark-font-style:italic}

</style>

---

- [fontize](https://github.com/Lionad-Morotar/fontize)
