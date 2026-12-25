RCI.gloss([
  { k: ['智能体'], t: '智能体', en: 'agent', de: 'Agent', d: '能用传感器感知环境、用执行器作用于环境的东西，可以是机器人，也可以是纯软件。' },
  { k: ['传感器'], t: '传感器', en: 'sensor', de: 'Sensor', d: '让信息流进智能体的部件：相机、麦克风、温度计、键盘输入。' },
  { k: ['执行器'], t: '执行器', en: 'actuator', de: 'Aktor', d: '让智能体影响环境的部件：车轮、夹爪、屏幕、扬声器。' },
  { k: ['感知序列'], t: '感知序列', en: 'percept sequence', de: 'Wahrnehmungssequenz', d: '从开机到现在，传感器读到的全部内容，按时间排好。' },
  { k: ['性能度量'], t: '性能度量', en: 'performance measure', de: 'Leistungsmaß', d: '给环境状态的历史打分的规则。它定义了"做得好"是什么意思。' },
  { k: ['理性智能体', '理性'], t: '理性', en: 'rationality', de: 'Rationalität', d: '根据已有的感知和知识，选预期得分最高的动作。看预期，不看事后运气。' },
  { k: ['任务环境'], t: '任务环境', en: 'task environment', de: 'Aufgabenumgebung', d: '智能体要解决的"题目"：性能度量、环境、执行器、传感器四项合称 PEAS。' },
  { k: ['部分可观测'], t: '部分可观测', en: 'partially observable', de: 'teilweise beobachtbar', d: '传感器给不出与决策有关的全部状态，必须靠记忆和推断补上。' },
  { k: ['序贯'], t: '序贯', en: 'sequential', de: 'sequenziell', d: '现在的决定会影响以后的处境。反义词是片段式（episodic）。' },
  { k: ['效用函数'], t: '效用函数', en: 'utility function', de: 'Nutzenfunktion', d: '给每个结果一个数，表示有多喜欢它。数越大越喜欢。' },
  { k: ['转移模型'], t: '转移模型', en: 'transition model', de: 'Übergangsmodell', d: '描述"在这个状态做这个动作，会到哪个状态"的规则；结果不确定时给出概率。' },
  { k: ['传感器模型'], t: '传感器模型', en: 'sensor model', de: 'Sensormodell', d: '描述"世界是这个状态时，传感器会读到什么"的规则，通常写成条件概率。' }
]);
RCI.gloss([
  { k: ['状态空间'], t: '状态空间', en: 'state space', de: 'Zustandsraum', d: '所有可能的状态和它们之间的动作，组成一张图。' },
  { k: ['frontier'], t: 'frontier（边缘）', en: 'frontier / fringe', de: 'Rand', d: '已经生成、还没有扩展的结点清单。各种搜索算法只差"先从里面取哪个"。' },
  { k: ['扩展'], t: '扩展', en: 'expand', de: 'expandieren', d: '取出一个结点，试它的所有动作，生成子结点。' },
  { k: ['图搜索'], t: '图搜索', en: 'graph search', de: 'Graphsuche', d: '记住到过的状态，不重复处理。反义是不查重的树搜索。' },
  { k: ['分支因子'], t: '分支因子 b', en: 'branching factor', de: 'Verzweigungsfaktor', d: '每个结点最多有几个子结点。' },
  { k: ['完备'], t: '完备', en: 'complete', de: 'vollständig', d: '只要有解，算法就一定能找到。用在逻辑推理时：凡是能推出的，都推得出来。' },
  { k: ['启发函数'], t: '启发函数 h(n)', en: 'heuristic function', de: 'Heuristikfunktion', d: '估计从 n 走到目标还要多少代价。目标处为 0。' },
  { k: ['可采纳'], t: '可采纳', en: 'admissible', de: 'zulässig', d: '启发函数从不高估真实的剩余代价。' },
  { k: ['曼哈顿距离'], t: '曼哈顿距离', en: 'Manhattan distance', de: 'Manhattan-Distanz', d: '横着差几格加竖着差几格。只能上下左右走时，它不会高估。' },
  { k: ['放松问题'], t: '放松问题', en: 'relaxed problem', de: 'relaxiertes Problem', d: '去掉一些限制后的问题。它的最优代价可以当可采纳的启发函数。' }
]);
RCI.gloss([
  { k: ['约束满足问题', 'CSP'], t: '约束满足问题', en: 'constraint satisfaction problem (CSP)', de: 'Constraint-Satisfaction-Problem', d: '一组变量、每个变量的值域、一组约束。要找一组完整且不违反约束的赋值。' },
  { k: ['值域'], t: '值域', en: 'domain', de: 'Wertebereich', d: '一个变量允许取的所有值。推理就是不断从值域里删掉不可能的值。' },
  { k: ['回溯搜索'], t: '回溯搜索', en: 'backtracking search', de: 'Backtracking-Suche', d: '一次给一个变量赋值，冲突就换值，没值可换就退回上一个变量。' },
  { k: ['MRV'], t: 'MRV（最少剩余值）', en: 'minimum remaining values', de: 'minimale verbleibende Werte', d: '先给剩余合法值最少的变量赋值。' },
  { k: ['LCV'], t: 'LCV（最少约束值）', en: 'least constraining value', de: 'am wenigsten einschränkender Wert', d: '先试让邻居损失最少选择的值。' },
  { k: ['前向检查'], t: '前向检查', en: 'forward checking', de: 'Forward Checking', d: '赋值后立刻从未赋值的邻居值域里删掉冲突的值。' },
  { k: ['弧一致'], t: '弧一致', en: 'arc consistency', de: 'Kantenkonsistenz', d: 'X 的每个值在 Y 里都至少有一个能配的值，就说弧 X→Y 一致。' }
]);
RCI.gloss([
  { k: ['知识库'], t: '知识库 KB', en: 'knowledge base', de: 'Wissensbasis', d: '一组用形式语言写的句子，代表智能体知道的事。' },
  { k: ['真值表'], t: '真值表', en: 'truth table', de: 'Wahrheitstabelle', d: '列出所有真假组合，逐行算出句子真假的表。n 个符号有 2ⁿ 行。' },
  { k: ['蕴含'], t: '蕴含', en: 'entailment (⊨) / implication (⇒)', de: 'logische Folgerung / Implikation', d: '符号 ⊨：前者为真的世界里后者都为真，是两个句子之间的关系。符号 ⇒：句子里的联结词"如果……那么"。' },
  { k: ['可靠'], t: '可靠', en: 'sound', de: 'korrekt', d: '推理算法推出的每一句都确实被蕴含，不会乱说。' },
  { k: ['可满足'], t: '可满足', en: 'satisfiable', de: 'erfüllbar', d: '至少有一种真假组合能让句子为真。' },
  { k: ['子句'], t: '子句', en: 'clause', de: 'Klausel', d: '若干文字用"或"连起来。文字是一个符号或它的否定。' },
  { k: ['CNF', '合取范式'], t: '合取范式 CNF', en: 'conjunctive normal form', de: 'konjunktive Normalform', d: '若干子句用"与"连起来的公式。归结要求这种格式。' },
  { k: ['归结'], t: '归结', en: 'resolution', de: 'Resolution', d: '两个子句消去一对互补文字，合成一个新子句的推理规则。' },
  { k: ['空子句'], t: '空子句 □', en: 'empty clause', de: 'leere Klausel', d: '一个文字都不剩的子句，永远为假，表示发现矛盾。' },
  { k: ['Horn 子句'], t: 'Horn 子句', en: 'Horn clause', de: 'Horn-Klausel', d: '最多有一个正文字的子句。可以用前向或后向链接快速推理。' },
  { k: ['前向链接'], t: '前向链接', en: 'forward chaining', de: 'Vorwärtsverkettung', d: '从已知事实出发，条件凑齐就推出结论，直到推不动。' },
  { k: ['后向链接'], t: '后向链接', en: 'backward chaining', de: 'Rückwärtsverkettung', d: '从要证的目标出发，倒着找规则，把前提变成新目标。' }
]);
RCI.gloss([
  { k: ['一阶逻辑'], t: '一阶逻辑 FOL', en: 'first-order logic', de: 'Prädikatenlogik erster Stufe', d: '能谈论对象、关系、函数，并能说"所有"和"存在"的逻辑。' },
  { k: ['谓词'], t: '谓词', en: 'predicate', de: 'Prädikat', d: '输入对象、输出真假的符号，如 Heavy(x)、Carries(x, y)。' },
  { k: ['论域'], t: '论域', en: 'domain (of a model)', de: 'Grundmenge', d: '一个模型里所有对象的集合，至少有一个对象。' },
  { k: ['全称量词'], t: '全称量词 ∀', en: 'universal quantifier', de: 'Allquantor', d: '"对每一个对象都……"。通常和 ⇒ 搭配。' },
  { k: ['存在量词'], t: '存在量词 ∃', en: 'existential quantifier', de: 'Existenzquantor', d: '"至少有一个对象……"。通常和 ∧ 搭配。' },
  { k: ['代换'], t: '代换', en: 'substitution', de: 'Substitution', d: '把变量换成项的一张清单，如 {x/Red, y/Box1}。' },
  { k: ['知识工程'], t: '知识工程', en: 'knowledge engineering', de: 'Knowledge Engineering', d: '把一个领域的知识写成知识库的过程，通常分七步。' }
]);
RCI.gloss([
  { k: ['实例化'], t: '实例化', en: 'instantiation', de: 'Instanziierung', d: '去掉量词，把变量换成具体的项。∀ 可换任意项，∃ 只能换全新的名字。' },
  { k: ['命题化'], t: '命题化', en: 'propositionalization', de: 'Propositionalisierung', d: '把一阶规则换成所有具体实例，变回命题逻辑。n 个常量、k 个变量要 nᵏ 条。' },
  { k: ['合一'], t: '合一', en: 'unification', de: 'Unifikation', d: '找一个代换，让两个带变量的式子变得一模一样。' },
  { k: ['MGU', '最一般合一子'], t: '最一般合一子 MGU', en: 'most general unifier', de: 'allgemeinster Unifikator', d: '限制最少的那个合一代换，只绑定必须绑定的变量。' },
  { k: ['出现检查'], t: '出现检查', en: 'occurs check', de: 'Occurs-Check', d: '合一时检查变量是否出现在要换成的项里面。出现就失败。' },
  { k: ['Skolem 化', 'Skolem'], t: 'Skolem 化', en: 'Skolemization', de: 'Skolemisierung', d: '去掉存在量词，变量换成外层全称变量的新函数；外层没有全称量词就用新常量。' },
  { k: ['半可判定'], t: '半可判定', en: 'semidecidable', de: 'semi-entscheidbar', d: '答案是"是"时一定能在有限步内证出；答案是"否"时可能永远不停。' }
]);
RCI.gloss([
  { k: ['联合分布'], t: '联合分布', en: 'joint distribution', de: 'gemeinsame Verteilung', d: '给每一种完整的情形一个概率的表，所有数加起来等于 1。' },
  { k: ['边缘化'], t: '边缘化', en: 'marginalization, summing out', de: 'Marginalisierung', d: '把不关心的变量的所有取值加起来，得到较小的分布。' },
  { k: ['条件概率'], t: '条件概率', en: 'conditional probability', de: 'bedingte Wahrscheinlichkeit', d: '已知某事发生时，另一件事的概率。' },
  { k: ['归一化'], t: '归一化', en: 'normalization', de: 'Normierung', d: '把一组数同除以它们的总和，让它们加起来等于 1。' },
  { k: ['条件独立'], t: '条件独立', en: 'conditional independence', de: 'bedingte Unabhängigkeit', d: '知道第三个变量后，两个变量互不提供新信息。' },
  { k: ['先验'], t: '先验', en: 'prior', de: 'A-priori-Wahrscheinlichkeit', d: '看到证据之前的概率。' },
  { k: ['后验'], t: '后验', en: 'posterior', de: 'A-posteriori-Wahrscheinlichkeit', d: '看到证据之后的概率。' },
  { k: ['似然'], t: '似然', en: 'likelihood', de: 'Likelihood', d: '假设某个原因成立时，出现眼前证据的概率 P(证据 | 原因)。' },
  { k: ['朴素贝叶斯'], t: '朴素贝叶斯', en: 'naive Bayes', de: 'naiver Bayes-Klassifikator', d: '假设给定原因后所有现象都条件独立的分类方法。' }
]);
RCI.gloss([
  { k: ['贝叶斯网络'], t: '贝叶斯网络', en: 'Bayesian network', de: 'Bayes-Netz', d: '有向无环图，结点是随机变量，箭头表示直接影响，每个结点带一张条件概率表。' },
  { k: ['CPT', '条件概率表'], t: '条件概率表 CPT', en: 'conditional probability table', de: 'bedingte Wahrscheinlichkeitstabelle', d: '给出父结点每种取值下，本结点各取值的概率。' },
  { k: ['解释消除'], t: '解释消除', en: 'explaining away', de: 'Wegerklären', d: '两个独立的原因，在共同结果已知时此消彼长：一个被证实，另一个嫌疑下降。' },
  { k: ['d-分离'], t: 'd-分离', en: 'd-separation', de: 'd-Separation', d: '从图上判断条件独立的规则：两点之间所有的路都被堵住。' },
  { k: ['马尔可夫毯'], t: '马尔可夫毯', en: 'Markov blanket', de: 'Markov-Decke', d: '父结点、子结点、子结点的其他父结点。知道它们，其余变量就无关了。' },
  { k: ['变量消元'], t: '变量消元', en: 'variable elimination', de: 'Variablenelimination', d: '逐个去掉隐变量：把含它的因子相乘后求和，存成新因子，避免重复计算。' },
  { k: ['拒绝采样'], t: '拒绝采样', en: 'rejection sampling', de: 'Verwerfungsmethode', d: '随机生成样本，扔掉和证据不符的，再数频率。' },
  { k: ['似然加权'], t: '似然加权', en: 'likelihood weighting', de: 'Likelihood-Gewichtung', d: '证据变量固定不采样，样本带上"证据在父结点下的概率"作权重。' },
  { k: ['Gibbs'], t: 'Gibbs 采样', en: 'Gibbs sampling', de: 'Gibbs-Sampling', d: '每次只按马尔可夫毯重新抽一个变量，在各种可能的世界之间随机游走。' }
]);
RCI.gloss([
  { k: ['HMM', '隐马尔可夫模型'], t: '隐马尔可夫模型 HMM', en: 'hidden Markov model', de: 'Hidden-Markov-Modell', d: '状态藏着、只能看到读数的时序模型。由初始分布、转移模型、传感器模型三组数决定。' },
  { k: ['马尔可夫'], t: '马尔可夫假设', en: 'Markov assumption', de: 'Markov-Annahme', d: '下一刻只依赖当前这一刻，不依赖更早的历史。' },
  { k: ['滤波'], t: '滤波', en: 'filtering', de: 'Filterung', d: '用到目前为止的全部读数，估计现在的状态。' },
  { k: ['平滑'], t: '平滑', en: 'smoothing', de: 'Glättung', d: '用后来的读数，回头修正对过去某一刻状态的估计。' },
  { k: ['平稳分布'], t: '平稳分布', en: 'stationary distribution', de: 'stationäre Verteilung', d: '按转移模型再走一步也不变的分布，长期预测的归宿。' },
  { k: ['Viterbi'], t: 'Viterbi 算法', en: 'Viterbi algorithm', de: 'Viterbi-Algorithmus', d: '求最可能的一整条状态序列：每格只记最好的来源，最后倒着走回去。' },
  { k: ['粒子滤波'], t: '粒子滤波', en: 'particle filter', de: 'Partikelfilter', d: '用一群样本的疏密表示信念，反复传播、加权、重采样。' },
  { k: ['重采样'], t: '重采样', en: 'resampling', de: 'Resampling', d: '按权重有放回地重新抽取粒子，权重大的多抽，小的淘汰。' }
]);
RCI.gloss([
  { k: ['期望效用'], t: '期望效用', en: 'expected utility', de: 'Erwartungsnutzen', d: '每种结果的效用乘上它的概率，再全部相加。理性的行动让它最大。' },
  { k: ['确定性等价'], t: '确定性等价 CE', en: 'certainty equivalent', de: 'Sicherheitsäquivalent', d: '和一张彩票一样好的那笔确定的钱。' },
  { k: ['风险厌恶'], t: '风险厌恶', en: 'risk averse', de: 'risikoavers', d: '宁愿拿少一点但确定的钱，也不要平均更多但不确定的。效用曲线下凹。' },
  { k: ['随机占优'], t: '随机占优', en: 'stochastic dominance', de: 'stochastische Dominanz', d: '一个方案的累积分布处处不高于另一个（越大越好时），任何递增效用都不会认为它更差。' },
  { k: ['决策网络'], t: '决策网络', en: 'decision network, influence diagram', de: 'Entscheidungsnetz', d: '贝叶斯网络加上决策结点（方框）和效用结点（菱形）。' },
  { k: ['信息价值', 'VPI'], t: '信息价值 VPI', en: 'value of perfect information', de: 'Wert vollkommener Information', d: '看到某个变量之后再决定，比现在就决定，期望效用平均多多少。' }
]);
RCI.gloss([
  { k: ['MDP', '马尔可夫决策过程'], t: '马尔可夫决策过程 MDP', en: 'Markov decision process', de: 'Markov-Entscheidungsprozess', d: '状态、动作、转移模型、奖励、折扣五样东西。下一状态只取决于当前状态和动作。' },
  { k: ['策略'], t: '策略 π', en: 'policy', de: 'Strategie (Policy)', d: '给每个状态指定一个动作的规则。最优策略让期望折扣总奖励最大。' },
  { k: ['折扣因子'], t: '折扣因子 γ', en: 'discount factor', de: 'Diskontierungsfaktor', d: '晚一步拿到的奖励要乘的数，在 0 和 1 之间。越小越看重眼前。' },
  { k: ['价值函数'], t: '价值函数 V(s)', en: 'value function, utility U(s)', de: 'Wertfunktion', d: '从状态 s 出发，之后按某个策略走，期望能拿到的折扣总奖励。' },
  { k: ['贝尔曼方程'], t: '贝尔曼方程', en: 'Bellman equation', de: 'Bellman-Gleichung', d: '一个状态的价值 = 眼前的奖励 + 打折后的下一状态平均价值，对动作取最大。' },
  { k: ['价值迭代'], t: '价值迭代', en: 'value iteration', de: 'Wertiteration', d: '从 0 开始，用上一轮的价值反复套贝尔曼方程，直到几乎不变。' },
  { k: ['策略迭代'], t: '策略迭代', en: 'policy iteration', de: 'Strategieiteration', d: '交替做两件事：解方程算出当前策略的价值，再逐个状态换成更好的动作。' },
  { k: ['POMDP'], t: '部分可观测 MDP', en: 'partially observable MDP', de: 'partiell beobachtbarer MDP', d: '状态看不见、只有带误差观测的 MDP。按信念状态来决定动作。' },
  { k: ['信念状态'], t: '信念状态 b', en: 'belief state', de: 'Belief-Zustand', d: '在所有可能状态上的一个概率分布，概括了到目前为止的全部动作和观测。' }
]);
RCI.gloss([
  { k: ['监督学习'], t: '监督学习', en: 'supervised learning', de: 'überwachtes Lernen', d: '从带正确答案的例子里，学出"输入 → 输出"的规律。' },
  { k: ['泛化'], t: '泛化', en: 'generalization', de: 'Generalisierung', d: '在没见过的例子上也做得好。学习的目标是它，不是训练成绩。' },
  { k: ['过拟合'], t: '过拟合', en: 'overfitting', de: 'Überanpassung', d: '模型太复杂，把训练数据里的噪声也背了下来，新数据上反而差。' },
  { k: ['交叉验证'], t: '交叉验证', en: 'cross-validation', de: 'Kreuzvalidierung', d: '把数据分成 k 份，轮流留一份检验、其余训练，再取平均。' },
  { k: ['决策树'], t: '决策树', en: 'decision tree', de: 'Entscheidungsbaum', d: '一连串对属性的提问，从根走到叶子得出结论。' },
  { k: ['熵'], t: '熵', en: 'entropy', de: 'Entropie', d: '不确定性的大小，单位比特。两类各半时为 1，全是一类时为 0。' },
  { k: ['信息增益'], t: '信息增益', en: 'information gain', de: 'Informationsgewinn', d: '按某个属性分组以后，平均的熵减少了多少。' },
  { k: ['强化学习'], t: '强化学习', en: 'reinforcement learning', de: 'bestärkendes Lernen', d: '不知道转移和奖励的规律，靠行动后得到的奖励学出好策略。' },
  { k: ['时序差分'], t: '时序差分学习 TD', en: 'temporal-difference learning', de: 'Temporal-Difference-Lernen', d: '每走一步，就把旧估计往"奖励 + 打折的下一状态估计"挪一点。' },
  { k: ['Q-learning'], t: 'Q-learning', en: 'Q-learning', de: 'Q-Lernen', d: '不用模型，直接学每个状态下每个动作值多少，更新时用下一状态最大的 Q。' }
]);
RCI.gloss([
  { k: ['自由度'], t: '自由度', en: 'degree of freedom (DOF)', de: 'Freiheitsgrad', d: '确定机器人姿态需要的独立数字个数。平面刚体 3 个，空间刚体 6 个。' },
  { k: ['非完整'], t: '非完整', en: 'nonholonomic', de: 'nichtholonom', d: '限制速度、却积分不出位置限制的约束：哪儿都到得了，但不能随时朝任意方向动，例如汽车不能横移。' },
  { k: ['构型空间'], t: '构型空间', en: 'configuration space', de: 'Konfigurationsraum', d: '每个坐标是一个自由度的空间。机器人的一种姿态就是其中一个点。' },
  { k: ['扩展卡尔曼滤波', 'EKF'], t: '扩展卡尔曼滤波 EKF', en: 'extended Kalman filter', de: 'erweitertes Kalman-Filter', d: '用一个高斯分布表示信念的滤波方法，把非线性模型在当前估计处近似成线性。' },
  { k: ['SLAM'], t: 'SLAM', en: 'simultaneous localization and mapping', de: 'simultane Lokalisierung und Kartierung', d: '地图未知时，一边定位一边建图。' },
  { k: ['局部极小'], t: '局部极小', en: 'local minimum', de: 'lokales Minimum', d: '比四周都低、却不是全局最低的地方。势场法会卡在这里。' },
  { k: ['PRM', '概率路图'], t: '概率路图 PRM', en: 'probabilistic roadmap', de: 'probabilistische Roadmap', d: '随机撒点，把相近且连线不撞的点连成图，再搜索。' },
  { k: ['RRT', '快速扩展随机树'], t: '快速扩展随机树 RRT', en: 'rapidly-exploring random tree', de: 'schnell explorierender Zufallsbaum', d: '从起点长一棵树，每次朝随机点的方向长一小步，直到碰到目标。' },
  { k: ['PID'], t: 'PID 控制', en: 'PID control', de: 'PID-Regelung', d: '控制量 = 误差、误差的积分、误差的变化率三项加权之和。' },
  { k: ['稳态误差'], t: '稳态误差', en: 'steady-state error', de: 'bleibende Regelabweichung', d: '系统停稳以后，实际值和目标值还差的那一截。' }
]);
