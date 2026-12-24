# 多智能体协作框架对比

> AutoGen、DeepAgents、CrewAI、ElizaOS、OpenAI Swarm、AgentScope、LangGraph 等多智能体框架的核心设计、适用场景与选择建议

## 架构范式演进

#### 从"命令-执行"到"目标-委托"

智能体不再是被动的工具，而是主动的目标追求者。
用户将高层级目标委托给智能体后，智能体独立进行规划、推理、执行和反思，直到交付成果。
这标志着人与 AI 的关系从"命令-执行"演变为"目标-委托"。

#### 三大架构范式

当前实现自主协作的思路百花齐放，但架构范式大致可归纳为三个主流方向：

<table>
<thead>
  <tr>
    <th>
      范式
    </th>
    
    <th>
      代表框架
    </th>
    
    <th>
      核心特征
    </th>
  </tr>
</thead>

<tbody>
  <tr>
    <td>
      <strong>
        单智能体自主循环
      </strong>
    </td>
    
    <td>
      BabyAGI、AutoGPT、AgentGPT
    </td>
    
    <td>
      "思考-规划-执行-反思"闭环，自我提示迭代完成开放式目标
    </td>
  </tr>
  
  <tr>
    <td>
      <strong>
        多智能体协作
      </strong>
    </td>
    
    <td>
      CrewAI、AutoGen、MetaGPT
    </td>
    
    <td>
      模拟人类团队协作，角色扮演式对话或组织化工作流
    </td>
  </tr>
  
  <tr>
    <td>
      <strong>
        高级控制流架构
      </strong>
    </td>
    
    <td>
      LangGraph
    </td>
    
    <td>
      图结构编排，状态管理，生产级基础设施支持
    </td>
  </tr>
</tbody>
</table>

## 早期探索：单智能体自主循环

#### BabyAGI

循环式任务管理闭环的开创者。核心思想是将大目标递归拆分为可执行的小任务，
通过优先级队列管理任务列表，形成"生成任务 → 执行任务 → 提取结果 → 生成新任务"的自治循环。

#### AutoGPT / AgentGPT

早期典型范式代表，强调通用智能体的自我迭代能力。
智能体通过"思考-规划-执行-反思"的闭环不断进行自我提示，
调用外部工具（搜索、代码执行等）以完成开放式的高层级目标。
其设计哲学是最大化智能体的自主性，减少人工干预。

## AutoGen

#### 圆桌会议模式

AutoGen 模拟人类圆桌会议，智能体之间自由对话达成共识。对话模式灵活，支持一对一、群聊、分层对话，每步决策都在交流过程中动态决定。可方便调用外部工具和函数。

#### 发言者选择机制

- **Auto 模式**：LLM 分析对话内容，自动挑选最适合的发言者（如技术问题让技术专家回答）
- **Round Robin**：轮替机制
- **Random**：完全随机
- **Manual**：手动指定
- **User**：用户主导

#### 适用场景

- 需要七嘴八舌讨论的研究型问题
- 头脑风暴新产品设计
- 从不同立场评审学术论文
- 探讨复杂伦理问题
- 无标准答案、需要碰撞出新想法的场景

#### 2026 换代：AutoGen 让位 Microsoft Agent Framework

Microsoft 已指定 Microsoft Agent Framework（MAF，支持 Python 与 .NET）为 AutoGen 的官方后继者并给出迁移指南；AutoGen 仓库未归档但主要开发已停
（最后 push 停在 2026 年 4 月，同期 CrewAI 与 MAF 仍逐日活跃），`pip install pyautogen` 如今只是转发 `autogen-agentchat` 的代理包。
工程上真正咬人的是三代互不兼容 API 并存：0.2 的 `AssistantAgent/GroupChat`、0.4 事件驱动重写的 `RoundRobinGroupChat`、MAF 的第三代接口，
网上旧教程与 StackOverflow 答案约半数对当前装包无效，判别只需把示例 import 贴进 REPL 跑一次。2026 年新项目先评估 MAF，选 AutoGen 等于预支迁移债。

见：[AutoGen to Microsoft Agent Framework Migration Guide](https://learn.microsoft.com/en-us/agent-framework/migration-guide/from-autogen/)

## DeepAgents

#### 项目经理模式

采用"项目经理 + 专家团队"方式，将大任务逐层拆分为子任务，每个子任务分配给专门的智能体。内置 WriteTodos 工具自动分解任务，子智能体相互隔离（上下文不串），中间结果可保存在文件系统中实现跨会话记忆管理。

#### 资源控制优势

对 Token 消耗控制严格，适合资源紧张环境。

#### 适用场景

- 有清晰阶段划分和明确交付物的工程化任务
- 长期运行、需要不断续杯的场景
- Token 资源紧张的环境

## CrewAI

见：[CrewAI - Multi-Agent Platform](https://www.crewai.com/)

#### 公司团队模式

模拟真实公司团队，每个智能体创建时需明确角色和目标（如市场研究员、内容作家、数据分析师）。按预设顺序依次完成任务，流程清晰，每步都可灵活定义。

#### 适用场景

- 企业内有明确岗位职责的场景
- 多阶段软件开发
- 市场报告自动生成
- 数据分析流水线
- 快速搭建原型验证多智能体价值的项目

#### 与 LangChain 脱钩及其断代用法

"CrewAI 基于 LangChain" 只在 2024 年前的时间窗内为真：官方已移除硬依赖（社区论坛原话 "Langchain is not a hard dependency at all"），
仅保留对 LangChain 工具的兼容层。脱钩初期另有一个依赖轴错位坑：core 与 tools 分属两个包又各自 pin langchain 约束
（crewai 要 <0.3、crewai-tools 要 >0.2、embedchain 要 >=0.3.1），存在无解组合，只有特定旧版本对能干净共存。
这个依附关系可反向给二手资料断代：仍把 CrewAI 写成 LangChain 之上的框架的文章，材料至少停在 2024 年前，或系 LLM 消化旧教程生成。

见：[Langchain dependency - CrewAI Community Support](https://community.crewai.com/t/langchain-dependency/1763)

## 三框架对比

#### 设计哲学差异

<table>
<thead>
  <tr>
    <th>
      框架
    </th>
    
    <th>
      隐喻
    </th>
    
    <th>
      控制方式
    </th>
    
    <th>
      灵活性
    </th>
    
    <th>
      结构化
    </th>
  </tr>
</thead>

<tbody>
  <tr>
    <td>
      AutoGen
    </td>
    
    <td>
      圆桌会议
    </td>
    
    <td>
      对话驱动
    </td>
    
    <td>
      高
    </td>
    
    <td>
      低
    </td>
  </tr>
  
  <tr>
    <td>
      DeepAgents
    </td>
    
    <td>
      项目经理+专家
    </td>
    
    <td>
      计划驱动
    </td>
    
    <td>
      低
    </td>
    
    <td>
      高
    </td>
  </tr>
  
  <tr>
    <td>
      CrewAI
    </td>
    
    <td>
      公司部门
    </td>
    
    <td>
      角色驱动
    </td>
    
    <td>
      中
    </td>
    
    <td>
      中
    </td>
  </tr>
</tbody>
</table>

#### 技术架构差异

- **AutoGen**：对等网络，所有智能体地位相同，可随时互相交流
- **DeepAgents**：树状层级结构，主智能体下挂子智能体，主从关系明确
- **CrewAI**：有向无环图（DAG），任务流像流水线一样清晰

#### 上下文处理方式

- **AutoGen**：直接共享，智能体可直接将上下文发给另一智能体
- **DeepAgents**：完全隔离，高层目标与底层任务细节分开
- **CrewAI**：链式传递，上一步输出直接变成下一步输入（接力赛模式）

## ElizaOS

见：[ElizaOS - GitHub](https://github.com/elizaOS/eliza)

#### Web3 原生多智能体操作系统

ElizaOS 是 100% TypeScript 实现的多智能体框架，GitHub 14.7K+ Stars，定位为 "Web3 友好的 AI Agent 操作系统"。它采用模块化架构，支持 250+ 模型（OpenAI、
Anthropic、Llama、Grok 等），专为社交代理、交易机器人和区块链应用设计。

#### 五大核心组件

- **Agents（代理）**：处理自主交互的数字助手，拥有记忆和性格
- **Character Files（角色文件）**：定义智能体身份、个性、可用模型和操作的"人设"
- **Providers（提供者）**：提供市场数据、钱包详情、情绪分析等实时信息的"感知系统"
- **Actions（行动）**：从简单买卖到复杂 NFT 生成的"技能库"，每个动作都是独立事件
- **Evaluators（评估器）**：评估对话内容、提取关键信息、建立长期记忆的"决策系统"

#### 适用场景

- Web3 和区块链应用（智能合约交互、代币交易）
- 社交媒体代理（Discord、Telegram、Farcaster 等去中心化社交协议）
- 需要多模型支持的复杂 Agent 系统
- 社区驱动的插件生态系统

## OpenAI Swarm / Agents SDK

见：[OpenAI Swarm - GitHub](https://github.com/openai/swarm)、[OpenAI Agents SDK](https://openai.github.io/openai-agents-python/)

#### 极简多智能体编排框架

OpenAI Swarm 是实验性、教育性框架，核心代码仅约 300 行，通过两个基本抽象实现功能：Agent（智能体）和 Handoffs（交接）。2025 年 3 月，OpenAI 发布了 Swarm 的生产级继任者——
OpenAI Agents SDK。

#### 核心原语

- **Agent**：封装 `instructions`（指令）和 `tools`（工具），可在任何时候将对话交接给另一个 Agent
- **Handoffs**：通过函数返回另一个 Agent 对象实现对话交接，支持动态任务分配
- **Guardrails**：输入输出校验机制
- **Sessions**：客户端状态管理（对话历史）
- **Tracing**：内置调试和追踪系统

#### 与 Claude Agent SDK 对比

<table>
<thead>
  <tr>
    <th>
      维度
    </th>
    
    <th>
      OpenAI Agents SDK
    </th>
    
    <th>
      Claude Agent SDK
    </th>
  </tr>
</thead>

<tbody>
  <tr>
    <td>
      发布时间
    </td>
    
    <td>
      2025 年 3 月
    </td>
    
    <td>
      2025 年 9 月
    </td>
  </tr>
  
  <tr>
    <td>
      语言支持
    </td>
    
    <td>
      Python 优先
    </td>
    
    <td>
      TypeScript + Python
    </td>
  </tr>
  
  <tr>
    <td>
      核心哲学
    </td>
    
    <td>
      快速上手、生产可用
    </td>
    
    <td>
      少抽象、多授权
    </td>
  </tr>
  
  <tr>
    <td>
      MCP 支持
    </td>
    
    <td>
      支持
    </td>
    
    <td>
      原生支持（协议创建者）
    </td>
  </tr>
  
  <tr>
    <td>
      上下文管理
    </td>
    
    <td>
      客户端 Sessions
    </td>
    
    <td>
      自动上下文压缩
    </td>
  </tr>
  
  <tr>
    <td>
      长任务支持
    </td>
    
    <td>
      有限
    </td>
    
    <td>
      超过 30 小时自主编码
    </td>
  </tr>
  
  <tr>
    <td>
      适用场景
    </td>
    
    <td>
      快速原型、多智能体协作
    </td>
    
    <td>
      复杂长周期任务、代码操作
    </td>
  </tr>
</tbody>
</table>

#### 适用场景

- 快速原型设计和实验
- 教育目的，学习多智能体编排概念
- 处理大量独立能力和复杂指令的场景
- 需要高度可控和可测试性的场景

#### 局限性

- Swarm 明确声明为"实验性、教育性"框架，不建议用于生产环境
- 仅支持 OpenAI API，生态相对封闭
- 无状态设计，缺乏持久化状态管理能力
- 无官方 TypeScript 版本（Python 实现为主）

## AgentScope

见：[AgentScope - GitHub](https://github.com/agentscope-ai/agentscope)

#### 阿里开源的多智能体框架

AgentScope 是阿里巴巴开源的生产级多智能体框架，GitHub 16.5K+ Stars，Python 实现。其设计哲学是充分利用模型的推理和工具使用能力，而非用严格提示和固定编排来约束模型。

#### 核心特性

- **简单易用**：内置 ReAct Agent、工具、技能、人工介入、记忆、规划、实时语音、评估和模型微调支持，5 分钟上手
- **可扩展性强**：大量生态集成（工具、内存、可观测性），原生支持 MCP 和 A2A 协议，MsgHub 支持灵活的多智能体编排
- **生产就绪**：支持本地部署、无服务器云端部署或 K8s 集群部署，内置 OTel 可观测性支持

#### 特色功能

- **Agentic RL**：集成强化学习训练，支持数学求解、工具使用等场景的微调和优化
- **实时语音代理**：支持实时语音交互的多智能体系统
- **灵活 MCP 使用**：可将 MCP 工具作为本地可调用函数，自由组合到工具包中

#### 适用场景

- 需要快速构建和迭代的多智能体应用
- 企业级生产环境部署
- 需要强化学习优化 Agent 行为的场景
- 实时语音交互应用

## LangGraph

见：[LangGraph - GitHub](https://github.com/langchain-ai/langgraph)

#### 低级别智能体编排框架

LangGraph 是 LangChain 团队开发的低级别编排框架，用于构建、管理和部署长期运行、有状态的智能体（Agents）。它以图（Graph）的形式组织 Agent 工作流，支持循环、条件分支和持久化状态管理。被 Klarna、
Replit、Elastic 等公司采用。

#### 核心优势

- **持久化执行（Durable Execution）**：Agent 能在故障后自动恢复，从断点继续执行
- **人机协作（Human-in-the-loop）**：可在执行过程中随时检查和修改 Agent 状态
- **全面记忆（Comprehensive Memory）**：支持短期工作记忆和长期跨会话持久化记忆
- **调试与可观测性**：通过 LangSmith 可视化执行路径、状态转换和运行时指标
- **生产级部署**：支持长周期、有状态工作流的规模化部署

#### 与 LangChain 生态系统的关系

- **LangSmith**：Agent 评估和可观测性工具
- **LangSmith Deployment**：专门的 Agent 部署平台，支持 LangGraph Studio 可视化原型设计
- **LangChain**：提供集成和可组合组件

#### 设计哲学

LangGraph 不抽象提示词或架构，而是提供底层基础设施支持**任何**长周期、有状态的工作流或 Agent。它受 Pregel 和 Apache Beam 启发，API 设计参考 NetworkX。

#### 适用场景

- 需要持久化状态和错误恢复的长周期任务
- 复杂的多步骤工作流，需要循环和条件分支
- 需要人机协作介入的 Agent 系统
- 企业级生产环境中的 Agent 部署

#### 环是本性：LangGraph 不是 DAG

一批二手文章（连术语表都算）把 LangGraph 的编排结构说成"有向无环图（DAG）"，恰好讲反：支持环（重试、反思、人审回环）正是它区别于 Airflow 一类 DAG 引擎的存在理由，"DAG 是 LangGraph 的结构"一句话
足以判定作者没有用过这个框架。

配套陷阱是循环保险丝：agent 失控时抛 `GraphRecursionError`，其 `recursion_limit` 的默认值不可依赖——教程长期宣传默认 25（0.2 时代值），
当前 main 源码实为 `int(getenv("LANGGRAPH_DEFAULT_RECURSION_LIMIT", "10007"))`，文档同步滞后于代码。
生产图应显式 `graph.invoke(state, {"recursion_limit": N})` 或用 `with_config` 烘入默认值，否则调用成本与失控行为随版本静默漂移。

见：[Graph API overview - Docs by LangChain](https://docs.langchain.com/oss/python/langgraph/graph-api)

## 框架选型参考

#### 快速选型决策框架

<table>
<thead>
  <tr>
    <th>
      需求特征
    </th>
    
    <th>
      推荐框架
    </th>
    
    <th>
      理由
    </th>
  </tr>
</thead>

<tbody>
  <tr>
    <td>
      快速原型验证
    </td>
    
    <td>
      AutoGen、OpenAI Swarm
    </td>
    
    <td>
      学习曲线低，对话模式灵活
    </td>
  </tr>
  
  <tr>
    <td>
      企业流程自动化
    </td>
    
    <td>
      CrewAI、MetaGPT
    </td>
    
    <td>
      角色驱动，流程清晰，SOP 化
    </td>
  </tr>
  
  <tr>
    <td>
      长周期复杂任务
    </td>
    
    <td>
      LangGraph
    </td>
    
    <td>
      持久化状态，故障恢复，生产级
    </td>
  </tr>
  
  <tr>
    <td>
      Token 资源受限
    </td>
    
    <td>
      DeepAgents
    </td>
    
    <td>
      严格资源控制，分层隔离
    </td>
  </tr>
  
  <tr>
    <td>
      Web3/区块链场景
    </td>
    
    <td>
      ElizaOS
    </td>
    
    <td>
      原生支持，多模型，社交代理友好
    </td>
  </tr>
  
  <tr>
    <td>
      需要强化学习优化
    </td>
    
    <td>
      AgentScope
    </td>
    
    <td>
      内置 Agentic RL，支持模型微调
    </td>
  </tr>
</tbody>
</table>

#### 2026 现状的真实选型轴

流行"107 任务实测"类文章给出的任务数阈值（任务数 <10 用 CrewAI、10-45 用 LangGraph 之类）没有任何来源支撑；
其宣称的"同一基准"在源头就崩了：dev.to 同作者两篇博文对同一仓库给出冠军相反的结论，中文转抄版又长出与任何上游都不匹配的第三套数字
（判别方法见[伪造基准文梯鉴](/maps/_ai/benchmark/fake-benchmark-triage)）。可辩护的选型轴是四层：
控制流所有权（显式图 LangGraph → 声明式角色流程 CrewAI → 涌现式对话 AutoGen，可控性递减、起步速度递增）、
状态与恢复（LangGraph checkpointer 原生一等公民；CrewAI 任务间上下文传递历来弱项；AutoGen 状态即聊天历史）、
成本机制（token 大头在群聊广播与提示重述，机制清楚就不必背"每任务成本"表）、团队生态（LangSmith / CrewAI AMP / Azure-MAF）。

边界同样是第一性的：单次调用、简单 RAG、一条工具链就不要上编排框架，框架是负载不是资产。

#### 演进趋势观察

从早期 BabyAGI、AutoGPT 的"单兵作战"模式，
到 CrewAI、AutoGen 的"团队协作"理念，
再到 LangGraph 提供的"基础设施"思维——
智能体框架正从实验性工具走向生产级系统。

一句话总结：**AutoGen 快、CrewAI 稳、LangGraph 强**。

## 参考

- [多智能体架构决策与工程实践](/maps/_ai/agents/multi-agent-architecture)
- [多智能体构建模式与实践指南](/maps/_ai/agents/multi-agent-patterns)
- [AI Agent 入门基础教程](https://blog.csdn.net/m0_59235245/article/details/157585071)
- [AI Agent 框架实测：AutoGen、CrewAI、LangGraph 有何不同？](https://www.cnblogs.com/jxyai/p/19171973)
- [主流 AI 智能体框架全景对比与深度剖析](http://82.157.247.243/archives/4117)
