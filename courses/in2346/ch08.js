/* IN2346 第 8 章：正则化与归一化 */
(function () {
  const { fmt, clamp, range, rng, sigmoid } = LA, L = LIB_in2346, n2 = L.n;
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };

  /* —— 11 次多项式加权重衰减（岭回归）—— */
  const legendre = (d, x) => { const P = [1, x]; for (let k = 2; k <= d; k++) P.push(((2 * k - 1) * x * P[k - 1] - (k - 1) * P[k - 2]) / k); return P; };
  const truth = x => Math.sin(Math.PI * x);
  const PTS = (() => { const r = rng(14); return range(12, i => { const x = -1 + (i + .2 + r() * .6) / 6; return [x, truth(x) + r.n(0, .25)]; }); })();
  const PVAL = (() => { const r = rng(99); return range(60, () => { const x = -.95 + r() * 1.9; return [x, truth(x) + r.n(0, .25)]; }); })();
  const mse = (f, D) => D.reduce((s, [x, y]) => s + (f(x) - y) ** 2, 0) / D.length;
  const solve = (A, b) => { const n = b.length; for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; } const x = range(n, () => 0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; } return x; };
  const ridge = lam => {
    const F = PTS.map(p => legendre(11, p[0]));
    const A = range(12, i => range(12, j => F.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && i ? lam : 0)));
    const b = range(12, i => F.reduce((s, r, k) => s + r[i] * PTS[k][1], 0));
    const c = solve(A, b), f = x => legendre(11, x).reduce((s, p, k) => s + p * c[k], 0);
    return { f, tr: mse(f, PTS), va: mse(f, PVAL), size: Math.hypot(...c.slice(1)) };
  };
  const RIDGE = { 0: ridge(0), 0.1: ridge(.1), 10: ridge(10) };

  /* —— 8×8 的数字 6 和杯子 —— */
  const bmp = rows => rows.map(r => [...r].map(c => c === '#' ? 1 : 0));
  const SIX = bmp(['..####..', '.#......', '.#......', '.#####..', '.#....#.', '.#....#.', '..####..', '........']);
  const CUP = bmp(['........', '###.....', '###.#...', '###..#..', '###.#...', '###.....', '........', '........']);
  const aug = (M, kind) => M.map((r, j) => r.map((v, i) => {
    if (kind === 'shift') return i >= 2 ? M[j][i - 2] : 0;
    if (kind === 'flip') return M[j][7 - i];
    if (kind === 'bright') return v ? 1 : .35;
    if (kind === 'rot') return M[7 - j][7 - i];
    return v;
  }));
  const pix01 = (g, M, x, y, c) => L.pix(g, M.map(r => r.map(v => Math.round(30 + 200 * v))), x, y, c, {});

  /* —— 多数表决 —— */
  const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  const vote = (n, p) => range(n + 1, k => k > n / 2 ? choose(n, k) * p ** k * (1 - p) ** (n - k) : 0).reduce((a, b) => a + b, 0);

  /* —— 批归一化 —— */
  const bn = a => { const m = a.reduce((s, v) => s + v, 0) / a.length, v = a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length; return { m, v, z: a.map(x => (x - m) / Math.sqrt(v + 1e-5)) }; };

  /* —— 小网络加权重衰减，现场训练 —— */
  const moons = (n, seed, noise) => { const r = rng(seed); return range(n, i => { const c = i % 2, a = r() * Math.PI; return c ? [1 - Math.cos(a) + r.n(0, noise), .5 - Math.sin(a) + r.n(0, noise), 1] : [Math.cos(a) + r.n(0, noise), Math.sin(a) + r.n(0, noise), 0]; }); };
  const net = (H, seed) => { const r = rng(seed); return { w: range(H, () => [r.n(0, 1.5), r.n(0, 1.5), r.n(0, 1)]), v: range(H, () => r.n(0, .3)), b: 0 }; };
  const fw = (m, x) => { const h = m.w.map(w => Math.tanh(w[0] * x[0] + w[1] * x[1] + w[2])); return [h, sigmoid(m.v.reduce((s, v, i) => s + v * h[i], m.b))]; };
  const loss = (m, D) => D.reduce((s, p) => { const q = clamp(fw(m, p)[1], 1e-9, 1 - 1e-9); return s - (p[2] ? Math.log(q) : Math.log(1 - q)); }, 0) / D.length;
  const step = (m, D, lr, wd) => {
    const gw = m.w.map(() => [0, 0, 0]), gv = m.v.map(() => 0); let gb = 0;
    D.forEach(p => { const [h, q] = fw(m, p), d = (q - p[2]) / D.length; gb += d; h.forEach((hi, i) => { gv[i] += d * hi; const dh = d * m.v[i] * (1 - hi * hi); gw[i][0] += dh * p[0]; gw[i][1] += dh * p[1]; gw[i][2] += dh; }); });
    const k = 1 - lr * wd;
    m.b -= lr * gb; m.v = m.v.map((v, i) => v * k - lr * gv[i]); m.w = m.w.map((w, i) => [w[0] * k - lr * gw[i][0], w[1] * k - lr * gw[i][1], w[2] - lr * gw[i][2]]);
  };
  const SMALL = moons(30, 9, .3), VAL = moons(300, 77, .3);

  RCI.chapter(8, {
    title: '正则化与归一化', en: 'Regularization and Normalization',
    intro: {
      need: '第 6 章的过拟合和早停，第 7 章的方差。学完本章，机器人用很少的照片也能学得不那么死板，深层网络训起来也更稳。',
      goals: ['说清权重衰减和数据增广各约束了什么', '解释集成为什么降低错误率', '正确处理 dropout 训练和测试时的缩放', '手算一批数的批归一化', '说出批归一化和层归一化的区别']
    },
    steps: [
      {
        sec: 'A 约束', title: '把权重往回拉',
        why: ['照片少、网络大时，模型容易照抄噪声。', '限制权重的大小，曲线就没法拐得太急。', '日常：给行李限重，只好挑要紧的带｜工业现场：控制指令限幅，动作不会过猛'],
        q: '不减小网络，怎样让它别那么"死记"？',
        body: '<b>正则化</b>（regularization）是给训练加约束，好在新数据上表现更好。<b>权重衰减</b>在损失后面加一项\\[E_{总}=E+\\frac{\\lambda}{2}\\sum w^2\\]\\(\\lambda\\) 越大，越不许权重变大。例：权重 \\((3,-4)\\)、\\(\\lambda=0.1\\)，罚项是 \\(0.05\\times25=1.25\\)。除以 2 是为了求导后正好是 \\(\\lambda w\\)：普通梯度下降里，这和每步先把权重乘 \\(1-\\eta\\lambda\\) 是一回事；用 Adam 时两者不同（第 5 章的 AdamW）。图是第 6 章那个 11 次多项式，切换 \\(\\lambda\\) 看曲线。',
        bodyS: '让学生解题时"步子不许太夸张"：解法被迫朴素一点。约束太紧，又会连该拐的弯都拐不出来。',
        one: '权重衰减限制权重大小，λ 太大会欠拟合。', next: '另一条路是让数据变多，不用再去拍照行吗？',
        ex: { q: '权重 \\((1,2,-2)\\)，\\(\\lambda=0.01\\)。罚项 \\(\\frac{\\lambda}{2}\\sum w^2\\) 是多少？', s: ['\\(1+4+4=9\\)', '\\(0.005\\times9\\)'], a: '0.045' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'lam', label: 'λ', opts: [[0, '0'], [.1, '0.1'], [10, '10']], val: 0 }],
        draw(g, s) {
          const F = RIDGE[s.lam], P = L.plot(g, { x: 1.6, y: 3, w: 12, h: 6.2, xr: [-1, 1], yr: [-1.8, 1.8], yt: [-1, 0, 1] });
          PTS.forEach(([x, y]) => P.dot(x, y, { r: 5, c: 'blue', ring: 'white', w: 1 }));
          P.fn(F.f, { c: 'orange', w: 3 }, 300);
          g.text(4.5, 1.6, `训练误差 ${fmt(F.tr, 3)}`, { bold: 1, c: 'blue' }); g.text(10.5, 1.6, `验证误差 ${F.va > 1 ? fmt(F.va, 1) : fmt(F.va, 3)}`, { bold: 1, c: 'red' });
        },
        info: s => `λ = ${s.lam}：权重总长度 <b>${fmt(RIDGE[s.lam].size, 1)}</b>`
      },
      {
        sec: 'A 约束', title: '照片变一变',
        g: { q: '给训练图片做变换来扩充数据。下面哪种变换会帮倒忙？', o: ['把手写数字 6 转半圈', '把杯子照片平移两格', '把杯子照片稍微调亮'], a: 0, why: '6 转半圈就成了 9，图变了类别，标签却没改，等于喂错答案。' },
        why: ['标注照片很贵，机器人能拍到的有限。', '合理的变换不改变类别，却给出新样本。', '日常：认熟人，换个发型光线照样认得｜工业现场：零件会有位置和光照变化'],
        q: '怎样不拍新照片就多一些样本？',
        body: '<b>数据增广</b>（data augmentation）：训练时对图片做随机变换（平移、翻转、裁剪、调亮度），标签保持不变。前提是变换后<b>类别不变</b>，这要靠对任务的理解。测试时通常不增广。切换看杯子的几种变换，再看数字 6 转半圈。',
        bodyS: '教小朋友认杯子：左边看、右边看、亮处看、暗处看，都说"这是杯子"。可要是把字母 b 翻过来还说它是 b，就把人教糊涂了。',
        one: '增广只能用不改变类别的变换。', next: '一个模型总会错，多训几个一起投票呢？',
        ex: { q: '1000 张图，每张可做"原样/左右翻转"和 5 种平移的组合。最多有多少种输入？', s: ['翻转 2 种 × 平移 5 种 = 10', '\\(1000\\times10\\)'], a: '10000 种（它们彼此相关，不等于一万张新照片）' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'kind', label: '变换', opts: [['shift', '平移'], ['flip', '翻转'], ['bright', '调亮'], ['rot', '6 转半圈']], val: 'shift' }],
        draw(g, s) {
          const rot = s.kind === 'rot', M = rot ? SIX : CUP, c = .55;
          g.text(3.6, 8.9, '原图', { bold: 1 }); pix01(g, M, 1.4, 8.2, c);
          g.text(3.6, 2.6, rot ? '标签：6' : '标签：杯子', { bold: 1, c: 'blue' });
          g.arrow(6.4, 6, 8.2, 6, { c: 'line', w: 3 });
          g.text(11.2, 8.9, '变换后', { bold: 1 });
          if (s.locked) { g.rect(9, 3.8, 4.4, 4.4, { c: 'line', w: 1.5, r: 0 }); g.text(11.2, 6, '看哪一种\n还算数？', { bold: 1 }); return; }
          pix01(g, aug(M, s.kind), 9, 8.2, c);
          g.text(11.2, 2.6, rot ? '看起来是 9，标签还写 6' : '标签：杯子，仍然对', { bold: 1, c: rot ? 'red' : 'green' });
        },
        info: s => s.locked ? '' : s.kind === 'rot' ? '类别变了：这种增广不能用' : '类别没变：可以用'
      },
      {
        sec: 'A 约束', title: '多个模型投票',
        g: { q: '5 个分类器各自错误率 30%，出错互相独立。按多数表决，错误率大约是多少？', o: ['约 16%', '约 30%', '约 6%'], a: 0, why: '要至少 3 个同时错才会错，三种情况的概率加起来约 0.163。' },
        why: ['单个模型受随机初始化和数据顺序影响。', '几个模型各错各的，合起来能互相纠正。', '日常：看病多问几位医生｜工业现场：三套传感器取多数'],
        q: '把几个模型合起来，能好多少？',
        body: '<b>集成</b>（ensemble）：训练多个模型，预测时取平均或多数表决。\\(n\\) 个（奇数）模型各错概率 \\(p\\)、互相独立时，表决出错的概率是"一半以上同时错"。3 个模型：\\[3p^2(1-p)+p^3\\]例如 \\(p=0.3\\) 得 0.216。现实里模型的错误<b>相关</b>，收益小于这个理想值；代价是算力成倍增加。',
        bodyS: '三个人独立判断，要两个人同时看走眼才会出错。可如果三个人读的是同一本错书，投票也救不了。',
        one: '错误越不相关，集成收益越大。', next: '不想训练很多个网络，能不能在一个网络里模拟？',
        ex: { q: '3 个独立分类器，错误率各 0.2。表决错误率？', s: ['\\(3\\times0.04\\times0.8=0.096\\)', '\\(0.008\\)'], a: '0.104' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'n', label: '模型个数', opts: [[1, '1'], [3, '3'], [5, '5'], [11, '11']], val: 5 }, { k: 'p', label: '单个错误率', min: .05, max: .45, step: .05, val: .3 }],
        draw(g, s) {
          range(s.n, i => { const x = 7.3 + (i - (s.n - 1) / 2) * 1.15; g.rect(x - .45, 7.4, .9, 1.2, { fill: 'purple', fa: .5, c: 'purple', r: 6 }); });
          g.text(7.3, 9.4, `${s.n} 个模型，各错 ${Math.round(s.p * 100)}%`, { bold: 1 });
          g.arrow(7.3, 6.9, 7.3, 5.8, { c: 'line', w: 2.5 });
          if (s.locked) { g.text(7.3, 4.6, '多数表决后错多少？', { bold: 1, fs: 20 }); return; }
          const v = vote(s.n, s.p);
          g.text(3, 4.4, '单个', { bold: 1 }); g.rect(4.2, 4, s.p * 16, .8, { fill: 'red', fa: .8, c: null, r: 2 });
          g.text(3, 2.6, '表决', { bold: 1 }); g.rect(4.2, 2.2, Math.max(.03, v * 16), .8, { fill: 'green', fa: .8, c: null, r: 2 });
          g.text(4.2 + s.p * 16, 4.4, `${fmt(s.p * 100, 0)}%`, { align: 'left', dx: 8, bold: 1, bg: false }); g.text(4.2 + v * 16, 2.6, `${fmt(v * 100, 1)}%`, { align: 'left', dx: 8, bold: 1, bg: false });
        },
        info: s => s.locked ? '' : `表决错误率 <b>${fmt(vote(s.n, s.p), 3)}</b>`
      },
      {
        sec: 'B 丢弃', title: '训练时随机关掉一些',
        why: ['单元之间容易形成固定搭配，互相依赖。', '每步随机关掉一批，逼每个单元自己也有用。', '日常：球队轮换阵容，不能只靠固定两人配合｜工业现场：演练时随机拿掉一台设备'],
        q: 'dropout 在做什么？',
        body: '<b>dropout</b>：训练时每一步、每个样本，按概率 \\(p\\) 把隐藏单元的输出临时置 0。每步训练的相当于一个不同的"缩水网络"，它们共享权重，效果近似一种集成。<b>测试时不丢弃</b>，全部单元参与。点"换一批"看每步关掉的单元不同。<br>PyTorch：<code>nn.Dropout(p=0.5)</code>；<code>model.train()</code> 时生效，<code>model.eval()</code> 时关闭。',
        bodyS: '每次排练随机让几个人缺席，剩下的人得学会补位。正式演出时全员上场。',
        one: '训练时随机丢弃单元，测试时全部使用。', next: '训练时关掉一些单元，测试时全开，数值大小对得上吗？',
        note: 'nn.Dropout 的行为对照过 PyTorch 官方文档，本课没有运行这段代码。图是示意网络。',
        ex: { q: '一层 100 个单元，\\(p=0.2\\)。训练时平均有多少个单元是开着的？', s: ['每个保留概率 0.8'], a: '约 80 个' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'mode', label: '阶段', opts: [['train', '训练'], ['test', '测试']], val: 'train' }, { type: 'chips', k: 'p', label: '丢弃概率 p', opts: [[.2, '0.2'], [.5, '0.5'], [.8, '0.8']], val: .5 }, { type: 'button', label: '换一批', on(s) { s.seed++; } }],
        init(s) { s.seed = 1; },
        draw(g, s) {
          const r = rng(100 + s.seed), sizes = [3, 8, 8, 2];
          const off = sizes.map((n, k) => range(n, () => (k === 1 || k === 2) && s.mode === 'train' && r() < s.p));
          const P = sizes.map((n, k) => range(n, i => [1.8 + k * 3.8, 5.2 + ((n - 1) / 2 - i) * 1.1]));
          for (let k = 0; k < 3; k++) P[k].forEach((a, i) => P[k + 1].forEach((b, j) => { if (!off[k][i] && !off[k + 1][j]) g.line(a[0], a[1], b[0], b[1], { c: 'line', w: 1 }); }));
          P.forEach((l, k) => l.forEach((a, i) => { if (off[k][i]) g.circle(a[0], a[1], .28, { c: 'mut', w: 1.5, dash: [3, 3] }); else g.dot(a[0], a[1], { r: 9, c: k === 0 ? 'blue' : k === 3 ? 'gold' : 'purple', ring: 'white', w: 1 }); }));
          g.text(7.5, 9.9, s.mode === 'train' ? '训练：虚线圆是这一步关掉的单元' : '测试：全部开着', { bold: 1 });
        },
        info: s => { if (s.mode === 'test') return '测试时不丢弃'; const r = rng(100 + s.seed); return `这一步 16 个隐藏单元里开着 <b>${range(16, () => r() < s.p).filter(x => !x).length}</b> 个`; }
      },
      {
        sec: 'B 丢弃', title: '两个阶段对齐大小',
        g: { q: '丢弃概率 0.5，训练时不做任何缩放。测试时全部打开，下一层收到的输入平均是训练时的多少？', o: ['大约两倍', '大约一半', '大约相同'], a: 0, why: '训练时平均只有一半单元在贡献，测试时全部都在，加起来约两倍。' },
        why: ['下一层是按训练时看到的数值大小学的。', '测试时大小突然变了，输出就偏。', '日常：抬东西的人数变了，每人用力要跟着调｜工业现场：并联通道数变了，增益要跟着改'],
        q: 'dropout 的缩放怎么做？',
        body: '常用做法（inverted dropout）：训练时把保留下来的输出<b>除以保留概率</b> \\(1-p\\)，测试时什么也不做。这样训练时的平均值和测试时一致。例：输出 4、\\(p=0.5\\)：训练时要么 0、要么 \\(4/0.5=8\\)，平均 4；测试时就是 4。PyTorch 的 <code>nn.Dropout</code> 就是这样做的。拖 \\(p\\) 看现场抽样的平均。',
        bodyS: '排练时人少，让在场的人把声音放大补上；正式演出人齐了，各用平常音量。观众听到的响度一样。',
        one: '训练时除以 1−p，测试时不缩放。', next: '除了丢弃，还能直接管住每层输出的分布吗？',
        note: '另一种等价做法是训练时不缩放、测试时乘 \\(1-p\\)。考试要看清题目用哪一种。',
        ex: { q: '激活 \\((2,6,4,8)\\)，\\(p=0.5\\)，掩码保留第 1、4 个。训练时输出？', s: ['保留的除以 0.5', '丢弃的置 0'], a: '\\((4,0,0,16)\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'p', label: '丢弃概率 p', min: .1, max: .8, step: .1, val: .5 }, { type: 'chips', k: 'sc', label: '训练时缩放', opts: [[0, '不缩放'], [1, '除以 1−p']], val: 0 }],
        draw(g, s) {
          const A = [2, 6, 4, 8], sum = 20;
          g.text(3.4, 9.6, '四个单元的输出', { bold: 1 });
          A.forEach((v, i) => { g.rect(1.2 + i * 1.3, 4.4, .9, v * .55, { fill: 'purple', fa: .8, c: null, r: 2 }); g.text(1.65 + i * 1.3, 3.8, String(v), { bold: 1, bg: false }); });
          if (s.locked) { g.text(10.5, 6.6, '测试时的总和：20', { bold: 1 }); g.text(10.5, 5, '训练时的平均总和：？', { bold: 1 }); return; }
          const r = rng(5), T = 4000; let acc = 0; for (let t = 0; t < T; t++) A.forEach(v => { if (r() >= s.p) acc += s.sc ? v / (1 - s.p) : v; });
          const avg = acc / T;
          const bar = (y, lab, v, c) => { g.text(8.2, y, lab, { bold: 1 }); g.rect(9.6, y - .4, Math.min(v, 40) * .11, .8, { fill: c, fa: .8, c: null, r: 2 }); g.text(9.6 + Math.min(v, 40) * .11, y, fmt(v, 1), { align: 'left', dx: 6, bold: 1, bg: false }); };
          bar(6.8, '训练平均', avg, 'orange'); bar(4.8, '测试', sum, 'green');
        },
        info: s => { if (s.locked) return ''; const exp = s.sc ? 20 : 20 * (1 - s.p); return `训练时总和的期望是 <b>${fmt(exp, 1)}</b>，测试时是 20`; }
      },
      {
        sec: 'C 归一化', title: '每层的输入总在变',
        why: ['前面层的参数一更新，后面层收到的分布就跟着变。', '把每层的数值拉回固定范围，训练更稳、能用更大学习率。', '日常：评分前把各考场的分数统一换算｜工业现场：传感信号先做零点和量程校准'],
        q: '怎样让每层的输入保持稳定的范围？',
        body: '<b>归一化</b>（normalization）：减去平均值，再除以标准差，数据就变成平均 0、方差 1。例：\\((2,4,6,8)\\) 平均 5，方差 5，归一化后约 \\((-1.34,-0.45,0.45,1.34)\\)。拖动两个滑块模拟前面层改变了输出的整体位置和幅度：上排跟着跑，下排（归一化后）不动。',
        bodyS: '不管这次考试整体偏难还是偏易，换算成"比平均高几个单位"以后，大家的相对位置一目了然。',
        one: '归一化消掉整体的平移和缩放。', next: '批归一化具体分哪几步？用谁的平均值？',
        ex: { q: '归一化 \\((1,3)\\)。', s: ['平均 2，方差 1'], a: '\\((-1,1)\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'shift', label: '整体平移', min: -3, max: 6, step: 1, val: 3 }, { k: 'sc', label: '整体缩放', min: .5, max: 3, step: .5, val: 1 }],
        draw(g, s) {
          const a = [-1.5, -.5, 0, .7, 1.3].map(v => v * s.sc + s.shift), r = bn(a);
          const line = (y, pts, name, c) => { const X = v => 7.3 + v * .6; g.line(X(-9), y, X(11), y, { c: 'mut' }); [-8, -4, 0, 4, 8].forEach(v => { g.line(X(v), y - .15, X(v), y + .15, { c: 'mut' }); g.text(X(v), y - .7, String(v), { fs: 12, c: 'mut', bg: false }); }); pts.forEach(v => g.dot(X(clamp(v, -9, 11)), y, { r: 7, c, ring: 'white', w: 1 })); g.text(7.3, y + 1.1, name, { bold: 1 }); };
          line(6.8, a, '这一层的原始输出', 'orange'); line(2.6, r.z, '归一化之后', 'green');
        },
        info: s => { const r = bn([-1.5, -.5, 0, .7, 1.3].map(v => v * s.sc + s.shift)); return `原始平均 ${fmt(r.m, 2)}、方差 ${fmt(r.v, 2)}；归一化后平均 0、方差 1`; }
      },
      {
        sec: 'C 归一化', title: '批归一化四步',
        why: ['考试几乎照着这四步出计算题。', '归一化后还要给网络改回去的自由。', '日常：先换算成标准分，再按需要换成百分制｜工业现场：校准后再按显示量程缩放'],
        q: '批归一化（batch normalization）怎么算？',
        body: '对<b>一批</b>里同一个单元的值：\\[\\mu=\\tfrac1B\\sum x_i,\\ \\ \\sigma^2=\\tfrac1B\\sum(x_i-\\mu)^2\\]\\[\\hat x_i=\\frac{x_i-\\mu}{\\sqrt{\\sigma^2+\\varepsilon}},\\ \\ y_i=\\gamma\\hat x_i+\\beta\\]\\(\\varepsilon\\) 很小，防止除以 0；\\(\\gamma,\\beta\\) 是<b>可学习</b>的缩放和平移。一批 \\((2,4,6,8)\\)：\\(\\mu=5,\\sigma^2=5\\)。拖 \\(\\gamma,\\beta\\) 看输出。<br><code>nn.BatchNorm1d(num_features)</code>',
        bodyS: '四步：算这批的平均；算离散程度；换成标准分；再乘一个可调倍数、加一个可调偏移。后两个由网络自己学。',
        one: '批内求均值方差 → 标准化 → 乘 γ 加 β。', next: '测试时只来一张图，"这一批的平均"从哪来？',
        note: '函数名对照过 PyTorch 官方文档，本课没有运行这段代码。',
        ex: { q: '一批 \\((1,5)\\)，\\(\\gamma=2,\\ \\beta=1\\)，忽略 \\(\\varepsilon\\)。输出？', s: ['\\(\\mu=3,\\ \\sigma^2=4\\)', '\\(\\hat x=(-1,1)\\)', '\\(2\\hat x+1\\)'], a: '\\((-1,3)\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'ga', label: 'γ', min: .5, max: 3, step: .5, val: 1 }, { k: 'be', label: 'β', min: -2, max: 4, step: 1, val: 0 }],
        draw(g, s) {
          const x = [2, 4, 6, 8], r = bn(x), rows = [['x', x.map(String)], ['x − μ', x.map(v => String(v - 5).replace('-', '−'))], ['标准化', r.z.map(v => n2(v, 2))], ['γ·z + β', r.z.map(v => n2(s.ga * v + s.be, 2))]];
          rows.forEach(([name, vals], k) => { const y = 8.6 - k * 2; g.text(2.2, y, name, { bold: 1, fs: 16 }); vals.forEach((v, i) => { g.rect(4.3 + i * 2.4, y - .6, 2, 1.2, { fill: 'panel', c: k === 3 ? 'gold' : 'line', w: 1.8, r: 6 }); g.text(5.3 + i * 2.4, y, v, { bold: 1, fs: 16, bg: false }); }); });
          g.text(7.5, 1, 'μ = 5，σ² = 5', { c: 'mut' });
        },
        info: s => `输出平均 = β = <b>${s.be}</b>，标准差 = γ = ${s.ga}`
      },
      {
        sec: 'C 归一化', title: '测试时用谁的平均',
        g: { q: '训练好的网络在测试时只处理一张图。如果仍用"当前这一批"的统计量做归一化，会怎样？', o: ['标准化结果恒为零', '结果和训练时一样好', '结果自动变得更准'], a: 0, why: '一个数的平均就是它自己，减完是 0，不管输入是什么，输出都是 β。' },
        why: ['机器人上线后常常一次只看一帧。', '同一张图的结果不该随同批的其他图而变。', '日常：单独一个考生，拿什么做比较的基准？｜工业现场：单件检测同样需要一个基准'],
        q: '批归一化在测试时怎么做？',
        body: '训练时顺便记下均值和方差的<b>滑动平均</b>；测试时用这两个固定的数，不再看当前批。PyTorch 里 <code>model.eval()</code> 切到这种模式，忘了切换是常见错误。图里：一批里的第一个数是 8，切换和它同批的有几个，以及统计量的来源。记录下来的均值 5、方差 5。',
        bodyS: '上线后像照着出厂时定好的标尺量东西，不再现场临时用身边这几件当标准。',
        one: '训练用本批统计，测试用训练中记下的滑动平均。', next: '批很小的时候怎么办？换个方向求平均。',
        ex: { q: '测试时记录 \\(\\mu=5,\\ \\sigma^2=4\\)，\\(\\gamma=1,\\ \\beta=0\\)。输入 9 的输出？', s: ['\\((9-5)/2\\)'], a: '2' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'B', label: '这一批有几个', opts: [[1, '1'], [2, '2'], [4, '4']], val: 1 }, { type: 'chips', k: 'src', label: '统计量', opts: [['batch', '用本批'], ['run', '用记录值']], val: 'batch' }],
        draw(g, s) {
          const x = [8, 6, 4, 2].slice(0, s.B), r = bn(x);
          g.text(7.3, 9.3, '这一批的输入', { bold: 1 });
          x.forEach((v, i) => { const X = 7.3 + (i - (s.B - 1) / 2) * 1.8; g.rect(X - .6, 7.2, 1.2, 1.2, { fill: 'blue', fa: i ? .25 : .7, c: 'blue', r: 6 }); g.text(X, 7.8, String(v), { bold: 1, fs: 18, bg: false }); });
          g.arrow(7.3, 6.6, 7.3, 5.4, { c: 'line', w: 2.5 });
          if (s.locked) { g.text(7.3, 4.2, '第一个数归一化后是多少？', { bold: 1, fs: 19 }); return; }
          const y = s.src === 'batch' ? (s.B === 1 ? 0 : (8 - r.m) / Math.sqrt(r.v)) : 3 / Math.sqrt(5);
          g.text(7.3, 4.4, s.src === 'batch' ? `本批：μ = ${fmt(r.m, 2)}，σ² = ${fmt(r.v, 2)}` : '记录值：μ = 5，σ² = 5', { c: 'mut' });
          g.text(7.3, 2.6, `8 → ${n2(y, 2)}`, { bold: 1, fs: 26, c: 'gold' });
        },
        info: s => s.locked ? '' : s.src === 'run' ? '用记录值：同一个输入总得到同一个结果' : s.B === 1 ? '只有一个数：标准化结果恒为 0' : '用本批：结果随同批的数而变'
      },
      {
        sec: 'C 归一化', title: '横着算还是竖着算',
        why: ['批很小或序列长短不一时，批内统计不可靠。', 'Transformer 里用的是另一种方向的归一化。', '日常：和全班同一科比，还是和自己各科比｜工业现场：按通道校准还是按单件归一'],
        q: '批归一化和层归一化差在哪？',
        body: '把一批数据排成表：每行一个样本，每列一个单元。<b>批归一化</b>按<b>列</b>求均值方差（跨样本）；<b>层归一化</b>（layer normalization）按<b>行</b>求（同一个样本的各单元），和批里别的样本无关，所以训练和测试算法相同。切换看高亮的是哪些格子。<br><code>nn.LayerNorm(normalized_shape)</code>',
        bodyS: '一张成绩表：竖着看是"这一科里谁高谁低"，横着看是"这个人哪科强哪科弱"。两种归一化就是两个看法。',
        one: '批归一化按列，层归一化按行。', next: '把几种手段放在同一个小网络上试试。',
        note: '函数名对照过 PyTorch 官方文档，本课没有运行这段代码。',
        ex: { q: '表的第一行是 \\((1,3,5)\\)。层归一化后？（\\(\\sigma^2=8/3\\)）', s: ['平均 3', '\\(\\sqrt{8/3}\\approx1.63\\)'], a: '约 \\((-1.22,0,1.22)\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'mode', label: '归一化', opts: [['batch', '批'], ['layer', '层']], val: 'batch' }, { k: 'idx', label: '看第几列/行', min: 1, max: 3, step: 1, val: 1 }],
        draw(g, s) {
          const T = [[1, 3, 5], [2, 8, 2], [6, 4, 9], [3, 1, 4]], k = s.idx - 1;
          g.text(6, 9.6, '列：单元 →', { c: 'mut' }); g.text(1.6, 5.4, '行：样本 ↓', { c: 'mut' });
          T.forEach((r, j) => r.forEach((v, i) => { const hit = s.mode === 'batch' ? i === k : j === k, x = 3.8 + i * 2.2, y = 7.9 - j * 1.7; g.rect(x - .9, y - .7, 1.8, 1.4, { fill: hit ? 'gold' : 'panel', fa: hit ? .45 : 1, c: hit ? 'gold' : 'line', w: 1.8, r: 6 }); g.text(x, y, String(v), { bold: 1, fs: 17, bg: false }); }));
          const vals = s.mode === 'batch' ? T.map(r => r[k]) : T[k], r = bn(vals);
          g.text(12, 6.4, `均值 ${fmt(r.m, 2)}\n方差 ${fmt(r.v, 2)}`, { bold: 1, fs: 17 });
        },
        info: s => `高亮的 ${s.mode === 'batch' ? 4 : 3} 个数一起算均值和方差`
      },
      {
        sec: 'D 合练', title: '衰减开到多大',
        why: ['正则化的强度本身是超参数。', '太弱照样过拟合，太强又学不动。', '日常：管得太松和管得太严都不好｜工业现场：滤波太弱有噪声，太强丢细节'],
        q: '在真实训练里，权重衰减的强度怎么影响两条曲线？',
        body: '第 6 章那个偏大的网络和 30 个噪声点，现场训练。每步先把权重乘 \\(1-\\eta\\lambda\\) 再走梯度步。切换 \\(\\lambda\\)：为 0 时训练损失很低、验证损失回升；适中时验证损失停在低处；过大时两条都偏高。哪个值最好要用验证集挑。',
        bodyS: '给学生的约束从"没有"加到"很严"：放任会背题，适度最好，太严连会的题都不敢答。',
        one: '正则化强度要用验证集来选。', next: '下一章：专门为图像设计的层，卷积。',
        mis: '正则化不会降低训练损失，它的目的是缩小训练和新数据之间的差距。',
        ex: { q: '\\(w=2,\\ \\eta=0.1,\\ \\lambda=0.5\\)，数据梯度为 1。更新后的 \\(w\\)？', s: ['衰减：\\(2\\times(1-0.05)=1.9\\)', '再减 \\(0.1\\times1\\)'], a: '1.8' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'wd', label: 'λ', opts: [[0, '0'], [.005, '0.005'], [.02, '0.02']], val: 0 }],
        init(s) { s.runs = {}; },
        draw(g, s) {
          const R = s.runs[s.wd] || (s.runs[s.wd] = { m: net(32, 3), t: 0, tr: [[0, loss(net(32, 3), SMALL)]], va: [[0, loss(net(32, 3), VAL)]] });
          for (let i = 0; i < 12 && R.t < 1500; i++) { step(R.m, SMALL, .2, s.wd); R.t++; if (R.t % 15 === 0) { R.tr.push([R.t, loss(R.m, SMALL)]); R.va.push([R.t, loss(R.m, VAL)]); } }
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [0, 1500], yr: [0, .8], xl: '步数', yl: '损失', xt: [0, 500, 1000, 1500], yt: [0, .2, .4, .6, .8] });
          P.path(R.tr.map(([u, v]) => [u, Math.min(v, .8)]), { c: 'blue', w: 2.5 }); P.path(R.va.map(([u, v]) => [u, Math.min(v, .8)]), { c: 'red', w: 2.5 });
          g.text(5, 9.7, '蓝：训练', { c: 'blue', bold: 1 }); g.text(10, 9.7, '红：验证', { c: 'red', bold: 1 });
        },
        info: s => { const R = s.runs && s.runs[s.wd]; return R ? `第 ${R.t} 步：训练 ${fmt(loss(R.m, SMALL), 2)}，验证 <b>${fmt(loss(R.m, VAL), 2)}</b>` : ''; }
      }
    ],
    quiz: [
      { q: '下面哪项在测试（推理）时应当关闭？', o: ['dropout 的随机丢弃', '网络里的 ReLU', '全连接层的偏置', 'softmax 输出层'], a: 0, e: '测试时全部单元参与。其余三项训练和测试做法相同。' },
      { q: '\\(p=0.2\\) 的 inverted dropout，训练时保留下来的值要乘？', o: ['0.2', '0.8', '1.25', '5'], a: 2, e: '除以保留概率 0.8，即乘 1.25。' },
      { q: '权重衰减系数设得过大，最可能出现？', o: ['损失立刻变成负数不能继续', '训练误差低而验证误差高', '训练和验证误差都偏高', '网络参数个数跟着减少'], a: 2, e: '权重被压得太小，模型欠拟合。' },
      { q: '批归一化里 \\(\\gamma\\) 和 \\(\\beta\\) 的作用是？', o: ['记录训练时用过的批量大小', '让网络能学回需要的尺度和位置', '决定每一步丢弃多少个单元', '防止归一化时的分母变成零'], a: 1, e: '防止除零的是 \\(\\varepsilon\\)。' },
      { q: '层归一化的均值在哪些数上求？', o: ['同一批里所有样本的同一单元', '同一样本在这一层的各个单元', '整个训练集的所有样本', '相邻两步的梯度'], a: 1, e: '按行算，和批里别的样本无关。' },
      { q: '集成中几个模型的错误高度相关时，表决的收益？', o: ['明显变小', '明显变大', '和独立时一样', '一定变成负数'], a: 0, e: '大家一起错时投票纠正不了。' }
    ],
    drills: [
      { q: '一批某单元的值为 \\((0,2,4,6)\\)，\\(\\gamma=3,\\ \\beta=2\\)，忽略 \\(\\varepsilon\\)，\\(\\sqrt5\\approx2.236\\)。求批归一化的输出。', en: 'A batch has values (0, 2, 4, 6) for one unit, with gamma = 3 and beta = 2. Ignoring epsilon, compute the batch normalization output.', s: ['\\(\\mu=3\\)，\\(\\sigma^2=(9+1+1+9)/4=5\\)', '\\(\\hat x\\approx(-1.342,-0.447,0.447,1.342)\\)', '\\(3\\hat x+2\\)'], a: '约 \\((-2.02,\\ 0.66,\\ 3.34,\\ 6.02)\\)' },
      { q: '某层输出 \\((5,10,15)\\)，\\(p=0.4\\)，本次掩码丢掉第 2 个。写出 inverted dropout 训练时和测试时的输出。', en: 'A layer outputs (5, 10, 15) and dropout with p = 0.4 drops the second unit. Give the output during training (inverted dropout) and during testing.', s: ['训练：保留值除以 0.6', '测试：原样'], a: '训练约 \\((8.33,0,25)\\)；测试 \\((5,10,15)\\)' },
      { q: '3 个独立分类器错误率各为 0.1，多数表决的错误率？', en: 'Three independent classifiers each have error rate 0.1. What is the error rate of the majority vote?', s: ['两错一对：\\(3\\times0.01\\times0.9=0.027\\)', '三个都错：0.001'], a: '0.028' }
    ],
    summary: [
      { t: '权重衰减', d: '限制权重大小', f: 'E+\\frac{\\lambda}{2}\\sum w^2' },
      { t: '数据增广', d: '变换不改类别', f: '(x,y)\\to(T x,\\ y)' },
      { t: '集成', d: '独立错误互相纠正', f: '3p^2(1-p)+p^3' },
      { t: 'dropout', d: '训练丢弃并放大', f: 'h\\cdot m/(1-p)' },
      { t: '批归一化', d: '批内标准化再缩放', f: 'y=\\gamma\\hat x+\\beta' },
      { t: '层归一化', d: '样本内标准化', f: '\\mu=\\tfrac1D\\sum_j x_j' }
    ],
    read: [
      { b: 'goodfellow', s: '第 7 章', t: '读正则化：权重惩罚、增广、集成、dropout' },
      { b: 'd2l', s: '第 4.6 节', t: '看 dropout 的实现' }
    ]
  });
})();
