/* IN2064 第 1 章：机器学习与概率。先看"让数据定规则"，再把后面 13 章都要用的概率补齐 */
(function () {
  const L = LIB_in2064, { fmt, seg, rng, range, sum, mean, gauss, clamp, lerp } = LA;
  const V = { x: [0, 10], y: [0, 8] };
  /* 第 1 步的数据：两种螺栓的重量（克） */
  const r1 = rng(11), SH = range(16, () => r1.n(20, 2.1)), LO = range(16, () => r1.n(26, 2.1)), err = th => SH.filter(v => v > th).length + LO.filter(v => v <= th).length;
  const BEST = (() => { let b = [99, 0]; const T = []; for (let t = 14; t <= 32; t += .1) { const e = err(t); if (e < b[0]) { b = [e, t]; T.length = 0; } if (e === b[0]) T.push(t); } return { e: b[0], t: (T[0] + T[T.length - 1]) / 2 }; })();
  const PT = [[57, 3], [32, 8]]; /* 行 = 机器 A/B，列 = 合格/次品 */

  RCI.chapter(1, {
    title: '机器学习与概率', en: 'Machine Learning and Probability',
    intro: { need: '高中数学就够：函数图像、求和、面积。微积分和矩阵用到时会当场讲。', goals: ['说清楚"学习"到底是在做什么：模型、参数、损失', '分清分类、回归、聚类三类任务', '用求和规则、乘积规则和贝叶斯公式算出后验概率', '手算期望、方差、协方差和相关系数', '说明独立、条件独立、独立同分布的区别'] },
    steps: [
      {
        sec: 'A 学什么', title: '不写死规则，让数据来定',
        why: ['有些规则人说不清，或者写死了很快就过时。', '机器学习用数据自动选出规则里的数字，换一批数据就能重选。', '日常：邮箱自动认出垃圾邮件｜工业现场：按重量、图像自动分拣零件，换型号时重新学一次就行'],
        q: '传送带上有长、短两种螺栓，机器怎么知道"多重算长"？',
        body: R`每个螺栓有一个<b>输入</b> \(x\)（重量）和一个<b>标签</b> \(y\)（短或长）。规则的形式先定好："重量大于 \(\theta\) 就判为长"。这叫<b>模型</b>，里面没定下来的数字 \(\theta\) 叫<b>参数</b>。<br>再定一个打分办法：判错几个。这叫<b>损失</b>。<b>学习</b>就是在数据上找让损失最小的参数：\[\hat\theta=\arg\min_{\theta}\ \text{损失}(\theta)\]下面的曲线就是把每个 \(\theta\) 都试一遍得到的。`,
        bodyS: '新来的分拣员不知道多重算"长螺栓"。你不用讲道理，只要给他 32 个已经分好的螺栓，让他自己试：分界线放这里，错几个？放那里，又错几个？<br>画面上方的竖线就是他的分界线，打叉的是分错的。下方的曲线记着<b>每个位置错几个</b>。最低点，就是他学到的规则。',
        one: '学习 = 选好模型，再用数据挑出损失最小的参数。', next: '所有问题都能写成"猜标签"吗？',
        mis: '机器学习是让机器"理解"螺栓——它只是在一族候选规则里，挑出最符合数据的那一条。',
        note: '真实问题的参数可能有上百万个，没法一个个试，第 7 章会讲怎么聪明地找。',
        drag: '拖动分界线上的圆点', knobs: [{ type: 'button', label: '让机器把每个位置都试一遍', on(s) { s.sw = 0; s.dragged = false; } }],
        scene: '2d', view: V, init(s) { s.p = [17, .86]; s.sw = -1.2; s.seen = 14; },
        draw(g, s, t, dt) {
          if (s.sw != null && !s.dragged) { s.sw += dt; const k = clamp(s.sw / 3.2, 0, 1); if (s.sw > 0) { s.p[0] = s.sw < 3.2 ? 14 + 18 * k : lerp(32, BEST.t, seg(s.sw, 3.4, 4.6)); s.seen = Math.max(s.seen, 14 + 18 * k); } }
          const th = s.p[0], a = L.P(g, [0, 0, 1, .47], { title: '32 个已经分好的螺栓', x: [13, 33], y: [0, 1], xt: [15, 20, 25, 30], xl: '重量 / 克' });
          a.rect(13, 0, th - 13, 1, { fill: 'blue', fa: .08, c: null, r: 0 }); a.rect(th, 0, 33 - th, 1, { fill: 'red', fa: .08, c: null, r: 0 });
          SH.forEach((v, i) => { a.dot(v, .3 + .045 * (i % 7), { c: 'blue', r: 6 }); if (v > th) a.cross(v, .3 + .045 * (i % 7), { r: 9, w: 3 }); }); LO.forEach((v, i) => { a.dot(v, .3 + .045 * ((i * 3) % 7), { c: 'red', r: 6 }); if (v <= th) a.cross(v, .3 + .045 * ((i * 3) % 7), { r: 9, w: 3 }); });
          a.line(th, 0, th, .86, { c: 'gold', w: 3 }); a.text(th, .72, '← 判为短', { c: 'blue', bold: 1, dx: -48 }); a.text(th, .72, '判为长 →', { c: 'red', bold: 1, dx: 48 }); a.handle('th', s.p, { c: 'gold', lockY: true, min: [14, 0], max: [32, 1] });
          const b = L.P(g, [0, .5, 1, 1], { title: '分错的个数（损失）', x: [13, 33], y: [0, 18], xt: [15, 20, 25, 30], yt: [0, 5, 10, 15], xl: '分界线 θ' }), P = []; for (let u = 14; u <= Math.max(s.seen, s.dragged ? 32 : 14); u += .1) P.push([u, err(u)]); b.path(P, { c: 'purple', w: 3 });
          b.dot(th, err(th), { c: 'gold', r: 8, ring: 'ink' }); if (s.seen > 31 && !s.locked) b.text(BEST.t, BEST.e, '最少错 ' + BEST.e + ' 个', { c: 'purple', bold: 1, dy: -26 });
        },
        info: s => `现在 θ = <b>${fmt(s.p[0], 1)}</b> 克，分错 <b class="no">${err(s.p[0])}</b> 个，共 32 个`
      },
      {
        sec: 'A 学什么', title: '三类任务：分类、回归、聚类',
        q: '所有问题都是"猜标签"吗？',
        body: R`按"给了什么、要什么"分三类，这决定了选哪种算法：<br>• <b>分类</b>：给输入 \(\mathbf x\) 和类别标签，预测类别（长/短、猫/狗）。<br>• <b>回归</b>：给输入和一个数，预测数值（还剩几分钟电）。<br>• <b>聚类</b>：只给输入，<b>没有标签</b>，自己找出结构。<br>前两种有标准答案，叫<b>监督学习</b>；第三种没有，叫<b>无监督学习</b>。\(\mathbf x\) 用粗体，因为它常常是一串数字，比如（重量，长度）。`,
        bodyS: '同样一堆零件，可以布置三种作业：<br>• 照着样品分成两筐：<b>分类</b>；<br>• 看前几天的读数，估明天的读数：<b>回归</b>；<br>• 什么都不告诉你，让你自己看着分堆：<b>聚类</b>。<br>前两种作业发了参考答案，第三种没有。点下面的按钮，看同一块画布上三种作业长什么样。',
        one: '有答案的是监督学习，没答案的是无监督学习。', next: '数据总带着偶然性，怎样用数学描述"说不准"？',
        mis: '输出是数字就一定是回归——邮政编码、类别编号也是数字，但它们之间没有大小远近，属于分类。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '任务', opts: [['c', '分类'], ['r', '回归'], ['u', '聚类']], val: 'c' }],
        init(s) { s.B = L.blobs(5, [[[3, 5.2], [[.5, .1], [.1, .5]], 22], [[6.8, 3], [[.6, -.1], [-.1, .5]], 22]]); const H = L.logreg(s.B.X, s.B.y, { it: 1500, lr: .3 }); s.w = H[H.length - 1].w; const r = rng(4); s.Rx = range(24, i => 1.2 + i * .33); s.Ry = s.Rx.map(x => 1.4 + .55 * x + r.n(0, .45)); s.rw = L.ridge(s.Rx.map(x => [1, x]), s.Ry); s.KM = L.kmeans(s.B.X, [[2, 3], [8, 4]]); },
        draw(g, s, t) {
          const k = seg(t % 6, 1.2, 2.4), p = L.P(g, [0, 0, 1, 1], { x: [0, 10], y: [0, 8], xl: s.m === 'r' ? '输入 x' : 'x₁', yl: s.m === 'r' ? '要预测的数 y' : 'x₂' });
          if (s.m === 'c') { const q = [6.4, 5.4]; L.dots(p, s.B.X, s.B.y, { r: 6 }); L.hline(p, s.w.slice(0, 2), s.w[2], { c: 'purple', a: k }); const c = LA.dot(s.w, [...q, 1]) > 0; p.dot(...q, { r: 10, c: k > .8 ? (c ? 'red' : 'blue') : 'gray', ring: 'ink' }); p.text(...q, k > .8 ? '判为' + (c ? '红' : '蓝') : '新零件：哪一类？', { dy: -24, bold: 1 }); p.text(9.4, .7, '给了：输入 + 类别标签（颜色）', { align: 'right', c: 'mut' }); }
          if (s.m === 'r') { s.Rx.forEach((x, i) => p.dot(x, s.Ry[i], { c: 'blue', r: 6, ring: 'white' })); const f = x => s.rw[0] + s.rw[1] * x; p.line(.8, f(.8), .8 + 8.6 * k, f(.8 + 8.6 * k), { c: 'purple', w: 3 }); if (k > .9) { p.line(8.9, 0, 8.9, f(8.9), { c: 'gold', dash: true }); p.line(0, f(8.9), 8.9, f(8.9), { c: 'gold', dash: true }); p.dot(8.9, f(8.9), { c: 'gold', r: 9, label: '预测 ' + fmt(f(8.9), 1) }); } p.text(9.4, .7, '给了：输入 + 一个数', { align: 'right', c: 'mut' }); }
          if (s.m === 'u') { const h = s.KM[s.KM.length - 1]; L.dots(p, s.B.X, k > .5 ? h.z.map(z => z + 2) : null, { r: 6, c: 'gray' }); if (k > .5) h.M.forEach((m, i) => p.circle(m[0], m[1], 2, { c: L.CC[i + 2], dash: true, a: k })); p.text(9.4, .7, '只给了输入，没有任何标签', { align: 'right', c: 'mut' }); }
        }
      },
      {
        sec: 'B 概率', title: '随机变量：怎样描述说不准',
        g: { q: '一颗公平的骰子掷 60 次，六个点数正好各出现 10 次的概率大约是多少？', o: ['大约 50%', '不到万分之一', '大约 1/6'], a: 1, why: '"各 10 次"是单个看最可能的一种结果，可是六个次数的组合有 800 多万种，摊到它头上只剩约 0.000075，大约 1.3 万轮才碰上一次。单次结果说不准，次数越多，频率越贴近 1/6；概率描述的是这个长期趋势。' },
        why: ['传感器读数、零件尺寸、用户行为都有偶然性。', '用"分布"把所有可能的结果和各自的可能性一次列清楚。', '日常：天气预报说降水概率 70%｜工业现场：测同一段距离十次，激光雷达会给出十个略有不同的读数'],
        q: '怎样用数学描述"说不准"？',
        body: R`<b>随机变量</b> \(X\) 是一个取值不确定的量，比如骰子的点数。把每个可能取值 \(x\) 的概率列成表，就是它的<b>分布</b> \(p(x)=P(X=x)\)。两条硬规矩：\[p(x)\ge 0,\qquad \sum_x p(x)=1\]公平骰子的分布是 \(p(1)=\dots=p(6)=\tfrac16\)。拖动次数 \(N\)，看实际频率（蓝柱）怎样靠近概率（虚线）。这个现象叫<b>大数定律</b>。`,
        bodyS: '掷一次骰子，谁也说不准是几点。掷六千次，你却敢打赌每个点数差不多各一千次。<br>"分布"就是这张底牌：把所有结果和它们的机会列在一张表里，加起来正好是 1。蓝柱是真的掷出来的比例，虚线是底牌。把次数往右拖，看蓝柱怎么一点点<b>靠到虚线上</b>。',
        one: '分布 = 所有可能结果和各自的概率，总和为 1。', next: '骰子只有六种结果，可距离读数有无穷多种，怎么办？',
        scene: '2d', view: V, knobs: [{ k: 'N', label: '掷几次 N', min: 6, max: 3000, step: 6, val: 60 }],
        init(s) { const r = rng(21); s.D = range(3000, () => r.int(6)); },
        draw(g, s, t) {
          const n = Math.max(Math.min(s.N, 12), Math.round(s.N * (s.locked ? 1 : seg(t, 0, 1.5)))), c = Array(6).fill(0); for (let i = 0; i < n; i++) c[s.D[i]]++;
          const p = L.P(g, [0, 0, 1, 1], { title: '每个点数出现的频率', x: [0, 7.3], y: [0, .56], yt: [0, .1, .2, .3, .4, .5] }); if (s.locked) { range(6, i => { p.rect(.44 + i, 0, .72, .4, { c: 'mut', w: 1.5, dash: true }); p.text(.8 + i, .2, '？', { c: 'mut', bold: 1, fs: 20, bg: false }); p.text(.8 + i, 0, (i + 1) + ' 点', { c: 'mut', fs: 12, dy: 13, bg: false }); }); p.text(3.3, .48, '掷 60 次，每个点数各出几次？', { c: 'mut', bold: 1, fs: 17 }); return; }
          p.bars(.3, 0, 6, .5, c.map(v => v / n), { max: .5, labels: ['1 点', '2 点', '3 点', '4 点', '5 点', '6 点'], vals: (v, i) => fmt(v, 3), c: 'blue' }); p.line(.3, 1 / 6, 6.3, 1 / 6, { c: 'red', dash: true, w: 2.5 }); p.text(6.4, 1 / 6, '概率 1/6', { c: 'red', bold: 1, align: 'left' }); if (s.N === 60) p.text(3.3, .48, '6 根柱子一齐停在 10 次：概率约 0.000075', { c: 'mut', bold: 1, fs: 15 }); s.c = c; s.n = n;
        },
        info: s => s.c ? `掷了 ${s.n} 次，次数：${s.c.join('、')}；离 1/6 最远的频率差 <b>${fmt(Math.max(...s.c.map(v => Math.abs(v / s.n - 1 / 6))), 3)}</b>` : ''
      },
      {
        sec: 'B 概率', title: '连续的量：概率密度',
        g: { q: '概率不会超过 1。那么"概率密度"能大于 1 吗？', o: ['不能，密度就是概率，超不过 1', '能，只要曲线下总面积还是 1', '能，密度大于 1 时，曲线下的总面积也跟着超过 1'], a: 1, why: '密度是"每单位长度上有多少概率"。曲线很窄时必须很高，面积才凑得够 1。' },
        q: '取值有无穷多种时，概率怎么写？',
        body: R`距离读数可以是任何实数，正好等于某个数的概率是 0，所以改用<b>概率密度</b> \(p(x)\)，<b>面积才是概率</b>：\[P(a\le X\le b)=\int_a^b p(x)\,dx,\quad \int p(x)\,dx=1\]（积分号就是"求曲线下的面积"。）最常用的是<b>高斯分布</b>（正态分布）：\[\mathcal N(x\mid\mu,\sigma^2)=\frac{1}{\sqrt{2\pi}\,\sigma}\,e^{-\frac{(x-\mu)^2}{2\sigma^2}}\]\(\mu\) 定中心，\(\sigma\) 定胖瘦。`,
        bodyS: '把 1 公斤沙子撒在一把尺子上。问"正好 2.000 米那个点上有多少沙"，答案是 0；要问"1.9 到 2.1 米之间有多少沙"才有意义。<br>曲线的高度是沙子堆得<b>多密</b>，两个圆点之间的绿色面积才是<b>多少沙</b>。把 \\(\\sigma\\) 调小，沙堆变窄，就一定会变高：总量始终是 1 公斤。',
        one: '连续变量看密度，曲线下的面积才是概率。', next: '一张分布太啰嗦，能不能用一两个数字概括它？',
        ex: { q: R`\(X\) 在 \([0,\,0.5]\) 上均匀分布。密度是多少？\(P(0.1\le X\le 0.3)\) 是多少？`, s: [R`总面积要等于 1：高 × 0.5 = 1，所以密度 \(p(x)=2\)，比 1 大也没问题`, R`概率 = 面积 = \(2\times(0.3-0.1)=0.4\)`], a: R`密度为 2，概率为 0.4` },
        mis: R`把 \(p(x)\) 直接当概率读——离散时可以，连续时必须乘上一段长度（求面积）。`,
        drag: '拖动两个绿点，改变区间', scene: '2d', view: V, knobs: [{ k: 'sg', label: '\\(\\sigma\\)', min: .15, max: 1, step: .05, val: .4 }],
        init(s) { s.a = [1.6, 0]; s.b = [2.4, 0]; },
        draw(g, s) {
          const p = L.P(g, [0, 0, 1, 1], { title: '测同一段 2 米的距离：读数的密度', x: [0, 4], y: [0, 2.8], xt: [0, 1, 2, 3, 4], yt: [0, 1, 2], xl: '读数 / 米', yl: 'p(x)' }), f = x => gauss(x, 2, s.sg); if (s.locked) { p.plot(x => gauss(x, 2, .4), 0, 4, { c: 'blue', w: 3 }); return; }
          const [a, b] = [Math.min(s.a[0], s.b[0]), Math.max(s.a[0], s.b[0])]; p.plot(f, a, b, { c: 'green', w: 1, area: 0, fa: .35 }); p.plot(f, 0, 4, { c: 'blue', w: 3.5, n: 240 }); p.line(0, 1, 4, 1, { c: 'gray', dash: true, w: 1.2 }); p.text(3.9, 1, '高度 1', { c: 'mut', align: 'right', dy: -11, fs: 12 });
          p.text(2, f(2), '最高 ' + fmt(f(2)), { dy: -14, bold: 1, c: 'blue' }); const A = L.cdf(b, 2, s.sg) - L.cdf(a, 2, s.sg); p.text((a + b) / 2, .32, fmt(A * 100, 0) + '%', { bold: 1, c: 'green', fs: 18 }); p.handle('a', s.a, { c: 'green', lockY: true }); p.handle('b', s.b, { c: 'green', lockY: true });
        },
        info(s) { const [a, b] = [Math.min(s.a[0], s.b[0]), Math.max(s.a[0], s.b[0])]; return `读数落在 [${fmt(a)}, ${fmt(b)}] 里的概率 = 绿色面积 = <b class="ok">${fmt(L.cdf(b, 2, s.sg) - L.cdf(a, 2, s.sg), 3)}</b>`; }
      },
      {
        sec: 'B 概率', title: '期望与方差：重心和散开程度',
        noterm: ['精度'],
        why: ['整张分布太长，汇报和比较时需要一两个数。', '期望说"平均在哪"，方差说"围着它散多开"。', '日常：两条上班路平均都要 30 分钟，一条很稳，一条忽快忽慢｜工业现场：定位精度看平均误差，重复精度看方差'],
        q: '怎样用一两个数字概括一张分布？',
        body: R`<b>期望</b> \(\mathbb E[X]\) 是按概率加权的平均值，<b>方差</b> \(\operatorname{Var}[X]\) 是"离期望的距离平方"的平均值：\[\mathbb E[X]=\sum_x x\,p(x),\qquad \operatorname{Var}[X]=\mathbb E\big[(X-\mathbb E[X])^2\big]\]连续变量把求和换成积分。方差的单位是平方，开根号得<b>标准差</b> \(\sigma\)。计算时常用 \(\operatorname{Var}[X]=\mathbb E[X^2]-\mathbb E[X]^2\)。拖动柱顶，看三角支点（期望）和金色线段（±σ）怎么动。`,
        bodyS: '把每根柱子当成跷跷板上的砝码，柱子越高越重。支点放在哪里才能平衡？那个位置就是<b>期望</b>，也就是重心。<br>再看砝码离支点有多远：都挤在支点附近，方差小；一头一个，方差大。拖动柱顶改重量，看支点往哪边跑、金色线段变长还是变短。',
        one: '期望是重心，方差是离重心距离平方的平均。', next: '现实里往往有两个量同时在变，怎么一起描述？',
        hard: R`设 \(\mu=\mathbb E[X]\)。展开平方，再逐项取期望（\(\mu\) 是常数，可以提出来）：\[\begin{aligned}\operatorname{Var}[X]&=\mathbb E[X^2-2\mu X+\mu^2]\\&=\mathbb E[X^2]-2\mu\,\mathbb E[X]+\mu^2\\&=\mathbb E[X^2]-\mu^2\end{aligned}\]`,
        ex: { q: R`机器人每天出故障 \(X\) 次：\(p(0)=0.5,\ p(1)=0.3,\ p(2)=0.2\)。求期望、方差、标准差。`, s: [R`\(\mathbb E[X]=0\times0.5+1\times0.3+2\times0.2=0.7\)`, R`\(\mathbb E[X^2]=0+1\times0.3+4\times0.2=1.1\)`, R`\(\operatorname{Var}[X]=1.1-0.7^2=0.61\)`], a: R`期望 0.7，方差 0.61，标准差 \(\sqrt{0.61}\approx0.78\)` },
        mis: '期望就是最可能出现的值——上面例题的期望 0.7 次根本不可能发生，它只是长期平均。',
        drag: '上下拖动柱顶的圆点（总和会自动归一）', scene: '2d', view: V, init(s) { s.h = [[0, .5], [1, .3], [2, .2], [3, .15], [4, .1]]; },
        draw(g, s) {
          const p = L.P(g, [0, 0, 1, 1], { title: '每天故障次数的分布', x: [-.8, 4.8], y: [-.28, .85], at: [-.8, 0], axes: false }), tot = sum(s.h.map(q => q[1])), pr = s.h.map(q => q[1] / tot); s.pr = pr; const m = sum(pr.map((v, i) => v * i)), sd = Math.sqrt(sum(pr.map((v, i) => v * (i - m) ** 2)));
          s.h.forEach((q, i) => { p.rect(i - .22, 0, .44, q[1], { fill: 'blue', fa: .55, c: null }); p.text(i, 0, i + ' 次', { dy: 14, c: 'mut' }); p.text(i, q[1] + .075, fmt(pr[i]), { bold: 1, c: 'blue', fs: 14 }); }); p.line(-.7, 0, 4.7, 0, { w: 3 });
          p.poly([[m, -.125], [m - .16, -.2], [m + .16, -.2]], { fill: 'red', c: null }); p.text(m, -.2, '期望 ' + fmt(m), { c: 'red', bold: 1, dy: 14 }); p.line(m - sd, -.125, m + sd, -.125, { c: 'gold', w: 6 }); p.text(m + sd, -.125, 'σ = ' + fmt(sd), { c: 'gold', bold: 1, dx: 40 });
          s.h.forEach((q, i) => p.handle('h' + i, q, { lockX: true, min: [0, .02], max: [4, .8], c: 'blue', r: 7 }));
        },
        info(s) { const pr = s.pr || [1, 0, 0, 0, 0], m = sum(pr.map((v, i) => v * i)), e2 = sum(pr.map((v, i) => v * i * i)); return `\\(\\mathbb E[X]\\) = <b>${fmt(m, 3)}</b>，\\(\\mathbb E[X^2]\\) = ${fmt(e2, 3)}<br>方差 = ${fmt(e2, 3)} − ${fmt(m, 3)}² = <b>${fmt(e2 - m * m, 3)}</b>`; }
      },
      {
        sec: 'C 贝叶斯', title: '两个量一起看：联合、边缘、条件',
        why: ['学习要回答的是"知道 x 之后，y 是什么"，这涉及两个量。', '三种概率的区别只在<b>分母</b>：除以谁。', '日常：全校的近视率，和高三学生的近视率，不是一回事｜工业现场：总次品率，和"B 号机器生产的零件"的次品率要分开看'],
        q: '两个不确定的量，怎么放在一起描述？',
        body: R`100 个零件，按机器（A、B）和质量（合格、次品）分成四堆。<br>• <b>联合概率</b> \(p(\text{B},\text{次})=\tfrac{8}{100}\)：分母是全部。<br>• <b>边缘概率</b> \(p(\text{次})=\tfrac{11}{100}\)：不管哪台机器，把它们加起来。<br>• <b>条件概率</b> \(p(\text{次}\mid \text{B})=\tfrac{8}{40}\)：竖线后面是已知条件，分母只剩 B 的 40 个。<br>两条规则管住一切：\[p(x)=\sum_y p(x,y),\qquad p(x,y)=p(y\mid x)\,p(x)\]前者叫<b>求和规则</b>，后者叫<b>乘积规则</b>。`,
        bodyS: '一百个零件摆在桌上，蓝底是 A 机器做的，黄底是 B 机器做的，红点是次品。<br>问次品率，关键是<b>把谁当全部</b>：看整张桌子，是 11/100；只看黄底那一片，是 8/40。已知"来自 B"，就等于用手把蓝底那边<b>遮住</b>，在剩下的里面重新算。点按钮看手遮住了哪里。',
        one: '条件概率就是换分母：只在满足条件的那一堆里数。', next: '知道"B 机器的次品率"，能倒过来算"次品来自 B"的概率吗？',
        ex: { q: R`用画面里的表，求 \(p(\text{B}\mid\text{次})\)。它和 \(p(\text{次}\mid\text{B})\) 相等吗？`, s: [R`条件是"次品"，分母是全部次品：\(3+8=11\)`, R`其中来自 B 的有 8 个：\(p(\text{B}\mid\text{次})=8/11\approx0.727\)`, R`而 \(p(\text{次}\mid\text{B})=8/40=0.2\)`], a: '不相等：0.727 对 0.2。条件和结果不能随便对调' },
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '看哪个', opts: [['j', '联合 p(B,次)'], ['m', '边缘 p(次)'], ['c', '条件 p(次|B)'], ['d', '条件 p(B|次)']], val: 'j' }],
        draw(g, s, t) {
          const cell = (i) => [i % 10, Math.floor(i / 10)], X0 = .3, Y0 = 7.1, d = .62; let num = 0, den = 0;
          g.text(X0 + 3 * d, 7.55, '机器 A：60 个', { c: 'blue', bold: 1 }); g.text(X0 + 8 * d, 7.55, '机器 B：40 个', { c: 'gold', bold: 1 });
          for (let i = 0; i < 100; i++) { const col = i % 10, row = Math.floor(i / 10), B = col >= 6, k = B ? (col - 6) * 10 + row : col * 10 + row, bad = B ? k < 8 : k < 3, inD = s.m === 'c' ? B : s.m === 'd' ? bad : true, inN = s.m === 'j' ? B && bad : s.m === 'm' ? bad : B && bad; den += inD; num += inN && inD; const x = X0 + col * d, y = Y0 - row * d, a = inD ? 1 : .13; g.rect(x + .03, y - d + .03, d - .06, d - .06, { fill: B ? 'yellow' : 'sky', fa: .45 * a, c: null, r: 5 }); g.dot(x + d / 2, y - d / 2, { r: bad ? 9 : 5, c: bad ? 'red' : 'gray', a, ring: inN && inD ? 'ink' : null, w: 3 }); }
          g.line(X0 + 6 * d, Y0 + .1, X0 + 6 * d, Y0 - 10 * d - .1, { c: 'ink', w: 1.5, dash: true }); g.dot(.55, .45, { r: 9, c: 'red' }); g.text(.85, .45, '次品', { align: 'left' }); g.dot(2, .45, { r: 5, c: 'gray' }); g.text(2.2, .45, '合格', { align: 'left' });
          const k = seg(t % 1e9, .2, .9); g.text(8.35, 6.6, { j: 'B 而且次', m: '次品', c: 'B 里的次品', d: '次品里的 B' }[s.m], { bold: 1, fs: 16, a: k }); g.text(8.35, 5.3, String(num), { fs: 44, bold: 1, c: 'red', a: k }); g.line(7.6, 4.55, 9.1, 4.55, { w: 3 }); g.text(8.35, 3.8, String(den), { fs: 44, bold: 1, c: s.m === 'c' ? 'gold' : 'ink', a: k }); g.text(8.35, 2.7, '= ' + fmt(num / den, 3), { fs: 22, bold: 1, a: k }); g.text(8.35, 2, { j: '分母：全部', m: '分母：全部', c: '分母：只有 B', d: '分母：只有次品' }[s.m], { c: 'mut' });
        }
      },
      {
        sec: 'C 贝叶斯', title: '贝叶斯公式：从结果倒推原因',
        g: { q: '次品率 1%。检测仪能抓出 95% 的次品，也会把 5% 的好零件误报。现在它响了，这个零件真是次品的概率大约是？', o: ['约 95%', '约 16%', '约 50%'], a: 1, why: '好零件太多了：2000 个里有 1980 个好的，5% 误报就是 99 个；次品只抓到 19 个。响的 118 个里真次品只占 19/118 ≈ 16%。' },
        why: ['检测告诉我们"原因 → 现象"，决策需要"现象 → 原因"。', '贝叶斯公式把一个方向的条件概率，换算成反方向的。', '日常：体检某项呈阳性，想知道真得病的可能有多大｜工业现场：报警时判断是真故障还是误报，决定要不要停线'],
        q: '知道"次品会响"的概率，怎么求"响了是次品"的概率？',
        body: R`把乘积规则写两遍，\(p(x,y)=p(y\mid x)p(x)=p(x\mid y)p(y)\)，两边除以 \(p(x)\)：\[\underbrace{p(y\mid x)}_{\text{后验}}=\frac{\overbrace{p(x\mid y)}^{\text{似然}}\ \overbrace{p(y)}^{\text{先验}}}{\underbrace{p(x)}_{\text{证据}}},\quad p(x)=\sum_{y'}p(x\mid y')\,p(y')\]这里 \(y\)=次品，\(x\)=响了。<b>先验</b>是没看检测前的看法，<b>后验</b>是看完之后更新的看法。整门课的概率模型都建在这一条上。`,
        bodyS: '两千个零件里只有 20 个次品。检测仪很灵，抓到 19 个；可是它对 1980 个好零件也偶尔手抖，错叫了 99 次。<br>于是"响过的那一堆"里，<b>大部分是被冤枉的好零件</b>。右边两根柱子就是这一堆的成分。把次品率往右拖，看橙柱什么时候才压过灰柱：原本越常见，报警越可信。',
        one: '后验 ∝ 似然 × 先验，罕见的事要更强的证据。', next: '两个量之间"一起变大变小"的程度，怎么量？',
        ex: { q: '次品率 1%，检出率 95%，误报率 5%。响了，是次品的概率？', s: [R`分子：\(p(\text{响}\mid\text{次})\,p(\text{次})=0.95\times0.01=0.0095\)`, R`另一种可能：\(p(\text{响}\mid\text{好})\,p(\text{好})=0.05\times0.99=0.0495\)`, R`证据：\(p(\text{响})=0.0095+0.0495=0.059\)`, R`后验：\(0.0095/0.059=0.161\)`], a: '约 16.1%' },
        mis: R`把 \(p(\text{响}\mid\text{次})=95\%\) 当成 \(p(\text{次}\mid\text{响})\)——竖线两边对调了，漏掉了先验。考试里最常见的失分点。`,
        scene: '2d', view: V, knobs: [{ k: 'pr', label: '次品率（先验）', min: .005, max: .5, step: .005, val: .01, fmt: v => fmt(v * 100, 1) + '%' }, { k: 'se', label: '检出率', min: .5, max: 1, step: .01, val: .95, fmt: v => fmt(v * 100, 0) + '%' }, { k: 'fp', label: '误报率', min: 0, max: .3, step: .01, val: .05, fmt: v => fmt(v * 100, 0) + '%' }],
        draw(g, s, t) {
          const N = 2000, C = 50, nb = Math.round(N * s.pr), hit = Math.round(nb * s.se), fa = Math.round((N - nb) * s.fp), W = 5.9 / C, hh = 6.6 / 40, k = s.locked ? 0 : seg(t, .4, 1.4), c = g.ctx;
          for (let i = 0; i < N; i++) { const q = Math.floor(i / 40), r = i % 40, bad = i < nb, al = !s.locked && (bad ? i < hit : i - nb < fa); c.globalAlpha = al ? 1 : (bad ? .8 : .28); c.fillStyle = g.col(bad ? 'red' : al && k > .5 ? 'orange' : 'gray'); c.fillRect(g.X(.1 + q * W), g.Y(7.1 - r * hh), W * g.ux * .82, hh * g.uy * .82); } c.globalAlpha = 1;
          g.text(3, 7.5, '2000 个零件（红 = 次品）', { bold: 1 }); if (k < .02) { g.text(8.1, 4, '响了 → 真是次品？', { bold: 1, c: 'mut' }); return; }
          g.text(3, .2, '橙 = 好零件，却被误报', { c: 'orange', bold: 1 }); g.text(8.1, 7.5, '响了的 ' + (hit + fa) + ' 个', { bold: 1 }); const m = Math.max(hit, fa, 1); [[hit, 'red', '真次品'], [fa, 'orange', '误报']].forEach(([v, col, n], i) => { const x = 7.1 + i * 1.35, h = 3.6 * v / m * k; g.rect(x, 2.4, .8, h, { fill: col, c: null }); g.text(x + .4, 2.4 + h, String(v), { bold: 1, dy: -14, fs: 18, c: col }); g.text(x + .4, 2.4, n, { dy: 16 }); });
          const post = s.pr * s.se / (s.pr * s.se + (1 - s.pr) * s.fp + 1e-12); g.text(8.1, 1.15, '后验 = ' + fmt(post * 100, 1) + '%', { bold: 1, fs: 22, c: 'red' });
        },
        info: s => { const a = s.pr * s.se, b = (1 - s.pr) * s.fp; return `后验 = ${fmt(a, 4)} ÷ (${fmt(a, 4)} + ${fmt(b, 4)}) = <b class="no">${fmt(a / (a + b + 1e-12), 3)}</b>`; }
      },
      {
        sec: 'D 关系', title: '协方差：一起变的程度',
        why: ['只看各自的方差，看不出两个量有没有关联。', '协方差是一个带正负号的数：同向变化为正，反向为负。', '日常：身高和鞋码大多一起变大｜工业现场：电机温度和电流一起升高，监控一个就能预警另一个'],
        q: '两个量"一起变大变小"的程度，怎么量？',
        body: R`每个点和中心（均值）围成一个小矩形，面积带符号：右上、左下算正（红），左上、右下算负（蓝）。<b>协方差</b>就是这些带符号面积的平均：\[\operatorname{Cov}[X,Y]=\mathbb E\big[(X-\mathbb E[X])(Y-\mathbb E[Y])\big]\]它带单位（克·毫米），不好比较。除以两个标准差，得到没有单位的<b>相关系数</b>：\[\rho=\frac{\operatorname{Cov}[X,Y]}{\sigma_X\,\sigma_Y}\in[-1,1]\]特例：\(\operatorname{Cov}[X,X]=\operatorname{Var}[X]\)。`,
        bodyS: '以平均水平为原点，把平面切成四块。两个量都比平均高，或者都比平均低，就记一张<b class="no">红票</b>；一高一低，记一张<b style="color:#1f5fe0">蓝票</b>。离中心越远，票越大。<br>红票多，说明它们总是同进退；蓝票多，说明此消彼长；差不多一样多，就看不出"一起变"的趋势。',
        one: '协方差 = 带符号矩形面积的平均；相关系数把它缩到 [−1, 1]。', next: '相关系数是 0，就等于"互不相干"吗？',
        ex: { q: R`四对数据 \((1,2),(2,1),(3,4),(4,5)\)。求协方差和相关系数（都除以 \(N=4\)）。`, s: [R`均值：\(\bar x=2.5,\ \bar y=3\)`, R`乘积之和：\((-1.5)(-1)+(-0.5)(-2)+(0.5)(1)+(1.5)(2)=6\)，协方差 \(=6/4=1.5\)`, R`方差：\(\sigma_X^2=5/4=1.25,\ \sigma_Y^2=10/4=2.5\)`, R`\(\rho=1.5/\sqrt{1.25\times2.5}=1.5/1.768=0.849\)`], a: R`协方差 1.5，相关系数约 0.85` },
        scene: '2d', view: V, knobs: [{ k: 'rho', label: '关联程度', min: -.95, max: .95, step: .05, val: .75 }],
        init(s) { const r = rng(8); s.Z = range(26, () => [r.n(), r.n()]); },
        draw(g, s, t) {
          const p = L.P(g, [0, 0, 1, 1], { x: [-3.6, 3.6], y: [-2.9, 2.9], axes: false }), P = s.Z.map(([a, b]) => [a, s.rho * a + Math.sqrt(1 - s.rho ** 2) * b]), mx = mean(P.map(q => q[0])), my = mean(P.map(q => q[1])), k = seg(t, .2, 1.6);
          P.slice(0, Math.ceil(P.length * k)).forEach(q => { const pos = (q[0] - mx) * (q[1] - my) > 0; p.poly([[mx, my], [q[0], my], q, [mx, q[1]]], { fill: pos ? 'red' : 'blue', fa: .13, c: null }); }); p.line(-3.6, my, 3.6, my, { c: 'mut', w: 1.5 }); p.line(mx, -2.9, mx, 2.9, { c: 'mut', w: 1.5 }); P.forEach(q => p.dot(q[0], q[1], { r: 6, c: (q[0] - mx) * (q[1] - my) > 0 ? 'red' : 'blue', ring: 'white' })); p.dot(mx, my, { r: 6, c: 'ink' }); p.text(mx, my, '中心', { dx: 26, dy: 14, bold: 1 });
          [[2.9, 2.6, '+', 'red'], [-2.9, -2.6, '+', 'red'], [-2.9, 2.6, '−', 'blue'], [2.9, -2.6, '−', 'blue']].forEach(([x, y, c, col]) => p.text(x, y, c, { fs: 30, bold: 1, c: col })); s.P = P;
        },
        info(s) { if (!s.P) return ''; const mx = mean(s.P.map(q => q[0])), my = mean(s.P.map(q => q[1])), A = s.P.map(q => (q[0] - mx) * (q[1] - my)), n = A.length, c = sum(A) / n, sx = Math.sqrt(mean(s.P.map(q => (q[0] - mx) ** 2))), sy = Math.sqrt(mean(s.P.map(q => (q[1] - my) ** 2))); return `红面积合计 <b class="no">+${fmt(sum(A.filter(v => v > 0)))}</b>，蓝面积合计 ${fmt(sum(A.filter(v => v < 0)))}<br>协方差 = <b>${fmt(c)}</b>，相关系数 = <b>${fmt(c / sx / sy)}</b>`; }
      },
      {
        sec: 'D 关系', title: '独立与条件独立',
        g: { q: '两个量的相关系数是 0，能断定它们互相独立吗？', o: ['能，0 就是没有任何关系', '不能，它们之间可能有弯曲的关系', '数据够多就能判断'], a: 1, why: R`相关系数只看得出"直线式"的关系。比如 \(X\) 在 −1 到 1 上均匀分布、\(Y=X^2\)：相关系数是 0，可 \(Y\) 完全由 \(X\) 决定。` },
        q: '什么时候才能说两个量"互不相干"？',
        body: R`<b>独立</b>：知道 \(Y\) 对猜 \(X\) 毫无帮助，\(p(x\mid y)=p(x)\)，等价于\[p(x,y)=p(x)\,p(y)\]<b>条件独立</b>：给定 \(Z\) 之后才互不相干，\(p(x,y\mid z)=p(x\mid z)\,p(y\mid z)\)。画面里两个传感器测同一段距离：距离到处变时，两个读数一起变；距离固定后，只剩各自的噪声，就独立了。<br>数据常假设<b>独立同分布</b>（i.i.d.）：每个样本来自同一分布、互不影响，于是一整批数据的概率可以<b>连乘</b>。`,
        bodyS: '两个同学考试总是同时考好或同时考砸。他们互相抄了吗？未必：题目难的那天，两人都考砸。<b>难度</b>才是背后的原因。只看同一份卷子的那几次，两人的发挥就各是各的了。<br>切换按钮：不固定距离时，两个读数连成一条斜线；固定距离后，散成一团圆的，再也看不出谁带着谁。',
        one: '独立才能把概率连乘；条件独立是"给定原因后"再独立。', next: '有了独立性，多测几次取平均到底能好多少？',
        mis: '条件独立就是独立——画面里两个读数明明高度相关，只有在给定真实距离之后才独立。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '真实距离 d', opts: [['v', '每次都不同'], ['f', '固定为 5 米']], val: 'v' }],
        init(s) { const r = rng(15); s.D = range(90, () => [1 + 8 * r(), r.n(0, .45), r.n(0, .45)]); s.k = 0; },
        draw(g, s, t, dt) {
          s.k = clamp(s.k + (s.m === 'f' && !s.locked ? 1 : -1) * dt * 1.2, 0, 1); const k = LA.ease(s.k), p = L.P(g, [0, 0, 1, 1], { x: [0, 10], y: [0, 10], free: false, xt: [0, 2, 4, 6, 8, 10], yt: [2, 4, 6, 8, 10], xl: '传感器 1 的读数', yl: '传感器 2 的读数' });
          if (k > .5) { p.circle(5, 5, .9, { c: 'green', dash: true, a: k }); p.text(5, 5, '各管各的噪声：条件独立', { c: 'green', bold: 1, dy: -66, a: k }); } else p.text(3.1, 7.4, '一个大，另一个也大', { c: 'red', bold: 1, a: 1 - k });
          s.P = s.D.map(([d, a, b]) => { const q = lerp(d, 5, k); return [q + a, q + b]; }); s.P.forEach(q => p.dot(q[0], q[1], { r: 5, c: 'blue', ring: 'white' }));
        },
        info(s) { if (!s.P) return ''; const c = (i, j) => { const a = mean(s.P.map(q => q[i])), b = mean(s.P.map(q => q[j])); return mean(s.P.map(q => (q[i] - a) * (q[j] - b))); }; return `90 次测量的相关系数：<b>${fmt(c(0, 1) / Math.sqrt(c(0, 0) * c(1, 1)))}</b>`; }
      },
      {
        sec: 'D 关系', title: '多测几次取平均，能好多少',
        g: { q: '一次测量的误差标准差是 1 厘米。独立测 4 次取平均，标准差变成多少？', o: ['1/4 厘米', '1/2 厘米', '还是 1 厘米'], a: 1, why: R`方差除以 4，标准差除以 \(\sqrt4=2\)。想再减半，得测 16 次。` },
        why: ['机器学习就是拿很多样本去估计一个量，得知道"多"到底值多少。', '一条规则：从单次测量的误差，算出平均值的误差。', '日常：称体重称三次取平均｜工业现场：相机曝光多帧叠加降噪；这条规则在第 5 章和第 14 章还会用到'],
        q: '多测几次取平均到底能好多少？',
        body: R`先记三条运算规则（\(a,b\) 是常数）：\[\begin{aligned}\mathbb E[aX+b]&=a\,\mathbb E[X]+b\\ \operatorname{Var}[aX+b]&=a^2\operatorname{Var}[X]\\ \operatorname{Var}[X+Y]&=\operatorname{Var}[X]+\operatorname{Var}[Y]+2\operatorname{Cov}[X,Y]\end{aligned}\]\(N\) 次独立测量取平均 \(\bar X\)：协方差全为 0，于是 \(\mathbb E[\bar X]=\mu\)，\(\operatorname{Var}[\bar X]=\sigma^2/N\)。标准差只按 \(1/\sqrt N\) 下降。画面里的直方图是真的把实验重复了 1500 遍。`,
        bodyS: '一个人报数难免偏一点，有人偏高，有人偏低。请十六个人各报一次再取平均，偏高偏低大多<b>互相抵消</b>，结果就稳了。<br>把 \(N\) 往右拖，看直方图越来越瘦。注意它瘦得越来越慢：从 1 到 4 次，宽度减半；想再减半，得做到 16 次。',
        one: '平均 N 次独立测量，方差变成 1/N，标准差变成 1/√N。', next: '概率都备齐了，怎样用它来做决定？',
        hard: R`平均值 \(\bar X=\frac1N\sum_n X_n\)。常数 \(\frac1N\) 提出来要平方：\[\operatorname{Var}[\bar X]=\frac1{N^2}\operatorname{Var}\Big[\sum_n X_n\Big]\]独立，所以和的方差 = 方差的和：\[=\frac1{N^2}\sum_n\operatorname{Var}[X_n]=\frac{N\sigma^2}{N^2}=\frac{\sigma^2}{N}\]`,
        mis: '测得越多误差就能降到 0——只有随机误差会抵消。如果传感器整体偏了 2 厘米，平均一万次还是偏 2 厘米。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'N', label: '每次平均几个 N', opts: [[1, '1'], [4, '4'], [16, '16'], [64, '64']], val: 4 }],
        init(s) { s.M = {}; [1, 4, 16, 64].forEach(n => { const r = rng(100 + n), a = range(1500, () => { let v = 0; for (let i = 0; i < n; i++) v += r.n(); return v / n; }), h = Array(60).fill(0); a.forEach(v => { const i = Math.floor((v + 3) / .1); if (i >= 0 && i < 60) h[i]++; }); const m = mean(a); s.M[n] = { h: h.map(c => c / 150), sd: Math.sqrt(mean(a.map(v => (v - m) ** 2))) }; }); },
        draw(g, s, t) {
          const p = L.P(g, [0, 0, 1, 1], { title: '平均值的误差分布（重复 1500 遍实验）', x: [-3, 3], y: [0, 3.5], xt: [-3, -2, -1, 0, 1, 2, 3], xl: '误差 / 厘米' }), N = s.locked ? 1 : s.N, M = s.M[N], k = seg(t, 0, .8); M.h.forEach((v, i) => { if (v) p.rect(-3 + i * .1, 0, .09, v * k, { fill: 'blue', fa: .5, c: null, r: 0 }); }); p.plot(x => gauss(x, 0, 1 / Math.sqrt(N)), -3, 3, { c: 'red', w: 2.5, n: 240 }); const sd = 1 / Math.sqrt(N); p.arrow(-sd, .12, sd, .12, { c: 'gold', both: true, w: 3 }); p.text(0, .399 / sd + .24, (s.locked ? '单次测量的误差：±' : '±σ/√N = ±') + fmt(sd), { c: 'gold', bold: 1 });
        },
        info: s => s.M ? `理论标准差 \\(1/\\sqrt{${s.N}}\\) = <b>${fmt(1 / Math.sqrt(s.N), 3)}</b>，1500 次实验实测 <b>${fmt(s.M[s.N].sd, 3)}</b>` : ''
      },
      {
        sec: 'D 关系', title: '用概率做决定',
        q: '概率都备齐了，怎样用它来做决定？',
        body: R`回到螺栓。假设短螺栓的重量服从 \(\mathcal N(20,2^2)\)，长的服从 \(\mathcal N(26,2^2)\)。两条曲线各乘先验，就是联合密度 \(p(x\mid y)\,p(y)\)。<b>哪条高，就判给哪类</b>，也就是选后验最大的类。这样判错的总概率最小，等于画面里红、蓝两块重叠处的面积：\[p(\text{错})=\int_{\text{判长}}\!p(x,\text{短})\,dx+\int_{\text{判短}}\!p(x,\text{长})\,dx\]第 1 步靠数数找到的分界线，现在有了概率上的理由。`,
        bodyS: '两座山，左边是短螺栓，右边是长螺栓，山脚叠在一起。分界线往左一点，短的会被冤枉；往右一点，长的会漏掉。<br>拖动分界线，看两块涂色的"判错面积"此消彼长。总面积最小的地方，正好是<b>两座山的交点</b>。如果短螺栓本来就多，左边的山更高，交点就往右挪。',
        one: '选后验最大的类，判错概率最小；分界线在两条曲线的交点。', next: '模型这么多，先从最不用动脑的开始：看看像你的邻居是谁。',
        ex: { q: R`短：\(\mathcal N(20,2^2)\)，长：\(\mathcal N(26,2^2)\)，先验各一半。分界线在哪？如果短的占 80% 呢？`, s: [R`先验相等：\(e^{-(x-20)^2/8}=e^{-(x-26)^2/8}\)，两个距离相等，\(x=23\)`, R`短占 0.8：\(0.8\,e^{-(x-20)^2/8}=0.2\,e^{-(x-26)^2/8}\)，两边取对数并移项：\(\ln4=\frac{(x-20)^2-(x-26)^2}{8}\)`, R`右边 \(=\frac{12x-276}{8}\)，所以 \(x=\frac{276+8\ln4}{12}=\frac{276+11.09}{12}=23.92\)`], a: '先验相等时 23 克；短的占 80% 时移到约 23.92 克，更倾向判为短' },
        drag: '拖动分界线', scene: '2d', view: V, knobs: [{ k: 'pi', label: '短螺栓的比例', min: .1, max: .9, step: .05, val: .5, fmt: v => fmt(v * 100, 0) + '%' }],
        init(s) { s.p = [21.4, .185]; },
        draw(g, s) {
          const p = L.P(g, [0, 0, 1, 1], { title: '先验 × 似然', x: [12, 34], y: [0, .2], xt: [15, 20, 25, 30], xl: '重量 / 克' }), f = x => s.pi * gauss(x, 20, 2), h = x => (1 - s.pi) * gauss(x, 26, 2), th = s.p[0];
          p.plot(f, th, 34, { c: 'blue', w: 1, area: 0, fa: .45 }); p.plot(h, 12, th, { c: 'red', w: 1, area: 0, fa: .45 }); p.plot(f, 12, 34, { c: 'blue', w: 3.5 }); p.plot(h, 12, 34, { c: 'red', w: 3.5 }); p.text(17.4, f(17.4), '短', { c: 'blue', bold: 1, dx: -18, fs: 18 }); p.text(28.6, h(28.6), '长', { c: 'red', bold: 1, dx: 18, fs: 18 });
          const xo = 23 + 8 * Math.log(s.pi / (1 - s.pi)) / 12; p.line(xo, 0, xo, .15, { c: 'green', dash: true, w: 2 }); p.text(xo, .15, '交点 ' + fmt(xo, 1), { c: 'green', bold: 1, dy: -10, dx: xo < th ? -34 : 34 }); p.line(th, 0, th, s.p[1], { c: 'gold', w: 3 }); p.handle('p', s.p, { c: 'gold', lockY: true, min: [14, 0], max: [32, 1], label: '分界线' });
        },
        info(s) { const e = th => s.pi * (1 - L.cdf(th, 20, 2)) + (1 - s.pi) * L.cdf(th, 26, 2), xo = 23 + 8 * Math.log(s.pi / (1 - s.pi)) / 12; return `现在判错的概率 <b class="no">${fmt(e(s.p[0]) * 100, 2)}%</b>　交点处最小：<b class="ok">${fmt(e(xo) * 100, 2)}%</b>`; }
      }
    ],
    quiz: [
      { q: '给 500 位顾客的购物记录，没有任何分组信息，想找出几种典型的顾客类型。这属于？', o: ['二分类', '回归', '聚类', '多分类'], a: 2, e: '没有标签，要自己找结构，是聚类。如果已经有人给每位顾客标了类型，才是分类。' },
      { q: R`连续变量 \(X\) 的密度在 \(x=3\) 处等于 1.7。下面哪句话对？`, o: [R`\(X\) 恰好等于 3 这个值的概率是 1.7`, '算错了，密度和概率一样不能超过 1', R`\(X\) 落在 3 附近长 \(\Delta\) 的小段里的概率约 \(1.7\,\Delta\)`, R`\(X\) 取值超过 3 的概率就是 1.7 减去 1，即 0.7`], a: 2, e: '密度乘以一小段长度才是概率。密度可以大于 1，只要总面积是 1。' },
      { q: R`已知 \(\mathbb E[X]=2,\ \operatorname{Var}[X]=3\)。求 \(\mathbb E[X^2]\)。`, o: ['7', '4', '5', '1'], a: 0, e: R`\(\operatorname{Var}[X]=\mathbb E[X^2]-\mathbb E[X]^2\)，所以 \(\mathbb E[X^2]=3+4=7\)。直接写成 \(\mathbb E[X]^2=4\) 是常见错误。` },
      { q: R`\(p(\text{雨})=0.2\)。下雨时闹钟迟到概率 0.5，不下雨时 0.1。小李迟到了，今天下雨的概率是？`, o: ['0.50', '0.10', '0.18', '0.56'], a: 3, e: R`\(\frac{0.5\times0.2}{0.5\times0.2+0.1\times0.8}=\frac{0.10}{0.18}\approx0.56\)。0.18 是"迟到"的总概率，0.10 是联合概率。` },
      { q: R`\(\operatorname{Var}[X]=4\)，令 \(Y=3X-5\)。\(\operatorname{Var}[Y]\) 是多少？`, o: ['7', '36', '12', '31'], a: 1, e: R`常数平移不影响方差，系数要平方：\(3^2\times4=36\)。写成 12 是忘了平方。` },
      { q: '关于独立，哪句话正确？', o: ['相关系数算出来是 0 的两个量互相独立', '两个独立的量，相关系数等于 0', '给定 Z 时条件独立的两个量，拿掉条件 Z 之后照样独立', '样本很少时，原因和结果就相互独立'], a: 1, e: '独立能推出不相关（要求方差有限且不为 0，否则相关系数没有定义），反过来不行。条件独立和独立互相都推不出来：两个传感器测同一距离就是例子。' }
    ],
    drills: [
      { q: R`工厂有三台机器，产量占比 A 50%、B 30%、C 20%，次品率分别为 1%、2%、5%。随机抽到一个次品，它来自 C 的概率是多少？`, en: R`A factory has three machines that produce 50% (A), 30% (B) and 20% (C) of all parts, with defect rates of 1%, 2% and 5% respectively. A part drawn at random turns out to be defective. What is the probability that it came from C?`, s: [R`用求和规则算证据：\(p(\text{次})=0.5\times0.01+0.3\times0.02+0.2\times0.05\)`, R`\(=0.005+0.006+0.010=0.021\)`, R`贝叶斯公式：\(p(\text{C}\mid\text{次})=\frac{0.010}{0.021}\)`], a: R`约 0.476。C 只生产 20% 的零件，却贡献了将近一半的次品` },
      { q: R`\(X\) 取 −1、0、1，概率各 \(\tfrac13\)，令 \(Y=X^2\)。(a) 求 \(\operatorname{Cov}[X,Y]\)；(b) \(X\) 和 \(Y\) 独立吗？`, en: R`\(X\) takes the values −1, 0, 1, each with probability \(\tfrac13\). Let \(Y=X^2\). (a) Compute \(\operatorname{Cov}[X,Y]\). (b) Are \(X\) and \(Y\) independent?`, s: [R`\(\mathbb E[X]=0\)，\(\mathbb E[Y]=\tfrac23\)`, R`\(\mathbb E[XY]=\mathbb E[X^3]=\tfrac13(-1+0+1)=0\)`, R`\(\operatorname{Cov}[X,Y]=\mathbb E[XY]-\mathbb E[X]\,\mathbb E[Y]=0-0=0\)`, R`检查独立：\(p(X=0,Y=0)=\tfrac13\)，而 \(p(X=0)\,p(Y=0)=\tfrac13\cdot\tfrac13=\tfrac19\)，不相等`], a: '协方差为 0，但不独立。这是"不相关 ≠ 独立"的标准反例' },
      { q: R`两个独立传感器测同一距离，误差方差分别是 \(\sigma_1^2=4\)、\(\sigma_2^2=1\)（单位 mm²）。用 \(Z=w X_1+(1-w)X_2\) 融合。\(w\) 取多少时方差最小？最小方差是多少？`, en: R`Two independent sensors measure the same distance, with error variances \(\sigma_1^2=4\) and \(\sigma_2^2=1\) (in mm²). The readings are fused as \(Z=w X_1+(1-w)X_2\). For which \(w\) is the variance minimal, and what is the minimal variance?`, s: [R`独立，所以 \(\operatorname{Var}[Z]=4w^2+(1-w)^2\)`, R`对 \(w\) 求导并令其为 0：\(8w-2(1-w)=0\)`, R`解得 \(10w=2\)，\(w=0.2\)`, R`代回：\(4\times0.04+0.64=0.8\)`], a: R`\(w=0.2\)，最小方差 0.8，比两个传感器单独用都小。噪声小的那个权重更大` }
    ],
    summary: [
      { t: '学习', d: '选模型，用数据挑损失最小的参数', f: R`\hat\theta=\arg\min_\theta\ \text{损失}(\theta)` },
      { t: '期望与方差', d: '重心，和离重心距离平方的平均', f: R`\operatorname{Var}[X]=\mathbb E[X^2]-\mathbb E[X]^2` },
      { t: '两条规则', d: '求和规则去掉一个量，乘积规则拆开两个量', f: R`p(x)=\sum_y p(x,y),\ \ p(x,y)=p(y|x)p(x)` },
      { t: '贝叶斯公式', d: '后验 ∝ 似然 × 先验', f: R`p(y|x)=\frac{p(x|y)\,p(y)}{p(x)}` },
      { t: '协方差与独立', d: '独立 ⇒ 不相关，反过来不成立', f: R`p(x,y)=p(x)\,p(y)\Rightarrow\operatorname{Cov}=0` },
      { t: '平均的力量', d: 'N 次独立平均，标准差只降到 1/√N', f: R`\operatorname{Var}[\bar X]=\sigma^2/N` }
    ],
    read: [
      { b: 'bishop', s: '1.2 节、1.5 节', t: '读概率的两条规则、贝叶斯公式，以及怎样用概率做决定' },
      { b: 'pml1', s: '第 2 章', t: '用更慢的节奏补随机变量、期望和高斯' }
    ]
  });
  void lerp;
})();
