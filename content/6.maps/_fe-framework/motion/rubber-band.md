---
title: Rubber-band Effect
description: iOS 橡皮筋效应：超界拖拽的饱和曲线映射，公式、机制与 Web 实现现状
---

## 核心概念

#### 橡皮筋效应把超界拖拽映射为有上限的饱和位移

滚动或拖拽越过边界（过度滚动，overscroll）时，iOS 既不让内容线性跟随，也不硬性截停，而是用一条
饱和曲线把拖拽距离 x 映射为视觉位移 f(x)：起步按阻力系数 c = 0.55 跟手，越拖越沉，位移渐近于
上限 d 却永不达到。公式为 `(1 - 1 / ((x * c) / d + 1)) * d`，等价于双曲饱和形式
`c * x * d / (c * x + d)`。x 是拖出边界的像素距离，d 是容器尺寸（同时充当位移上限），c 决定起手
跟手程度；归一化拖拽量 t = x·c / d 无量纲，使公式与容器尺寸解耦。

见：[iOS6 Rubber-banding Formula, as described by Grant Paul (chpwn)](https://gist.github.com/mbigatti/4564354)

#### 上限不可逾越的机制：调和衰减的余量比例

把公式改写为 f = d·(1 − h)，其中 h = 1/(1 + t) 表示尚未花掉的余量比例。t 增大时 h 按调和方式衰减
但严格为正，因此 f(x) < d 恒成立，实现天然不需要 clamp。导数 f′(x) = c / (1 + c·x/d)² 单调递减，
对应「越拖越沉」的手感；f′(0) = c 说明起手第一像素视觉只走 0.55px。d 越小，同样的拖拽量折算出的
t 越大，饱和越快，d 同时决定上限高度与饱和速度。

见：[Analysis of Apple's rubber band scrolling](https://gist.github.com/originell/6961057)

#### 公式出处是社区逆向工程而非 Apple 官方文档

流传最广的版本来自 Grant Paul（chpwn）2012 年公开的 gist，是对 iOS 6 滚动视图行为的逆向描述，此后
成为跨端实现的事实标准，Apple 从未发布过官方说明。与相邻概念的分工边界：rubber band 是静态映射，
没有时间维度、不感知速度；spring 是微分方程，依赖时间与速度。现代动效库的组合方式是 rubber band
负责超界静态位移，spring 负责回弹与动量跟随。

见：[iOS6 Rubber-banding Formula, as described by Grant Paul (chpwn)](https://gist.github.com/mbigatti/4564354)

## Web 生态

#### Web 标准没有自定义超界曲线的钩子

CSS `overscroll-behavior` 只能禁用原生效果（阻止滚动链与橡皮筋），不能自定义曲线；iOS/macOS 的原生
橡皮筋由 WebKit 私有实现，`-webkit-overflow-scrolling` 已废弃。跨端对齐只能手写：监听指针事件，按
本主题公式计算位移并施加 transform，松手回弹交给 spring 或 CSS transition。motion（Framer Motion）
生态的 elastic drag 与 slider 即采用该组合；Android 与 Windows 原生没有此行为，手写公式是主流对齐
方案。

见：[Elastic Overflow Scrolling](https://css-tricks.com/elastic-overflow-scrolling)
