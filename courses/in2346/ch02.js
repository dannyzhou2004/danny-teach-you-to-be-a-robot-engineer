/* IN2346 第 2 章：线性模型与最大似然。夹爪用多大力 → 最小二乘 → 似然 → 高斯噪声 → sigmoid → 交叉熵 → 逻辑回归 → 感知机 */
(function () {
  const { seg, fmt, clamp, range, rng, sigmoid } = LA, L = LIB_in2346, n2 = L.n;

  /* 夹爪数据（本课自己生成的示意数据）：x = 杯子质量（百克），y = 夹紧力（牛） */
  const GRIP = (() => { const r = rng(12); return range(9, i => { const x = 1 + i * .6; return [+x.toFixed(1), +(1.5 * x + 2 + r.n(0, .7)).toFixed(1)]; }); })();
  const fitLS = D => { const n = D.length, mx = D.reduce((s, p) => s + p[0], 0) / n, my = D.reduce((s, p) => s + p[1], 0) / n; let a = 0, b = 0; D.forEach(p => { a += (p[0] - mx) * (p[1] - my); b += (p[0] - mx) ** 2; }); const w = a / b; return { w, b: my - w * mx }; };
  const sse = (D, w, b) => D.reduce((s, p) => s + (p[1] - w * p[0] - b) ** 2, 0);
  const LS = fitLS(GRIP);
  const gripPlot = g => L.plot(g, { x: 1.2, y: 1, w: 12.6, h: 8, xr: [0, 7], yr: [0, 14], xl: '质量（百克）', yl: '夹紧力（牛）', xt: [1, 2, 3, 4, 5, 6], yt: [2, 4, 6, 8, 10, 12] });

  /* 抓取成功率：10 次里成功 7 次 */
  const lik = p => Math.pow(p, 7) * Math.pow(1 - p, 3);

  /* 分类数据：x1 = 圆度得分，x2 = 高宽比得分（都已换算到 0 附近），最后一项 1 = 杯子 */
  const CLS = (() => { const r = rng(21), D = []; for (let i = 0; i < 24; i++) { const c = i % 2; D.push([+(r.n(c ? 1 : -1, .8)).toFixed(2), +(r.n(c ? .8 : -.8, .8)).toFixed(2), c]); } return D; })();
  const SEP = [[1, 2, 1], [2, 1, 1], [2.4, 2.2, 1], [1.2, .6, 1], [-1, -1, -1], [-2, 0, -1], [0, -2, -1], [-1.6, -2.2, -1]];
  const xent = (D, w) => D.reduce((s, p) => { const q = clamp(sigmoid(w[0] * p[0] + w[1] * p[1] + w[2]), 1e-9, 1 - 1e-9); return s - (p[2] ? Math.log(q) : Math.log(1 - q)); }, 0) / D.length;
  const lrStep = (D, w, eta) => { const g = [0, 0, 0]; D.forEach(p => { const e = sigmoid(w[0] * p[0] + w[1] * p[1] + w[2]) - p[2]; g[0] += e * p[0]; g[1] += e * p[1]; g[2] += e; }); return w.map((v, k) => v - eta * g[k] / D.length); };
  const lrWrong = (D, w) => D.filter(p => (w[0] * p[0] + w[1] * p[1] + w[2] > 0 ? 1 : 0) !== p[2]).length;
  /* 感知机：标签 ±1，按顺序找下一个判错的点，改一次 */
  const perStep = (D, st) => { const n = D.length; for (let k = 0; k < n; k++) { const j = (st.i + k) % n, p = D[j]; if (p[2] * (st.w[0] * p[0] + st.w[1] * p[1] + st.w[2]) <= 0) { st.w = [st.w[0] + p[2] * p[0], st.w[1] + p[2] * p[1], st.w[2] + p[2]]; st.last = j; st.i = (j + 1) % n; st.n++; return true; } } return false; };
  const bad = (D, w) => D.filter(p => p[2] * (w[0] * p[0] + w[1] * p[1] + w[2]) <= 0).length;

  const line = (P, w, c) => { const E = []; const add = (u, v) => { if (u >= P.a - 1e-6 && u <= P.b + 1e-6 && v >= P.c - 1e-6 && v <= P.d + 1e-6) E.push([u, v]); }; if (Math.abs(w[1]) > 1e-6) [P.a, P.b].forEach(u => add(u, -(w[0] * u + w[2]) / w[1])); if (Math.abs(w[0]) > 1e-6) [P.c, P.d].forEach(v => add(-(w[1] * v + w[2]) / w[0], v)); E.sort((p, q) => p[0] - q[0] || p[1] - q[1]); if (E.length > 1) P.line(...E[0], ...E[E.length - 1], { c, w: 3 }); };
  const clsDots = (g, P, D) => D.forEach(p => { if (p[2] > 0) P.dot(p[0], p[1], { r: 6.5, c: 'blue', ring: 'white', w: 1 }); else { const u = P.X(p[0]), v = P.Y(p[1]), a = 6 / g.ux, b = 6 / g.uy; g.rect(u - a, v - b, 2 * a, 2 * b, { fill: 'red', c: 'white', w: 1, r: 0 }); } });
  const clsPlot = g => L.plot(g, { x: 1.4, y: 1, w: 12, h: 8, xr: [-3.2, 3.2], yr: [-3.2, 3.2], xl: '圆度得分', yl: '高宽比得分', xt: [-2, 0, 2], yt: [-2, 0, 2] });
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };

  RCI.chapter(2, {
    title: '线性模型与最大似然', en: 'Linear Models and Maximum Likelihood',
    intro: {
      need: '第 1 章的"分数 = 加权和 + 偏置"。指数和对数第一次用到时现场讲。学完本章，机器人能从例子里估出该用多大的夹紧力，也能给"这是不是杯子"报出一个概率。',
      goals: ['用三个点手算最小二乘直线', '算出一组抓取结果在某个成功率下的似然', '说清平方误差为什么对应高斯噪声下的最大似然', '用 sigmoid 和二元交叉熵算一个样本的损失', '手做一次感知机更新，并说出它和逻辑回归的差别']
    },
    steps: [
      {
        sec: 'A 回归', title: '夹爪该用多大力',
        why: ['机器人拿起不同重量的杯子，力小了滑掉，力大了可能捏坏。', '有一条从质量到力的关系，新杯子来了就能直接算。', '日常：掂一下东西就知道该用多大劲｜工业现场：按工件重量设定夹爪的力'],
        q: '只有几次实测，怎样得到"质量 → 力"的关系？',
        body: '图上每个点是一次实测（示意数据）：横轴质量，纵轴能稳稳拿住的力。我们猜力和质量成直线关系\\[\\hat y=wx+b\\]\\(\\hat y\\) 读作"y 的估计值"，\\(w\\) 是斜率，\\(b\\) 是截距。用输入预测一个<b>连续的数</b>叫<b>回归</b>（regression）；预测类别叫分类。<br>拖 \\(w\\) 和 \\(b\\)，让直线尽量贴近所有点。红色短线是每个点偏离直线多少，叫<b>残差</b>。',
        bodyS: '像拿一根直尺往一撮豆子上放，让尺子尽量从中间穿过去。尺子能转、能上下挪，对应两个旋钮。<br>每颗豆到尺子的竖直距离，就是这次猜错了多少。自己拧一拧，找一个最顺眼的位置。',
        one: '回归：从输入预测一个连续的数。', next: '"最顺眼"不算数，怎样给直线打分？',
        note: '力和质量的真实关系还和摩擦、接触面有关，这里只用一个变量。',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'w', label: '斜率 w', min: 0, max: 3, step: .05, val: .6 }, { k: 'b', label: '截距 b', min: -1, max: 6, step: .1, val: 4 }],
        draw(g, s, t) {
          const P = gripPlot(g), k = seg(t, .2, 1.5);
          GRIP.forEach(p => P.line(p[0], p[1], p[0], s.w * p[0] + s.b, { c: 'red', w: 2, a: k }));
          P.fn(x => s.w * x + s.b, { c: 'gold', w: 3 });
          GRIP.forEach(p => P.dot(p[0], p[1], { r: 6, c: 'blue', ring: 'white', w: 1 }));
        },
        info: s => `直线 \\(\\hat y=${n2(s.w)}x${s.b < 0 ? '' : '+'}${n2(s.b, 1)}\\)；质量 6（百克）时估计要 <b>${n2(s.w * 6 + s.b, 1)}</b> 牛。`
      },
      {
        sec: 'A 回归', title: '怎样给直线打分',
        g: { q: '两条直线，甲：一个点偏 4，其他点偏 0。乙：四个点各偏 1。用"残差的平方和"打分，哪条分数更低（更好）？', o: ['甲更低，因为只有一个点偏', '乙更低，因为平方和是 4', '两条一样，偏差总量都是 4'], a: 1, why: '甲的平方和是 4²=16，乙是 1²×4=4。平方让大偏差格外显眼，一个偏得远的点抵得上很多个小偏差。' },
        why: ['靠眼睛比直线，两个人可能选出两条。', '一个能算出来的数叫损失，越小越好，电脑就能自己找直线。', '日常：考试用总分比高低｜工业现场：用误差的均方根给标定结果打分'],
        q: '怎样用一个数说明直线好不好？',
        body: '把每个点的残差<b>平方</b>再加起来，叫<b>损失</b>（loss）：\\[E(w,b)=\\sum_i\\big(y_i-(wx_i+b)\\big)^2\\]\\(\\sum_i\\) 的意思是"对每个点 i 都算一次，再全部相加"。<br>图上每个小方块的边长就是残差，面积就是平方。拖滑块，让方块总面积最小。让平方和最小的做法叫<b>最小二乘</b>（least squares）。',
        bodyS: '给每个没猜准的点收罚款，罚款按偏差的平方算：偏 1 罚 1 元，偏 4 罚 16 元。<br>方块越大罚得越重。拖旋钮，让方块加起来最小。',
        one: '损失是残差平方和，越小直线越贴合。', next: '能不能一步算出损失最小的那条线？',
        mis: '平方只是为了去掉正负号。它还让大偏差的分量远大于小偏差。',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'w', label: '斜率 w', min: 0, max: 3, step: .05, val: .6 }, { k: 'b', label: '截距 b', min: -1, max: 6, step: .1, val: 4 }],
        draw(g, s) {
          const P = gripPlot(g);
          if (!s.locked) GRIP.forEach(p => { const u = P.X(p[0]), v0 = P.Y(s.w * p[0] + s.b), v1 = P.Y(p[1]), side = Math.abs(v1 - v0) * g.uy / g.ux; g.rect(v1 > v0 ? u - side : u, Math.min(v0, v1), side, Math.abs(v1 - v0), { fill: 'red', fa: .22, c: 'red', w: 1.2, r: 0 }); });
          P.fn(x => s.w * x + s.b, { c: 'gold', w: 3 });
          GRIP.forEach(p => P.dot(p[0], p[1], { r: 6, c: 'blue', ring: 'white', w: 1 }));
          if (s.locked) P.text(4.5, 2, '甲、乙哪个分数低？', { bold: 1, fs: 16 });
        },
        info: s => s.locked ? '' : `平方和 \\(E=\\) <b>${n2(sse(GRIP, s.w, s.b), 1)}</b>（最小能到 ${n2(sse(GRIP, LS.w, LS.b), 1)}）`
      },
      {
        sec: 'A 回归', title: '一步算出最好的直线',
        why: ['手拧两个旋钮，靠运气找不准最低点。', '直线的平方损失有公式解，几步算术就得到最好的 w 和 b。', '日常：求平均数就是一种最小二乘｜工业现场：传感器标定常用最小二乘直接算出系数'],
        q: '损失最小的 w 和 b，能直接写出来吗？',
        body: '把损失对 \\(w\\)、\\(b\\) 求导数并令它为 0（导数 = 损失随参数变化的快慢，最低处快慢为 0），解出\\[w=\\frac{\\sum(x_i-\\bar x)(y_i-\\bar y)}{\\sum(x_i-\\bar x)^2},\\quad b=\\bar y-w\\bar x\\]\\(\\bar x\\) 是所有 \\(x\\) 的平均。按按钮，看直线从初始位置滑到这个解。',
        bodyS: '先找数据的重心（横纵各取平均），这条直线必定穿过它。再看每个点在重心左右、上下各偏多少，算出线该斜多少。<br>按按钮，看直线滑到最低点。',
        one: '直线回归有公式解：斜率看"一起偏"的程度。', next: '为什么偏偏用平方，而不是别的？',
        ex: { q: '三个点 (1, 3)、(2, 5)、(3, 10)。求最小二乘直线。', s: ['\\(\\bar x=2,\\ \\bar y=6\\)', '\\(x_i-\\bar x\\)：−1, 0, 1；\\(y_i-\\bar y\\)：−3, −1, 4', '分子 \\((-1)(-3)+0+1\\times4=7\\)；分母 \\(1+0+1=2\\)', '\\(w=3.5\\)，\\(b=6-3.5\\times2=-1\\)'], a: '\\(\\hat y=3.5x-1\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '算出最优', on(s) { s.go = true; s.t0 = null; } }, { type: 'button', label: '回到起点', on(s) { s.go = false; } }],
        draw(g, s, t) {
          if (s.go && s.t0 == null) s.t0 = t; const k = s.go ? seg(t - s.t0, 0, 1.6) : 0, w = .6 + (LS.w - .6) * k, b = 4 + (LS.b - 4) * k; s.cw = w; s.cb = b;
          const P = gripPlot(g); P.fn(x => w * x + b, { c: 'gold', w: 3 }); GRIP.forEach(p => { P.line(p[0], p[1], p[0], w * p[0] + b, { c: 'red', w: 2 }); P.dot(p[0], p[1], { r: 6, c: 'blue', ring: 'white', w: 1 }); });
          P.text(5.2, 2, `E = ${n2(sse(GRIP, w, b), 1)}`, { bold: 1, fs: 18, c: 'gold' });
        },
        info: s => `现在 \\(w=${n2(s.cw == null ? .6 : s.cw)}\\)，\\(b=${n2(s.cb == null ? 4 : s.cb)}\\)；公式解 \\(w=${n2(LS.w)},\\ b=${n2(LS.b)}\\)`
      },
      {
        sec: 'B 似然', title: '抓十次成了七次，成功率是多少',
        g: { q: '机器人抓同一个杯子 10 次，成功 7 次。假设每次成功率都是 p 且互不影响，哪个 p 让"看到这组结果"的概率最大？', o: ['p = 0.5，抓取总是一半一半', 'p = 0.7，和观察到的比例一致', 'p = 1.0，成功是机器人想要的'], a: 1, why: '让这组结果最容易出现的 p 正是观察到的比例 0.7。p 取 1 时不可能出现那 3 次失败。' },
        why: ['数据有随机性，需要一个说法解释"看到这组数据"。', '似然把"哪个参数最能解释数据"变成可以算的问题。', '日常：连掷硬币十次正面九次，会怀疑硬币偏了｜工业现场：从抽检结果估计一批零件的合格率'],
        q: '怎样从看到的结果，反过来估出参数？',
        body: '把 \\(p\\) 当作未知参数。10 次里按这个顺序出现 7 成 3 败的概率是\\[\\mathcal L(p)=p^7(1-p)^3\\]固定数据、把它看成 \\(p\\) 的函数，叫<b>似然</b>（likelihood）。让似然最大的 \\(p\\) 叫<b>最大似然估计</b>（maximum likelihood estimation）。拖 \\(p\\)，看曲线上的点爬到顶。',
        bodyS: '侦探看到现场，问：哪种说法最能解释这些痕迹？"成功率很低"解释不了七次成功，"百分之百成功"解释不了三次失败。<br>拖滑块，找让现场最说得通的那个 p。',
        one: '最大似然：选让观测数据概率最大的参数。', next: '夹紧力是连续的数，它的似然怎么写？',
        mis: '似然是"p 为某值的概率"。它是固定 p 时数据出现的概率，对 p 积分一般不等于 1。',
        ex: { q: '抓 3 次：成功、成功、失败。分别算 \\(p=0.5\\) 和 \\(p=0.8\\) 时的似然。', s: ['\\(\\mathcal L=p^2(1-p)\\)', '\\(p=0.5\\)：\\(0.25\\times0.5=0.125\\)', '\\(p=0.8\\)：\\(0.64\\times0.2=0.128\\)'], a: '两个值很接近，0.128 略大；最大值在 \\(p=2/3\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'p', label: '成功率 p', min: 0, max: 1, step: .01, val: .3 }],
        draw(g, s) {
          const top = lik(.7) * 1.15, P = L.plot(g, { x: 1.4, y: 1, w: 12.2, h: 7.4, xr: [0, 1], yr: [0, top], xl: 'p', yl: '似然 L(p)', xt: [0, .2, .4, .6, .8, 1] });
          [1, 1, 0, 1, 1, 0, 1, 1, 0, 1].forEach((ok, i) => g.dot(2 + i * .9, 9.7, { r: 7, c: ok ? 'green' : 'red', ring: 'white', w: 1 }));
          g.text(13.9, 9.7, '7 成 3 败', { fs: 13, bg: false, align: 'right' });
          if (s.locked) { [['0.5', .5], ['0.7', .7], ['1.0', 1]].forEach(([lab, v]) => { P.line(v, 0, v, top * .55, { c: 'gold', dash: true, w: 2 }); P.text(v, top * .64, 'p = ' + lab + ' ？', { fs: 14, bold: 1, c: 'gold' }); }); return; }
          P.fn(lik, { c: 'blue', w: 3 }); P.line(s.p, 0, s.p, lik(s.p), { c: 'gold', dash: true, w: 2 }); P.dot(s.p, lik(s.p), { r: 8, c: 'gold', ring: 'white', w: 2 });
        },
        info: s => s.locked ? '' : `\\(\\mathcal L(${n2(s.p)})=\\) <b>${fmt(lik(s.p), 5)}</b>（最大在 p = 0.7：${fmt(lik(.7), 5)}）`
      },
      {
        sec: 'B 似然', title: '测力计抖动的样子：高斯噪声',
        why: ['同样的杯子测两次，力的读数会略有不同。', '描述了噪声的形状，连续数据也能写似然。', '日常：同一把秤称同一个苹果，读数在小范围晃｜工业现场：传感器手册常标出噪声的大小'],
        q: '连续的测量值，概率怎么描述？',
        body: '假设读数 = 直线预测 + 噪声，噪声服从<b>高斯分布</b>（Gaussian，也叫正态分布）。预测值为 \\(\\hat y\\) 时，读到 \\(y\\) 的密度是\\[p(y)=\\frac{1}{\\sigma\\sqrt{2\\pi}}\\,e^{-(y-\\hat y)^2/(2\\sigma^2)}\\]\\(\\sigma\\)（标准差）说明抖得多厉害。\\(e\\approx2.718\\)，\\(e^{-z}\\) 是 \\(z\\) 越大越接近 0 的函数。密度越高，读到这里越常见。拖滑块看钟形曲线。',
        bodyS: '靶子中心是直线预测的值，每次射击落点带点手抖。靠近中心常见，远处罕见，画出来像一口钟。<br>\\(\\sigma\\) 是手抖的大小：小则钟又高又瘦，大则又矮又胖。',
        one: '高斯噪声：离预测越远，出现得越少。', next: '把九个点的密度乘在一起，会得到什么？',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'sg', label: '噪声大小 σ', min: .3, max: 2, step: .05, val: .7 }, { k: 'y', label: '这次读数 y', min: 4, max: 10, step: .1, val: 7.6 }],
        draw(g, s, t) {
          const mu = 7, f = v => Math.exp(-((v - mu) ** 2) / (2 * s.sg ** 2)) / (s.sg * Math.sqrt(2 * Math.PI)), P = L.plot(g, { x: 1.4, y: 1, w: 12.2, h: 8, xr: [2, 12], yr: [0, 1.4], xl: '夹紧力读数 y（牛）', yl: '密度', xt: [3, 5, 7, 9, 11] });
          P.fn(v => f(v) * seg(t, 0, 1), { c: 'blue', w: 3 }); P.line(mu, 0, mu, 1.3, { c: 'mut', dash: true }); P.text(mu, 1.3, '预测 7', { fs: 13, bold: 1, dy: -8 });
          P.line(s.y, 0, s.y, f(s.y), { c: 'gold', w: 3 }); P.dot(s.y, f(s.y), { r: 8, c: 'gold', ring: 'white', w: 2 });
        },
        info: s => `离预测 ${n2(s.y - 7, 1)} 牛，σ = ${n2(s.sg)}，密度 <b>${n2(Math.exp(-((s.y - 7) ** 2) / (2 * s.sg ** 2)) / (s.sg * Math.sqrt(2 * Math.PI)), 3)}</b>`
      },
      {
        sec: 'B 似然', title: '最大似然，绕回了平方和',
        why: ['前面分别有了似然和高斯噪声。', '把两者合起来，能解释为什么回归用平方误差。', '日常：许多小干扰叠在一起常常像高斯｜工业现场：数据里偶有大跳变时，工程师会换别的损失'],
        q: '九个点的似然最大，对应哪条直线？',
        body: '各点互相独立，似然是密度的乘积。乘积不好处理，取对数。\\(\\ln a\\) 问的是"\\(e\\approx2.718\\) 的几次方等于 \\(a\\)"；因为 \\(e^pe^q=e^{p+q}\\)，所以 \\(\\ln(ab)=\\ln a+\\ln b\\)，乘积变成和。\\(a\\) 越大 \\(\\ln a\\) 越大，最大值的位置不变。取负号后，要<b>最小化</b>\\[-\\ln\\mathcal L=\\frac{1}{2\\sigma^2}\\sum_i(y_i-\\hat y_i)^2+\\text{常数}\\]常数和系数与 \\(w,b\\) 无关。所以高斯噪声下的最大似然，就是最小二乘。图里两条曲线的最低点在同一个 \\(w\\)。',
        bodyS: '似然问"这条线有多能解释数据"，最小二乘问"这条线罚款多少"。在高斯噪声下，两个问题指向同一条线。<br>拖斜率，看两条曲线在同一个位置到底。',
        hard: '设 \\(\\hat y_i=wx_i+b\\)。\\[\\mathcal L=\\prod_i\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-(y_i-\\hat y_i)^2/(2\\sigma^2)}\\]取 \\(\\ln\\)：乘积变和，指数函数和对数相消：\\[\\ln\\mathcal L=-n\\ln(\\sigma\\sqrt{2\\pi})-\\frac{1}{2\\sigma^2}\\sum_i(y_i-\\hat y_i)^2\\]最大化 \\(\\ln\\mathcal L\\) 就是最小化平方和。',
        one: '高斯噪声下的最大似然 = 最小二乘。', next: '预测的不是数而是"是不是杯子"，似然长什么样？',
        note: '如果噪声不是高斯（例如偶尔有大跳变），平方误差就不再对应最大似然，第 7 章比较别的损失。',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'w', label: '斜率 w（截距取公式解）', min: .5, max: 2.5, step: .02, val: .8 }],
        draw(g, s) {
          const S = w => sse(GRIP, w, LS.b), nll = w => S(w) / (2 * .49) + 9 * Math.log(.7 * Math.sqrt(2 * Math.PI));
          [['平方和 E', S, 'blue', 1.2], ['−ln L', nll, 'purple', 8.4]].forEach(([name, f, c, x]) => { const top = f(.5) * 1.05, P = L.plot(g, { x, y: 1.2, w: 5.6, h: 7.4, xr: [.5, 2.5], yr: [0, top], xl: 'w', title: name, xt: [1, 1.5, 2] }); P.fn(f, { c, w: 3 }); P.line(s.w, 0, s.w, Math.min(f(s.w), top), { c: 'gold', dash: true }); P.dot(s.w, f(s.w), { r: 7, c: 'gold', ring: 'white', w: 2 }); P.line(LS.w, 0, LS.w, top * .9, { c: 'mut', dash: true, w: 1 }); });
        },
        info: s => `w = ${n2(s.w)}：平方和 ${n2(sse(GRIP, s.w, LS.b), 1)}，负对数似然（σ = 0.7）${n2(sse(GRIP, s.w, LS.b) / .98 + 9 * Math.log(.7 * Math.sqrt(2 * Math.PI)), 1)}。两者都在 w = <b>${n2(LS.w)}</b> 处最小。`
      },
      {
        sec: 'C 分类', title: '把分数变成概率',
        why: ['分类器的分数可以是任何实数。', '下游要的是"有多大把握是杯子"，需要 0 到 1 之间的数。', '日常：天气预报说下雨概率七成｜工业现场：检测系统给出缺陷的置信度'],
        q: '分数怎样变成概率？',
        body: '用 <b>sigmoid</b> 函数：\\[\\sigma(z)=\\frac{1}{1+e^{-z}}\\]\\(z=w_1x_1+w_2x_2+b\\) 是分数（这里的 \\(\\sigma\\) 是函数名，和上一步的标准差无关）。\\(z=0\\) 得 0.5，\\(z\\) 很大接近 1，很小接近 0。把它当作"是杯子"的概率 \\(\\hat p\\)，这叫<b>逻辑回归</b>（logistic regression）。名字带"回归"，做的是分类。',
        bodyS: '把分数塞进一台压缩机：再大的分数也压到不超过 1，再小的负分也不低于 0。分数 0 正好是五五开。<br>拖分数看输出。',
        one: 'sigmoid 把任意分数压到 0 和 1 之间。', next: '概率报得准不准，用什么损失来衡量？',
        ex: { q: '\\(z=0\\) 和 \\(z=\\ln 4\\) 时，\\(\\sigma(z)\\) 各是多少？', s: ['\\(z=0\\)：\\(e^0=1\\)，\\(1/(1+1)\\)', '\\(z=\\ln4\\)：\\(e^{-z}=1/4\\)，\\(1/(1+0.25)\\)'], a: '0.5 和 0.8' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'z', label: '分数 z', min: -6, max: 6, step: .1, val: 1.4 }],
        draw(g, s, t) {
          const P = L.plot(g, { x: 1.4, y: 1.2, w: 12, h: 7.6, xr: [-6, 6], yr: [0, 1], xl: '分数 z', yl: '是杯子的概率', xt: [-6, -3, 0, 3, 6], yt: [0, .5, 1] }), k = seg(t, 0, 1.2);
          P.line(-6, .5, 6, .5, { c: 'line', dash: true }); P.fn(z => sigmoid(z) * k + .5 * (1 - k), { c: 'blue', w: 3.5 });
          P.line(s.z, 0, s.z, sigmoid(s.z), { c: 'gold', dash: true, w: 2 }); P.line(-6, sigmoid(s.z), s.z, sigmoid(s.z), { c: 'gold', dash: true, w: 2 }); P.dot(s.z, sigmoid(s.z), { r: 8, c: 'gold', ring: 'white', w: 2 });
        },
        info: s => `\\(\\sigma(${n2(s.z, 1)})=\\) <b>${n2(sigmoid(s.z), 3)}</b>`
      },
      {
        sec: 'C 分类', title: '报错概率要付多少代价',
        g: { q: '真实是杯子。模型甲报"是杯子"的概率 0.5，模型乙报 0.01（很有把握说不是）。损失用 −ln(正确那类的概率)，乙是甲的几倍左右？', o: ['大约 1.5 倍，两者都算错', '大约 7 倍，越自信错越重', '大约 50 倍，因为概率差 50 倍'], a: 1, why: '甲的损失 −ln 0.5 ≈ 0.69，乙是 −ln 0.01 ≈ 4.6，约 6.7 倍。对数让"很有把握地错"特别贵，但增长比概率之比慢得多。' },
        why: ['只数对错，分不出"差一点"和"错得离谱"。', '需要一个能看出概率报得多离谱的打分办法。', '日常：天气预报会同时说下不下雨和有多大把握｜工业现场：检测系统同时给出类别和置信度'],
        q: '怎样给一个概率打分？',
        body: '沿用最大似然：一个样本，若是杯子（\\(y=1\\)）似然是 \\(\\hat p\\)，若不是（\\(y=0\\)）是 \\(1-\\hat p\\)。取负对数得<b>二元交叉熵</b>（binary cross-entropy）：\\[E=-\\big[y\\ln\\hat p+(1-y)\\ln(1-\\hat p)\\big]\\]\\(y\\) 是 1 或 0，所以两项里只留下一项。\\(\\hat p\\) 越接近真值损失越接近 0，越偏离越大。',
        bodyS: '预报员的工资按"对实际结果给了多大概率"扣。实际下雨而他说九成，几乎不扣；他说百分之一，扣一大笔。<br>拖预测概率，切换真实标签，看扣款曲线。',
        one: '二元交叉熵 = 对正确答案的概率取负对数。', next: '有了损失，怎样让参数自己变好？',
        ex: { q: '一个样本真实是杯子，模型给 \\(\\hat p=0.8\\)。已知 \\(\\ln 0.8\\approx-0.223\\)。损失是多少？若真实是盒子呢？已知 \\(\\ln 0.2\\approx-1.609\\)。', s: ['杯子：\\(E=-\\ln0.8\\)', '盒子：\\(E=-\\ln(1-0.8)=-\\ln0.2\\)'], a: '杯子 0.223，盒子 1.609' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'y', label: '真实标签', opts: [[1, '是杯子 y=1'], [0, '不是 y=0']], val: 1 }, { k: 'p', label: '预测 p', min: .01, max: .99, step: .01, val: .5 }],
        draw(g, s) {
          const f = p => -(s.y ? Math.log(p) : Math.log(1 - p)), P = L.plot(g, { x: 1.4, y: 1.2, w: 12, h: 7.6, xr: [0, 1], yr: [0, 5], xl: '预测 p', yl: '损失', xt: [0, .25, .5, .75, 1], yt: [1, 2, 3, 4, 5] });
          if (s.locked) { P.text(.55, 3, '？', { fs: 40, bold: 1 }); P.dot(.5, 0, { r: 8, c: 'blue' }); P.text(.5, .5, '甲 0.5', { fs: 13, bold: 1 }); P.dot(.02, 0, { r: 8, c: 'red' }); P.text(.12, .5, '乙 0.01', { fs: 13, bold: 1 }); return; }
          P.fn(p => p <= 0 || p >= 1 ? NaN : f(p), { c: 'blue', w: 3.5 }, 200);
          P.line(s.p, 0, s.p, Math.min(5, f(s.p)), { c: 'gold', dash: true, w: 2 }); P.dot(s.p, f(s.p), { r: 8, c: 'gold', ring: 'white', w: 2 });
        },
        info: s => s.locked ? '' : `真实 y = ${s.y}，预测 ${n2(s.p)}，损失 <b>${n2(-(s.y ? Math.log(s.p) : Math.log(1 - s.p)), 3)}</b>`
      },
      {
        sec: 'C 分类', title: '逻辑回归：让直线自己挪',
        why: ['损失能算了，还缺找最小值的办法。', '逻辑回归没有公式解，要一步一步往下走。', '日常：黑暗里下山，每步朝脚下更低处走｜工业现场：许多分类网络的最后一层就是它'],
        q: '没有公式解，参数怎么找？',
        body: '从任意的 \\(w_1,w_2,b\\) 出发，算每个参数增大一点时损失怎么变（这组变化率叫<b>梯度</b>），再<b>朝反方向</b>走一小步，重复。这叫<b>梯度下降</b>，步子大小 \\(\\eta\\) 叫<b>学习率</b>。本章用到的梯度是\\[\\frac{\\partial E}{\\partial w_j}=\\frac1n\\sum_i(\\hat p_i-y_i)\\,x_{ij}\\]（预测偏高多少，乘上输入。）图里的两个轴换成了圆度得分和高宽比得分：都平移缩放过，0 大约是中间值，所以有正有负。按按钮看直线转动。<br><code>model = nn.Linear(2, 1)<br>loss_fn = nn.BCEWithLogitsLoss()<br>opt = torch.optim.SGD(model.parameters(), lr=0.5)</code>',
        bodyS: '在雾里下山：看不见谷底，只能摸脚下的坡度，朝下坡挪一步，再摸再挪。坡越陡挪得越快。<br>按"走 10 步"，看直线和损失一起变好。',
        one: '逻辑回归用梯度下降，没有公式解。', next: '有一种更早的分类器连概率都不用，它怎么学？',
        note: '代码里的 nn.BCEWithLogitsLoss 把 sigmoid 和交叉熵合在一起算。三个接口的写法对照过 PyTorch 官方文档，本课没有运行过这段代码。梯度为什么是这个形式，第 4 章推。',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'eta', label: '学习率 η', min: .05, max: 3, step: .05, val: .5 }, { type: 'button', label: '走 10 步', on(s) { for (let i = 0; i < 10; i++) s.w = lrStep(CLS, s.w, s.eta); s.n += 10; s.hist.push([s.n, xent(CLS, s.w)]); } }, { type: 'button', label: '回到起点', on(s) { s.w = [-1, .6, 0]; s.n = 0; s.hist = [[0, xent(CLS, s.w)]]; } }],
        init(s) { s.w = [-1, .6, 0]; s.n = 0; s.hist = [[0, xent(CLS, s.w)]]; },
        draw(g, s) {
          const P = L.plot(g, { x: 1.2, y: 1, w: 7.6, h: 8, xr: [-3.2, 3.2], yr: [-3.2, 3.2], xl: '圆度', yl: '高宽比', xt: [-2, 0, 2], yt: [-2, 0, 2] });
          P.region((u, v) => sigmoid(s.w[0] * u + s.w[1] * v + s.w[2]), { n: 36, m: 36 }); line(P, s.w, 'gold'); clsDots(g, P, CLS);
          const Q = L.plot(g, { x: 10, y: 3.4, w: 4.2, h: 4.6, xr: [0, Math.max(50, s.n)], yr: [0, 1.4], xl: '步数', title: '损失', yt: [.5, 1] });
          Q.path(s.hist.map(h => [h[0], Math.min(1.4, h[1])]), { c: 'purple', w: 3 }); s.hist.forEach(h => Q.dot(h[0], Math.min(1.4, h[1]), { r: 3.5, c: 'purple' }));
          g.text(12.1, 1.8, `判错 ${lrWrong(CLS, s.w)} / 24`, { bold: 1, fs: 15 });
        },
        info: s => `第 <b>${s.n}</b> 步：平均交叉熵 <b>${n2(xent(CLS, s.w), 3)}</b>`
      },
      {
        sec: 'D 感知机', title: '感知机：错了才改',
        why: ['除了报概率，还有一条更朴素的学法。', '它的规则极简单，一行就能手算。', '日常：投篮偏左就往右修一点｜工业现场：出错时才人工复核、修正，也是这个思路'],
        q: '不用概率，只用"对错"能学吗？',
        body: '<b>感知机</b>（perceptron）是最早会按例子改权重的分类器之一。标签写成 \\(y=+1\\)（杯子）或 \\(-1\\)（盒子），预测为分数 \\(s=\\mathbf w^{\\top}\\mathbf x+b\\) 的正负号。\\(y\\,s\\le0\\) 表示判错，这时\\[\\mathbf w\\leftarrow\\mathbf w+y\\,\\mathbf x,\\qquad b\\leftarrow b+y\\]判对就什么也不做。\\(\\mathbf w^{\\top}\\mathbf x\\) 就是 \\(w_1x_1+w_2x_2\\)。按按钮一次改一个错点。',
        bodyS: '一个点判错了，就把分界线朝它那边拉一把：把它的坐标加到权重上（盒子则减去）。对了的点不理它。<br>按按钮，看线一下一下地转。',
        one: '感知机：判错时把 y·x 加到权重上。', next: '它给出的线，和逻辑回归一样吗？',
        ex: { q: '\\(\\mathbf w=(1,-1),\\ b=0\\)。样本 \\(\\mathbf x=(1,2),\\ y=+1\\)。更新一次。', s: ['分数 \\(s=1\\times1+(-1)\\times2=-1\\)', '\\(y\\,s=-1\\le0\\)，判错', '\\(\\mathbf w\\leftarrow(1,-1)+(1,2)=(2,1)\\)，\\(b\\leftarrow0+1=1\\)', '再算：\\(s=2+2+1=5>0\\)'], a: '\\(\\mathbf w=(2,1),\\ b=1\\)，这个点判对了' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '改一个错点', on(s) { perStep(SEP, s.st); } }, { type: 'button', label: '重来', on(s) { s.st = { w: [-1, 1, 0], i: 0, n: 0 }; } }],
        init(s) { s.st = { w: [-1, 1, 0], i: 0, n: 0 }; },
        draw(g, s) {
          const P = clsPlot(g), w = s.st.w; P.region((u, v) => w[0] * u + w[1] * v + w[2] > 0 ? 1 : 0); line(P, w, 'gold'); clsDots(g, P, SEP);
          if (s.st.last != null) { const p = SEP[s.st.last]; P.dot(p[0], p[1], { r: 12, c: 'gold', fill: 'none', ring: 'gold', w: 3 }); }
        },
        info: s => `已更新 <b>${s.st.n}</b> 次，\\(\\mathbf w=(${n2(s.st.w[0], 1)},${n2(s.st.w[1], 1)})\\)，b = ${n2(s.st.w[2], 0)}，还错 <b>${bad(SEP, s.st.w)}</b> 个。`
      },
      {
        sec: 'D 感知机', title: '两种分类器的分界线',
        g: { q: '两类点能用直线完全分开。感知机和逻辑回归（多走很多步）停下的分界线一样吗？', o: ['一样，都是最好的那条线', '不一样，感知机分开即停', '不一样，感知机根本停不下来'], a: 1, why: '感知机只要全部判对就不再改，停在哪条线取决于起点和顺序。逻辑回归即使全对也继续推，让概率更接近 0 和 1。' },
        why: ['两种方法都学直线，容易混为一谈。', '弄清差别，才知道什么场合选哪个。', '日常：两个人学同一件事，各有各的练法｜工业现场：需要置信度时选能输出概率的模型'],
        q: '同一批数据，两种学法结果有何不同？',
        body: '感知机只看对错：全对就停。逻辑回归看概率：全对了还继续降损失，分界线往两类之间更居中的方向调。<br>数据分不开时，感知机永远停不下来，逻辑回归仍能收敛到一个折中。切换数据试试；黄线是感知机，紫线是逻辑回归。',
        bodyS: '一个人做完题一对答案就收工；另一个对了还要再想想，把握更大些。前者是感知机，后者是逻辑回归。<br>切换"有一个点混进对面"，看谁停得下来。',
        one: '感知机只求分开；逻辑回归还给概率。', next: '一条直线的本事有限，下一章把层叠起来。',
        mis: '逻辑回归和感知机只差一个 sigmoid。更新规则和停止条件都不同：感知机只在判错时改，逻辑回归每一步每个样本都算。',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'd', label: '数据', opts: [['sep', '能分开'], ['mix', '有一个点混进对面']], val: 'sep' }],
        draw(g, s, t) {
          const D = s.d === 'mix' ? SEP.concat([[1.6, 1.2, -1]]) : SEP, P = clsPlot(g);
          if (!s.locked) {
            const st = { w: [-1, 1, 0], i: 0, n: 0 }, lim = Math.floor(seg(t, .3, 4) * 200);
            for (let k = 0; k < lim; k++) if (!perStep(D, st)) break;
            let u = [-1, 1, 0]; const D01 = D.map(p => [p[0], p[1], p[2] > 0 ? 1 : 0]); for (let k = 0; k < lim * 2; k++) u = lrStep(D01, u, .5);
            line(P, st.w, 'gold'); line(P, u, 'purple'); s.pn = st.n; s.pbad = bad(D, st.w);
            g.text(5.6, 9, '感知机', { c: 'gold', bold: 1, align: 'left' }); g.text(5.6, 8, '逻辑回归', { c: 'purple', bold: 1, align: 'left' });
          }
          clsDots(g, P, D);
        },
        info: s => s.locked ? '' : `感知机已更新 ${s.pn || 0} 次，还错 ${s.pbad || 0} 个${s.d === 'mix' ? '（分不开，一直改）' : ''}。`
      }
    ],
    quiz: [
      { q: '最小二乘直线的损失是什么？', o: ['残差绝对值之和', '残差立方之和', '最大的那个残差', '残差平方之和'], a: 3, e: '最小二乘最小化残差的平方和。用绝对值之和对应另一种噪声假设，第 7 章比较。' },
      { q: '\\(\\mathcal L(p)\\) 叫"似然"，它是什么？', o: ['参数 p 正好取某个值的概率', '固定 p 时数据出现的概率', '下一次抓取能够成功的概率', '所有可能的 p 值的平均数'], a: 1, e: '数据固定、参数变化时，把数据出现的概率看作参数的函数。对 p 从 0 到 1 积分一般不等于 1，所以它不是 p 的概率分布。' },
      { q: '在什么假设下，最大似然估计等于最小二乘？', o: ['噪声是高斯且方差相同', '噪声在区间上均匀分布', '输入 x 是高斯分布', '参数个数只有两个'], a: 0, e: '关键是输出的噪声：独立高斯且各点方差相同时，负对数似然是平方和乘一个常数再加常数。输入 x 怎么分布没有关系。' },
      { q: '一个样本 \\(y=0\\)，模型给 \\(\\hat p=0.9\\)。损失是？（\\(\\ln 0.9\\approx-0.105,\\ \\ln 0.1\\approx-2.303\\)）', o: ['0.105', '0.900', '2.303', '2.198'], a: 2, e: '真实是"不是"，看 \\(1-\\hat p=0.1\\)，损失 \\(-\\ln0.1=2.303\\)。0.105 是把标签当成 1 时的结果。' },
      { q: '感知机在什么时候改权重？', o: ['只在某个点判错时', '每个点每次都改', '只在损失下降时', '只在全部判对后'], a: 0, e: '\\(y\\,s\\le0\\) 才更新。逻辑回归则每个样本都贡献梯度，哪怕已经判对。' },
      { q: '逻辑回归名字里有"回归"，它做的是什么任务？', o: ['预测一个连续的读数', '压缩数据的维数', '二分类，输出一个概率', '对数据做聚类'], a: 2, e: '它输出 sigmoid 后的概率，用于分类。名字来自对"对数几率"做线性拟合。' }
    ],
    drills: [
      { q: '三个点 (0, 1)、(1, 3)、(2, 8)。求最小二乘直线 \\(\\hat y=wx+b\\)。', en: 'Given the points (0,1), (1,3), (2,8), compute the least-squares line y = wx + b.', s: ['\\(\\bar x=1,\\ \\bar y=4\\)', '\\(x-\\bar x\\)：−1, 0, 1；\\(y-\\bar y\\)：−3, −1, 4', '分子 \\(3+0+4=7\\)，分母 \\(2\\)', '\\(b=4-3.5\\times1\\)'], a: '\\(w=3.5,\\ b=0.5\\)' },
      { q: '抓 4 次，成功 3 次。写出似然函数，算 \\(p=0.5\\) 和 \\(p=0.75\\) 时的值。', en: 'A robot succeeds 3 times in 4 independent grasps. Write the likelihood of the success probability p and evaluate it at p = 0.5 and p = 0.75.', s: ['\\(\\mathcal L(p)=p^3(1-p)\\)', '\\(p=0.5\\)：\\(0.125\\times0.5=0.0625\\)', '\\(p=0.75\\)：\\((27/64)\\times(1/4)=27/256\\)'], a: '0.0625 和约 0.105；后者更大，0.75 是最大似然估计' },
      { q: '一个样本：\\(\\mathbf x=(2,1),\\ y=1\\)，原参数 \\(\\mathbf w=(0,0),\\ b=0\\)。求 \\(\\hat p\\)、交叉熵（\\(\\ln2\\approx0.693\\)）、对 \\(\\mathbf w\\) 的梯度，再用学习率 1 走一步（\\(b\\) 保持不动）。', en: 'For one sample x = (2,1), y = 1 with w = (0,0) and b = 0, give the predicted probability and the binary cross-entropy. Compute the gradient with respect to w and take one gradient step with learning rate 1, keeping b fixed.', s: ['分数 0，\\(\\hat p=\\sigma(0)=0.5\\)', '损失 \\(=\\ln2\\approx0.693\\)', '梯度 \\((\\hat p-y)\\,\\mathbf x=-0.5\\times(2,1)=(-1,-0.5)\\)', '新 \\(\\mathbf w=(0,0)-1\\times(-1,-0.5)\\)'], a: '\\(\\hat p=0.5\\)，损失 0.693，梯度 (−1, −0.5)，新 \\(\\mathbf w=(1,0.5)\\)' },
      { q: '\\(\\mathbf w=(-1,2),\\ b=1\\)。样本 \\(\\mathbf x=(3,1),\\ y=+1\\)。用感知机更新一次，再判断这个样本。', en: 'A perceptron has w = (-1,2), b = 1. For the sample x = (3,1) with y = +1, apply one update and check the classification afterwards.', s: ['\\(s=-3+2+1=0\\)', '\\(y\\,s=0\\le0\\)，按判错处理', '\\(\\mathbf w=(-1,2)+(3,1)=(2,3)\\)，\\(b=2\\)', '新分数 \\(6+3+2=11\\)'], a: '\\(\\mathbf w=(2,3),\\ b=2\\)，判为 +1，正确' }
    ],
    summary: [
      { t: '回归', d: '直线预测连续量', f: '\\hat y=wx+b' },
      { t: '最小二乘', d: '残差平方和最小', f: 'w=\\frac{\\sum(x-\\bar x)(y-\\bar y)}{\\sum(x-\\bar x)^2}' },
      { t: '最大似然', d: '让数据最容易出现', f: '\\theta^*=\\arg\\max_\\theta \\mathcal L(\\theta)' },
      { t: '高斯噪声', d: '最大似然 = 最小二乘', f: '-\\ln\\mathcal L=\\tfrac{1}{2\\sigma^2}\\sum(y-\\hat y)^2+c' },
      { t: '逻辑回归', d: 'sigmoid + 二元交叉熵', f: 'E=-y\\ln\\hat p-(1-y)\\ln(1-\\hat p)' },
      { t: '感知机', d: '判错才改', f: '\\mathbf w\\leftarrow\\mathbf w+y\\mathbf x' }
    ],
    read: [
      { b: 'goodfellow', s: '第 5 章', t: '按索引查 maximum likelihood estimation，读和最小二乘的联系' },
      { b: 'd2l', s: '第 3 章', t: '看分类问题怎样定损失、怎样训练' }
    ]
  });
})();
