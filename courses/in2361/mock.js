/* IN2361 模拟考。题目全部自编，覆盖第 1–15 章 */
(function () {
const R = String.raw;
RCI.mock({
  title: '模拟考 A', min: 120, pts: 100,
  aids: '以当年公告为准。本卷按纸笔考试出题，带一个普通计算器就够',
  probs: [
    {
      t: '切词与编辑距离', te: 'Tokenization and edit distance', ch: [1],
      d: R`语料词频：rob 6 次，robot 4 次，cob 3 次，cot 2 次。起始时每个词按字母切开，不加词尾记号。`,
      den: R`Word counts: rob 6, robot 4, cob 3, cot 2. Each word starts split into letters; no end-of-word marker.`,
      parts: [
        { pts: 4, q: '用子词合并（BPE）做 2 次合并。', en: 'Perform two BPE merges.',
          s: ['相邻字母对：o b 出现 6+4+3 = 13 次，最多，合并成 ob', '重新数：r ob 出现 6+4 = 10 次，最多（o t 6 次），合并成 rob'], a: '先 o+b → ob，再 r+ob → rob' },
        { pts: 2, q: '用这两条规则切新词 robcot。', en: 'Segment the new word robcot with these two rules.',
          s: ['按学到的顺序应用：先 ob，再 rob'], a: 'rob c o t' },
        { pts: 4, q: 'grasp 改成 gasps 的编辑距离是多少（插入、删除、替换各记 1）？给出一种改法。', en: 'What is the edit distance from grasp to gasps (all operations cost 1)? Give one sequence of edits.',
          s: ['两个词都是 5 个字母；删掉 r 得 gasp', '末尾插入 s 得 gasps', '只用 1 步做不到：长度相同时 1 步只能是替换，两词有 4 个位置不同'], a: '距离 2：删 r，末尾插 s' }
      ]
    },
    {
      t: '语言模型与朴素贝叶斯', te: 'Language model and naive Bayes', ch: [2, 3],
      d: R`语料 3 句：open the box / open the door / close the door，句首尾补 \(\langle s\rangle\)、\(\langle /s\rangle\)。`,
      den: R`Corpus of three sentences: open the box / open the door / close the door, padded with \(\langle s\rangle\) and \(\langle /s\rangle\).`,
      parts: [
        { pts: 4, q: '求二元模型下整句 open the door 的概率。', en: 'Compute the bigram probability of the sentence open the door.',
          s: [R`\(P(\text{open}\mid\langle s\rangle)=2/3\)，\(P(\text{the}\mid\text{open})=1\)`, R`\(P(\text{door}\mid\text{the})=2/3\)，\(P(\langle /s\rangle\mid\text{door})=1\)`], a: '4/9' },
        { pts: 4, q: R`词表含 \(\langle /s\rangle\)、不含 \(\langle s\rangle\)。用加一平滑求 \(P(\text{box}\mid\text{the})\)。`, en: R`The vocabulary includes \(\langle /s\rangle\) but not \(\langle s\rangle\). Compute \(P(\text{box}\mid\text{the})\) with add-one smoothing.`,
          s: ['词表：open、the、box、door、close、句尾，共 6 个', R`\((1+1)/(3+6)\)`], a: '2/9' },
        { pts: 6, q: '正面评价：safe robot、fast safe arm。负面评价：loud robot、loud and slow。用加一平滑的朴素贝叶斯给 safe slow 分类。', en: 'Positive reviews: safe robot; fast safe arm. Negative reviews: loud robot; loud and slow. Classify safe slow with add-one smoothed naive Bayes.',
          s: ['词表 7 个：safe、robot、fast、arm、loud、and、slow；两类各 5 个词次，先验各 1/2', R`正面：\(\tfrac12\cdot\tfrac{3}{12}\cdot\tfrac{1}{12}=3/288\)`, R`负面：\(\tfrac12\cdot\tfrac{1}{12}\cdot\tfrac{2}{12}=2/288\)`], a: '正面' }
      ]
    },
    {
      t: '序列标注', te: 'Sequence labelling', ch: [4, 5],
      d: R`两个标签 D、N。起始 \(\pi_D=0.8,\ \pi_N=0.2\)；转移 \(P(D\mid D)=0.1,\ P(N\mid D)=0.9,\ P(D\mid N)=0.6,\ P(N\mid N)=0.4\)；发射 D：a 0.5、can 0.1；N：a 0.1、can 0.3。`,
      den: R`Two tags D and N. Start \(\pi_D=0.8,\ \pi_N=0.2\); transitions \(P(D\mid D)=0.1,\ P(N\mid D)=0.9,\ P(D\mid N)=0.6,\ P(N\mid N)=0.4\); emissions D: a 0.5, can 0.1; N: a 0.1, can 0.3.`,
      parts: [
        { pts: 6, q: '用维特比算法给 a can 标注，写出两列的值。', en: 'Tag a can with the Viterbi algorithm and give both columns.',
          s: [R`第 1 列：D \(0.8\times0.5=0.4\)，N \(0.2\times0.1=0.02\)`, R`第 2 列 D：\(\max(0.4\times0.1,\ 0.02\times0.6)\times0.1=0.004\)`, R`第 2 列 N：\(\max(0.4\times0.9,\ 0.02\times0.4)\times0.3=0.108\)`], a: 'D N，分数 0.108' },
        { pts: 4, q: '句子 Move the blue chair to Room Nine。blue chair 是物体（OBJ），Room Nine 是地点（LOC）。写出 BIO 标签。', en: 'Sentence: Move the blue chair to Room Nine. blue chair is an OBJ, Room Nine a LOC. Write the BIO tags.',
          s: ['第 3、4 个词是物体，第 6、7 个词是地点', '每段第一个词用 B，其余用 I'], a: 'O O B-OBJ I-OBJ O B-LOC I-LOC' },
        { pts: 4, q: '标准答案有 8 段实体，系统报 6 段，其中 5 段起止和类型全对。求 P、R、F1。', en: 'Gold has 8 entities, the system reports 6, of which 5 are exactly correct. Compute P, R and F1.',
          s: ['P = 5/6', 'R = 5/8', R`\(F_1=2\times5/(6+8)\)`], a: 'P≈0.833，R=0.625，F1≈0.714' }
      ]
    },
    {
      t: '短语结构与组合范畴语法', te: 'Constituency parsing and CCG', ch: [6, 7],
      d: R`带概率的文法：S → NP VP 1.0，VP → V NP 1.0，NP → robots 0.4，NP → boxes 0.6，V → lift 1.0。`,
      den: R`Probabilistic grammar: S → NP VP 1.0, VP → V NP 1.0, NP → robots 0.4, NP → boxes 0.6, V → lift 1.0.`,
      parts: [
        { pts: 6, q: '用 CKY 分析 robots lift boxes，写出所有非空格子和整句最好树的概率。', en: 'Parse robots lift boxes with CKY; list all non-empty cells and the probability of the best tree.',
          s: ['[0,1] NP 0.4；[1,2] V 1.0；[2,3] NP 0.6', '[1,3] VP = 1.0×1.0×0.6 = 0.6', '[0,3] S = 1.0×0.4×0.6'], a: '0.24' },
        { pts: 4, q: '组合范畴语法（CCG）里，lift 记作 VP/NP，the 记作 NP/N，box 记作 N。写出 lift the box 的推导。', en: 'In CCG let lift be VP/NP, the NP/N and box N. Derive lift the box.',
          s: ['the (NP/N) 向右接 box (N)，得 NP', 'lift (VP/NP) 向右接这个 NP，得 VP'], a: '先得 NP，再得 VP' },
        { pts: 4, q: '正确树有 5 个括号，系统树有 5 个，匹配 3 个。求括号查准率和查全率。', en: 'The gold tree has 5 brackets, the system tree 5, and 3 match. Give labelled precision and recall.',
          s: ['查准 = 匹配 ÷ 系统括号数', '查全 = 匹配 ÷ 正确括号数'], a: '都是 0.6' }
      ]
    },
    {
      t: '依存分析', te: 'Dependency parsing', ch: [8],
      d: R`句子 Ben opens the door。依存弧：opens → Ben（主语），door → the（限定），opens → door（宾语），ROOT → opens。`,
      den: R`Sentence: Ben opens the door. Arcs: opens → Ben (subject), door → the (determiner), opens → door (object), ROOT → opens.`,
      parts: [
        { pts: 6, q: '写出移进归约的动作序列（SH 移进，LA 左弧，RA 右弧）。', en: 'Give the arc-standard action sequence (SH, LA, RA).',
          s: ['SH Ben，SH opens，LA（opens → Ben）', 'SH the，SH door，LA（door → the）', 'RA（opens → door），RA（ROOT → opens）'], a: 'SH SH LA SH SH LA RA RA' },
        { pts: 4, q: '某系统把 the 的支配词指错了；其余支配词都对，但 door 的关系名标错。求 UAS 和 LAS。', en: 'A system attaches the to a wrong head; all other heads are right, but the label of door is wrong. Give UAS and LAS.',
          s: ['4 个词里支配词对 3 个', '支配词和关系名都对的只剩 Ben、opens 两个'], a: 'UAS 0.75，LAS 0.5' }
      ]
    },
    {
      t: '词的意思', te: 'Word meaning', ch: [9, 10],
      parts: [
        { pts: 4, q: R`向量 \(\mathbf a=(2,1,2)\)，\(\mathbf b=(1,2,2)\)。求余弦相似度。`, en: R`Vectors a = (2,1,2) and b = (1,2,2). Compute the cosine similarity.`,
          s: ['点积 2+2+4 = 8', '两个长度都是 3'], a: '8/9≈0.889' },
        { pts: 4, q: '共 200 个词对，目标词占 50 对，邻居词占 20 对，两者一起 2 对。求 PMI（以 2 为底）和 PPMI。', en: 'Out of 200 pairs the target occurs in 50, the context word in 20, both together in 2. Compute PMI (base 2) and PPMI.',
          s: ['实际 2/200 = 0.01', '碰巧应有 0.25×0.1 = 0.025', 'log₂0.4'], a: 'PMI≈−1.32，PPMI = 0' },
        { pts: 6, q: 'bat 的两个义项。甲：a small animal that flies at night。乙：a wooden stick used to hit the ball。句子：he hit the ball with the bat。用简化 Lesk 选义项（先去掉 a、the、to、at、with 这些虚词，bat 本身不算）。', en: 'Two senses of bat. A: a small animal that flies at night. B: a wooden stick used to hit the ball. Sentence: he hit the ball with the bat. Choose with simplified Lesk (drop a, the, to, at, with; ignore bat itself).',
          s: ['句子实词：he、hit、ball', '甲重合 0 个', '乙重合 hit、ball 2 个'], a: '义项乙（球棒）' }
      ]
    },
    {
      t: '注意力与采样温度', te: 'Attention and sampling temperature', ch: [11, 15],
      parts: [
        { pts: 6, q: R`查询 \(\mathbf q=(1,1)\)，键 \((1,0),(1,1),(0,0)\)，值依次是 1、2、3。不缩放。求权重和输出（\(e\approx2.718,\ e^2\approx7.389\)）。`, en: R`Query (1,1), keys (1,0), (1,1), (0,0), values 1, 2, 3, no scaling. Give the weights and the output (e ≈ 2.718, e² ≈ 7.389).`,
          s: ['分数 1、2、0', '指数后 2.718、7.389、1，和 11.107', '权重 0.245、0.665、0.090', '0.245×1 + 0.665×2 + 0.090×3'], a: '权重 (0.245, 0.665, 0.090)，输出约 1.85' },
        { pts: 4, q: R`两个词的分数 \((\ln16,\ 0)\)。温度 \(T=4\) 时第一个词的概率是多少？`, en: R`Two words have scores (ln 16, 0). What is the probability of the first at temperature T = 4?`,
          s: [R`除以 4 后指数是 \(16^{1/4}=2\) 和 1`], a: '2/3' }
      ]
    },
    {
      t: '角色、指代与翻译评分', te: 'Roles, coreference and translation scoring', ch: [12, 13, 14],
      parts: [
        { pts: 4, q: '给 The box was moved by the robot with its gripper（箱子被机器人用夹爪挪动了）里的 the box、the robot、its gripper 标语义角色。', en: 'In The box was moved by the robot with its gripper, give the semantic roles of the box, the robot and its gripper.',
          s: ['被动句：语法主语是承受动作者', 'by 引出做动作者，with 引出工具'], a: '受事、施事、工具' },
        { pts: 5, q: '标准指代链 {1,2,3,4}、{5}；系统 {1,2}、{3,4,5}。求 B³ 查准率和查全率。', en: 'Gold chains {1,2,3,4}, {5}; system {1,2}, {3,4,5}. Compute B³ precision and recall.',
          s: ['查准：提及 1、2 为 1；3、4 为 2/3；5 为 1/3', '查全：提及 1–4 各 2/4；5 为 1'], a: 'P = 11/15≈0.733，R = 0.6' },
        { pts: 5, q: '参考译文 put the cup on the table，候选 the the the cup table。求裁剪后的 1 元精度、长度惩罚和 BLEU-1。', en: 'Reference: put the cup on the table. Candidate: the the the cup table. Give clipped unigram precision, brevity penalty and BLEU-1.',
          s: ['the 在参考里 2 次，只算 2 个；cup、table 各算 1 个：4/5', R`\(c=5,\ r=6\)：\(BP=e^{1-6/5}=e^{-0.2}\approx0.819\)`], a: '0.8、0.819、约 0.655' }
      ]
    }
  ]
});
})();
