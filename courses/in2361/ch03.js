/* IN2361 第 3 章：情感分析。词袋 → 朴素贝叶斯 → 逻辑回归 → 评分 */
(function () {
  const { fmt, range, seg, sigmoid, clamp } = LA, L = LIB_in2361, chip = L.chip;
  const VIEW = { x: [0, 12], y: [0, 9] };
  /* 5 条自己写的"对机器人的评价" */
  const TRAIN = [['pos', 'great fast robot'], ['pos', 'helpful robot'], ['pos', 'great job'], ['neg', 'slow robot'], ['neg', 'clumsy and slow']];
  const CNT = { pos: {}, neg: {} }, TOT = { pos: 0, neg: 0 }, DOC = { pos: 0, neg: 0 };
  TRAIN.forEach(([c, s]) => { DOC[c]++; L.words(s).forEach(w => { CNT[c][w] = (CNT[c][w] || 0) + 1; TOT[c]++; }); });
  const VOCAB = [...new Set(TRAIN.flatMap(([, s]) => L.words(s)))];
  const V = VOCAB.length;
  const pw = (w, c) => ((CNT[c][w] || 0) + 1) / (TOT[c] + V);
  const score = (s, c) => L.words(s).filter(w => VOCAB.includes(w)).reduce((p, w) => p * pw(w, c), DOC[c] / TRAIN.length);
  const NAME = { pos: '正面', neg: '负面' }, COL = { pos: 'green', neg: 'red' };
  const neg = s => { let on = false; return s.match(/[A-Za-z']+|[.,!?]/g).map(t => { if (/[.,!?]/.test(t)) { on = false; return t; } const out = on ? 'NOT_' + t : t; if (/^(not|no|never)$/i.test(t) || /n't$/i.test(t)) on = true; return out; }); };
  const W0 = [1, -2], XS = { 'great but slow': [1, 1], 'great and fast': [2, 0], 'slow and clumsy': [0, 2] };
  const prf = (tp, fp, fn) => { const p = tp + fp ? tp / (tp + fp) : 0, r = tp + fn ? tp / (tp + fn) : 0; return [p, r, p + r ? 2 * p * r / (p + r) : 0]; };
  const bag = (g, words, y, o = {}) => L.row(g, words.map(w => [w, o.c ? o.c(w) : null]), 6, y, { h: 1, fs: o.fs || 17 });

  RCI.chapter(3, {
    title: '情感分析', en: 'Sentiment Analysis',
    intro: {
      need: '第 2 章的条件概率、对数和加一平滑。IN2064 第 6 章讲过朴素贝叶斯和逻辑回归的原理；这里从头讲一遍，并用在文字上。学完本章，机器人能从一句评价判断主人是满意还是在抱怨。',
      goals: ['说清词袋表示丢掉了什么', '手算朴素贝叶斯给一句话分类', '处理 not 这类否定', '对逻辑回归做一步更新', '由混淆矩阵算查准率、查全率、F1、宏平均和微平均']
    },
    steps: [
      {
        sec: 'A 词袋', title: '从一句话到一个类别',
        why: ['主人说完一句评价，机器人要决定下次照旧还是改进。', '情感分析是最常见的文本分类任务。', '日常：邮箱判断垃圾邮件｜工业现场：把维修工单自动分成几类'],
        q: '机器人怎样判断一句评价是夸还是抱怨？',
        body: '输入一段文字，输出一个类别，叫<b>文本分类</b>（text classification）。类别是"正面 / 负面"时就叫<b>情感分析</b>（sentiment analysis）。<br>做法是<b>监督学习</b>：先收集一批人工标好类别的句子，让程序从中找规律，再给新句子打类别。画面是我们自己写的 5 条评价（robot 是机器人，clumsy 是笨手笨脚），一共只有 12 个词，结论只对它成立。拖动看每一条。',
        bodyS: '新来的实习生看几十条客户评价学会分辨：有 great、helpful 的多半在夸，有 slow、clumsy 的多半在抱怨。<br>画面里绿框是夸，红框是怨。',
        one: '情感分析：给一段文字贴正面或负面的类别。', next: '句子要先变成什么，程序才好算？',
        ex: { q: '按画面里的 5 条评价，正面几条、负面几条？', s: ['数绿框：3 条', '数红框：2 条'], a: '正面 3，负面 2' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'i', label: '看第几条', min: 1, max: 5, step: 1, val: 1 }],
        draw(g, s) {
          g.text(6, 8.4, '5 条人工标好的评价', { bold: 1 });
          TRAIN.forEach(([c, t], i) => { chip(g, 1.2, 6.8 - i * 1.3, 7.4, t, { c: COL[c], h: 1.05, fs: 18, lw: i === s.i - 1 ? 4 : 1.5 }); chip(g, 8.9, 6.8 - i * 1.3, 2, NAME[c], { c: COL[c], h: 1.05 }); });
        },
        info: s => `第 ${s.i} 条：<b>${TRAIN[s.i - 1][1]}</b> → ${NAME[TRAIN[s.i - 1][0]]}`
      },
      {
        sec: 'A 词袋', title: '把句子倒进袋子里',
        why: ['程序只能处理数字，句子要变成数字。', '最省事的办法是只数每个词出现几次。', '日常：看超市小票只看买了什么，不看结账顺序｜工业现场：按零件出现次数描述一批订单'],
        q: '句子怎样变成一串数字？',
        body: '<b>词袋</b>（bag of words）：忽略词序，只记每个词出现几次。把词表里每个词的次数排成一列，就是一个向量（一串数）。<br>代价很明显：good not bad 和 bad not good 装进袋子完全一样。切换两句看看。',
        bodyS: '一句话倒进袋子里摇一摇，拿出来只知道里面有几个"好"、几个"坏"，顺序全忘了。<br>切换前两句，下面那行次数一样，说明袋子分不出这两句。',
        one: '词袋只数次数，丢掉顺序。', next: '有了次数，怎样算"像正面"还是"像负面"？',
        ex: { q: '词表是 [bad, good, very]，句子 very very good 的词袋向量？', s: ['bad 0 次，good 1 次，very 2 次'], a: '(0, 1, 2)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [['good not bad', 'good not bad'], ['bad not good', 'bad not good'], ['very good', 'very good']], val: 'good not bad' }],
        draw(g, s) {
          const vocab = ['bad', 'good', 'not', 'very'], w = L.words(s.s);
          g.text(6, 8.3, '句子', { bold: 1, c: 'mut' }); bag(g, w, 6.8);
          g.arrow(6, 6.3, 6, 5.3, { c: 'mut' }); g.text(6, 4.7, '按词表数次数', { c: 'mut' });
          L.row(g, vocab.map(x => [x, null]), 6, 3.1, { h: .9, min: 1.8, gap: .25 });
          L.row(g, vocab.map(x => [String(w.filter(y => y === x).length), 'blue']), 6, 1.9, { h: 1, min: 1.8, gap: .25, fs: 20 });
        },
        info: s => `向量 (${['bad', 'good', 'not', 'very'].map(x => L.words(s.s).filter(y => y === x).length).join(', ')})`
      },
      {
        sec: 'B 朴素贝叶斯', title: '两个分数比大小',
        why: ['要在两个类别里选一个。', '贝叶斯公式把"给定句子求类别"换成"给定类别求词"。', '日常：看到打伞的人，推断是不是在下雨｜工业现场：看到故障现象反推故障原因'],
        q: '知道了句子里的词，怎么倒推它属于哪一类？',
        body: '要求的是 \\(P(\\text{类}\\mid\\text{句})\\)，直接数数不行（同样的句子几乎不重复）。<b>贝叶斯公式</b>把它翻过来：\\[P(c\\mid d)\\propto P(c)\\,P(d\\mid c)\\]\\(c\\) 是类别，\\(d\\) 是句子，\\(\\propto\\) 读作"正比于"（分母两类一样，省去）。\\(P(c)\\) 叫<b>先验</b>（prior）：没看内容时这类有多常见。\\(P(d\\mid c)\\) 叫<b>似然</b>（likelihood）。取两个分数大的那类。拖动正面条数看先验。',
        bodyS: '还没读评价，你就知道多数评价是夸的，这是"先验"。读到里面有 slow，偏向又拉回来，这是"似然"。两个乘起来比大小。',
        one: '类别分数 = 先验 × 似然，取最大。', next: '整句的似然怎么算？逐字组合几乎没见过。',
        ex: { q: '8 条评价里 6 条正面。先验 \\(P(\\text{正})\\) 和 \\(P(\\text{负})\\)？', s: ['6/8 和 2/8'], a: '3/4 和 1/4' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '5 条里正面几条', min: 1, max: 4, step: 1, val: 3 }],
        draw(g, s) {
          range(5, i => chip(g, 1.4 + i * 1.9, 6.3, 1.6, i < s.n ? '正' : '负', { c: i < s.n ? 'green' : 'red', h: 1.3, fs: 20 }));
          g.text(6, 5, '先验 = 这一类的条数 ÷ 总条数', { bold: 1, fs: 15, max: 11.4 * g.ux });
          chip(g, 1.4, 2.5, 4.2, `P(正) = ${s.n}/5`, { c: 'green', h: 1.4, fs: 20 }); chip(g, 6.4, 2.5, 4.2, `P(负) = ${5 - s.n}/5`, { c: 'red', h: 1.4, fs: 20 });
        },
        info: s => `两个先验加起来 = 1：${s.n}/5 + ${5 - s.n}/5`
      },
      {
        sec: 'B 朴素贝叶斯', title: '假装每个词互不相干',
        why: ['整句几乎没见过，只能拆成单个词估。', '这一步是考试手算的底表。', '日常：分别看每样原料贵不贵，乘起来估整道菜｜工业现场：各零件独立故障时良率相乘'],
        q: '一整句的似然怎么从单词拼出来？',
        body: '<b>朴素贝叶斯</b>（naive Bayes）假设：给定类别后，词和词互相独立。于是 \\[P(d\\mid c)=\\prod_i P(w_i\\mid c)\\] 每个词的概率在这一类的词里数，加一平滑：\\[P(w\\mid c)=\\frac{C(w,c)+1}{N_c+|V|}\\]\\(N_c\\) 是这一类总词数（正面 7，负面 5），\\(|V|=8\\) 是词表大小。假设并不成立，但只比大小时常常够用。切换两类看词表。',
        bodyS: '认为每个词自顾自地出现，不互相影响，虽然不真，却让算术变得很简单。画面是两类各自的"词频账本"，每一项先加了一。',
        one: '朴素假设：给定类别，词互相独立。', next: '两本账有了，给一句新评价打分吧。',
        ex: { q: '一类里总词数 \\(N_c=10\\)，词表 \\(|V|=6\\)，某词出现 3 次。加一后的概率？', s: ['\\((3+1)/(10+6)\\)'], a: '1/4' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'c', label: '看哪一类', opts: [['pos', '正面'], ['neg', '负面']], val: 'pos' }],
        draw(g, s) {
          g.text(6, 8.4, `${NAME[s.c]}类：总词数 ${TOT[s.c]}，分母 ${TOT[s.c]}+${V}=${TOT[s.c] + V}`, { bold: 1, c: COL[s.c], max: 11.4 * g.ux });
          L.hbars(g, .8, 7.6, VOCAB.map(w => [w, pw(w, s.c), `${(CNT[s.c][w] || 0) + 1}/${TOT[s.c] + V}`, COL[s.c]]), { max: .25, bw: 7, lw: 2.4, lh: .9 });
        },
        info: s => `词表 ${V} 个词，加一后这一类概率总和 = ${fmt(VOCAB.reduce((a, w) => a + pw(w, s.c), 0), 2)}`
      },
      {
        sec: 'B 朴素贝叶斯', title: '给一句评价打分',
        g: { q: '训练里 robot 在正面出现 2 次、负面 1 次，slow 只在负面出现 2 次。句子 slow robot（慢机器人）会判成哪类？', o: ['负面，slow 在负面里强得多', '正面，robot 在正面里更多', '两类打平，看先验'], a: 0, why: '负面分数约 0.014，正面约 0.008。slow 带来的差距盖过了 robot 和先验。' },
        why: ['把前面的数拼起来就能判类。', '考试常直接考这一步。', '日常：评分时多个线索一起乘｜工业现场：按症状给故障候选排序'],
        q: '怎样给一句新评价分类？',
        body: '每一类算：先验 × 各词概率。测试时词表外的词直接忽略。\\[\\text{分}(c)=P(c)\\prod_i P(w_i\\mid c)\\]长句子要改用对数相加（第 2 章）。对 slow robot：正面 \\(\\tfrac35\\cdot\\tfrac1{15}\\cdot\\tfrac3{15}=0.008\\)，负面 \\(\\tfrac25\\cdot\\tfrac3{13}\\cdot\\tfrac2{13}\\approx0.0142\\)。切换句子。<br>选 clumsy job 会判成正面：clumsy 只在负面见过、job 只在正面见过，是先验 3/5 占了上风。数据太少，就会这样判错。',
        bodyS: '两个裁判各打一个总分：先看自己这类有多常见，再把每个词在自己这类里的比例乘进去。分高的赢。',
        one: '两类分数分别连乘，选大的。', next: '要是句子里有个 not，会不会全反了？',
        ex: { q: '按画面的账本，great job 两类分数？判哪类？', s: ['正面：\\(\\frac35\\times\\frac3{15}\\times\\frac2{15}=0.016\\)', '负面：great、job 都没见过，\\(\\frac25\\times\\frac1{13}\\times\\frac1{13}\\approx0.0024\\)', '取大'], a: '正面' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [['slow robot', 'slow robot'], ['great robot', 'great robot'], ['clumsy job', 'clumsy job']], val: 'slow robot' }],
        draw(g, s) {
          const w = L.words(s.s);
          bag(g, w, 7.2);
          if (s.locked) { g.text(6, 4, '判成哪类？', { bold: 1, fs: 22 }); return; }
          const P = score(s.s, 'pos'), N = score(s.s, 'neg');
          [['pos', P, 5], ['neg', N, 3]].forEach(([c, v, y]) => { const parts = `${DOC[c]}/5 × ${w.map(x => `${(CNT[c][x] || 0) + 1}/${TOT[c] + V}`).join(' × ')}`; g.text(.5, y + 1, NAME[c], { bold: 1, c: COL[c], align: 'left' }); g.text(6, y + .2, parts, { fs: 16, max: 11.4 * g.ux }); g.text(11.5, y + 1, `= ${fmt(v, 4)}`, { bold: 1, align: 'right', fs: 18, c: (c === 'pos') === (P > N) ? COL[c] : 'mut' }); });
          g.text(6, 1.2, `判为 ${P > N ? '正面' : '负面'}`, { bold: 1, fs: 24, c: P > N ? 'green' : 'red' });
        },
        info: s => `正面 ${fmt(score(s.s, 'pos'), 4)}　负面 ${fmt(score(s.s, 'neg'), 4)}`
      },
      {
        sec: 'B 朴素贝叶斯', title: '"不"字把意思反过来',
        g: { q: '朴素贝叶斯只会一个个数词。评价 it is not helpful（它并不帮忙），和 helpful 相比会怎样？', o: ['程序看到 helpful 就往正面算', '程序看到 not 就自动取反分数', '程序发现前后矛盾就不作判断'], a: 0, why: '词袋里的 helpful 还是那个 helpful，not 只是另一个独立的词，不会改变它。' },
        why: ['否定能把一句话的意思整个反过来。', '程序得有办法应付这种句子。', '日常："不难吃"和"难吃"正好相反｜工业现场：日志里 no error 和 error 要分开'],
        q: '怎样让词袋认出否定？',
        body: '常用的技巧：遇到否定词（not、no、never、n\'t）之后，把后面每个词前面加上记号 <b>NOT_</b>，直到标点为止。于是 helpful 和 NOT_helpful 是两个不同的词，各自数自己的次数。规则简单，"不是不好"这类双重否定和讽刺它仍然处理不了。开关看效果。',
        bodyS: '给被"不"罩住的词贴一张"反"标签。标签一直贴到逗号或句号为止，之后的词不受影响。',
        one: '否定之后到标点为止，给词加 NOT_。', next: '朴素贝叶斯只能数数。能不能让权重自己学？',
        ex: { q: '按这个规则改写：never fast, but great', s: ['never 之后的词到逗号前加 NOT_：fast → NOT_fast', '逗号之后不加'], a: 'never NOT_fast , but great' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [['it is not helpful at all', '一句'], ["don't move, great job", '带逗号']], val: 'it is not helpful at all' }, { type: 'chips', k: 'r', label: '否定规则', opts: [[0, '关'], [1, '开']], val: 1 }],
        draw(g, s) {
          g.text(6, 8.2, '原句', { c: 'mut', bold: 1 }); g.text(6, 7.2, s.s, { bold: 1, fs: 18, max: 11 * g.ux });
          if (s.locked) { g.text(6, 4, '词袋会看到什么？', { bold: 1, fs: 20 }); return; }
          const t = s.r ? neg(s.s) : s.s.match(/[A-Za-z']+|[.,!?]/g);
          L.flow2(g, t.map(w => [w, w.startsWith('NOT_') ? 'gold' : null]), 6, 5, { max: 11.4 });
        },
        info: s => `带 NOT_ 的词：${neg(s.s).filter(w => w.startsWith('NOT_')).length} 个`
      },
      {
        sec: 'C 逻辑回归', title: '给每个线索配权重',
        why: ['不同线索的分量不一样。', '逻辑回归直接从数据里学权重，不假设词互不相干。', '日常：打分时"服务"和"价格"权重不同｜工业现场：多项指标加权得到风险分'],
        q: '怎样把几个线索合成一个概率？',
        body: '<b>特征</b>是描述句子的数，这里取 \\(x_1\\)=夸词个数、\\(x_2\\)=怨词个数。<b>逻辑回归</b>（logistic regression）先算总分 \\(z=w_1x_1+w_2x_2+b\\)（\\(w\\) 是权重，\\(b\\) 是偏置），再用 <b>sigmoid</b> 压到 0–1 之间：\\[P(\\text{正}\\mid x)=\\sigma(z)=\\frac1{1+e^{-z}}\\]常用值：\\(\\sigma(0)=0.5\\)，\\(\\sigma(1)\\approx0.73\\)，\\(\\sigma(-1)\\approx0.27\\)，\\(\\sigma(2)\\approx0.88\\)。拖权重。',
        bodyS: '每个线索有一个分量，加起来得一个总分；总分再挤进 0 到 1 的"正面可能性"里。总分为 0 就是五五开。',
        one: '逻辑回归：加权求和再过 sigmoid。', next: '权重是怎么学出来的？',
        hard: '和朴素贝叶斯比：朴素贝叶斯把两个意思重复的词当两份独立证据，逻辑回归会把权重分摊开，不重复计。数据少时朴素贝叶斯常更稳，数据多时逻辑回归常更好（IN2064 第 6 章）。',
        ex: { q: '\\(w=(1,-2),\\ b=0\\)。句子 great but slow 有 \\(x=(1,1)\\)。求 \\(P(\\text{正})\\)。', s: ['\\(z=1\\times1-2\\times1=-1\\)', '\\(\\sigma(-1)\\approx0.27\\)'], a: '约 0.27，判负面' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'w1', label: '夸词权重 w₁', min: -3, max: 3, step: .5, val: 1 }, { k: 'w2', label: '怨词权重 w₂', min: -3, max: 3, step: .5, val: -2 }],
        draw(g, s) {
          const x = XS['great but slow'], z = s.w1 * x[0] + s.w2 * x[1], p = sigmoid(z);
          g.text(6, 8.4, 'great but slow：夸词 1 个，怨词 1 个', { bold: 1, fs: 15, max: 11.4 * g.ux });
          g.text(6, 7.3, `z = ${fmt(s.w1, 1)}×1 + (${fmt(s.w2, 1)})×1 = ${fmt(z, 1)}`, { bold: 1, fs: 18 });
          const q = g.panel(0, .3, 1, 1, { x: [-6, 6], y: [0, 1.1], pad: { l: 36, r: 16, t: 14, b: 28 } });
          q.axes({ at: [0, 0], xt: [-4, -2, 2, 4], yt: [.5, 1], xl: 'z' }); q.plot(sigmoid, -6, 6, { c: 'blue', w: 3 }); q.dot(clamp(z, -6, 6), p, { c: 'gold', r: 8 }); q.line(clamp(z, -6, 6), 0, clamp(z, -6, 6), p, { c: 'gold', dash: true });
          q.text(-4, .9, `P(正) = ${fmt(p, 2)}`, { bold: 1, fs: 18, c: 'gold' });
        },
        info: s => { const z = s.w1 + s.w2; return `z = ${fmt(z, 1)}，σ(z) = <b>${fmt(sigmoid(z), 2)}</b>`; }
      },
      {
        sec: 'C 逻辑回归', title: '错了就朝正确方向挪一点',
        why: ['权重没人告诉，只能从带标签的例子里调。', '考试常让做一步更新。', '日常：投篮偏左就往右调一点｜工业现场：控制参数按误差一点点调'],
        q: '一个例子判错了，权重怎么改？',
        body: '设正确类别 \\(y\\)（正面记 1，负面记 0），模型给出 \\(p=\\sigma(z)\\)。更新规则：\\[w_i\\leftarrow w_i-\\eta\\,(p-y)\\,x_i\\]\\(\\eta\\) 是<b>学习率</b>，控制步子大小。\\((p-y)x_i\\) 是损失（错得有多厉害的分数，叫交叉熵）对 \\(w_i\\) 的<b>梯度</b>（往哪边加会让错变大）。判得越错，改得越多；特征为 0 的权重不动。按按钮一次走一步。',
        bodyS: '射偏了就往反方向挪一点。偏得越远挪得越多；没参与这次射击的部件不用动。',
        one: '更新量 = 学习率 ×（预测 − 正确）× 特征。', next: '训练好了，怎么评价它好不好？',
        ex: { q: '\\(w=(1,-2),\\ b=0,\\ x=(1,1),\\ y=1,\\ \\eta=1\\)。走一步后 \\(w_1,w_2\\)？', s: ['\\(p=\\sigma(-1)\\approx0.27\\)，\\(p-y=-0.73\\)', '\\(w_1=1+0.73=1.73\\)', '\\(w_2=-2+0.73=-1.27\\)'], a: '(1.73, −1.27)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '走一步', on(s) { s.k = Math.min(6, s.k + 1); } }, { type: 'button', label: '重来', on(s) { s.k = 0; } }],
        init(s) { s.k = 1; },
        draw(g, s) {
          const H = [[1, -2]]; for (let i = 0; i < s.k; i++) { const [a, b] = H[i], p = sigmoid(a + b); H.push([a - (p - 1), b - (p - 1)]); }
          const [a, b] = H[s.k], p = sigmoid(a + b);
          g.text(6, 8.4, `目标：great but slow 应判正面（主人其实满意）`, { bold: 1, fs: 14, max: 11.4 * g.ux });
          chip(g, .6, 6.1, 5, `w₁ = ${fmt(a, 2)}`, { c: 'green', h: 1.2, fs: 20 }); chip(g, 6.4, 6.1, 5, `w₂ = ${fmt(b, 2)}`, { c: 'red', h: 1.2, fs: 20 });
          g.text(6, 4.9, `走了 ${s.k} 步`, { c: 'mut', bold: 1 });
          g.rect(1, 2.8, 10, 1, { c: 'line' }); g.rect(1, 2.8, 10 * p, 1, { fill: 'gold', fa: .7, c: null }); g.line(6, 2.5, 6, 4.1, { c: 'ink', dash: true });
          g.text(6, 1.8, `P(正) = ${fmt(p, 3)}`, { bold: 1, fs: 20 }); g.text(6, .9, '虚线是 0.5：过线才判正面', { c: 'mut' });
        },
        info: s => { let a = 1, b = -2; for (let i = 0; i < s.k; i++) { const p = sigmoid(a + b); a -= p - 1; b -= p - 1; } return `当前 p = ${fmt(sigmoid(a + b), 3)}，误差 p − y = ${fmt(sigmoid(a + b) - 1, 3)}`; }
      },
      {
        sec: 'D 评分', title: '只看准确率够不够',
        g: { q: '100 条评价里只有 10 条抱怨。一个程序不管什么都说"没抱怨"，它的准确率是多少、能不能用？', o: ['90%，能用，绝大多数都判对了', '90%，不能用，一条抱怨也没抓到', '10%，不能用，抱怨几乎全判错'], a: 1, why: '对了 90 条非抱怨，准确率 90%。可要找的抱怨一条没抓到，对目标毫无用处。' },
        why: ['要知道程序有没有抓住想抓的那一类。', '要抓的那一类很少时，打分容易让人误会。', '日常：一百封邮件里只有几封是垃圾邮件｜工业现场：上千个零件里只有几个是坏的'],
        q: '准确率能说明全部问题吗？还该看什么？',
        body: '把"抱怨"当目标类。四种结果：TP（抓对）、FP（误抓）、FN（漏掉）、TN（正确放过）。<b>准确率</b> = (TP+TN)/全部。<br><b>查准率</b>（precision）\\(P=\\frac{TP}{TP+FP}\\)：抓出来的有多少是真的。<br><b>查全率</b>（recall）\\(R=\\frac{TP}{TP+FN}\\)：真的里抓出了多少。这张表叫<b>混淆矩阵</b>（confusion matrix）。拖 TP 和 FP。',
        bodyS: '钓鱼：查准率问"网里有多少是鱼，多少是垃圾"；查全率问"湖里的鱼抓上来多少"。撒大网查全高、查准低。',
        one: '查准看抓得对不对，查全看漏没漏。', next: '两个数一个高一个低时，怎么给一个总分？',
        ex: { q: 'TP=6，FP=2，FN=4。求查准率和查全率。', s: ['\\(P=6/(6+2)\\)', '\\(R=6/(6+4)\\)'], a: '0.75 和 0.6' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'tp', label: 'TP（抓对）', min: 0, max: 10, step: 1, val: 6 }, { k: 'fp', label: 'FP（误抓）', min: 0, max: 20, step: 1, val: 4 }],
        draw(g, s) {
          const tp = s.tp, fp = s.fp, fn = 10 - tp, tn = 90 - fp, [p, r] = prf(tp, fp, fn);
          if (s.locked) { chip(g, 1.2, 5, 3.2, '抱怨 10 条', { c: 'red', h: 1.4, fs: 18 }); chip(g, 5, 5, 6, '没抱怨 90 条', { c: 'green', h: 1.4, fs: 18 }); g.text(6, 2.8, '程序：全部判"没抱怨"', { bold: 1, fs: 18 }); return; }
          g.text(5.2, 8.2, '判成抱怨', { bold: 1, c: 'mut' }); g.text(8.7, 8.2, '判成没抱怨', { bold: 1, c: 'mut' });
          g.text(1.7, 6.3, '真有抱怨\n(10 条)', { bold: 1, fs: 13 }); g.text(1.7, 4.5, '没抱怨\n(90 条)', { bold: 1, fs: 13 });
          [[0, 0, `TP ${tp}`, 'green'], [1, 0, `FN ${fn}`, 'red'], [0, 1, `FP ${fp}`, 'red'], [1, 1, `TN ${tn}`, 'green']].forEach(([i, j, t, c]) => chip(g, 3.5 + i * 3.5, 5.6 - j * 1.8, 3.3, t, { c, h: 1.6, fs: 20 }));
          g.text(6, 2.2, `准确率 ${tp + tn}/100　查准率 ${tp + fp ? fmt(p, 2) : '—'}　查全率 ${fmt(r, 2)}`, { bold: 1, fs: 16, max: 11.4 * g.ux });
        },
        info: s => { const [p, r] = prf(s.tp, s.fp, 10 - s.tp); return `查准率 ${s.tp + s.fp ? fmt(p, 2) : '—'}，查全率 ${fmt(r, 2)}`; }
      },
      {
        sec: 'D 评分', title: '用一个数兼顾两头',
        why: ['查准和查全常常此消彼长。', '需要一个两头都差就低的总分。', '日常：考试两科都要过，偏科拉低总评｜工业现场：漏检率和误报率一起看'],
        q: '两个指标怎样合成一个？',
        body: '<b>F1</b> 是查准率和查全率的调和平均：\\[F_1=\\frac{2PR}{P+R}\\]调和平均偏向较小的那个：只要有一个接近 0，F1 就接近 0；两个都高才高。普通的平均数会被高的那个抬上去。拖两个数看差别。',
        bodyS: '两条腿走路，短的那条决定走得多快。F1 不让一条腿特别长弥补另一条特别短。',
        one: 'F1 = 2PR/(P+R)，偏向较小值。', next: '有好几个类别时，总分怎么算？',
        ex: { q: '\\(P=1,\\ R=0.5\\)。F1？普通平均呢？', s: ['\\(2\\times1\\times0.5/1.5\\)', '普通平均 0.75'], a: '2/3，比普通平均 0.75 低' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'p', label: '查准率 P', min: 0, max: 1, step: .05, val: .9 }, { k: 'r', label: '查全率 R', min: 0, max: 1, step: .05, val: .1 }],
        draw(g, s) {
          const f = s.p + s.r ? 2 * s.p * s.r / (s.p + s.r) : 0;
          L.hbars(g, .8, 7.4, [['P', s.p, fmt(s.p, 2), 'blue'], ['R', s.r, fmt(s.r, 2), 'blue'], ['普通平均', (s.p + s.r) / 2, fmt((s.p + s.r) / 2, 2), 'gray'], ['F1', f, fmt(f, 2), 'gold']], { max: 1, bw: 6.5, lw: 2.9, lh: 1.7 });
        },
        info: s => `F1 = ${fmt(s.p + s.r ? 2 * s.p * s.r / (s.p + s.r) : 0, 2)}`
      },
      {
        sec: 'D 评分', title: '多个类别怎么取平均',
        why: ['类别多时，每类都有自己的 P、R、F1。', '考试会让区分两种平均法。', '日常：小班和大班一起算平均分，算法不同结果不同｜工业现场：常见故障和稀有故障的检测率分开看'],
        q: '多类任务的总分怎样算？',
        body: '<b>宏平均</b>（macro）：先给每类算出指标，再取普通平均。稀有类和常见类一样重。<br><b>微平均</b>（micro）：先把所有类的 TP、FP、FN 加起来，再算一次指标。常见类占主导。画面两类查准率：抱怨类 0.5（TP 10，FP 10），其他类 0.9（TP 90，FP 10）。切换两种算法。',
        bodyS: '班级平均分：宏平均是"每个班一票"，微平均是"每个学生一票"。大班成绩好时，微平均会被它抬高。',
        one: '宏平均按类平权，微平均按数量平权。', next: '能看出好坏了。下一步：每个词在句子里是什么词性？',
        ex: { q: '两类查准率：类甲 TP=1、FP=1；类乙 TP=19、FP=1。宏平均和微平均？', s: ['单类：0.5 和 0.95', '宏：(0.5+0.95)/2 = 0.725', '微：20/22 ≈ 0.909'], a: '0.725 和 0.909' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '算法', opts: [[0, '宏平均'], [1, '微平均']], val: 0 }],
        draw(g, s) {
          chip(g, .5, 6.2, 5.2, '抱怨类 P = 10/20', { c: 'red', h: 1.4, fs: 18 }); chip(g, 6.3, 6.2, 5.2, '其他类 P = 90/100', { c: 'green', h: 1.4, fs: 18 });
          g.arrow(6, 5.7, 6, 4.4, { c: 'mut' });
          g.text(6, 3.4, s.m ? '(10 + 90) / (20 + 100)' : '(0.50 + 0.90) / 2', { bold: 1, fs: 20, max: 11 * g.ux });
          g.text(6, 1.9, `= ${fmt(s.m ? 100 / 120 : .7, 3)}`, { bold: 1, fs: 28, c: 'gold' });
        },
        info: s => s.m ? '微平均：把计数相加后只算一次' : '宏平均：每类先算，再平均'
      }
    ],
    quiz: [
      { q: '词袋表示丢掉了什么信息？', o: ['词和词之间的先后顺序', '每个词出现了多少次', '这段文字里用过哪些词', '句子所属的语言是哪一种'], a: 0, e: '词袋记下出现过的词和次数，只是不记顺序。' },
      { q: '朴素贝叶斯里的"朴素"指什么假设？', o: ['两个类别的先验概率一样大', '给定类别后各个词相互独立', '每个词在两类里的概率相同', '训练数据里没有重复的词句'], a: 1, e: '它让整句的似然可以写成各词概率的乘积。' },
      { q: '否定处理中，NOT_ 记号加到哪里为止？', o: ['整段文字结束的位置为止', '只加在紧跟着的一个词上', '遇到下一个标点符号为止', '遇到下一个否定词为止'], a: 2, e: '规则是从否定词之后一直加到标点。只加一个词会漏掉后面被否定的部分。' },
      { q: '抱怨只占很小比例时，只看准确率的问题是什么？', o: ['数值一定会比查全率低很多', '需要事先知道词表有多大才能算', '全部判为常见类也能得到高分', '它和查准率计算出来完全相同'], a: 2, e: '准确率会被大量正确的非抱怨样本抬高，看不出抱怨有没有抓到。' },
      { q: '宏平均和微平均相比，哪句话对？', o: ['宏平均让样本多的类别权重更大', '微平均让每个类别的权重相同', '两种平均对类别不平衡的结果相同', '宏平均让稀有类和常见类权重一样'], a: 3, e: '宏平均先逐类算指标再平均；微平均合并计数，常见类占主导。' },
      { q: '逻辑回归里，某个特征值为 0 时，对应权重在这次更新中会怎样？', o: ['按学习率固定减小一个小量', '保持不变，因为更新乘了特征值', '直接清零，因为它没有任何贡献', '按预测误差的大小直接翻一倍'], a: 1, e: '更新量是学习率乘误差乘特征值，特征为 0 就没有更新。' }
    ],
    drills: [
      {
        q: '训练：正面 "good fast"、"good service"（2 条）；负面 "bad slow"（1 条）。用加一平滑的朴素贝叶斯给 "good slow" 分类。', en: 'Training: positive "good fast", "good service"; negative "bad slow". Using naive Bayes with add-one smoothing, classify "good slow".',
        s: ['词表：good、fast、service、bad、slow，\\(|V|=5\\)；正面 4 个词，负面 2 个词', '先验：2/3 和 1/3', '正面：good \\((2+1)/(4+5)=1/3\\)，slow \\((0+1)/9=1/9\\)', '负面：good \\((0+1)/(2+5)=1/7\\)，slow \\((1+1)/7=2/7\\)', '正面分 \\(\\frac23\\cdot\\frac13\\cdot\\frac19=2/81\\approx0.0247\\)；负面分 \\(\\frac13\\cdot\\frac17\\cdot\\frac27=2/147\\approx0.0136\\)'], a: '正面'
      },
      {
        q: '逻辑回归 \\(w=(2,-1),\\ b=0\\)，句子特征 \\(x=(1,2)\\)，正确类别 \\(y=0\\)，学习率 0.5。求 \\(p\\) 和更新后的权重。', en: 'Logistic regression with w=(2,−1), b=0, features x=(1,2), true label y=0, learning rate 0.5. Compute p and the updated weights.',
        s: ['\\(z=2\\times1-1\\times2=0\\)，\\(p=\\sigma(0)=0.5\\)', '\\(p-y=0.5\\)', '\\(w_1=2-0.5\\times0.5\\times1=1.75\\)', '\\(w_2=-1-0.5\\times0.5\\times2=-1.5\\)'], a: 'p = 0.5，w = (1.75, −1.5)'
      },
      {
        q: '某分类器：抱怨类 TP=8，FP=2，FN=8。求查准率、查全率和 F1。', en: 'For the class "complaint": TP=8, FP=2, FN=8. Compute precision, recall and F1.',
        s: ['\\(P=8/10=0.8\\)', '\\(R=8/16=0.5\\)', '\\(F_1=2\\times0.8\\times0.5/1.3=0.8/1.3\\)'], a: 'P = 0.8，R = 0.5，F1 ≈ 0.615'
      }
    ],
    summary: [
      { t: '词袋', d: '只记词出现次数，丢掉顺序。' },
      { t: '朴素贝叶斯', d: '先验乘各词概率，加一平滑。', f: 'P(c)\\prod_i P(w_i\\mid c)' },
      { t: '否定', d: '否定词之后到标点为止加 NOT_。' },
      { t: '逻辑回归', d: '加权求和过 sigmoid，按误差更新。', f: 'w_i\\leftarrow w_i-\\eta(p-y)x_i' },
      { t: '评分', d: '查准、查全、F1；宏平均按类，微平均按量。', f: 'F_1=2PR/(P+R)' }
    ],
    read: [
      { b: 'jm', s: '第 4 章 Logistic Regression and Text Classification', t: '逻辑回归、分类任务和评价指标' },
      { b: 'jm', s: '附录 B Naive Bayes Classification', t: '朴素贝叶斯和情感分析' }
    ]
  });
})();
