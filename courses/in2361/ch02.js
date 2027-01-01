/* IN2361 第 2 章：猜下一个词。数概率 → 整句 → 没见过 → 评与用 */
(function () {
  const { fmt, range, rng, seg } = LA, L = LIB_in2361, chip = L.chip;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const MINI = L.mini, M1 = L.grams(MINI, 1), M2 = L.grams(MINI, 2);
  const TOK = [...M1.H.values()][0];                       // 词次（含 </s>）= 24
  const VOC = L.next(M1, '').length;                       // 词种（含 </s>）= 11
  const c2 = (a, b) => M2.C.get(a + '|' + b) || 0, h2 = a => M2.H.get(a) || 0, c1 = w => M1.C.get('|' + w) || 0;
  const pMLE = (a, b) => h2(a) ? c2(a, b) / h2(a) : 0, pAdd1 = (a, b) => (c2(a, b) + 1) / (h2(a) + VOC);
  const toks = s => ['<s>', ...L.words(s), '</s>'];
  const sentP = (s, p) => { const w = toks(s); return w.slice(1).map((x, i) => p(w[i], x)); };
  const prod = a => a.reduce((x, y) => x * y, 1);
  const frac = (a, b) => `${a}/${b}`;
  const C1 = L.grams(L.corpus, 1), C2 = L.grams(L.corpus, 2), C3 = L.grams(L.corpus, 3), MS = { 1: C1, 2: C2, 3: C3 };
  const unseen = n => { let tot = 0, z = 0; L.fresh.forEach(s => { const w = [...Array(Math.max(1, n - 1)).fill('<s>'), ...L.words(s), '</s>']; for (let i = Math.max(1, n - 1); i < w.length; i++) { tot++; if (!MS[n].C.has(w.slice(i - n + 1, i).join(' ') + '|' + w[i])) z++; } }); return [z, tot]; };
  /* 按概率抽一句：n 元模型，最多 14 个词 */
  const sample = (n, seed) => {
    const R = rng(seed), M = MS[n], h = Array(Math.max(1, n - 1)).fill('<s>'), out = [];
    for (let k = 0; k < 14; k++) {
      const key = n === 1 ? '' : h.slice(-(n - 1)).join(' '), L2 = L.next(M, key), total = L2.reduce((a, b) => a + b[1], 0);
      let r = R() * total, i = 0; while (i < L2.length - 1 && (r -= L2[i][1]) >= 0) i++;
      const w = L2[i][0]; if (w === '</s>') break; out.push(w); h.push(w);
    }
    return out.join(' ') || '（空句子）';
  };
  const corpusList = (g, x, y, hl) => MINI.forEach((s, i) => g.text(x, y - i * .75, s, { align: 'left', fs: 15, c: hl && s.includes(hl) ? 'gold' : 'ink', bold: !!(hl && s.includes(hl)) }));

  RCI.chapter(2, {
    title: '猜下一个词', en: 'N-gram Language Models',
    intro: {
      need: '第 1 章的切词、词次和词种；会算分数的乘法。对数第一次用到时当场讲。学完本章，机器人在听不清一个词时，能按以前见过的话猜出最可能的那个。',
      goals: ['用计数估计一个词接在另一个词后面的概率', '把整句的概率拆成一串条件概率相乘，并用对数相加代替', '用加一平滑、退回和插值处理没见过的词对', '手算困惑度，说出它越小越好的意思', '说出从模型里抽句子时，前面看得越多会有什么变化']
    },
    steps: [
      {
        sec: 'A 数概率', title: '听不清的那个词，怎么猜',
        g: { q: '机器人记下的 5 句指令里，the 一共出现 5 次，其中紧接着 cup 的有 3 次。"the 后面是 cup 的概率"是多少？', o: ['3/24（cup 前的 the 除以全部词）', '3/5（3 次除以 the 出现的 5 次）', '5/3（the 次数除以 cup 次数）'], a: 1, why: '只看 the 出现的那 5 个位置，里面有 3 个接的是 cup。分母是前一个词出现的次数。' },
        why: ['噪声里机器人只听清 bring me the ……，得从几个可能里挑一个。', '按过去见过的话给每个候选打分，就能挑最可能的。', '日常：手机输入法猜你下一个要打的词｜工业现场：语音指令有杂音时，从常用指令里补全'],
        q: '听不清时，凭什么猜下一个词？',
        body: '给词序列打分的模型叫<b>语言模型</b>（language model）。最朴素的办法是数数：在语料里看某个词后面接过哪些词，各几次。<br>"看到 the 之后下一个是 cup 的概率"写作 \\(P(\\text{cup}\\mid\\text{the})\\)，竖线读作"在……之后"，这叫<b>条件概率</b>。它等于数两个数再相除：\\[P(\\text{cup}\\mid\\text{the})=\\frac{C(\\text{the cup})}{C(\\text{the})}\\]\\(C\\) 是出现次数。画面里的语料只有 5 句，结论只对这几句成立。',
        bodyS: '你的朋友总在说"把那个……"后面接"杯子"。听到"把那个"，你会先猜"杯子"。<br>你没有背什么语法，只是记住了他过去五次里有三次接的是杯子。画面左边是他说过的五句话，右边是"the 后面接过什么"。',
        one: '下一个词的概率 = 接着它的次数 ÷ 前一个词的次数。', next: '"前一个词"换成别的，表格怎么变？',
        ex: { q: '一批语料里 go 出现 8 次，其中 go to 2 次，go home 6 次。\\(P(\\text{home}\\mid\\text{go})\\) 和 \\(P(\\text{to}\\mid\\text{go})\\)？', s: ['分母都是 go 的次数 8', 'home：6/8；to：2/8', '两个加起来是 1'], a: '\\(3/4\\) 和 \\(1/4\\)' },
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          g.text(2.9, 8.4, '记下的 5 句话', { bold: 1, c: 'mut' }); corpusList(g, .5, 7.3, 'the');
          g.text(8.9, 8.4, 'the 后面接过', { bold: 1, c: 'mut' });
          if (s.locked) { g.text(8.9, 4.8, 'P(cup | the) = ？', { bold: 1, fs: 20 }); return; }
          L.hbars(g, 6.2, 7.6, L.next(M2, 'the').map(([w, n]) => [w, n * seg(t, .3, 1.8), `${n}/5`, w === 'cup' ? 'gold' : 'blue']), { max: 3, bw: 3, lw: 1.8, lh: 1 });
          if (t > 1.8) g.text(8.9, 2.6, '三个加起来 = 5/5', { bold: 1 });
        }
      },
      {
        sec: 'A 数概率', title: '前一个词说了算',
        why: ['一整句前面的话太长，几乎每句都独一无二，数不过来。', '只看最近的一个词，计数才攒得起来。', '日常：听到"打"，你就大概知道接着的是"电话"｜工业现场：按上一个动作预测下一个动作'],
        q: '只看前一个词，能得到什么样的表？',
        body: '只用前一个词来预测下一个词的模型叫<b>二元模型</b>（bigram model）。它认定 \\(P(w_i\\mid\\text{前面全部})\\approx P(w_i\\mid w_{i-1})\\)，这叫<b>马尔可夫假设</b>（Markov assumption）。<br>\\(w_i\\) 是第 \\(i\\) 个词。每个"前一个词"各有一张下一个词的分布，加起来是 1。用数数估出来的概率叫<b>最大似然估计</b>（MLE）。切换"前一个词"。',
        bodyS: '像一个记性只有一步的人：他只记得刚说了什么词，就按过去的经验接下一个。<br>换一个"刚说的词"，接下来的排行榜就换一张。切换画面里的前一个词看看。',
        one: '二元模型：下一个词只看前一个词。', next: '一整句话的概率怎么拼出来？',
        ex: { q: '用画面里的 5 句话，\\(P(\\text{me}\\mid\\text{bring})\\) 是多少？', s: ['bring 出现 2 次', '两次后面都是 me', '2/2'], a: '1' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'h', label: '前一个词', opts: [['the', 'the'], ['me', 'me'], ['cup', 'cup']], val: 'cup' }],
        draw(g, s) {
          g.text(2.9, 8.4, '记下的 5 句话', { bold: 1, c: 'mut' }); corpusList(g, .5, 7.3, s.h);
          g.text(8.9, 8.4, `${s.h} 后面接过`, { bold: 1, c: 'mut' });
          const list = L.next(M2, s.h);
          L.hbars(g, 6.2, 7.4, list.map(([w, n]) => [w, n, `${n}/${h2(s.h)}`, 'blue']), { max: Math.max(...list.map(r => r[1])), bw: 3, lw: 1.8 });
        },
        info: s => `\\(C(\\text{${s.h}})=${h2(s.h)}\\)，接过 ${L.next(M2, s.h).length} 种词`
      },
      {
        sec: 'B 整句话', title: '整句的概率是一串相乘',
        why: ['要比较两句话哪句更像人话，得给整句一个分数。', '整句的分数由每一步的条件概率乘起来。', '日常：一连串关卡，每关的通过率相乘｜工业现场：多道工序的良率相乘'],
        q: '一整句话的概率怎样算？',
        body: '句子开头和结尾各补一个记号：&lt;s&gt; 和 &lt;/s&gt;，让模型知道哪个词爱打头、哪个爱收尾。整句概率按二元模型拆开：\\[P(\\text{句})=\\prod_{i=1}^{n+1}P(w_i\\mid w_{i-1})\\]\\(\\prod\\) 表示连乘，\\(w_0\\) = &lt;s&gt;，\\(w_{n+1}\\) = &lt;/s&gt;。画面里每个框是一步的分数。换一句话看哪一步最小。',
        bodyS: '走迷宫：每个路口都有一条常走的路。整条路线的可能性，是每个路口选中它的比例一个个乘起来。<br>画面下面每一行是一个路口的比例。',
        one: '句子概率 = 每一步条件概率的连乘。', next: '连乘一长串小数，计算机扛得住吗？',
        ex: { q: '用 5 句语料求整句概率 P(bring me the cup)。', s: ['\\(P(\\text{bring}\\mid\\langle s\\rangle)=2/5\\)', '\\(P(\\text{me}\\mid\\text{bring})=1\\)，\\(P(\\text{the}\\mid\\text{me})=1\\)', '\\(P(\\text{cup}\\mid\\text{the})=3/5\\)，\\(P(\\langle/s\\rangle\\mid\\text{cup})=2/3\\)', '\\(\\frac25\\times1\\times1\\times\\frac35\\times\\frac23\\)'], a: '\\(4/25=0.16\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [['bring me the cup', '拿杯子'], ['bring me the spoon', '拿勺子'], ['take the cup', '拿走']], val: 'bring me the cup' }],
        draw(g, s, t) {
          const w = toks(s.s), ps = sentP(s.s, pMLE), k = Math.floor(seg(t, .3, 3) * ps.length + .001);
          L.row(g, w.map((x, i) => [x, i > 0 && i <= k ? 'blue' : null]), 6, 6.8, { h: 1, fs: 16, cw: .25, pad: .45, max: 11.6 });
          ps.forEach((p, i) => { if (i >= k && t < 3.1) return; const y = 5.3 - i * .78; g.text(4.4, y, `P(${w[i + 1]} | ${w[i]})`, { align: 'right', fs: 15 }); g.text(5, y, '=', { c: 'mut' }); g.text(5.5, y, frac(c2(w[i], w[i + 1]), h2(w[i])), { bold: 1, align: 'left', fs: 17 }); });
          if (t > 3) g.text(9, 3.4, `全部相乘\n= ${fmt(prod(ps), 4)}`, { bold: 1, fs: 20, c: 'green' });
        },
        info: s => `\\(P=${sentP(s.s, pMLE).map((p, i) => { const w = toks(s.s); return `\\tfrac{${c2(w[i], w[i + 1])}}{${h2(w[i])}}`; }).join('\\times')}=${fmt(prod(sentP(s.s, pMLE)), 4)}\\)`
      },
      {
        sec: 'B 整句话', title: '看前面几个词才够',
        why: ['看得越多，猜得越准，但见过的组合越少。', '考试常让你说清一元、二元、三元的取舍。', '日常：只听到"的"很难猜，听到"红色的"就容易些｜工业现场：只看上一个动作，和看最近三个动作'],
        q: '往前多看几个词，会更好吗？',
        body: '用前 \\(n-1\\) 个词预测下一个，叫<b>N 元语法</b>（n-gram）。\\(n=1\\) 是一元（只看词频），\\(n=2\\) 是二元，\\(n=3\\) 是三元。<br>画面用 30 句语料，拿 6 句不在其中的新指令去问。柱子是"新句子里这一步的组合从没见过"的比例。看得越长，没见过的越多。数据只有几十句，数值只对它成立。切换看分子分母。',
        bodyS: '认人：只看个子，见过很多次；看个子加发型加外套，几乎每个组合都是头一回。<br>线索越多越精细，可也越难找到先例。',
        one: 'n 越大越精细，没见过的组合也越多。', next: '长句子里一连串相乘，数会变得多小？',
        ex: { q: '3 个词的句子 put it here，二元模型要乘几个条件概率？三元模型呢？', s: ['二元：put|&lt;s&gt;，it|put，here|it，&lt;/s&gt;|here', '三元：开头补两个 &lt;s&gt;，乘的个数相同'], a: '都是 4 个，只是每个条件里看的词不一样多' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'n', label: 'N 元', opts: [[1, '一元'], [2, '二元'], [3, '三元']], val: 2 }],
        draw(g, s) {
          g.text(6, 8.4, '新句子里"没见过的组合"占多少', { bold: 1, fs: 16 });
          [1, 2, 3].forEach((n, i) => { const [z, tot] = unseen(n), x = 2.3 + i * 3.1, h = 5.2 * z / tot; g.rect(x, 1.6, 1.5, Math.max(.05, h), { fill: n === s.n ? 'gold' : 'blue', fa: .8, c: null, r: 4 }); g.text(x + .75, 1.6 + h + .35, `${z}/${tot}`, { bold: 1, fs: 17 }); g.text(x + .75, 1.05, ['一元', '二元', '三元'][i], { bold: 1, c: n === s.n ? 'gold' : 'ink' }); });
          g.line(1.5, 1.6, 10.7, 1.6, { c: 'mut' });
        },
        info: s => { const [z, t] = unseen(s.n); return `${['一元', '二元', '三元'][s.n - 1]}：新句子共 ${t} 步，其中 <b>${z}</b> 步的组合在 30 句里没出现过。`; }
      },
      {
        sec: 'B 整句话', title: '一长串小数相乘会怎样？',
        g: { q: '计算机把 500 个 0.01 连乘（用普通的浮点数），得到什么？', o: ['一个很小但大于零的数', '程序因为数太小而报错', '直接得到 0'], a: 2, why: '结果是 10 的负 1000 次方，比浮点数能表示的最小正数还小得多，被记成 0。这叫下溢。' },
        why: ['长句子要连乘很多个小于 1 的数。', '这一步给出实际程序里计算句子概率的做法。', '日常：分贝用对数记声音强弱｜工业现场：故障率极小时用对数刻度画图'],
        q: '一长串小数相乘会出什么事？',
        body: '<b>对数</b>问的是"几次方等于它"：\\(\\log_2 8=3\\)，因为 \\(2^3=8\\)；\\(\\log_2\\tfrac14=-2\\)。两条性质：乘法变加法，\\(\\log(ab)=\\log a+\\log b\\)；顺序不变，概率大的对数也大。<br>所以实际程序加对数概率：\\[\\log P(\\text{句})=\\sum_i\\log P(w_i\\mid w_{i-1})\\]\\(\\sum\\) 是连加。拖长度，对比两种算法。',
        bodyS: '一张纸对折再对折，厚度成倍长得很快；反过来记"折了几次"，数字就很小很好用。<br>对数就是记"几次"。连乘变成把次数加起来。',
        one: '对数把连乘变连加，也避免下溢。', next: '要是有一步的概率正好是 0 呢？',
        ex: { q: '一句话三步的概率是 \\(\\tfrac12,\\tfrac14,\\tfrac18\\)。以 2 为底，\\(\\log_2 P\\) 是多少？', s: ['三个对数：−1、−2、−3', '相加得 −6', '对应 \\(P=2^{-6}=1/64\\)'], a: '−6' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '连乘几个 0.01', min: 10, max: 500, step: 10, val: 100 }],
        draw(g, s) {
          const p = Math.pow(.01, s.n);
          g.text(3, 8.3, '直接连乘', { bold: 1, c: 'mut' }); g.text(9, 8.3, '对数相加', { bold: 1, c: 'mut' });
          if (s.locked) { g.text(6, 5, '连乘 500 个 0.01 得到？', { bold: 1, fs: 20 }); return; }
          g.text(3, 6.2, p === 0 ? '0' : `10 的 −${2 * s.n} 次方`, { bold: 1, fs: 24, c: p === 0 ? 'red' : 'ink' });
          if (p === 0) g.text(3, 5, '下溢', { bold: 1, c: 'red' });
          g.text(9, 6.2, `${s.n} × (−2)\n= −${2 * s.n}`, { bold: 1, fs: 24, c: 'green' });
          g.text(9, 4.3, '（以 10 为底）', { c: 'mut' });
        },
        info: s => { const p = Math.pow(.01, s.n); return `连乘 ${s.n} 个 0.01 → ${p === 0 ? '<b class="no">0</b>（下溢）' : '10 的 −' + 2 * s.n + ' 次方'}；对数之和 = −${2 * s.n}`; }
      },
      {
        sec: 'C 没见过', title: '碰到没见过的词对呢？',
        g: { q: '5 句话里从没出现过 put me。用数出来的概率算整句 put me the cup，结果是？', o: ['很小但仍然大于零', '和别的句子差不多', '正好是零'], a: 2, why: '有一步是 0/1 = 0。连乘里只要有一个 0，整个积就是 0，取对数还会变成负无穷。' },
        why: ['真实指令里总有语料没见过的组合。', '模型要能给新说法打分，不能只认听过的。', '日常：从没走过的路不等于走不通｜工业现场：新订单组合在历史数据里查不到'],
        q: '遇到语料里没有的词对，会发生什么？',
        body: '数出来的概率（最大似然估计）把没见过当成不可能。可是语料只是一小部分语言，这叫<b>零概率问题</b>。对数上表现为 \\(\\log 0=-\\infty\\)，困惑度（后面讲）变成无穷大。<br>解决办法是给没见过的组合留一点概率，叫<b>平滑</b>（smoothing）。切换句子看哪一步归零。',
        bodyS: '一本菜单里没点过"番茄炒蛋盖饭"，不代表厨房做不出来。<br>画面里红字那一行就是"从没见过"的那一步，它让整句得零分。',
        one: '一步为零，整句为零。', next: '最省事的补法是什么？',
        ex: { q: '语料里 open 出现 4 次，从未接过 spoon。\\(P(\\text{spoon}\\mid\\text{open})\\) 的数数估计是多少？', s: ['分子 0，分母 4'], a: '0' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [['bring me the cup', '见过'], ['put me the cup', '换个开头'], ['take the spoon here', '新组合']], val: 'put me the cup' }],
        draw(g, s) {
          const w = toks(s.s), ps = sentP(s.s, pMLE);
          L.row(g, w.map(x => [x, null]), 6, 6.8, { h: 1, fs: 16, cw: .25, pad: .45, max: 11.6 });
          if (s.locked) { g.text(6, 4, '整句概率 = ？', { bold: 1, fs: 22 }); return; }
          ps.forEach((p, i) => { const y = 5.3 - i * .78; g.text(4.4, y, `P(${w[i + 1]} | ${w[i]})`, { align: 'right', fs: 15, c: p ? 'ink' : 'red' }); g.text(5.5, y, frac(c2(w[i], w[i + 1]), h2(w[i])), { bold: 1, align: 'left', fs: 17, c: p ? 'ink' : 'red' }); });
          const P = prod(ps); g.text(9, 3.4, `整句 = ${P === 0 ? '0' : fmt(P, 4)}`, { bold: 1, fs: 22, c: P === 0 ? 'red' : 'green' });
        },
        info: s => { const P = prod(sentP(s.s, pMLE)); return P === 0 ? '有一步没见过，整句为 <b class="no">0</b>' : `整句概率 ${fmt(P, 4)}`; }
      },
      {
        sec: 'C 没见过', title: '每个组合先记一次',
        g: { q: '5 句语料中 the 出现 5 次，the cup 出现 3 次，词表大小 |V| = 11。每个组合都先加一次再算，P(cup | the) 变成多少？', o: ['4/6', '4/16', '3/16'], a: 1, why: '分子加 1 成为 4。分母要给词表里每个词都加 1，所以加 11，成为 16。' },
        why: ['让没见过的组合也有一点概率。', '这是考试最常让手算的平滑。', '日常：评分前先给每道菜送一票，避免零票｜工业现场：缺陷统计时给没出现过的缺陷类型留底'],
        q: '怎样让零变成不为零？',
        body: '<b>加一平滑</b>（add-one / Laplace smoothing）：每个"前词 + 后词"组合都多记 1 次。\\[P_{+1}(w\\mid h)=\\frac{C(h\\,w)+1}{C(h)+|V|}\\]\\(|V|\\) 是词表大小（这里数上 &lt;/s&gt; 是 11）。分母要加 \\(|V|\\)，才能让 \\(h\\) 后面所有词的概率加起来还是 1。它很简单，代价是给没见过的组合分走太多概率：the cup 从 0.6 掉到 0.25。',
        bodyS: '给菜单上每道菜先放一票，再数真票。没人点过的菜至少有一票，可大家都爱的那道菜比例就被稀释了。<br>切换看看柱子怎么变平。',
        one: '加一平滑：分子加 1，分母加 |V|。', next: '有没有办法不用平均分，而是借短一点的经验？',
        ex: { q: 'the 出现 5 次，从没接过 here；put 出现 1 次，从没接过 me；\\(|V|=11\\)。求加一后的 \\(P(\\text{here}\\mid\\text{the})\\) 和 \\(P(\\text{me}\\mid\\text{put})\\)。', s: ['\\(P(\\text{here}\\mid\\text{the})=(0+1)/(5+11)=1/16\\)', '\\(P(\\text{me}\\mid\\text{put})=(0+1)/(1+11)=1/12\\)'], a: '1/16 和 1/12' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '算法', opts: [[0, '只数数'], [1, '加一']], val: 1 }],
        draw(g, s, t) {
          g.text(6, 8.4, '前一个词是 the 时，各个下一个词的概率', { bold: 1, fs: 15, max: 11.4 * g.ux });
          if (s.locked) { g.text(6, 4.5, 'P(cup | the) = ？', { bold: 1, fs: 22 }); return; }
          const ws = ['cup', 'spoon', 'plate', 'here', 'me', 'put'], p = w => s.m ? pAdd1('the', w) : pMLE('the', w);
          L.hbars(g, 1, 7.4, ws.map(w => [w, p(w), s.m ? frac(c2('the', w) + 1, 16) : frac(c2('the', w), 5), c2('the', w) ? 'blue' : 'red']), { max: .6, bw: 7, lw: 2, lh: .95 });
          g.text(6, 1.1, s.m ? '红 = 从没见过，现在也有 1/16' : '红 = 从没见过，概率 0', { bold: 1, c: 'red' });
        },
        info: s => s.m ? '画面只画 6 个词，另外 5 个各 1/16 没画；11 个加起来 = 1' : '只数数：没见过的词概率为 0'
      },
      {
        sec: 'C 没见过', title: '没见过就退一步看',
        why: ['二元没见过，但单个词可能很常见。', '退回更短的上下文，比给每个词同样的份额更合理。', '日常：不认识这个菜的做法，就按这个食材的常见做法来｜工业现场：没有该型号的记录，用同系列的数据'],
        q: '二元组合没见过时，能借什么？',
        body: '<b>退回</b>（backoff）：长的组合见过就用长的；没见过就退到短一点的估计。一个常用的简单版叫 stupid backoff：\\[S(w\\mid h)=\\begin{cases}P(w\\mid h)&C(h\\,w)>0\\\\ 0.4\\cdot P(w)&\\text{否则}\\end{cases}\\]\\(P(w)=C(w)/N\\) 是单个词的频率，\\(N=24\\) 是全部词次（含 &lt;/s&gt;）。0.4 是固定的打折系数。它只给分数，不保证加起来是 1。',
        bodyS: '问路：先问"从这里去超市怎么走"；本地人没走过，就退一步问"超市一般在哪条街上"。<br>答案粗一些，总比没答案强。切换看哪里退了一步。',
        one: '长的没见过，就打折用短的。', next: '能不能不二选一，长短一起用？',
        ex: { q: '\\(C(\\text{put me})=0\\)。用 stupid backoff 求 \\(S(\\text{me}\\mid\\text{put})\\)。', s: ['me 出现 3 次，全部词次 24', '\\(P(\\text{me})=3/24=1/8\\)', '\\(0.4\\times1/8\\)'], a: '0.05' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'h', label: '词对', opts: [['the cup', 'the cup'], ['put me', 'put me'], ['take me', 'take me']], val: 'put me' }],
        draw(g, s) {
          const [a, b] = s.h.split(' '), seen = c2(a, b) > 0;
          L.row(g, [[a, 'gray'], [b, 'blue']], 6, 6.8, { h: 1, fs: 20 });
          g.text(6, 5.8, seen ? `见过 ${c2(a, b)} 次 → 用二元` : '见过 0 次 → 退回', { bold: 1, c: seen ? 'green' : 'red', fs: 17 });
          chip(g, .6, 3.3, 5, `二元  ${frac(c2(a, b), h2(a))}`, { h: 1.3, c: seen ? 'green' : null, fs: 18 });
          chip(g, 6.4, 3.3, 5, `一元  0.4 × ${frac(c1(b), TOK)}`, { h: 1.3, c: seen ? null : 'gold', fs: 18 });
          g.text(6, 1.9, `分数 = ${fmt(seen ? pMLE(a, b) : .4 * c1(b) / TOK, 3)}`, { bold: 1, fs: 22 });
        },
        info: s => { const [a, b] = s.h.split(' '); return c2(a, b) ? `C(${s.h}) = ${c2(a, b)} > 0：用二元` : `C(${s.h}) = 0：0.4 × P(${b}) = 0.4 × ${c1(b)}/${TOK}`; }
      },
      {
        sec: 'C 没见过', title: '长短一起掺着用',
        why: ['只看有没有见过太生硬，见过一次的计数也不可靠。', '按比例混合，一个总能兜底。', '日常：新餐厅的评分参考它自己和整个街区的平均｜工业现场：融合多个传感器读数，按可信度加权'],
        q: '二元和一元能按比例混合吗？',
        body: '<b>插值</b>（interpolation）：\\[\\hat P(w\\mid h)=\\lambda_2 P(w\\mid h)+\\lambda_1 P(w)\\]两个权重 \\(\\lambda_1,\\lambda_2\\) 大于等于 0 且加起来等于 1。\\(\\lambda_2\\) 大就相信前一个词，小就相信单词频率。权重用另一份没参与计数的数据来挑。拖动 \\(\\lambda_2\\)，看 cup 和没见过的词怎么变。',
        bodyS: '调鸡尾酒：两种原料按比例倒进去。多倒"看前一个词"的那种，味道就偏它；多倒"整体常见度"的那种，没见过的词也能尝到一点。',
        one: '插值：长短估计按权重相加。', next: '有了几个模型，怎么知道哪个好？',
        ex: { q: '\\(\\lambda_2=\\lambda_1=\\tfrac12\\)。\\(P(\\text{cup}\\mid\\text{the})=3/5\\)，\\(P(\\text{cup})=1/8\\)。求插值概率。', s: ['\\(\\tfrac12\\times0.6=0.3\\)', '\\(\\tfrac12\\times0.125=0.0625\\)', '相加'], a: '0.3625' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'l', label: '\\(\\lambda_2\\)（看前一个词的权重）', min: 0, max: 1, step: .05, val: .5 }],
        draw(g, s) {
          const mix = w => s.l * pMLE('the', w) + (1 - s.l) * c1(w) / TOK;
          g.text(6, 8.4, 'the 后面：混合后的概率', { bold: 1, fs: 16 });
          L.hbars(g, 1, 7.4, ['cup', 'spoon', 'plate', 'here', 'me'].map(w => [w, mix(w), fmt(mix(w), 4), c2('the', w) ? 'blue' : 'gold']), { max: .6, bw: 7, lw: 2, lh: 1.05 });
          g.text(6, 1.3, `λ₂ = ${fmt(s.l, 2)}，λ₁ = ${fmt(1 - s.l, 2)}`, { bold: 1 });
        },
        info: s => `\\(\\hat P(\\text{cup}\\mid\\text{the})=${fmt(s.l, 2)}\\times0.6+${fmt(1 - s.l, 2)}\\times0.125=${fmt(s.l * .6 + (1 - s.l) * .125, 4)}\\)`
      },
      {
        sec: 'D 评与用', title: '给模型打个分',
        g: { q: '两个模型在同一批新句子上测试：甲的困惑度是 4，乙是 8。哪个模型更好？', o: ['乙更好，数越大信息越多', '甲更好，它平均更不"惊讶"', '两个一样好，都大于 1'], a: 1, why: '困惑度可以看成每一步平均要在几个词里猜。越小，说明模型越不意外。' },
        why: ['改模型需要一个数字来判断好坏。', '这是语言模型最常用的指标。', '日常：两个输入法哪个更懂你，光凭感觉说不清｜工业现场：换了模型，要能和旧的比出高低'],
        q: '怎样用一个数评价语言模型？',
        body: '<b>困惑度</b>（perplexity）在<b>没参与计数</b>的测试句子上算：\\[\\text{PP}=P(w_1\\dots w_N)^{-1/N}\\]\\(N\\) 是预测了多少个词（含 &lt;/s&gt;）。\\(-1/N\\) 次方就是"求倒数再开 \\(N\\) 次方"。用对数写是 \\(\\text{PP}=2^{-\\frac1N\\sum\\log_2 p_i}\\)。困惑度<b>越低越好</b>。不同测试集之间的数不能直接比。',
        bodyS: '一个猜词游戏：模型每一步要从几个里蒙一个。蒙得越准，"相当于在几个里蒙"这个数越小。<br>切换甲、乙两个模型，看平均的"相当于几个"。',
        one: '困惑度越低，模型越不意外。', next: '除了打分，模型还能自己写句子吗？',
        ex: { q: '测试句有 4 个预测步，概率都是 \\(1/3\\)。困惑度？', s: ['整句概率 \\(1/81\\)', '\\((1/81)^{-1/4}=81^{1/4}\\)'], a: '3' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '模型', opts: [[0, '甲'], [1, '乙']], val: 0 }],
        draw(g, s) {
          const ps = s.m ? [1 / 8, 1 / 8, 1 / 8, 1 / 8] : [1 / 2, 1 / 4, 1 / 4, 1 / 8], N = ps.length, P = prod(ps), pp = Math.pow(P, -1 / N);
          g.text(6, 8.3, s.locked ? '测试句的 4 步概率' : `${s.m ? '乙' : '甲'}模型在测试句上的 4 步概率`, { bold: 1 });
          if (s.locked) { g.text(6, 4.5, '甲 PP = 4，乙 PP = 8。哪个好？', { bold: 1, fs: 18, max: 11 * g.ux }); return; }
          ps.forEach((p, i) => { chip(g, 1 + i * 2.6, 5.8, 2.2, `1/${Math.round(1 / p)}`, { h: 1.2, fs: 20, c: 'blue' }); });
          g.text(6, 4.3, `相乘 = 1/${Math.round(1 / P)}`, { bold: 1, fs: 18 });
          g.text(6, 2.6, `PP = ${Math.round(1 / P)} 的 4 次方根 = ${fmt(pp, 2)}`, { bold: 1, fs: 22, c: 'green' });
        },
        info: s => `每一步相当于在约 <b>${fmt(Math.pow(prod(s.m ? [1 / 8, 1 / 8, 1 / 8, 1 / 8] : [1 / 2, 1 / 4, 1 / 4, 1 / 8]), -1 / 4), 2)}</b> 个词里蒙`
      },
      {
        sec: 'D 评与用', title: '让模型自己说话',
        why: ['能看到模型到底学到了什么。', '这一步也是后面大模型生成文字的最简版。', '日常：输入法一直点第一个候选能拼出怪句子｜工业现场：按学到的动作分布生成测试序列'],
        q: '怎样从概率模型里"抽"出一句话？',
        body: '从 &lt;s&gt; 开始，按下一个词的分布<b>抽签</b>（概率大的被抽中机会大），抽到的词再当作新的"前一个词"，直到抽到 &lt;/s&gt;。这叫<b>采样</b>（sampling）。<br>一元模型只看词频，句子像撒出来的词；二元开始像话；三元大约一半整句和语料一字不差（我们用 4000 个随机种子数过：一元 0%、二元约 6%、三元约 50%）。语料只有 30 句，这些数只对它成立。换个种子看别的句子。',
        bodyS: '转盘抽词：每个词占的扇区大小就是它的概率。转一次得一个词，再换一个转盘接着转。<br>看得越远的转盘，越像照着原话念。',
        one: '看得越远越通顺，也越像背语料。', next: '有了能打分的模型，能不能判断一句话的好坏情绪？',
        ex: { q: '"前一个词是 the"时下一个词：cup 3/5、spoon 1/5、plate 1/5。随机数 0.7 落在哪个词（按这个顺序排）？', s: ['cup 占 0 到 0.6', 'spoon 占 0.6 到 0.8', 'plate 占 0.8 到 1'], a: 'spoon' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'n', label: 'N 元', opts: [[1, '一元'], [2, '二元'], [3, '三元']], val: 2 }, { type: 'button', label: '换一批', on(s) { s.seed += 5; } }],
        init(s) { s.seed = 1; },
        draw(g, s) {
          g.text(6, 8.4, `${['一元', '二元', '三元'][s.n - 1]}模型抽出的 4 句话`, { bold: 1, fs: 16 });
          range(4, i => { const t = sample(s.n, s.seed + i), inC = L.corpus.includes(t); chip(g, .4, 6.3 - i * 1.55, 11.2, t, { h: 1.1, fs: 17, c: inC ? 'gold' : 'blue' }); });
          g.text(6, .7, '黄框：和语料里某句一字不差', { c: 'mut' });
        },
        info: s => `这 4 句里照搬语料 ${range(4, i => sample(s.n, s.seed + i)).filter(x => L.corpus.includes(x)).length} 句`
      }
    ],
    quiz: [
      { q: '二元模型里，P(cup | the) 的分母是什么？', o: ['the 在语料中出现的次数', '语料里全部词的总次数', 'cup 在语料中出现的次数', '词表里不同词的个数'], a: 0, e: '只看 the 出现过的那些位置，分母是前一个词的次数。' },
      { q: '为什么程序里把概率换成对数来加？', o: ['对数相加能让句子的概率值变得更大', '对数能让没见过的词对概率不再是零', '对数能省掉句首句尾的两个记号', '长连乘会下溢成零，对数相加不会'], a: 3, e: '对数只改变数的写法：乘变加，避开下溢。概率大小顺序不变，零依然是负无穷。' },
      { q: '加一平滑公式里分母为什么加上词表大小？', o: ['让分母比分子大，结果永远小于一', '分子给每个词加了一次，和要对得上', '弥补语料里缺少的句首和句尾记号', '让常见的词对得到更大的概率份额'], a: 1, e: '每个可能的下一个词分子都加了 1，一共加了词表大小那么多，分母同样加才能保证总和为 1。' },
      { q: '困惑度在什么上计算才有意义？', o: ['拿来数数估计概率的那批训练句子', '人工挑出的概率很高的几句话', '没参与数数估计的另一批测试句子', '词表里按字母排序的全部单词'], a: 2, e: '在训练数据上算会偏乐观，模型见过答案。' },
      { q: '把 n 从 2 提到 4，最直接的后果是什么？', o: ['词表大小会跟着增加许多', '很多组合在语料里再也见不到', '每个词的频率估计变得更准', '句首记号从此以后不再需要另外补充'], a: 1, e: '历史越长，能匹配上的计数越少，零概率越多。词表不受 n 影响。' },
      { q: '二元组合没见过时，stupid backoff 怎么做？', o: ['把分子加一、分母加词表大小', '直接把这个词对的分数记为零', '整句换一个别的起始词再算一次', '用单个词的频率乘一个打折系数'], a: 3, e: '退回到一元估计并乘 0.4，这里不涉及分子加一。' }
    ],
    drills: [
      {
        q: '语料：we see the dog / we see the cat / the dog runs。补上 &lt;s&gt; 和 &lt;/s&gt;。求二元模型下整句 we see the dog 的概率。', en: 'Corpus: "we see the dog", "we see the cat", "the dog runs". Add &lt;s&gt; and &lt;/s&gt;. Compute the bigram probability of "we see the dog".',
        s: ['\\(C(\\langle s\\rangle)=3\\)，其中 we 开头 2 次：\\(2/3\\)', '\\(P(\\text{see}\\mid\\text{we})=2/2\\)，\\(P(\\text{the}\\mid\\text{see})=2/2\\)', 'the 出现 3 次，接 dog 2 次：\\(2/3\\)', 'dog 出现 2 次，后面是 &lt;/s&gt; 1 次、runs 1 次：\\(1/2\\)', '\\(\\frac23\\times1\\times1\\times\\frac23\\times\\frac12\\)'], a: '2/9'
      },
      {
        q: '沿用上题语料。词表（含 &lt;/s&gt;，不含 &lt;s&gt;）有 7 个词。用加一平滑求 \\(P(\\text{dog}\\mid\\text{the})\\) 和 \\(P(\\text{runs}\\mid\\text{the})\\)。', en: 'Same corpus. The vocabulary (including &lt;/s&gt;, excluding &lt;s&gt;) has 7 words. With add-one smoothing compute P(dog | the) and P(runs | the).',
        s: ['词表：we、see、the、dog、cat、runs、&lt;/s&gt;，共 7 个', '\\(C(\\text{the})=3\\)，the dog 2 次，the runs 0 次', '\\((2+1)/(3+7)\\) 和 \\((0+1)/(3+7)\\)'], a: '3/10 和 1/10'
      },
      {
        q: '一段测试文本有 4 个预测步，模型给出的概率为 \\(1/4,\\ 1/8,\\ 1/32,\\ 1/64\\)。求以 2 为底的对数和与困惑度。', en: 'A test text has 4 prediction steps with model probabilities 1/4, 1/8, 1/32, 1/64. Compute the sum of base-2 logs and the perplexity.',
        s: ['对数：−2、−3、−5、−6，和为 −16', '平均每步 −4', '\\(\\text{PP}=2^{-(-16)/4}=2^{4}\\)'], a: '和 −16，困惑度 16'
      },
      {
        q: '\\(\\lambda_2=0.8,\\ \\lambda_1=0.2\\)。二元估计 \\(P(\\text{here}\\mid\\text{put})=0\\)，一元估计 \\(P(\\text{here})=0.05\\)。求插值概率。', en: 'λ2 = 0.8, λ1 = 0.2, P(here | put) = 0 (bigram), P(here) = 0.05 (unigram). Compute the interpolated probability.',
        s: ['\\(0.8\\times0=0\\)', '\\(0.2\\times0.05\\)'], a: '0.01'
      }
    ],
    summary: [
      { t: '二元模型', d: '下一个词只看前一个词，概率靠数数。', f: 'P(w\\mid h)=C(h\\,w)/C(h)' },
      { t: '整句与对数', d: '连乘变连加，避免下溢。', f: '\\log P=\\sum_i \\log P(w_i\\mid w_{i-1})' },
      { t: '加一平滑', d: '分子加一，分母加词表大小。', f: '(C(h\\,w)+1)/(C(h)+|V|)' },
      { t: '退回与插值', d: '没见过就打折用短的，或长短按权重混合。', f: '\\lambda_2 P(w\\mid h)+\\lambda_1 P(w)' },
      { t: '困惑度', d: '在没见过的数据上算，越低越好。', f: 'PP=P(w_1\\dots w_N)^{-1/N}' }
    ],
    read: [
      { b: 'jm', s: '第 3 章 N-gram Language Models', t: '数数估计、平滑、退回、插值、困惑度和采样' }
    ]
  });
})();
