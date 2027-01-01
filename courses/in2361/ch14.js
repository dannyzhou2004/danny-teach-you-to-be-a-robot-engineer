/* IN2361 第 14 章：机器翻译。难点 → 统计翻译 → 神经翻译 → 评分 */
(function () {
  const { fmt, range } = LA, L = LIB_in2361, chip = L.chip;
  const R = String.raw;
  const VIEW = { x: [0, 12], y: [0, 9] };
  /* IBM 模型 1（不含空词）：从均匀分布出发做 k 轮 */
  const PAIRS = [[['red', 'cup'], ['红', '杯']], [['cup'], ['杯']]];
  const ibm = k => {
    const E = [...new Set(PAIRS.flatMap(p => p[0]))], F = [...new Set(PAIRS.flatMap(p => p[1]))];
    let t = {}; E.forEach(e => F.forEach(f => (t[f + '|' + e] = 1 / F.length)));
    for (let r = 0; r < k; r++) {
      const c = {}, tot = {};
      PAIRS.forEach(([es, fs]) => fs.forEach(f => { const z = es.reduce((a, e) => a + t[f + '|' + e], 0); es.forEach(e => { const x = t[f + '|' + e] / z; c[f + '|' + e] = (c[f + '|' + e] || 0) + x; tot[e] = (tot[e] || 0) + x; }); }));
      E.forEach(e => F.forEach(f => (t[f + '|' + e] = (c[f + '|' + e] || 0) / tot[e])));
    }
    return { t, E, F };
  };
  /* 束搜索的玩具树：路径概率相乘 */
  const TREE = { '': [['the', .5], ['a', .4]], the: [['cup', .3], ['mug', .25]], a: [['cup', .8], ['mug', .1]] };
  const beam = k => {
    let beams = [{ w: [], p: 1 }];
    for (let d = 0; d < 2; d++) {
      const next = [];
      beams.forEach(b => (TREE[b.w.join(' ')] || []).forEach(([w, p]) => next.push({ w: [...b.w, w], p: b.p * p })));
      beams = next.sort((x, y) => y.p - x.p).slice(0, k);
    }
    return beams;
  };
  /* BLEU 用的 1 元修正精度 */
  const clip = (c, r) => { const rc = {}; L.words(r).forEach(w => (rc[w] = (rc[w] || 0) + 1)); const used = {}; return L.words(c).map(w => { used[w] = (used[w] || 0) + 1; return used[w] <= (rc[w] || 0); }); };
  const BP = (c, r) => (c > r ? 1 : Math.exp(1 - r / c));

  RCI.chapter(14, {
    title: '机器翻译', en: 'Machine Translation',
    intro: {
      need: '第 2 章的语言模型、第 11 章的注意力。学完本章，机器人能听懂换了语言说的指令，你也能看懂翻译系统怎么打分。',
      goals: ['举出翻译难在哪里', '说清噪声信道和对齐', '手算 IBM 模型 1 的一轮', '手算束宽为 2 的束搜索', '计算简单的 BLEU']
    },
    steps: [
      {
        sec: 'A 难处', title: '能不能逐词换',
        why: ['指令可能是别的语言说的。', '每种语言都有自己的说话习惯。', '日常：看外文菜单｜工业现场：进口设备只带外文手册'],
        q: '把每个词查字典换掉，为什么不够？',
        g: { q: '英语 the cup on the table（桌子上的杯子）逐词换成中文是"这个杯子上这个桌子"。问题主要出在哪？', o: ['词典里查不到 cup 和 table 这两个词', '两种语言的词序不同', '中文里没有可以对应 the 的量词'], a: 1, why: '英语把地点放在名词后面，中文放在前面，顺序得调整。' },
        body: '<b>机器翻译</b>（machine translation，MT）难在：<b>词序</b>不同；<b>一词多译</b>（table 可以是桌子、表格）；有时一个词要译成好几个词，或者根本不译（the、a 在中文里常省略）。点按钮比较逐词和正确译法。',
        bodyS: '两种语言像两套积木，零件不一样大、拼法也不一样，不能一块换一块。',
        one: '词序和一词多译让逐词替换失败。', next: '怎样让机器自己学到这些规律？',
        ex: { q: 'a cup of hot tea 译成"一杯热茶"。哪个英语词没有对应的汉字？', s: ['of 只是连接'], a: 'of' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '译法', opts: [[0, '逐词换'], [1, '调整后']], val: 0 }],
        draw(g, s) {
          g.text(6, 7.6, 'the cup on the table', { bold: 1, fs: 20 });
          const v = s.locked ? null : s.s ? ['桌子', '上', '的', '杯子'] : ['这个', '杯子', '上', '这个', '桌子'];
          if (v) L.row(g, v.map(w => [w, s.s ? 'green' : 'red']), 6, 4.2, { h: 1.3, fs: 20, min: 1.4 });
        },
        info: s => (s.locked ? '先猜一猜' : s.s ? '顺序重排，the 省略' : '逐词换，读不通')
      },
      {
        sec: 'A 难处', title: '同一个词，多种译法',
        why: ['选错译词意思全变。', '要看整句来定。', '日常："打"对应英语的好几个动词｜工业现场：table 在文档里可能是表格不是桌子'],
        q: '一个词有好几种译法时，靠什么选？',
        body: '这和第 10 章的词义消歧是一类问题：看上下文。table 在 sit at the table（坐在桌边）里译"桌子"，在 see the table on page 3（见第 3 页的表格）里译"表格"。现代翻译模型不单独做消歧，让上下文向量（第 11 章）直接影响译词。切换两句。',
        bodyS: '翻译就像接话：得看前面说了什么，才知道这个词该译哪一个。',
        one: '译词要看上下文。', next: '早期的做法是怎么组织这些信息的？',
        ex: { q: 'see the table on page 3 里，table 应译什么？靠哪个词判断？', s: ['page 提示文档'], a: '表格' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [[0, '第 1 句'], [1, '第 2 句']], val: 0 }],
        draw(g, s) {
          const t = s.s ? 'see the table on page 3' : 'sit at the table';
          L.flow2(g, t.split(' ').map(w => [w, w === 'table' ? 'gold' : null]), 6, 7);
          chip(g, 4, 3, 4, s.s ? '表格' : '桌子', { h: 1.6, fs: 28, c: 'green' });
        },
        info: s => `table → ${s.s ? '表格' : '桌子'}`
      },
      {
        sec: 'B 统计翻译', title: '两个模型相乘',
        why: ['翻译要同时忠实和通顺。', '分开学两件事比较容易。', '日常：先看意思对不对，再看念起来顺不顺｜工业现场：先检查零件对不对，再看装得顺不顺'],
        q: '统计翻译怎么给一个译文打分？',
        body: R`<b>噪声信道</b>模型：把外语句 \(f\) 译成 \(e\)，要找\[\hat e=\arg\max_e P(f\mid e)\,P(e)\]\(P(f\mid e)\) 是<b>翻译模型</b>（忠实：从 e 能"解释"出 f 吗），\(P(e)\) 是<b>语言模型</b>（通顺，第 2 章的东西）。本课例子里 \(f\) 是中文，\(e\) 是英语。这是第 3 章贝叶斯公式的又一次使用。拖动甲的忠实分看胜者。`,
        bodyS: '一位裁判看"意思对不对"，一位看"话顺不顺"，两个分数乘起来，谁高谁赢。',
        one: '忠实乘通顺，取最大。', next: '翻译模型里的概率，从哪里学？',
        ex: { q: '甲：P(f|e)=0.2，P(e)=0.01。乙：0.05，0.1。谁分高？', s: ['甲 0.002，乙 0.005'], a: '乙' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'f', label: '甲的忠实分（百分之）', min: 10, max: 90, step: 10, val: 40 }],
        draw(g, s) {
          const A = [s.f / 100, .02], B = [.1, .09], pa = A[0] * A[1], pb = B[0] * B[1];
          [['甲：意思对，不顺', A, pa], ['乙：顺，漏意思', B, pb]].forEach(([n, x, p], i) => {
            g.text(1, 7.6 - i * 3, n, { align: 'left', bold: 1, fs: 17 });
            if (!s.locked) g.text(1, 6.6 - i * 3, `${fmt(x[0], 2)} × ${fmt(x[1], 2)} = ${fmt(p, 4)}`, { align: 'left', bold: 1, fs: 18, c: p === Math.max(pa, pb) ? 'green' : 'mut' });
          });
        },
        info: s => (s.locked ? '先猜一猜' : `甲的总分 ${fmt(s.f / 100 * .02, 4)}，乙 0.009`)
      },
      {
        sec: 'B 统计翻译', title: '词和词怎样对上',
        why: ['训练只给成对的句子，不告诉哪个词对哪个词。', '对上了才能数出翻译概率。', '日常：看双语菜单猜哪个词是哪道菜｜工业现场：对照中英两版手册猜术语对应'],
        q: '对齐是什么？',
        body: '<b>对齐</b>（alignment）：记录每个外语词 \\(f\\)（本例是中文）来自哪个英语词 \\(e\\)。它是<b>隐藏</b>的，语料里没有。IBM 模型 1 假定每个词的对应互相独立，且先不管词序。语料里有两个句对：red cup ↔ 红 杯，cup ↔ 杯。画面只画第一个；第二个里 cup 单独出现，所以"杯"多半对 cup。切换两种对齐，数"杯"有没有对上 cup。',
        bodyS: '两排词，用线连起来。连错线，学出来的词典也错。',
        one: '对齐：每个外语词来自哪个英语词。', next: '没有对齐怎么学？从猜测开始反复修。',
        ex: { q: '英语 2 个词、中文 2 个词，每个中文词任选一个英语词。对齐方式几种？', s: ['2 × 2'], a: '4' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'a', label: '对齐', opts: [[0, '直连'], [1, '交叉']], val: 0 }],
        draw(g, s) {
          chip(g, 2.4, 6.2, 2, 'red', { h: 1.2, fs: 20 }); chip(g, 7.6, 6.2, 2, 'cup', { h: 1.2, fs: 20, c: 'gold' });
          chip(g, 2.4, 2.2, 2, '红', { h: 1.2, fs: 20 }); chip(g, 7.6, 2.2, 2, '杯', { h: 1.2, fs: 20, c: 'gold' });
          const m = s.a ? [[3.4, 8.6], [8.6, 3.4]] : [[3.4, 3.4], [8.6, 8.6]];
          m.forEach(([a, b]) => g.line(a, 6.1, b, 3.5, { c: s.a ? 'red' : 'green', w: 3 }));
        },
        info: s => (s.a ? '"杯"连到了 red，与第二个句对冲突' : '"杯"连到 cup，和第二个句对一致')
      },
      {
        sec: 'B 统计翻译', title: 'IBM 模型 1：猜、数、改',
        noterm: ['归一化'],
        why: ['这是考试常考的手算。', '只给成对的句子，没人告诉哪个词对哪个词。', '日常：只看双语路牌学外语｜工业现场：只有两套系统的记录，没有字段对照表'],
        q: '怎样一轮一轮学出翻译概率？',
        g: { q: '句对 1：red cup ↔ 红 杯；句对 2：cup ↔ 杯。从均匀分布开始做几轮以后，t(杯|cup) 会怎样？', o: ['一直保持 0.5 不变', '越来越接近 1', '越来越接近 0'], a: 1, why: '第二个句对只有 cup 能解释"杯"，次数一轮轮累积过去。' },
        body: R`<b>EM 算法</b>反复两步。<b>E 步</b>：按当前概率，把每个外语词（本例是中文）分给这一句里的英语词，权重 \[\frac{t(f\mid e)}{\sum_{e'}t(f\mid e')}\]（\(e'\) 跑遍这一句的英语词），累加成期望次数。<b>M 步</b>：把每个英语词的次数归一化，得到新的 \(t\)。拖动轮数。本课省去了对空词（NULL）的对齐。`,
        bodyS: '一开始瞎猜：红和杯各一半。看到"cup↔杯"这句，就知道杯更该给 cup，剩下的红只好给 red。',
        one: 'E 步分配次数，M 步归一化。', next: '后来的办法不再把对齐单独学。',
        ex: { q: '从均匀分布开始做完第 1 轮，t(杯|cup) 是多少？', s: ['E 步，句对 1：红、杯各向 red、cup 分 0.5', 'E 步，句对 2："杯"整个 1 分给 cup', 'cup 的次数：红 0.5，杯 0.5 + 1 = 1.5', 'M 步：1.5 ÷ (0.5 + 1.5)'], a: '0.75' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'k', label: '做几轮', min: 0, max: 5, step: 1, val: 3 }],
        draw(g, s) {
          const { t, E, F } = ibm(s.locked ? 0 : s.k);
          F.forEach((f, j) => g.text(5 + j * 2.4, 7.8, `t(${f}|·)`, { bold: 1, c: 'mut' }));
          E.forEach((e, i) => { g.text(2.4, 6.4 - i * 1.6, e, { bold: 1, fs: 20 }); F.forEach((f, j) => { const v = t[f + '|' + e]; g.rect(4 + j * 2.4, 5.8 - i * 1.6, 2, 1.3, { fill: 'blue', fa: .08 + v * .7, c: 'line', r: 6 }); g.text(5 + j * 2.4, 6.45 - i * 1.6, fmt(v, 3), { bold: 1, fs: 20, bg: false }); }); });
          g.text(6, 1.6, '颜色越浓概率越大', { c: 'mut' });
        },
        info: s => (s.locked ? '先猜一猜' : `第 ${s.k} 轮：t(杯|cup) = ${fmt(ibm(s.k).t['杯|cup'], 3)}`)
      },
      {
        sec: 'C 神经翻译', title: '读完再写',
        why: ['把对齐、语言模型都放进一个网络，一起训练。', '这是现在翻译系统的基本结构。', '日常：先听懂整句，再用另一种语言说出来｜工业现场：传感器读成状态，再从状态生成指令'],
        q: '神经翻译的结构是什么？',
        body: '<b>编码器-解码器</b>（encoder-decoder）：编码器读整句原文，得到每个位置的向量；解码器一个词一个词写译文，写每个词时看编码器给的向量和自己已写的部分。解码器这边用因果掩码（第 11 章）。拖动看写到第几个词。',
        bodyS: '一个人负责读懂，一个人负责写；写的人随时可以回头问读的人"这里说的是什么"。',
        one: '编码器读，解码器逐词写。', next: '解码器写某个词时，该看原文哪里？',
        ex: { q: '解码器写第 3 个词时，已经写好的目标词可看几个？', s: ['前面 2 个'], a: '2' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'i', label: '正在写第几个词', min: 1, max: 3, step: 1, val: 2 }],
        draw(g, s) {
          chip(g, 1, 5.6, 3, '编码器', { h: 1.6, fs: 20, c: 'blue' }); chip(g, 8, 5.6, 3, '解码器', { h: 1.6, fs: 20, c: 'gold' });
          g.arrow(4.1, 6.4, 7.9, 6.4, { c: 'mut', w: 2 });
          L.row(g, ['the', 'red', 'cup'].map(w => [w, 'blue']), 2.5, 3, { h: 1, max: 4.4, min: 1.1 });
          L.row(g, ['红', '杯', '子'].map((w, i) => [i < s.i - 1 ? w : i === s.i - 1 ? '?' : '…', i === s.i - 1 ? 'gold' : null]), 9.5, 3, { h: 1, max: 4.4, min: 1.1 });
          g.text(6, 1.2, `已写 ${s.i - 1} 个词`, { bold: 1 });
        },
        info: s => `生成第 ${s.i} 个词`
      },
      {
        sec: 'C 神经翻译', title: '注意力就是软对齐',
        why: ['让解码器每步挑着看原文。', '它天然给出一张对齐表。', '日常：翻译时手指点着原文某处｜工业现场：操作时查看对应步骤的图纸'],
        q: '写中文词时，网络在看英文哪里？',
        g: { q: '把 the red cup 译成"红 色 杯"。写"杯"时，注意力权重最集中在哪个英文词上？', o: ['cup', 'the', 'red'], a: 0, why: '"杯"的含义来自 cup，权重应当集中在那里。' },
        body: R`解码器写第 \(j\) 个词时，用自己的状态作<b>查询</b>，编码器各位置作<b>键和值</b>（第 11 章）。权重 \(a_{ij}\) 就是"第 \(j\) 个译词有多少来自第 \(i\) 个原词"。它是<b>软对齐</b>：概率而非硬连线。画面的权重是手工设定的示意。点按钮换译词。`,
        bodyS: '写每个中文词前，扫一眼英文，哪个词最有关就看得最久。',
        one: '注意力权重是一张软的对齐表。', next: '解码时一步选一个最好的词，一定最好吗？',
        ex: { q: '某个译词对三个原词的权重是 0.1、0.2、0.7。它主要来自第几个原词？', s: ['权重最大'], a: '第 3 个' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'j', label: '译词', opts: [[0, '红'], [1, '色'], [2, '杯']], val: 0 }],
        draw(g, s) {
          const src = ['the', 'red', 'cup'], tgt = ['红', '色', '杯'];
          src.forEach((w, i) => g.text(4.2 + i * 2.4, 7.6, w, { bold: 1, fs: 18 }));
          const W = [[.03, .94, .03], [.05, .85, .10], [.02, .08, .90]];
          tgt.forEach((t, j) => { g.text(2.2, 6.3 - j * 1.6, t, { bold: 1, fs: 22, c: !s.locked && j === s.j ? 'gold' : 'ink' }); src.forEach((_, i) => { g.rect(3.2 + i * 2.4, 5.7 - j * 1.6, 2, 1.2, { fill: 'gold', fa: s.locked ? 0 : .05 + W[j][i] * .8, c: j === s.j && !s.locked ? 'gold' : 'line', r: 6 }); if (!s.locked) g.text(4.2 + i * 2.4, 6.3 - j * 1.6, fmt(W[j][i], 2), { bold: 1, bg: false }); }); });
        },
        info: s => (s.locked ? '先猜一猜' : `每行的权重加起来是 1`)
      },
      {
        sec: 'C 神经翻译', title: '一步步怎么挑词',
        why: ['译文是一个词一个词写出来的。', '可能的句子多到试不完。', '日常：走陌生的路，每个路口都要选｜工业现场：加工路线的组合多到排不完'],
        q: '解码时怎样在"贪心"和"穷举"之间折中？',
        g: { q: '第一步：the 概率 0.5，a 概率 0.4。the 后面最好的是 0.3，a 后面最好的是 0.8。每步只选最好（贪心）能得到整体最好的句子吗？', o: ['能，第一步挑最大的就够了', '能，乘法和先后顺序没有关系', '不能，a 那条路乘起来更大'], a: 2, why: '贪心走 the，得 0.5×0.3=0.15；a 这条 0.4×0.8=0.32 更高。' },
        body: R`<b>束搜索</b>（beam search）：每步保留概率最高的 \(k\) 条部分译文（\(k\) 是束宽），对每条都扩展，再挑前 \(k\) 条。概率按步相乘（程序里用对数相加）。\(k=1\) 就是贪心。束宽越大越可能找到好句子，但更慢，也不保证找到全局最好。切换束宽。`,
        bodyS: '同时记着几条有希望的路，走一步淘汰最差的，避免一开始就押错。',
        one: '束搜索保留前 k 条部分译文。', next: '翻出来的译文，怎样打分？',
        ex: { q: '束宽 2，两条路分数 0.6 和 0.3，下一步最好扩展 0.4 和 0.9。哪条最终更高？', s: ['0.6×0.4=0.24', '0.3×0.9=0.27'], a: '第 2 条，0.27' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '束宽', opts: [[1, '1（贪心）'], [2, '2']], val: 1 }],
        draw(g, s) {
          const best = beam(s.locked ? 1 : s.k), keep = best.map(b => b.w.join(' '));
          const Y = [6.9, 2.6];
          TREE[''].forEach(([w, p], i) => {
            chip(g, 1, Y[i] - .5, 1.6, `${w} ${p}`, { h: 1, c: 'blue' });
            TREE[w].forEach(([u, q], j) => { const yy = Y[i] + .8 - j * 1.6; g.line(2.7, Y[i], 4.6, yy, { c: 'line' }); const k = `${w} ${u}`, on = !s.locked && keep.includes(k); chip(g, 4.7, yy - .5, 1.9, `${u} ${q}`, { h: 1, c: on ? 'green' : null }); if (!s.locked) g.text(7.2, yy, `${p}×${q} = ${fmt(p * q, 2)}`, { align: 'left', bold: 1, c: on ? 'green' : 'mut' }); });
          });
        },
        info: s => (s.locked ? '先猜一猜' : `最好的是 <b>${beam(s.k)[0].w.join(' ')}</b>，概率 ${fmt(beam(s.k)[0].p, 2)}`)
      },
      {
        sec: 'D 评分', title: 'BLEU：和参考比重合',
        why: ['人工评分又贵又慢。', '要一个自动、可重复的分数。', '日常：和标准答案比对打分｜工业现场：自动与图纸比对偏差'],
        q: '机器怎样给译文打分？',
        g: { q: '参考译文是 the cup is here。候选是 the the the the。按"出现在参考里的词算对"会得 4/4。怎么堵这个漏洞？', o: ['长度比参考短的句子一律记零分处理', '每个词最多按参考里的次数算', '只检查第一个词和最后一个词对不对'], a: 1, why: '参考里 the 只出现 1 次，多出来的不算。' },
        body: R`<b>BLEU</b> 比较译文和参考译文的 N 元组重合。<b>修正精度</b>：每个词最多按参考里出现的次数计（裁剪）。通常对 1 到 4 元精度取几何平均，再乘<b>长度惩罚</b>：\[\text{BLEU}=BP\cdot\exp\left(\frac1N\sum_{n=1}^N\ln p_n\right)\]切换候选看 1 元精度（画面只算 1 元）。<br>这一步简化了什么：原本的 BLEU 在整个测试集上把各句的匹配数和总数先累加再相除，不是一句一句算；参考译文也可以有好几条。`,
        bodyS: '抄对的词才给分，同一个词抄多了不重复给。',
        one: 'BLEU：裁剪后的 N 元精度乘长度惩罚。', next: '只算精度会让短句占便宜，怎么办？',
        ex: { q: '参考 put it here，候选 here here。1 元修正精度？', s: ['here 参考里 1 次，最多算 1'], a: '1/2' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'c', label: '候选', opts: [[0, '全是 the'], [1, '较像']], val: 0 }],
        draw(g, s) {
          const ref = 'the cup is here', c = s.c ? 'the cup here' : 'the the the the', ok = clip(c, ref);
          g.text(6, 8, `参考：${ref}`, { bold: 1, fs: 18 });
          L.row(g, L.words(c).map((w, i) => [w, s.locked ? null : ok[i] ? 'green' : 'red']), 6, 5, { h: 1.3, fs: 20, min: 1.4 });
          if (!s.locked) g.text(6, 2.6, `p₁ = ${ok.filter(Boolean).length}/${ok.length}`, { bold: 1, fs: 26, c: 'gold' });
        },
        info: s => (s.locked ? '先猜一猜' : '绿色计分，红色超出参考次数')
      },
      {
        sec: 'D 评分', title: '太短要扣分',
        why: ['只说一个对的词，精度就是 100%。', '需要惩罚过短的译文。', '日常：交半页作文不能因为没错字拿满分｜工业现场：漏检项目不能算通过'],
        q: '长度惩罚怎么算？',
        body: R`\(c\) 是候选长度，\(r\) 是参考长度：\[BP=\begin{cases}1&c>r\\ e^{\,1-r/c}&c\le r\end{cases}\]太短时 BP 小于 1。这一步简化了什么：原本在整个测试集上累加匹配数和长度，再算一次；有几条参考时，\(r\) 取长度最接近候选的那条。BLEU 只是参考重合度：换一种说法可能分低却是好译文，所以一般和人工评价一起看。拖动候选长度。`,
        bodyS: '话说得比别人短，每少一截就打一个折扣。',
        one: '短译文要打折。', next: '翻译之外，一个大模型还能做很多事。',
        ex: { q: '参考长 6，候选长 3。BP？', s: [R`\(e^{1-6/3}=e^{-1}\)`], a: '约 0.368' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'c', label: '候选长度', min: 1, max: 9, step: 1, val: 5 }],
        draw(g, s) {
          const rl = 6, X = v => 1.2 + (v - 1) / 8 * 9.6, Y = v => 1.6 + v * 5.4;
          g.arrow(1.2, 1.6, 11.4, 1.6, { c: 'mut' }); g.arrow(1.2, 1.6, 1.2, 8, { c: 'mut' });
          g.path(range(81, i => { const v = 1 + i / 10; return [X(v), Y(BP(v, rl))]; }), { c: 'blue', w: 3 });
          g.line(X(rl), 1.6, X(rl), 7, { c: 'mut', dash: [4, 4] }); g.text(X(rl), 1, '参考长 6', { c: 'mut' });
          g.rect(X(s.c) - .15, Y(BP(s.c, rl)) - .15, .3, .3, { fill: 'gold', c: null, r: 5 });
          g.text(6, 8.4, `BP(${s.c}) = ${fmt(BP(s.c, rl), 3)}`, { bold: 1, fs: 20, c: 'gold' });
        },
        info: s => (s.c > 6 ? '比参考长，不扣分' : '不长于参考，按公式打折')
      }
    ],
    quiz: [
      { q: '噪声信道翻译里，语言模型 P(e) 负责什么？', o: ['检查译文是否忠于原文', '检查译文是否通顺', '把原文分成词', '给每个词标注词性'], a: 1, e: '忠实是翻译模型的事。' },
      { q: 'IBM 模型 1 的 E 步做什么？', o: ['按当前概率分配期望次数', '把次数归一化成新的概率', '删掉出现次数少的词对', '把译文按词序重新排列'], a: 0, e: 'M 步才归一化。' },
      { q: '束宽等于 1 的束搜索等价于什么？', o: ['穷举所有可能的译文', '随机抽样一条译文', '每步只选当前最好的贪心', '从后往前倒着生成'], a: 2, e: '只留一条。' },
      { q: 'BLEU 对 N 元精度做裁剪是为了防止什么？', o: ['译文比参考长很多', '参考译文里出现错别字', '词序和参考完全一致', '重复一个对的词骗分'], a: 3, e: '最多按参考次数计。' },
      { q: '翻译里的注意力权重可以理解成什么？', o: ['译词与原词的软对齐', '两种语言的词典大小', '整句的语法树深度', '模型的训练轮数'], a: 0, e: '概率形式的对齐。' }
    ],
    drills: [
      { q: 'IBM 模型 1（无空词）：句对 ① big box ↔ 大 箱；② big door ↔ 大 门。从均匀分布开始，第二轮结束后 t(大|big) 是多少？', en: 'IBM Model 1 without NULL on two sentence pairs, big box / da xiang and big door / da men (pinyin for the Chinese words above), starting uniform. What is t(da | big) after two iterations?', s: ['第 1 轮后：big 的次数 大 1、箱 0.5、门 0.5，故 t(大|big)=0.5，t(大|box)=0.5，t(箱|box)=0.5', '第 2 轮分配"大"：big、box 各 0.5；"箱"：big 1/3、box 2/3（"门"同理）', 'big 次数：大 1、箱 1/3、门 1/3，归一化 1÷(5/3)'], a: '0.6' },
      { q: '束宽 2。第一步 A 0.55、B 0.45；A 后面 x 0.4、y 0.35；B 后面 z 0.8。比较贪心和束搜索的结果。', en: 'Beam width 2: first A 0.55, B 0.45; after A x 0.4, y 0.35; after B z 0.8. Compare greedy and beam search.', s: ['贪心：A x = 0.22', '束宽 2：候选 A x 0.22、A y 0.1925、B z 0.36'], a: '贪心 A x（0.22），束搜索 B z（0.36）' },
      { q: '参考译文 bring me the red cup now（6 个词），候选 bring the red cup。求 BLEU-2（两种精度的几何平均）。', en: 'Reference “bring me the red cup now”, candidate “bring the red cup”. Compute BLEU-2.', s: [R`\(p_1=4/4=1\)`, '二元组：bring the 不在参考里；the red、red cup 在：p₂ = 2/3', R`\(BP=e^{1-6/4}=e^{-0.5}\approx0.607\)`, R`\(0.607\times\sqrt{1\times2/3}\)`], a: '约 0.495' }
    ],
    summary: [
      { t: '难处', d: '词序和一词多译让逐词替换失败。' },
      { t: '噪声信道', d: '忠实乘通顺。', f: R`\hat e=\arg\max_e P(f\mid e)P(e)` },
      { t: 'IBM 模型 1', d: '用 EM 从句对学对齐概率。' },
      { t: '神经翻译', d: '编码器读，解码器写；注意力是软对齐。' },
      { t: '束搜索与 BLEU', d: '保留前 k 条；裁剪精度乘长度惩罚。' }
    ],
    read: [{ b: 'jm', s: '第 13 章 Machine Translation', t: '编码器解码器、束搜索和评价。' }]
  });
})();
