/* IN2361 第 7 章：句法分析。CKY 三角表 → 带概率的规则 → 概率 CKY → 词汇化 → 括号评分 */
(function () {
  const { fmt, range } = LA, L = LIB_in2361, chip = L.chip, tree = L.tree;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const W = ['move', 'the', 'box', 'with', 'handles'];
  const LEX = { move: [['V', 1]], the: [['Det', 1]], box: [['N', 1]], with: [['P', 1]], handles: [['NP', .3]] };
  const BIN = [['VP', 'V', 'NP', .6], ['VP', 'VP', 'PP', .4], ['NP', 'Det', 'N', .5], ['NP', 'NP', 'PP', .2], ['PP', 'P', 'NP', 1]];
  /* 带概率的 CKY：chart['i,j'][类别] = {p, k, l, r, n}，n 是拆法个数 */
  const CHART = (() => {
    const c = {};
    range(W.length, i => { c[`${i},${i + 1}`] = {}; LEX[W[i]].forEach(([A, p]) => (c[`${i},${i + 1}`][A] = { p, word: W[i] })); });
    for (let len = 2; len <= W.length; len++) for (let i = 0; i + len <= W.length; i++) {
      const j = i + len, cell = (c[`${i},${j}`] = {});
      for (let k = i + 1; k < j; k++) BIN.forEach(([A, B, C, q]) => {
        const l = c[`${i},${k}`][B], r = c[`${k},${j}`][C];
        if (!l || !r) return;
        const p = q * l.p * r.p;
        if (!cell[A]) cell[A] = { p: 0, n: 0, all: [] };
        cell[A].n++; cell[A].all.push({ k, B, C, q, p });
        if (p > cell[A].p) Object.assign(cell[A], { p, k, B, C });
      });
    }
    return c;
  })();
  /* 填表顺序：先短后长 */
  const ORDER = []; for (let len = 1; len <= W.length; len++) for (let i = 0; i + len <= W.length; i++) ORDER.push([i, i + len]);
  const num = p => String(+p.toPrecision(3));
  const cx = (i, j) => .5 + (i + j) / 2 * 2.2, cy = len => 2.1 + (len - 1) * 1.42;
  const lab = (i, j, prob) => Object.entries(CHART[`${i},${j}`]).map(([A, v]) => (prob ? `${A} ${num(v.p)}` : A)).join(' ') || '∅';
  const baseWords = g => { W.forEach((w, i) => g.text(cx(i, i + 1), .8, w, { bold: 1, fs: 16 })); range(W.length + 1, i => g.text(.5 + i * 2.2, .2, String(i), { c: 'mut', fs: 11 })); };
  const box = (g, i, j, text, o = {}) => chip(g, cx(i, j) - 1.02, cy(j - i) - .55, 2.04, text, { h: 1.1, fs: o.fs || 14, c: o.c, lw: o.lw });
  const pick = ([x, y], upto) => { let got = null; ORDER.forEach(([i, j], n) => { if (n < upto && Math.abs(x - cx(i, j)) < 1.05 && Math.abs(y - cy(j - i)) < .65) got = [i, j]; }); return got; };
  /* 由回指针搭树 */
  const build = (i, j, A) => { const v = CHART[`${i},${j}`][A]; return v.word ? [A, v.word] : [A, build(i, v.k, v.B), build(v.k, j, v.C)]; };
  const NPc = ['NP', ['Det', 'the'], ['N', 'box']], PPl = ['PP', ['P', 'with'], ['NP', 'handles']];
  const TOOL = ['VP', ['VP', ['V', 'move'], NPc], PPl], ATT = ['VP', ['V', 'move'], ['NP', NPc, PPl]];
  const BR = { tool: [['VP', 0, 5], ['VP', 0, 3], ['NP', 1, 3], ['PP', 3, 5]], att: [['VP', 0, 5], ['NP', 1, 5], ['NP', 1, 3], ['PP', 3, 5]] };
  const same = (a, b) => a.join() === b.join();

  RCI.chapter(7, {
    title: '句法分析', en: 'Constituency Parsing',
    intro: {
      need: '第 6 章的文法和树，第 2 章的对数。学完本章，机器人能从几种读法里按概率挑出一棵树，也知道这个挑法什么时候会错。',
      goals: ['说出 CKY 表里一个格子代表哪一段', '手动填一张 CKY 表', '从树库里数出规则概率并算一棵树的概率', '手算概率 CKY 并读出最好的树', '说出词汇化解决什么，并算括号 F1']
    },
    steps: [
      {
        sec: 'A 找树', title: '一段一段地拼',
        g: { q: '5 个词的句子里，一共有多少段连续的词（长度 1 到 5 都算）？', o: ['5 段', '25 段', '15 段'], a: 2, why: '长度 1 有 5 段，长度 2 有 4 段，依次到长度 5 有 1 段：5+4+3+2+1 = 15。' },
        noterm: ['动词'],
        why: ['树的数目涨得太快，不能一棵棵生成再检查。', '很多树共用同一小段，可以只算一次。', '日常：拼大拼图先拼几个小块｜工业现场：子组件做好后多处复用'],
        q: '怎样找出句子的树而不枚举？',
        body: '一棵树的每个节点盖住一段<b>连续</b>的词。长句的段数只有 \\(n(n+1)/2\\) 个，远少于树的数量。<br>思路：先解决短段，长段用两个短段拼，每段的结果记下来复用。这是动态规划。拖动词数比较两个数。',
        bodyS: '与其把每种整篇方案都搭一遍，不如先把每个小块能拼成什么记在本子上，大块只要查本子。',
        one: '句子只有 n(n+1)/2 段，逐段记结果。', next: '这些段在表里怎么摆？',
        ex: { q: '8 个词的句子有几段连续词？', s: ['\\(8\\times9/2\\)'], a: '36' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '词数', min: 2, max: 7, step: 1, val: 5 }],
        draw(g, s) {
          const n = s.n, w = 11 / n;
          g.text(6, 8.4, `${n} 个词`, { bold: 1, fs: 18 });
          if (s.locked) { g.text(6, 4.5, '有多少段连续的词？', { bold: 1, fs: 24 }); return; }
          const tot = n * (n + 1) / 2, rh = 6.2 / tot; let r = 0;
          for (let len = 1; len <= n; len++) range(n - len + 1, i => { g.rect(.5 + i * w + .04, .5 + r * rh + rh * .12, len * w - .08, rh * .72, { fill: len % 2 ? 'blue' : 'teal', fa: .8, c: null, r: 2 }); r++; });
          g.text(6, 7.4, `${n}(${n}+1)/2 = ${n * (n + 1) / 2} 段`, { bold: 1, fs: 22, c: 'green' });
        }
      },
      {
        sec: 'B CKY', title: '一个格子管一段',
        why: ['填表要先知道格子代表什么。', '考试常给一张空三角表。', '日常：课程表一格对应一个时段｜工业现场：区间调度里每个区间一个条目'],
        q: '表里的格子和句子里的哪段对应？',
        body: '把词与词之间的空隙编号 0 到 \\(n\\)。格子 <b>[i, j]</b> 代表从空隙 i 到 j 的那段词，例如 [1, 3] 是 the box。越靠下越短，最上面 [0, n] 是整句。<br>格子里要记：这段能归成哪些类别。按格子看它盖住哪几个词。',
        bodyS: '像楼房：地基一层是单个词，往上每高一层，盖住的词就多一个，顶层盖住整句话。',
        one: '格子 [i,j] 代表第 i+1 到第 j 个词。', next: '最底下一层怎么填？',
        ex: { q: '格子 [2,5] 盖住 move the box with handles 的哪几个词？', s: ['第 3 到第 5 个词'], a: 'box with handles' },
        scene: '2d', view: VIEW,
        drag: '点任一格',
        knobs: [{ type: 'button', label: '清除', on(s) { s.sel = null; } }],
        init(s) { s.sel = [1, 3]; },
        tap(g, s, p) { const h = pick(p, ORDER.length); if (h) s.sel = h; },
        draw(g, s) {
          baseWords(g);
          ORDER.forEach(([i, j]) => { const on = s.sel && s.sel[0] === i && s.sel[1] === j; box(g, i, j, `[${i},${j}]`, { c: on ? 'gold' : null, lw: on ? 4 : 1.5, fs: 15 }); });
          if (s.sel) { const [i, j] = s.sel; g.rect(.5 + i * 2.2 + .05, .5, (j - i) * 2.2 - .1, .62, { fill: 'gold', fa: .25, c: 'gold' }); g.text(6, 8.7, `[${i},${j}] = "${W.slice(i, j).join(' ')}"`, { bold: 1, fs: 18, c: 'gold' }); }
        },
        info: s => (s.sel ? `这一格盖住 ${s.sel[1] - s.sel[0]} 个词` : '点一个格子')
      },
      {
        sec: 'B CKY', title: '最底层查词典',
        why: ['长段由短段拼成，先要有最短的。', '词典规则直接给出每个词能当什么。', '日常：先认字再连词｜工业现场：先确认每个原料是什么'],
        q: '单个词的格子怎样填？',
        body: '长度 1 的格子直接查<b>词典规则</b> \\(A\\to w\\)：哪个类别能直接改写成这个词，就写进去。本例：V→move，Det→the，N→box，P→with，NP→handles（handles 单独也能当名词短语）。一个词能有多个类别时，全部写进同一格。点按钮看每个词。',
        bodyS: '每个词先领一张身份证，证上写着它能当什么。长段都是靠这些身份证拼起来的。',
        one: '单词格只查 A→词 的规则。', next: '两个以上的词怎么拼？',
        ex: { q: '若文法里 V→can 且 N→can，格子 [i,i+1]（词 can）写什么？', s: ['两条规则都匹配'], a: 'V 和 N' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '看哪个词', opts: W.map((w, i) => [i, w]), val: 0 }],
        draw(g, s) {
          baseWords(g);
          range(W.length, i => box(g, i, i + 1, lab(i, i + 1, false), { c: i === s.w ? 'gold' : null, lw: i === s.w ? 4 : 1.5, fs: 18 }));
          const [A] = LEX[W[s.w]][0];
          g.text(6, 7, `${A} → ${W[s.w]}`, { bold: 1, fs: 30, c: 'gold' }); g.text(6, 5.6, '查到就写进这一格', { c: 'mut', bold: 1 });
        }
      },
      {
        sec: 'B CKY', title: '长段从哪里切开',
        g: { q: '整句那一格 [0,5] 要用规则 A → B C 拼出来。切成左右两段，一共有几种切法？', o: ['4 种', '5 种', '10 种'], a: 0, why: '切点可以放在位置 1、2、3、4，一共 4 种。' },
        why: ['二元规则决定了一段总是分成左右两块。', '漏掉任何一种切法就会漏掉树。', '日常：把一根绳子分成两段有几个下刀处｜工业现场：把一条流水线分成两段的分界点'],
        q: '怎样用短段拼长段？',
        body: '对格子 \\([i,j]\\)，遍历每个<b>切点</b> \\(k\\)（\\(i<k<j\\)），看左格 \\([i,k]\\) 有没有 B、右格 \\([k,j]\\) 有没有 C，且存在规则 \\(A\\to B\\,C\\)。有就把 A 写进本格。<br>这就是 <b>CKY 算法</b>（Cocke–Kasami–Younger），要求文法是乔姆斯基范式。拖切点。',
        bodyS: '每个长段试一遍所有下刀位置：左边这块和右边那块，能不能按某条规则拼成一个大类别？',
        one: '遍历切点，左右两格配规则。', next: '把整张表一格格填满。',
        ex: { q: '格子 [1,4] 的切点有哪些？', s: ['\\(1<k<4\\)'], a: 'k = 2、3' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'k', label: '切点 k', min: 1, max: 4, step: 1, val: 1 }],
        draw(g, s) {
          W.forEach((w, i) => chip(g, .5 + i * 2.2 + .08, 6, 2.04, w, { h: 1.1, fs: 17, c: i < s.k ? 'gold' : 'teal' }));
          range(6, i => g.text(.5 + i * 2.2, 5.3, String(i), { c: 'mut', fs: 12 }));
          if (s.locked) { g.text(6, 2.8, '整句能切在几个位置？', { bold: 1, fs: 22 }); return; }
          g.line(.5 + s.k * 2.2, 5.6, .5 + s.k * 2.2, 7.6, { c: 'red', w: 4 });
          g.text(6, 3.6, `左 [0,${s.k}]：${lab(0, s.k, false)}`, { bold: 1, fs: 20, c: 'gold' }); g.text(6, 2.3, `右 [${s.k},5]：${lab(s.k, 5, false)}`, { bold: 1, fs: 20, c: 'teal' });
          const rule = BIN.filter(([, B, C]) => CHART[`0,${s.k}`][B] && CHART[`${s.k},5`][C]).map(([A, B, C]) => `${A} → ${B} ${C}`);
          g.text(6, .9, rule.length ? `能拼：${rule.join('；')}` : '这个切点拼不出东西', { bold: 1, fs: 16, c: rule.length ? 'green' : 'red', max: 11.4 * g.ux });
        }
      },
      {
        sec: 'B CKY', title: '填满整张三角表',
        why: ['这是考试最常见的手算题。', '从短到长，保证每次用到的格子都填好了。', '日常：盖楼从下往上｜工业现场：按依赖顺序装配'],
        q: '按什么顺序填，一格怎么看来源？',
        body: '按长度从 2 到 \\(n\\)，每个长度从左到右。空的格子记 ∅（这段组不成任何类别）。最上面那格出现起始类别，说明整句合法。<br>[0,5] 能由两种切法得到 VP：说明句子有两棵树。按"填一格"，点已填的格子看它怎么来的。',
        bodyS: '一层层往上搭。每个格子问：哪两个下面的格子能拼成我？能，就写上名字。',
        one: '从短到长填；顶格有起始类别则合法。', next: '两棵树怎样分清哪棵更好？',
        drag: '点格子看来源',
        ex: { q: '[1,3] 是 NP：它从哪两格来？', s: ['[1,2] = Det，[2,3] = N', '规则 NP → Det N'], a: '切点 2' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '填一格', on(s) { s.f = Math.min(ORDER.length, s.f + 1); s.sel = ORDER[s.f - 1]; } }, { type: 'button', label: '全部填', on(s) { s.f = ORDER.length; s.sel = [0, 5]; } }, { type: 'button', label: '重来', on(s) { s.f = 5; s.sel = null; } }],
        init(s) { s.f = 5; s.sel = null; },
        tap(g, s, p) { const h = pick(p, s.f); if (h) s.sel = h; },
        draw(g, s) {
          baseWords(g);
          const src = [];
          if (s.sel && s.sel[1] - s.sel[0] > 1) { const [i, j] = s.sel; Object.values(CHART[`${i},${j}`]).forEach(v => v.all.forEach(a => src.push([i, a.k], [a.k, j]))); }
          ORDER.forEach(([i, j], n) => { const on = s.sel && s.sel[0] === i && s.sel[1] === j, from = src.some(c => c[0] === i && c[1] === j); box(g, i, j, n < s.f ? lab(i, j, false) : '', { c: on ? 'gold' : from ? 'green' : null, lw: on || from ? 3.5 : 1.5, fs: 16 }); });
          if (s.sel && s.sel[1] - s.sel[0] > 1) {
            const [i, j] = s.sel, rows = [];
            Object.entries(CHART[`${i},${j}`]).forEach(([A, v]) => v.all.forEach(a => rows.push(`${A} ← [${i},${a.k}] ${a.B} + [${a.k},${j}] ${a.C}`)));
            g.text(6, 8.75, rows.length ? rows.join('　') : `[${i},${j}]：没有规则能拼，记 ∅`, { bold: 1, fs: 14, max: 11.8 * g.ux });
          }
        },
        info: s => `已填 ${s.f} / ${ORDER.length} 格`
      },
      {
        sec: 'C 概率', title: '从树库数规则概率',
        why: ['有两棵树时，要有办法打分。', '树库是人工标好树的语料。', '日常：按过去哪种拼法出现最多来猜｜工业现场：按历史记录估各种故障路径'],
        q: '规则的概率从哪来？',
        body: '<b>概率上下文无关文法</b>（probabilistic context-free grammar，<b>PCFG</b>）给每条规则一个概率，同一左边的规则加起来是 1。从<b>树库</b>里数：\\[P(A\\to\\beta)=\\frac{C(A\\to\\beta)}{C(A)}\\]本例树库里 NP 出现 20 次：Det N 10 次、NP PP 4 次、handles 6 次。点按钮看 NP 和 VP。',
        bodyS: '翻一摞已经画好树的句子，数一数每种拆法各用了几回，除以总回数，就是概率。',
        one: '概率 = 该规则次数 ÷ 左边符号总次数。', next: '一整棵树的概率呢？',
        ex: { q: '树库里 VP 出现 10 次，其中 VP→V NP 6 次。概率？', s: ['6/10'], a: '0.6' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'a', label: '左边', opts: [['NP', 'NP'], ['VP', 'VP']], val: 'NP' }],
        draw(g, s) {
          const R = s.a === 'NP' ? [['Det N', 10], ['NP PP', 4], ['handles', 6]] : [['V NP', 6], ['VP PP', 4]], tot = R.reduce((a, r) => a + r[1], 0);
          g.text(6, 8.3, `树库里 ${s.a} 出现 ${tot} 次`, { bold: 1, fs: 18 });
          L.hbars(g, 1, 7, R.map(([r, c], i) => [`${s.a} → ${r}`, c / tot, `${c}/${tot} = ${fmt(c / tot, 1)}`, ['blue', 'gold', 'purple'][i]]), { max: 1, bw: 5.6, lw: 3.8, lh: 1.5 });
          g.text(6, 1.6, '同一左边的概率加起来是 1', { c: 'mut', bold: 1 });
        }
      },
      {
        sec: 'C 概率', title: '树的概率，连乘改成相加',
        why: ['长句的概率极小，直接乘会下溢。', '对数变乘为加，并且不改变大小顺序。', '日常：按分贝叠加增益｜工业现场：微控制器上加法更稳'],
        q: '一棵树的概率怎么算？',
        body: '\\[P(T)=\\prod_{(A\\to\\beta)\\in T}P(A\\to\\beta)\\]树 A（handles 挂在动词上）用到：VP→VP PP .4、VP→V NP .6、NP→Det N .5、PP→P NP 1、NP→handles .3，乘积 0.036。树 B 把 VP PP 换成 NP PP .2，得 0.018。取 \\(\\log_{10}\\)：相加即可。切换两棵树。',
        bodyS: '一棵树的得分是它每一步拆法的概率连乘。乘太小时记对数，乘改成加。',
        one: '树概率是规则概率连乘；取对数后相加。', next: '表里怎样只留最好的？',
        ex: { q: '\\(\\log_{10}0.5\\approx-0.30\\)，\\(\\log_{10}0.4\\approx-0.40\\)，求 \\(\\log_{10}(0.5\\times0.4)\\)。', s: ['两个对数相加'], a: '−0.70' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'tr', label: '树', opts: [[0, 'A'], [1, 'B']], val: 0 }],
        draw(g, s) {
          const f = s.tr ? [.2, .6, .5, 1, .3] : [.4, .6, .5, 1, .3];
          tree(g, s.tr ? ATT : TOOL, .5, 11.5, 8.6, 3.4, { fs: 15, wf: 15 });
          g.text(6, 2.2, `${f.join(' × ')} = ${num(f.reduce((a, b) => a * b, 1))}`, { bold: 1, fs: 18, max: 11.6 * g.ux });
          g.text(6, .9, `log10 相加：${f.map(v => Math.log10(v).toFixed(2)).join(' + ').replace(/-/g, '−')} = ${Math.log10(f.reduce((a, b) => a * b, 1)).toFixed(2).replace('-', '−')}`, { fs: 13, c: 'mut', max: 11.8 * g.ux });
        }
      },
      {
        sec: 'C 概率', title: '每格只留最好的',
        g: { q: '整句有两棵树：概率 0.036 和 0.018。PCFG 解析器会输出哪一棵？', o: ['handles 挂在名词上（带把手的箱子）', '两棵都输出，让人来选', 'handles 挂在动词上（用把手去搬）'], a: 2, why: '概率最高的是 0.036，也就是 handles 挂在动词短语上的那棵。可两种读法常识上都说得通，概率并不知道眼前是哪种箱子。' },
        why: ['完整保留所有树会爆炸。', '每格每个类别只留最大概率，和维特比同理。', '日常：比价后只记最低价｜工业现场：子方案只保留最优者'],
        q: '概率 CKY 一格怎么算？',
        body: '\\[\\pi[i,j,A]=\\max_{A\\to BC,\\ i<k<j}P(A\\to BC)\\,\\pi[i,k,B]\\,\\pi[k,j,C]\\]每格每个类别只记最大概率和<b>回指针</b>（切点和子类别）。[0,5] 的 VP 两个来源：0.6×1×0.03 = 0.018 和 0.4×0.3×0.3 = 0.036，留 0.036。点格子看算式。',
        bodyS: '每格的每个类别只记最高分和它从哪两格来，输掉的拆法当场丢掉。',
        one: '每格每类只留最大概率和来路。', next: '这样挑出的树一定合常识吗？',
        drag: '点格子看算式',
        ex: { q: '[3,5] 的 PP：P [3,4] 概率 1，NP [4,5] 0.3，PP→P NP 1。概率？', s: ['1×1×0.3'], a: '0.3' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '看顶格', on(s) { s.sel = [0, 5]; } }],
        init(s) { s.sel = [0, 5]; },
        tap(g, s, p) { const h = pick(p, ORDER.length); if (h) s.sel = h; },
        draw(g, s) {
          baseWords(g);
          if (s.locked) { ORDER.forEach(([i, j]) => box(g, i, j, '', {})); g.text(6, 8.75, '哪棵树的概率更大？', { bold: 1, fs: 16 }); return; }
          ORDER.forEach(([i, j]) => { const on = s.sel && s.sel[0] === i && s.sel[1] === j; box(g, i, j, lab(i, j, true), { c: on ? 'gold' : null, lw: on ? 4 : 1.5, fs: 14 }); });
          if (s.sel && s.sel[1] - s.sel[0] > 1) {
            const [i, j] = s.sel, rows = [];
            Object.entries(CHART[`${i},${j}`]).forEach(([A, v]) => v.all.forEach(a => rows.push(`${num(a.q)}×${num(CHART[`${i},${a.k}`][a.B].p)}×${num(CHART[`${a.k},${j}`][a.C].p)} = ${num(a.p)}`)));
            g.text(6, 8.75, rows.length ? rows.join('　') : '∅', { bold: 1, fs: 15, max: 11.8 * g.ux });
          }
        }
      },
      {
        sec: 'D 改进与评分', title: '倒着读出那棵树',
        why: ['表里只有分数，最后要交出树。', '顺着回指针从顶格往下展开。', '日常：按记录的上一步一路返回｜工业现场：从成品倒推装配步骤'],
        q: '怎么从表里得到树？',
        body: '从顶格的起始类别出发，看它记下的切点和两个子类别，分别进左右两格继续展开，直到单词格。本例：[0,5] VP 切在 3，左 VP [0,3]、右 PP [3,5]。按按钮看展开到第几层。',
        bodyS: '从屋顶往下走：每个格子都写着"我从哪两块拼来"，一路问下去就得到整棵树。',
        one: '从顶格沿回指针递归展开。', next: '这种树真的符合意思吗？',
        ex: { q: '顶格记着 (k=3, VP, PP)。下一步看哪两格？', s: ['左 [0,3] 的 VP', '右 [3,5] 的 PP'], a: '[0,3] 和 [3,5]' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '展开一层', on(s) { s.d = Math.min(4, s.d + 1); } }, { type: 'button', label: '重来', on(s) { s.d = 1; } }],
        init(s) { s.d = 4; },
        draw(g, s) {
          const cut = (t, d) => (typeof t[1] === 'string' ? t : d <= 1 ? [t[0], '…'] : [t[0], cut(t[1], d - 1), cut(t[2], d - 1)]);
          const full = build(0, 5, 'VP'), shown = s.d >= 4 ? full : cut(full, s.d);
          tree(g, shown, .6, 11.4, 8.3, 1.4, { fs: 17, wf: 17 });
          g.text(6, .4, `展开到第 ${s.d} 层`, { c: 'mut', bold: 1 });
        }
      },
      {
        sec: 'D 改进与评分', title: '规则看不见是哪个词',
        g: { q: '树 A（用把手搬）和树 B（带把手的箱子）的概率差别来自哪里？换一个动词和名词，PCFG 会改主意吗？', o: ['会改，它看得见具体的词', '来自句子长短，与词无关', '不会，只由那两条规则定'], a: 2, why: '两棵树只差 VP→VP PP（0.4）和 NP→NP PP（0.2），换任何词都是同样结论。' },
        why: ['PCFG 的规则不含词，丢了关键线索。', '同样的结构选择常由具体的动词和名词决定。', '日常："搬那个带把手的箱子"和"用把手搬箱子"英语里可以是同一句话｜工业现场：零件名决定它能接在哪'],
        q: '怎样让规则看见词？',
        body: '<b>词汇化</b>（lexicalization）：给每个短语节点带上它的<b>中心词</b>，规则变成 VP(move) → VP(move) PP(with) 之类，概率随词改变。这样能从树库里数出"box 常带 with handles，move 很少配 with handles"。<br>下面只比两个挂接次数，是因为假定 move 和 box 在语料里出现的次数相同。<br>代价是规则多、数据稀疏，需要退回和平滑。拖两个挂接次数。',
        bodyS: '原来只看"名词短语能不能带介词短语"，现在改成问"box 能不能带 handles"，答案随词而变。',
        one: '词汇化把中心词放进规则，概率随词变。', next: '怎样给解析器打分？',
        ex: { q: '树库里 move 和 box 出现次数相同，(move, with handles) 挂接 1 次，(box, with handles) 挂接 9 次。更可能哪种？', s: ['只比这两个次数', '9 > 1'], a: '挂在名词 box 上' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'v', label: 'move + with handles 次数', min: 0, max: 10, step: 1, val: 1 }, { k: 'n', label: 'box + with handles 次数', min: 0, max: 10, step: 1, val: 9 }],
        draw(g, s) {
          if (s.locked) { g.text(6, 7.5, 'move the box with handles', { bold: 1, fs: 20 }); g.text(6, 4.5, '换别的词，结论会变吗？', { bold: 1, fs: 22 }); return; }
          const m = s.v > s.n ? 0 : s.v < s.n ? 1 : -1;
          g.text(6, 8.4, m === 0 ? '挂在动词上' : m === 1 ? '挂在名词上' : '两边一样', { bold: 1, fs: 22, c: m === 0 ? 'gold' : 'blue' });
          tree(g, m === 0 ? TOOL : ATT, .6, 11.4, 7.4, 1.2, { fs: 16, wf: 16 });
        }
      },
      {
        sec: 'D 改进与评分', title: '括号对得上几个',
        g: { q: '正确树有 4 个跨两词以上的括号，解析出的树也有 4 个，其中 3 个完全一样。查准率和查全率是多少？', o: ['P = R = 1.0', 'P = R = 0.75', 'P = R = 0.5'], a: 1, why: '匹配 3 个，除以两边各自的 4 个，都是 0.75。' },
        why: ['整棵树全对太苛刻，需要部分得分。', '比较的是"哪一段归为哪一类"。', '日常：对比两份目录的章节划分｜工业现场：对照两版装配层级'],
        q: '怎样给解析结果打分？',
        body: '把树拆成<b>括号</b>（类别, 起点, 终点）。<b>标记查准率与查全率</b>（labeled precision / recall，PARSEVAL）：\\[P=\\frac{\\text{匹配数}}{\\text{系统括号数}},\\quad R=\\frac{\\text{匹配数}}{\\text{正确括号数}}\\]本章只数跨两个词以上的括号。再算 F1。正确的是树 B，切换系统输出看匹配。',
        bodyS: '把树看成一堆"这几个词归在一起"的框。和标准答案的框对一对，看对上几个。',
        one: '按 (类别,起,止) 匹配括号，算 P、R、F1。', next: '短语结构之外，还能直接标词与词的关系吗？',
        ex: { q: '匹配 2 个，系统 4 个括号，正确 6 个。F1？', s: ['P = 2/4，R = 2/6', 'F1 = 2×2/(4+6)'], a: '0.4' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '系统输出', opts: [[0, '树 A'], [1, '树 B']], val: 0 }],
        draw(g, s) {
          const gold = BR.att, pred = s.m ? BR.att : BR.tool, tp = pred.filter(p => gold.some(q => same(p, q))).length;
          g.text(3.2, 8.4, '正确（树 B）', { bold: 1, c: 'green' }); g.text(8.8, 8.4, '系统', { bold: 1, c: 'gold' });
          gold.forEach((b, i) => chip(g, 1, 7 - i * 1.15, 4.4, `${b[0]} [${b[1]},${b[2]}]`, { h: .95, fs: 17 }));
          pred.forEach((b, i) => chip(g, 6.6, 7 - i * 1.15, 4.4, `${b[0]} [${b[1]},${b[2]}]`, { h: .95, fs: 17, c: s.locked ? null : gold.some(q => same(b, q)) ? 'green' : 'red' }));
          if (s.locked) { g.text(6, 1.5, '匹配 3 个，P、R 是多少？', { bold: 1, fs: 18 }); return; }
          g.text(6, 1.5, `匹配 ${tp}　P = R = ${fmt(tp / 4, 2)}　F1 = ${fmt(tp / 4, 2)}`, { bold: 1, fs: 20, max: 11.6 * g.ux });
        }
      }
    ],
    quiz: [
      { q: 'CKY 算法要求文法是什么形状？', o: ['只含有词典规则', '规则右边至少三个符号', '乔姆斯基范式', '规则中不带任何概率'], a: 2, e: '只有 A→BC 和 A→词。' },
      { q: '长为 \\(n\\) 的句子，CKY 三角表有多少格？', o: ['\\(n\\times n\\times n\\)', '\\(2^{n}\\times n\\)', '\\(n(n-1)(n-2)\\)', '\\(n(n+1)/2\\)'], a: 3, e: '每个连续片段一格。' },
      { q: 'PCFG 里同一个左边符号的所有规则概率加起来是？', o: ['规则的条数', '1', '树库里句子的数目', '左边符号出现的次数'], a: 1, e: '它们是"给定左边，选哪条"的条件概率。' },
      { q: '概率 CKY 里每个格子对每个类别保留什么？', o: ['所有来路的概率之和', '出现最早的那条来路', '所有来路的完整列表', '最大概率和它的回指针'], a: 3, e: '和维特比一样，只留最优。' },
      { q: '词汇化主要解决 PCFG 的什么问题？', o: ['规则概率看不见具体的词', '表格需要太多存储空间', '文法里存在单元规则', '对数运算速度太慢'], a: 0, e: '让中心词进入规则。' },
      { q: '标记括号评价里，两个括号算匹配需要什么相同？', o: ['只需要类别相同', '只需要起止位置相同', '类别、起点和终点都相同', '只需要里面词的个数相同'], a: 2, e: '"标记"指类别也要对。' }
    ],
    drills: [
      {
        q: '文法：S → NP VP，VP → V NP，NP → they，NP → fish，V → can。用 CKY 分析 they can fish（他们把鱼装进罐头，这里 can 是动词），写出所有非空格子。', en: 'Grammar: S → NP VP, VP → V NP, NP → they, NP → fish, V → can. Parse "they can fish" with CKY and list the non-empty cells.',
        s: ['[0,1]=NP，[1,2]=V，[2,3]=NP', '[1,3]：V[1,2]+NP[2,3] → VP', '[0,2]：NP+V 无规则，空', '[0,3]：NP[0,1]+VP[1,3] → S'], a: '[0,3] 有 S，句子合法'
      },
      {
        q: '上题加上概率：S→NP VP 1.0，VP→V NP 0.8，NP→they 0.5，NP→fish 0.5，V→can 1.0。算整句最好树的概率。', en: 'Add probabilities: S→NP VP 1.0, VP→V NP 0.8, NP→they 0.5, NP→fish 0.5, V→can 1.0. Compute the probability of the best tree.',
        s: ['VP[1,3] = 0.8×1.0×0.5 = 0.4', 'S[0,3] = 1.0×0.5×0.4 = 0.2'], a: '0.2'
      },
      {
        q: '树库里 NP 出现 50 次：Det N 30 次，NP PP 5 次，N 15 次。求三条规则的概率。', en: 'In a treebank NP occurs 50 times: Det N 30, NP PP 5, N 15. Compute the three rule probabilities.',
        s: ['各除以 50', '检查和为 1'], a: '0.6、0.1、0.3'
      },
      {
        q: '正确树有 6 个括号，系统树有 5 个，其中匹配 4 个。求 P、R、F1。', en: 'The gold tree has 6 brackets, the predicted tree 5, of which 4 match. Compute precision, recall and F1.',
        s: ['P = 4/5，R = 4/6', 'F1 = 2×4/(5+6)'], a: 'P=0.8，R≈0.67，F1=8/11≈0.73'
      }
    ],
    summary: [
      { t: 'CKY', d: '格子 [i,j] 存一段能当什么；遍历切点拼长段。', f: '[i,j]\\leftarrow[i,k]+[k,j]' },
      { t: 'PCFG', d: '规则概率从树库数；树概率连乘。', f: 'P(A\\to\\beta)=C(A\\to\\beta)/C(A)' },
      { t: '概率 CKY', d: '每格每类取最大并记回指针。' },
      { t: '词汇化', d: '把中心词放进规则，概率随词变。' },
      { t: '评分', d: '匹配括号算 P、R、F1。' }
    ],
    read: [
      { b: 'jm', s: '第 19 章 Context-Free Grammars and Constituency Parsing', t: 'CKY、评价' },
      { b: 'jm', s: '附录 E Statistical Constituency Parsing', t: 'PCFG、概率 CKY 和词汇化' }
    ]
  });
})();
