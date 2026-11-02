---
title: DeepSeek Harness
description: DeepSeek Harness（DSH）的插件体系、运行时契约与工程实践
---

## 子领域

* [插件](/maps/_dsh/plugins/plugins) - 内置与第三方插件：请求上下文、工具与会话服务

## 概述

DSH 以插件为扩展单位，请求上下文、工具、会话服务与客户端界面都通过插件接入。本领域按 `plugins/<name>` 的路径逐个记录插件机制，单文件超过 150 行或维度变多时再拆分主题。
