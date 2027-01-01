/* IN2346 第 6 章：把训练跑起来。学习率 → 曲线 → 衰减与预热 → 过拟合与早停 → 超参数搜索 → 先过拟合一小批 → 初始损失 → 梯度裁剪 */
(function () {
  const { fmt, clamp, range, rng, sigmoid } = LA, L = LIB_in2346, n2 = L.n;
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };

  /* —— 两个月牙形的点和一个单隐层小网络（全批梯度下降）—— */
  const moons = (n, seed, noise) => { const r = rng(seed); return range(n, i => { const c = i % 2, a = r() * Math.PI; return c ? [1 - Math.cos(a) + r.n(0, noise), .5 - Math.sin(a) + r.n(0, noise), 1] : [Math.cos(a) + r.n(0, noise), Math.sin(a) + r.n(0, noise), 0]; }); };
  const net = (H, seed) => { const r = rng(seed); return { w: range(H, () => [r.n(0, 1.5), r.n(0, 1.5), r.n(0, 1)]), v: range(H, () => r.n(0, .3)), b: 0 }; };
  const fw = (m, x) => { const h = m.w.map(w => Math.tanh(w[0] * x[0] + w[1] * x[1] + w[2])); return [h, sigmoid(m.v.reduce((s, v, i) => s + v * h[i], m.b))]; };
  const loss = (m, D) => D.reduce((s, p) => { const q = clamp(fw(m, p)[1], 1e-9, 1 - 1e-9); return s - (p[2] ? Math.log(q) : Math.log(1 - q)); }, 0) / D.length;
  const step = (m, D, lr) => {
    const gw = m.w.map(() => [0, 0, 0]), gv = m.v.map(() => 0); let gb = 0;
    D.forEach(p => { const [h, q] = fw(m, p), d = (q - p[2]) / D.length; gb += d; h.forEach((hi, i) => { gv[i] += d * hi; const dh = d * m.v[i] * (1 - hi * hi); gw[i][0] += dh * p[0]; gw[i][1] += dh * p[1]; gw[i][2] += dh; }); });
    m.b -= lr * gb; m.v = m.v.map((v, i) => v - lr * gv[i]); m.w = m.w.map((w, i) => w.map((x, j) => x - lr * gw[i][j]));
  };
  const MOON = moons(60, 5, .15), SMALL = moons(30, 9, .3), VAL = moons(300, 77, .3), FOUR = moons(4, 2, .15);
  const LRS = [[.03, '0.03'], [1, '1'], [30, '30']];

  /* —— 多项式最小二乘（勒让德基，正交化求解）—— */
  const legendre = (d, x) => { const P = [1, x]; for (let k = 2; k <= d; k++) P.push(((2 * k - 1) * x * P[k - 1] - (k - 1) * P[k - 2]) / k); return P.slice(0, d + 1); };
  const lsq = (X, y, d) => {
    const A = X.map(x => legendre(d, x)), n = A.length, Q = [], R = range(d + 1, () => range(d + 1, () => 0));
    for (let j = 0; j <= d; j++) { let v = range(n, i => A[i][j]); Q.forEach((q, k) => { R[k][j] = q.reduce((s, a, i) => s + a * v[i], 0); v = v.map((a, i) => a - R[k][j] * q[i]); }); R[j][j] = Math.hypot(...v); Q.push(v.map(a => a / R[j][j])); }
    const c = range(d + 1, () => 0);
    for (let j = d; j >= 0; j--) { let s = Q[j].reduce((t, a, i) => t + a * y[i], 0); for (let k = j + 1; k <= d; k++) s -= R[j][k] * c[k]; c[j] = s / R[j][j]; }
    return x => legendre(d, x).reduce((s, p, k) => s + p * c[k], 0);
  };
  const truth = x => Math.sin(Math.PI * x);
  const PTS = (() => { const r = rng(14); return range(12, i => { const x = -1 + (i + .2 + r() * .6) / 6; return [x, truth(x) + r.n(0, .25)]; }); })();
  const PVAL = (() => { const r = rng(99); return range(60, () => { const x = -.95 + r() * 1.9; return [x, truth(x) + r.n(0, .25)]; }); })();
  const mse = (f, D) => D.reduce((s, [x, y]) => s + (f(x) - y) ** 2, 0) / D.length;
  const FITS = range(12, d => { const f = lsq(PTS.map(p => p[0]), PTS.map(p => p[1]), d); return { f, tr: mse(f, PTS), va: mse(f, PVAL) }; });

  /* —— 超参数搜索：横轴重要、纵轴几乎不重要 —— */
  const score = (a, b) => Math.exp(-((a - .62) ** 2) / .02) * .9 + .1 * b;
  const GRID = range(9, i => [[.17, .5, .83][i % 3], [.17, .5, .83][Math.floor(i / 3)]]);
  const RAND = (() => { const r = rng(6); return range(9, () => [r(), r()]); })();

  /* 学习率表 */
  const sched = (kind, t) => kind === 'step' ? .1 * Math.pow(.5, Math.floor(t / 30)) : kind === 'cos' ? .05 * (1 + Math.cos(Math.PI * t / 100)) : .1 * Math.exp(-t / 30);
  const warm = (t, W) => t < W ? .001 * t / W : .0005 * (1 + Math.cos(Math.PI * (t - W) / (2000 - W)));

  RCI.chapter(6, {
    title: '把训练跑起来', en: 'Training in Practice',
    intro: {
      need: '第 5 章的优化器。曲线和表格都当场讲怎么看。学完本章，机器人的训练出了问题时，能从曲线找出原因，而不是靠运气重跑。',
      goals: ['从损失曲线判断学习率是否合适', '写出阶梯、余弦衰减和预热的学习率', '从两条曲线分辨过拟合和欠拟合', '解释随机搜索为什么常好过网格', '开训前做两项自检并会裁剪梯度']
    },
    steps: [
      {
        sec: 'A 学习率', title: '步子大小很要紧',
        g: { q: '机器人的识别网络训练太慢。把学习率一下调大一千倍，会怎样？', o: ['不一定更快，可能震荡甚至发散', '一定快一千倍，精度不受影响', '曲线完全不变，只是数值更小'], a: 0, why: '步子大到远远越过谷底，权重被推得很极端，损失冲高后停在很差的地方。' },
        why: ['优化器选好了，学习率仍要自己定。', '它是最先要调对的超参数。', '日常：调淋浴水温，每次拧多少要先试一试｜工业现场：控制增益取多大，要先试再定'],
        q: '学习率取大取小，训练曲线有什么区别？',
        body: '<b>超参数</b>（hyperparameter）是训练前由人定的量，网络自己学不到，学习率就是一个。这里同一个小网络、同一份月牙形数据，现场训练 400 步。切换学习率：太小时下降很慢；合适时快速下降并走低；太大时损失一下冲高，停在比开始时还高的地方。',
        bodyS: '下楼梯：小碎步很稳但慢；正常步子又快又稳；一步想跨半层，多半摔回上面去。',
        one: '学习率太小走得慢，太大会震荡或发散。', next: '光看一条曲线，怎样判断毛病在哪？',
        ex: { q: '梯度是 3，学习率从 0.01 改成 1，单步的改变量差几倍？', s: ['\\(0.01\\times3=0.03\\)', '\\(1\\times3=3\\)'], a: '100 倍' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'lr', label: '学习率', opts: LRS, val: .03 }],
        init(s) { s.runs = {}; },
        draw(g, s) {
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [0, 400], yr: [0, 4], xl: '步数', yl: '训练损失', xt: [0, 200, 400], yt: [0, 1, 2, 3, 4] });
          if (s.locked) {
            const m = net(8, 3), c = [[0, loss(m, MOON)]]; for (let t = 1; t <= 400; t++) { step(m, MOON, .03); if (t % 4 === 0) c.push([t, loss(m, MOON)]); }
            P.path(c, { c: 'blue', w: 2.5 }); g.text(8, 7, '蓝线：学习率 0.03（现在的设置）', { c: 'blue', bold: 1 }); g.text(8, 5.6, '调大一千倍，学习率 30：？', { bold: 1, fs: 18 }); return;
          }
          const R = s.runs[s.lr] || (s.runs[s.lr] = { m: net(8, 3), c: [[0, loss(net(8, 3), MOON)]], t: 0 });
          for (let i = 0; i < 4 && R.t < 400; i++) { step(R.m, MOON, s.lr); R.t++; if (R.t % 4 === 0) R.c.push([R.t, loss(R.m, MOON)]); }
          P.path(R.c.map(([u, v]) => [u, Math.min(v, 4)]), { c: 'blue', w: 2.5 });
        },
        info: s => { if (s.locked) return ''; const R = s.runs && s.runs[s.lr]; return R ? `第 ${R.t} 步，损失 <b>${fmt(loss(R.m, MOON), 2)}</b>` : ''; }
      },
      {
        sec: 'A 学习率', title: '看曲线找毛病',
        why: ['训练一次要几小时到几天，不能每种都试到底。', '前几百步的曲线形状已经透露很多。', '日常：看体温曲线判断病情走向｜工业现场：看振动波形判断轴承好坏'],
        q: '四种常见曲线各说明什么？',
        body: '下图是<b>示意曲线</b>，用来记形状。切换看四种：损失忽然冲高或变成非数（NaN），多半学习率太大；很快降到一个偏高的值后不动，学习率偏大；下降几乎是直线且很慢，偏小；先快后慢、稳稳走低，合适。带小批量时曲线有毛刺是正常的。',
        bodyS: '像看心电图：不需要等到最后，走势的形状就告诉你哪里不对。',
        one: '曲线形状是诊断学习率的第一手依据。', next: '开头要大步、结尾要细调，能让学习率随时间变吗？',
        ex: { q: '曲线前 20 步从 2.3 降到 1.9，之后 2000 步一直在 1.85 附近乱跳。先改什么？', s: ['降得快但停在高处且抖动大', '符合步子偏大'], a: '先把学习率调小几倍再试' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '曲线', opts: [[0, '太大'], [1, '偏大'], [2, '偏小'], [3, '合适']], val: 3 }],
        draw(g, s) {
          const f = [u => u < 3 ? 2 - .2 * u : 1.4 + .35 * Math.exp((u - 3) * .28), u => .9 + 1.4 * Math.exp(-u * 2) + .05 * Math.sin(u * 17), u => 2.3 - .09 * u, u => .2 + 2.1 * Math.exp(-u * .55)][s.k];
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [0, 10], yr: [0, 3], xl: '步数', yl: '损失（示意）', yt: [0, 1, 2, 3] });
          P.fn(f, { c: ['red', 'orange', 'purple', 'green'][s.k], w: 3 }, 300);
        },
        info: s => ['冲高或变成非数：调小学习率', '早早停在高处：调小一些，或加衰减', '一直慢慢下降：调大', '先快后慢，走低：保持'][s.k]
      },
      {
        sec: 'A 学习率', title: '学习率逐渐调小',
        why: ['开始离目标远，适合大步；接近时需要小步。', '固定的学习率很难两头兼顾。', '日常：停车时先快速靠近，最后慢慢挪｜工业现场：机械臂末端接近工件时降速'],
        q: '常用的衰减办法有哪些？',
        body: '<b>学习率衰减</b>（learning rate decay）让学习率随训练进度变小。<b>阶梯</b>：每隔若干轮乘一个系数。<b>指数</b>：连续地按固定比例缩小。<b>余弦</b>：\\[\\eta_t=\\eta_{\\min}+\\tfrac12(\\eta_0-\\eta_{\\min})\\Big(1+\\cos\\frac{\\pi t}{T}\\Big)\\]\\(T\\) 是总长度，\\(\\cos\\) 从 1 平滑走到 −1。一<b>轮</b>（epoch）是把训练集完整用一遍。<br><code>sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=100)</code>，每轮末调 <code>sched.step()</code>。',
        bodyS: '爬到山顶附近要找最高那块石头：远处大步赶路，到跟前就得一小步一小步挪。三种办法只是减速的节奏不同。',
        one: '衰减：先大步赶路，再小步细调。', next: '一开头就用大学习率，稳吗？',
        note: '调度器的参数名对照过 PyTorch 官方文档，本课没有运行这段代码。',
        ex: { q: '\\(\\eta_0=0.1\\)，每 30 轮减半。第 75 轮时是多少？', s: ['75 轮里跨过了 30、60 两个节点', '\\(0.1\\times0.5^2\\)'], a: '0.025' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'kind', label: '办法', opts: [['step', '阶梯'], ['exp', '指数'], ['cos', '余弦']], val: 'step' }, { k: 'ep', label: '轮数', min: 0, max: 100, step: 5, val: 75 }],
        draw(g, s) {
          const P = L.plot(g, { x: 2.2, y: 1.4, w: 11.2, h: 7.4, xr: [0, 100], yr: [0, .11], xl: '轮', yl: '学习率', xt: [0, 30, 60, 90], yt: [0, .05, .1] });
          P.fn(t => sched(s.kind, t), { c: 'blue', w: 3 }, 400);
          P.dot(s.ep, sched(s.kind, s.ep), { r: 8, c: 'gold', ring: 'white', w: 2 });
        },
        info: s => `第 ${s.ep} 轮，学习率 <b>${+sched(s.kind, s.ep).toFixed(4)}</b>`
      },
      {
        sec: 'A 学习率', title: '开头先慢慢加',
        why: ['刚初始化时网络很乱，梯度可能又大又没方向。', '头一小段从很小的学习率慢慢升上去，更不容易崩。', '日常：运动前先热身｜工业现场：电机软启动避免冲击电流'],
        q: '预热是怎么做的？',
        body: '<b>预热</b>（warmup）：前 \\(W\\) 步学习率从 0 线性升到目标值 \\(\\eta\\)，\\[\\eta_t=\\eta\\cdot\\frac{t}{W}\\quad(t&lt;W)\\]之后再按某种办法衰减。自适应优化器在头几步的平方平均还没估准，大网络和大批量训练里常配预热。下图目标值 0.001，预热后接余弦衰减，拖动 \\(W\\)。',
        bodyS: '冬天发动车子：先怠速几分钟，再踩油门；上来就猛踩，容易出毛病。',
        one: '预热：学习率从小线性升到目标值。', next: '训练损失降下去了，模型就一定好吗？',
        ex: { q: '目标 \\(\\eta=0.001\\)，预热 500 步。第 100 步的学习率？', s: ['\\(100/500=0.2\\)', '\\(0.001\\times0.2\\)'], a: '0.0002' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'W', label: '预热步数', min: 100, max: 800, step: 100, val: 500 }],
        draw(g, s) {
          const P = L.plot(g, { x: 2.4, y: 1.4, w: 11, h: 7.4, xr: [0, 2000], yr: [0, .0011], xl: '步数', yl: '学习率', xt: [0, 500, 1000, 1500, 2000], yt: [0, .0005, .001] });
          P.fn(t => warm(t, s.W), { c: 'blue', w: 3 }, 400);
          P.line(s.W, 0, s.W, .001, { c: 'mut', dash: [4, 4] });
        },
        info: s => `预热 ${s.W} 步；第 100 步时学习率 <b>${+warm(100, s.W).toFixed(6)}</b>`
      },
      {
        sec: 'B 过拟合', title: '曲线越弯越好吗',
        g: { q: '用多项式拟合 12 个带噪声的点，次数从 1 加到 11。另取一批新点验证。两种误差怎样变？', o: ['训练和验证误差都一路下降', '训练误差降，验证误差先降后升', '训练和验证误差都先降后升'], a: 1, why: '次数高到能穿过每个训练点时，连噪声也照抄了，新点上反而差。' },
        why: ['目标是认得没见过的东西，不是背下训练集。', '要分清"学不会"和"死记硬背"。', '日常：背下例题答案，换个数就不会｜工业现场：只按样件调参，量产件就超差'],
        q: '怎样知道模型是学不够还是背过头？',
        body: '留出一批不参与训练的数据叫<b>验证集</b>（validation set）。<b>欠拟合</b>（underfitting）：训练误差就很高，模型太弱或没训够。<b>过拟合</b>（overfitting）：训练误差很低、验证误差明显更高，模型照抄了噪声。拖动次数看曲线和两个误差。过拟合时的办法：更多数据、更小模型、正则化（第 8 章）。',
        bodyS: '太笨的学生连练习题都做不对；死记硬背的学生练习满分、考试不及格；好学生两边都不错。',
        one: '看训练与验证两个误差的差距来诊断。', next: '训练越久越好吗？',
        ex: { q: '训练误差 0.02，验证误差 0.60。哪种问题？', s: ['训练误差很低', '验证误差高出很多'], a: '过拟合' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'd', label: '多项式次数', min: 1, max: 11, step: 1, val: 1 }],
        draw(g, s) {
          const P = L.plot(g, { x: 1.6, y: 3.2, w: 12, h: 6, xr: [-1, 1], yr: [-1.8, 1.8], yt: [-1, 0, 1] });
          PTS.forEach(([x, y]) => P.dot(x, y, { r: 5, c: 'blue', ring: 'white', w: 1 }));
          if (s.locked) { g.text(7.6, 7.6, '？', { fs: 42, bold: 1 }); return; }
          const F = FITS[s.d];
          P.fn(F.f, { c: 'orange', w: 3 }, 300);
          const bar = (y, lab, v, c) => { g.text(2.4, y, lab, { bold: 1 }); g.rect(4, y - .3, Math.min(v, 1) * 8, .6, { fill: c, fa: .8, c: null, r: 2 }); g.text(4 + Math.min(v, 1) * 8, y, v > 1 ? fmt(v, 1) : fmt(v, 3), { align: 'left', dx: 6, bg: false, bold: 1 }); };
          bar(1.8, '训练误差', F.tr, 'blue'); bar(.7, '验证误差', F.va, 'red');
        },
        info: s => s.locked ? '' : `次数 ${s.d}：训练 ${fmt(FITS[s.d].tr, 3)}，验证 <b>${fmt(FITS[s.d].va, 3)}</b>`
      },
      {
        sec: 'B 过拟合', title: '什么时候停',
        why: ['训练步数本身也会造成过拟合。', '验证损失回升时停下，几乎不花额外代价。', '日常：复习过度反而钻牛角尖｜工业现场：按抽检结果决定什么时候停止调机'],
        q: '训练该在哪一步停？',
        body: '这里一个偏大的网络学 30 个噪声大的点，另有 300 个点做验证，现场训练。训练损失一直降；验证损失先降，随后回升。<b>早停</b>（early stopping）就是保存验证损失最低时的参数，连续很久没有改善就停。这样验证集参与了选择，最后的成绩要用另外的<b>测试集</b>报。',
        bodyS: '练琴练到某个时候，再练只会把错的地方练得更熟。记下状态最好那一次的录音。',
        one: '早停：保留验证损失最低时的模型。', next: '学习率、层数、衰减系数这么多超参数，怎么挑？',
        ex: { q: '验证损失依次为 0.60、0.40、0.34、0.38、0.45。早停保存哪一次？', s: ['找最小值'], a: '第三次，0.34' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '重新训练', on(s) { s.R = null; } }],
        init(s) { s.R = null; },
        draw(g, s) {
          if (!s.R) s.R = { m: net(32, 3), t: 0, tr: [[0, loss(net(32, 3), SMALL)]], va: [[0, loss(net(32, 3), VAL)]], best: [0, 9] };
          const R = s.R;
          for (let i = 0; i < 12 && R.t < 1500; i++) { step(R.m, SMALL, .2); R.t++; if (R.t % 10 === 0) { const v = loss(R.m, VAL); R.va.push([R.t, v]); R.tr.push([R.t, loss(R.m, SMALL)]); if (v < R.best[1]) R.best = [R.t, v]; } }
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [0, 1500], yr: [0, .8], xl: '步数', yl: '损失', xt: [0, 500, 1000, 1500], yt: [0, .2, .4, .6, .8] });
          P.path(R.tr.map(([u, v]) => [u, Math.min(v, .8)]), { c: 'blue', w: 2.5 }); P.path(R.va.map(([u, v]) => [u, Math.min(v, .8)]), { c: 'red', w: 2.5 });
          if (R.best[1] < 9) { P.line(R.best[0], 0, R.best[0], .8, { c: 'gold', dash: [5, 4] }); P.dot(R.best[0], R.best[1], { r: 7, c: 'gold', ring: 'white', w: 2 }); }
          g.text(5, 9.7, '蓝：训练', { c: 'blue', bold: 1 }); g.text(10, 9.7, '红：验证', { c: 'red', bold: 1 });
        },
        info: s => s.R ? `第 ${s.R.t} 步；验证最低 <b>${fmt(Math.min(s.R.best[1], 9), 2)}</b> 出现在第 ${s.R.best[0]} 步` : ''
      },
      {
        sec: 'C 调参', title: '九次试验怎么摆',
        g: { q: '两个超参数，只有一个真正影响结果。用 3×3 网格做 9 次试验，重要的那个试到了几个不同的值？', o: ['9 个', '3 个', '1 个'], a: 1, why: '网格里每个取值都重复三次，9 次试验只探到 3 个不同的值。' },
        why: ['超参数多，每试一组要完整训练一次。', '有限的试验次数该怎样分配。', '日常：找钥匙时换不同的房间比反复翻同一间有用｜工业现场：做实验设计时安排水平组合'],
        q: '网格搜索和随机搜索，哪个更划算？',
        body: '<b>网格搜索</b>（grid search）把每个超参数取几个值全组合；<b>随机搜索</b>（random search）每次独立抽一组。当少数几个超参数起决定作用时，随机搜索在它们上面试到的不同值更多。图中横轴重要、纵轴几乎不影响，下方小点是投影到横轴上的位置。学习率这类跨数量级的量，应当在<b>对数尺度</b>上取。',
        bodyS: '九次机会找最甜的西瓜，甜不甜主要看产地，和装车顺序几乎无关。按表格走只换了三个产地；随手挑能换到九个。',
        one: '重要超参数很少时，随机搜索覆盖更好。', next: '超参数还没调，先怎么确认代码本身没错？',
        ex: { q: '学习率想在 \\(10^{-4}\\) 到 \\(10^{-1}\\) 之间随机取，应该怎样抽？', s: ['直接均匀抽，九成落在 0.01 以上', '改为均匀抽指数'], a: '取 \\(10^{u}\\)，\\(u\\) 在 −4 到 −1 均匀抽' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'mode', label: '摆法', opts: [[0, '网格'], [1, '随机']], val: 0 }],
        draw(g, s) {
          if (!s.locked) g.heat((px, py) => score((px - 3) / 8.6, (py - 2.6) / 6.6), { x: [3, 11.6], y: [2.6, 9.2], n: 60, m: 30, lo: 0, hi: 1, cm: k => g.mix('bg', 'green', k * .6) });
          const P = L.plot(g, { x: 3, y: 2.6, w: 8.6, h: 6.6, xr: [0, 1], yr: [0, 1], xl: '重要的超参数', yl: '不重要的' });
          if (s.locked) { GRID.forEach((_, i) => g.dot(3.5 + i * .95, 1.4, { r: 7, c: 'blue', ring: 'white', w: 2 })); g.text(7.3, .3, '9 次试验，按 3×3 网格摆进去', { c: 'mut' }); g.text(7.3, 5.9, '每一行几个？每一列几个？', { bold: 1, fs: 17 }); return; }
          (s.mode ? RAND : GRID).forEach(([a, b]) => { P.dot(a, b, { r: 7, c: 'blue', ring: 'white', w: 2 }); if (!s.locked) { g.dot(P.X(a), 1.4, { r: 5, c: 'orange' }); } });
          if (!s.locked) g.line(3, 1.4, 11.6, 1.4, { c: 'line', w: 1 });
        },
        info: s => { if (s.locked) return ''; const D = s.mode ? RAND : GRID; return `横轴上不同的取值 ${new Set(D.map(p => p[0].toFixed(2))).size} 个；最好得分 <b>${fmt(Math.max(...D.map(([a, b]) => score(a, b))), 2)}</b>`; }
      },
      {
        sec: 'D 排错', title: '先记住四个样本',
        why: ['代码错一行，曲线也可能看着在降。', '让网络死记极少数样本，几秒钟就能查出大毛病。', '日常：新打印机先打一页测试页｜工业现场：上线前先空载试运行'],
        q: '开训前最便宜的自检是什么？',
        body: '只取很少几个样本，关掉正则化和数据增广（把训练图片随机平移、翻转、改亮度，变出更多样本），训练若干步。损失应当降到接近 0。降不下去，说明数据管线、损失或梯度里有错，这时去调超参数是白费。下图三种情况现场训练 4 个样本：代码正常；每步把标签和输入配错；更新时梯度符号写反。',
        bodyS: '让学生背四道题，答案就在面前。背都背不下来，问题多半不在题难，而在课本印错了或方法反了。',
        one: '能过拟合一小批，是代码基本正确的必要条件。', next: '还有一个不用训练就能查的数。',
        mis: '通过这项检查只说明管线大体没坏，并不说明模型在新数据上会好。',
        ex: { q: '8 个样本训练 500 步，损失一直停在 0.69（二分类）。说明什么？', s: ['\\(\\ln2\\approx0.69\\) 相当于一直输出 0.5', '网络什么也没学到'], a: '先查代码和数据，别急着调参' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'mode', label: '情况', opts: [[0, '代码正常'], [1, '标签配错'], [2, '符号写反']], val: 0 }],
        init(s) { s.runs = {}; },
        draw(g, s) {
          const R = s.runs[s.mode] || (s.runs[s.mode] = { m: net(8, 3), t: 0, r: rng(8), c: [[0, loss(net(8, 3), FOUR)]] });
          for (let i = 0; i < 3 && R.t < 300; i++) {
            let D = FOUR;
            if (s.mode === 1) { const y = FOUR.map(p => p[2]).sort(() => R.r() - .5); D = FOUR.map((p, k) => [p[0], p[1], y[k]]); }
            step(R.m, D, s.mode === 2 ? -.5 : .5); R.t++;
            if (R.t % 3 === 0) R.c.push([R.t, loss(R.m, FOUR)]);
          }
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [0, 300], yr: [0, 3], xl: '步数', yl: '这 4 个样本的损失', xt: [0, 100, 200, 300], yt: [0, 1, 2, 3] });
          P.line(0, Math.LN2, 300, Math.LN2, { c: 'mut', dash: [4, 4] });
          P.path(R.c.map(([u, v]) => [u, Math.min(v, 3)]), { c: s.mode ? 'red' : 'green', w: 3 });
        },
        info: s => { const R = s.runs && s.runs[s.mode]; return R ? `第 ${R.t} 步，损失 <b>${fmt(loss(R.m, FOUR), 3)}</b>（虚线 0.69 相当于瞎猜）` : ''; }
      },
      {
        sec: 'D 排错', title: '第一步的损失',
        g: { q: '一个 10 类分类器刚初始化、还没训练，交叉熵损失大约是多少？', o: ['接近 0', '大约 2.3', '大约 10'], a: 1, why: '还没学到东西时各类概率都约 1/10，损失是 −ln(1/10) = ln 10 ≈ 2.30。' },
        why: ['刚初始化的网络对哪一类都没有偏好。', '起点损失有一个能心算的期望值，对不上就是有错。', '日常：抛硬币猜对的机会本来就是一半｜工业现场：仪表开机先看零点读数'],
        q: '训练前的损失应该是多少？',
        body: '小权重初始化时各类分数差不多，softmax 给每类约 \\(1/C\\)，所以交叉熵\\[E\\approx-\\ln\\frac1C=\\ln C\\]\\(C\\) 是类别数。第一步打印出来的损失远大于它，常见原因是初始分数过大；远小于它，要怀疑标签泄漏或损失写错。',
        bodyS: '一个什么都没学过的人做十选一，蒙对的把握是十分之一。开考前就能算出他"该错成什么样"。',
        one: '初始交叉熵约等于 ln 类别数。', next: '训练中途梯度突然暴涨怎么办？',
        ex: { q: '二分类、刚初始化，期望的初始损失？', s: ['\\(C=2\\)', '\\(\\ln2\\)'], a: '约 0.69' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'C', label: '类别数', opts: [[2, '2'], [10, '10'], [1000, '1000']], val: 10 }],
        draw(g, s) {
          const m = Math.min(s.C, 10), w = 10 / m;
          range(m, i => g.rect(2.4 + i * w + w * .1, 2.6, w * .8, 4 / m * 2, { fill: 'blue', fa: .7, c: null, r: 2 }));
          g.line(2.2, 2.6, 12.6, 2.6, { c: 'mut' });
          g.text(7.4, 1.6, s.C > 10 ? `每类概率都是 1/${s.C}（只画了前 10 类）` : `每类概率都是 1/${s.C}`, { c: 'mut' });
          g.text(7.4, 8.8, s.locked ? '初始损失 = ？' : `初始损失 ≈ ln ${s.C} = ${fmt(Math.log(s.C), 2)}`, { bold: 1, fs: 20 });
        },
        info: s => s.locked ? '' : `−ln(1/${s.C}) = <b>${fmt(Math.log(s.C), 2)}</b>`
      },
      {
        sec: 'D 排错', title: '给梯度设上限',
        why: ['偶尔一批数据会给出特别大的梯度。', '一步迈得太远，前面学的可能全毁。', '日常：花钱设单日上限｜工业现场：驱动器设电流限幅'],
        q: '梯度裁剪怎么做？',
        body: '<b>梯度裁剪</b>（gradient clipping）：把全部梯度看成一个向量，长度超过上限 \\(c\\) 时整体缩短，方向不变。\\[\\mathbf g\\leftarrow\\mathbf g\\cdot\\min\\Big(1,\\frac{c}{\\lVert\\mathbf g\\rVert}\\Big)\\]\\(\\lVert\\mathbf g\\rVert\\) 是向量长度（各分量平方和开根号）。PyTorch：<code>torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)</code>，放在 <code>backward()</code> 和 <code>step()</code> 之间。',
        bodyS: '指挥喊"往那边走 100 步"，保险起见最多走 5 步：方向照听，步子限长。',
        one: '裁剪只缩长度，不改方向。', next: '下一章：损失、激活和初始化怎么选。',
        note: '函数名和参数对照过 PyTorch 官方文档，本课没有运行这段代码。官方文档写明长度是把所有参数的梯度拼在一起算的。',
        ex: { q: '\\(\\mathbf g=(6,8)\\)，上限 5。裁剪后是？', s: ['长度 \\(\\sqrt{36+64}=10\\)', '缩放系数 \\(5/10\\)'], a: '\\((3,4)\\)' },
        scene: '2d', view: { x: [-11, 11], y: [-9, 9] },
        knobs: [{ k: 'gx', label: 'g₁', min: -8, max: 8, step: 1, val: 6 }, { k: 'gy', label: 'g₂', min: -8, max: 8, step: 1, val: 8 }, { k: 'c', label: '上限 c', min: 1, max: 8, step: 1, val: 5 }],
        draw(g, s) {
          g.line(-10, 0, 10, 0, { c: 'line' }); g.line(0, -8.6, 0, 8.6, { c: 'line' });
          g.circle(0, 0, s.c, { c: 'mut', w: 1.5, dash: [5, 4] });
          const len = Math.hypot(s.gx, s.gy), k = len > s.c ? s.c / len : 1;
          if (len > 0) { g.arrow(0, 0, s.gx, s.gy, { c: 'red', w: 3 }); g.arrow(0, 0, s.gx * k, s.gy * k, { c: 'green', w: 5 }); }
          g.text(-7.5, 7.8, '红：原梯度', { c: 'red', bold: 1 }); g.text(-7.5, 6.4, '绿：裁剪后', { c: 'green', bold: 1 });
        },
        info: s => { const len = Math.hypot(s.gx, s.gy), k = len > s.c ? s.c / len : 1; return `长度 ${fmt(len, 2)}，裁剪后 <b>(${n2(s.gx * k, 2)}, ${n2(s.gy * k, 2)})</b>`; }
      }
    ],
    quiz: [
      { q: '训练误差高，验证误差也高且两者接近。最可能是？', o: ['过拟合', '欠拟合', '数据泄漏', '早停过晚'], a: 1, e: '连训练集都没学好，是模型太弱或训练不够。' },
      { q: '损失在第 300 步突然变成非数。首先尝试？', o: ['调小学习率', '增大模型', '去掉验证集', '减小批量'], a: 0, e: '损失溢出多由步子过大引起；调小学习率，必要时加梯度裁剪。' },
      { q: '\\(\\eta_0=0.2\\)、\\(\\eta_{\\min}=0\\) 的余弦衰减，进行到一半时学习率是？', o: ['0.2', '0.14', '0.1', '0'], a: 2, e: '\\(\\cos(\\pi/2)=0\\)，所以是 \\(\\tfrac12\\times0.2\\)。' },
      { q: '验证集和测试集的分工是？', o: ['验证集用来选超参数，测试集最后报成绩', '测试集用来选超参数，验证集最后报成绩', '两者都直接参与梯度更新', '两者可以随意互换，结果一样'], a: 0, e: '用来做过选择的数据，成绩会偏乐观，所以要另留一份。' },
      { q: '"先过拟合一小批"主要用来发现什么？', o: ['最合适的网络层数', '训练管线里的错误', '模型的泛化能力', '验证集是否太小'], a: 1, e: '极少量样本都记不住，多半是代码或数据有问题。' },
      { q: '梯度 \\((0,12)\\)、上限 3，裁剪后是？', o: ['(0, 12)', '(3, 3)', '(0, 9)', '(0, 3)'], a: 3, e: '长度 12 超过 3，按 3/12 缩小，方向不变。' }
    ],
    drills: [
      { q: '阶梯衰减：初始 0.05，每 10 轮乘 0.1。第 25 轮的学习率？', en: 'With step decay, the initial learning rate 0.05 is multiplied by 0.1 every 10 epochs. What is the learning rate in epoch 25?', s: ['跨过第 10、20 轮两个节点', '\\(0.05\\times0.1^2\\)'], a: '0.0005' },
      { q: '任务要求训练和验证损失都低于 0.10。两条曲线的终点：模型 A 训练 0.05、验证 0.90；模型 B 训练 0.80、验证 0.85。各是什么问题，各提一个办法。', en: 'The target is a training and validation loss below 0.10. Model A ends with training loss 0.05 and validation loss 0.90, model B with 0.80 and 0.85. Diagnose each and suggest one remedy each.', s: ['A：差距大，过拟合', 'B：两者都高，欠拟合'], a: 'A 过拟合（加数据或正则化）；B 欠拟合（加大模型或训练更久）' },
      { q: '梯度 \\((2,-3,6)\\)，裁剪上限 3.5。求裁剪后的梯度。', en: 'Clip the gradient (2, -3, 6) to a maximum norm of 3.5.', s: ['长度 \\(\\sqrt{4+9+36}=7\\)', '系数 0.5'], a: '\\((1,\\,-1.5,\\,3)\\)' }
    ],
    summary: [
      { t: '学习率', d: '最先调对的超参数', f: '\\eta' },
      { t: '衰减与预热', d: '两头小、中间大', f: '\\eta_t=\\eta\\,t/W' },
      { t: '过拟合', d: '训练低、验证高', f: 'E_{val}\\gg E_{train}' },
      { t: '随机搜索', d: '重要维度试到更多值', f: '10^{u},\\ u\\sim U' },
      { t: '初始损失', d: '开训前的对照值', f: '\\ln C' },
      { t: '梯度裁剪', d: '限长不改向', f: '\\mathbf g\\min(1,c/\\lVert\\mathbf g\\rVert)' }
    ],
    read: [
      { b: 'goodfellow', s: '第 11 章', t: '读实践方法论：诊断、超参数选择和调试' },
      { b: 'd2l', s: '第 9.7 节', t: '对照几种学习率调度的曲线' }
    ]
  });
})();
