# 连接池

> 数据库连接池的代价模型、容量边界与选型：进程内池与中间件池的分工、默认值陷阱与耗尽判据

#### 连接池是并发闸门，不是性能优化

数据库连接池（connection pool）面对两个叠在一起的硬约束：建一条 PostgreSQL 连接要走完 TCP、TLS
与认证握手并 fork 一个后端进程，耗时远高于一次普通查询；而数据库能同时承载的会话数有硬上限
（`max_connections` 默认 100）。池的职责是让大量并发请求复用少量真实连接，本质是在应用侧给
「同时有多少请求能打到数据库」装一道闸门。它不加快任何查询，只把等待从建连转移到排队，
慢 SQL 加池只会让队列排得更长。分清这一点才能区分三类常被混为一谈的东西：驱动（driver）负责协议
与类型映射，进程内池负责复用连接，外部池（external pooler）负责收敛总量，三者可叠加但不可互替。

见：[pgxpool: Package](https://pkg.go.dev/github.com/jackc/pgx/v5/pgxpool)

#### 一条连接在 PostgreSQL 侧就是一个后端进程

Postgres 采用每连接一进程（process-per-connection）的模型，客户端连上来时 postmaster fork 一个
后端进程专门服务这条会话。连接因此不是轻量的无状态句柄，每条都占一个进程、一份私有内存与一份
后端状态，`max_connections` 只能开到百级而不是万级。服务端为此留了两段保留名额：
`superuser_reserved_connections`（默认 3）只留给超级用户，`reserved_connections`（PG 16 起）
留给拥有 `pg_use_reserved_connections` 角色的非超级用户。顶满时先失败的是普通连接，运维随后也连
不进来排查，所以规划总量要按 `max_connections` 的七八成算，把这两段预留排除在外。

见：[PostgreSQL: Connections and Authentication](https://www.postgresql.org/docs/current/runtime-config-connection.html)

#### 池上限按实例数相乘，而不是按单机调大

进程内池的作用域是进程。部署 N 个实例时，数据库侧看到的总连接上限是「实例数 × 每实例池大小」，
它与 QPS 没有直接关系：在单机上把池从 16 调到 64，等于在扩容瞬间把数据库压力乘了四倍。反推的入口
是反的，先定数据库总预算，再除以实例数得每实例上限。单实例内部则用利特尔法则（Little's law）
反推容量：池大小就是并发上限，`并发 ≈ QPS × 单次占用时长`，占用时长取 P95 而非平均值。
经验起点常引用 `核数 × 2 + 有效磁盘数`，PostgreSQL 自己的基准里 TPS 到 50 条连接附近就开始趋平，
再往上增加的是争抢与上下文切换，不是吞吐。

见：[HikariCP: About Pool Sizing](https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing)

#### 连接生命周期由四道机制兜住

连接会死：服务端重启、网络中断、防火墙回收空闲会话，都会让池里的连接变成「拿得出来、一用就报错」。
池用四道机制兜：最长存活时间主动轮换、避开故障世代；最长空闲时间回收不活跃连接；后台健康巡检
周期性清理；取用前的过期判定与探活，在交出去之前先剔除已失效的。pgxpool 的默认值是存活 1 小时、
空闲 30 分钟、巡检每 1 分钟，另有一层取用前判定：连接空闲超过 1 秒才先 ping 一次
（`Config.ShouldPing` 可改）。服务端侧还有几种超时作最后一道闸，
`idle_in_transaction_session_timeout`（9.6 起）、`idle_session_timeout`（14 起）、
`transaction_timeout`（17 起），它们能杀掉应用忘了释放的会话，但杀不掉应用层漏归还的连接。

见：[pgxpool: Config](https://pkg.go.dev/github.com/jackc/pgx/v5/pgxpool#Config)、[PostgreSQL: Client Connection Defaults](https://www.postgresql.org/docs/current/runtime-config-client.html)

#### 进程内池与中间件池解决两件不同的事

进程内池（pgxpool、database/sql）在应用进程里，解决复用已认证连接、平滑建连开销的问题，代价是
规模随实例数线性叠加。中间件池（如 PgBouncer）在进程外，解决把 N 个实例的连接需求收敛成 M 条
真实会话的问题，M 由 `default_pool_size` 决定（默认 20），与实例数解耦。只有前者的部署，
扩容就是在放大数据库压力；只有后者的部署，每次请求仍要付建连成本。PgBouncer 有三种复用粒度：
会话模式（session）在客户端断开后才归还，兼容一切但收敛最弱；事务模式（transaction）在事务结束
即归还，收敛最强但会打破连接级状态；语句模式（statement）禁止多语句事务。事务模式下 `SET`、
`LISTEN`、`WITH HOLD` 游标、`PREPARE`、`PRESERVE ROWS` 临时表与会话级 advisory lock 全部失效，
启用前要确认应用不依赖这些。

见：[PgBouncer: Features](https://www.pgbouncer.org/features.html)

#### 池耗尽看等待时间，不看错误数

池耗尽时 SQL 本身不报错，日志里通常只有 `context deadline exceeded` 一类间接痕迹，从错误数反推
不出是查询慢还是排队久。判据在池的统计里：借出数（AcquiredConns）是否长期顶满上限、空闲数
（IdleConns）是否长期为零、空获取等待（EmptyAcquireWaitTime）是否随 QPS 同步上升，三者同时成立
就是池太小或连接被长期占用，而不是数据库慢。pgxpool 的 `Pool.Stat()` 直接给出这些量，
另有 NewConnsCount（累计建连数）与 MaxLifetimeDestroyCount（因到期被回收的条数）判断轮换是否过频。
只盯错误率会漏掉这类故障，它的表征是延迟而不是错误。

见：[pgxpool: Stat](https://pkg.go.dev/github.com/jackc/pgx/v5/pgxpool#Stat)

#### pgxpool 与 database/sql 的默认值方向相反

同样连 PostgreSQL，两个池实现的安全默认值几乎相反，换 ORM 就等于换了一整套默认行为：

<table>
<thead>
  <tr>
    <th>
      参数
    </th>
    
    <th>
      pgxpool v5
    </th>
    
    <th>
      database/sql
    </th>
  </tr>
</thead>

<tbody>
  <tr>
    <td>
      最大连接数
    </td>
    
    <td>
      max(4, NumCPU)
    </td>
    
    <td>
      0，即不限制
    </td>
  </tr>
  
  <tr>
    <td>
      空闲连接保留
    </td>
    
    <td>
      MaxIdleConns 默认 0
    </td>
    
    <td>
      MaxIdleConns 默认 2
    </td>
  </tr>
  
  <tr>
    <td>
      回收
    </td>
    
    <td>
      存活 1 小时、空闲 30 分钟
    </td>
    
    <td>
      两者默认 0，即不回收
    </td>
  </tr>
  
  <tr>
    <td>
      后台巡检
    </td>
    
    <td>
      每 1 分钟
    </td>
    
    <td>
      无
    </td>
  </tr>
</tbody>
</table>

pgxpool 默认有上限、会回收，通常只需按预算调大。database/sql 默认不限制也不按时间回收，接 ORM
（如 GORM 的 postgres 驱动，底层走 pgx 的 stdlib 适配层）时，池参数必须用 `SetMaxOpenConns`、
`SetConnMaxLifetime` 一类调用显式设一遍，否则上限由实例数与流量共同决定。

见：[pgxpool](https://pkg.go.dev/github.com/jackc/pgx/v5/pgxpool)、[database/sql](https://pkg.go.dev/database/sql)

#### pgx 默认使用具名预备语句，与事务模式池化冲突

pgx 默认执行模式是 `QueryExecModeCacheStatement`：自动 prepare 并缓存语句，每条连接维护容量 512
的 LRU 语句缓存，发往服务端的是具名预备语句（named prepared statement）。直连时这是最优解，
接到 PgBouncer 事务模式上就会失效，因为事务之间的服务端连接会被换给别的客户端，上一条连接上
prepared 的语句名在新连接上并不存在。两条出路：服务端开 `max_prepared_statements`
（PgBouncer 1.21 起支持，默认 200），让池化层接管语句名映射；或客户端把 `default_query_exec_mode`
设为 `exec` 或 `simple_protocol`，放弃语句缓存换兼容。前者代价是池化层多一层改写与内存，
后者是每次执行多一次往返。

见：[PgBouncer: max_prepared_statements](https://www.pgbouncer.org/config.html)

#### runtime.NumCPU 看不到 cgroup 的 CPU 限额

pgxpool 的默认池大小取 `max(4, runtime.NumCPU())`，而 `runtime.NumCPU()` 的来源是进程的 CPU
亲和性掩码（`sched_getaffinity`），不是 cgroup 的 CPU 配额。Go 1.25 起 GOMAXPROCS 会感知容器的
CPU limit 并随之调整，NumCPU 没有被改动。结果是容器只设 CPU limit、没设亲和性时，默认池大小按
宿主机核数算：物理机 32 核上就得到 32 条连接，远超这个容器该占的份额。解法是把池大小写进连接串
而不是依赖默认值，`pool_max_conns` 一类参数优先级高于默认推导。反过来说，判断一个服务是否真正
配置过池，看它有没有显式给上限，比看它跑在几核机器上更可靠。

见：[Go 1.25: Container-aware GOMAXPROCS](https://go.dev/blog/container-aware-gomaxprocs)、[Go: runtime.NumCPU](https://pkg.go.dev/runtime#NumCPU)

#### 漏掉 rows.Close() 等于永久泄漏一条连接

pgxpool 的 `Query` 先从池里借一条连接再执行，连接直到返回的 `Rows` 被 `Close`（或读尽后自动关闭）
才归还；`QueryRow` 则在 `Scan` 时归还。少写一句 `defer rows.Close()`，这条连接就永久停在借出状态，
反复触发几次池就被抽空，表现为「查询全部超时但数据库负载很低」。这类泄漏没有报错，只在压力累积后
暴露，是池化下最容易被代码评审漏掉的一种。需要长事务或流式读取时，要么显式控制生命周期，
要么把这类工作移到独立的池，否则一条长期占用的连接会持续挤压交互式查询的可用额度。

见：[pgxpool: Pool.Query](https://pkg.go.dev/github.com/jackc/pgx/v5/pgxpool#Pool.Query)

#### 选型按四个问题顺序作答

连接池选型不是挑一个库，而是按顺序回答四个问题，顺序不能颠倒，因为前一个答案会约束后一个：
先算总预算（实例数乘每实例池大小要低于 `max_connections` 的七八成），再定池的位置（进程内还是
进程外，取决于实例生命周期是否稳定，而不是 QPS 高低），然后决定要不要拆池（长短事务混在一起会
互相拖累），最后选外部池的模式（事务模式收敛最好，代价是连接级状态失效）。落到规模上：
单机开发与脚本用默认池、不开外部池；2 到 10 个常驻实例显式设 MaxConns 即可；几十到几百个弹性
实例需要 PgBouncer 事务模式把总量收敛住；serverless 每实例只该留 1 到 3 条，因为进程内池几乎
不生效，却把总连接数按实例数放大。

见：[PgBouncer: Config](https://www.pgbouncer.org/config.html)

#### 这些场景里池反而是负担

池不是默认正确的选择。一次性脚本、CLI、批处理任务只有一个执行线程，单连接足够，加池只是多一层
状态；serverless 或每请求一实例的部署里，进程内池几乎不生效，这时应改用外部池或数据库提供的
HTTP 数据接口。另一种需要拆分而不是放大的情况是长短事务混跑：报表、导出、批量更新会长时间占用
连接，与交互式查询抢同一个池，结果是短查询被长任务拖到超时，按负载类型分池或给批处理加独立队列，
比整体调大池容量有效。还有一条底线：连接池兜不住慢查询，`statement_timeout` 才是防止单条 SQL
拖垮整个池的最后一道闸。

见：[PostgreSQL: Client Connection Defaults](https://www.postgresql.org/docs/current/runtime-config-client.html)
