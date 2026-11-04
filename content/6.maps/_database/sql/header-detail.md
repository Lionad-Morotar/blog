---
title: 主子表
description: 表头-明细（header-detail）结构在语义、结构、写入、读取四层各自的失效模式与工程答案。
---

#### 主子表的判据是明细能否独立存在

一个 1:N 关系该做成主子表（表头-明细）还是两个独立实体，衡量的不是表结构像不像，而是明细能不能离开
表头独立存在、独立编辑、被别的模块直接引用。Salesforce 把这条判断做成产品化的二选一：主-细节
（Master-Detail）关系里明细记录没有自己的所有者，权限随主记录继承，主记录被删时明细一并删除；
查找（Lookup）关系里子记录有自己的所有者与独立共享规则，父记录删了也照常存活。强耦合的代价同样
写在产品限制里：主-细节最多三层，明细默认不允许改挂到另一个主记录，要显式开启允许改挂。

见：[Trailhead: Object Relationships: Create & Manage](https://trailhead.salesforce.com/content/learn/modules/data_modeling/object_relationships)

#### 外键约束不自动给引用侧建索引

外键约束保证被引用列有索引（否则引用本身无法成立），但不保证引用侧、也就是子表的 `parent_id` 有索引。
PostgreSQL 文档明确写明声明外键不会自动在引用列上建索引，理由是索引方式有多种选择、并非总是需要；
MySQL/InnoDB 的行为相反，引用列上不存在可用索引时会自动补一个。这直接决定「删主表行」与「按主表
查明细」会不会退化成全表扫描：同一份 schema 迁到 PostgreSQL 上，子表 `parent_id` 缺索引时删除父行
要扫全表子表，而这一层在 MySQL 上是被默认行为掩盖的。

见：[PostgreSQL Docs: Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)

#### 明细要冻结快照，且快照默认不跟随主数据

明细行存的是成交时刻的字段副本（单价、名称、规格），而不是每次查询时 join 主数据取当前值。
commercetools 的购物车与订单模型把行项目（Line Item）定义为「加入购物车那一刻 Product Variant 的
快照」，并明确：商品变体之后发生变化，已有行项目不会自动更新，只有显式执行带 `updateProductData=true`
的重新计算动作时才刷新商品数据。反过来，任何「顺手 join 一下商品表拿现价」的读取都会让历史单据的
金额随主数据漂移，这是正确性问题而不是性能问题。

见：[commercetools: Carts and Orders overview](https://docs.commercetools.com/api/carts-orders-overview)

#### Java 的 List 默认不持久化元素顺序

JPA/Hibernate 里 `List` 类型的一对多集合默认按包（bag）处理：元素顺序不落库，取回时顺序未定义。
持久化位置须显式加 `@OrderColumn`（默认列名是属性名后缀 `_ORDER`），`@ManyToMany(mappedBy=...)`
上不能加，`@OneToMany(mappedBy=...)` 也须显式加并保持两侧同步。Hibernate 7 起可用
`@DefaultListSemantics(LIST)` 在包或模块级声明，原 `hibernate.mapping.default_list_semantics`
配置项已弃用并计划在 ORM 9.0 移除。位置列一旦存在，在中间插入或删除元素会连带更新其后所有行的位置值，
写入放大与列表长度成正比，这也是行序不该进入主键的原因。

见：[Hibernate ORM User Guide: Collections](https://docs.jboss.org/hibernate/orm/current/userguide/html_single/Hibernate_User_Guide.html#collections-list)

#### 整表单提交的丢更新要用乐观离线锁

主子表的「打开编辑页、改十几行、点保存」是一个跨多个系统事务的业务事务，数据库事务管不到它。
两个会话同时编辑同一张单据时，后提交者会把先提交者的改动整体覆盖，且没有任何报错，这就是丢更新
（lost update）。乐观离线锁（Optimistic Offline Lock）在提交前校验本次修改所依据的数据版本是否已被
他人改动，不匹配就回滚整个业务事务，最常见实现是表头带一个版本号随表单回传、提交时带上版本条件。
悲观离线锁（Pessimistic Offline Lock）则在会话开始时就独占记录，代价是牺牲并发度。

见：[Martin Fowler: Optimistic Offline Lock](https://martinfowler.com/eaaCatalog/optimisticOfflineLock.html)

#### JOIN FETCH 配分页会退化成内存分页

为在列表页一次取回表头与明细，很容易写出 `left join fetch p.items` 再加 `setMaxResults(5)`。
Hibernate 会放弃 SQL 层分页、把全部匹配行取回内存再截断，并打出 `HHH000104` 警告，原因在于
SQL 的 LIMIT 按行截断，会在明细中间断开，让某些表头只带回一部分明细，Hibernate 选择保一致性。
修法分两次查询：先按条件分页只取表头 id，再用这批 id 带 `JOIN FETCH` 取回完整聚合；Hibernate 6
也可用窗口函数 `dense_rank()` 把排名写成子查询，在单条 SQL 内完成。

见：[Vlad Mihalcea: HHH000104 firstResult/maxResults with collection fetch](https://vladmihalcea.com/fix-hibernate-hhh000104-entity-fetch-pagination-warning-message)
