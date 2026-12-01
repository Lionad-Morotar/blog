---
title: SQL
description: SQL（Structured Query Language，结构化查询语言）是一种用于管理和操作关系型数据库的编程语言。它用于执行各种数据库操作，如查询数据、插入记录、更新数据和删除记录。
---

## 主题

* [Text to SQL](./text-to-sql) - 自然语言到 SQL 的转换技术与风险
* [Postgres](./postgres) - PostgreSQL 扩展生态与多场景应用
* [jsonb](./jsonb) - 规范化存储模型、查询与索引语义、更新写放大与版本边界
* [索引优化](./indexing) - B-Tree 索引原理、查询性能陷阱与优化策略
* [数据删除策略](./data-deletion) - 软删除与硬删除的取舍依据、常见陷阱与归档清理
* [视图](./views) - 存起来的查询：定义不存数据、结果随底表而活、与底表的依赖关系
* [行级安全](./row-level-security) - GRANT 之下的第二层授权：默认拒绝、所有者旁路、多租户事务级上下文注入与竞态边界
* [主子表](./header-detail) - 表头-明细四层失效模式：聚合判据、外键索引、快照、行序与丢更新
* [连接池](./connection-pool) - 并发闸门定位、容量按实例数相乘、默认值陷阱、具名预备语句与事务模式池化冲突
* [数据库基础](./database-fundamentals) - 四层归因框架、执行计划与统计信息、隔离级别边界、标准落地节奏
* [数据库迁移](./migration) - 回滚方向与账本口径：只追加、向前回滚、Down 段为何不可依赖
