/* IN2064 第 5 章：线性回归。最小二乘、矩阵求导、正规方程、基函数、岭回归、概率解释、贝叶斯线性回归、偏差–方差 */
(function () {
  const L = LIB_in2064, { fmt, seg, rng, range, sum, mean, gauss, clamp, mul, inv, dot, T: tr, linspace, add, scale } = LA, V = { x: [0, 10], y: [0, 8] };
  /* 负载 x（kg）→ 电机电流 y（A） */
  const PX = [.6, 1.4, 2.3, 3.1, 4.2, 5.2], PY = (() => { const r = rng(11); return PX.map(x => 1 + .8 * x + r.n(0, .5)); })();
  const E = (a, b) => .5 * sum(PX.map((x, i) => (a + b * x - PY[i]) ** 2)), BEST = L.ridge(PX.map(x => [1, x]), PY);
  const KW = (a, b) => [{ k: 'a', label: '截距 \\(w_0\\)', min: -1, max: 5, step: .05, val: a }, { k: 'b', label: '斜率 \\(w_1\\)', min: -.6, max: 1.8, step: .02, val: b }];
  const GO = { type: 'button', label: '跳到最小', on(s) { s.a = Math.round(BEST[0] * 20) / 20; s.b = Math.round(BEST[1] * 50) / 50; } };
  /* 弯曲数据：真函数 sin，x 缩到 [-1,1] */
  const ft = x => Math.sin(2.6 * x) + .35 * x, mk = (sd, n, sn = .25) => { const r = rng(sd), X = range(n, i => -1 + 2 * (i + .5) / n + r.n(0, .03)); return { X, y: X.map(x => ft(x) + r.n(0, sn)) }; };
  const D0 = mk(5, 10), DT = mk(77, 200), fit = (D, M, lam = 0) => L.ridge(D.X.map(x => L.poly(x, M)), D.y, lam), pv = (w, x) => { let s = 0; for (let j = w.length - 1; j >= 0; j--) s = s * x + w[j]; return s; }, rmse = (w, D) => Math.sqrt(mean(D.X.map((x, i) => (pv(w, x) - D.y[i]) ** 2)));
  const FM = range(10, M => { const w = fit(D0, M); return { w, tr: rmse(w, D0), te: rmse(w, DT) }; });
  const LL = range(31, i => -21 + i * .8), RL = LL.map(l => { const w = fit(D0, 9, Math.exp(l)); return { w, tr: rmse(w, D0), te: rmse(w, DT) }; });

  RCI.chapter(5, {
    title: '线性回归', en: 'Linear Regression',
    intro: { need: '第 3 章的 MLE 与 MAP、第 4 章的矩阵乘法和高斯条件分布。对矩阵求导在这一章当场教。', goals: ['由残差平方和推导正规方程，并用小数据手算', '用设计矩阵和基函数把曲线拟合写成线性回归', '写出岭回归的闭式解，解释 λ 的作用', '证明最小二乘 = 高斯噪声下的 MLE，岭回归 = 高斯先验下的 MAP', '写出贝叶斯线性回归的后验和预测分布，会做偏差–方差分解'] },
    steps: [
      {
        sec: 'A 直线', title: '哪条直线最贴合数据',
        why: ['很多量是数值，不是类别：电流、温度、剩余寿命。', '直线是最简单的预测模型，算得快，也说得清。', '日常：由面积估房价｜工业现场：由机械臂的负载估电机电流，提前发现过载'],
        q: '给一堆 (负载, 电流) 数据，怎样算是"拟合得好"？',
        body: R`模型是一条直线：\(\hat y(x)=w_0+w_1x\)，\(w_0\) 叫截距，\(w_1\) 叫斜率，戴帽子的 \(\hat y\) 表示预测值。真实值和预测值的差 \(\hat y_n-y_n\) 叫<b>残差</b>。把残差平方后加起来，就是<b>最小二乘</b>的损失：\[E(\mathbf w)=\frac12\sum_{n=1}^N(w_0+w_1x_n-y_n)^2\]画面里每个残差长成一个正方形，\(E\) 就是这些正方形总面积的一半。前面的 \(\frac12\) 只为求导后好看，不影响最小点在哪。`,
        bodyS: '每个数据点到直线拉一根<b>竖直的橡皮筋</b>，再以橡皮筋为边长搭一个正方形纸板。直线摆得越歪，纸板越大。<br>拖动两个旋钮，让所有纸板的<b>总面积</b>最小。你会发现：特别大的那一块最要命，因为拉长 2 倍，面积变 4 倍。',
        one: '最小二乘：让残差平方和最小。', next: '不靠手拖，最小点怎么算出来？',
        mis: '残差是点到直线的垂直距离——不是。它是竖直方向的差：x 当作准确的，只有 y 有误差。',
        scene: '2d', view: { x: [-1.6, 7.6], y: [-.9, 6.5] }, knobs: [...KW(3.4, .1), GO],
        draw(g, s, t) {
          g.grid(1); g.axes({ at: [0, 0], xl: '负载 x', yl: '电流 y', xt: [1, 2, 3, 4, 5, 6], yt: [1, 2, 3, 4, 5, 6] }); const k = seg(t, 0, .8);
          PX.forEach((x, i) => { const p = s.a + s.b * x, r = (PY[i] - p) * k; if (Math.abs(r) > .01) g.rect(r > 0 ? x - Math.abs(r) : x, Math.min(p, p + r), Math.abs(r), Math.abs(r), { fill: 'red', fa: .16, c: 'red', w: 1.2, r: 0 }); g.line(x, p, x, PY[i], { c: 'red', w: 3 }); });
          g.line(-.4, s.a - .4 * s.b, 6.4, s.a + 6.4 * s.b, { c: 'blue', w: 4 }); PX.forEach((x, i) => g.dot(x, PY[i], { r: 7, c: 'ink', ring: 'white' })); g.text(6.35, s.a + 6.35 * s.b, 'ŷ = w₀ + w₁x', { c: 'blue', bold: 1, dy: s.b > .9 ? 26 : -20 });
        },
        info: s => `\\(E=\\frac12\\sum\\) 残差² = <b class="no">${fmt(E(s.a, s.b), 3)}</b>（能做到的最小值 ${fmt(E(...BEST), 3)}）`
      },
      {
        sec: 'A 直线', title: '把损失画成曲面',
        g: { q: R`把 \(E\) 画成 \((w_0,w_1)\) 上方的曲面，它有几个低谷？`, o: ['很多个，要看运气', '一个', '两个，一正一负'], a: 1, why: R`\(E\) 是 \(w_0,w_1\) 的二次函数，平方项系数为正，形状是一只开口向上的碗。只要 \(x_n\) 不全相同，碗底唯一。` },
        q: '不靠手拖，最小点怎么算出来？',
        body: R`每组 \((w_0,w_1)\) 对应碗上一个点，高度是 \(E\)。碗底处两个方向的坡度都是 0。只动一个变量、把其他当常数求出的坡度，叫<b>偏导数</b>：\[\frac{\partial E}{\partial w_0}=\sum_n(w_0+w_1x_n-y_n)=0\]\[\frac{\partial E}{\partial w_1}=\sum_n(w_0+w_1x_n-y_n)\,x_n=0\]两个方程两个未知数，解出：\[w_1=\frac{\sum_n(x_n-\bar x)(y_n-\bar y)}{\sum_n(x_n-\bar x)^2},\quad w_0=\bar y-w_1\bar x\]斜率正好是"协方差 ÷ x 的方差"。`,
        bodyS: '所有可能的直线摊在桌面上，每条直线是桌上一个点，它的损失是那里的高度，合起来就是一只碗。<br>找最好的直线，等于找<b>碗底</b>。站在碗底，往左右迈一小步、往前后迈一小步，都既不上坡也不下坡。这句话写成式子，就是两个方程，一解就有答案。',
        one: '碗底处两个偏导都为 0，解方程组就得到最优直线。', next: '特征一多，要解几十个方程。有没有统一的写法？',
        hard: R`由第一个方程：\(Nw_0+w_1\sum x_n=\sum y_n\)，除以 \(N\) 得 \(w_0=\bar y-w_1\bar x\)，即直线一定经过重心 \((\bar x,\bar y)\)。代入第二个方程：\[\sum_n\big(w_1(x_n-\bar x)-(y_n-\bar y)\big)x_n=0\]因为 \(\sum_n(x_n-\bar x)=0\) 且 \(\sum_n(y_n-\bar y)=0\)，可以把 \(x_n\) 换成 \(x_n-\bar x\) 而不改变等式，于是得到 \(w_1\) 的公式。`,
        ex: { q: R`数据 \((0,1),(1,2),(2,6)\)。求最小二乘直线和 \(E\)。`, s: [R`\(\bar x=1,\ \bar y=3\)`, R`\(\sum(x-\bar x)(y-\bar y)=(-1)(-2)+0+(1)(3)=5\)，\(\sum(x-\bar x)^2=2\)`, R`\(w_1=5/2=2.5\)，\(w_0=3-2.5=0.5\)`, R`残差 \(\hat y-y\)：\(-0.5,\ 1,\ -0.5\)，和为 0（检查通过）`], a: R`\(\hat y=0.5+2.5x\)，\(E=\frac12(0.25+1+0.25)=0.75\)` },
        scene: '3d', cam: { target: [.3, 0, .6], r: 12.2, th: -1.05, ph: .6 }, knobs: [...KW(4.4, 1.2), GO],
        init(s) { s.f = (x, y) => E(2 + x, .6 + y / 3.2) * .03; },
        build(w, s) {
          s.ax = [w.ground({ size: 7, step: 1 }), w.arrow([-3.3, -3.3, 0], [3.7, -3.3, 0], { c: 'blue', r: .025 }), w.arrow([-3.3, -3.3, 0], [-3.3, 3.7, 0], { c: 'green', r: .025 }), w.arrow([-3.3, -3.3, 0], [-3.3, -3.3, 2.9], { c: 'mut', r: .02 }), w.label('x', '\\(w_0\\)', [3.95, -3.3, 0], 'blue'), w.label('y', '\\(w_1\\)', [-3.3, 3.95, 0], 'green'), w.label('z', '\\(E\\)', [-3.1, -3.3, 2.75])];
          s.sf = w.surf(s.f, { x: [-3, 3], y: [-3, 3], n: 60, op: .8, colorBy: (x, y, z) => G2.mixHex('#dff3ea', '#d92d43', clamp(z / 3.2, 0, 1)) }); s.b0 = w.sphere([0, 0, 0], .15, { c: 'gold' }); s.st = w.line([[0, 0, 0], [0, 0, 1]], { c: 'gold', r: .02 }); const m = [BEST[0] - 2, (BEST[1] - .6) * 3.2]; s.mn = w.sphere([...m, s.f(...m)], .1, { c: 'green' }); s.lm = w.label('m', '碗底', [m[0], m[1], s.f(...m) - .3], 'green'); s.tx = w.arrow([0, 0, 0], [1, 0, 0], { c: 'blue', r: .035 }); s.ty = w.arrow([0, 0, 0], [0, 1, 0], { c: 'green', r: .035 }); /* 作答前：在正对镜头的竖直面上画数据点和当前这条直线 */
          const P = s.P2 = (x, y) => [.3 + .867 * (x - 2.9) * .8, .498 * (x - 2.9) * .8, y * .27]; s.res = PX.map(() => w.line([P(0, 0), P(0, 1)], { c: 'red', r: .016 })); s.ln = w.line([P(0, 0), P(1, 1)], { c: 'ink', r: .032 }); s.hd = w.label('h', '6 个数据点和当前这条直线（曲面猜完再画）', P(2.9, 13.6), 'dim'); s.pl = [s.ln, s.hd, ...s.res, ...PX.map((x, i) => w.sphere(P(x, PY[i]), .09, { c: 'blue' })), w.arrow(P(0, 0), P(6, 0), { c: 'mut', r: .018 }), w.arrow(P(0, 0), P(0, 12), { c: 'mut', r: .018 }), w.label('dx', '负载 x', P(6.6, 0)), w.label('dy', '电流 y', P(0, 12.7))];
        },
        tick(w, s) {
          const x = s.a - 2, y = (s.b - .6) * 3.2, z = s.f(x, y), h = .01, dx = (s.f(x + h, y) - s.f(x - h, y)) / (2 * h), dy = (s.f(x, y + h) - s.f(x, y - h)) / (2 * h); s.b0.at([x, y, z + .12]); s.st.set([[x, y, 0], [x, y, z + .1]]); const u = d => { const n = Math.hypot(1, d); return [.95 / n, .95 * d / n]; }, p = u(dx), q = u(dy); s.tx.set([x, y, z + .14], [x + p[0], y, z + .14 + p[1]]); s.ty.set([x, y, z + .14], [x, y + q[0], z + .14 + q[1]]); [s.mn, s.lm, s.sf, s.b0, s.st, s.tx, s.ty, ...s.ax].forEach(o => o.show(!s.locked)); s.pl.forEach(o => o.show(!!s.locked)); if (s.locked) { const P = s.P2, hat = X => s.a + s.b * X, pts = range(59, i => i / 10).filter(X => hat(X) >= 0 && hat(X) <= 12).map(X => P(X, hat(X))); if (pts.length > 1) s.ln.set(pts); PX.forEach((X, i) => s.res[i].set([P(X, PY[i]), P(X, clamp(hat(X), 0, 12))])); }
        },
        info: s => `坡度：\\(\\partial E/\\partial w_0\\) = <b>${fmt(sum(PX.map((x, i) => s.a + s.b * x - PY[i])))}</b>，\\(\\partial E/\\partial w_1\\) = <b>${fmt(sum(PX.map((x, i) => (s.a + s.b * x - PY[i]) * x)))}</b>。两个箭头都放平时到达碗底。`
      },
      {
        sec: 'B 矩阵', title: '设计矩阵：一次写下所有预测',
        q: '特征一多，要解几十个方程。有没有统一的写法？',
        body: R`把一个输入变成一行数 \(\boldsymbol\phi(x)=(1,x)\)，叫这个输入的<b>特征</b>（features）。全部 \(N\) 个输入摞起来就是<b>设计矩阵</b> \(\boldsymbol\Phi\)，一行一个样本，一列一个特征：\[\underbrace{\hat{\mathbf y}}_{N\times1}=\underbrace{\boldsymbol\Phi}_{N\times M}\ \underbrace{\mathbf w}_{M\times1}\]损失随之变成一行：\[E(\mathbf w)=\frac12\|\boldsymbol\Phi\mathbf w-\mathbf y\|^2\]\(M\) 是特征的个数。切换下面的特征，看矩阵多出一列，直线变成曲线。`,
        bodyS: '做一张<b>表格</b>：每行是一次测量，每列是一种"配料"（常数 1、负载 x、x 的平方）。权重是配方：每种配料放几克。<br>一行乘以配方再加起来，就是那次测量的预测。高亮的那一行走到哪，右图对应的点就亮到哪。多加一种配料，只是表格多一列，算法一点不变。',
        one: '每行一个样本，每列一个特征，预测 = Φw。', next: '损失是向量 w 的函数，怎么对一个向量求导？',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '特征', opts: [[1, '1'], [2, '1, x'], [3, '1, x, x²']], val: 2 }],
        draw(g, s, t) {
          const F = PX.map(x => range(s.m, j => x ** j)), w = L.ridge(F, PY), n = Math.floor(t / 1.1) % 6, yh = mul(F, w), hd = ['1', 'x', 'x²'].slice(0, s.m), c = .8; s.w = w;
          g.text(.3, 7.55, '设计矩阵 Φ', { bold: 1, align: 'left' }); g.table(.3, 7.2, [hd, ...F.map(r => r.map(v => fmt(v, 1)))], { cw: c, rh: .52, head: true, hl: (i) => i === n + 1 ? 'gold' : null, fs: 14 }); const x1 = .3 + s.m * c + .4; g.text(x1 - .2, 5.4, '×', { bold: 1, fs: 20 }); g.text(x1 + .4, 7.05, 'w', { bold: 1, c: 'purple' }); g.table(x1, 6.68, w.map(v => [fmt(v)]), { cw: .8, rh: .52, hl: () => 'purple', fs: 14 }); g.text(x1 + 1, 5.4, '=', { bold: 1, fs: 20 }); g.text(x1 + 1.6, 7.05, 'ŷ', { bold: 1, c: 'blue' }); g.table(x1 + 1.2, 6.68, yh.map(v => [fmt(v)]), { cw: .8, rh: .52, hl: i => i === n ? 'gold' : null, fs: 14 });
          g.text(g.narrow ? .1 : 2.6, 2.55, `第 ${n + 1} 行：${g.narrow ? '\n' : ' '}` + F[n].map((v, j) => `${fmt(v, 1)}×${w[j] < 0 ? '(' + fmt(w[j]) + ')' : fmt(w[j])}`).join(' + ') + ` = ${fmt(yh[n])}`, { c: 'gold', bold: 1, fs: g.narrow ? 12 : 15, align: g.narrow ? 'left' : undefined }); g.text(2.6, 1.95, `真实值 ${fmt(PY[n])}，残差 ${fmt(yh[n] - PY[n])}`, { c: 'mut', fs: 14 });
          const p = L.P(g, [.56, .02, 1, .72], { title: '预测 ŷ = Φw', x: [0, 6], y: [0, 6.4], xt: [1, 2, 3, 4, 5], yt: [2, 4, 6], xl: 'x', yl: 'y', pad: { r: 22 } }); p.plot(x => pv(w, x), 0, 5.8, { c: 'blue', w: 3.5 }); PX.forEach((x, i) => { p.line(x, PY[i], x, yh[i], { c: 'red', w: 2 }); p.dot(x, PY[i], { r: 5, c: 'ink' }); }); p.dot(PX[n], yh[n], { r: 8, c: 'gold', ring: 'ink' });
        },
        info: s => s.w ? `\\(\\boldsymbol\\Phi\\) 是 6 × ${s.m}，\\(\\mathbf w=${LA.tex(s.w)}\\)` : ''
      },
      {
        sec: 'B 矩阵', title: '对向量求导：只需两条规则',
        why: ['损失函数的自变量是一整个向量，得知道往哪边走会变小。', '把每个分量的偏导排成一列，就是梯度；两条规则够用全课。', '日常：站在山坡上，梯度箭头指向最陡的上坡｜工业现场：神经网络训练时每一步都在算梯度'],
        q: '损失是向量 w 的函数，怎么对一个向量求导？',
        body: R`<b>梯度</b> \(\nabla f\) 是把各个偏导排成的向量，指向 \(f\) 上升最快的方向，和等高线垂直。先看数字：\(f(\mathbf w)=3w_1+2w_2\)，两个偏导是 3 和 2，所以 \(\nabla f=(3,2)^\top\)，就是系数本身。记住两条规则（\(\mathbf A\) 对称）：\[\nabla_{\mathbf w}(\mathbf a^\top\mathbf w)=\mathbf a\]\[\nabla_{\mathbf w}(\mathbf w^\top\mathbf A\mathbf w)=2\mathbf A\mathbf w\]它们就是 \((ax)'=a\) 和 \((ax^2)'=2ax\) 的向量版。拖动点，看箭头始终和等高线垂直。`,
        bodyS: '地形图上一圈圈的线是等高线。站在任何一点，<b>最陡的上坡方向</b>总是正对着下一条等高线，和脚下这条线垂直。梯度就是那个方向的箭头，坡越陡箭头越长。<br>切到"斜面"，箭头处处一样；切到"碗"，离碗底越远箭头越长，到碗底缩成 0。',
        one: '线性项的梯度是系数，二次项的梯度是 2Aw。', next: '用这两条规则，最小二乘的解一行就能写出来。',
        ex: { q: R`\(f(\mathbf w)=\mathbf w^\top\begin{bmatrix}2&1\\1&3\end{bmatrix}\mathbf w\)。在 \(\mathbf w=(1,2)^\top\) 处求梯度，用展开式验证。`, s: [R`规则：\(2\mathbf A\mathbf w=2\begin{bmatrix}2+2\\1+6\end{bmatrix}=\begin{bmatrix}8\\14\end{bmatrix}\)`, R`展开：\(f=2w_1^2+2w_1w_2+3w_2^2\)`, R`\(\partial f/\partial w_1=4w_1+2w_2=8\)，\(\partial f/\partial w_2=2w_1+6w_2=14\)`], a: R`\(\nabla f=(8,14)^\top\)，两种算法一致` },
        drag: '拖动蓝点', scene: '2d', view: { x: [-3.4, 3.4], y: [-2.7, 2.7] }, knobs: [{ type: 'chips', k: 'm', label: '函数', opts: [['q', '碗 wᵀAw'], ['l', '斜面 aᵀw']], val: 'q' }], init(s) { s.p = [1.6, 1.1]; s.A = [[1, .5], [.5, 1.6]]; s.v = [1.2, .8]; },
        draw(g, s) {
          const q = s.m === 'q', f = (x, y) => q ? dot([x, y], mul(s.A, [x, y])) : dot(s.v, [x, y]), G = L.memo(s, 'G', [s.m], () => L.grid(f, [-3.4, 3.4], [-2.7, 2.7], 60)), gr = q ? scale(mul(s.A, s.p), 2) : s.v, k = q ? .22 : .8; L.hp(g, G, 'green', .6, 1, 0, { lo: q ? 0 : -6, hi: q ? 16 : 6 }); L.contour(g, G, q ? [.5, 1.5, 3, 5, 8, 12] : range(11, i => -5 + i), { c: 'white', w: 2 }); L.contour(g, Object.assign({}, G, { _s: null }), f(...s.p), { c: 'gold', w: 3.5 });
          g.arrow(s.p[0], s.p[1], s.p[0] + gr[0] * k, s.p[1] + gr[1] * k, { c: 'red', w: 5, label: '∇f' }); g.handle('p', s.p, { c: 'blue', label: 'w', dy: 24 }); s.r = { f: f(...s.p), gr, nu: [0, 1].map(i => { const h = 1e-4, a = s.p.slice(), b = s.p.slice(); a[i] += h; b[i] -= h; return (f(...a) - f(...b)) / (2 * h); }) }; g.text(-3.2, 2.45, q ? 'A = [1  0.5; 0.5  1.6]' : 'a = (1.2, 0.8)', { align: 'left', bold: 1, fs: 16 });
        },
        info: s => s.r ? `f = ${fmt(s.r.f)}，规则给出 ∇f = (<b class="no">${s.r.gr.map(v => fmt(v)).join(', ')}</b>)，数值差分 (${s.r.nu.map(v => fmt(v)).join(', ')})` : ''
      },
      {
        sec: 'B 矩阵', title: '正规方程：一行解出最优权重',
        q: '用两条求导规则，最小二乘的解长什么样？',
        body: R`把损失展开，再逐项求导，令梯度为零：\[\begin{aligned}E&=\tfrac12\mathbf w^\top\boldsymbol\Phi^\top\boldsymbol\Phi\mathbf w-\mathbf y^\top\boldsymbol\Phi\mathbf w+\tfrac12\mathbf y^\top\mathbf y\\\nabla E&=\boldsymbol\Phi^\top\boldsymbol\Phi\mathbf w-\boldsymbol\Phi^\top\mathbf y=\mathbf 0\end{aligned}\]得到<b>正规方程</b>和它的解（各列线性无关时）：\[\boxed{\hat{\mathbf w}=(\boldsymbol\Phi^\top\boldsymbol\Phi)^{-1}\boldsymbol\Phi^\top\mathbf y}\]几何含义：\(\boldsymbol\Phi^\top(\mathbf y-\boldsymbol\Phi\mathbf w)=\mathbf 0\)，即残差向量和每一列都垂直。\(\hat{\mathbf y}\) 是 \(\mathbf y\) 在列空间上的投影。`,
        bodyS: '三次测量的结果 y 是空间里的一个点。模型能给出的所有预测，只能落在一张<b>斜放的桌面</b>上，而 y 悬在桌面上方。<br>桌面上离它最近的点在哪？正下方，也就是垂线的垂足。拖动两个旋钮，让红线和桌面垂直，长度就最短。正规方程说的就是"垂直"这两个字。',
        one: '最优预测是 y 在列空间上的投影，残差与各列垂直。', next: '只有直线太死板。想拟合曲线，要换算法吗？',
        ex: { q: R`数据 \((0,1),(1,2),(2,6)\)，用正规方程拟合直线。`, s: [R`\(\boldsymbol\Phi=\begin{bmatrix}1&0\\1&1\\1&2\end{bmatrix}\)，\(\boldsymbol\Phi^\top\boldsymbol\Phi=\begin{bmatrix}3&3\\3&5\end{bmatrix}\)，\(\boldsymbol\Phi^\top\mathbf y=\begin{bmatrix}9\\14\end{bmatrix}\)`, R`行列式 \(15-9=6\)，逆 \(=\frac16\begin{bmatrix}5&-3\\-3&3\end{bmatrix}\)`, R`\(\hat{\mathbf w}=\frac16\begin{bmatrix}45-42\\-27+42\end{bmatrix}=\begin{bmatrix}0.5\\2.5\end{bmatrix}\)`], a: R`\(\hat y=0.5+2.5x\)，和第 2 步的公式一致` },
        mis: R`直接把 \((\boldsymbol\Phi^\top\boldsymbol\Phi)^{-1}\) 拆成 \(\boldsymbol\Phi^{-1}\boldsymbol\Phi^{-\top}\)——\(\boldsymbol\Phi\) 通常不是方阵，没有逆，不能拆。`,
        scene: '3d', cam: { target: [.55, 1, 1.1], r: 7.4, th: -1.15, ph: .42 }, knobs: [{ k: 'a', label: '\\(w_0\\)', min: -1, max: 4, step: .1, val: 3 }, { k: 'b', label: '\\(w_1\\)', min: -1, max: 4, step: .1, val: .4 }, { type: 'button', label: '跳到垂足', on(s) { s.a = .5; s.b = 2.5; } }],
        init(s) { s.k = .42; s.y = [1, 2, 6]; },
        build(w, s) {
          const k = s.k, c1 = [1, 1, 1], c2 = [0, 1, 2], P = (a, b) => range(3, i => k * (a * c1[i] + b * c2[i])); s.P = P; w.ground({ size: 6, step: 1, z: -.6 }); w.poly([P(-1.4, -1), P(4.6, -1), P(2.6, 3.2), P(-2.4, 3.2)], { c: 'sky', op: .38 }); w.arrow([0, 0, 0], P(1.6, 0), { c: 'blue', r: .03 }); w.arrow([0, 0, 0], P(0, 1.6), { c: 'green', r: .03 }); w.label('c1', '\\(\\boldsymbol\\phi_1\\)（全 1 列）', LA.add(P(1.6, 0), [.1, -.2, 0]), 'blue'); w.label('c2', '\\(\\boldsymbol\\phi_2\\)（x 列）', LA.add(P(0, 1.6), [-.1, 0, .2]), 'green');
          const Y = s.y.map(v => v * k); s.Y = Y; w.arrow([0, 0, 0], Y, { c: 'ink', r: .035 }); w.label('y', '\\(\\mathbf y\\)', LA.add(Y, [0, 0, .22]), 'dark'); s.h = w.arrow([0, 0, 0], [1, 0, 0], { c: 'purple', r: .035 }); s.r = w.cyl([0, 0, 0], [0, 0, 1], .028, { c: 'red' }); s.lh = w.label('h', '\\(\\hat{\\mathbf y}\\)', [0, 0, 0]); s.lr = w.label('r', '残差', [0, 0, 0], 'red');
        },
        tick(w, s) { const h = s.P(s.a, s.b); s.h.set([0, 0, 0], h); s.r.set(h, s.Y); s.lh.at(LA.add(h, [.12, -.1, -.18])); s.lr.at(LA.lerp(h, s.Y, .5)); },
        info: s => { const r = range(3, i => s.y[i] - s.a - s.b * i), d1 = sum(r), d2 = r[1] + 2 * r[2]; return `残差 = (${r.map(v => fmt(v, 1)).join(', ')})，长度 <b class="no">${fmt(LA.norm(r))}</b><br>和两列点乘：${fmt(d1, 1)}、${fmt(d2, 1)}（都为 0 时垂直）`; }
      },
      {
        sec: 'C 曲线', title: '基函数：把 x 换成一组函数值',
        g: { q: '用 9 次多项式拟合 10 个点。训练误差和新数据上的误差会怎样？', o: ['两个误差都很小', '训练很小，新数据上很大', '两个都会很大，次数太高，连这 10 个点也拟合不上'], a: 1, why: '9 次多项式有 10 个系数，能穿过全部 10 个点，连噪声也一起背下来，点与点之间就剧烈摆动。这正是第 2 章的过拟合。' },
        why: ['真实规律很少是直线。', '把 x 换成一组函数值再做线性回归，算法一行不改就能拟合曲线。', '日常：气温随一年四季弯曲变化｜工业现场：电机效率随转速先升后降'],
        q: '想拟合曲线，要换算法吗？',
        body: R`不用。选一组固定的<b>基函数</b> \(\phi_j\)，把 \(x\) 变成一行新特征：\[\hat y(x)=\sum_{j}w_j\,\phi_j(x)=\mathbf w^\top\boldsymbol\phi(x)\]多项式就是 \(\phi_j(x)=x^j\)，也可以用小鼓包 \(e^{-(x-c_j)^2/2\ell^2}\)。"线性"指对<b>权重</b> \(\mathbf w\) 线性，对 \(x\) 可以弯。所以正规方程照用，只换 \(\boldsymbol\Phi\)。<br>次数 \(M\) 是超参数：太小欠拟合，太大过拟合。右图用 200 个新数据算测试误差。`,
        bodyS: '几块积木：平板、斜坡、弧形、S 形……权重决定每块用多高，叠起来就是曲线。积木是弯的，但<b>"叠加"这件事本身是直来直去的</b>，所以解法不变。<br>积木种类太多，曲线就开始扭来扭去，只为讨好每一个点。拖动次数，看右图里两条误差线何时分道扬镳。',
        one: '换特征不换算法；次数越高越灵活，也越容易过拟合。', next: '能不能留着高次数，又不让它乱扭？',
        scene: '2d', view: V, knobs: [{ k: 'M', label: '多项式次数 \\(M\\)', min: 0, max: 9, step: 1, val: 3 }],
        draw(g, s, t) {
          const M = s.locked ? 1 : s.M, w = FM[M].w, p = L.P(g, [0, 0, .58, 1], { title: `10 个训练点，次数 M = ${M}`, x: [-1.1, 1.1], y: [-2.1, 2.1], xt: [-1, 0, 1], yt: [-2, -1, 0, 1, 2], xl: 'x' }); p.plot(ft, -1, 1, { c: 'green', w: 2, dash: true }); p.clip(() => p.plot(x => pv(w, x), -1.05, 1.05, { c: 'blue', w: 3.5, n: 300 })); D0.X.forEach((x, i) => p.dot(x, D0.y[i], { r: 6, c: 'red', ring: 'white' })); p.text(1.05, -1.9, '绿虚线：真实规律', { align: 'right', c: 'green' });
          const q = L.P(g, [.61, 0, 1, 1], { title: '误差（均方根）', x: [-.4, 9.5], y: [0, 1.15], xt: [0, 3, 6, 9], yt: [0, .5, 1], xl: 'M' }); if (s.locked) { q.text(4.5, .6, '先猜一猜', { c: 'mut' }); return; } const k = seg(t, 0, 1.5), n = Math.max(2, Math.round(10 * k)); q.path(range(n, i => [i, Math.min(1.13, FM[i].tr)]), { c: 'blue', w: 3 }); q.path(range(n, i => [i, Math.min(1.13, FM[i].te)]), { c: 'red', w: 3 }); q.dot(M, FM[M].tr, { r: 7, c: 'blue', ring: 'ink' }); q.dot(M, Math.min(1.13, FM[M].te), { r: 7, c: 'red', ring: 'ink' }); q.text(5.2, .98, '新数据', { c: 'red', bold: 1 }); q.text(1.6, .07, '训练', { c: 'blue', bold: 1, dx: 30 });
        },
        info: s => `M = ${s.M}：训练误差 <b>${fmt(FM[s.M].tr, 3)}</b>，新数据误差 <b class="no">${fmt(FM[s.M].te, 3)}</b>；最大的权重 |w| = ${fmt(Math.max(...FM[s.M].w.map(Math.abs)), 1)}`
      },
      {
        sec: 'C 曲线', title: '岭回归：给权重套上缰绳',
        q: '能不能留着高次数，又不让它乱扭？',
        body: R`曲线乱扭时，权重都大得离谱（一正一负互相抵消）。那就在损失里加一项，嫌弃大的权重：\[E(\mathbf w)=\frac12\|\boldsymbol\Phi\mathbf w-\mathbf y\|^2+\frac\lambda2\|\mathbf w\|^2\]同样求导令零：\(\boldsymbol\Phi^\top\boldsymbol\Phi\mathbf w-\boldsymbol\Phi^\top\mathbf y+\lambda\mathbf w=\mathbf 0\)，得到<b>岭回归</b>（ridge）：\[\hat{\mathbf w}=(\boldsymbol\Phi^\top\boldsymbol\Phi+\lambda\mathbf I)^{-1}\boldsymbol\Phi^\top\mathbf y\]\(\lambda\) 越大越平。\(\lambda>0\) 时括号里总可逆。这里的 \(\lambda\) 是超参数，和特征值无关，用验证集挑。`,
        bodyS: '给每个权重拴一根<b>橡皮筋</b>，另一头钉在 0。数据拉着权重往外跑，橡皮筋往回拽。\\(\\lambda\\) 是橡皮筋的硬度。<br>太软，等于没拴，曲线照样乱扭；太硬，权重全被拽到 0，曲线变成一条趴着的线。中间某处最好，下排柱子高矮适中，新数据误差落到谷底。',
        one: '岭回归在 ΦᵀΦ 上加 λI，压住权重，减轻过拟合。', next: '平方误差和平方惩罚看着像拍脑袋定的，有概率上的理由吗？',
        ex: { q: R`只有一个权重：\(\hat y=wx\)，数据 \((1,2),(2,3)\)。求 \(\lambda=0\) 和 \(\lambda=3\) 的解。`, s: [R`\(\boldsymbol\Phi^\top\boldsymbol\Phi=1+4=5\)，\(\boldsymbol\Phi^\top\mathbf y=2+6=8\)`, R`\(\lambda=0\)：\(8/5=1.6\)；\(\lambda=3\)：\(8/(5+3)=1\)`], a: R`1.6 被拉小到 1` },
        note: R`实际使用时通常不惩罚截距 \(w_0\)。把惩罚换成 \(\sum|w_j|\) 叫 Lasso，会让一部分权重正好变成 0，但没有闭式解。`,
        scene: '2d', view: V, knobs: [{ k: 'i', label: '\\(\\ln\\lambda\\)', min: 0, max: 30, step: 1, val: 0, fmt: v => fmt(LL[v], 1) }],
        draw(g, s, t) {
          const r = RL[s.i], p = L.P(g, [0, 0, .56, .62], { title: 'M = 9 的多项式', x: [-1.1, 1.1], y: [-2.1, 2.1], xt: [-1, 0, 1], yt: [-2, 0, 2], xl: 'x' }); p.plot(ft, -1, 1, { c: 'green', w: 2, dash: true }); p.clip(() => p.plot(x => pv(r.w, x), -1.05, 1.05, { c: 'blue', w: 3.5, n: 300 })); D0.X.forEach((x, i) => p.dot(x, D0.y[i], { r: 6, c: 'red', ring: 'white' }));
          const b = g.panel(0, .65, .56, 1, { title: '十个权重（截断到 ±12）', x: [-.6, 9.6], y: [-13, 13] }); b.line(-.5, 0, 9.5, 0, { c: 'mut', w: 1.2 }); r.w.forEach((v, j) => { const h = clamp(v, -12, 12); b.rect(j - .32, Math.min(0, h), .64, Math.abs(h), { fill: 'purple', fa: .75, c: null, r: 2 }); });
          const q = L.P(g, [.59, 0, 1, 1], { title: '误差（超过 1 的截断）', x: [LL[0] - .4, LL[30] + .4], y: [0, 1.0], xt: [-20, -10, 0], yt: [0, .5, 1], xl: 'ln λ' }); q.path(LL.map((l, i) => [l, Math.min(.98, RL[i].tr)]), { c: 'blue', w: 3 }); q.path(LL.map((l, i) => [l, Math.min(.98, RL[i].te)]), { c: 'red', w: 3 }); q.line(LL[s.i], 0, LL[s.i], .97, { c: 'mut', dash: true, w: 1.5 }); q.dot(LL[s.i], RL[s.i].tr, { r: 7, c: 'blue', ring: 'ink' }); q.dot(LL[s.i], Math.min(.98, RL[s.i].te), { r: 7, c: 'red', ring: 'ink' }); q.text(-17.6, .86, '新数据', { c: 'red', bold: 1 }); q.text(-16.5, .12, '训练', { c: 'blue', bold: 1 });
        },
        info: s => `\\(\\lambda\\) = ${Math.exp(LL[s.i]).toPrecision(2)}，\\(\\|\\mathbf w\\|\\) = <b>${fmt(LA.norm(RL[s.i].w), 1)}</b>，新数据误差 <b class="no">${fmt(RL[s.i].te, 3)}</b>（最小 ${fmt(Math.min(...RL.map(r => r.te)), 3)}）`
      },
      {
        sec: 'D 概率误差', title: '最小二乘 = 高斯噪声下的 MLE',
        why: ['"为什么要用平方"需要一个理由。', '写成概率模型，就能套用第 3 章的 MLE 和 MAP，还能给出误差范围。', '日常：秤每次读数都有一点钟形的抖动｜工业现场：传感器手册给的 ±σ，正好填进这个模型'],
        q: '平方误差是拍脑袋定的吗？',
        body: R`假设 \(y=\mathbf w^\top\boldsymbol\phi(x)+\varepsilon\)，噪声 \(\varepsilon\sim\mathcal N(0,\sigma^2)\)。也就是说，每个 \(x\) 处竖着一条钟形曲线，中心在直线上。各点独立，负对数似然为：\[-\ln p(\mathbf y\mid\mathbf w)=\frac1{2\sigma^2}\sum_n(y_n-\mathbf w^\top\boldsymbol\phi_n)^2+\frac N2\ln(2\pi\sigma^2)\]第二项和 \(\mathbf w\) 无关，所以 <b>MLE 就是最小二乘</b>。再加先验 \(\mathbf w\sim\mathcal N(\mathbf 0,\tau^2\mathbf I)\)，多出 \(\frac{1}{2\tau^2}\|\mathbf w\|^2\)，<b>MAP 就是岭回归</b>，且 \(\lambda=\sigma^2/\tau^2\)。`,
        bodyS: '直线像一根晾衣绳，每个位置上都挂着一座<b>侧躺的小钟形山</b>。数据点落在山顶附近，说明这条线解释得好；落在山脚，说明"按这条线，几乎不可能看到这个点"。<br>让所有点都尽量站在高处，等于让竖直偏差的平方和最小。两种说法，同一条线。',
        one: '平方误差来自高斯噪声，平方惩罚来自高斯先验。', next: '只挑一条最好的线，等于装作毫无疑问。不确定性去哪了？',
        hard: R`MAP 的推导：\[\begin{aligned}-\ln p(\mathbf w\mid\mathbf y)&=\frac1{2\sigma^2}\|\boldsymbol\Phi\mathbf w-\mathbf y\|^2+\frac1{2\tau^2}\|\mathbf w\|^2+c\\&=\frac1{\sigma^2}\Big(\frac12\|\boldsymbol\Phi\mathbf w-\mathbf y\|^2+\frac{\sigma^2}{2\tau^2}\|\mathbf w\|^2\Big)+c\end{aligned}\]括号里正是岭回归的损失。噪声方差的 MLE：对 \(\sigma^2\) 求导令零，得 \(\hat\sigma^2=\frac1N\sum_n(y_n-\hat{\mathbf w}^\top\boldsymbol\phi_n)^2\)，即残差平方的平均。`,
        scene: '2d', view: { x: [-1.4, 7.8], y: [-.9, 6.5] }, knobs: [...KW(2.2, .3), { k: 'sg', label: '噪声 \\(\\sigma\\)', min: .2, max: 1.6, step: .05, val: .7 }],
        draw(g, s, t) {
          const f = x => s.a + s.b * x, K = .95; g.axes({ at: [0, 0], xl: 'x', yl: 'y', xt: [1, 2, 3, 4, 5, 6], yt: [2, 4, 6] }); g.line(-.4, f(-.4), 6.6, f(6.6), { c: 'blue', w: 3.5 }); let ll = 0;
          PX.forEach((x, i) => { const m = f(x), h = gauss(PY[i], m, s.sg), k = seg(t, i * .15, i * .15 + .5); ll += Math.log(h); const P = range(41, j => { const y = m - 3 * s.sg + 6 * s.sg * j / 40; return [x + gauss(y, m, s.sg) * K * k, y]; }); g.path(P, { c: 'purple', w: 2, fill: 'purple', fa: .1 }); g.line(x, m - 3 * s.sg, x, m + 3 * s.sg, { c: 'line', w: 1 }); g.line(x, PY[i], x + h * K * k, PY[i], { c: 'red', w: 3.5 }); g.dot(x, PY[i], { r: 6, c: 'ink', ring: 'white' }); }); s.r = { ll, e: E(s.a, s.b) }; g.text(g.narrow ? .45 : -.9, 6.15, '红线 = 该点的密度高度', { align: 'left', c: 'red', bold: 1 });
        },
        info: s => s.r ? `残差平方和的一半 E = <b>${fmt(s.r.e)}</b>，对数似然 = <b class="no">${fmt(s.r.ll)}</b>。固定 σ 时，E 越小似然越大。` : ''
      },
      {
        sec: 'D 概率误差', title: '贝叶斯线性回归',
        g: { q: '只看到 1 个数据点时，贝叶斯线性回归给出的直线会是什么样？', o: ['算不出来，起码要有 2 个点', '一条，正好过这个点', '很多条，大多从这个点附近穿过，方向各异'], a: 2, why: '一个点能定住"经过哪里"，定不住方向。先验补上了缺的信息，所以照样能算，只是方向上还很不确定。' },
        q: '不确定性去哪了？',
        body: R`先验和似然都是高斯，后验仍是高斯。按第 4 章"精度相加"：\[p(\mathbf w\mid\mathbf y)=\mathcal N(\mathbf w\mid\mathbf m_N,\mathbf S_N)\]\[\mathbf S_N^{-1}=\frac1{\tau^2}\mathbf I+\frac1{\sigma^2}\boldsymbol\Phi^\top\boldsymbol\Phi,\qquad\mathbf m_N=\frac1{\sigma^2}\mathbf S_N\boldsymbol\Phi^\top\mathbf y\]左图是权重空间，一个点就是一条直线；右图画出从后验里随机抽的 12 条直线。数据每多一个，左边的椭圆缩一圈，右边的线束收紧一点。\(\mathbf m_N\) 就是岭回归的解。`,
        bodyS: '一开始什么都没见过，心里装着<b>一大把乱糟糟的直线</b>。来一个数据点，不经过它附近的线都被淘汰；再来一个，方向也定下来大半。<br>左边的椭圆是"还剩哪些候选"的地图。点按钮一个一个喂数据，看椭圆缩小，右边那把线越收越紧，但永远不会只剩一条。',
        one: '后验是一整族直线，数据越多越集中。', next: '用这一族线去预测，误差范围怎么给？',
        hard: R`指数里和 \(\mathbf w\) 有关的项：\[-\frac1{2\sigma^2}\|\boldsymbol\Phi\mathbf w-\mathbf y\|^2-\frac1{2\tau^2}\|\mathbf w\|^2\]二次项：\(-\frac12\mathbf w^\top\big(\frac1{\sigma^2}\boldsymbol\Phi^\top\boldsymbol\Phi+\frac1{\tau^2}\mathbf I\big)\mathbf w\)；一次项：\(\frac1{\sigma^2}\mathbf w^\top\boldsymbol\Phi^\top\mathbf y\)。对照高斯的指数 \(-\frac12\mathbf w^\top\mathbf S^{-1}\mathbf w+\mathbf w^\top\mathbf S^{-1}\mathbf m\)，逐项相等就得到 \(\mathbf S_N,\mathbf m_N\)。这一招叫<b>配方</b>。`,
        ex: { q: R`\(\hat y=wx\)，\(\sigma^2=1\)，先验 \(w\sim\mathcal N(0,1)\)，数据 \((1,2),(2,3)\)。求后验。`, s: [R`精度：\(1+(1^2+2^2)=6\)，方差 \(\frac16\)`, R`\(m=\frac16(1\times2+2\times3)=\frac86\)`], a: R`\(w\sim\mathcal N(1.333,\ 0.167)\)。MLE 是 1.6，被先验拉向 0` },
        scene: '2d', view: V, knobs: [{ type: 'button', label: '加一个数据点', on(s) { if (s.n < 12) s.n++; } }, { type: 'button', label: '清空', on(s) { s.n = 0; } }],
        init(s) { const r = rng(21); s.n = 1; s.X = range(12, () => -1 + 2 * r()); s.Y = s.X.map(x => -.25 + .6 * x + r.n(0, .2)); s.z = range(12, () => [r.n(), r.n()]); s.m = [0, 0]; s.S = [[.5, 0], [0, .5]]; },
        draw(g, s, t, dt) {
          const n = s.locked ? 0 : s.n, F = range(n, i => [1, s.X[i]]), sn = .04, P = [[2, 0], [0, 2]]; F.forEach(f => [0, 1].forEach(a => [0, 1].forEach(b => { P[a][b] += f[a] * f[b] / sn; }))); const S = inv(P), m = mul(S, [0, 1].map(a => sum(F.map((f, i) => f[a] * s.Y[i])) / sn)); s.r = { S, m }; const k = 1 - Math.exp(-dt * 5); s.m = LA.lerp(s.m, m, k); s.S = s.S.map((r, i) => LA.lerp(r, S[i], k)); const C = LA.chol(s.S);
          const p = L.P(g, [0, .1, .48, .9], { title: '权重空间：剩下的候选', x: [-1.6, 1.6], y: [-1.6, 1.6], xt: [-1, 0, 1], yt: [-1, 0, 1], xl: 'w₀', yl: 'w₁' }), W = s.z.map(z => add(s.m, mul(C, z))); p.clip(() => { [1, 2].forEach(q => p.cov(s.m, s.S, q, { c: 'purple', w: 3 - q * .6, fill: 'purple', fa: .1 })); if (!s.locked) W.forEach((w, i) => p.dot(...w, { r: 4, c: L.CC[i % 6] })); }); if (!s.locked) p.cross(-.25, .6, { c: 'ink', w: 3 });
          const q = L.P(g, [.52, .1, 1, .9], { title: `数据空间：看过 ${s.locked ? 1 : n} 个点`, x: [-1.1, 1.1], y: [-1.6, 1.6], xt: [-1, 0, 1], yt: [-1, 0, 1], xl: 'x', yl: 'y' }); if (!s.locked) q.clip(() => W.forEach((w, i) => q.line(-1.1, w[0] - 1.1 * w[1], 1.1, w[0] + 1.1 * w[1], { c: L.CC[i % 6], w: 1.8, a: .75 }))); range(s.locked ? 1 : n).forEach(i => q.dot(s.X[i], s.Y[i], { r: i === n - 1 ? 8 : 6, c: 'ink', ring: 'white' })); if (!s.locked) g.text(2.4, .4, '✕ 是造数据用的真实权重', { c: 'mut' });
        },
        info: s => s.r ? `\\(\\mathbf m_N=${LA.tex(s.r.m)}\\)，标准差 ${fmt(Math.sqrt(s.r.S[0][0]), 3)}、${fmt(Math.sqrt(s.r.S[1][1]), 3)}` : ''
      },
      {
        sec: 'D 概率误差', title: '预测分布：知道哪里该没把握',
        q: '用这一族线去预测，误差范围怎么给？',
        body: R`把所有 \(\mathbf w\) 按后验加权平均，得到<b>预测分布</b>：\[p(y^*\mid x^*,\mathbf y)=\mathcal N\big(\mathbf m_N^\top\boldsymbol\phi_*,\ \sigma_*^2\big)\]\[\sigma_*^2=\underbrace{\sigma^2}_{\text{测量噪声}}+\underbrace{\boldsymbol\phi_*^\top\mathbf S_N\boldsymbol\phi_*}_{\text{权重没定死}}\]其中 \(\boldsymbol\phi_*=\boldsymbol\phi(x^*)\)。第一部分是数据本身的抖动，再多数据也消不掉；第二部分在数据稀少处变大，数据多了就缩小。画面用 3 次多项式，蓝带是 ±2 个 \(\sigma_*\)。`,
        bodyS: '有经验的师傅会说："这个负载我天天见，误差不到半安；那个负载没试过，<b>我说不准</b>。"<br>蓝带就是这句话的图。数据密的地方带子窄，数据外面带子像喇叭一样张开。拖动点，把几个点拉到一边，看另一边的带子怎么迅速变宽。',
        one: '预测方差 = 噪声 + 权重的不确定；离数据远就变宽。', next: '误差总归有。它到底由哪几部分组成？',
        ex: { q: R`接上一步：\(w\sim\mathcal N(\frac43,\frac16)\)，\(\sigma^2=1\)。预测 \(x^*=2\) 处的 \(y^*\)。`, s: [R`均值 \(\frac43\times2=2.667\)`, R`方差 \(1+2\times\frac16\times2=1.667\)`], a: R`\(\mathcal N(2.667,\ 1.667)\)，标准差约 1.29，比噪声的 1 大` },
        drag: '拖动数据点', scene: '2d', view: { x: [-3.4, 3.4], y: [-2.7, 2.7] }, knobs: [{ k: 'sg', label: '噪声 \\(\\sigma\\)', min: .05, max: .8, step: .05, val: .25 }], init(s) { s.P = [[-1.6, -.9], [-1, -.3], [-.4, .4], [.3, .9], [.9, .7]]; },
        draw(g, s) {
          const M = 3, ph = x => L.poly(x / 2, M), F = s.P.map(p => ph(p[0])), v = s.sg ** 2, A = mul(tr(F), F).map((r, i) => r.map((x, j) => x / v + (i === j ? .25 : 0))), S = inv(A), m = mul(S, scale(mul(tr(F), s.P.map(p => p[1])), 1 / v)), f = x => dot(m, ph(x)), sd = x => { const p = ph(x); return Math.sqrt(v + dot(p, mul(S, p))); }; s.f = f; s.sd = sd; g.axes({ xl: 'x', yl: 'y' }); const xs = linspace(-3.3, 3.3, 90); g.clip(() => { g.poly([...xs.map(x => [x, f(x) + 2 * sd(x)]), ...xs.slice().reverse().map(x => [x, f(x) - 2 * sd(x)])], { fill: 'blue', fa: .16, c: null }); g.poly([...xs.map(x => [x, f(x) + 2 * s.sg]), ...xs.slice().reverse().map(x => [x, f(x) - 2 * s.sg])], { fill: 'gold', fa: .22, c: null }); g.plot(f, -3.3, 3.3, { c: 'blue', w: 3.5 }); });
          g.text(-3.2, 2.5, '金带：只有测量噪声' + (g.narrow ? '\n' : '　') + '蓝带：加上权重的不确定', { align: 'left', c: 'mut' }); s.P.forEach((p, i) => g.handle('p' + i, p, { c: 'red', r: 8 }));
        },
        info: s => s.sd ? `预测标准差：x = 0 处 <b>${fmt(s.sd(0))}</b>，x = 3 处 <b class="no">${fmt(s.sd(3))}</b>（噪声本身 ${fmt(s.sg)}）` : ''
      },
      {
        sec: 'D 概率误差', title: '偏差与方差：误差的三个来源',
        g: { q: R`把 \(\lambda\) 调得很大（曲线很僵），换一批训练数据再拟合。得到的曲线会？`, o: ['几乎不变，但偏离真实规律', '和之前相差很大，惩罚越重，曲线对数据里的噪声越敏感', '比之前更贴近真实规律'], a: 0, why: '僵硬的模型不怎么听数据的，所以换数据也不变（方差小）；但它也弯不到该去的地方（偏差大）。' },
        why: ['知道误差从哪来，才知道该加数据、换模型还是调 λ。', '偏差是"系统性地偏"，方差是"换批数据就变"。', '日常：打靶时总偏左是偏差，忽左忽右是方差｜工业现场：模型太简单，加再多数据也没用'],
        q: '误差到底由哪几部分组成？',
        body: R`设真实规律 \(h(x)\)，在随机抽到的训练集 \(\mathcal D\) 上拟合出 \(\hat f_{\mathcal D}(x)\)。对训练集和噪声取期望：\[\mathbb E\big[(y-\hat f_{\mathcal D})^2\big]=\underbrace{(\mathbb E[\hat f_{\mathcal D}]-h)^2}_{\text{偏差}^2}+\underbrace{\operatorname{Var}[\hat f_{\mathcal D}]}_{\text{方差}}+\underbrace{\sigma^2}_{\text{噪声}}\]左图：25 批不同数据各拟合一条（细线），平均得红线，绿虚线是真实规律。\(\lambda\) 小，细线散得开（方差大）；\(\lambda\) 大，红线离开绿线（偏差大）。总误差在中间最低。`,
        bodyS: '同一位射手打很多轮靶。<b>偏差</b>：弹孔的中心离靶心多远；<b>方差</b>：弹孔散得多开。<br>很灵活的模型像敏感的新手，中心没偏，但一阵风就飘；很僵硬的模型像上了锁的枪，发发打在同一处，可惜不在靶心。拖动 \\(\\lambda\\)，看细线从一团乱麻收成一束，又整体偏离绿线。',
        one: '期望误差 = 偏差² + 方差 + 噪声，灵活度要取中间。', next: '回归预测数值。下一章把直线用来分两类。',
        hard: R`记 \(\bar f=\mathbb E_{\mathcal D}[\hat f_{\mathcal D}]\)，\(y=h+\varepsilon\)：\[y-\hat f=\varepsilon+(h-\bar f)+(\bar f-\hat f)\]平方后取期望。\(\varepsilon\) 均值为 0 且和训练集独立，\(\mathbb E[\bar f-\hat f]=0\)，而 \(h-\bar f\) 是常数，所以三个交叉项全为 0，只剩三个平方项：\(\sigma^2+(h-\bar f)^2+\operatorname{Var}[\hat f]\)。`,
        ex: { q: R`某点真实值 \(h=3\)，三批数据训练出的预测是 1.5、2.5、2.0，噪声方差 0.25。用这三个数估计偏差²、方差和期望误差。`, s: [R`平均预测 \(\bar f=2\)，偏差² \(=(2-3)^2=1\)`, R`方差 \(=\frac{0.25+0.25+0}3=0.167\)`], a: R`\(1+0.167+0.25=1.417\)。主要是偏差，该换更灵活的模型` },
        scene: '2d', view: V, knobs: [{ k: 'i', label: '\\(\\ln\\lambda\\)', min: 0, max: 14, step: 1, val: 1, fmt: v => fmt(-6 + v * .7, 1) }],
        init(s) { const K = 25, xs = linspace(-.95, .95, 40), DS = range(K, k => mk(200 + k, 14, .3)); s.xs = xs; s.R = range(15, i => { const lam = Math.exp(-6 + i * .7), F = DS.map(D => { const w = fit(D, 8, lam); return xs.map(x => pv(w, x)); }), mu = xs.map((_, j) => mean(F.map(f => f[j]))); return { F, mu, b: mean(xs.map((x, j) => (mu[j] - ft(x)) ** 2)), v: mean(xs.map((_, j) => mean(F.map(f => (f[j] - mu[j]) ** 2)))) }; }); },
        draw(g, s) {
          const r = s.R[s.locked ? 1 : s.i], p = L.P(g, [0, 0, .55, 1], { title: '25 批数据，各拟合一条', x: [-1, 1], y: [-2, 2], xt: [-1, 0, 1], yt: [-2, -1, 0, 1, 2], xl: 'x' }); p.clip(() => { r.F.forEach(f => p.path(s.xs.map((x, j) => [x, f[j]]), { c: 'blue', w: 1.3, a: .4 })); p.path(s.xs.map((x, j) => [x, ft(x)]), { c: 'green', w: 3.5, dash: true }); p.path(s.xs.map((x, j) => [x, r.mu[j]]), { c: 'red', w: 4 }); }); p.text(.98, -1.6, '红：平均　绿：真实', { align: 'right', bold: 1 });
          const lx = i => -6 + i * .7, q = L.P(g, [.58, 0, 1, 1], { title: '误差分解（噪声方差 0.09）', x: [-6.3, 4.2], y: [0, .5], xt: [-6, -3, 0, 3], yt: [0, .2, .4], xl: 'ln λ' }); if (s.locked) { q.text(-1, .25, '先猜一猜', { c: 'mut' }); return; } const ln = (f, c, d) => q.path(s.R.map((r, i) => [lx(i), Math.min(.49, f(r))]), { c, w: 3, dash: d }); ln(r => r.b, 'red'); ln(r => r.v, 'blue'); ln(r => r.b + r.v + .09, 'ink'); q.line(-6, .09, 3.8, .09, { c: 'gold', dash: true }); q.line(lx(s.i), 0, lx(s.i), .48, { c: 'mut', dash: true, w: 1.5 }); q.text(3.2, .3, '偏差²', { c: 'red', bold: 1, align: 'right' }); q.text(-6, s.R[0].v, '方差', { c: 'blue', bold: 1, align: 'left', dy: -14, dx: 6 }); q.text(-1, .19, '合计', { bold: 1, dy: -14 }); q.text(-1, .09, '噪声', { c: 'gold', bold: 1, dy: 13 });
        },
        info: s => { const r = s.R[s.i]; return `偏差² <b class="no">${fmt(r.b, 3)}</b>　方差 <b style="color:#1f5fe0">${fmt(r.v, 3)}</b>　噪声 0.09　合计 <b>${fmt(r.b + r.v + .09, 3)}</b>`; }
      }
    ],
    quiz: [
      { q: R`"线性回归"里的"线性"指的是？`, o: ['画出来的预测曲线必须是直线', R`预测值对权重 \(\mathbf w\) 是线性的`, '训练数据必须大致排成直线', R`输入 \(x\) 只能有一个特征维度`], a: 1, e: R`\(\hat y=w_0+w_1x+w_2x^2\) 是曲线，但对 \(w_0,w_1,w_2\) 是线性的，正规方程照用。` },
      { q: R`\(\boldsymbol\Phi\) 是 100×4 的矩阵。\(\boldsymbol\Phi^\top\boldsymbol\Phi\) 和 \(\boldsymbol\Phi^\top\mathbf y\) 的形状是？`, o: ['100×100 和 100×1', '4×100 和 4×1', '4×4 和 100×1', '4×4 和 4×1'], a: 3, e: '特征数决定要解的方程个数：4 个权重，4 个方程，和样本数无关。' },
      { q: R`增大岭回归的 \(\lambda\)，训练误差会？`, o: ['变大或不变', '变小', '先变小后变大', '不受影响'], a: 0, e: R`\(\lambda=0\) 时训练误差已经最小，加惩罚只会让它变大。先降后升的是新数据上的误差。` },
      { q: R`噪声 \(\sigma^2=0.5\)，权重先验 \(\mathcal N(0,2\,\mathbf I)\)。对应的岭回归 \(\lambda\) 是？`, o: ['1', '4', '0.25', '2.5'], a: 2, e: R`\(\lambda=\sigma^2/\tau^2=0.5/2=0.25\)。噪声越大或先验越窄，\(\lambda\) 越大，越不听数据的。` },
      { q: '训练误差和新数据误差都很大，而且很接近。最该做什么？', o: ['换更灵活的模型', '保持模型不变，再收集更多同类数据', R`把 \(\lambda\) 调得更大`, '删掉一部分特征'], a: 0, e: '两个误差都大且接近，是偏差大（欠拟合），要让模型更灵活，比如加特征。加数据主要减小方差，这里帮不上忙。' },
      { q: '贝叶斯线性回归的预测方差里，哪一部分在数据无限多时仍然存在？', o: ['权重的不确定', '两部分都消失', '两部分都保留', '测量噪声'], a: 3, e: R`数据越多，\(\mathbf S_N\) 越小，权重部分趋于 0；\(\sigma^2\) 是测量本身的抖动，消不掉。` }
    ],
    drills: [
      { q: R`数据 \((1,1),(2,2),(3,2),(4,3)\)。用正规方程拟合直线，并预测 \(x=5\)。`, en: R`Data \((1,1),(2,2),(3,2),(4,3)\). Fit a straight line using the normal equations and predict the value at \(x=5\).`, s: [R`\(\boldsymbol\Phi^\top\boldsymbol\Phi=\begin{bmatrix}4&10\\10&30\end{bmatrix}\)，\(\boldsymbol\Phi^\top\mathbf y=\begin{bmatrix}8\\1+4+6+12\end{bmatrix}=\begin{bmatrix}8\\23\end{bmatrix}\)`, R`行列式 \(120-100=20\)`, R`\(w_0=\frac{30\times8-10\times23}{20}=\frac{10}{20}=0.5\)，\(w_1=\frac{4\times23-10\times8}{20}=\frac{12}{20}=0.6\)`, R`检查：直线过重心 \((2.5,2)\)：\(0.5+1.5=2\) ✓`], a: R`\(\hat y=0.5+0.6x\)，\(x=5\) 处预测 3.5` },
      { q: R`加权最小二乘：\(E=\frac12\sum_nr_n(\mathbf w^\top\boldsymbol\phi_n-y_n)^2\)，\(r_n>0\)。(a) 推导最优解；(b) 模型只有一个常数 \(\hat y=w\)，\(y=2,4,9\)，\(r=1,1,2\)，求 \(w\)。`, en: R`Weighted least squares: \(E=\frac12\sum_nr_n(\mathbf w^\top\boldsymbol\phi_n-y_n)^2\) with \(r_n>0\). (a) Derive the optimal solution. (b) The model is a single constant \(\hat y=w\), with \(y=2,4,9\) and \(r=1,1,2\). Compute \(w\).`, s: [R`令 \(\mathbf R=\operatorname{diag}(r_1,\dots,r_N)\)，则 \(E=\frac12(\boldsymbol\Phi\mathbf w-\mathbf y)^\top\mathbf R(\boldsymbol\Phi\mathbf w-\mathbf y)\)`, R`求导令零：\(\boldsymbol\Phi^\top\mathbf R\boldsymbol\Phi\mathbf w-\boldsymbol\Phi^\top\mathbf R\mathbf y=\mathbf 0\)`, R`(b) \(\boldsymbol\Phi\) 是全 1 列，\(w=\frac{\sum r_ny_n}{\sum r_n}=\frac{2+4+18}{4}\)`], a: R`(a) \(\hat{\mathbf w}=(\boldsymbol\Phi^\top\mathbf R\boldsymbol\Phi)^{-1}\boldsymbol\Phi^\top\mathbf R\mathbf y\)；(b) 6，就是加权平均。\(r_n\) 可以理解成第 n 个点的重复次数或 \(1/\sigma_n^2\)` },
      { q: R`证明：只要 \(\lambda>0\)，\(\boldsymbol\Phi^\top\boldsymbol\Phi+\lambda\mathbf I\) 一定可逆，哪怕特征数比样本数多。`, en: R`Show that \(\boldsymbol\Phi^\top\boldsymbol\Phi+\lambda\mathbf I\) is invertible whenever \(\lambda>0\), even if there are more features than samples.`, s: [R`取任意 \(\mathbf v\neq\mathbf 0\)`, R`\(\mathbf v^\top(\boldsymbol\Phi^\top\boldsymbol\Phi+\lambda\mathbf I)\mathbf v=\|\boldsymbol\Phi\mathbf v\|^2+\lambda\|\mathbf v\|^2\)`, R`第一项 \(\ge0\)，第二项 \(>0\)，所以整体 \(>0\)`, R`若矩阵不可逆，会有非零 \(\mathbf v\) 使它乘出 \(\mathbf 0\)，上式就等于 0，矛盾`], a: '矩阵正定，因此可逆，岭回归的解总是存在且唯一' },
      { q: R`\(\hat y=wx\)，\(\sigma^2=2\)，先验 \(w\sim\mathcal N(0,2)\)，数据 \((1,3),(1,1),(2,4)\)。求 MLE、后验、MAP，以及 \(x^*=1\) 处的预测分布。`, en: R`\(\hat y=wx\), \(\sigma^2=2\), prior \(w\sim\mathcal N(0,2)\), data \((1,3),(1,1),(2,4)\). Compute the MLE, the posterior, the MAP estimate, and the predictive distribution at \(x^*=1\).`, s: [R`\(\sum x^2=6,\ \sum xy=3+1+8=12\)，MLE \(=12/6=2\)`, R`后验精度 \(=\frac12+\frac62=3.5\)，方差 \(0.286\)`, R`均值 \(=0.286\times\frac{12}2=1.714\)；高斯的 MAP 等于均值`, R`用岭回归检查：\(\lambda=\sigma^2/\tau^2=1\)，\(12/(6+1)=1.714\) ✓`, R`预测：均值 1.714，方差 \(2+0.286=2.286\)`], a: R`MLE 2；后验 \(\mathcal N(1.714,0.286)\)；MAP 1.714；预测 \(\mathcal N(1.714,2.286)\)` }
    ],
    summary: [
      { t: '最小二乘', d: '残差平方和最小', f: R`E=\tfrac12\|\boldsymbol\Phi\mathbf w-\mathbf y\|^2` },
      { t: '正规方程', d: '残差与每一列垂直', f: R`\hat{\mathbf w}=(\boldsymbol\Phi^\top\boldsymbol\Phi)^{-1}\boldsymbol\Phi^\top\mathbf y` },
      { t: '岭回归', d: '加 λI 压住权重', f: R`(\boldsymbol\Phi^\top\boldsymbol\Phi+\lambda\mathbf I)^{-1}\boldsymbol\Phi^\top\mathbf y` },
      { t: '概率解释', d: '高斯噪声 → 平方误差；高斯先验 → 平方惩罚', f: R`\lambda=\sigma^2/\tau^2` },
      { t: '贝叶斯', d: '精度相加，后验是一族直线', f: R`\mathbf S_N^{-1}=\tfrac1{\tau^2}\mathbf I+\tfrac1{\sigma^2}\boldsymbol\Phi^\top\boldsymbol\Phi` },
      { t: '偏差–方差', d: '僵硬则偏差大，灵活则方差大', f: R`\text{误差}=\text{偏差}^2+\text{方差}+\sigma^2` }
    ],
    read: [
      { b: 'bishop', s: '3.1–3.3 节', t: '读最小二乘与似然的关系、偏差方差、贝叶斯线性回归' },
      { b: 'pml1', s: '11.2–11.3 节、11.7 节', t: '读最小二乘、岭回归和贝叶斯版本' }
    ]
  });
})();
