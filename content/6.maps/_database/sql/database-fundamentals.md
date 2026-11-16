---
title: 数据库基础
description: 关系型数据库的四层归因框架、官方机制现状与标准落地节奏
---

## 概述

数据库解决的是：多人同时读写、进程可能崩溃的前提下，让数据保持可查询的结构与可承诺的正确性。
文件与对象存储只管字节持久，缓存拿持久换速度，消息队列管传递与重试，搜索与向量库管相关性检索。
只有数据库把「两个事务同时改同一份数据，谁说了算」写进契约。
判断按领域核心问题分四层：描述层、执行层、并发与恢复层、多机层。
慢查询先问执行计划与统计信息，读到不该有的值先问隔离级别与快照边界；
跨机之后，一致性从单机契约变成延迟与可用性的交换。

#### 描述层把正确性写进模式

关系模型把数据组织成带约束的行列集合，SQL 操作的是这个数学对象，不是磁盘上的文件。
主键、外键、唯一与检查约束先把正确性固定在模式里，而不是留给应用代码补；
NULL 引入三值逻辑，使「相等」与「不相等」之外还有未知，这是唯一约束与条件判断上的常见分歧点。
SQL:2023 为此新增 UNIQUE NULLS DISTINCT / UNIQUE NULLS NOT DISTINCT，让实现显式声明 NULL 的唯一性语义，
同时把原生 JSON 类型、JSON 简化访问器与属性图查询（SQL/PGQ）纳入标准，核心语言仍是第 2 部分。

见：[SQL:2023 is finished: Here is what's new](http://peter.eisentraut.org/blog/2023/04/04/sql-2023-is-finished-here-is-whats-new)

#### 执行层先问执行计划与统计信息

一条语句先经解析、重写、规划器与执行器；规划器用统计信息估成本，再在顺序扫描、索引扫描、位图扫描
与嵌套循环、哈希、归并连接之间选路。查询变慢时先看执行计划与统计信息是否过期，而不是先加索引。
PostgreSQL 18 把 pg_upgrade 改为保留优化器统计，正说明大版本升级丢统计会让计划突然变坏；
同一版本还加入异步 I/O 子系统与多列 B 树索引的 skip scan，后者放宽了复合索引首列必须受限的条件。

见：[PostgreSQL 18 Release Notes](https://www.postgresql.org/docs/18/release-18.html)

#### 并发与恢复层先问隔离级别与快照边界

SQL 标准用脏读、不可重复读、幻读与序列化异常四类现象定义四个隔离级别，标准给的是现象清单，不是实现规范。
PostgreSQL 的读已提交默认级别每条语句取一次快照；可重复读是快照隔离，整个事务一个快照，
不允许幻读，但仍可能出现序列化异常；最高级别用可串行化快照隔离（SSI）监测读写依赖，
失败时返回 SQLSTATE 40001 并要求重试整个事务。持久性由预写日志（WAL）承载：
改动先写日志再落数据页，检查点之后靠重放恢复。

见：[PostgreSQL: Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html)

#### 隔离级别的名字不是跨产品契约

MySQL 8.4 的 InnoDB 默认也是可重复读，但普通 SELECT 是一致性非锁定读，读事务里第一次读建立的快照；
UPDATE、DELETE 与 SELECT ... FOR SHARE/UPDATE 是当前读，看最新已提交版本并加锁，
默认级别下用记录锁加间隙锁（next-key lock）防幻读。官方手册给出这个形态：
SELECT COUNT(*) ... WHERE c2 = 'abc' 返回 0，紧接着 UPDATE ... SET c2 = 'cba' WHERE c2 = 'abc' 却改了 10 行，
再查又能看见这 10 行。跨产品复用事务代码时，同名隔离级别不等于同一份保证。

见：[MySQL 8.4: Consistent Nonlocking Reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html)

#### 标准发布不等于所用版本可用

SQL:2023 已把属性图查询写进第 16 部分，Oracle 23ai 提供了实现；
PostgreSQL 19 却在 2026-09-24 的 Beta 4 里撤回了 SQL/PGQ 等六项特性，
官方给出的理由是可靠性优先与可预测的发布节奏，并说明这些特性可能留到后续大版本。
同一文档站上还并存着「PG19 已支持图查询」的旧文案，页首写已撤回、正文仍在讲用法。
判断一个特性是否可用，要以所连版本的实现与官方发布公告为准，不以标准条款或旧教程为准。

见：[PostgreSQL 19 Beta 4 Released](https://www.postgresql.org/about/news/postgresql-19-beta-4-released-3386/)
