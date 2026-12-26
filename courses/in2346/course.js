RCI.course({
  id: 'in2346', code: 'IN2346', title: '深度学习入门', en: 'Introduction to Deep Learning', color: '#a61e8c', version: 1,
  intro: '从"相机给机器人的只是一大堆数字"出发，一步步讲清神经网络怎么学、怎么训练、怎么看图和处理序列。终点是给机器人装上认出杯子的整条线。',
  exam: '笔试 90 分钟，考讲课和练习的内容；冬季和夏季学期都开，没有补考。编程练习达标可给通过的成绩加 0.3（2026/27 冬季学期：9 个必做练习里做对 8 个）。能带什么、能不能用计算器：没查到，以当期公告为准',
  source: { name: 'TUMonline 模块描述 IN2346', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1334293' },
  books: {
    goodfellow: { a: 'Ian Goodfellow, Yoshua Bengio, Aaron Courville', t: 'Deep Learning', e: 'MIT Press，2016；作者网站可免费在线阅读', url: 'https://www.deeplearningbook.org/', free: true },
    d2l: { a: 'Alexander J. Smola 等（Dive into Deep Learning 作者组）', t: 'Dive into Deep Learning', e: '在线第 2 版，带 PyTorch 代码', url: 'https://d2l.ai/', free: true },
    bishop: { a: 'Christopher M. Bishop, Hugh Bishop', t: 'Deep Learning: Foundations and Concepts', e: 'Springer，2024；作者网站提供免费在线阅读版', url: 'https://www.bishopbook.com/', free: true }
  },
  chapters: [
    { title: '深度学习是什么', en: 'What Is Deep Learning' },
    { title: '线性模型与最大似然', en: 'Linear Models and Maximum Likelihood' },
    { title: '神经网络与计算图', en: 'Neural Networks and Computation Graphs' },
    { title: '反向传播', en: 'Back-propagation' },
    { title: '优化器', en: 'Optimizers' },
    { title: '把训练跑起来', en: 'Making Training Work' },
    { title: '损失、激活、初始化', en: 'Losses, Activations, Initialization' },
    { title: '正则化与归一化', en: 'Regularization and Normalization' },
    { title: '卷积', en: 'Convolutions' },
    { title: '网络架构与迁移学习', en: 'Architectures and Transfer Learning' },
    { title: '分割、检测、看懂网络', en: 'Segmentation, Detection, Visualization' },
    { title: '序列与注意力', en: 'Sequences and Attention' },
    { title: 'Transformer', en: 'Transformers' },
    { title: '生成模型与新进展', en: 'Generative Models and Recent Advances' }
  ],
  /* 官方条目逐条列，原文来自模块描述；ch 是讲它的章号 */
  syllabus: [
    { off: 'Introduction to the history of Deep Learning and its applications', zh: '深度学习的历史与应用', ch: [1] },
    { off: 'Machine learning basics 1: linear classification, maximum likelihood', zh: '机器学习基础一：线性分类、最大似然', ch: [1, 2] },
    { off: 'Machine learning basics 2: logistic regression, perceptron', zh: '机器学习基础二：逻辑回归、感知机', ch: [2] },
    { off: 'Introduction to neural networks and their optimization', zh: '神经网络及其优化入门', ch: [3, 4] },
    { off: 'Stochastic Gradient Descent (SGD) and Back-propagation', zh: '随机梯度下降与反向传播', ch: [4, 5] },
    { off: 'Training Neural Networks Part 1: regularization, activation functions, weight initialization, gradient flow, batch normalization, hyperparameter optimization', zh: '训练网络（一）：正则化、激活函数、权重初始化、梯度流、批归一化、超参数优化', ch: [6, 7, 8] },
    { off: 'Training Neural Networks Part 2: parameter updates, ensembles, dropout', zh: '训练网络（二）：参数更新、集成、dropout', ch: [5, 8] },
    { off: 'Convolutional Neural Networks, ConvLayers, Pooling, etc.', zh: '卷积神经网络、卷积层、池化等', ch: [9, 10] },
    { off: 'Applications of CNNs: e.g., object detection (from MNIST to ImageNet), visualizing CNN (DeepDream)', zh: '卷积网络的应用：目标检测（从 MNIST 到 ImageNet）、可视化（DeepDream）', ch: [10, 11] },
    { off: 'Overview and introduction to Recurrent networks and LSTMs', zh: '循环网络与 LSTM 概览', ch: [12] },
    { off: 'Recent developments in deep learning in the community', zh: '深度学习的新进展', ch: [13, 14] },
    { off: 'Overview of research and introduction to advanced deep learning lectures', zh: '研究概览，引向进阶深度学习课程', ch: [14] }
  ],
  beyond: '第 1 章的最近邻、训练/验证/测试划分，第 13 章的 Transformer 细节，官方条目没有逐字列出：前两个是后面所有训练步骤的起点，后一个是"新进展"里现在用得最多的结构。'
});

/* 本课多章共用的小工具：用函数生成的小图案、按格子画图 */
window.LIB_in2346 = (function () {
  const L = {}, clamp = LA.clamp;
  /* 每个格子一个固定的小噪声（-8…8），同一格每次一样 */
  const noise = (x, y) => Math.round((LA.rng(7 + (x + 50) * 131 + (y + 50))() - .5) * 16);
  L.N = 16;
  /* 场景：深色墙、浅一点的桌面、带把手的杯子。x 从左到右、y 从上到下，可取图外的整数 */
  L.scene = (x, y) => {
    let v = y >= 13 ? 100 : 60;
    if (x >= 4 && x <= 9 && y >= 4 && y <= 12) v = y === 4 ? 232 : 206 - (x - 4) * 7;
    if (x >= 10 && x <= 12 && y >= 6 && y <= 10 && !(x <= 11 && y >= 7 && y <= 9)) v = 176;
    return clamp(v + noise(x, y), 0, 255);
  };
  /* n×n 图：dx、dy = 杯子在画面里挪了几格（等于相机反方向挪），gain = 亮度倍数，add = 整体加亮 */
  L.image = (o = {}) => LA.range(L.N, y => LA.range(L.N, x => clamp(Math.round(L.scene(o.mirror ? L.N - 3 - x - (o.dx || 0) : x - (o.dx || 0), y - (o.dy || 0)) * (o.gain || 1) + (o.add || 0)), 0, 255)));
  L.box = () => LA.range(L.N, y => LA.range(L.N, x => clamp((x >= 3 && x <= 13 && y >= 6 && y <= 12 ? 190 : y >= 13 ? 100 : 60) + noise(x + 30, y), 0, 255)));
  L.wall = () => LA.range(L.N, y => LA.range(L.N, x => clamp(185 + noise(x, y + 30), 0, 255)));
  L.gray = v => `rgb(${v},${v},${v})`;
  /* 按格子画一张图：左上角 (x, y)，每格边长 c（世界坐标）。o.vals 写数字，o.color(v) 自定颜色 */
  L.pix = (g, M, x, y, c, o = {}) => {
    const col = o.color || L.gray;
    M.forEach((r, j) => r.forEach((v, i) => {
      g.rect(x + i * c, y - (j + 1) * c, c * 1.03, c * 1.03, { fill: col(v, i, j), c: null, r: 0, fa: o.a == null ? 1 : o.a, a: o.a });
      if (o.vals && c * g.ux > 19) g.text(x + (i + .5) * c, y - (j + .5) * c, String(v), { fs: 12, bg: false, c: (o.tc ? o.tc(v, i, j) : v > 130 ? 'rgb(0,0,0)' : 'rgb(255,255,255)') });
    }));
    if (o.frame !== false) g.rect(x, y - M.length * c, M[0].length * c, M.length * c, { c: o.fc || 'line', w: 1.5, r: 0 });
  };
  /* —— 世界坐标里的一个坐标图 —— o = {x,y,w,h 外框左下角和宽高, xr, yr, xl, yl, xt, yt, title} */
  L.plot = (g, o) => {
    const { x, y, w, h } = o, [a, b] = o.xr, [c, d] = o.yr;
    const X = v => x + (v - a) / (b - a) * w, Y = v => y + (v - c) / (d - c) * h;
    g.line(x, y, x + w, y, { c: 'mut', w: 1.4 }); g.line(x, y, x, y + h, { c: 'mut', w: 1.4 });
    (o.xt || []).forEach(v => { g.line(X(v), y, X(v), y - 4 / g.uy, { c: 'mut' }); g.text(X(v), y, String(v), { fs: 12, c: 'mut', dy: 13, bg: false }); });
    (o.yt || []).forEach(v => { g.line(x, Y(v), x - 4 / g.ux, Y(v), { c: 'mut' }); g.text(x, Y(v), String(v).replace('-', '−'), { fs: 12, c: 'mut', dx: -16, bg: false }); });
    if (o.xl) g.text(x + w, y, o.xl, { fs: 12, c: 'mut', dy: -11, align: 'right', bg: false });
    if (o.yl) g.text(x, y + h, o.yl, { fs: 12, c: 'mut', dx: 6, dy: -4, align: 'left', bg: false });
    if (o.title) g.text(x + w / 2, y + h, o.title, { fs: 13, bold: 1, dy: -14, bg: false });
    const P = { X, Y, a, b, c, d };
    const inside = (u, v) => isFinite(v) && u >= a - 1e-9 && u <= b + 1e-9 && v >= c - 1e-9 && v <= d + 1e-9;
    P.path = (pts, st) => { let run = []; const flush = () => { if (run.length > 1) g.path(run, st); run = []; }; pts.forEach(([u, v]) => { if (inside(u, v)) run.push([X(u), Y(v)]); else flush(); }); flush(); };
    P.fn = (f, st, n = 120) => P.path(LA.range(n + 1, i => { const u = a + (b - a) * i / n; return [u, f(u)]; }), st);
    P.dot = (u, v, st) => { if (inside(u, v)) g.dot(X(u), Y(v), st); };
    P.line = (u1, v1, u2, v2, st) => g.line(X(u1), Y(v1), X(u2), Y(v2), st);
    P.text = (u, v, s, st) => g.text(X(u), Y(v), s, st);
    P.region = (f, st = {}) => g.heat((px, py) => f(a + (px - x) / w * (b - a), c + (py - y) / h * (d - c)), { x: [x, x + w], y: [y, y + h], n: st.n || 40, m: st.m || 30, lo: 0, hi: 1, cm: k => g.mix('bg', k > .5 ? st.c1 || 'blue' : st.c0 || 'red', .22) });
    return P;
  };
  /* 计算图里的一个节点：框里写名字，上面写前向的数，下面写反向的梯度 */
  L.gnode = (g, x, y, label, o = {}) => {
    const w = o.w || 1.5, h = o.h || 1;
    g.rect(x - w / 2, y - h / 2, w, h, { fill: o.fill || 'panel', fa: o.fa == null ? 1 : o.fa, c: o.c || 'line', w: o.lw || 1.8, r: 10 });
    g.text(x, y, label, { bold: 1, fs: o.fs || 14, bg: false, max: w * g.ux - 6 });
    if (o.val != null) g.text(x, y + h / 2, String(o.val), { fs: 14, bold: 1, c: o.vc || 'blue', dy: -12, bg: false });
    if (o.grad != null) g.text(x, y - h / 2, String(o.grad), { fs: 14, bold: 1, c: 'red', dy: 13, bg: false });
  };
  /* 一层层圆点连线的网络示意图：sizes = 各层个数；x0..x1 均分 */
  L.netdraw = (g, sizes, x0, x1, ymid, gap, o = {}) => {
    const P = sizes.map((n, k) => { const m = Math.min(n, o.max || 6); return LA.range(m, i => [x0 + (x1 - x0) * k / (sizes.length - 1), ymid + ((m - 1) / 2 - i) * gap]); });
    for (let k = 0; k + 1 < P.length; k++) P[k].forEach(p => P[k + 1].forEach(q => g.line(p[0], p[1], q[0], q[1], { c: 'line', w: 1 })));
    P.forEach((l, k) => { l.forEach(p => g.dot(p[0], p[1], { r: o.r || 7, c: k === 0 ? 'blue' : k === P.length - 1 ? 'gold' : 'purple', ring: 'white', w: 1 })); if (sizes[k] > l.length) g.text(l[0][0], l[l.length - 1][1] - gap * .7, '…', { bg: false, c: 'mut' }); g.text(l[0][0], l[l.length - 1][1] - gap * (sizes[k] > l.length ? 1.4 : .9), String(sizes[k]), { fs: 13, bold: 1, c: 'mut', bg: false }); });
    return P;
  };
  L.n = (v, k = 2) => LA.fmt(v, k).replace('-', '−');
  L.tbl = rows => '<table>' + rows.map((r, i) => '<tr>' + r.map(c => `<${i ? 'td' : 'th'} style="padding:2px 12px 2px 4px;text-align:left">${c}</${i ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table>';
  return L;
})();
