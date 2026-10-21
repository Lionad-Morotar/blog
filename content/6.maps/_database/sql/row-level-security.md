---
title: 行级安全
description: PostgreSQL Row Level Security（RLS）：GRANT 之下的第二层授权，按行过滤读写，多租户数据隔离的数据库侧兜底
---

#### 行级安全是 GRANT 之下的第二层授权

PostgreSQL 的行级安全（Row Level Security，RLS）在 GRANT 权限体系之下再加一层：
GRANT 决定能不能碰这张表，RLS 决定表里哪些行对你存在，查询自动过滤、写入自动拦截。
它把行可见性判定下沉到数据库引擎，任何连库路径（ORM、手写 SQL、运维脚本）统一生效，
防的是应用层漏写 `WHERE tenant_id = ...` 一类的泄漏。RLS 自 PG 9.5 引入，
`ALTER TABLE ... ENABLE ROW LEVEL SECURITY` 打开后，没有策略的表处于默认拒绝（default-deny）状态：
所有行不可见也不可改。策略用 `USING` 判已有行（SELECT、DELETE 用它），`WITH CHECK` 判新写入的行
（INSERT 用它），UPDATE 先 USING 后 CHECK，只写 USING 时写侧隐式继承同条件。
多条策略默认以 OR 合并（任一放行即可见），PG 10 起可加 RESTRICTIVE 策略以 AND 收口。

见：[PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

#### 表所有者默认绕过，连库角色决定 RLS 是否存在

超级用户与带 BYPASSRLS 属性的角色永远绕过 RLS，表所有者（owner）默认也绕过。
最常见的失效形态正在于此：应用以表 owner 连库时，写好的策略形同虚设。
`FORCE ROW LEVEL SECURITY` 能把 owner 纳入管辖，但开关与策略始终是表所有者的特权，
owner 仍可随时 DISABLE，superuser 与 BYPASSRLS 也不受 FORCE 约束；
工程上更稳的路线是专用低权限连库角色，FORCE 作兜底。另有一个静默陷阱：
RLS 过滤不报错，UPDATE 命中被过滤的行返回 0 行而非权限错误，应用易把隔离失效误读成「没数据」。

见：[PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

#### 多租户上下文必须事务级注入，防连接池残留

多租户标准姿势是策略写 `USING (tenant_id = current_setting('app.tenant_id')::uuid)`，
应用在事务开头 `set_config('app.tenant_id', $1, true)` 注入。第三参 true 等价于 SET LOCAL，
参数绑定在事务上，COMMIT 或 ROLLBACK 时自动清除，这是连接池下的唯一安全姿势：
SET 是会话级作用域，连接归还池中时残留值会被下一个请求继承，造成跨租户误用。
配套的 `current_setting(..., true)`（missing_ok）在参数缺失时返回 NULL，
`tenant_id = NULL` 判 false，忘注入的请求只会看到 0 行，失效方向是关死而非放开。

见：[AWS Database Blog: Multi-tenant data isolation with PostgreSQL Row Level Security](https://aws.amazon.com/blogs/database/multi-tenant-data-isolation-with-postgresql-row-level-security/)

#### RLS 不覆盖 TRUNCATE 与约束校验，row_security = off 是报错不是旁路

TRUNCATE 与外键约束校验（REFERENCES）不受 RLS 管；唯一键、外键冲突的报错差异还可能构成
侧信道（covert channel），让无权者从报错推断受限行的存在。
`SET row_security = off` 不是旁路，而是查询结果将被策略过滤时直接报错而非静默少行，
备份与对账场景靠它防止漏行。

见：[PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

#### 视图默认按视图所有者重放权限，PG 15 起可改 security_invoker

视图默认以视图所有者身份访问基表，owner 一绕过 RLS，经视图的查询跟着穿。
PG 15 起建视图可加 `security_invoker = true`，让视图以查询者身份重放基表的 RLS 与列权限。

见：[Cybertec: View permissions and row-level security in PostgreSQL](https://www.cybertec-postgresql.com/en/view-permissions-and-row-level-security-in-postgresql)

#### 策略表达式能内联则吃索引，跨表子查询有快照竞态

计划器会把策略表达式内联进 WHERE，`tenant_id = 常量` 这类形态能走索引，
包一层子查询或函数可能毁掉索引利用。策略里查别的表还要小心竞态：
READ COMMITTED 下子查询读的是查询起点的快照，并发更新配合行锁可能让已被收回权限的行仍然可见
（官方文档给了完整反例），缓解靠子查询 FOR SHARE、security definer 函数或显式锁。

见：[PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
