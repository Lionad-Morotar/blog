# Evaluation Framework

> 大语言模型评估框架与基准测试，包括 lm-evaluation-harness、BigCode 等统一评估工具。

## lm-evaluation-harness：统一评估框架

lm-evaluation-harness 由 EleutherAI 开发，提供统一的接口测试生成式语言模型在 60+ 学术基准上的表现，解决了各基准实现不一致、结果不可比的问题。支持 MMLU（多学科知识，15,908 题）、GSM8K（
数学推理，1,319 题）、HellaSwag（常识推理）、HumanEval（代码生成）、BBH（复杂推理）、TruthfulQA（事实性）等核心基准。

见：[lm-evaluation-harness GitHub](https://github.com/EleutherAI/lm-evaluation-harness) | [lm-eval 使用指南](https://blog.csdn.net/M00Rue_/article/details/148063263)

## BigCode：代码能力评估

BigCode 项目专注于代码大模型的评估，提供 HumanEval（手写函数补全，164 题）、MBPP（Python 编程问题，约 1000 题）、DS-1000（数据科学场景代码）、BigCodeBench（更复杂的实际编程任务，
需调用多个工具）等基准。HumanEval Pro 和 MBPP Pro 是新一代基准，支持自调用代码生成评估。

见：[BigCode 项目](https://bigcode-project.org/) | [BigCodeBench](https://huggingface.co/blog/leaderboard-bigcodebench) | [EvalPlus Leaderboard](https://evalplus.github.io/leaderboard.html)

## 评估维度：知识、推理、代码、安全

基础能力包括知识问答（MMLU、ARC）、阅读理解（RACE、SQuAD）、推理能力（GSM8K、BBH）；专业能力涵盖代码（HumanEval、MBPP）、科学（GPQA、TheoremQA）、多语言（XNLI、MGSM）；
安全性评估包括有害内容检测、越狱测试（AdvBench、HarmBench）、指令遵循（IFEval）。

见：[Hugging Face Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard)

## 评估最佳实践

避免数据污染：使用训练集 cut-off 日期后的基准，检查训练语料是否包含测试数据，对敏感任务使用动态评估（hold-out）。统计显著性：多次运行取平均，报告标准差，使用配对 t-test 比较模型差异。

见：[自定义评估基准构建](https://blog.csdn.net/gitblog_00326/article/details/151852170)

#### Agent 基准的任务质量筛选方法论

构建高质量 Agent 评测集的核心难点不是找到难题，而是区分"真正难"和"题目本身有缺陷"。
Harbor-Index 从 54 个基准的 6627 个候选题中，通过三级漏斗筛选出 82 题：
(1) 难度过滤——3 个模型 × 2 种工具 × 3 次重复共 18 次试验，通过率低于 34% 才保留；
(2) AI 审计——LLM 评审按"测试-指令对齐"和"本质难度"两条标准筛查坏题；
(3) 人工审计——14 位评审独立复审 + 3 位高级评审终审。
筛选后还需反复的审计修复循环：LLM 评审在隔离沙箱中重跑验证器，标记 TP/FP/FN/TN，
修复后重跑前沿模型直到集合稳定。约三分之一的"最难"题目实际是坏的——
环境不触发事件、验证器断言指令未规定的格式、参考解法签名过于刚性等。
工程上应将"坏题检测"视为基准构建的核心环节而非事后补丁。

见：[Harbor-Index](https://harbor-index.org/)

## 效用问题（Utility Problem）

#### 为什么 AI 如此聪明却不实用

当前 AI 在 MMLU、HumanEval、Codeforces 等基准上达到博士水平，能完成人类难以企及的任务，但并未显著改变 GDP（估计仅影响了 1%）。这种"聪明但不实用"的矛盾被称为"效用问题"，
核心原因在于评估设定追求"难题"，而真实价值在于"实用"。

#### 学术界评估与现实任务的错位

当前 AI 评估基于 i.i.d（独立同分布）假设：500 个任务并行执行后取平均。但真实场景是持续学习——软件工程师每解决一个问题就积累代码库知识，下次解决更快。学术界缺乏评估"学习能力"而非"现有能力"的基准。入职第一天的表现不重要，
入职半年后的表现才重要。

#### 下一代评估需要打破的隐含假设

现有评估隐含多个惯性假设：任务必须 i.i.d、人类偏好是静态的、任务边界清晰。这些假设源于学术传统，但与现实严重脱节。当通用配方可以攻克任何既定基准时，创造"打破通用配方"的新设定比制造更难的题目更有价值。

见：[The Second Half - AI 评估的未来](https://ysymyth.github.io/The-Second-Half/)

## 多模态基准测试的效度危机

#### 无图像高分的悖论

当前多模态基准测试可能完全没有衡量视觉理解能力。Stanford MIRAGE 研究显示，
模型可以在不看图像的情况下在多模态基准测试中获得高分——3B参数的Qwen-2.5
纯文本模型仅使用文本训练（不看任何图像），却超越了所有前沿多模态模型以及
放射科医生。

"Super-guesser"实验揭示：模型在无图像情况下保留了70-80%的性能，
Mirage Score = (无图像准确率 ÷ 有图像准确率) × 100%。这意味着我们之前
评估的"视觉能力"大多是对训练数据统计模式的记忆，而非真正的视觉理解。

见：[MIRAGE: The Illusion of Visual Understanding](https://arxiv.org/abs/2603.21687)：
Stanford HAI 论文，2026年3月

#### B-Clean 框架：净化多模态评估

B-Clean 是 Stanford 团队提出的多模态基准净化框架，通过四步消除"模式可解"
问题对评估的污染：(1)幻觉模式评估——测试模型在无图像时的表现；(2)移除
compromised问题——剔除所有模型都能答对的问题；(3)文本模型训练——训练
纯文本模型识别模式可解的问题；(4)清洁评估——仅在净化后的问题上使用图像评估。

实验效果：移除了74-77%的问题，模型排名在3个基准中有2个发生改变。
MicroVQA原始准确率61-69% → B-Clean后降至15-23%，揭示了大量问题无需
看图像即可作答。

见：[MIRAGE: The Illusion of Visual Understanding](https://arxiv.org/abs/2603.21687)：
Stanford HAI 论文，2026年3月

## 经典指标的结构性失效

#### BLEU/ROUGE 在 LLM 评估中的结构性失效

<span>

L1

</span>

 传统 n-gram 重叠指标（BLEU、ROUGE）在绝大多数 LLM 生产评估中已被完全弃用，当前主流转向 BERTScore 或 LLM-as-a-Judge。

<span>

L2

</span>

 根本矛盾在于：BLEU/ROUGE 惩罚同义替换和语序重组，而 LLM 的核心价值恰恰在于生成语义等价但表述多样的文本。这些指标对短文本尤其敏感，而现代 LLM 输出以对话和推理为主，n-gram 匹配率与真实质量几乎脱钩。

<span>

L3

</span>

 面试者仍在机械背诵 BLEU/ROUGE 作为"经典指标"，这反映的是评估认知的滞后。理解指标背后的假设边界，比记住指标公式更有价值。

见：[BLEU: a Method for Automatic Evaluation of Machine Translation](https://aclanthology.org/P02-1040/)

#### RAGAS 的 faithfulness 无法捕获"伪忠实"幻觉

<span>

L1

</span>

 RAGAS 将 faithfulness 定义为"回答是否基于检索内容"，其自动检测基于 entailment 模型判断断言与检索片段的蕴含关系。

<span>

L2

</span>

 最致命的幻觉类型是 grounded hallucination：模型正确引用了检索片段，却通过错误逻辑组合推导出虚假结论。例如检索到"张三在 A 公司任职"和"李四在 B 公司任职"，模型输出"张三和李四是同事"——
每个断言都有据可查，但组合关系完全错误。RAGAS 的 entailment 检测对这种跨片段的逻辑、时序、因果错误几乎无能为力。

<span>

L3

</span>

 当前 RAG 评估框架在"伪忠实"面前存在系统性盲区，生产环境中不能仅凭 RAGAS 分数判定幻觉风险，必须叠加人工审核或更细粒度的关系验证。

见：[RAGAS Documentation](https://docs.ragas.io/)

#### Perplexity 与输出质量存在任务依赖性的负相关

<span>

L1

</span>

 低困惑度在预训练阶段代表更好的概率建模能力，但在对话和指令遵循任务中，perplexity 往往与用户满意度呈负相关。经过 RLHF 对齐的模型相比基础模型，输出 perplexity 通常更高，但人类偏好得分更好。

<span>

L2

</span>

 低 perplexity 意味着模型选择概率最高的"安全"词汇，导致回答过于保守、缺乏信息增量。perplexity 的解读必须绑定任务类型：在预训练阶段它是能力指标，在生成阶段它可能反映的是"冒险意愿"而非"质量"。

<span>

L3

</span>

 若将 perplexity 作为生产监控指标，可能系统性地误判对齐后的优质输出为"质量退化"。监控体系需要按任务阶段和模型类型分别设定基线，而非使用统一阈值。

见：[Perplexity in NLP](https://huggingface.co/docs/transformers/perplexity)

## Agent 评测的方法论挑战

#### 固定失败分类在前沿 Agent 评测中的失效

传统的 Agent 失败分析遵循"预定义分类 → 标注金集 → 校准 LLM 评审 → 规模化"流程，
但在前沿 Agent 评测中两次失败：自底向上聚类的 18 种失败模式在 200 条轨迹上
仅 6 种存活；文献综合的 34 种行为分类同样崩塌。根源在于三重困难：
约 30% 的题目需要 CS 以外的领域知识才能读懂提示；软件工程轨迹长达 63 轮、
113K token；前沿模型的错误极其微妙（单个错误事实或隐藏测试回归），
评审读不同片段会得出不同结论。替代方案是自由形式的 Agent 评审——
让生产级编码 Agent 在任务容器内运行，持有轨迹、验证器输出和参考解法，
可重跑验证器。失败模式从预设标签变为有根据的假设，且能顺带发现题目缺陷。

见：[Harbor-Index](https://harbor-index.org/)

#### Harness 选择对 Agent 评测结果的系统性影响

同一模型在原生 CLI 和通用跨厂商 harness（如 Terminus-2）上的表现差异显著：
原生工具每次运行少约 1/3 的工具调用、少 40% 以上的输出 token，超时率 26% vs 42%。
主要驱动因素是通用 harness 的 bash-only 动作空间——缺少图像读取和网页搜索工具，
模型陷入 OCR 循环和手写爬虫。此外通用 harness 的 JSON 协议对弱模型不友好，
7.3% 的开源模型运行出现格式错误。强模型跨 harness 的解题重合度达 42%，
弱模型仅 7%，说明能力越强的模型越不依赖特定工具。
评测设计中 harness 选择是系统性偏差源，报告结果时应注明工具链。

见：[Harbor-Index](https://harbor-index.org/)

#### 主观评测对齐：Rubric 二元化与 unknown 反查

主观评测对齐的杠杆不是统一培训，而是把模糊指标下钻为评测维度（dimension/rubric）后尽可能二元化为
是/否/未知，把"0 到 10 分打分"式判断换成可判定的事实依据——例如"回复是否口语化"被拆成"是否以您
指代骑手""是否使用明儿见等非官方文书词汇"等是/否项。二元化的关键机制是用 unknown 占比反查 Rubric
本身：unknown 高说明该条定义不清晰，需持续改写，直到单条 Rubric 的人人一致率、人机一致率达到可信
阈值（实践量级约 85%、90%）；组织上"1 个独裁者拉齐标准"好过 10 个民主者各自为政，不同评测员以
背靠背标注拉齐。这套拆解同时区分了"模型预标注"与"自动化评测"——只有人机一致率达标后的机器判分
才配称自动化评测，否则只是机器标注。实践数据：某业务以二元化改造评测体系后，人机一致率从 62%
提升到 92%。

见：[Agent评测漫谈 —— 由浅入深讲解Agent评测](https://mp.weixin.qq.com/s/gZKWRqznB8sNBFf69fBIvw)

#### 长程 Agent 评测的执行成本与 LLM-as-Judge 失效

长程 Agent 改变了评测的经济学：一条单次 Query、40 轮 Think-Execute 的真实样本人工评测约需 30
分钟，人工评测成本陡增；而传统 LLM-as-Judge 把整个对话历史和执行过程一次性交给 Judge Model 的
做法在此失效——执行链路太长导致噪音过多、上下文挤占，人机一致率不升反降。这倒逼评测基建至少
具备七种能力：全链路回放、Case 管理、分层执行沙箱（只读/可写/高风险）、Rubric 驱动的 AI 评测
引擎、报告与归因（定位到规划/工具/环境/Skill）、版本升级触发的历史 Case 回归、嵌入开发发布流程的
准入准出门禁。缺少这些能力，评测就停留在"单次分析"与"项目制支持"层面，无法成为生产系统的一部分。

见：[Agent评测漫谈 —— 由浅入深讲解Agent评测](https://mp.weixin.qq.com/s/gZKWRqznB8sNBFf69fBIvw)

#### Skill 评测的生命周期模型与沙箱化执行

Skill 评测可类比软件开发的测试分层：Skill 编写对应 coding，发版对应单测（单 Skill 评测，不依赖
用户环境），上线对应集成测试即 Skill N+1 评测（验证 Skill 变更——下线/新增/发版——后 Agent 效果
是否受影响，必须在包含用户环境的沙箱中执行），监控对应线上监控（Skill 监控是 Agent 监控的子集）。
驱动这套模型的原因是 Skill 评测强耦合执行环境——API 调用、系统写操作、文件读写、跨系统联动——
决定了它不能只离线看文本输出，必须在安全沙箱里真实执行才能判断 Skill 是否真的可用。规模化阶段
的痛点随之转移：Skill 数量快速增长后，问题从"会不会做评测"变成"怎么规模化做评测"，需要回答上线前
准入、升级后回归、多 Skill 串联流程评测与平台化支撑。

见：[Agent评测漫谈 —— 由浅入深讲解Agent评测](https://mp.weixin.qq.com/s/gZKWRqznB8sNBFf69fBIvw)

#### Outcome 与 Agent 声称结果的区分

评估长程 Agent 最容易犯的错误是把记录里的声称当作结果：记录（Transcript/Trace/Trajectory）是
试验的完整日志，而结果（Outcome）是试验结束时环境的最终状态——航班预订 Agent 在日志末尾说"您的
航班已预订"不算数，真正的结果是 SQL 数据库中是否存在预订记录。配套术语体系（Anthropic 定义、
开源社区对齐）：任务（Task，具有明确输入和成功标准的单个测试，因输出有随机性需多次试验取稳定
结果）；评分器（Grader，评估 Agent 某方面性能的逻辑，可含多个断言/检查）；评估框架（Evaluation
Harness，端到端运行评估的基础设施）；Agent 框架（Agent Harness/Scaffold，使模型能作为 Agent 运行
的系统，评测"一个 Agent"实际是评测框架与模型的协同）；评估套件（Evaluation Suite，测特定能力或
行为的任务集合）。

见：[Agent评测漫谈 —— 由浅入深讲解Agent评测](https://mp.weixin.qq.com/s/gZKWRqznB8sNBFf69fBIvw)
