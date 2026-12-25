/* IN2107 第 3 章：找文献。检索、引用追踪、来源、筛选、停止 */
(function () {
  const { seg, fmt, clamp, lerp, range } = LA, L = LIB_in2107, V = { x: [0, 12.5], y: [0, 10] };
  /* —— 引用网络：横轴是年份，箭头从引用者指向被引用者 —— */
  const YP = { A: 7.4, B: 3.4, C: 8.5, D: 5.6, E: 7.5, F: 5, G: 2.4, H: 7.3, I: 6.1, J: 2.7, K: 8.5, L: 4.6 }, XY = y => .9 + (y - 2016) * 1.18, pos = k => [XY(L.P[k].y), YP[k]];
  const ISL = { M: [2020, 1.05], N: [2022, 1.35], O: [2024, 1.05] };
  function net(g, s, o) {
    for (let y = 2016; y <= 2025; y++) { g.line(XY(y), .5, XY(y), 9.3, { c: 'line', w: 1, dash: true }); g.text(XY(y), 9.55, y, { fs: 12.5, c: 'mut', bg: false }); }
    L.ids.forEach(k => L.P[k].r.forEach(q => { const a = pos(k), b = pos(q), on = o.edge ? o.edge(k, q) : 0; if (on !== null) g.edge(...a, ...b, { r: 17, c: on ? on : 'gray', w: on ? 3.2 : 1.2, a: on ? .9 : .28, curve: (YP[k] + YP[q]) % 1 > .5 ? .08 : -.06 }); }));
    L.ids.forEach(k => { const p = pos(k), c = o.node(k); g.node(...p, k, { r: 17, fill: c ? c : 'panel', c: k === o.focus ? 'ink' : c || 'gray', w: k === o.focus ? 4 : 2, tc: c ? 'white' : 'mut', fs: 15 }); });
  }
  const tapNode = p => L.ids.find(k => { const q = pos(k); return Math.hypot(p[0] - q[0], p[1] - q[1]) < .42; });

  RCI.chapter(3, {
    title: '找文献', en: 'Finding Literature',
    intro: { need: '第 1 章收窄过的题目；第 2 章的第一遍读法和读书卡。', goals: ['把一个题目拆成概念和同义词，写出带括号的布尔检索式', '计算查准率和查全率，并说明两者怎样此消彼长', '沿参考文献向后、沿"被引用"向前追踪，说出各自找到什么', '分清预印本和正式发表的版本，知道该引哪一个', '记录一张筛选流程图，并用"新增变少"判断何时停'] },
    steps: [
      {
        sec: 'A 检索式', title: '从题目到搜索词',
        g: { q: '题目有三个概念：透明、抓取、学习。每个概念只用一个最常见的英文词去搜，60 篇相关论文大约能找回多少？', o: ['绝大多数，常见词大家都会用', '一半左右', '不到四分之一'], a: 2, why: '每个概念都可能换个说法。三个概念都恰好用了你那个词，概率要连乘，很快就小了。' },
        why: ['第 2 章学会了读，可手里还没有论文。', '有了搜索词，第 1 章定下的题目才能变成一批论文。', '日常：网购时先得想好在搜索框里敲什么｜研讨课：相关工作一节引用的论文，就从这里来'],
        q: '题目怎么变成搜索词？',
        body: '两步：先把题目拆成 2–4 个<b>概念</b>（concept），再给每个概念列<b>同义词</b>（synonym）。<br>画面底部是 60 篇虚构的相关论文，每张小卡有三个方块，代表它在标题摘要里用了哪个词。词被你选中，方块就亮；三块全亮，这篇才会被找到。<br>找回的比例大约是三个覆盖率相乘：\\[R\\approx c_1\\times c_2\\times c_3\\]\\(c_i\\) 是第 \\(i\\) 个概念里你选的词覆盖了多大比例的论文。同义词从哪来？从已经读过的几篇的标题、关键词栏、引言里抄。',
        bodyS: '去菜市场喊"谁有<b>土豆</b>"，只有写着"土豆"的摊主会应，写着"马铃薯""洋芋"的摊主以为不是叫他。<br>题目里有三样东西要找，每样都只喊一个名字，三样都喊对的摊子就没几家。多点亮几个同义词，看底下的小卡一张张亮起来。',
        one: '先拆概念，再给每个概念配齐同义词。', next: '词有了，怎么组合成一句检索式？',
        ex: { q: '三个概念，你选的词分别覆盖 60%、50%、50% 的论文。相关论文一共 60 篇，大约能找回几篇？', s: ['\\(0.6\\times0.5\\times0.5=0.15\\)', '\\(60\\times0.15=9\\)'], a: '约 9 篇，八成多都漏掉了' },
        note: '连乘假设三个用词互不影响。画面里每篇用哪个词是按固定比例随机生成的。',
        drag: '点上方的词，点亮或熄灭',
        scene: '2d', view: V,
        init(s) { s.K = [['透明', 'red', ['transparent', 'glass', 'translucent'], [.6, .25, .15]], ['抓取', 'blue', ['grasping', 'manipulation', 'picking'], [.5, .3, .2]], ['学习', 'green', ['learning', 'neural network', 'data-driven'], [.5, .35, .15]]]; const r = LA.rng(4), pk = p => { const u = r(); return u < p[0] ? 0 : u < p[0] + p[1] ? 1 : 2; }; s.D = range(60, () => s.K.map(k => pk(k[3]))); s.on = [[1, 0, 0], [1, 0, 0], [1, 0, 0]]; },
        tap(g, s, p) { s.K.forEach((k, i) => k[2].forEach((_, j) => { if (L.hit(p, .3 + i * 4.05, 7.7 - j * .85, 3.8, .72)) s.on[i][j] = +!s.on[i][j]; })); },
        draw(g, s, t) {
          s.K.forEach((k, i) => { const x = .3 + i * 4.05; g.text(x + 1.9, 9.1, `概念 ${i + 1}：${k[0]}`, { bold: 1, fs: 16, c: k[1], bg: false }); k[2].forEach((w, j) => L.btn(g, x, 7.7 - j * .85, 3.8, .72, (s.on[i][j] ? '✓ ' : '+ ') + w, { on: s.on[i][j], c: k[1], fs: 14 })); if (i) g.text(x - .125, g.narrow ? 9.1 : 7.2, 'AND', { bold: 1, fs: 12, c: 'mut' }); });
          let n = 0; s.D.forEach((d, i) => { const x = .35 + (i % 12) * 1.0, y = 4.55 - Math.floor(i / 12) * .82, h = d.map((v, j) => s.on[j][v]), ok = h.every(Boolean) && !s.locked; n += ok; g.rect(x, y, .88, .62, { fill: ok ? 'gold' : 'panel', fa: ok ? .35 : 1, c: ok ? 'gold' : 'line', w: ok ? 2.5 : 1, r: 5 }); h.forEach((v, j) => g.rect(x + .1 + j * .24, y + .2, .2, .22, { fill: s.locked ? 'line' : v ? s.K[j][1] : 'line', c: null, r: 2 })); }); s.n = n;
          g.text(.35, .55, s.locked ? '60 篇相关论文' : `找回 ${n} / 60 篇（${Math.round(n / 60 * 100)}%）`, { align: 'left', bold: 1, fs: 18, c: n > 45 ? 'green' : n < 15 ? 'red' : 'ink', bg: false }); g.text(12.2, .55, '三块都亮，才会出现在结果里', { align: 'right', fs: 13, c: 'mut', bg: false });
        },
        info(s) { const c = s.K.map((k, i) => k[3].reduce((q, p, j) => q + p * s.on[i][j], 0)); return `理论值：${c.map(v => fmt(v)).join(' × ')} = <b>${fmt(c[0] * c[1] * c[2])}</b>，即约 ${fmt(60 * c[0] * c[1] * c[2], 0)} 篇；画面实际找回 ${s.n || 0} 篇`; }
      },
      {
        sec: 'A 检索式', title: '布尔检索：交、并、差',
        why: ['上一步有了三组词，还要告诉搜索引擎它们之间的关系。', '三个连接词就能拼出任何组合，关键是括号加对。', '日常：网店筛选"红色或蓝色，并且 42 码"｜研讨课：把检索式原样写进笔记，以后能重跑，也能写进论文'],
        q: '词有了，怎么组合成一句检索式？',
        body: '三个连接词对应三种集合运算：<br><b>AND</b> 交集，两个条件都满足，结果变少；<br><b>OR</b> 并集，满足一个就行，结果变多；<br><b>NOT</b> 差集，去掉某一类，慎用，会误伤。<br>通用写法：<b>同义词之间用 OR，概念之间用 AND</b>，每个概念用括号包住：<br>(transparent OR glass) AND (grasping OR picking) AND learning<br>词组加引号，如 "neural network"。画面里每个点是一篇论文，切换检索式，看哪些点被点亮。',
        bodyS: '三个呼啦圈扔在地上，互相叠着。"站在红圈<b>而且</b>蓝圈里的人举手"，举手的人少；"站在红圈<b>或者</b>蓝圈里的人举手"，举手的人多。<br>切换下面的句子，看哪些人举手。最后两个只差一对<b>括号</b>，举手的人却不一样。',
        one: '同义词用 OR，概念用 AND，括号别省。', next: '检索式放宽，结果多但杂；收紧，结果干净但会漏。怎么衡量？',
        mis: '"不写括号，它也懂我的意思"——A OR B AND C 通常会先算 AND，变成 A OR (B AND C)，结果多出一大片不相关的。不同数据库的规则也不同，所以一律写括号。',
        note: '各数据库的语法有差别，例如 NOT 在有些系统里写成减号。用之前看一眼它的帮助页。',
        knobs: [{ type: 'chips', k: 'q', label: '检索式', opts: [['A', 'A'], ['ab', 'A AND B'], ['abc', 'A AND B AND C'], ['or', 'A OR B'], ['not', '(A AND B) NOT C'], ['p1', '(A OR B) AND C'], ['p2', 'A OR (B AND C)']], val: 'ab' }],
        scene: '2d', view: V,
        init(s) { const r = LA.rng(12); s.C = [[4.35, 6.35, 'red', 'A 透明'], [8.15, 6.35, 'blue', 'B 抓取'], [6.25, 3.4, 'green', 'C 学习']]; s.R = 2.75; s.D = range(230, () => { const p = [.6 + r() * 11.3, .5 + r() * 9]; return { p, f: s.C.map(c => Math.hypot(p[0] - c[0], p[1] - c[1]) < s.R) }; }).filter(d => s.C.every(c => Math.abs(Math.hypot(d.p[0] - c[0], d.p[1] - c[1]) - s.R) > .12)); s.F = { A: ([a]) => a, ab: ([a, b]) => a && b, abc: ([a, b, c]) => a && b && c, or: ([a, b]) => a || b, not: ([a, b, c]) => a && b && !c, p1: ([a, b, c]) => (a || b) && c, p2: ([a, b, c]) => a || (b && c) }; },
        draw(g, s, t) {
          const f = s.F[s.q]; s.C.forEach(([x, y, c]) => g.circle(x, y, s.R, { fill: c, fa: .07, c, w: 2.5 }));
          let n = 0; s.D.forEach(d => { const on = f(d.f); n += on; g.dot(...d.p, { r: on ? 6 : 3.5, c: on ? 'orange' : 'gray', a: on ? 1 : .45 }); }); s.n = n;
          g.text(1.9, 9.05, s.C[0][3], { c: 'red', bold: 1, fs: 17 }); g.text(10.6, 9.05, s.C[1][3], { c: 'blue', bold: 1, fs: 17 }); g.text(9.75, 1.65, s.C[2][3], { c: 'green', bold: 1, fs: 17 });
          g.text(.3, .6, `命中 ${n} 篇`, { align: 'left', bold: 1, fs: 21, c: 'orange' });
        },
        info: s => ({ A: '只有一个概念，太宽', ab: 'AND：两个圈的重叠部分', abc: '三个圈的重叠部分，最少', or: 'OR：两个圈合起来', not: '两圈重叠，再挖掉 C', p1: '先并后交：三个圈里，C 内且沾上 A 或 B', p2: '先交后并：整个 A，再加上 B 和 C 的重叠' })[s.q] + `，命中 <b>${s.n || 0}</b> 篇（共 ${s.D.length} 篇）`
      },
      {
        sec: 'A 检索式', title: '查准率和查全率：网眼大小',
        g: { q: '把检索式放宽，命中从 20 篇变成 200 篇。查准率和查全率通常怎么变？', o: ['查全率升，查准率降', '两个都升', '查准率升，查全率降'], a: 0, why: '网张得更大，捞到更多真正相关的（漏得少），同时也捞上来更多无关的（杂质多）。' },
        q: '怎么衡量一句检索式好不好？',
        body: '设命中 \\(h\\) 篇，其中相关的 \\(r\\) 篇，全部相关论文 \\(N\\) 篇：\\[P=\\frac{r}{h}\\ \\text{（查准率）},\\qquad R=\\frac{r}{N}\\ \\text{（查全率）}\\]查准率（precision）问"捞上来的有多少是鱼"，查全率（recall）问"湖里的鱼捞到了多少"。<br>拖动网的大小，两根条此消彼长。做综述时<b>先保查全</b>：漏掉一篇关键论文，读者看不到；多看几十个标题，只花你十几分钟。真实情况里 \\(N\\) 未知，只能靠后面的"追踪"和"停止判断"来估。',
        bodyS: '湖里有 20 条红鱼（你要的）和一大堆水草。网撒得小，捞上来几乎全是红鱼，可大部分红鱼还在外面；网撒得大，红鱼都在了，水草也堆成山。<br>拖动网的大小，找一个你愿意接受的点。写综述的人宁可<b>多拣一会儿水草</b>。',
        one: '放宽检索：查全率升，查准率降；综述先保查全。', next: '词再全也会漏。有没有不靠关键词的找法？',
        ex: { q: '某检索式命中 40 篇，其中 12 篇相关；这个题目一共有 20 篇相关论文。求查准率和查全率。', s: ['查准率：\\(12/40=0.30\\)', '查全率：\\(12/20=0.60\\)'], a: '查准率 30%，查全率 60%' },
        mis: '"命中越多说明检索式越好"——命中数本身不说明任何事，要看里面有多少相关、外面漏了多少。',
        knobs: [{ k: 'r', label: '网的大小', min: .6, max: 4.4, step: .1, val: 1.8 }],
        scene: '2d', view: V,
        init(s) { const r = LA.rng(31); s.c = [4.4, 5]; s.rel = range(20, () => { const a = r() * 6.283, d = Math.abs(r.n(0, 1.55)) + .15; return [4.4 + Math.min(4, d) * Math.cos(a), 5 + Math.min(4, d) * Math.sin(a)]; }); s.non = range(170, () => [4.4 + (r() - .5) * 8.4, 5 + (r() - .5) * 9]).filter(p => Math.hypot(p[0] - 4.4, p[1] - 5) > .7); },
        draw(g, s, t) {
          const q = s.r * (s.locked ? 1 : seg(t, 0, .8)), inn = p => Math.hypot(p[0] - s.c[0], p[1] - s.c[1]) < q, a = s.rel.filter(inn).length, b = s.non.filter(inn).length, P = a / Math.max(1, a + b), R = a / 20; s.v = [a, b, P, R];
          g.circle(...s.c, q, { fill: 'teal', fa: .12, c: 'teal', w: 3 }); s.non.forEach(p => g.dot(...p, { r: 3.5, c: 'gray', a: inn(p) ? .9 : .35 })); s.rel.forEach(p => g.dot(...p, { r: 6.5, c: 'red', a: inn(p) ? 1 : .5, ring: inn(p) ? 'white' : null }));
          g.text(.3, 9.75, '红点：20 篇相关论文　灰点：无关', { align: 'left', fs: 13, c: 'mut' }); if (s.locked) return;
          [['查准率 P', P, 'blue', `${a} / ${a + b}`], ['查全率 R', R, 'red', `${a} / 20`]].forEach(([n, v, c, w], i) => { const x = 9.5 + i * 1.7; g.rect(x, 1.6, 1.1, 6, { fill: 'line', fa: .4, c: null, r: 6 }); g.rect(x, 1.6, 1.1, Math.max(.05, 6 * v), { fill: c, fa: .75, c: null, r: 6 }); g.text(x + .55, 1.6 + 6 * v, Math.round(v * 100) + '%', { bold: 1, fs: 17, c, dy: -14 }); g.text(x + .55, 1.1, n, { bold: 1, fs: 14, c, bg: false }); g.text(x + .55, .6, w, { fs: 13, c: 'mut', bg: false }); });
        },
        info: s => s.v ? `命中 ${s.v[0] + s.v[1]} 篇，其中相关 ${s.v[0]} 篇。\\(P=${fmt(s.v[2])}\\)，\\(R=${fmt(s.v[3])}\\)` : ''
      },
      {
        sec: 'B 追踪', title: '向后追踪：翻参考文献',
        g: { q: '从 2022 年的一篇论文出发，翻它的参考文献，再翻参考文献的参考文献。能找到 2024 年的论文吗？', o: ['能，多翻几层就行', '不能，参考文献只会比它更早', '能，如果它的引用够多'], a: 1, why: '论文只能引用写作时已经存在的工作，所以沿参考文献走，只会越走越旧。' },
        why: ['上一步：关键词总会漏掉用词不同的论文。', '作者已经替你挑过一遍，参考文献就是现成的名单。', '日常：顺着一本书末尾的书单找下一本｜研讨课：几篇论文都引用的那一篇，多半是这个方向的源头'],
        q: '有没有不靠关键词的找法？',
        body: '每篇论文是一个点，横轴是年份，箭头从<b>引用者</b>指向<b>被引用者</b>，所以箭头总是朝左。<br><b>向后追踪</b>（backward）就是沿箭头走：点一篇已经找到的论文，它的参考文献会亮起来；再点新亮的，继续往左。从 H 开始试试。<br>一个有用的信号：被好几篇同时引用的点（箭头最密的）大概率是<b>奠基论文</b>，值得读第二遍。缺点也很明显：越走越旧。',
        bodyS: '问一位老师傅"你的手艺跟谁学的"，他说出三个名字；再去问那三位，又说出几位更老的。一路问下去，能找到<b>祖师爷</b>，但永远问不到这位师傅的徒弟。<br>点亮着的圆点，看它的"师父们"一个个出现在左边。',
        one: '沿参考文献往回走，能找到源头，只会越来越旧。', next: '那比它更新的论文怎么找？',
        drag: '点已经亮起的论文，展开它的参考文献',
        knobs: [{ type: 'button', label: '从头再来', on(s) { s.f = { H: 1 }; s.k = 'H'; } }],
        scene: '2d', view: V,
        init(s) { s.f = { H: 1 }; s.x = {}; s.k = 'H'; },
        tap(g, s, p) { const k = tapNode(p); if (!k || !s.f[k]) return; s.k = k; s.x[k] = 1; L.P[k].r.forEach(q => { s.f[q] = 1; }); },
        draw(g, s, t) {
          net(g, s, { focus: s.k, node: k => s.locked ? (k === 'H' ? 'teal' : null) : k === s.k ? 'red' : s.f[k] ? 'teal' : null, edge: (a, b) => a === s.k && !s.locked ? 'red' : 0 });
          const n = Object.keys(s.f).length, P = L.P[s.k]; g.rect(.3, .1, 11.9, 1.15, { fill: 'panel', c: 'line', r: 10 }); g.text(.6, .68, `${s.k}（${P.y}）${P.t}`, { align: 'left', bold: 1, fs: 15, c: 'red', bg: false }); g.text(11.9, .68, s.locked ? '' : s.x[s.k] ? `它引用了 ${P.r.join('、') || '库外的论文'}` : '点它，展开参考文献', { align: 'right', fs: 14, bg: false }); g.text(12.2, 2, `已找到 ${n} 篇`, { align: 'right', bold: 1, fs: 16, c: 'teal' });
        },
        info(s) { const c = {}; Object.keys(s.x).forEach(k => L.P[k].r.forEach(q => { c[q] = (c[q] || 0) + 1; })); const b = Object.keys(c).sort((a, d) => c[d] - c[a])[0]; return `最新的一篇：${Math.max(...Object.keys(s.f).map(k => L.P[k].y))} 年` + (b && c[b] > 1 ? `；被引用最多的是 <b>${b}</b>（${c[b]} 次），多半是奠基工作` : ''); }
      },
      {
        sec: 'B 追踪', title: '向前追踪：谁引用了它',
        why: ['上一步只能找到更旧的论文，综述却最需要近几年的。', '两个方向交替走几轮，能很快铺满一个小圈子。', '日常：顺着师承往上问，再顺着徒弟往下问｜研讨课：搜索引擎里的 "Cited by" 按钮就是向前追踪'],
        q: '比它更新的论文怎么找？',
        body: '<b>向前追踪</b>（forward）是逆着箭头走：找出<b>引用了它</b>的论文。学术搜索引擎里点 "Cited by" 就行。<br>两个方向轮流做，叫<b>滚雪球</b>（snowballing）：从几篇种子论文出发，每一轮把新找到的也加进来，直到没有新的。换起点、按轮次看它能走到哪里。<br>右下角三个点 M、N、O 永远不亮：它们研究同一个问题，却和这个圈子<b>互不引用</b>（比如来自光学领域）。滚雪球走不出自己的圈子，所以要用关键词检索给它补几颗不同的种子。',
        bodyS: '雪球在雪地里滚，越滚越大。但它滚不过一条河：河对岸的雪再厚也沾不上。<br>画面右下角就是<b>河对岸</b>：另一个领域的人在做同样的事，却从没引用过这边的论文。要过河，得用关键词另起一颗雪球。',
        one: '向后找源头，向前找最新，两个圈子之间靠关键词。', next: '说了这么多"搜"，到底去哪里搜？',
        note: '滚雪球的步骤和起点选择，可参考 C. Wohlin (2014), <i>Guidelines for snowballing in systematic literature studies and a replication in software engineering</i>, EASE 2014。网络里的论文都是虚构的。',
        mis: '"引用次数高就是质量高"——老论文有更多时间积累引用，新论文引用少不代表差。比较引用数时要看年份。',
        knobs: [{ type: 'chips', k: 'st', label: '种子', opts: [['D', 'D（2019）'], ['L', 'L（2025）'], ['A', 'A（2016）']], val: 'D', on(v, s) { s.f = { [v]: 0 }; s.r = 0; s.lg = []; } }, { type: 'button', label: '向后一轮（翻参考文献）', on(s) { s.go('b'); } }, { type: 'button', label: '向前一轮（谁引用了它）', on(s) { s.go('f'); } }],
        scene: '2d', view: V,
        init(s) { s.f = { [s.st]: 0 }; s.r = 0; s.lg = []; s.go = d => { s.r++; const add = []; Object.keys(s.f).forEach(k => (d === 'b' ? L.P[k].r : L.citedBy(k)).forEach(q => { if (s.f[q] == null && !add.includes(q)) add.push(q); })); add.forEach(q => { s.f[q] = s.r; }); s.lg.push([d === 'b' ? '向后' : '向前', add]); s.t0 = s.t; s.d = d; }; },
        draw(g, s, t) {
          const cs = ['red', 'blue', 'green', 'purple', 'orange', 'pink']; net(g, s, { focus: s.st, node: k => s.f[k] == null ? null : cs[Math.min(5, s.f[k])], edge: (a, b) => s.f[a] != null && s.f[b] != null && Math.max(s.f[a], s.f[b]) === s.r && s.r > 0 && s.f[a] !== s.f[b] ? cs[Math.min(5, s.r)] : 0 });
          const q = k => [XY(ISL[k][0]), ISL[k][1]]; [['N', 'M'], ['O', 'N']].forEach(([a, b]) => g.edge(...q(a), ...q(b), { r: 14, c: 'gray', a: .5 })); Object.keys(ISL).forEach(k => g.node(...q(k), k, { r: 14, c: 'gray', tc: 'mut', fs: 13, dash: 1 })); g.ellipse(XY(2022), 1.13, 3.25, .72, 0, { c: 'gray', dash: true, w: 1.5 }); g.text(XY(2022), .22, '另一个领域：研究同样的问题，但互不引用', { fs: 12.5, c: 'mut', bg: false });
          g.text(.2, 1.2, `找到 ${Object.keys(s.f).length} / 15`, { align: 'left', bold: 1, fs: 18, c: 'teal' });
        },
        info: s => s.lg.length ? s.lg.map((x, i) => `第 ${i + 1} 轮${x[0]}：${x[1].length ? '新增 ' + x[1].join('、') : '<b>没有新增</b>'}`).join('<br>') : `种子是 ${s.st}。先按"向前一轮"，再按"向后一轮"。`
      },
      {
        sec: 'C 来源', title: '每个网站擅长一件事',
        why: ['上一步的两种找法，都要落到具体的网站上。', '知道谁擅长什么，就不会在一个地方死磕。', '日常：买菜去菜场，买药去药店｜研讨课：用一个找得广的引擎找，用一个书目干净的网站抄引用信息'],
        q: '到底去哪里搜？',
        body: '点上面的任务，看哪几个来源合适（横条越长越合适）：<br>• <b>Google Scholar</b>：覆盖最广，有 "Cited by"；也混着没评审的内容。<br>• <b>Semantic Scholar</b>：免费，引用关系整理得好。<br>• <b>dblp</b>：计算机领域的书目库，条目规范，适合核对引用信息；没有全文。<br>• <b>IEEE Xplore / ACM Digital Library</b>：IEEE（电气与电子工程师学会）和 ACM（计算机协会）自家出版物的正式版本。<br>• <b>arXiv</b>：预印本，最新、免费；没有同行评审。<br>• <b>Scopus / Web of Science</b>：检索语法强，需要学校订阅。<br>付费全文可以通过 TUM 图书馆的校外访问（eAccess）打开。',
        bodyS: '一条街上六家店。有的店<b>货最全</b>但良莠不齐，有的店<b>只卖正品</b>但要会员卡，有的店<b>最早上新</b>但没有质检，有的店只管<b>开发票</b>。<br>先想清楚你此刻要办什么事，点一下，亮起来的就是该进的门。',
        one: '广搜、追踪、下正式版、抄书目，各找各的店。', next: '同一篇论文在不同网站上有好几个版本，该用哪一个？',
        note: '横条是按各网站的主要功能给的粗略评价。网站功能会变，以它们的帮助页为准。',
        drag: '点上方的任务',
        scene: '2d', view: V,
        init(s) { s.i = 0; s.T = ['广泛搜索', '向前追踪', '找最新的', '下正式全文', '核对书目']; s.S = [['Google Scholar', [3, 3, 2, 1, 1], '最广，也最杂'], ['Semantic Scholar', [2, 3, 2, 1, 1], '引用关系清楚'], ['dblp', [1, 0, 1, 1, 3], '计算机领域书目'], ['IEEE Xplore / ACM DL', [1, 2, 1, 3, 3], '出版方正式版'], ['arXiv', [1, 0, 3, 0, 1], '预印本，未评审'], ['Scopus / Web of Science', [3, 3, 1, 1, 2], '检索强，要订阅']]; s.w = Array(6).fill(0); },
        tap(g, s, p) { s.T.forEach((_, i) => { if (L.hit(p, .2 + i * 2.45, 8.6, 2.3, .9)) { s.i = i; s.man = 1; } }); },
        draw(g, s, t, dt) {
          if (!s.man) s.i = Math.floor(t / 2.5) % 5; s.T.forEach((n, i) => L.btn(g, .2 + i * 2.45, 8.6, 2.3, .9, n, { on: i === s.i, fs: 15 }));
          s.S.forEach(([n, v, d], i) => { const y = 7.1 - i * 1.32, k = v[s.i]; s.w[i] += (k / 3 - s.w[i]) * Math.min(1, (dt || 0) * 7); const best = k === 3; g.rect(.2, y - .02, 12.1, 1.16, { fill: best ? 'teal' : 'panel', fa: best ? .12 : .8, c: best ? 'teal' : 'line', w: best ? 3 : 1.2, r: 10 }); const nw = g.ux < 40; g.text(.5, y + (nw ? .8 : .56), n, { align: 'left', bold: 1, fs: nw ? 12.5 : 16, c: best ? 'teal' : 'ink', bg: false, max: (nw ? 7.2 : 4) * g.ux }); g.text(nw ? .5 : 4.7, y + (nw ? .3 : .56), d, { align: 'left', fs: nw ? 11 : 14, c: 'mut', bg: false }); g.rect(7.9, y + .42, 3, .28, { fill: 'line', c: null, r: 5 }); g.rect(7.9, y + .42, Math.max(.02, 3 * s.w[i]), .28, { fill: best ? 'teal' : 'gray', c: null, r: 5 }); g.text(11.1, y + .56, ['不适合', '勉强', '可以', '首选'][k], { align: 'left', bold: best, fs: 14, c: best ? 'teal' : 'mut', bg: false }); });
        }
      },
      {
        sec: 'C 来源', title: '预印本和正式版：引哪一个',
        why: ['上一步：同一篇论文可能同时挂在 arXiv 和会议网站上。', '版本之间数字会变，引错版本，读者就对不上。', '日常：菜单的试印版和正式版价格不同｜研讨课：机器人和 AI 领域预印本很多，几乎每篇都会碰到'],
        q: '同一篇论文有好几个版本，该用哪一个？',
        body: '<b>预印本</b>（preprint）是作者自己放上网的稿子，没有经过<b>同行评审</b>（peer review）。评审后作者往往会补实验、改数字，再在会议或期刊上正式发表。<br>拖动时间，看虚构论文 D 的一生：物体从 10 个增加到 20 个，成功率从 91% 变成 86%。<br>规则：① 有正式版就引<b>正式版</b>；② 只有预印本就引预印本，并写明版本和日期；③ 你读的是哪一版，数字就从哪一版抄，并核对正式版是否改过；④ 对只有预印本的论文，判断要更谨慎。',
        bodyS: '预印本是<b>试映</b>，正式版是<b>公映</b>。试映之后，导演听了意见，剪掉几段、补拍几场。你写影评时，应当说公映版；如果公映还没到，就注明"看的是某月某日的试映"。<br>拖动时间，看同一部片子的三个版本，<b>数字</b>哪里变了。',
        one: '有正式版引正式版；只有预印本，就写明版本。', next: '几百条结果涌进来，怎么筛到十几篇？',
        mis: '"正式发表了就一定对，预印本就一定不可靠"——评审能挡掉一部分问题，挡不掉全部；预印本里也有后来成为经典的工作。两者都要自己看证据。',
        knobs: [{ k: 'm', label: '第几个月', min: 0, max: 18, step: 1, val: 6, unit: ' 月' }],
        scene: '2d', view: V,
        init(s) { s.E = [[0, 'arXiv 第 1 版', '预印本', 10, 100, 91, 'gold'], [5, 'arXiv 第 2 版', '按评审意见修改', 20, 200, 86, 'orange'], [8, '会议论文', '经过同行评审', 20, 200, 86, 'green']]; },
        draw(g, s, t) {
          const X = m => 1 + m / 18 * 10.5; g.line(X(0), 7.6, X(18), 7.6, { c: 'mut', w: 3 }); for (let m = 0; m <= 18; m += 3) { g.line(X(m), 7.5, X(m), 7.7, { c: 'mut' }); g.text(X(m), 7.2, m, { fs: 12, c: 'mut', bg: false }); } g.text(X(9), 6.7, '第一次上传后的月数', { fs: 12.5, c: 'mut', bg: false });
          const live = s.E.filter(e => s.m >= e[0]), cur = live[live.length - 1];
          s.E.forEach((e, i) => { const on = s.m >= e[0], x = X(e[0]); g.dot(x, 7.6, { r: on ? 9 : 6, c: on ? e[6] : 'gray', ring: 'white' }); g.text(x, 8.35, e[1], { bold: on, fs: 13.5, c: on ? e[6] : 'gray', dy: i === 1 ? -20 : 0 }); });
          g.rect(X(5) + .1, 7.78, X(8) - X(5) - .2, .16, { fill: 'purple', fa: .5, c: null, r: 3 }); g.arrow(X(s.m), 9.5, X(s.m), 7.85, { c: 'ink', w: 2.5 }); g.text(X(s.m), 9.7, '现在', { bold: 1, fs: 13 });
          s.E.forEach((e, i) => { const x = .4 + i * 4.05, on = s.m >= e[0], c = e === cur; g.rect(x, 1.9, 3.75, 4.2, { fill: c ? e[6] : 'panel', fa: c ? .13 : 1, c: on ? e[6] : 'line', w: c ? 3.5 : 1.3, r: 14, a: on ? 1 : .4 }); const a = on ? 1 : .3; g.text(x + 1.87, 5.6, e[1], { bold: 1, fs: 16, c: e[6], bg: false, a }); g.text(x + 1.87, 5.1, e[2], { fs: 13, c: 'mut', bg: false, a }); g.text(x + 1.87, 4.1, on ? e[5] + '%' : '?', { bold: 1, fs: 34, bg: false, a }); g.text(x + 1.87, 3.15, on ? `${e[3]} 个物体，${e[4]} 次` : '还没有', { fs: 14, bg: false, a }); if (c) g.text(x + 1.87, 2.35, '现在引这一版', { bold: 1, fs: 15, c: e[6], bg: false }); });
          g.text(6.25, 1.1, s.m < 8 ? '引用时写：arXiv 编号 + 版本 + 日期' : '引用时写：会议名 + 年份 + 页码 + DOI', { bold: 1, fs: 16, tag: true });
        },
        info: s => s.m < 5 ? '只有第 1 版：91%，但只测了 10 个物体。引用时标明是预印本。' : s.m < 8 ? '第 2 版把物体加到 20 个，成功率降到 86%。如果你还写着 91%，就过时了。' : '会议版已发表。之前抄的 91% 要改成 86%，出处改成会议论文。'
      },
      {
        sec: 'D 筛选', title: '筛选流程图：每一步去掉多少',
        why: ['上一步解决了版本，现在手里有一两百条结果。', '把每一步去掉多少、为什么去掉记下来，别人才相信你没有挑自己喜欢的。', '日常：招聘时每一轮留下多少人、按什么标准｜研讨课：论文里放一张小流程图，读者一眼看懂你的来源'],
        q: '几百条结果，怎么筛到十几篇？',
        body: '四步：① 把各来源的结果合在一起；② 去掉<b>重复</b>；③ 只看标题和摘要，去掉明显无关的；④ 打开全文，按<b>事先写好的标准</b>去掉不合格的，并记下理由。<br>拖动滑块，数字会一路算下去：\\[n_{\\text{留}}=(n_{\\text{检索}}+n_{\\text{追踪}}-n_{\\text{重复}})(1-a)(1-b)\\]\\(a\\) 是看摘要去掉的比例，\\(b\\) 是看全文去掉的比例。<br>系统性综述常用 PRISMA 流程图来报告这几步。研讨论文通常不要求那么严格，但一两句话加一张小图，会让综述可信得多。',
        bodyS: '淘金：先把几桶沙子倒在一起，拣掉一样的，再用大筛子筛掉石头，最后用细筛子留下金粒。<br>每过一道筛子，<b>数一数掉下去多少、是什么</b>。这样别人问"你怎么只有这十几粒"，你指着图就能回答。',
        one: '合并、去重、看摘要、看全文，每步记数字和理由。', next: '筛完了。但还会不会有没找到的？什么时候可以停？',
        ex: { q: '检索得到 180 篇，追踪得到 24 篇，其中重复 38 篇。看摘要去掉 118 篇，看全文去掉 30 篇。最后留下几篇？', s: ['合并：\\(180+24=204\\)', '去重：\\(204-38=166\\)', '看摘要：\\(166-118=48\\)', '看全文：\\(48-30=18\\)'], a: '18 篇' },
        note: '出处：M. J. Page 等 (2021), <i>The PRISMA 2020 statement</i>, BMJ 372:n71。公式里的结果四舍五入到整数。',
        mis: '"先筛完，再想理由"——先看结果再定标准，很容易把不合心意的论文筛掉。标准要写在打开全文之前。',
        knobs: [{ k: 'n1', label: '检索得到', min: 60, max: 300, step: 10, val: 180 }, { k: 'n2', label: '追踪得到', min: 0, max: 60, step: 2, val: 24 }, { k: 'a', label: '看摘要去掉', min: 0, max: 95, step: 1, val: 71, fmt: v => v + '%' }, { k: 'b', label: '看全文去掉', min: 0, max: 95, step: 1, val: 62, fmt: v => v + '%' }],
        scene: '2d', view: V,
        draw(g, s, t) {
          const all = s.n1 + s.n2, dup = Math.round(all * .186), u = all - dup, x1 = Math.round(u * s.a / 100), m = u - x1, x2 = Math.round(m * s.b / 100), f = m - x2; s.v = [all, dup, u, x1, m, x2, f];
          const W = n => .9 + 5.2 * Math.sqrt(n / 360), cx = 4.2, ys = [8.7, 6.3, 3.9, 1.5], N = [all, u, m, f], nm = ['合并所有来源', '去重之后', '看过标题和摘要', '最后留下'], cs = ['gray', 'blue', 'purple', 'green'], out = [[dup, '重复'], [x1, '摘要明显无关'], [x2, '全文不合标准']];
          for (let i = 0; i < 3; i++) { const a = W(N[i]) / 2, b = W(N[i + 1]) / 2; g.poly([[cx - a, ys[i] - .55], [cx + a, ys[i] - .55], [cx + b, ys[i + 1] + .55], [cx - b, ys[i + 1] + .55]], { fill: 'line', fa: .35, c: null }); g.arrow(cx + (a + b) / 2 + .1, (ys[i] + ys[i + 1]) / 2, 8.35, (ys[i] + ys[i + 1]) / 2, { c: 'red', w: 2.5 }); g.box(10.3, (ys[i] + ys[i + 1]) / 2, 3.7, 1.15, `去掉 ${out[i][0]} 篇`, { sub: out[i][1], fill: 'red', fa: .08, c: 'red', tc: 'red', fs: 15 }); }
          N.forEach((n, i) => { const w = W(n); g.rect(cx - w / 2, ys[i] - .55, w, 1.1, { fill: cs[i], fa: i === 3 ? .3 : .18, c: cs[i], w: i === 3 ? 3 : 1.8, r: 10 }); g.text(cx, ys[i], n, { bold: 1, fs: i === 3 ? 26 : 20, c: cs[i], bg: false }); if (g.ux < 40) g.text(.2, ys[i] + .82, nm[i], { fs: 12, align: 'left', bold: 1, c: 'mut', bg: false }); else g.text(cx - w / 2, ys[i], nm[i], { fs: 13, align: 'right', dx: -8, bold: 1, c: 'mut', bg: false, max: (cx - w / 2) * g.ux - 6 }); });
          const r = LA.rng(3); for (let i = 0; i < 26; i++) { const u0 = ((t * .3 + r()) % 1), x0 = r() - .5, st = r(), y = 8.2 - u0 * 6.4, k = (8.2 - y) / 2.4, j = Math.min(2, Math.floor(k)), q = k - j, w = lerp(W(N[j]), W(N[j + 1]), clamp(q, 0, 1)), die = st < .3 ? .7 : st < .75 ? 1.7 : 9; if (k > die) continue; g.dot(cx + x0 * w * .85, y, { r: 3, c: cs[j], a: .7 }); }
        },
        info: s => s.v ? `${s.n1} + ${s.n2} = ${s.v[0]}，− ${s.v[1]} = ${s.v[2]}，− ${s.v[3]} = ${s.v[4]}，− ${s.v[5]} = <b>${s.v[6]}</b> 篇${s.v[6] > 25 ? '（对 10 页论文偏多，收紧标准）' : s.v[6] < 8 ? '（偏少，放宽标准或扩大检索）' : ''}` : ''
      },
      {
        sec: 'D 筛选', title: '什么时候可以停',
        g: { q: '每一轮检索，碰到某篇相关论文的机会是 35%。搜了 5 轮，30 篇里大约还漏几篇？', o: ['还漏三四篇', '一篇都不漏', '还漏一半上下'], a: 0, why: '某篇连续 5 轮都没碰到的机会是 0.65 的 5 次方，约 12%，30 篇里平均还漏三四篇。漏了哪些看不见，所以看每轮新增：连续两轮几乎没有新的，就停。' },
        q: '还会不会有没找到的？什么时候停？',
        body: '每换一次检索式、每追踪一圈，算<b>一轮</b>，记下这一轮<b>新增</b>的相关论文数。开头每轮都有很多新的，后来找到的大多是老面孔，累计曲线变平，这叫<b>饱和</b>（saturation）。<br>实用规则：<b>连续两轮新增不超过 1 篇就停</b>。<br>画面里藏着 30 篇相关论文，每一轮能碰到其中每一篇的机会是 35%。按"再搜一轮"，什么时候想停就停，然后打开"揭晓"，看看漏了几篇。写论文时把检索日期写上，之后新出的不算你漏。',
        bodyS: '下雨时用手接雨点，刚开始手心每一滴都落在干的地方，后来滴滴都落在湿的地方。手心差不多全湿了，就不用再接了。<br>每按一次"再搜一轮"就是接一滴。看柱子：<b>新的越来越少</b>。连续两轮几乎没有新的，就收手。',
        one: '连续两轮几乎没有新增，就停，并记下日期。', next: '十几篇到手了。它们说的话互相矛盾，该信谁？下一章。',
        hard: '若每轮碰到某一篇的概率是 \\(q\\)，各轮互不影响，则 \\(k\\) 轮后还没碰到它的概率是 \\((1-q)^k\\)。\\(q=0.35\\) 时：\\[(1-0.35)^5\\approx0.116,\\qquad (1-0.35)^8\\approx0.032\\]30 篇里，5 轮后平均还漏 \\(30\\times0.116\\approx3.5\\) 篇，8 轮后约 1 篇。真实检索中，各轮常常用相似的词，互相并不独立，所以一定要<b>换词、换方向</b>，否则会过早"饱和"。',
        mis: '"新增为零就说明全找到了"——如果每一轮都用同样的词，新增当然为零。换一种找法再试一轮，才算数。',
        knobs: [{ type: 'button', label: '再搜一轮', on(s) { if (!s.man) { s.man = 1; } s.n = Math.min(10, s.n + 1); s.t0 = s.t; } }, { type: 'button', label: '重新开始', on(s) { s.man = 1; s.n = 1; s.seed++; s.mk(); } }, { type: 'chips', k: 'sh', label: '揭晓', opts: [[0, '不看'], [1, '看漏了几篇']], val: 0 }],
        scene: '2d', view: V,
        init(s) { s.seed = 6; s.n = 1; s.man = 0; s.mk = () => { const r = LA.rng(s.seed * 13), seen = Array(30).fill(0); s.nw = []; s.fd = []; for (let k = 1; k <= 10; k++) { let c = 0; for (let i = 0; i < 30; i++) if (r() < .35 && !seen[i]) { seen[i] = k; c++; } s.nw.push(c); } s.seen = seen; }; s.mk(); },
        draw(g, s, t) {
          if (!s.man) s.n = s.locked ? 1 : Math.min(5, 1 + Math.floor(t / 1.3)); const n = s.n, cum = s.nw.slice(0, n).reduce((a, b) => a + b, 0); let stop = 0; for (let k = 2; k <= n; k++) if (!stop && s.nw[k - 1] <= 1 && s.nw[k - 2] <= 1) stop = k; s.stop = stop; s.cum = cum;
          const p = g.panel(0, .02, 1, .62, { title: '柱：每轮新增　线：累计', x: [.4, 10.6], y: [0, 32], pad: { l: 40, r: 16, t: 34, b: 34 } }); [0, 10, 20, 30].forEach(v => { p.line(.4, v, 10.6, v, { c: 'line', w: 1 }); p.text(.4, v, v, { fs: 12, c: 'mut', align: 'right', dx: -7, bg: false }); });
          let a = 0; const P = []; for (let k = 1; k <= 10; k++) { p.text(k, 0, g.ux < 40 ? String(k) : '第 ' + k + ' 轮', { fs: 12, c: k <= n ? 'ink' : 'line', dy: 15, bg: false }); if (k > n) continue; const h = s.nw[k - 1]; a += h; P.push([k, a]); p.rect(k - .32, 0, .64, Math.max(.15, h), { fill: h <= 1 ? 'red' : 'teal', fa: .7, c: null, r: 3 }); p.text(k, h, '+' + h, { bold: 1, fs: 14, dy: -11, c: h <= 1 ? 'red' : 'teal' }); } p.path(P, { c: 'blue', w: 3 }); P.forEach((q, i) => p.dot(...q, { r: 5, c: 'blue' })); if (n > 1) p.text(n, a, `累计 ${a}`, { c: 'blue', bold: 1, dy: -16, fs: 14 });
          if (stop) { p.line(stop + .42, 0, stop + .42, 31, { c: 'red', w: 2, dash: true }); p.text(stop + .42, 28, '可以停了', { c: 'red', bold: 1, align: stop > 8 ? 'right' : 'left', dx: stop > 8 ? -6 : 6, fs: 14 }); }
          g.text(.2, 3.15, '找到的论文', { align: 'left', fs: 13.5, c: 'mut', bold: 1, bg: false }); s.seen.forEach((v, i) => { const x = .55 + (i % 15) * .82, y = 2.35 - Math.floor(i / 15) * 1.05, on = v && v <= n; if (!on && !s.sh) return; g.rect(x - .3, y - .4, .6, .8, { fill: on ? (v === n ? 'gold' : 'teal') : 'panel', fa: on ? .6 : 1, c: on ? null : 'red', w: 2, r: 4 }); if (!on) g.text(x, y, '漏', { c: 'red', bold: 1, fs: 14, bg: false }); });
        },
        info: s => `已搜 ${s.n} 轮，累计 <b>${s.cum}</b> 篇。${s.stop ? `第 ${s.stop} 轮满足停止规则。` : '还没到停止的时候。'}${s.sh ? ` 实际漏了 <b class="no">${30 - s.cum}</b> 篇。` : ''}`
      }
    ],
    quiz: [
      { q: '题目"用学习方法抓取透明物体"，哪一条检索式写得最好？', o: ['transparent grasping learning glass picking', '(transparent OR glass) AND (grasping OR picking) AND learning', 'transparent OR glass AND grasping OR picking AND learning', '(transparent AND glass) OR (grasping AND picking)'], a: 1, e: '同义词用 OR 放在同一对括号里，概念之间用 AND。不写括号时，先算哪个由系统决定；把同义词用 AND 连起来，则是要求两个说法同时出现，关系反了。' },
      { q: '检索命中 50 篇，相关的有 10 篇，全部相关论文有 25 篇。查准率和查全率是？', o: ['40% 和 20%', '50% 和 25%', '20% 和 50%', '20% 和 40%'], a: 3, e: '查准率 10/50 = 20%，查全率 10/25 = 40%。分母不同：一个除以命中数，一个除以全部相关数。' },
      { q: '你手里有一篇 2019 年的奠基论文，想知道近两年谁改进了它。最直接的做法是？', o: ['向前追踪：看谁引用了它', '翻它的参考文献', '给作者写信要名单', '搜索它的标题'], a: 0, e: '参考文献只会给出 2019 年以前的工作；"被引用"列表给出之后的工作。' },
      { q: '滚雪球做了四轮，新增为零。最可能遗漏的是哪一类？', o: ['比种子论文发表得更早的奠基论文', '种子论文作者后来写的其他论文', '另一个圈子里、互不引用的同类论文', '被引次数很高、大家都知道的经典论文'], a: 2, e: '追踪只能沿着引用关系走，走不到没有引用关系的圈子。要靠换关键词另找种子，比如另一个领域里研究同样问题的论文。' },
      { q: '同一篇论文有 arXiv 第 1 版（成功率 91%）和会议正式版（86%）。你读的是第 1 版。综述里怎么写？', o: ['写 91%，引 arXiv', '核对正式版，写 86%，引会议论文', '写 91%，引会议论文', '两个数取平均'], a: 1, e: '有正式版就引正式版，数字必须和所引的版本一致。把 91% 配上会议论文的出处最糟：读者按出处去查，会发现对不上。' },
      { q: '筛选标准应该在什么时候写下来？', o: ['筛完之后总结', '写论文方法部分的时候', '被导师问到的时候', '打开全文逐篇判断之前'], a: 3, e: '先定标准再筛，才不会不自觉地把不合心意的论文筛掉。过程中发现标准有漏洞，可以修改，但要对所有论文重新用一遍。' }
    ],
    drills: [
      { q: '材料：题目是"移动机器人在人群中导航时，怎样让行人感到舒适"。拆出概念，为每个概念写至少三个英文同义词，拼成一条检索式。', en: "The topic is \"how a mobile robot navigating in a crowd can make pedestrians feel comfortable\". Break it down into concepts, give at least three English synonyms for each concept, and combine them into one search query.", s: ['概念：移动机器人；人群或行人；导航；舒适或社会接受度。概念超过 4 个会太窄，可以先用前三个加最后一个。', '同义词：navigation / motion planning / path planning；pedestrian / crowd / human；comfort / social / acceptance；mobile robot / service robot。', '同义词用 OR 加括号，概念之间用 AND。'], a: '参考：("mobile robot" OR "service robot") AND (navigation OR "motion planning" OR "path planning") AND (crowd OR pedestrian OR human) AND (comfort OR social OR acceptance)。如果命中太少，先去掉第一组；太多，就把 human 去掉。' },
      { q: '材料：检索式甲命中 80 篇，其中相关 16 篇；检索式乙命中 200 篇，其中相关 28 篇。已知相关论文共 32 篇。分别算查准率和查全率，并说明写综述时你先用哪一条。', en: "Search query A returns 80 papers, 16 of which are relevant; search query B returns 200 papers, 28 of which are relevant. It is known that there are 32 relevant papers in total. Compute precision and recall for both queries, and state which one you would use first when writing a survey.", s: ['甲：\\(P=16/80=20\\%\\)，\\(R=16/32=50\\%\\)', '乙：\\(P=28/200=14\\%\\)，\\(R=28/32=87.5\\%\\)', '乙多看 120 个标题，按每个 10 秒算是 20 分钟，换来 12 篇相关论文。'], a: '甲 20% 和 50%，乙 14% 和 87.5%。综述先保查全，用乙；多花的 20 分钟筛标题很值得' },
      { q: '材料（参考文献关系，全部虚构）：P5(2023) 引用 P2、P3；P4(2022) 引用 P1、P2；P3(2021) 引用 P1；P2(2020) 引用 P1；P6(2024) 引用 P4。从 P2 出发，先向前一轮，再对所有已找到的向后一轮，各新增哪些？最后还缺哪篇，怎么找到它？', en: "Consider the following (entirely fictitious) citation relations: P5 (2023) cites P2 and P3; P4 (2022) cites P1 and P2; P3 (2021) cites P1; P2 (2020) cites P1; P6 (2024) cites P4. Starting from P2, perform one round of forward snowballing and then one round of backward snowballing on all papers found so far. State which papers each round adds, which paper is still missing at the end, and how to find it.", s: ['向前一轮：谁引用了 P2？P5 和 P4。', '向后一轮：P2 引 P1；P5 引 P2、P3；P4 引 P1、P2。新增 P1 和 P3。', '已有 P1 到 P5，缺 P6。它引用 P4，所以再向前一轮就能找到。'], a: '向前新增 P4、P5；向后新增 P1、P3；还缺 P6，再做一轮向前追踪即可' },
      { q: '材料：检索得到 140 篇，追踪得到 30 篇，重复 25 篇；看标题摘要去掉 105 篇；看全文去掉 26 篇，理由是"没有真机实验"15 篇、"不是透明物体"8 篇、"找不到全文"3 篇。写出流程中的每个数字，并写两句可以放进论文的话。', en: "A database search returns 140 records and snowballing returns 30, with 25 duplicates. Screening titles and abstracts removes 105 records; reading the full text removes another 26, for these reasons: \"no real-robot experiments\" 15, \"not about transparent objects\" 8, \"full text not available\" 3. State every number in the flow diagram and write two sentences that could go into the paper.", s: ['合并 \\(140+30=170\\)，去重后 \\(170-25=145\\)', '看摘要后 \\(145-105=40\\)，看全文后 \\(40-26=14\\)', '核对理由：\\(15+8+3=26\\)，对得上。'], a: '170 → 145 → 40 → 14。参考写法："检索和引用追踪共得到 170 条记录，去重后 145 条。按标题摘要排除 105 条，按全文排除 26 条（15 条没有真机实验，8 条不涉及透明物体，3 条无法获取全文），最终纳入 14 篇。检索日期为某年某月某日。"' }
    ],
    summary: [
      { t: '概念 + 同义词', d: '先拆题目，再给每个概念配齐说法', f: 'R\\approx c_1c_2c_3' },
      { t: '布尔检索', d: '同义词用 OR，概念用 AND，括号别省' },
      { t: '查准与查全', d: '放宽检索：查全升、查准降，综述先保查全', f: 'P=r/h,\\quad R=r/N' },
      { t: '双向追踪', d: '向后找源头，向前找最新；跨圈子靠关键词' },
      { t: '版本', d: '有正式版引正式版；预印本写明版本和日期' },
      { t: '筛选和停止', d: '每步记数字和理由；连续两轮几乎没有新增就停' }
    ],
    read: [
      { b: 'keshav', s: '第 3 节', t: '从几篇种子论文出发做文献调查的步骤' },
      { b: 'craft', s: '第 3 章 3.2–3.4 节', t: '图书馆与网上检索，以及怎样判断来源靠不靠得住' }
    ]
  });
})();
