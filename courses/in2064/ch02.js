/* IN2064 第 2 章：k 近邻。第一个能跑的算法，顺便讲清选超参数、交叉验证、缩放和维数灾难 */
(function () {
  const L = LIB_in2064, { fmt, seg, rng, range, sum, mean, clamp } = LA, V = { x: [0, 10], y: [0, 8] };
  const VX = [-1.9, 2.9], VY = [-1.55, 2.05], KS = [1, 3, 5, 7, 9, 11, 15, 21, 31, 45, 61, 75, 89];
  let TR, TE, GR = {}, ER;
  const data = () => { if (!TR) { TR = L.moons(9, 90, .34); TE = L.moons(1009, 500, .34); } return TR; };
  const region = k => GR[k] || (data(), GR[k] = L.grid((a, b) => L.knn(TR.X, TR.y, [a, b], k), VX, VY, 54));
  const errs = () => ER || (data(), ER = KS.map(k => { const e = D => mean(D.X.map((x, i) => L.knn(TR.X, TR.y, x, k) !== D.y[i] ? 1 : 0)); return [k, e(TR), e(TE)]; }));
  const DX = { L1: (a, b) => sum(a.map((v, i) => Math.abs(v - b[i]))), L2: (a, b) => Math.sqrt(L.d2(a, b)), Li: (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))) };

  RCI.chapter(2, {
    title: 'k 近邻', en: 'k-Nearest Neighbours',
    intro: { need: '第 1 章的训练数据、标签和损失；会算两点间的距离。', goals: ['手算 k 近邻分类和回归，说清楚平票怎么办', '解释 k 的大小对分类结果有什么影响', '用训练 / 验证 / 测试集和交叉验证选 k，不作弊', '由混淆矩阵算准确率、精确率、召回率、F1', '说明为什么要做特征缩放，以及维数灾难是什么'] },
    steps: [
      {
        sec: 'A 看邻居', title: '像谁，就判成谁',
        why: ['有时候写不出公式，但手里有很多已经标好的例子。', '新来一个，就找最像它的几个旧例子，看它们是什么。', '日常：买房估价，先看同小区最近成交的几套｜工业现场：新零件的振动曲线，和历史记录里最接近的几条比一比'],
        q: '不写任何公式，怎么给新来的点分类？',
        body: R`<b>k 近邻</b>（k-Nearest Neighbours，kNN）只有两步：<br>① 在训练数据里找离新点 \(\mathbf x\) 最近的 \(k\) 个点，记作 \(\mathcal N_k(\mathbf x)\)；<br>② 让它们<b>投票</b>，票数最多的类就是答案。<br>也可以把得票比例读成概率：\[p(y=c\mid\mathbf x)=\frac1k\sum_{n\in\mathcal N_k(\mathbf x)}\mathbb I(y_n=c)\]\(\mathbb I(\cdot)\) 叫<b>指示函数</b>：括号里成立记 1，不成立记 0，用来数票。二分类时 \(k\) 取奇数，可以避免平票。`,
        bodyS: '刚搬进一个小区，想知道这里几点熄灯，问问最近的几家邻居就行。<br>画面里金色的点是新住户，拖着它走，连线连到最近的 k 家。红多就判红，蓝多就判蓝。走到两片中间时，换一两个邻居，答案就翻了。再把 k 调大，看圈子变大以后，判断变得更稳还是更糊涂。',
        one: 'kNN = 找最近的 k 个，投票。', next: '"最近"要靠距离来定，距离有几种量法？',
        ex: { q: R`训练点：\((3,3)\) 红、\((4,3)\) 蓝、\((5,2)\) 蓝、\((1,1)\) 红、\((0,2)\) 红。新点 \((3,2)\)，用欧氏距离，k=1、3、5 分别判成什么？`, s: [R`距离平方（不用开根号，排序一样）：\(1,\ 2,\ 4,\ 5,\ 9\)`, 'k=1：最近的是红 → 红', 'k=3：红、蓝、蓝 → 蓝', 'k=5：红、蓝、蓝、红、红 → 红'], a: '红、蓝、红。k 不同，答案可以不同' },
        drag: '拖动金色的新点', scene: '2d', view: { x: VX, y: VY }, knobs: [{ k: 'k', label: '邻居数 k', min: 1, max: 15, step: 2, val: 5 }], init(s) { data(); s.p = [.45, .3]; },
        draw(g, s, t) {
          const id = L.nn(TR.X, s.p, s.k), rad = Math.sqrt(L.d2(TR.X[id[s.k - 1]], s.p)), c = [0, 0]; id.forEach(i => c[TR.y[i]]++); s.c = c; g.grid(.5); g.circle(...s.p, rad + .02, { c: 'gold', dash: true, fill: 'yellow', fa: .1 }); L.dots(g, TR.X, TR.y, { r: 6 }); id.forEach((i, j) => { const k = seg(t, j * .1, j * .1 + .4), q = TR.X[i]; g.line(...s.p, s.p[0] + (q[0] - s.p[0]) * k, s.p[1] + (q[1] - s.p[1]) * k, { c: L.CC[TR.y[i]], w: 2.5 }); g.dot(...q, { r: 8, c: L.CC[TR.y[i]], ring: 'ink' }); });
          g.handle('p', s.p, { c: 'gold', r: 10 }); g.text(...s.p, c[1] > c[0] ? '判红' : '判蓝', { bold: 1, c: c[1] > c[0] ? 'red' : 'blue', dy: 28, tag: true, fs: 15 });
        },
        info: s => s.c ? `投票：<b style="color:#1f5fe0">蓝 ${s.c[0]}</b>，<b class="no">红 ${s.c[1]}</b>　→　p(红) = ${s.c[1]}/${s.k} = <b>${fmt(s.c[1] / s.k)}</b>` : ''
      },
      {
        sec: 'A 看邻居', title: '距离有几种量法',
        q: '"最近"到底怎么量？',
        body: R`三种常用距离，\(D\) 是特征个数：<br>• <b>欧氏距离</b>（L2）：直线飞过去，\(\sqrt{\sum_d(x_d-z_d)^2}\)<br>• <b>曼哈顿距离</b>（L1）：只能沿街道走，\(\sum_d|x_d-z_d|\)<br>• <b>最大值距离</b>（L∞）：只看差得最多的那个特征，\(\max_d|x_d-z_d|\)<br>绿色轮廓是"到中心的距离相等"的点连成的线：L2 是圆，L1 是菱形，L∞ 是正方形。换一种距离，轮廓变了，谁算邻居也会变。`,
        bodyS: '从家到车站有多远？<br>• 鸟会说：直线飞过去就行（圆）；<br>• 出租车司机说：只能沿着横竖两种街道开（菱形）；<br>• 工厂里的龙门吊横竖两个电机同时动，它说：看<b>花时间最长</b>的那个方向就行（正方形）。<br>三种说法都对，取决于你在问什么。拖动蓝点，看三种读数。',
        one: '距离是你的选择：换一种量法，邻居就可能换人。', next: '选好了距离和 k，整个平面会被划成什么样？',
        ex: { q: R`\(\mathbf x=(1,2)\)，\(\mathbf z=(4,6)\)。求三种距离。`, s: [R`各维差：\(|4-1|=3,\ |6-2|=4\)`, R`L2：\(\sqrt{9+16}=5\)`, R`L1：\(3+4=7\)；L∞：\(\max(3,4)=4\)`], a: R`5、7、4。总有 L∞ ≤ L2 ≤ L1` },
        drag: '拖动蓝点', scene: '2d', view: { x: [-1.6, 6.6], y: [-1.2, 5.4] }, knobs: [{ type: 'chips', k: 'm', label: '距离', opts: [['L2', '欧氏 L2'], ['L1', '曼哈顿 L1'], ['Li', '最大值 L∞']], val: 'L2' }], init(s) { s.p = [4, 3]; s.o = [2, 1.5]; },
        draw(g, s, t) {
          const o = s.o, p = s.p, r = DX[s.m](o, p); g.grid(1); const shp = s.m === 'L2' ? range(61, i => [o[0] + r * Math.cos(i / 60 * 2 * Math.PI), o[1] + r * Math.sin(i / 60 * 2 * Math.PI)]) : s.m === 'L1' ? [[r, 0], [0, r], [-r, 0], [0, -r]].map(q => LA.add(o, q)) : [[r, r], [-r, r], [-r, -r], [r, -r]].map(q => LA.add(o, q)); g.clip(() => g.poly(shp, { c: 'green', w: 3, fill: 'green', fa: .1 }));
          const k = seg(t % 5, .3, 2); if (s.m === 'L2') g.line(...o, o[0] + (p[0] - o[0]) * k, o[1] + (p[1] - o[1]) * k, { c: 'red', w: 4 }); else if (s.m === 'L1') { const a = Math.min(1, k * 2), b = Math.max(0, k * 2 - 1); g.line(...o, o[0] + (p[0] - o[0]) * a, o[1], { c: 'red', w: 4 }); if (b > 0) g.line(p[0], o[1], p[0], o[1] + (p[1] - o[1]) * b, { c: 'red', w: 4 }); } else { const h = Math.abs(p[0] - o[0]) >= Math.abs(p[1] - o[1]); if (h) g.line(...o, o[0] + (p[0] - o[0]) * k, o[1], { c: 'red', w: 4 }); else g.line(p[0], o[1], p[0], o[1] + (p[1] - o[1]) * k, { c: 'red', w: 4 }); }
          g.line(o[0], o[1], p[0], o[1], { c: 'mut', dash: true, w: 1.3 }); g.line(p[0], o[1], p[0], p[1], { c: 'mut', dash: true, w: 1.3 }); g.text((o[0] + p[0]) / 2, o[1], '差 ' + fmt(Math.abs(p[0] - o[0]), 1), { dy: p[1] > o[1] ? 16 : -14, c: 'mut' }); g.text(p[0], (o[1] + p[1]) / 2, '差 ' + fmt(Math.abs(p[1] - o[1]), 1), { dx: p[0] > o[0] ? 32 : -32, c: 'mut' }); g.dot(...o, { r: 7, c: 'gold', label: '中心' }); g.handle('p', p, { c: 'blue' });
        },
        info: s => `L2 = <b>${fmt(DX.L2(s.o, s.p))}</b>　L1 = <b>${fmt(DX.L1(s.o, s.p))}</b>　L∞ = <b>${fmt(DX.Li(s.o, s.p))}</b>`
      },
      {
        sec: 'A 看邻居', title: '决策边界：平面被切成几块',
        q: '把每个位置都问一遍，地图会长什么样？',
        body: R`对平面上每个位置都做一次 kNN，涂上判定的颜色，就得到<b>决策区域</b>，交界处叫<b>决策边界</b>。<br>• k=1：每个训练点霸占离自己最近的一块（Voronoi 图），边界弯弯曲曲，红区里常有孤零零的蓝岛。<br>• k 变大：投票人多了，边界变平滑，小岛消失。<br>• k 接近 \(N\)：几乎处处都是"全体投票"，人多的类通吃。<br>kNN 从来没写过边界的公式，边界是数据自己长出来的，所以叫<b>非参数方法</b>：模型的复杂程度随数据量增长。`,
        bodyS: '给地图上色：每个位置都去问最近的几家，按多数人的颜色涂。<br>只问 1 家时，地图被切成很多小碎块：哪怕红区里混进一个走错门的蓝点，也要给它画一块自己的地盘。问的人多了，这种小地盘就被邻居们<b>投票投没了</b>。但问得太多，小区的特点也会被抹平。',
        one: 'k 小，边界崎岖；k 大，边界平滑。', next: '哪一种更好？不能凭眼睛，得有办法打分。',
        scene: '2d', view: { x: VX, y: VY }, knobs: [{ type: 'chips', k: 'k', label: 'k', opts: [[1, '1'], [5, '5'], [15, '15'], [45, '45'], [89, '89']], val: 1 }], init() { data(); region(1); },
        draw(g, s, t) { const G = region(s.k); L.che(g, G, 2, { k: .38 }); L.contour(g, G, .5, { c: 'ink', w: 2 }); L.dots(g, TR.X, TR.y, { r: 5.5 }); g.text(VX[0] + .1, VY[1] - .12, 'k = ' + s.k, { fs: 20, bold: 1, align: 'left', tag: true }); },
        info(s) { const e = errs().find(q => q[0] === s.k); return `90 个训练点里判错 <b>${fmt(e[1] * 100, 0)}%</b>`; }
      },
      {
        sec: 'B 选 k', title: 'k 该取多大',
        g: { q: 'k=1 时，训练点上的错误率是 0。它是最好的选择吗？', o: ['是，错误率没法比 0 更低了', '不是，每个点最近的邻居就是它自己，这个 0 说明不了什么', '看数据量，数据多时就是最好'], a: 1, why: '训练点离自己距离是 0，当然投给自己。这等于拿原题考试，要看没见过的新题考得怎么样。' },
        why: ['k 要自己定，得有个办法判断哪个 k 好。', '搞清楚该在哪批数据上给模型打分，报出的成绩才可信。', '日常：出模考卷，要能看出学生的真实水平｜工业现场：检测模型上产线前，先估出它在新零件上的表现'],
        q: '边界崎岖和平滑，哪个更好？',
        body: R`同一批训练点，另取 500 个没见过的点打分：<br>• k 很小：训练错误几乎为 0，新数据上错误反而高。模型把噪声也记住了，叫<b>过拟合</b>（overfitting）。<br>• k 很大：两边都高。模型太粗，抓不住规律，叫<b>欠拟合</b>（underfitting）。<br>• 中间某处新数据错误最低，这就是想要的 k。<br>我们真正关心的是<b>泛化</b>：在新数据上的表现。像 k 这种训练前要先定的数，叫<b>超参数</b>。`,
        bodyS: '蓝线是"原题重考"的错误率，红线是"换新题"的错误率。<br>左端的学生把每道题连同印刷错误都背下来，原题满分，新题反而不行。右端的学生看谁都差不多，只记了个大概，新题旧题都做得不够好。中间的学生抓住了规律。<b>要看红线</b>，找它的最低点。',
        one: '训练错误会骗人，要看新数据上的错误。', next: '新数据从哪来？手里只有这一批。',
        scene: '2d', view: V, knobs: [{ k: 'i', label: 'k', min: 0, max: KS.length - 1, step: 1, val: 0, fmt: v => String(KS[v]) }], init() { errs(); },
        draw(g, s, t) {
          const E = errs(), n = E.length, p = L.P(g, [0, 0, 1, .56], { title: '错误率随 k 的变化', x: [-.4, n - .2], y: [0, .3], xt: range(n), xn: KS.map(String), yt: [0, .1, .2, .3], xl: '邻居数 k' }), k = s.locked ? 0 : seg(t, .3, 2);
          p.path(E.map((e, i) => [i, e[1]]), { c: 'blue', w: 3 }); p.text(9, .05, '训练点上', { c: 'blue', bold: 1 }); if (k > 0) { p.path(E.map((e, i) => [i, e[2]]).slice(0, Math.max(2, Math.ceil(n * k))), { c: 'red', w: 3 }); if (k > .95) { p.text(8.3, .19, '新数据上', { c: 'red', bold: 1, dx: -40 }); const b = E.reduce((a, e, i) => e[2] < E[a][2] ? i : a, 0); p.dot(b, E[b][2], { r: 7, c: 'green', ring: 'ink' }); p.text(b, E[b][2], '最低 ' + fmt(E[b][2] * 100, 0) + '%', { c: 'green', bold: 1, dy: 18 }); } }
          if (s.locked) return; const e = E[s.i]; p.line(s.i, 0, s.i, .3, { c: 'gold', dash: true }); p.dot(s.i, e[1], { r: 7, c: 'blue', ring: 'ink' }); p.dot(s.i, e[2], { r: 7, c: 'red', ring: 'ink' });
          const G = region(KS[s.i]), q = g.panel(.2, .59, .8, 1, { x: VX, y: VY, free: false, pad: { l: 4, r: 4, t: 4, b: 4 } }); L.che(q, G, 2, { k: .38 }); L.dots(q, TR.X, TR.y, { r: 3.5 }); q.text(VX[0] + .15, VY[1] - .2, 'k=' + KS[s.i], { bold: 1, align: 'left', tag: true });
        },
        info: s => { const e = errs()[s.i]; return `k = <b>${KS[s.i]}</b>：训练错误 <b style="color:#1f5fe0">${fmt(e[1] * 100, 1)}%</b>，新数据错误 <b class="no">${fmt(e[2] * 100, 1)}%</b>`; }
      },
      {
        sec: 'B 选 k', title: '数据分三份：训练、验证、测试',
        why: ['手里只有一批数据，得自己留出"新题"。', '验证集用来挑 k，测试集只在最后用一次，报成绩。', '日常：平时作业、模拟考、高考三样分开｜工业现场：验收用的样品绝不能提前给调参的人看'],
        q: '手里只有这一批数据，"没见过的新题"从哪来？',
        body: R`先打乱，再切成三份：<br>• <b>训练集</b>：给算法学习（kNN 就是存下来）。<br>• <b>验证集</b>：比较不同超参数，挑最好的 k。<br>• <b>测试集</b>：全部决定做完以后，<b>只用一次</b>，估计真实表现。<br>为什么验证成绩不能直接当最终成绩？因为 k 就是照着它挑的，几个候选里最高分总带一点运气，偏乐观。任何来自测试集的信息提前进入训练（连"用全部数据算均值"也算），都叫<b>数据泄漏</b>。`,
        bodyS: '训练集是课本习题，验证集是模拟考，测试集是高考。<br>做了十套模拟卷，挑分数最高的那次当自己的水平，肯定偏高：里面有运气。所以真正的成绩要看<b>从没碰过</b>的那张卷子，而且只考一次。画面里每个小方块是一条数据，先洗牌，再分到三个盒子里。',
        one: '训练集学，验证集挑，测试集只考一次。', next: '数据少的时候，再切走一块验证集太心疼，怎么办？',
        mis: '测试集上不理想，就回去再调一调——只要照着测试成绩改过一次，它就变成了验证集，不再是公正的考试。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'r', label: '比例', opts: [[60, '60 / 20 / 20'], [80, '80 / 10 / 10']], val: 60 }], init(s) { s.o = rng(3).shuffle(range(100)); },
        draw(g, s, t) {
          const a = seg(t, .8, 2.2), b = seg(t, 2.6, 4), nT = s.r, nV = (100 - nT) / 2, B = [[.3, 6.1, '训练集', 'blue'], [6.6, 1.55, '验证集', 'gold'], [8.4, 1.55, '测试集', 'red']];
          g.text(5, 7.6, b < .5 ? (a < .5 ? '100 条数据，原来的顺序' : '先洗牌') : '再切三份', { bold: 1, fs: 17 });
          const pos = i => [1.1 + (i % 20) * .41, 6.4 - Math.floor(i / 20) * .5]; const tgt = j => { const w = j < nT ? 0 : j < nT + nV ? 1 : 2, m = j - [0, nT, nT + nV][w], c = w ? 3 : 14; return [B[w][0] + .28 + (m % c) * (w ? .43 : .42), 4.8 - Math.floor(m / c) * .42, w]; };
          B.forEach(([x, w, n, c], i) => { g.rect(x, 1.2, w, 4.3, { c, w: 2, r: 12, a: b, fill: c, fa: .06 * b }); g.text(x + w / 2, .75, n + ' ' + [nT, nV, nV][i] + ' 条', { c, bold: 1, a: b }); g.text(x + w / 2, .3, ['学规律', '挑 k', '只考一次'][i], { c: 'mut', a: b }); }); if (b > .95) { g.rect(8.4, 1.2, 1.55, 4.3, { c: 'red', w: 4, r: 12 }); g.text(9.17, 1.55, '锁住', { c: 'red', bold: 1, fs: 15 }); }
          range(100).forEach(i => { const j = s.o[i], p0 = pos(i), p1 = pos(j), q = tgt(j), x = LA.lerp(LA.lerp(p0, p1, a), q.slice(0, 2), b); g.rect(x[0] - .16, x[1] - .16, .32, .32, { fill: b > .6 ? B[q[2]][3] : LA.lerp(0, 1, i / 100) > .5 ? 'red' : 'blue', fa: .75, c: null, r: 4 }); });
          if (b < .1) g.text(5, 3.4, g.narrow ? '不洗牌就切，\n两类分不匀，\n考试不公平' : '不洗牌就切：前一半全是蓝类，后一半全是红类，考试就不公平', { c: 'mut', a: 1 - a });
        }
      },
      {
        sec: 'B 选 k', title: 'K 折交叉验证：轮流当考官',
        q: '数据少，舍不得固定留一块验证集，怎么办？',
        body: R`<b>交叉验证</b>（cross-validation）：把训练数据切成 5 折，轮流让一折当验证集，其余 4 折训练，得到 5 个错误率，取平均：\[\text{CV}(k)=\frac15\sum_{i=1}^{5}\text{err}_i(k)\]对每个候选 k 都做一遍，选平均最低的。每条数据都当过一次考题，也都参加过训练。<br>极端情形：折数等于样本数 \(N\)，每次只留 1 个，叫<b>留一法</b>（leave-one-out cross-validation，LOOCV）。选好 k 以后，用全部训练数据重新训练，再上测试集。`,
        bodyS: '五个同学组成学习小组。每轮由一个人出题考其他四个人，轮五轮，每人都当过一次考官。<br>五轮成绩取平均，比只考一轮可靠得多，也没浪费谁。画面上每一行是一轮，金色那格是当轮的考官，右边是这一轮的错误率。换不同的 k，看平均分谁最低。',
        one: '轮流留一折当验证，取平均，再挑平均最低的超参数。', next: '只报一个错误率就够了吗？有时它会掩盖大问题。',
        ex: { q: R`一维数据 \(x=1,2,3.5,6,7\)，标签 A, A, B, B, B。用留一法求 k=1 的错误率。`, s: ['留出 1：最近的是 2（A）✓；留出 2：最近的是 1（A）✓', '留出 3.5：最近的是 2（距 1.5，A）✗', '留出 6：最近的是 7（B）✓；留出 7：最近的是 6（B）✓'], a: R`错 1 个，错误率 \(1/5=0.2\)` },
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'k', label: 'k', opts: [[1, '1'], [5, '5'], [9, '9'], [31, '31'], [61, '61']], val: 5 }],
        init(s) { data(); const o = rng(84).shuffle(range(90)), F = range(5, f => o.filter((_, i) => i % 5 === f)); s.E = {}; [1, 5, 9, 31, 61].forEach(k => { s.E[k] = F.map((va, f) => { const tr = F.flatMap((q, i) => i === f ? [] : q), X = tr.map(i => TR.X[i]), y = tr.map(i => TR.y[i]); return mean(va.map(i => L.knn(X, y, TR.X[i], k) !== TR.y[i] ? 1 : 0)); }); }); },
        draw(g, s, t) {
          const E = s.E[s.k], cur = Math.min(5, Math.floor(t / .8)); g.text(3.4, 7.6, '90 条训练数据切成 5 折', { bold: 1 }); g.text(8.1, 7.6, '这一轮的错误率', { bold: 1 });
          range(5).forEach(f => { const y = 6.6 - f * .95, on = cur > f || t > 4; range(5).forEach(c => g.rect(.5 + c * 1.18, y - .3, 1.1, .62, { fill: c === f ? 'yellow' : 'sky', fa: on ? (c === f ? .95 : .55) : .18, c: c === f ? 'gold' : null, w: 2, r: 6, label: c === f && on ? '验证' : on ? '训练' : '', fs: 13 })); g.text(.2, y, String(f + 1), { bold: 1, c: 'mut' }); if (on) { g.rect(6.9, y - .2, 2.1 * E[f] / .5, .42, { fill: 'red', fa: .7, c: null }); g.text(6.9 + 2.1 * E[f] / .5, y, fmt(E[f] * 100, 0) + '%', { align: 'left', dx: 8, bold: 1 }); } });
          if (t > 4) { const m = mean(E); g.text(8.1, 1.75, 'k = ' + s.k + ' 平均 ' + fmt(m * 100, 1) + '%', { bold: 1, c: 'red', fs: 18 }); const A = Object.keys(s.E).map(k => [k, mean(s.E[k])]), b = A.reduce((a, q) => q[1] < a[1] ? q : a); g.bars(.6, .5, 5.4, 1.1, A.map(q => q[1]), { max: .4, labels: A.map(q => 'k=' + q[0]), vals: v => fmt(v * 100, 1) + '%', c: i => A[i][0] === b[0] ? 'green' : +A[i][0] === s.k ? 'red' : 'gray' }); }
        }
      },
      {
        sec: 'B 选 k', title: '准确率能说明什么',
        g: { q: '1000 个零件里 10 个是次品。有个"检测器"永远说"合格"，它的准确率是多少？', o: ['1%', '50%', '99%'], a: 2, why: '990 个好零件全说对了，准确率 99%，可是一个次品都没抓到。类别很不均衡时，准确率几乎没有信息。' },
        why: ['两种错误的代价往往差很多：漏掉次品和误扔好件不是一回事。', '把对错拆成四格，才看得清错在哪一边。', '日常：垃圾邮件过滤，误删重要邮件比漏放一封更糟｜工业现场：安全检测宁可误报，不能漏报'],
        q: '一个错误率说得清好坏吗？',
        body: R`<b>混淆矩阵</b>把结果拆成四格（"正类"=要抓的次品）：TP（true positive）抓对了，FN（false negative）漏掉了，FP（false positive）误报了，TN（true negative）放对了。\[\text{精确率}=\frac{TP}{TP+FP},\quad \text{召回率}=\frac{TP}{TP+FN}\]精确率问"报警的有多少是真的"，召回率问"真的抓到了多少"。两者常常此消彼长，用调和平均合成一个数：\(F_1=\frac{2PR}{P+R}\)。画面里用 k=9，把报警门槛从"过半"改成"至少 \(m\) 票"，看两者怎么变。`,
        bodyS: '渔网的网眼：网眼小，鱼一条不漏，但捞上来一堆水草；网眼大，捞上来的都是鱼，可也跑掉不少。<br>"捞到了几成的鱼"是<b>召回率</b>，"网里有几成是鱼"是<b>精确率</b>。拖动门槛 m 就是在换网眼：m 越小越容易报警，漏的少了，冤枉的多了。',
        one: '精确率管误报，召回率管漏报，要看你更怕哪一种。', next: 'kNN 全靠距离，那换个单位会不会影响结果？',
        ex: { q: 'TP=30，FP=20，FN=10，TN=940。求准确率、精确率、召回率、F1。', s: [R`准确率 \(=(30+940)/1000=0.97\)`, R`精确率 \(=30/50=0.6\)，召回率 \(=30/40=0.75\)`, R`\(F_1=\frac{2\times0.6\times0.75}{0.6+0.75}=\frac{0.9}{1.35}=0.667\)`], a: '准确率 0.97 看着很好，F1 只有 0.67' },
        scene: '2d', view: V, knobs: [{ k: 'm', label: '至少几票才报警 m', min: 1, max: 9, step: 1, val: 5 }],
        init(s) { s.B = L.blobs(31, [[[4.2, 4], [[3.2, .4], [.4, 2.4]], 170], [[6.6, 5.4], [[.9, 0], [0, .8]], 30]]); s.vt = s.B.X.map((x, i) => { const X = s.B.X.filter((_, j) => j !== i), y = s.B.y.filter((_, j) => j !== i); return sum(L.nn(X, x, 9).map(j => y[j])); }); },
        draw(g, s, t) {
          const c = { TP: 0, FP: 0, FN: 0, TN: 0 }, p = g.panel(0, 0, .6, 1, { title: '200 个零件（留一法，k=9）', x: [-.8, 9.4], y: [-1.2, 9.2] }); s.B.X.forEach((x, i) => { const T = s.B.y[i], P = s.vt[i] >= s.m, k = (P === !!T ? 'T' : 'F') + (P ? 'P' : 'N'); c[k]++; p.dot(x[0], x[1], { r: T ? 6 : 4, c: T ? 'red' : 'gray', a: P || T ? 1 : .5 }); if (P) p.dot(x[0], x[1], { r: 10, fill: 'none', ring: k === 'TP' ? 'green' : 'orange', w: 2.5 }); if (k === 'FN') p.cross(x[0], x[1], { r: 9, c: 'ink', w: 2.5 }); }); s.c = c;
          p.text(4.4, -.75, '红点=次品　绿圈=抓对　橙圈=误报　叉=漏掉', { c: 'mut', fs: 13 }); if (s.locked) return;
          const q = [['TP', 6.4, 5.6, 'green', '抓对'], ['FN', 8.2, 5.6, 'ink', '漏掉'], ['FP', 6.4, 4.1, 'orange', '误报'], ['TN', 8.2, 4.1, 'gray', '放对']]; g.text(8.2, 7.65, '混淆矩阵', { bold: 1, fs: 16 }); g.text(7.3, 7.15, '判次品', { c: 'mut' }); g.text(9.1, 7.15, '判合格', { c: 'mut' }); q.forEach(([k, x, y, col, n]) => { g.rect(x, y, 1.7, 1.35, { fill: col, fa: .16, c: col, w: 2, r: 8 }); g.text(x + .85, y + .85, String(c[k]), { fs: 26, bold: 1, c: col, bg: false }); g.text(x + .85, y + .3, k + ' ' + n, { fs: 13, bg: false }); });
          const P = c.TP / (c.TP + c.FP || 1), Q = c.TP / (c.TP + c.FN || 1), F = P + Q ? 2 * P * Q / (P + Q) : 0, A = (c.TP + c.TN) / 200;[['准确率', A, 'gray'], ['精确率', P, 'orange'], ['召回率', Q, 'green'], ['F1', F, 'purple']].forEach(([n, v, col], i) => { const y = 3.2 - i * .75; g.text(7.35, y, n, { align: 'right', bold: 1 }); g.rect(7.5, y - .18, 2 * v, .36, { fill: col, c: null, r: 4 }); g.text(7.5 + 2 * v, y, fmt(v), { align: v > .75 ? 'right' : 'left', dx: v > .75 ? -6 : 8, bold: 1, c: v > .75 ? 'white' : 'ink', bg: v <= .75 }); });
        },
        info: s => s.c ? `精确率 = ${s.c.TP}/(${s.c.TP}+${s.c.FP})，召回率 = ${s.c.TP}/(${s.c.TP}+${s.c.FN})` : ''
      },
      {
        sec: 'C 细节', title: '特征缩放',
        g: { q: '零件有两个特征：长度（毫米，100–200）和重量（千克，0.1–0.9）。直接算欧氏距离，谁说了算？', o: ['长度，因为数值差得大', '重量，因为对零件更关键', '一样重要，距离公式对两个特征一视同仁地相加'], a: 0, why: '长度差几十，重量差最多 0.8，平方之后重量几乎消失。换成米做单位，结论又会反过来：结果被单位左右了。' },
        q: '换个单位，邻居会不会换人？',
        body: R`画面里颜色只由重量决定，长度和类别无关。用原始数值算距离时，长度的数字大，邻居（绿圈）全是"长度接近"的点，错得一塌糊涂。<br>解决办法是<b>标准化</b>（standardization）：每个特征减去均值、除以标准差，\[x_d'=\frac{x_d-\mu_d}{\sigma_d}\]这样每个特征的均值是 0、标准差是 1，发言权相同。\(\mu_d,\sigma_d\) <b>只用训练集</b>计算，再原样用到验证集和测试集上，否则就是数据泄漏。`,
        bodyS: '两个评委打分，一个用百分制，一个用一分制。直接相加，后一个评委等于没来。<br>长度用毫米，数字动不动差几十；重量用千克，差来差去不到 1。kNN 只听得见嗓门大的那个。<b>标准化</b>就是给两个评委换成同样的话筒。切换按钮，看绿圈圈住的邻居从"一条竖带"变回"附近一圈"。',
        one: '算距离之前先标准化，参数只从训练集来。', next: '除了分类，邻居能不能帮忙预测一个数？',
        drag: '拖动金色的新点', scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '距离用', opts: [['raw', '原始数值'], ['std', '标准化之后']], val: 'raw' }],
        init(s) { const r = rng(12); s.X = range(80, () => [100 + 100 * r(), .1 + .8 * r()]); s.y = s.X.map(x => x[1] + r.n(0, .06) > .5 ? 1 : 0); s.mu = [0, 1].map(d => mean(s.X.map(x => x[d]))); s.sd = [0, 1].map(d => Math.sqrt(mean(s.X.map(x => (x[d] - s.mu[d]) ** 2)))); s.Z = s.X.map(x => x.map((v, d) => (v - s.mu[d]) / s.sd[d])); const loo = X => mean(X.map((x, i) => L.knn(X.filter((_, j) => j !== i), s.y.filter((_, j) => j !== i), x, 7) !== s.y[i] ? 1 : 0)); s.e = { raw: loo(s.X), std: loo(s.Z) }; s.p = [150, .68]; },
        draw(g, s, t) {
          const p = L.P(g, [0, 0, 1, 1], { x: [95, 205], y: [0, 1], xt: [100, 120, 140, 160, 180, 200], yt: [0, .2, .4, .6, .8, 1], xl: '长度 / 毫米', yl: '重量 / 千克' }); if (s.locked) { L.dots(p, s.X, s.y, { r: 6 }); return; }
          const A = s.m === 'raw' ? s.X : s.Z, q = s.m === 'raw' ? s.p : s.p.map((v, d) => (v - s.mu[d]) / s.sd[d]), id = L.nn(A, q, 7), R0 = Math.sqrt(L.d2(A[id[6]], q)), rx = s.m === 'raw' ? R0 : R0 * s.sd[0], ry = s.m === 'raw' ? R0 : R0 * s.sd[1]; p.clip(() => { p.ellipse(s.p[0], s.p[1], rx, Math.min(ry, 3), 0, { c: 'gold', dash: true, fill: 'yellow', fa: .14, w: 2.5 }); }); L.dots(p, s.X, s.y, { r: 6 }); id.forEach(i => { p.dot(...s.X[i], { r: 10, fill: 'none', ring: 'green', w: 3 }); }); const v = sum(id.map(i => s.y[i])); s.v = v; p.handle('p', s.p, { c: 'gold' }); p.text(...s.p, v > 3 ? '判红' : '判蓝', { bold: 1, dy: 26, c: v > 3 ? 'red' : 'blue', tag: true });
        },
        info: s => `7 个邻居里红 ${s.v == null ? '…' : s.v} 票。留一法错误率：原始 <b class="no">${fmt(s.e.raw * 100, 0)}%</b>，标准化 <b class="ok">${fmt(s.e.std * 100, 0)}%</b>`
      },
      {
        sec: 'C 细节', title: 'kNN 回归：邻居取平均',
        q: '邻居能不能帮忙预测一个数？',
        body: R`把投票换成取平均，就是 kNN <b>回归</b>：\[\hat y(\mathbf x)=\frac1k\sum_{n\in\mathcal N_k(\mathbf x)}y_n\]也可以让近的邻居话语权更大，按距离的倒数加权：\[\hat y(\mathbf x)=\frac{\sum_n w_n y_n}{\sum_n w_n},\quad w_n=\frac{1}{\|\mathbf x-\mathbf x_n\|}\]\(\|\cdot\|\) 就是欧氏长度。k=1 时曲线跟着每个点跳，k 很大时被抹成一条平线。注意两端：右边没有数据，平均值只能停在原地，kNN <b>不会外推</b>。`,
        bodyS: '估二手车的价格，找最像的 k 辆车，把成交价平均一下。<br>只看 1 辆，恰好那辆车主急着出手，价格就偏了；看 25 辆，小车大车混在一起，也不准。加权平均的意思是：越像你的那辆，说话越算数。<br>拖动 k，看紫线从"跟着每个点跳"变成"几乎躺平"。',
        one: '回归时把投票换成平均，k 同样控制平滑程度。', next: '特征越多，信息越多，kNN 会不会越准？',
        ex: { q: R`邻居的距离为 1、2、4，对应的 \(y\) 为 10、16、20。求 k=3 的普通平均和倒数加权平均。`, s: [R`普通：\((10+16+20)/3=15.33\)`, R`权重 \(1,\ 0.5,\ 0.25\)，和为 \(1.75\)`, R`加权：\((10+8+5)/1.75=23/1.75=13.14\)`], a: '15.33 和 13.14。加权后更靠近最近的那个 10' },
        scene: '2d', view: V, knobs: [{ k: 'k', label: '邻居数 k', min: 1, max: 28, step: 1, val: 5 }, { type: 'chips', k: 'w', label: '平均方式', opts: [['u', '一人一票'], ['d', '越近越重']], val: 'u' }],
        init(s) { const r = rng(6); s.x = range(28, i => .3 + i * .3 + r() * .12).filter(v => v < 8.4); s.f = x => 3 + 1.8 * Math.sin(x * .95) + .12 * x; s.y = s.x.map(x => s.f(x) + r.n(0, .42)); },
        draw(g, s, t) {
          const p = L.P(g, [0, 0, 1, 1], { x: [0, 10], y: [0, 7], xt: [0, 2, 4, 6, 8, 10], yt: [2, 4, 6], xl: 'x', yl: 'y' }), kk = Math.min(s.k, s.x.length), pr = x => { const id = s.x.map((v, i) => [Math.abs(v - x), i]).sort((a, b) => a[0] - b[0]).slice(0, kk), w = id.map(q => s.w === 'u' ? 1 : 1 / (q[0] + .02)); return sum(id.map((q, i) => w[i] * s.y[q[1]])) / sum(w); };
          p.plot(s.f, 0, 10, { c: 'green', dash: true, w: 2 }); p.text(1.9, s.f(1.9), '真实曲线', { c: 'green', bold: 1, dy: -30 }); s.x.forEach((x, i) => p.dot(x, s.y[i], { c: 'blue', r: 6, ring: 'white' })); const e = .2 + 9.7 * seg(t, 0, 2.5); p.plot(pr, 0, e, { c: 'purple', w: 3.5, n: 300 }); const u = t < 2.5 ? e : 5 + 4.4 * Math.sin((t - 2.5) * .5), id = s.x.map((v, i) => [Math.abs(v - u), i]).sort((a, b) => a[0] - b[0]).slice(0, kk); id.forEach(q => { p.line(u, pr(u), s.x[q[1]], s.y[q[1]], { c: 'gold', w: 1.5 }); }); p.dot(u, pr(u), { c: 'gold', r: 8, ring: 'ink' }); if (t > 2.5) p.text(9.3, pr(9.8), '没有数据，只能躺平', { c: 'mut', dy: 26, dx: -16, fs: 13 });
        }
      },
      {
        sec: 'D 局限', title: '维数灾难：高维里的"附近"',
        g: { q: '数据均匀撒在 10 维的单位方块里。要圈住离你最近的 10% 数据，小方块的边长得占整条边的多少？', o: ['约 10%', '约 32%', '约 79%'], a: 2, why: R`体积是边长的 10 次方：\(e^{10}=0.1\)，所以 \(e=0.1^{1/10}\approx0.79\)。说是"邻居"，其实横跨了几乎整个范围。` },
        why: ['直觉来自二维、三维，到了几十维就不灵了。', '知道它，才明白为什么要先降维、为什么图像不能直接上 kNN。', '日常：交友条件列得越多，"各方面都像"的人越少｜工业现场：给传感器随手加几十个无关特征，kNN 反而变差'],
        q: '特征越多，kNN 会不会越准？',
        body: R`想圈住占比 \(r\) 的数据，小方块边长要满足 \(e^D=r\)，即\[e_D(r)=r^{1/D}\]\(r=0.1\) 时：\(D=2\) 要 0.32，\(D=10\) 要 0.79，\(D=100\) 要 0.98。右图是真的在 \(D\) 维方块里撒 300 个点，量它们到同一个查询点的距离（除以最远的）。维数一高，<b>最近和最远几乎一样远</b>，"最近邻"失去意义。要保持同样的密度，数据量得随 \(D\) 指数增长。这就是<b>维数灾难</b>。`,
        bodyS: '一条街上找邻居，走两步就到。一片广场上，要多走一点。一栋楼里，还要上下找。每多一个维度，就多一个"可以跑开"的方向，同样多的点一下子显得<b>空荡荡</b>。<br>右边的柱子是所有人离你的距离。维数升高，柱子全挤到右边：人人都离你差不多远，"最近的那个"也没什么特别。',
        one: '维数一高，点都变得一样远，邻居不再有代表性。', next: 'kNN 还有什么代价？什么时候该用它？',
        ex: { q: R`数据均匀分布在 5 维单位方块里，想圈住 1% 的数据，边长要多少？`, s: [R`\(e^5=0.01\)`, R`\(e=0.01^{0.2}=10^{-0.4}\)`], a: R`约 0.40，每条边都要覆盖四成的范围` },
        note: '真实数据往往不均匀，常集中在低维的曲面附近，所以 kNN 在一些高维数据上仍然能用。第 13 章会讲怎么找出那个低维曲面。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'D', label: '维数 D', opts: [[1, '1'], [2, '2'], [5, '5'], [10, '10'], [50, '50'], [200, '200']], val: 2 }],
        init(s) { s.H = {}; [1, 2, 5, 10, 50, 200].forEach(D => { const r = rng(40 + D), q = range(D, () => r()), d = range(300, () => Math.sqrt(sum(q.map(v => (v - r()) ** 2)))), m = Math.max(...d), h = Array(25).fill(0); d.forEach(v => h[Math.min(24, Math.floor(v / m * 25))]++); s.H[D] = { h, r: Math.min(...d) / m }; }); },
        draw(g, s, t) {
          const D = s.locked ? 2 : s.D, e = .1 ** (1 / D), k = seg(t, 0, 1), a = g.panel(0, .08, .45, .86, { title: '圈住 10% 数据要多长的边', x: [-.1, 1.1], y: [-.34, 1.1], free: false }); a.rect(0, 0, 1, 1, { c: 'ink', w: 2, r: 0 }); if (!s.locked) { a.rect(0, 0, e * k, D === 1 ? .06 : e * k, { fill: 'gold', fa: .45, c: 'gold', w: 2, r: 0 }); a.arrow(0, -.07, e * k, -.07, { both: true, c: 'gold', w: 2.5 }); } if (s.locked) a.text(.5, -.07, '边长 = ？', { c: 'gold', bold: 1, dy: 17, fs: 16 }); else a.text(e / 2, -.07, '边长 ' + fmt(e), { c: 'gold', bold: 1, dy: 17, fs: 16 }); if (!s.locked) a.text(.5, -.29, D > 2 ? '（示意：每条边都要覆盖这么长）' : D === 2 ? '面积 0.32² ≈ 0.1' : '一条线段', { c: 'mut', fs: 13, dy: g.narrow ? 26 : 0 });
          if (s.locked) { const q = g.panel(.48, .08, 1, .86, { title: '题目设定', x: [0, 1], y: [0, 1] }); [['10 个特征，也就是 10 维', .76], ['数据均匀撒在单位方块里', .58], ['要圈进离你最近的 10%', .4], ['小方块的边要占多长？', .19]].forEach(([w, y], i) => q.text(.5, y, w, { c: i === 3 ? 'gold' : 'ink', bold: 1, fs: 17, bg: false })); return; } const H = s.H[D], b = L.P(g, [.48, .08, 1, .86], { title: '300 个点到查询点的距离 ÷ 最远距离', x: [0, 1], y: [0, 1.1], xt: [0, .25, .5, .75, 1] }), m = Math.max(...H.h); H.h.forEach((v, i) => { if (v) b.rect(i / 25, 0, .036, v / m * k, { fill: 'blue', fa: .65, c: null, r: 2 }); }); b.line(H.r, 0, H.r, 1.02, { c: 'red', w: 2.5, dash: true }); b.text(H.r, 1.02, '最近的在 ' + fmt(H.r), { c: 'red', bold: 1, dy: -10, align: H.r > .6 ? 'right' : 'left' });
        },
        info: s => `D = ${s.D}：\\(e=0.1^{1/${s.D}}\\) = <b>${fmt(.1 ** (1 / s.D), 3)}</b>，最近 ÷ 最远 = <b>${fmt(s.H[s.D].r, 3)}</b>`
      },
      {
        sec: 'D 局限', title: '什么时候用 kNN',
        q: 'kNN 有什么代价？什么时候该用它？',
        body: R`kNN "训练"只是把数据存下来，代价全在<b>预测</b>：每来一个新点，要和 \(N\) 个训练点各算一次 \(D\) 维距离，约 \(N\!\times\! D\) 次运算。而直线这样的参数模型，预测只要约 \(D\) 次。<br><table><tr><th>适合</th><th>不适合</th></tr><tr><td>维数低、数据够密</td><td>几十上百维的原始特征</td></tr><tr><td>边界形状复杂、说不出公式</td><td>要求毫秒级预测、数据很大</td></tr><tr><td>想要一个快速基准</td><td>特征单位混乱又没缩放</td></tr></table>它常被用作<b>基准</b>：新方法连 kNN 都比不过，就要查一查哪里出错。`,
        bodyS: 'kNN 像开卷考试：平时什么都不用背，考场上再翻书。书薄还好，书有一百万页，每道题都从头翻到尾，就来不及了。<br>另一类学生考前把书读薄成一条公式，考场上一代就出结果。画面上方是翻书的，下方是套公式的，把 \(N\) 拖大，看两边的用时差多少。',
        one: 'kNN 训练零成本，预测很贵，适合低维和做基准。', next: '下一类方法反过来：先把数据浓缩成几个参数。第一个例子是一枚硬币。',
        mis: 'kNN 没有训练，所以没有超参数——k、距离、是否加权、怎样缩放都是超参数，都要用验证集选。',
        scene: '2d', view: V, knobs: [{ k: 'n', label: '训练点数 N', min: 20, max: 400, step: 20, val: 200 }],
        init(s) { const r = rng(9); s.P = range(400, () => [.5 + 5.6 * r(), 3.7 + 3.5 * r()]); s.q = [3.3, 5.4]; },
        draw(g, s, t) {
          const u = t % 6, sp = 100, done = Math.min(s.n, Math.floor(u * sp)); g.rect(.2, 3.4, 6.2, 4.1, { c: 'line', r: 12, fill: 'panel', fa: .8 }); g.text(3.3, 7.75, 'kNN：和每个训练点都算一次距离', { bold: 1 }); s.P.slice(0, s.n).forEach((p, i) => g.dot(...p, { r: 4, c: i < done ? 'blue' : 'gray', a: i < done ? 1 : .35 })); if (done < s.n) g.line(...s.q, ...s.P[done], { c: 'gold', w: 2 }); g.dot(...s.q, { r: 8, c: 'gold', ring: 'ink' }); g.text(8.3, 6, '已算 ' + done + ' / ' + s.n, { fs: 18, bold: 1, c: 'blue' }); g.text(8.3, 5.2, done < s.n ? '还没出结果……' : '出结果', { c: done < s.n ? 'mut' : 'green', bold: 1 });
          g.rect(.2, .7, 6.2, 1.9, { c: 'line', r: 12, fill: 'panel', fa: .8 }); g.text(3.3, 2.9, '直线模型：只代一次公式', { bold: 1 }); g.text(3.3, 1.65, 'y = w₁x₁ + w₂x₂ + b', { fs: 22, bold: 1, c: 'purple' }); g.text(8.3, 1.65, u > .05 ? '出结果' : '', { c: 'green', bold: 1, fs: 18 }); g.text(5, .25, '（播放速度放慢了很多，只看比例）', { c: 'mut', fs: 13 });
        },
        info: s => `一次预测：kNN 约 N×D = ${s.n}×2 = <b class="no">${s.n * 2}</b> 次乘法，直线模型约 <b class="ok">2</b> 次`
      }
    ],
    quiz: [
      { q: 'k=1 的 kNN 在训练集上错误率为 0（没有重复点）。这说明？', o: ['说明模型已经学得非常好了', '说明训练数据干干净净，里面一点噪声和标错的点都没有', '几乎说明不了，要看新数据', '说明这批数据本身很容易分开'], a: 2, e: '每个训练点最近的邻居是它自己，错误率必然是 0。要在验证集或测试集上打分。' },
      { q: '把 k 从 1 逐渐加大到 N，模型的变化是？', o: ['从欠拟合到过拟合', '从过拟合到欠拟合', '一直更准', '决策边界越来越崎岖'], a: 1, e: 'k 小时边界崎岖，容易记住噪声；k=N 时处处都是全体投票，永远输出多数类，太粗。' },
      { q: '哪种做法造成了数据泄漏？', o: ['用验证集挑 k，再在测试集上报一次成绩', '用训练集算出的均值和标准差去缩放测试集', '先用全部数据算均值和标准差，再切分训练集和测试集', '挑好 k 之后，用训练集加验证集重新训练'], a: 2, e: '测试集的信息通过均值和标准差混进了训练。正确做法是只用训练集计算，再套到测试集上。' },
      { q: '癌症筛查最怕漏诊，首先应该看重哪个指标？', o: ['召回率', '精确率', '准确率', '训练错误率'], a: 0, e: '漏诊就是 FN。召回率 = TP/(TP+FN)，直接反映漏了多少。' },
      { q: R`数据均匀分布在 \(D\) 维单位方块里，要圈住 10% 的数据，边长随 \(D\) 增大会怎样？`, o: ['越来越小', '一直是 0.1', '先增后减', '趋近于 1'], a: 3, e: R`\(e=0.1^{1/D}\)，\(D\to\infty\) 时趋近 1："附近"变成了"全部"。` },
      { q: '关于 kNN 的计算代价，正确的是？', o: ['训练开销很大，但预测一次很便宜', '训练几乎不花时间，预测要扫过训练数据', '训练和预测的开销都很小', '预测开销与训练点数量无关'], a: 1, e: '它把数据原样存下来，每次预测都要算 N 个距离（不用索引结构时）。' }
    ],
    drills: [
      { q: R`训练数据：\((1,1)\) A，\((2,1)\) A，\((4,3)\) B，\((5,4)\) B，\((3,1)\) B。新点 \((2,2)\)。用曼哈顿距离，分别求 k=1 和 k=3 的结果；并给出 k=3 时 \(p(y=\text{B})\)。`, en: R`Training data: \((1,1)\) A, \((2,1)\) A, \((4,3)\) B, \((5,4)\) B, \((3,1)\) B. A new point is \((2,2)\). Using the Manhattan distance, determine the prediction for k=1 and for k=3, and state \(p(y=\text{B})\) for k=3.`, s: [R`距离：\((1,1)\to2\)，\((2,1)\to1\)，\((4,3)\to3\)，\((5,4)\to5\)，\((3,1)\to2\)`, 'k=1：最近的是 (2,1) → A', 'k=3：(2,1) A、(1,1) A、(3,1) B → A 两票，B 一票'], a: R`k=1 判 A；k=3 判 A，\(p(y=\text{B})=1/3\)` },
      { q: R`一维数据 \(x=1,2,3.5,6,7\)，标签 A, A, B, B, B。用留一法求 k=3 的错误率，并和 k=1（0.2）比较，选哪个？`, en: R`One-dimensional data \(x=1,2,3.5,6,7\) with labels A, A, B, B, B. Compute the leave-one-out error rate for k=3 and compare it with that of k=1 (0.2). Which k do you choose?`, s: ['留出 1：邻居 2、3.5、6 → A、B、B → 判 B ✗', '留出 2：邻居 1、3.5、6 → A、B、B → 判 B ✗', '留出 3.5：邻居 2、1、6 → A、A、B → 判 A ✗', '留出 6：邻居 7、3.5、2 → B、B、A → 判 B ✓；留出 7：邻居 6、3.5、2 → 判 B ✓'], a: 'k=3 的错误率 3/5=0.6，选 k=1' },
      { q: R`两个特征的训练集均值为 \((150,\ 0.5)\)，标准差为 \((25,\ 0.2)\)。点 \(\mathbf a=(150,0.9)\)、\(\mathbf b=(170,0.5)\)，查询点 \(\mathbf q=(150,0.5)\)。标准化前后，谁离 \(\mathbf q\) 更近？`, en: R`The training set of two features has mean \((150,\ 0.5)\) and standard deviation \((25,\ 0.2)\). Consider the points \(\mathbf a=(150,0.9)\) and \(\mathbf b=(170,0.5)\) and the query \(\mathbf q=(150,0.5)\). Which point is closer to \(\mathbf q\) before standardisation, and which one after?`, s: [R`原始：\(\mathbf a\) 的距离 0.4，\(\mathbf b\) 的距离 20，\(\mathbf a\) 近得多`, R`标准化后 \(\mathbf q=(0,0)\)，\(\mathbf a=(0,\ 0.4/0.2)=(0,2)\)，\(\mathbf b=(20/25,\ 0)=(0.8,0)\)`, '距离变成 2 和 0.8'], a: R`标准化前是 \(\mathbf a\)，标准化后是 \(\mathbf b\)。邻居换人了` },
      { q: '有 1000 条数据，想在 k=1、3、5、7 里挑一个，并给出诚实的最终成绩。写出完整流程。', en: R`You have 1000 data points, want to choose among k=1, 3, 5, 7, and want to report an honest final score. Write down the complete procedure.`, s: ['打乱后先留出测试集（比如 200 条），锁起来', '剩下 800 条做 5 折交叉验证：每个 k 训练和评价 5 次，取平均错误率', '标准化的均值、标准差在每一轮里只用当轮的训练折计算', '选平均错误率最低的 k，用全部 800 条重新"训练"', '最后在 200 条测试集上算一次错误率'], a: '交叉验证选 k，测试集只用一次；一共训练 4×5+1=21 次' }
    ],
    summary: [
      { t: 'kNN', d: '找最近的 k 个，分类投票，回归取平均', f: R`p(y=c|\mathbf x)=\frac1k\sum_{n\in\mathcal N_k}\mathbb I(y_n=c)` },
      { t: 'k 的作用', d: '小 → 过拟合；大 → 欠拟合', f: R`k:\ 1\ \longrightarrow\ N` },
      { t: '诚实打分', d: '训练集学、验证集挑、测试集只考一次', f: R`\text{CV}(k)=\frac1S\sum_{i=1}^{S}\text{err}_i(k)` },
      { t: '两类错误', d: '误报看精确率，漏报看召回率', f: R`P=\frac{TP}{TP+FP},\ \ R=\frac{TP}{TP+FN}` },
      { t: '缩放', d: '先标准化再算距离，参数只来自训练集', f: R`x_d'=\frac{x_d-\mu_d}{\sigma_d}` },
      { t: '维数灾难', d: '高维里"附近"横跨整个范围', f: R`e_D(r)=r^{1/D}\to1` }
    ],
    read: [
      { b: 'bishop', s: '1.3–1.4 节、2.5.2 节', t: '读模型选择、维数灾难和近邻方法' },
      { b: 'pml1', s: '16.1 节', t: '读 kNN 分类和它在高维里的问题' }
    ]
  });
  void clamp;
})();
