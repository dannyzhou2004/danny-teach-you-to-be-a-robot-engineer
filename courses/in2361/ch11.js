/* IN2361 第 11 章：神经网络与预训练。猜下一个词 → 注意力 → 预训练与微调 */
(function () {
  const { fmt, range } = LA, L = LIB_in2361, chip = L.chip;
  const R = String.raw;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const softmax = z => { const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map(v => v / s); };
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  /* 注意力演示：3 个词，每个词的键和值是 2 维（手工设定） */
  const WORDS = ['red', 'cup', 'it'];
  const KEY = [[1, 0], [0, 2], [.5, .5]];
  const VAL = [[4, 0], [0, 4], [1, 1]];
  const attend = q => { const sc = KEY.map(k => dot(q, k) / Math.SQRT2), a = softmax(sc); return { sc, a, out: [0, 1].map(j => a.reduce((s, w, i) => s + w * VAL[i][j], 0)) }; };
  /* 同一个词 book 的两句话：用本句其他词混进它的向量（手工设定：[读书, 预订]） */
  const CTX = { read: [['read', [4, 0]], ['the', [0, 0]], ['book', [1, 1]]], reserve: [['book', [1, 1]], ['a', [0, 0]], ['table', [0, 4]]] };
  const mix = key => { const items = CTX[key], me = items.find(([w]) => w === 'book')[1], sc = items.map(([, v]) => dot(me, v) / Math.SQRT2), a = softmax(sc); return { items, a, out: [0, 1].map(j => a.reduce((s, w, i) => s + w * items[i][1][j], 0)) }; };
  const bars = (g, names, vals, x, y, o = {}) => L.hbars(g, x, y, names.map((n, i) => [n, vals[i], fmt(vals[i], 3), o.c ? o.c(i) : 'blue']), { max: 1, bw: o.bw || 6, lh: o.lh || 1.1, lw: o.lw || 2.2 });

  RCI.chapter(11, {
    title: '神经网络与预训练', en: 'Neural Networks and Pretraining',
    intro: {
      need: '第 2 章的下一个词预测、第 9 章的词向量。神经网络的训练细节在 IN2346 里讲，这里只讲语言上的用法。学完本章，机器人能按整句话决定一个词的意思。',
      goals: ['说清神经语言模型比计数好在哪', '手算一次注意力', '分清 BERT 和 GPT 各怎么预训练', '算遮词预测的损失', '解释为什么要微调']
    },
    steps: [
      {
        sec: 'A 猜下一个', title: '没见过的句子',
        why: ['第 2 章靠数次数，没见过的组合概率是 0 或靠平滑硬凑。', '语料再大，也装不下所有说法。', '日常：朋友换个说法，你照样听得懂｜工业现场：操作员下指令的措辞每次不一样'],
        q: '为什么改用神经网络猜下一个词？',
        g: { q: '训练里见过很多次 the cat is fed（猫被喂了），从没见过 the dog is fed。网络用词向量，且 cat、dog 向量很像。它给 the dog is 后面的 fed 打分会怎样？', o: ['一定是 0，训练语料里从来没见过这一句', '也较高，相似向量带来相似预测', '和给 the 打的分完全一样高'], a: 1, why: '输入向量接近，网络算出的结果也接近，经验就这样传过去了。' },
        body: '<b>神经语言模型</b>把前面几个词的向量拼起来，送进网络，输出词表里每个词的分数，再用 <b>softmax</b> 变成概率。和第 2 章相比，它不靠逐字匹配，相似的词可以互相帮忙。点按钮看"见过"和"没见过"两种句子。画面的概率是为演示手工给的。',
        bodyS: '数次数像背菜单，只认背过的。网络像懂口味的厨师，没做过的菜也能凭相似的食材猜。',
        one: '相似的词向量带来相似的预测。', next: '分数怎样变成概率？',
        ex: { q: '二元模型里 (is, fed) 共 0 次，不平滑时 P(fed | is)？', s: ['0 ÷ 任何正数'], a: '0' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '前文', opts: [['cat', 'the cat is'], ['dog', 'the dog is']], val: 'cat' }],
        draw(g, s) {
          L.row(g, [['the', null], [s.s, 'gold'], ['is', null], ['?', null]], 6, 7.4, { h: 1, fs: 18 });
          if (s.locked) { g.text(6, 4, 'the cat is → fed 打分高；dog 呢？', { bold: 1, fs: 20, max: 11.4 * g.ux }); return; }
          const P = s.s === 'cat' ? [.62, .23, .15] : [.57, .26, .17];
          bars(g, ['fed', 'here', 'the'], P, .8, 5.6, { bw: 7 });
          g.text(6, 1.3, '手工设定的演示数值', { c: 'mut', fs: 14 });
        },
        info: s => (s.locked ? '先猜一猜' : `前文 the ${s.s} is`)
      },
      {
        sec: 'A 猜下一个', title: '分数变概率',
        noterm: ['归一化'],
        why: ['网络输出的是任意实数。', '要把它变成加起来为 1 的概率。', '日常：把几个人的得票换成百分比｜工业现场：把各故障原因的证据分换成可能性'],
        q: 'softmax 做什么？',
        body: R`对分数 \(z_i\)：\[p_i=\frac{e^{z_i}}{\sum_j e^{z_j}}\]所有 \(p_i\) 为正且和为 1。训练时的损失是正确词概率的负对数 \(-\ln p_{\text{正确}}\)：给正确词的概率越高，损失越小。拖动第一个词的分数。`,
        bodyS: '每个分数先变成 e 的几次方（保证是正的），再各占总和的几成。分高的占得多，而且多得很快。',
        one: 'softmax：指数后归一化。', next: '这种网络怎样记住前面很长的话？',
        ex: { q: '两个词分数 (ln 3, ln 1)。概率？', s: ['指数后是 3 和 1', '除以 4'], a: '0.75 和 0.25' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'z', label: '第 1 个词的分数', min: -2, max: 4, step: 1, val: 2 }],
        draw(g, s) {
          const z = [s.z, 1, 0], p = softmax(z);
          g.text(6, 8.4, `分数 = (${z.join(', ')})`, { bold: 1, fs: 18 });
          bars(g, ['cup', 'plate', 'lamp'], p, .8, 7.2, { bw: 7, lh: 1.5 });
          g.text(6, 1.8, `若正确词是 cup，损失 −ln ${fmt(p[0], 3)} = ${fmt(-Math.log(p[0]), 3)}`, { bold: 1, c: 'gold', max: 11.4 * g.ux });
        },
        info: s => `和 = ${fmt(softmax([s.z, 1, 0]).reduce((a, b) => a + b, 0), 2)}`
      },
      {
        sec: 'A 猜下一个', title: '一步步读，带着记忆',
        why: ['句子长短不一，固定窗口装不下。', '需要一个能逐词累积的记忆。', '日常：听人讲故事时脑子里记着前情｜工业现场：逐个读传感器时维护一个状态'],
        q: '网络怎样处理任意长的句子？',
        body: R`<b>循环网络</b>（recurrent neural network，RNN）逐词读入，每一步用"旧状态 + 当前词"算出新状态：\[h_t=\tanh(W h_{t-1}+U x_t)\]其中 \(x_t\) 是第 t 个词的向量，\(W\)、\(U\) 是两张要学的系数表（矩阵），tanh 是把任意数压到 −1 和 1 之间的函数。同一组参数在每一步重复用。难点是远处的信息会越传越淡。<b>LSTM</b> 加了"记住/忘掉"的门，缓解这一点。画面是一维的玩具：每步旧状态乘 \(w\) 再加新信号。拖动保留系数看第一个词还剩多少。`,
        bodyS: '像传话游戏：每传一步都打个折扣。折扣大，第一句话很快就听不清了。',
        one: '循环网络靠状态记前文，远处容易淡忘。', next: '能不能让当前词直接回头去看任何一个词？',
        ex: { q: '一维玩具：每步状态乘 0.5 再加新信号。第 1 步的信号 8，之后 3 步信号为 0。剩多少？', s: ['8 × 0.5 × 0.5 × 0.5'], a: '1' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'w', label: '保留系数（十分之几）', min: 1, max: 9, step: 1, val: 5 }],
        draw(g, s) {
          const w = s.w / 10;
          ['bring', 'me', 'the', 'red', 'cup', 'now'].forEach((t, i) => {
            chip(g, .5 + i * 1.9, 6.6, 1.6, t, { h: 1, c: i === 0 ? 'gold' : null });
            const v = Math.pow(w, i); g.rect(.8 + i * 1.9, 2.4, 1, 3.6 * v, { fill: 'gold', fa: .75, c: null, r: 3 }); g.text(1.3 + i * 1.9, 1.7, fmt(v, 3), { bold: 1, fs: 13 });
          });
          g.text(6, .7, '柱高：bring 的信号还剩多少（起始 1）', { c: 'mut', fs: 14, max: 11.4 * g.ux });
        },
        info: s => `经过 5 步后剩 ${fmt(Math.pow(s.w / 10, 5), 4)}`
      },
      {
        sec: 'B 注意力', title: '离得远的词',
        why: ['离得远的词，信息要一步步传过来。', '传得越远，丢得越多。', '日常：传话游戏传到最后走了样｜工业现场：长链路上信号逐级衰减'],
        q: '注意力是什么？',
        g: { q: '读 it（它）时，网络要从前面的词取信息。哪种办法不用逐步传递就能拿到远处的词？', o: ['只看紧挨着的前一个词，别的都不看', '把前面的词向量随机打乱后重读一遍', '给每个词打相关分，按分数加权求和'], a: 2, why: '相关分高的词权重大，不管它离得多远。' },
        body: R`<b>注意力</b>（attention）：每个词给出一个<b>键</b>（key，标签）和一个<b>值</b>（value，内容）。当前词给出<b>查询</b>（query，我在找什么）。查询和每个键做点积得到相关分，softmax 后当权重，对值加权求和。画面里 it 的查询在两个方向间调。`,
        bodyS: '去图书馆：你拿着问题（查询），扫书脊标签（键），越对得上的书，抄它内容（值）抄得越多。',
        one: '注意力 = 按相关度加权取值。', next: '具体怎么算？',
        ex: { q: '权重 (0.9, 0.1)，值分别是 2 和 12。加权和？', s: ['0.9×2 + 0.1×12'], a: '3' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'q', label: '查询偏向 cup', min: 0, max: 4, step: 1, val: 2 }],
        draw(g, s) {
          const r = attend([2 - s.q * .5, s.q]);
          L.row(g, WORDS.map(w => [w, w === 'it' ? 'gold' : null]), 6, 7.2, { h: 1.1, fs: 20, min: 2, gap: 1 });
          if (s.locked) return;
          WORDS.forEach((w, i) => { const x = 3 + i * 3; g.line(9, 7.1, x, 5.2, { c: 'gold', w: 1 + r.a[i] * 8, a: .8 }); g.text(x, 4.6, `权重 ${fmt(r.a[i], 2)}`, { bold: 1 }); });
          g.text(6, 2.4, `输出 = (${fmt(r.out[0], 2)}, ${fmt(r.out[1], 2)})`, { bold: 1, fs: 20, c: 'green' });
        },
        info: s => (s.locked ? '先猜一猜' : `权重和 = 1，最大的是 ${WORDS[attend([2 - s.q * .5, s.q]).a.indexOf(Math.max(...attend([2 - s.q * .5, s.q]).a))]}`)
      },
      {
        sec: 'B 注意力', title: '手算一次',
        why: ['考试常给几个向量让算权重。', '走一遍就记住三步。', '日常：算加权平均分｜工业现场：按置信度加权融合几个传感器读数'],
        q: '一步一步怎么算？',
        body: R`三步：① 分数 \(s_i=\dfrac{\mathbf q\cdot\mathbf k_i}{\sqrt{d_k}}\)；② 权重 \(a=\text{softmax}(s)\)；③ 输出 \(\sum_i a_i\mathbf v_i\)。整理成矩阵：\[\text{Attention}(Q,K,V)=\text{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}}\right)V\]\(Q\)、\(K\)、\(V\) 是把所有查询、键、值一行行排起来的表；右上角的 \(\top\) 表示转置，就是行和列互换。除以 \(\sqrt{d_k}\)（键的维数开根号）是防止维数大时点积过大、softmax 过于极端。画面：\(\mathbf q=(0,\sqrt2)\)，\(d_k=2\)。`,
        bodyS: '先看每条对得上几分，再把分数换成份额，最后按份额把内容混起来。',
        one: '打分、softmax、加权求和。', next: '多层叠起来、还能不能偷看后面的词？',
        ex: { q: R`\(\mathbf q=(1,0)\)，\(\mathbf k_1=(1,0),\ \mathbf k_2=(0,1)\)，\(\mathbf v_1=(2,0),\ \mathbf v_2=(0,4)\)，不缩放。求输出。`, s: ['分数是两个点积：1 和 0', R`权重 \(e^1/(e^1+e^0)\approx0.731\)，另一个 0.269`, R`输出 \(0.731\,\mathbf v_1+0.269\,\mathbf v_2\)`], a: '约 (1.46, 1.08)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'st', label: '看到第几步', opts: [[1, '分数'], [2, '权重'], [3, '输出']], val: 1 }],
        draw(g, s) {
          const r = attend([0, Math.SQRT2]);
          ['词', '键 k', '值 v', '分数 q·k/√2', '权重'].forEach((t, j) => g.text([1.2, 3.3, 5.3, 8, 10.7][j], 7.8, t, { bold: 1, c: 'mut', fs: 14 }));
          WORDS.forEach((w, i) => {
            const y = 6.3 - i * 1.5; chip(g, .4, y - .5, 1.6, w, { h: 1, c: 'gold' });
            g.text(3.3, y, `(${KEY[i].join(', ')})`, { bold: 1 }); g.text(5.3, y, `(${VAL[i].join(', ')})`, { bold: 1 });
            g.text(8, y, fmt(r.sc[i], 2), { bold: 1 }); g.text(10.7, y, s.st >= 2 ? fmt(r.a[i], 3) : '—', { bold: 1, c: 'green' });
          });
          if (s.st === 3) g.text(6, 1.2, `输出 = (${fmt(r.out[0], 2)}, ${fmt(r.out[1], 2)})`, { bold: 1, fs: 20, c: 'green' });
        },
        info: s => (s.st === 1 ? '分数' : s.st === 2 ? '权重加起来是 1' : '输出是值的加权和')
      },
      {
        sec: 'B 注意力', title: '能看哪边',
        noterm: ['归一化'],
        why: ['有的任务只许看前面，有的任务两边都能看。', '这决定了模型适合猜下一个词还是理解整句。', '日常：直播解说只能看已发生的｜工业现场：实时控制不能用将来的数据'],
        q: 'Transformer 里的注意力能看到哪些词？',
        body: '多层注意力加上全连接层、归一化叠在一起就是 <b>Transformer</b>（IN2346 讲细节）。每层里每个词同时看别的词。<br>要预测下一个词时，必须挡住右边，叫<b>因果掩码</b>（causal mask）：第 i 个词只能看第 1 到 i 个。理解类任务不挡，两边都能看。切换。简化说明：真实模型还有多个注意力头、位置信息等。',
        bodyS: '考试时遮住后面的题只看前面，是一种；整张卷子摊开看，是另一种。',
        one: '遮住右边才能做生成，两边都看适合理解。', next: '这么大的网络，标注数据哪来？',
        ex: { q: '5 个词的因果掩码下，第 3 个词能看几个词（含自己）？', s: ['第 1、2、3 个'], a: '3' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '掩码', opts: [[1, '只看左边'], [0, '两边都看']], val: 1 }],
        draw(g, s) {
          const W = ['bring', 'me', 'the', 'cup'];
          W.forEach((w, i) => { g.text(2.2, 6.4 - i * 1.3, w, { bold: 1 }); g.text(4.2 + i * 1.8, 7.9, w, { bold: 1, c: 'mut' }); });
          W.forEach((_, i) => W.forEach((__, j) => { const see = !s.m || j <= i; g.rect(3.4 + j * 1.8, 5.8 - i * 1.3, 1.6, 1.1, { fill: see ? 'blue' : 'panel', fa: see ? .5 : 1, c: 'line', r: 4 }); }));
          g.text(6, .7, '行：当前词；列：能看到的词', { c: 'mut' });
        },
        info: s => (s.m ? '共 10 格可见' : '共 16 格可见')
      },
      {
        sec: 'C 预训练', title: '遮住词来猜',
        why: ['标注数据贵，纯文本几乎无限。', '这么多没标注的文字，白放着可惜。', '日常：学外语时课本少，原版书报很多｜工业现场：传感记录堆积如山，标过的很少'],
        q: '没有人工标注，怎样训练？',
        g: { q: 'BERT 预训练时把句子里一些词盖住。模型猜它时可以看什么？', o: ['被遮词左右两边的其他词', '只能看它左边、已经读过的那些词', '只能看词典里这个词的几条释义'], a: 0, why: '它用的是不挡右边的编码器，两边上下文都看。' },
        body: '<b>BERT</b> 做<b>遮词预测</b>（masked language modeling）：随机抽约 15% 的词作为要预测的位置；其中多数换成记号 [MASK]（原论文是 80%），少数换成随机词或保持原样。损失只算这些位置：\\(-\\ln p\\)（真实词的概率）。看到的是左右两边。点按钮遮不同的词。画面的概率是手工给的。',
        bodyS: '读一句话挖掉一个词让你填。填对要靠前后两边的意思。',
        one: 'BERT：遮词填空，两边都看。', next: '另一条路：从左往右接着写。',
        ex: { q: '模型给被遮的真实词概率 0.5。这一处的损失 \\(-\\ln p\\)？', s: ['−ln 0.5'], a: '约 0.693' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'i', label: '遮哪个', opts: [[3, 'red'], [4, 'cup']], val: 4 }],
        draw(g, s) {
          const W = ['bring', 'me', 'the', 'red', 'cup', 'from', 'the', 'table'];
          L.flow2(g, W.map((w, i) => [i === s.i ? '[MASK]' : w, i === s.i ? 'gold' : null]), 6, 7.6);
          if (s.locked) { g.text(6, 3.4, '猜被遮的词要看哪里？', { bold: 1, fs: 22 }); return; }
          const [n, p] = s.i === 4 ? [['cup', 'book', 'ball'], [.6, .25, .15]] : [['red', 'blue', 'the'], [.4, .35, .25]];
          bars(g, n, p, .8, 5, { bw: 7, c: i => (i ? 'blue' : 'green') });
          g.text(6, .9, `损失 −ln ${p[0]} = ${fmt(-Math.log(p[0]), 3)}`, { bold: 1, fs: 18, c: 'gold' });
        },
        info: s => (s.locked ? '先猜一猜' : `遮住第 ${s.i + 1} 个词`)
      },
      {
        sec: 'C 预训练', title: '接着往下写',
        why: ['生成句子需要从左往右一个个出词。', '这样训练出来的模型能续写。', '日常：手机输入法猜下一个字｜工业现场：按操作日志预测下一步动作'],
        q: '另一种预训练怎么做？',
        body: R`<b>GPT</b> 一类模型从左往右预测下一个词，用因果掩码。每个位置都是一道题，损失是整句的平均负对数概率（本例第一个词前面没有字可看，不算它，5 个词有 4 处预测）：\[L=-\frac1T\sum_{t=1}^{T}\ln p(w_t\mid w_{<t})\]这和第 2 章的困惑度是一回事：\(\text{困惑度}=e^{L}\)（用自然对数时）。拖动已读的词数。`,
        bodyS: '像做接龙：读到哪，就猜下一个。猜得越准，扣分越少。',
        one: 'GPT：从左往右接龙。', next: '训练完的模型里，同一个词的向量还是一样吗？',
        ex: { q: '两个位置的正确词概率 0.5 和 0.125。平均损失（用 ln 2 表示）？', s: ['ln 2 和 3 ln 2 的平均'], a: '2 ln 2 ≈ 1.386' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'k', label: '已读词数', min: 1, max: 4, step: 1, val: 2 }],
        draw(g, s) {
          const W = ['bring', 'me', 'the', 'cup', 'now'], P = [.3, .5, .7, .4];
          L.row(g, W.map((w, i) => [i < s.k ? w : i === s.k ? '?' : '…', i < s.k ? 'blue' : i === s.k ? 'gold' : null]), 6, 7, { h: 1.1, fs: 18, min: 1.6 });
          g.text(6, 5.2, `预测第 ${s.k + 1} 个词 ${W[s.k]}，只看前 ${s.k} 个`, { bold: 1, max: 11.4 * g.ux });
          P.forEach((p, i) => { g.text(2 + i * 2.6, 3.6, `p = ${p}`, { bold: 1, c: i === s.k - 1 ? 'gold' : 'mut' }); g.text(2 + i * 2.6, 2.6, fmt(-Math.log(p), 3), { bold: 1, c: i === s.k - 1 ? 'gold' : 'mut' }); });
          g.text(6, 1.2, `4 处平均损失 ${fmt(-P.reduce((a, p) => a + Math.log(p), 0) / 4, 3)}`, { bold: 1, c: 'green' });
        },
        info: () => '上排是正确词的概率，下排是 −ln p（演示数值）'
      },
      {
        sec: 'C 预训练', title: '一个词，两句话',
        why: ['第 9 章每个词只有一个向量。', '同一个词放进不同句子，意思可能差很远。', '日常："打"水和"打"车不是一回事｜工业现场：同一报警码在不同工况含义不同'],
        q: '上下文怎样改变一个词的表示？',
        g: { q: 'book 在 read the book（读这本书）和 book a table（订张桌子）里，经过多层注意力后的向量会怎样？', o: ['完全一样，因为两句里它的拼写相同', '第二句里的 book 会被整个删掉', '不同，各自混进了周围词的信息'], a: 2, why: '注意力把周围词的内容混进它的表示里。' },
        body: '这叫<b>上下文向量</b>（contextual embedding）。第 10 章的最近义项正需要它。画面做一次玩具注意力：book 原始向量 (1, 1)，维度是"读书""预订"，按与周围词的相似度混合。切换两句。简化：这里只混一层，查询、键、值都直接用原向量。',
        bodyS: 'book 原本两边都沾一点。跟 read 在一起就偏向"读书"，跟 table 在一起就偏向"订座"。',
        one: '上下文向量随句子变化。', next: '预训练完，怎么让它做具体任务？',
        ex: { q: '原向量 (2, 2) 和另一词 (0, 6)，权重各 0.5。混合结果？', s: ['0.5×(2,2)+0.5×(0,6)'], a: '(1, 4)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [['read', 'read the book'], ['reserve', 'book a table']], val: 'read' }],
        draw(g, s) {
          const r = mix(s.s), idx = r.items.findIndex(([w]) => w === 'book');
          L.row(g, r.items.map(([w]) => [w, w === 'book' ? 'gold' : null]), 6, 7.4, { h: 1.1, fs: 20, min: 2, gap: .8 });
          if (s.locked) { g.text(6, 4, 'book 的向量会变吗？', { bold: 1, fs: 22 }); return; }
          r.items.forEach(([w, v], i) => { g.text(2.5 + i * 3.5, 5.6, `(${v.join(', ')})`, { bold: 1 }); g.text(2.5 + i * 3.5, 4.6, `权重 ${fmt(r.a[i], 2)}`, { bold: 1, c: i === idx ? 'gold' : 'ink' }); });
          g.text(6, 2.6, `book 的新向量 (${fmt(r.out[0], 2)}, ${fmt(r.out[1], 2)})`, { bold: 1, fs: 20, c: 'green' }); g.text(6, 1.3, '左边读书味，右边预订味', { c: 'mut' });
        },
        info: s => (s.locked ? '先猜一猜' : `偏向 ${mix(s.s).out[0] > mix(s.s).out[1] ? '读书' : '预订'}`)
      },
      {
        sec: 'C 预训练', title: '接到具体任务上',
        why: ['预训练只学语言规律，没学具体任务。', '手上标好的任务数据往往很少。', '日常：新员工识字，但没做过这份工作｜工业现场：换了产线，只来得及攒几百条记录'],
        q: '怎样把预训练模型用到任务上？',
        g: { q: '你只有 500 条标注过的机器人指令。用哪种办法通常更好？', o: ['在预训练模型上接一层再微调', '拿随机参数从零训练一个大网络', '只用这些指令数词频算概率'], a: 0, why: '预训练已经学到大量语言规律，少量数据只需教它任务。' },
        body: '<b>微调</b>（fine-tuning）：在预训练模型后加一个小输出层，用任务数据继续训练；可以全部参数一起调，也可以只调新层。任务例子：分类（第 3 章）、标注词性和实体（第 4、5 章）。拖动标注量看示意曲线：<b>这是画来说明趋势的，不是实测</b>。',
        bodyS: '招一个本来就会读写的人，培训几天就能上岗；从零教小孩识字再上岗，要很久。',
        one: '微调 = 预训练知识 + 少量任务数据。', next: '网络能读懂词了。下一步：句子里谁对谁做了什么？',
        ex: { q: '模型本体 100 万个参数固定，只训练一个 768×3 的输出层（无偏置）。要学几个参数？', s: ['768×3'], a: '2304' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '标注量（百条）', min: 1, max: 50, step: 1, val: 5 }],
        draw(g, s) {
          const X = v => 1.3 + v / 50 * 9.6, Y = v => 1.4 + v * 6, a = n => .9 - .3 * Math.exp(-n / 8), b = n => .9 - .75 * Math.exp(-n / 18);
          g.arrow(1.3, 1.4, 11.4, 1.4, { c: 'mut' }); g.arrow(1.3, 1.4, 1.3, 8, { c: 'mut' });
          if (!s.locked) { g.path(range(50, i => [X(i + 1), Y(a(i + 1))]), { c: 'green', w: 3 }); g.path(range(50, i => [X(i + 1), Y(b(i + 1))]), { c: 'red', w: 3 }); g.line(X(s.n), 1.4, X(s.n), 8, { c: 'gold', dash: [4, 4] }); g.text(3.8, 7.6, '预训练后微调', { bold: 1, c: 'green' }); g.text(9, 3, '从零训练', { bold: 1, c: 'red' }); }
          g.text(1.4, 8.4, '效果', { c: 'mut' }); g.text(10.6, .7, '标注量', { c: 'mut' });
        },
        info: s => (s.locked ? '先猜一猜' : `示意：标注 ${s.n * 100} 条`)
      }
    ],
    quiz: [
      { q: '神经语言模型比计数 N 元模型强在哪里？', o: ['它永远不需要任何训练数据', '它保证每个组合概率相等', '相似的词能通过向量共享经验', '它不需要输出任何概率'], a: 2, e: '向量相近，预测相近。' },
      { q: '缩放点积注意力里除以根号 d_k 主要是为了什么？', o: ['避免点积过大使权重过于极端', '让输出的维数变成原来的一半', '保证所有权重都严格相等', '把值向量变成键向量'], a: 0, e: '维数大时点积的量级大。' },
      { q: '因果掩码的作用是什么？', o: ['随机删掉一部分词向量', '让每个词看到整句话', '把长句子切成几个短句', '让每个位置看不到右边的词'], a: 3, e: '否则预测下一个词等于偷看答案。' },
      { q: 'BERT 预训练的目标是什么？', o: ['猜出被遮住位置的原词', '给整句打正面负面标签', '从左往右续写完整段落', '把英语句子译成德语'], a: 0, e: '遮词预测。' },
      { q: '关于上下文向量，哪句话对？', o: ['同一个词在任何句子里向量相同', '同一个词在不同句子里向量可以不同', '它只能由词典里的释义算出来', '它把整句话压成一个数'], a: 1, e: '向量混入了周围词的信息。' }
    ],
    drills: [
      { q: R`注意力：\(\mathbf q=(2,0)\)，\(\mathbf k_1=(1,0)\)，\(\mathbf k_2=(0,1)\)，\(\mathbf v_1=(10,0)\)，\(\mathbf v_2=(0,10)\)，不缩放。求权重和输出。取 \(e^2\approx7.389\)。`, en: 'Attention with q=(2,0), keys (1,0),(0,1), values (10,0),(0,10), no scaling. Find weights and output (e^2 ≈ 7.389).', s: ['分数 2 和 0', '权重 7.389/8.389≈0.881 和 0.119', '输出 (8.81, 1.19)'], a: '权重 (0.881, 0.119)，输出 (8.81, 1.19)' },
      { q: '遮词预测中有两处被遮，模型给真实词的概率是 0.25 和 0.5。平均损失（自然对数）？', en: 'Two masked positions get probabilities 0.25 and 0.5 on the true words. Average loss (natural log)?', s: ['−ln 0.25 ≈ 1.386，−ln 0.5 ≈ 0.693', '平均'], a: '约 1.04' },
      { q: 'softmax 分数 (2, 2, 2)。每个概率是多少？若正确词是第 1 个，损失多少？', en: 'Softmax of scores (2,2,2). Each probability, and the loss if the first word is correct?', s: ['三个相等，各 1/3', '−ln(1/3)'], a: '1/3，约 1.10' }
    ],
    summary: [
      { t: '神经语言模型', d: '向量输入，softmax 输出下一个词的概率。' },
      { t: '注意力', d: '查询和键打分，加权取值。', f: R`\text{softmax}\!\left(\tfrac{QK^\top}{\sqrt{d_k}}\right)V` },
      { t: 'BERT 与 GPT', d: '一个遮词填空看两边，一个接龙只看左边。' },
      { t: '上下文向量', d: '同一词在不同句子里向量不同。' },
      { t: '微调', d: '在预训练模型上用少量任务数据继续训练。' }
    ],
    read: [{ b: 'jm', s: '第 7 章 Transformers', t: '注意力、因果掩码和语言模型。' }, { b: 'jm', s: '第 9 章 Masked Language Models', t: '遮词预测和微调。' }]
  });
})();
