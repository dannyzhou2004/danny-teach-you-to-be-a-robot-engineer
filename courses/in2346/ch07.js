/* IN2346 第 7 章：损失、激活、初始化 */
(function () {
  const { fmt, clamp, range, rng, sigmoid } = LA, L = LIB_in2346, n2 = L.n;
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };

  /* 测距传感器：同一距离读 8 次，最后一个可能是野值 */
  const READS = [2.0, 2.1, 1.9, 2.05, 1.95, 2.0, 2.1];
  const best = out => { const a = [...READS, out].sort((x, y) => x - y); return { mean: a.reduce((s, v) => s + v, 0) / a.length, med: (a[3] + a[4]) / 2 }; };

  /* 三类打分，第一类正确 */
  const hinge = s => s.slice(1).map(v => Math.max(0, v - s[0] + 1));
  const ceOf = s => { const m = Math.max(...s), e = s.map(v => Math.exp(v - m)); return -Math.log(e[0] / e.reduce((a, b) => a + b, 0)); };

  const dsig = z => sigmoid(z) * (1 - sigmoid(z));
  const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
  const gelu = z => z * .5 * (1 + erf(z / Math.SQRT2));
  const ACT = {
    relu: { f: z => Math.max(0, z), d: z => z > 0 ? 1 : 0, c: 'blue' },
    leaky: { f: z => z > 0 ? z : .1 * z, d: z => z > 0 ? 1 : .1, c: 'orange' },
    gelu: { f: gelu, d: z => (gelu(z + 1e-4) - gelu(z - 1e-4)) / 2e-4, c: 'green' }
  };

  /* 死 ReLU：一个单元看 40 个输入 */
  const XS = (() => { const r = rng(12); return range(40, () => r.n(0, 1)); })();

  /* 对称性：2 输入、3 隐藏、1 输出的 tanh 小网络，现场训练 */
  const TOY = (() => { const r = rng(4); return range(40, () => { const x = r() * 2 - 1, y = r() * 2 - 1; return [x, y, x * y > 0 ? 1 : 0]; }); })();
  const symInit = same => { const r = rng(2); return { w: range(3, () => same ? [.5, .5, .5] : [r.n(0, 1), r.n(0, 1), r.n(0, 1)]), v: range(3, () => same ? .5 : r.n(0, 1)), b: 0, t: 0 }; };
  const symStep = (m, lr) => {
    const gw = m.w.map(() => [0, 0, 0]), gv = [0, 0, 0]; let gb = 0;
    TOY.forEach(p => { const h = m.w.map(w => Math.tanh(w[0] * p[0] + w[1] * p[1] + w[2])), q = sigmoid(m.v.reduce((s, v, i) => s + v * h[i], m.b)), d = (q - p[2]) / TOY.length; gb += d; h.forEach((hi, i) => { gv[i] += d * hi; const dh = d * m.v[i] * (1 - hi * hi); gw[i][0] += dh * p[0]; gw[i][1] += dh * p[1]; gw[i][2] += dh; }); });
    m.b -= lr * gb; m.v = m.v.map((v, i) => v - lr * gv[i]); m.w = m.w.map((w, i) => w.map((x, j) => x - lr * gw[i][j])); m.t++;
  };

  /* 深层网络的前向：每层 100 个单元、100 个样本，记下每层输出 */
  const N = 100, cache = {};
  const deep = (act, mode) => {
    const key = act + mode;
    if (cache[key]) return cache[key];
    const r = rng(9), f = act === 'tanh' ? Math.tanh : ACT.relu.f;
    const std = mode === 'small' ? .01 : mode === 'big' ? 1 : mode === 'xavier' ? Math.sqrt(1 / N) : Math.sqrt(2 / N);
    let X = range(100, () => range(N, () => r.n(0, 1)));
    const layers = [];
    for (let k = 0; k < 10; k++) {
      const W = range(N, () => range(N, () => r.n(0, std)));
      X = X.map(x => W.map(w => { let z = 0; for (let j = 0; j < N; j++) z += w[j] * x[j]; return f(z); }));
      const all = X.flat(), m = all.reduce((a, b) => a + b, 0) / all.length;
      layers.push({ all, std: Math.sqrt(all.reduce((a, v) => a + (v - m) ** 2, 0) / all.length), rms: Math.sqrt(all.reduce((a, v) => a + v * v, 0) / all.length) });
    }
    return (cache[key] = layers);
  };
  /* 一层输出的小直方图，范围 [-1, 1] */
  const mini = (g, x, y, w, h, all, c) => {
    const bins = range(21, () => 0);
    all.forEach(v => { bins[clamp(Math.floor((v + 1) / 2 * 21), 0, 20)]++; });
    const top = Math.max(...bins);
    bins.forEach((n, k) => { if (n) g.rect(x + k * w / 21, y, w / 21 * .9, n / top * h, { fill: c, fa: .85, c: null, r: 0 }); });
    g.line(x, y, x + w, y, { c: 'mut' });
  };
  const sci = v => v === 0 ? '0' : v >= .01 && v < 1000 ? fmt(v, 2) : v.toExponential(1).replace('-', '−');

  RCI.chapter(7, {
    title: '损失、激活、初始化', en: 'Losses, Activations and Initialization',
    intro: {
      need: '第 4 章的梯度和第 6 章的训练曲线。方差（数值偏离均值的平方的平均）用到时现讲。学完本章，机器人的网络能从第一步起就正常传递信号。',
      goals: ['按任务选回归和分类损失', '手算一个 hinge 损失', '说出各激活函数的梯度特点', '解释为什么权重不能全相同', '从方差推出 Xavier 和 Kaiming 初始化']
    },
    steps: [
      {
        sec: 'A 损失', title: '一个读数离了谱',
        g: { q: '测距传感器读了 8 次同一距离，有一次错得很远。分别用平方误差和绝对值误差拟合一个常数，哪个估计被带偏得多？', o: ['平方误差的那个估计', '绝对值误差的那个估计', '两个估计偏得一样多'], a: 0, why: '让平方误差最小的是平均数，每个读数都按大小拉它；让绝对误差最小的是中位数，野值只算"在右边的一个"。' },
        why: ['机器人的传感器偶尔会给出野值。', '损失函数决定模型有多在意这种点。', '日常：评委打分常去掉最高分和最低分｜工业现场：超声测距受反射干扰时跳大数'],
        q: '回归用平方误差还是绝对值误差？',
        body: '<b>L2 损失</b>（均方误差）\\(\\frac1N\\sum(\\hat y-y)^2\\)，<b>L1 损失</b>（平均绝对误差）\\(\\frac1N\\sum|\\hat y-y|\\)。\\(\\hat y\\) 是预测值。要用一个常数解释 8 个读数时，L2 的最优解是<b>平均数</b>，L1 的最优解是<b>中位数</b>（排序后中间的数）。拖动野值，看两条竖线。',
        bodyS: '房间里进来一位首富：大家的"平均财富"立刻暴涨，"排在中间那个人的财富"几乎没变。两种损失就是这两种总结办法。',
        one: 'L2 对野值敏感，L1 更稳健。', next: '分类问题里，除了交叉熵还有别的损失吗？',
        ex: { q: '读数 1、2、9。L2 和 L1 下的最优常数？', s: ['平均数 \\((1+2+9)/3\\)', '中位数是中间的 2'], a: '4 和 2' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'out', label: '第 8 个读数', min: 2, max: 10, step: .5, val: 8 }],
        draw(g, s) {
          const b = best(s.out), P = L.plot(g, { x: 1.4, y: 3, w: 12, h: 5, xr: [1.5, 10.5], yr: [0, 1], xt: [2, 4, 6, 8, 10], xl: '距离（米）' });
          READS.forEach((v, i) => P.dot(v, .12 + i * .1, { r: 5, c: 'ink' })); P.dot(s.out, .85, { r: 7, c: 'red', ring: 'white', w: 1.5 });
          if (s.locked) { g.text(8, 6, '？', { fs: 42, bold: 1 }); return; }
          P.line(b.mean, 0, b.mean, 1, { c: 'blue', w: 3 }); P.line(b.med, 0, b.med, 1, { c: 'green', w: 3, dash: [6, 4] });
          g.text(4, 9, `L2：平均数 ${fmt(b.mean, 2)}`, { c: 'blue', bold: 1 }); g.text(10.5, 9, `L1：中位数 ${fmt(b.med, 2)}`, { c: 'green', bold: 1 });
        },
        info: s => s.locked ? '' : `平均数 <b>${fmt(best(s.out).mean, 2)}</b>，中位数 ${fmt(best(s.out).med, 2)}`
      },
      {
        sec: 'A 损失', title: '只要领先够多',
        why: ['分类时未必需要概率，只要对的类领先。', 'hinge 损失直接按"领先多少"计分，考试常让手算。', '日常：拔河只要拉过线就赢，拉多远不另加分｜工业现场：判定带安全裕量，超过裕量就放行'],
        q: 'hinge 损失怎么算？',
        body: '<b>多类 hinge 损失</b>（合页损失）要求正确类分数 \\(s_y\\) 比每个错误类至少高出<b>间隔</b> 1：\\[E=\\sum_{j\\ne y}\\max(0,\\ s_j-s_y+1)\\]没达到的类按差多少罚，达到的罚 0。下图第一类是正确类。拖动三个分数。<br>PyTorch 的 <code>nn.MultiMarginLoss</code> 多做一步：把总和除以类别数。',
        bodyS: '及格线式的要求：冠军必须甩开每个对手至少 1 分。甩开够了就不扣分，没甩开的对手，差多少扣多少。',
        one: 'hinge：错误类未落后足够间隔时才罚。', next: '它和交叉熵在行为上差在哪？',
        note: 'MultiMarginLoss 的公式对照过 PyTorch 官方文档（默认间隔 1，除以类别数），本课没有运行。',
        ex: { q: '分数 \\((2,\\ 3,\\ 0)\\)，第一类正确。hinge 损失？', s: ['对第二类：\\(\\max(0,3-2+1)=2\\)', '对第三类：\\(\\max(0,0-2+1)=0\\)'], a: '2' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 's0', label: '正确类分数', min: -2, max: 6, step: .5, val: 2 }, { k: 's1', label: '错误类 1', min: -2, max: 6, step: .5, val: 3 }, { k: 's2', label: '错误类 2', min: -2, max: 6, step: .5, val: 0 }],
        draw(g, s) {
          const v = [s.s0, s.s1, s.s2], h = hinge(v), X = x => 3.4 + (x + 2) * 1.2;
          g.rect(X(s.s0 - 1), 1.6, 1.2, 7.6, { fill: 'gold', fa: .18, c: null, r: 0 });
          g.line(X(s.s0), 1.6, X(s.s0), 9.2, { c: 'gold', w: 2.5 });
          ['正确类', '错误 1', '错误 2'].forEach((n, i) => { const y = 7.8 - i * 2.6; g.text(1.2, y, n, { bold: 1 }); g.line(X(-2), y, X(6), y, { c: 'line' }); g.dot(X(v[i]), y, { r: 9, c: i === 0 ? 'gold' : h[i - 1] > 0 ? 'red' : 'green', ring: 'white', w: 1.5 }); if (i) g.text(13, y, `罚 ${n2(h[i - 1], 1)}`, { bold: 1, c: h[i - 1] > 0 ? 'red' : 'green' }); });
          g.text(X(s.s0 - .5), .9, '间隔 1', { fs: 12, c: 'mut' });
        },
        info: s => `E = <b>${n2(hinge([s.s0, s.s1, s.s2]).reduce((a, b) => a + b, 0), 1)}</b>`
      },
      {
        sec: 'A 损失', title: '两种分类损失',
        why: ['两种损失对"已经分对"的样本态度不同。', '这决定了训练后期梯度还有没有。', '日常：一种考法及格就行，一种永远追求更高分｜工业现场：需要置信度时要能输出概率的那种'],
        q: 'hinge 和交叉熵该选哪个？',
        body: '横轴是正确类领先另一类的分数 \\(m\\)（只看两类）。hinge 是 \\(\\max(0,1-m)\\)：领先超过 1 就严格为 0，梯度消失，这个样本不再推动参数。交叉熵是 \\(\\ln(1+e^{-m})\\)：永远大于 0，一直鼓励拉开差距。需要概率时用交叉熵，深度网络分类大多默认用它。',
        bodyS: '一个教练说"达标就停"，另一个说"还能更好"。想知道把握有多大，听第二个的打分更有用。',
        one: 'hinge 达标归零，交叉熵永不归零。', next: '损失定了，隐藏层的激活函数怎么挑？',
        ex: { q: '领先分数 \\(m=3\\)。两种损失各是多少？（\\(e^{-3}\\approx0.05\\)）', s: ['hinge：\\(\\max(0,1-3)=0\\)', '交叉熵：\\(\\ln1.05\\approx0.049\\)'], a: '0 和约 0.05' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'm', label: '领先分数 m', min: -3, max: 5, step: .5, val: 2 }],
        draw(g, s) {
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [-3, 5], yr: [0, 4], xl: '领先分数', yl: '损失', xt: [-2, 0, 1, 2, 4], yt: [0, 1, 2, 3, 4] });
          const h = m => Math.max(0, 1 - m), c = m => Math.log(1 + Math.exp(-m));
          P.fn(h, { c: 'orange', w: 3 }, 320); P.fn(c, { c: 'blue', w: 3 });
          P.dot(s.m, h(s.m), { r: 7, c: 'orange', ring: 'white', w: 1.5 }); P.dot(s.m, c(s.m), { r: 7, c: 'blue', ring: 'white', w: 1.5 });
          g.text(9, 8.6, '橙：hinge', { c: 'orange', bold: 1 }); g.text(9, 7.5, '蓝：交叉熵', { c: 'blue', bold: 1 });
        },
        info: s => `m = ${n2(s.m, 1)}：hinge ${fmt(Math.max(0, 1 - s.m), 2)}，交叉熵 <b>${fmt(Math.log(1 + Math.exp(-s.m)), 3)}</b>`
      },
      {
        sec: 'B 激活', title: 'sigmoid 叠很多层',
        g: { q: '10 层 sigmoid 串起来，只看激活函数导数的连乘，梯度最多剩下原来的多少？', o: ['约百万分之一', '约四分之一', '约两倍半'], a: 0, why: 'sigmoid 的导数最大只有 0.25，0.25 的 10 次方约为百万分之一。' },
        why: ['反向传播要一层层连乘局部导数。', '连乘的结果决定前面的层收到多少信号。', '日常：存款利息一年年连乘｜工业现场：多级放大器的增益相乘'],
        q: 'sigmoid 放在深层网络里有什么问题？',
        body: 'sigmoid \\(\\sigma(z)=\\frac{1}{1+e^{-z}}\\) 把数压到 0 和 1 之间。它的导数 \\(\\sigma(1-\\sigma)\\) 在 \\(z=0\\) 处最大，只有 0.25；\\(|z|\\) 大时接近 0，叫<b>饱和</b>。层层相乘，靠近输入的层梯度极小，这叫<b>梯度消失</b>。拖动层数看上界。连乘里还有权重，这里只看激活这一项。',
        bodyS: '每过一道关卡，消息的音量最多只剩四分之一。过上十道，最前面的人几乎什么也听不见，自然不知道该改什么。',
        one: 'sigmoid 导数至多 0.25，层多则梯度消失。', next: '换一个以 0 为中心的 S 形函数会好吗？',
        ex: { q: '\\(z=0\\) 时 sigmoid 的导数？3 层连乘呢？', s: ['\\(0.5\\times0.5=0.25\\)', '\\(0.25^3\\)'], a: '0.25 和约 0.016' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '层数', min: 1, max: 10, step: 1, val: 1 }],
        draw(g, s) {
          const P = L.plot(g, { x: 1.2, y: 2, w: 5.8, h: 6.4, xr: [-6, 6], yr: [0, 1], xt: [-4, 0, 4], yt: [0, .25, .5, 1], title: 'σ 和它的导数' });
          P.fn(sigmoid, { c: 'blue', w: 3 }); P.fn(dsig, { c: 'red', w: 3 });
          if (s.locked) { g.text(10.8, 5.2, '？', { fs: 42, bold: 1 }); return; }
          g.text(10.8, 8.8, `${s.n} 层连乘的上界`, { bold: 1 });
          g.rect(9.8, 2, 2, 6, { c: 'line', fill: 'panel', r: 4 });
          g.rect(9.8, 2, 2, Math.max(.05, 6 * Math.pow(.25, s.n)), { fill: 'red', fa: .8, c: null, r: 2 });
          g.text(10.8, 1.2, sci(Math.pow(.25, s.n)), { bold: 1, fs: 17 });
        },
        info: s => s.locked ? '' : `0.25^${s.n} = <b>${sci(Math.pow(.25, s.n))}</b>`
      },
      {
        sec: 'B 激活', title: '让输出以零为中心',
        why: ['sigmoid 的输出全是正数。', '下一层收到的输入全正时，同一个单元各权重的梯度只能同号。', '日常：只能往前或只能往后推，调方向就得走之字｜工业现场：传感信号常先减去零点偏置'],
        q: 'tanh 比 sigmoid 好在哪？',
        body: '<b>tanh</b> 把数压到 −1 和 1 之间，输出<b>以 0 为中心</b>，导数 \\(1-\\tanh^2z\\) 最大为 1。sigmoid 输出恒正：权重梯度等于"上游梯度 × 输入"，输入全正时，一个单元的各权重只能一起增或一起减，路线走之字。tanh 缓解了这一点，但两端照样饱和。',
        bodyS: '一个只会说"多一点"的助手和一个能说"多一点/少一点"的助手：后者调起来更灵活。可两人在极端情况下都会沉默。',
        one: 'tanh 零中心、导数峰值为 1，但仍会饱和。', next: '有没有不饱和的选择？',
        ex: { q: '输入 \\(x=(0.2,0.9)\\) 全正，上游梯度为负。两个权重的梯度符号？', s: ['权重梯度 = 上游 × 输入', '负 × 正'], a: '都为负，只能一起增大' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'z', label: '输入 z', min: -5, max: 5, step: .5, val: 0 }],
        draw(g, s) {
          const P = L.plot(g, { x: 1.4, y: 1.4, w: 12, h: 7.4, xr: [-5, 5], yr: [-1.2, 1.2], xt: [-4, -2, 2, 4], yt: [-1, 0, 1] });
          P.line(-5, 0, 5, 0, { c: 'line' });
          P.fn(sigmoid, { c: 'orange', w: 3 }); P.fn(Math.tanh, { c: 'blue', w: 3 });
          P.dot(s.z, sigmoid(s.z), { r: 8, c: 'orange', ring: 'white', w: 1.5 }); P.dot(s.z, Math.tanh(s.z), { r: 8, c: 'blue', ring: 'white', w: 1.5 });
          g.text(4, 8.6, '蓝：tanh', { c: 'blue', bold: 1 }); g.text(4, 7.5, '橙：sigmoid', { c: 'orange', bold: 1 });
        },
        info: s => `导数：sigmoid ${fmt(dsig(s.z), 3)}，tanh <b>${fmt(1 - Math.tanh(s.z) ** 2, 3)}</b>`
      },
      {
        sec: 'B 激活', title: '再也醒不来的单元',
        why: ['ReLU 正半轴导数恒为 1，算得也快。', '可它负半轴导数是 0，单元可能永远关着。', '日常：灯的开关卡在关的位置｜工业现场：传感器零点漂得太低，读数一直是下限'],
        q: '什么是"死掉"的 ReLU？',
        body: '单元输出 \\(a=\\mathrm{ReLU}(wx+b)\\)。如果对<b>所有</b>训练样本 \\(wx+b&lt;0\\)，输出全是 0，梯度也全是 0，参数再也不更新，这个单元就<b>死</b>了。常见起因是某一步更新太大，把偏置推得很负。拖动偏置，看 40 个输入里还有几个点能让它开着。',
        bodyS: '一个员工对任何事都没反应，也就收不到任何反馈，从此没法改进。',
        one: '对全部样本都输出 0 的 ReLU 学不动了。', next: '给负半轴留一点坡度呢？',
        ex: { q: '\\(w=1,\\ b=-5\\)，输入都在 −2 到 2 之间。梯度是多少？', s: ['\\(z=x-5\\le-3&lt;0\\)', 'ReLU 导数为 0'], a: '全部为 0，单元不再更新' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'b', label: '偏置 b（w = 1）', min: -4, max: 2, step: .5, val: 0 }],
        draw(g, s) {
          const P = L.plot(g, { x: 1.4, y: 2.4, w: 12, h: 6.4, xr: [-3, 3], yr: [0, 5], xl: '输入 x', yl: '输出 a', xt: [-2, 0, 2], yt: [0, 2, 4] });
          P.fn(x => Math.max(0, x + s.b), { c: 'blue', w: 3 }, 300);
          XS.forEach(x => g.dot(P.X(clamp(x, -3, 3)), 1.4, { r: 5, c: x + s.b > 0 ? 'green' : 'red' }));
          g.text(7.4, .4, '绿：有梯度；红：梯度为 0', { c: 'mut', fs: 13 });
        },
        info: s => { const n = XS.filter(x => x + s.b > 0).length; return `40 个输入里有 <b>${n}</b> 个能传梯度${n ? '' : '：这个单元死了'}`; }
      },
      {
        sec: 'B 激活', title: '留一点坡度',
        why: ['让负半轴也能传回一点梯度。', 'Leaky ReLU 和 GELU 是常见的改法。', '日常：水龙头关到最小仍留一丝水流｜工业现场：阀门保留最小开度以免卡死'],
        q: 'Leaky ReLU 和 GELU 是什么？',
        body: '<b>Leaky ReLU</b>：负半轴用一个小斜率 \\(\\alpha\\)，\\(\\max(\\alpha z,z)\\)。PyTorch 默认 0.01，图上画 0.1 便于看清。<b>GELU</b>：\\(z\\cdot\\Phi(z)\\)，\\(\\Phi(z)\\) 是标准正态变量（均值 0、标准差 1、按钟形曲线分布的随机数）小于 \\(z\\) 的概率；它是光滑版的 ReLU，常见于 Transformer（第 13 章）。<br><code>nn.ReLU()　nn.LeakyReLU(0.01)　nn.GELU()</code>',
        bodyS: '原来的闸门要么全开要么全关；改良版关门时留条缝，或者把开关做成平滑的旋钮。',
        one: '改良版 ReLU 让负半轴仍能传梯度。', next: '激活挑好了，权重一开始该设成多少？',
        note: '默认斜率和公式对照过 PyTorch 官方文档，本课没有运行这段代码。哪种激活更好要看任务，通常先用 ReLU。',
        ex: { q: '\\(\\alpha=0.01\\)，\\(z=-3\\)。输出和导数？', s: ['\\(0.01\\times(-3)\\)', '负半轴斜率即 \\(\\alpha\\)'], a: '−0.03 和 0.01' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'act', label: '激活', opts: [['relu', 'ReLU'], ['leaky', 'Leaky'], ['gelu', 'GELU']], val: 'leaky' }, { k: 'z', label: '输入 z', min: -4, max: 3, step: .5, val: -2 }],
        draw(g, s) {
          const A = ACT[s.act];
          const P1 = L.plot(g, { x: 1.2, y: 1.8, w: 5.6, h: 6.6, xr: [-4, 3], yr: [-1, 3], xt: [-2, 0, 2], yt: [0, 2], title: '函数值' });
          const P2 = L.plot(g, { x: 8.4, y: 1.8, w: 5.6, h: 6.6, xr: [-4, 3], yr: [-.3, 1.2], xt: [-2, 0, 2], yt: [0, 1], title: '导数' });
          P1.fn(A.f, { c: A.c, w: 3 }, 300); P2.fn(A.d, { c: A.c, w: 3 }, 300);
          P1.dot(s.z, A.f(s.z), { r: 7, c: 'gold', ring: 'white', w: 1.5 }); P2.dot(s.z, A.d(s.z), { r: 7, c: 'gold', ring: 'white', w: 1.5 });
        },
        info: s => `输出 ${n2(ACT[s.act].f(s.z), 3)}，导数 <b>${n2(ACT[s.act].d(s.z), 3)}</b>`
      },
      {
        sec: 'C 初始化', title: '权重的起点',
        g: { q: '一层三个隐藏单元，所有权重一开始都设成同一个数。训练几百步后，三个单元会怎样？', o: ['仍然完全相同', '自己分化成不同', '只有第一个在学'], a: 0, why: '三个单元收到同样的输入、算出同样的输出，回传的梯度也一样，每一步更新都一致。' },
        why: ['权重总得有个起点。', '起点会影响各个单元最后学到什么。', '日常：三个新人从同样的笔记开始学｜工业现场：三路通道出厂时设成一套参数'],
        q: '权重能不能全部初始化成同一个值？',
        body: '同一层的单元如果起点完全相同，前向输出相同，反向梯度相同，更新后仍相同，这叫<b>对称性</b>问题。所以权重要<b>随机</b>初始化来打破对称；偏置可以设 0。下图现场训练：三组柱子是三个隐藏单元的权重。切换两种起点对比。全设成 0 更糟：本例里隐藏层权重的梯度直接是 0。',
        bodyS: '三个双胞胎受同样的教育、拿同样的反馈，长大后还是一个样。想要分工，出发时就得不一样。',
        one: '随机初始化用来打破单元间的对称。', next: '随机数取多大合适？',
        ex: { q: '一层 100 个单元权重全相同，这层等效于几个单元？', s: ['100 个单元输出永远一样'], a: '1 个' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'same', label: '起点', opts: [[1, '全相同'], [0, '随机']], val: 1 }],
        init(s) { s.runs = {}; },
        draw(g, s) {
          const m = s.runs[s.same] || (s.runs[s.same] = symInit(s.same));
          if (!s.locked) for (let i = 0; i < 3 && m.t < 400; i++) symStep(m, .8);
          m.w.forEach((w, i) => {
            const x0 = 1.6 + i * 4.4;
            g.text(x0 + 1.4, 9.4, `单元 ${i + 1}`, { bold: 1 }); g.line(x0 - .2, 5, x0 + 3.2, 5, { c: 'mut' });
            w.forEach((v, j) => { const h = clamp(v, -4, 4) * .9; g.rect(x0 + j * 1.05, h >= 0 ? 5 : 5 + h, .8, Math.max(.04, Math.abs(h)), { fill: ['blue', 'orange', 'purple'][j], fa: .85, c: null, r: 2 }); g.text(x0 + j * 1.05 + .4, .8, n2(v, 1), { fs: 12, bg: false }); });
          });
        },
        info: s => { if (s.locked) return ''; const m = s.runs && s.runs[s.same]; return m ? `第 ${m.t} 步；蓝、橙、紫是两个输入权重和偏置` : ''; }
      },
      {
        sec: 'C 初始化', title: '太小或太大',
        why: ['随机数的幅度决定信号逐层是变弱还是变强。', '层数一多，一点偏差就被连乘放大。', '日常：复印件再复印，越来越淡或越来越糊｜工业现场：多级放大器增益设错，不是没信号就是顶到限幅'],
        q: '权重幅度不合适，各层输出变成什么样？',
        body: '一个 10 层、每层 100 个单元的 tanh 网络，输入是随机数。图上是第 1、4、7、10 层输出的分布（现场计算）。标准差 0.01：信号一层层缩向 0，梯度也跟着消失。标准差 1：输出几乎只剩 −1 和 1（饱和），单个单元的导数几乎为 0；但大权重逐层连乘盖过了它，回传的梯度反而逐层剧烈放大（梯度爆炸），训练同样做不好。切换看各层输出。',
        bodyS: '传话时每个人都压低嗓门，最后听不见；每个人都扯着嗓子喊，最后只剩刺耳的噪声。要恰好保持原来的音量。',
        one: '权重过小信号消失，过大则饱和且梯度爆炸。', next: '"恰好"的幅度能算出来吗？',
        ex: { q: '若每层把标准差缩为原来的 0.1 倍，6 层后剩多少？', s: ['\\(0.1^6\\)'], a: '百万分之一' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'mode', label: '权重标准差', opts: [['small', '0.01'], ['xavier', '0.1'], ['big', '1']], val: 'small' }],
        draw(g, s) {
          const H = deep('tanh', s.mode);
          [0, 3, 6, 9].forEach((k, i) => { const x = 1 + (i % 2) * 6.8, y = i < 2 ? 5.8 : 1.2; g.text(x + 2.8, y + 3.5, `第 ${k + 1} 层`, { bold: 1 }); mini(g, x, y, 5.6, 2.8, H[k].all, 'blue'); g.text(x, y - .5, '−1', { fs: 12, c: 'mut', bg: false }); g.text(x + 5.6, y - .5, '1', { fs: 12, c: 'mut', bg: false }); });
        },
        info: s => { const H = deep('tanh', s.mode); return `标准差：第 1 层 ${sci(H[0].std)}，第 10 层 <b>${sci(H[9].std)}</b>`; }
      },
      {
        sec: 'C 初始化', title: '从方差推出尺度',
        why: ['要让每层输出的波动幅度大致保持不变。', '一行推导就能得到常用公式，考试常问。', '日常：很多人一起出力，每人要按人数分摊｜工业现场：多路信号求和前按路数做归一'],
        q: 'Xavier 初始化的标准差是怎么来的？',
        body: '<b>方差</b> \\(\\mathrm{Var}\\) 是偏离均值的平方的平均。\\(z=\\sum_{i=1}^{n}w_ix_i\\)，若各项独立、均值为 0，则\\[\\mathrm{Var}(z)=n\\,\\mathrm{Var}(w)\\,\\mathrm{Var}(x)\\]要让 \\(\\mathrm{Var}(z)=\\mathrm{Var}(x)\\)，就取 \\(\\mathrm{Var}(w)=1/n\\)，\\(n\\) 是输入个数（fan-in）。这是 <b>Xavier 初始化</b>（原式兼顾反向，用 \\(2/(n_{in}+n_{out})\\)）。图上是线性近似的理论值；tanh 实际会慢慢缩小（上一步选 0.1：第 1 层约 0.63，第 10 层约 0.23），但比 0.01 好得多。',
        bodyS: '一百个人同时往一个桶里随机加减水，桶里水位的波动随人数增大。想让波动不变，每人下手就得按人数收着点。',
        one: '取 Var(w)=1/n，线性近似下信号幅度逐层保持。', next: '激活换成 ReLU，这个结论还成立吗？',
        note: '推导假设激活函数在 0 附近近似线性（tanh 满足）。',
        ex: { q: '一层有 256 个输入。Xavier（只看 fan-in）的权重标准差？', s: ['\\(\\mathrm{Var}(w)=1/256\\)', '开平方'], a: '1/16 = 0.0625' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'n', label: '输入个数 n', opts: [[25, '25'], [100, '100'], [400, '400']], val: 100 }, { k: 'f', label: 'n·Var(w)', min: .25, max: 4, step: .25, val: 1 }],
        draw(g, s) {
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [0, 10], yr: [-4, 4], xl: '层', yl: '方差（10 的几次方）', xt: [0, 2, 4, 6, 8, 10], yt: [-4, -2, 0, 2, 4] });
          P.line(0, 0, 10, 0, { c: 'green', dash: [5, 4] });
          P.path(range(11, k => [k, k * Math.log10(s.f)]), { c: 'blue', w: 3 });
          g.text(8, 9.6, `每层方差乘 ${n2(s.f, 2)}`, { bold: 1 });
        },
        info: s => `Var(w) = ${n2(s.f, 2)}/${s.n}，标准差 <b>${fmt(Math.sqrt(s.f / s.n), 3)}</b>；理论上 10 层后方差变 ${sci(Math.pow(s.f, 10))} 倍`
      },
      {
        sec: 'C 初始化', title: '换成 ReLU 以后',
        g: { q: 'ReLU 网络按 Var(w)=1/n 初始化。信号每过一层大约怎样变？', o: ['平方平均缩小一半', '平方平均保持不变', '平方平均放大一倍'], a: 0, why: 'ReLU 把一半的值变成 0，对称分布下输出的平方平均只剩一半。' },
        why: ['ReLU 改变了信号的统计特性。', '上一步的推导要跟着改一处。', '日常：换了配方要重新称量｜工业现场：换传感器后要重新定增益'],
        q: '用 ReLU 时，权重的方差该取多少？',
        body: 'ReLU 把负的一半清零。\\(z\\) 关于 0 对称时\\[\\mathbb E\\big[\\mathrm{ReLU}(z)^2\\big]=\\tfrac12\\,\\mathrm{Var}(z)\\]（\\(\\mathbb E\\) 表示取平均。）ReLU 的输出 \\(x\\) 均值不为 0，上一步的式子要写成 \\(\\mathrm{Var}(z)=n\\,\\mathrm{Var}(w)\\,\\mathbb E[x^2]\\)，其中 \\(\\mathbb E[x^2]\\) 是上一层 \\(\\mathrm{Var}(z)\\) 的一半。所以取 \\(\\mathrm{Var}(w)=2/n\\)，叫 <b>Kaiming（He）初始化</b>。图为 10 层 ReLU 网络各层输出的均方根（平方平均再开方），现场计算。<br><code>nn.init.kaiming_normal_(layer.weight, nonlinearity="relu")</code>',
        bodyS: '每过一层，有一半的信号被拦下。要让总音量不掉，剩下的就得放大一些，放大的倍数正好把丢掉的一半补回来。',
        one: 'ReLU 用 Var(w)=2/n。', next: '下一章：训练中怎样让各层分布一直稳住，以及怎样对付过拟合。',
        note: '函数名和参数对照过 PyTorch 官方文档，本课没有运行这段代码。',
        ex: { q: '200 个输入的 ReLU 层，Kaiming 标准差？', s: ['\\(\\mathrm{Var}(w)=2/200=0.01\\)', '开平方'], a: '0.1' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'mode', label: '初始化', opts: [['xavier', '1/n'], ['he', '2/n']], val: 'xavier' }],
        draw(g, s) {
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [0, 11], yr: [0, 1.6], xl: '层', yl: '输出的均方根', xt: [1, 4, 7, 10], yt: [0, .5, 1, 1.5] });
          if (s.locked) {
            g.rect(P.X(0) + .05, P.Y(0), .7, P.Y(1) - P.Y(0), { fill: 'blue', fa: .85, c: null, r: 2 }); g.text(P.X(0) + .4, P.Y(1.1), '输入 1.0', { fs: 13, bold: 1, c: 'blue' });
            range(10, k => g.text(P.X(k + 1), P.Y(.12), '？', { fs: 18, bold: 1 })); g.text(8, 7.6, 'ReLU 网络，Var(w) = 1/n', { bold: 1, fs: 17 }); return;
          }
          const H = deep('relu', s.mode);
          H.forEach((h, k) => { const x = k + 1; g.rect(P.X(x) - .35, P.Y(0), .7, Math.max(.03, P.Y(Math.min(h.rms, 1.55)) - P.Y(0)), { fill: s.mode === 'he' ? 'green' : 'orange', fa: .85, c: null, r: 2 }); });
        },
        info: s => { if (s.locked) return ''; const H = deep('relu', s.mode); return `第 1 层 ${sci(H[0].rms)}，第 10 层 <b>${sci(H[9].rms)}</b>`; }
      }
    ],
    quiz: [
      { q: '回归标签里偶尔有很离谱的错值，哪种损失受影响更小？', o: ['L2 损失', 'L1 损失', '两者相同', '交叉熵损失'], a: 1, e: 'L1 对每个误差只按一次方计，野值的拉力有限。' },
      { q: '分数 \\((5,\\ 1,\\ 4.5)\\)，第一类正确，间隔 1。多类 hinge 损失是？', o: ['0', '1.5', '0.5', '4.5'], a: 2, e: '第二类 \\(\\max(0,1-5+1)=0\\)，第三类 \\(\\max(0,4.5-5+1)=0.5\\)。' },
      { q: '下列哪个激活函数在 \\(z=-5\\) 处导数恰好为 0？', o: ['sigmoid', 'tanh', 'Leaky ReLU', 'ReLU'], a: 3, e: 'sigmoid 和 tanh 的导数很小但不是 0；Leaky ReLU 负半轴是 \\(\\alpha\\)。' },
      { q: '同一层单元用相同权重初始化的后果是？', o: ['各单元始终保持相同', '训练初期损失变为零', '梯度必然越来越大', '网络自动变得更稀疏'], a: 0, e: '输入、输出、梯度全一样，更新也一样。' },
      { q: '800 个输入、用 ReLU 的层，Kaiming 初始化的权重标准差是？', o: ['0.0025', '0.05', '0.035', '0.00125'], a: 1, e: '\\(\\sqrt{2/800}=\\sqrt{0.0025}=0.05\\)。' },
      { q: '深层 sigmoid 网络靠近输入的层学得很慢，主要原因是？', o: ['逐层导数连乘后梯度很小', '靠近输入的层参数个数为零', '学习率只作用在最后几层', '损失函数不依赖前面的层'], a: 0, e: 'sigmoid 导数至多 0.25，连乘后前层梯度极小。' }
    ],
    drills: [
      { q: '分数 \\((1,\\ 4,\\ 2)\\)，正确类是第一类。求多类 hinge 损失（间隔 1）。', en: 'The scores are (1, 4, 2) and the correct class is the first. Compute the multiclass hinge loss with margin 1.', s: ['第二类：\\(4-1+1=4\\)', '第三类：\\(2-1+1=2\\)'], a: '6' },
      { q: '证明 \\(\\sigma^{\\prime}(z)\\le 1/4\\)。', en: 'Show that the derivative of the sigmoid function is at most 1/4.', s: ['\\(\\sigma^{\\prime}=\\sigma(1-\\sigma)\\)', '令 \\(p=\\sigma\\)，\\(p(1-p)=\\tfrac14-(p-\\tfrac12)^2\\)'], a: '最大值 1/4，在 \\(p=1/2\\)（\\(z=0\\)）取到' },
      { q: '\\(z=\\sum_{i=1}^{50}w_ix_i\\)，各项独立、均值 0，\\(\\mathrm{Var}(x_i)=1\\)，\\(\\mathrm{Var}(w_i)=0.08\\)。求 \\(\\mathrm{Var}(z)\\)；要让它等于 1，\\(\\mathrm{Var}(w_i)\\) 应为多少？', en: 'z is a sum of 50 independent zero-mean terms w_i x_i with Var(x_i) = 1 and Var(w_i) = 0.08. Compute Var(z), and the variance of w_i that makes Var(z) = 1.', s: ['\\(\\mathrm{Var}(z)=50\\times0.08\\times1=4\\)', '\\(50\\,\\mathrm{Var}(w)=1\\)'], a: '4；0.02' }
    ],
    summary: [
      { t: '回归损失', d: 'L1 比 L2 抗野值', f: '|\\hat y-y|,\\ (\\hat y-y)^2' },
      { t: 'hinge', d: '领先够间隔就不罚', f: '\\sum\\max(0,s_j-s_y+1)' },
      { t: '激活', d: '饱和区导数接近 0', f: '\\sigma^{\\prime}\\le 1/4' },
      { t: '对称性', d: '权重要随机', f: 'w\\sim\\mathcal N' },
      { t: 'Xavier', d: '适合 tanh 类', f: '\\mathrm{Var}(w)=1/n' },
      { t: 'Kaiming', d: '适合 ReLU 类', f: '\\mathrm{Var}(w)=2/n' }
    ],
    read: [
      { b: 'goodfellow', s: '第 8.4 节', t: '读参数初始化策略' },
      { b: 'd2l', s: '第 4.4 节', t: '看数值稳定性和初始化的推导' }
    ]
  });
})();
