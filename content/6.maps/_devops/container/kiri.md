---
title: Kiri
description: kiri 是 Rust 写的轻量容器运行时，直接实现 Docker Engine API，定位为 Docker Desktop 与 OrbStack 的开源替代。
---

## 简介

#### kiri 是什么：讲 Docker Engine API 的一跳式容器运行时

Rust 写的开源（Apache-2.0）容器运行时（2026-11-16 口径），定位是
Docker Desktop 与 OrbStack 的轻量替代，覆盖 macOS 14+、Windows 10/11（经 WSL2）与 Linux（deb/rpm）。
它直接实现 Docker Engine API，docker CLI、Compose、buildx、docker login 原样可用；
首次打开建一个 kiri 的 docker context，不抢已有 docker 的 socket（/var/run/docker.sock 只在明确要求时才链接）。
容器之外同一 daemon 还带：单节点 k3s（`kiri k8s start`，约 20s 就绪）、
完整 Linux 机器（`kiri machine create`）、本地域名 `*.kiri.local`（自建 CA 只签 kiri.local 与 kiri.localhost 两个后缀）、
公网隧道 `kiri share`。

见：[libracoder/kiri](https://github.com/libracoder/kiri)

#### 快从哪来：启动路径上消掉了四层接力

Docker 启动一个容器要经 dockerd → containerd → shim → runc 四层进程接力；
kiri 的 VM 里只有自定义 10MB 内核加一个约 900KB 的 guest agent（PID 1，一个 poll 循环包办全部），
建容器就是一次 clone3 系统调用直进命名空间与 cgroup（CLONE_INTO_CGROUP），
网络由 agent 手写 rtnetlink/nf_tables 消息配置。镜像在宿主侧拉取，流式进 guest 一次解包。
官方 bench（2026-10，30 次中位）：Engine API 起停 alpine 容器 2.55ms，docker CLI 全程 14.2ms，
同口径 Docker Desktop 213/243ms、OrbStack 380/442ms，`kiri bench` 可自行复现。
空闲 60s 睡眠，daemon 常驻约 15MB，唤醒约 0.15s；Apple Silicon 上 amd64 镜像经 Rosetta 透明运行。

见：[Kiri docs: development](https://github.com/libracoder/kiri/blob/master/docs/development.md)

## 边界

#### 这四种场景先别换 kiri

一是 Windows 上引擎 API 只有 named pipe（`npipe:////./pipe/kiri`），官方明确拒绝 TCP：
WSL 的 localhost 中继丢半关闭（half-close），docker run 会丢输出。
二是 docker build 的 `--add-host name:host-gateway` 经 BuildKit 失败：
buildx 拒绝给 docker-container 驱动传 host-gateway（Docker 自家同款 builder 一样），
错误发生在 kiri 看到之前；解法是写网关 IP 或 `DOCKER_BUILDKIT=0`，内置 builder 在路线图上。
三是 `kiri k8s` 是单节点开发集群，不是生产 Kubernetes。
四是 Intel Mac 没有 Rosetta for Linux：amd64 镜像原生跑，arm64-only 镜像直接被拒。
另注意 Linux 上 kiri 组成员等价 root，与 docker 组同性质。

见：[Kiri docs: features](https://github.com/libracoder/kiri/blob/master/docs/features.md)

## 秘密

#### Kiri Share 免费隧道有信任分与限额

`kiri share 3000` 把本地端口挂成 `https://<随机名>.runkiri.cloud`，features.md 对它只字未提，
机制全在 crates/kiri/src/share.rs（2026-11-16 下钻源码核实）：背后是云服务（edge.runkiri.com），
GitHub 设备流登录后账户带 trust 信任分与限额（并发隧道数、速率、月度免费流量），
分低或流量用超时访客先撞到警告页；固定子域名要 `kiri share reserve NAME`，人工审核约一天，
批下前分享拿随机地址。官方构建内嵌应答边缘质询的 build key（编译期注入、按位掩码存储、运行时异或还原），
自己 cargo build 的没有，隧道标记 unverified。凭据落 `~/.kiri/share.json`（0600），
CI 用 `KIRI_SHARE_TOKEN` 环境变量免登录；崩溃自动上报刻意不带 token，手动上报才带。

见：[kiri/src/share.rs](https://github.com/libracoder/kiri/blob/master/crates/kiri/src/share.rs)
