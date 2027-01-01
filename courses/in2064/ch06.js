/* IN2064 第 6 章：线性分类。判别函数、LDA/QDA、朴素贝叶斯、逻辑回归、交叉熵、softmax */
(function () {
  const L = LIB_in2064, { fmt, seg, rng, range, sum, mean, gauss, clamp, mul, inv, dot, T: tr, sigmoid, softmax, norm, sub, add, solve, mvn } = LA, V = { x: [0, 10], y: [0, 8] }, BX = [-3.4, 3.4], BY = [-2.7, 2.7], VB = { x: BX, y: BY };
  const CL = L.blobs(3, [[[-1.1, -.5], [[.55, .15], [.15, .4]], 26], [[1.1, .6], [[.5, .1], [.1, .45]], 26]]);
  const half = (g, w, b, a = .13) => { [[1, 'red'], [-1, 'blue']].forEach(([s, c]) => { const P = [], q = [[g.vx[0], g.vy[0]], [g.vx[1], g.vy[0]], [g.vx[1], g.vy[1]], [g.vx[0], g.vy[1]]], f = p => s * (dot(w, p) + b); q.forEach((p, i) => { const n = q[(i + 1) % 4], u = f(p), v = f(n); if (u >= 0) P.push(p); if ((u < 0) !== (v < 0)) P.push(LA.lerp(p, n, u / (u - v))); }); if (P.length > 2) g.poly(P, { fill: c, fa: a, c: null }); }); };
  /* 生成式：按类估均值、协方差 */
  const stat = (X, y, k) => { const Z = X.filter((_, i) => y[i] === k), m = [0, 1].map(d => mean(Z.map(p => p[d]))), S = [0, 1].map(a => [0, 1].map(b => mean(Z.map(p => (p[a] - m[a]) * (p[b] - m[b]))))); return { m, S, n: Z.length }; };
  const lda = (X, y) => { const A = stat(X, y, 0), B = stat(X, y, 1), N = X.length, S = [0, 1].map(i => [0, 1].map(j => (A.n * A.S[i][j] + B.n * B.S[i][j]) / N + (i === j ? 1e-6 : 0))), w = solve(S, sub(B.m, A.m)), b = -.5 * dot(B.m, w) - .5 * dot(A.m, w) + Math.log(B.n / A.n); return { w, b, S, A, B }; };
  const lr = (X, y, lam = 1e-3, it = 600) => { const h = L.logreg(X, y, { lam, it, lr: .8 }), w = h[it].w; return { w: w.slice(0, 2), b: w[2], h }; };
  const err = (m, X, y) => mean(X.map((x, i) => (dot(m.w, x) + m.b > 0 ? 1 : 0) === y[i] ? 0 : 1));
  /* 三类数据 + 真训练 softmax 回归 */
  const T3 = L.blobs(9, [[[-1.5, -.7], [[.35, .05], [.05, .3]], 22], [[1.5, -.8], [[.35, -.05], [-.05, .3]], 22], [[0, 1.4], [[.4, 0], [0, .25]], 22]]);
  const SM = (() => { let W = range(3, () => [0, 0, 0]); const N = T3.X.length; for (let it = 0; it < 500; it++) { const G = range(3, () => [0, 0, 0]); T3.X.forEach((x, n) => { const p = softmax(W.map(w => w[0] * x[0] + w[1] * x[1] + w[2])); p.forEach((v, k) => { const r = (v - (T3.y[n] === k ? 1 : 0)) / N; G[k][0] += r * x[0]; G[k][1] += r * x[1]; G[k][2] += r; }); }); W = W.map((w, k) => w.map((v, d) => v - .8 * (G[k][d] + (d < 2 ? .01 * v : 0)))); } return W; })();
  /* 生成式 / 判别式学习曲线、可分数据训练史：整章只算一次 */
  const GD = { 0: { R: [], a: [], b: [] }, 1: { R: [], a: [], b: [] } }; let SEP = null;
  const lg3 = p => SM.map(w => w[0] * p[0] + w[1] * p[1] + w[2]);
  /* 朴素贝叶斯：40 台故障、60 台正常 */
  const NB = { n: ['异响', '刚保养过', '高温'], F: [30, 4, 20], O: [6, 30, 15] };

  RCI.chapter(6, {
    title: '线性分类', en: 'Linear Classification',
    intro: { need: '第 1 章的贝叶斯公式、第 3 章的 MLE、第 4 章的多元高斯、第 5 章的梯度规则。', goals: ['用 w·x + b 判类，计算点到决策边界的有符号距离', '由"每类一个高斯、共享协方差"推出线性边界（LDA）', '用朴素贝叶斯手算后验概率', '推导逻辑回归的交叉熵损失和梯度，手算一步更新', '计算 softmax 概率及其梯度，说清生成式与判别式的区别'] },
    steps: [
      {
        sec: 'A 判别', title: '一条线，两边各一类',
        why: ['上一章预测数值，现在要预测类别。', '最简单的分法是一条直线：算一个分数，看正负。', '日常：体检分数过线就复查｜工业现场：流水线上按两个尺寸判合格或报废，几纳秒就能算完'],
        q: '怎么用直线把平面分成两类？',
        body: R`给每个输入算一个分数，叫<b>判别函数</b>：\[a(\mathbf x)=\mathbf w^\top\mathbf x+b\]\(a\gt0\) 判为类 1（红），\(a\lt0\) 判为类 0（蓝），\(a=0\) 就是决策边界。两个几何事实：<ul><li>\(\mathbf w\) 垂直于边界，指向类 1 那一侧，叫<b>法向量</b>；</li><li>点到边界的<b>有符号距离</b>是 \(\dfrac{\mathbf w^\top\mathbf x+b}{\|\mathbf w\|}\)。</li></ul>\(b\) 管边界的平移。把 \(\mathbf w,b\) 同乘 2，分数翻倍，边界不动。`,
        bodyS: '地上画一条线，再插一支箭头，箭头垂直于这条线、指向红区。来一个人，看他<b>顺着箭头方向走了多远</b>：过了线就是红队，没过就是蓝队。<br>拖动箭头，线跟着转；拖动 \\(b\\)，线平移。金色的点旁边写着它离线多远，过线时符号翻转。',
        one: '分数的正负定类别，w 垂直于边界。', next: '怎么从数据找到这条线？直接用上一章的最小二乘行不行？',
        hard: R`边界上任取两点 \(\mathbf x_a,\mathbf x_b\)：\(\mathbf w^\top\mathbf x_a+b=0=\mathbf w^\top\mathbf x_b+b\)，相减得 \(\mathbf w^\top(\mathbf x_a-\mathbf x_b)=0\)，所以 \(\mathbf w\) 垂直于边界。任意点写成 \(\mathbf x=\mathbf x_\perp+r\frac{\mathbf w}{\|\mathbf w\|}\)，\(\mathbf x_\perp\) 是垂足，\(r\) 是有符号距离。两边左乘 \(\mathbf w^\top\) 再加 \(b\)：\(a(\mathbf x)=0+r\|\mathbf w\|\)，即 \(r=a(\mathbf x)/\|\mathbf w\|\)。`,
        ex: { q: R`\(\mathbf w=(3,4)^\top,\ b=-10\)。点 \((2,3)\) 和 \((1,1)\) 分别判成哪类？离边界多远？`, s: [R`\(\|\mathbf w\|=\sqrt{9+16}=5\)`, R`\((2,3)\)：\(6+12-10=8\gt0\)，距离 \(8/5\)`, R`\((1,1)\)：\(3+4-10=-3\lt0\)，距离 \(-3/5\)`], a: R`\((2,3)\) 是类 1，距离 1.6；\((1,1)\) 是类 0，在另一侧 0.6 处` },
        drag: '拖动箭头尖和金色的点', scene: '2d', view: VB, knobs: [{ k: 'b', label: '\\(b\\)', min: -2.5, max: 2.5, step: .1, val: .4 }], init(s) { s.w = [1.2, .9]; s.p = [1.6, -1.2]; },
        draw(g, s) {
          const n = Math.max(.15, norm(s.w)), a = dot(s.w, s.p) + s.b, r = a / n, u = LA.unit(s.w), f = [s.p[0] - r * u[0], s.p[1] - r * u[1]], c0 = [-s.b * u[0] / n, -s.b * u[1] / n]; half(g, s.w, s.b); g.grid(1); L.dots(g, CL.X, CL.y, { r: 4.5, a: .75 }); L.hline(g, s.w, s.b, { c: 'ink', w: 3.5 }); g.line(...f, ...s.p, { c: 'gold', w: 3, dash: true }); g.dot(...f, { r: 4, c: 'gold' });
          const tip = [c0[0] + s.w[0], c0[1] + s.w[1]]; g.arrow(...c0, ...tip, { c: 'purple', w: 5 }); s.tp = s.tp || tip; s.tp[0] = tip[0]; s.tp[1] = tip[1]; g.handle('w', s.tp, { c: 'purple', label: 'w', on(q) { const v = sub(q, c0); if (norm(v) > .3) s.w = v; } }); g.handle('p', s.p, { c: 'gold', label: `${r > 0 ? '+' : ''}${fmt(r)}` }); s.r = { a, r, n };
        },
        info: s => s.r ? `分数 a = <b>${fmt(s.r.a)}</b>，\\(\\|\\mathbf w\\|\\) = ${fmt(s.r.n)}，距离 = <b style="color:#b7791f">${fmt(s.r.r)}</b> → 类 ${s.r.a > 0 ? '1（红）' : '0（蓝）'}` : ''
      },
      {
        sec: 'A 判别', title: '用最小二乘做分类',
        g: { q: '有一小群红点本来就在正确的一侧，现在把它们移到更远处。用最小二乘拟合标签 0/1，边界会怎样？', o: ['不变，因为它们早就分对了', '变准，远处的点帮忙定位', '被拽过去，反而分错一些原本分对的点'], a: 2, why: '最小二乘要求预测值接近 1。远处的点预测值远大于 1，被当成"误差很大"，于是整条线被拽歪去迁就它们。' },
        q: '直接用上一章的最小二乘行不行？',
        body: R`把标签当数值 0 和 1，用最小二乘拟合 \(\mathbf w^\top\mathbf x+b\)，再以 0.5 为界。能用，但有个硬伤：离边界很远、<b>分得很对</b>的点，预测值会超过 1，平方误差反而罚它"太对了"。画面里虚线是最小二乘的边界，实线是后面要学的逻辑回归。把右下那群红点拉远，看哪条线不受影响。<br>问题出在模型：标签只有 0 和 1，噪声不可能是高斯。得换一个适合类别的概率模型。`,
        bodyS: '老师规定"考 100 分才算完美"，结果有同学考了 300 分，老师按"和 100 差了 200"扣他的分。为了少扣一点，老师把整把尺子都改了，害得原本及格的人不及格。<br>最小二乘就是这位老师。拖动旋钮，把那群红点推远，看虚线怎么被拽得错误百出。',
        one: '平方误差会惩罚"太对"的点，不适合分类。', next: '换个思路：先弄清每一类数据长什么样，再用贝叶斯公式。',
        scene: '2d', view: { x: [-3.4, 6.6], y: [-5, 3] }, knobs: [{ k: 'd', label: '那群红点有多远', min: 0, max: 4, step: .1, val: 2.6 }],
        init(s) { const r = rng(8), S = [[.18, .12], [.12, .7]]; s.D = L.blobs(3, [[[-1, 0], S, 30], [[1, 0], S, 30]]); s.O = range(14, () => [1.6 + r.n(0, .3), -1 + r.n(0, .3)]); s.c = {}; },
        draw(g, s) {
          const d = s.locked ? 0 : s.d, key = fmt(d, 1), X = [...s.D.X, ...s.O.map(p => [p[0] + d, p[1] - d * .9])], y = [...s.D.y, ...s.O.map(() => 1)]; if (!s.c[key]) { const w = L.ridge(X.map(x => [...x, 1]), y.map(v => v - .5), 1e-9), a = { w: w.slice(0, 2), b: w[2] }, b = lr(X, y, 1e-3, 400); s.c[key] = { a, b, ea: Math.round(err(a, X, y) * X.length), eb: Math.round(err(b, X, y) * X.length) }; } const m = s.c[key]; s.m = m; g.grid(1); L.dots(g, X, y, { r: 5.5 }); if (s.locked) { L.hline(g, m.a.w, m.a.b, { c: 'orange', w: 4, dash: true }); return; }
          L.hline(g, m.b.w, m.b.b, { c: 'ink', w: 4 }); L.hline(g, m.a.w, m.a.b, { c: 'orange', w: 4, dash: true }); X.forEach((x, i) => { if ((dot(m.a.w, x) + m.a.b > 0 ? 1 : 0) !== y[i]) g.circle(x[0], x[1], .2, { c: 'orange', w: 2.5 }); }); g.text(-3.2, -4.1, '橙虚线：最小二乘（橙圈 = 它分错的）', { align: 'left', c: 'orange', bold: 1 }); g.text(-3.2, -4.6, '实线：逻辑回归', { align: 'left', bold: 1 });
        },
        info: s => s.m ? `分错的点：最小二乘 <b style="color:#e07a1f">${s.m.ea}</b> 个，逻辑回归 <b>${s.m.eb}</b> 个` : ''
      },
      {
        sec: 'B 生成式', title: 'LDA：每类一个高斯，边界自然是直线',
        noterm: ['假设类'],
        why: ['先学会"每一类长什么样"，再判断新来的像谁，很自然。', '两类共用一个协方差时，边界正好是直线，而且有现成公式。', '日常：见过很多猫和狗，看新照片更像哪边｜工业现场：每种故障各记一团特征，新读数落在谁那边'],
        q: '先弄清每一类长什么样，能推出边界吗？',
        body: R`<b>线性判别分析</b>（LDA）：假设类 \(k\) 的数据来自 \(\mathcal N(\boldsymbol\mu_k,\boldsymbol\Sigma)\)，两类<b>共用</b>同一个 \(\boldsymbol\Sigma\)，先验 \(\pi_k=p(y=k)\)。用贝叶斯公式算两类后验之比，取对数：\[\ln\frac{p(y{=}1\mid\mathbf x)}{p(y{=}0\mid\mathbf x)}=\mathbf w^\top\mathbf x+b\]\[\mathbf w=\boldsymbol\Sigma^{-1}(\boldsymbol\mu_1-\boldsymbol\mu_0)\]\[b=-\tfrac12\boldsymbol\mu_1^\top\boldsymbol\Sigma^{-1}\boldsymbol\mu_1+\tfrac12\boldsymbol\mu_0^\top\boldsymbol\Sigma^{-1}\boldsymbol\mu_0+\ln\tfrac{\pi_1}{\pi_0}\]平方项相消，只剩一次项，所以边界是直线。训练只需算各类均值、合并的协方差和占比。`,
        bodyS: '两座形状一模一样的小山，山顶位置不同。站在平面上某处，看<b>哪座山在这里更高</b>，就归哪类。<br>两山一样高的地方连起来，正好是一条笔直的线。如果红类本来就更常见，红山整体抬高，分界线就往蓝山那边挪。拖动均值和先验，看直线怎么移动。',
        one: '共享协方差的两个高斯，等后验处是一条直线。', next: '如果两团数据胖瘦不一样，边界还是直线吗？',
        hard: R`代入高斯密度，归一化常数因 \(\boldsymbol\Sigma\) 相同而相消：\[-\tfrac12(\mathbf x-\boldsymbol\mu_1)^\top\boldsymbol\Sigma^{-1}(\mathbf x-\boldsymbol\mu_1)+\tfrac12(\mathbf x-\boldsymbol\mu_0)^\top\boldsymbol\Sigma^{-1}(\mathbf x-\boldsymbol\mu_0)+\ln\tfrac{\pi_1}{\pi_0}\]展开后两个 \(\mathbf x^\top\boldsymbol\Sigma^{-1}\mathbf x\) 正负相消。一次项：\(\boldsymbol\mu_1^\top\boldsymbol\Sigma^{-1}\mathbf x-\boldsymbol\mu_0^\top\boldsymbol\Sigma^{-1}\mathbf x=\big(\boldsymbol\Sigma^{-1}(\boldsymbol\mu_1-\boldsymbol\mu_0)\big)^\top\mathbf x\)。剩下的常数就是 \(b\)。`,
        ex: { q: R`\(\boldsymbol\mu_0=(0,0)^\top,\ \boldsymbol\mu_1=(2,4)^\top,\ \boldsymbol\Sigma=\operatorname{diag}(1,4)\)，先验相等。求边界。若 \(\pi_1=0.2\) 呢？`, s: [R`\(\boldsymbol\Sigma^{-1}=\operatorname{diag}(1,0.25)\)，\(\mathbf w=(2,1)^\top\)`, R`\(b=-\frac12(2\times2+1\times4)+0=-4\)`, R`先验变为 0.2：\(b=-4+\ln\frac{0.2}{0.8}=-4-1.386=-5.386\)`], a: R`先验相等：\(2x_1+x_2=4\)；\(\pi_1=0.2\)：\(2x_1+x_2=5.386\)，边界向类 1 移动，类 1 的地盘变小` },
        drag: '拖动两个均值', scene: '2d', view: VB, knobs: [{ k: 'pi', label: '红类的先验 \\(\\pi_1\\)', min: .05, max: .95, step: .05, val: .5 }, { k: 'rho', label: '共用的相关系数', min: -.8, max: .8, step: .1, val: .4 }], init(s) { s.A = [-1.1, -.5]; s.B = [1.1, .6]; },
        draw(g, s) {
          const S = [[.6, s.rho * .55], [s.rho * .55, .5]], w = solve(S, sub(s.B, s.A)), b2 = -.5 * dot(s.B, solve(S, s.B)) + .5 * dot(s.A, solve(S, s.A)) + Math.log(s.pi / (1 - s.pi)), G = L.memo(s, 'G', [w, b2], () => L.grid((x, y) => sigmoid(w[0] * x + w[1] * y + b2), BX, BY, 50)); L.phe(g, G); [1, 2].forEach(k => { g.cov(s.A, S, k, { c: 'blue', w: 4 - k }); g.cov(s.B, S, k, { c: 'red', w: 4 - k }); }); L.hline(g, w, b2, { c: 'ink', w: 4 }); g.line(...s.A, ...s.B, { c: 'mut', dash: true, w: 1.5 }); const m = LA.lerp(s.A, s.B, .5), u = LA.unit(w); g.arrow(...m, m[0] + u[0] * .9, m[1] + u[1] * .9, { c: 'purple', w: 4, label: 'w' }); g.handle('A', s.A, { c: 'blue', label: 'μ₀' }); g.handle('B', s.B, { c: 'red', label: 'μ₁' }); s.r = { w, b: b2 };
        },
        info: s => s.r ? `\\(\\mathbf w=${LA.tex(s.r.w)},\\ b=${fmt(s.r.b).replace('−', '-')}\\)。底色是 \\(p(y{=}1\\mid\\mathbf x)\\)。相关系数不为 0 时，w 和两均值的连线不平行。` : ''
      },
      {
        sec: 'B 生成式', title: '协方差不同时（QDA）',
        g: { q: R`类 0 是 \(\mathcal N(0,1)\)，类 1 是 \(\mathcal N(0,4)\)，均值一样、先验相等。\(x\) 落在哪里时判为类 1？`, o: [R`离 0 较远的两侧`, '哪里都分不开，均值一样', R`\(x\gt0\) 的一侧`], a: 0, why: '类 1 更分散，远处它的密度更高；中间则是集中的类 0 更高。边界是两个点，不是一刀切。' },
        q: '两团数据胖瘦不同，边界还是直线吗？',
        body: R`每类用自己的 \(\boldsymbol\Sigma_k\)，叫<b>二次判别分析</b>（QDA）。对数后验比里的二次项不再相消：\[-\tfrac12\mathbf x^\top(\boldsymbol\Sigma_1^{-1}-\boldsymbol\Sigma_0^{-1})\mathbf x+\dots\]边界是二次曲线：椭圆、抛物线或双曲线。更灵活，代价是参数更多：\(D\) 维时每类多估 \(\frac{D(D+1)}2\) 个数，数据少时容易过拟合。切换"共用 / 各自"，看同一批数据的两种边界。`,
        bodyS: '一座又高又尖的山，和一座又矮又胖的山套在一起。山顶附近，尖山更高；走远一点，尖山早就到底了，胖山还有余坡。<br>所以尖山的地盘是中间一小圈，外面全归胖山，<b>边界变成一个圈</b>。切换两种假设，看直线怎样变成曲线。',
        one: '协方差各不相同时，边界是二次曲线。', next: '特征有几十个时，协方差矩阵估不起，怎么办？',
        ex: { q: R`类 0：\(\mathcal N(0,1)\)，类 1：\(\mathcal N(0,4)\)，先验相等。求边界。`, s: [R`\(-\frac{x^2}2=-\ln2-\frac{x^2}8\)（类 1 的标准差是 2，多一个 \(-\ln2\)）`, R`\(\frac38x^2=\ln2=0.693\)，\(x^2=1.848\)`], a: R`\(x=\pm1.36\)：中间判类 0，两侧判类 1` },
        scene: '2d', view: VB, knobs: [{ type: 'chips', k: 'm', label: '协方差', opts: [['q', '各自一个（QDA）'], ['l', '共用一个（LDA）']], val: 'q' }],
        init(s) { s.D = L.blobs(14, [[[-.3, 0], [[.18, .05], [.05, .14]], 40], [[.9, .3], [[1.5, -.4], [-.4, 1]], 40]]); s.m0 = lda(s.D.X, s.D.y); const { A, B } = s.m0, M = { q: [A.S, B.S], l: [s.m0.S, s.m0.S] }; s.G = {}; s.e = {}; ['q', 'l'].forEach(k => { const f = (x, y) => { const p = mvn([x, y], A.m, M[k][0]), q = mvn([x, y], B.m, M[k][1]); return q / (p + q + 1e-300); }; s.G[k] = L.grid(f, BX, BY, 60); s.e[k] = s.D.X.filter((p, i) => (f(...p) > .5 ? 1 : 0) !== s.D.y[i]).length; }); s.M = M; },
        draw(g, s) { if (s.locked) { L.dots(g, s.D.X, s.D.y, { r: 5.5 }); return; } const G = s.G[s.m]; L.phe(g, G); L.contour(g, G, .5, { c: 'ink', w: 4 }); { const I = range(80).filter(i => Math.abs(s.D.X[i][0]) < 3.3 && Math.abs(s.D.X[i][1]) < 2.6); L.dots(g, I.map(i => s.D.X[i]), I.map(i => s.D.y[i]), { r: 5.5 }); } [['A', 0, 'blue'], ['B', 1, 'red']].forEach(([k, i, c]) => g.cov(s.m0[k].m, s.M[s.m][i], 2, { c, w: 2.5, dash: true })); g.text(-3.2, 2.45, '虚线：估出来的 2σ 椭圆', { align: 'left', c: 'mut' }); },
        info: s => `80 个训练点分错：QDA <b>${s.e.q}</b> 个，LDA <b class="no">${s.e.l}</b> 个`
      },
      {
        sec: 'B 生成式', title: '朴素贝叶斯：假装特征互不相干',
        q: '特征有几十个，协方差矩阵估不起，怎么办？',
        body: R`<b>朴素贝叶斯</b>假设：给定类别后，各特征<b>条件独立</b>（第 1 章）。联合概率拆成连乘：\[p(y{=}k\mid\mathbf x)\ \propto\ \pi_k\prod_{d=1}^Dp(x_d\mid y{=}k)\]每个因子只要数数就能估。例子：100 台设备，40 台故障、60 台正常，三项特征只有"有/无"。没出现的特征也要乘上 \(1-p\)。假设通常不成立，但要的只是哪边更大，分类结果往往还不错。计数为 0 时用第 3 章的拉普拉斯平滑，否则一个 0 会让整个乘积归零。`,
        bodyS: '侦探破案，手里有几条线索。朴素的做法：每条线索<b>单独</b>问一句"如果是他干的，会留下这个吗？"，把几个答案乘起来，再和"另一个人干的"比大小。<br>线索之间可能有牵连，侦探懒得管。点下面的按钮改线索，看两根柱子谁长谁短。',
        one: '先验 × 各特征的条件概率，连乘后比大小。', next: '分类只需要边界。能不能跳过"每类长什么样"，直接学边界？',
        ex: { q: '用画面里的表：设备有异响、没有刚保养过、高温。故障的概率？', s: [R`故障：\(0.4\times\frac{30}{40}\times\big(1-\frac4{40}\big)\times\frac{20}{40}=0.4\times0.75\times0.9\times0.5=0.135\)`, R`正常：\(0.6\times\frac6{60}\times\big(1-\frac{30}{60}\big)\times\frac{15}{60}=0.6\times0.1\times0.5\times0.25=0.0075\)`, R`归一化：\(\frac{0.135}{0.135+0.0075}\)`], a: '约 0.947，判为故障' },
        mis: '以为"朴素"假设的是特征互相独立。它假设的是给定类别之后独立：在全体设备里，异响和高温当然会一起出现，因为它们都由故障引起。',
        scene: '2d', view: V, knobs: NB.n.map((n, i) => ({ type: 'chips', k: 'x' + i, label: n, opts: [[1, '有'], [0, '无']], val: [1, 0, 1][i] })),
        draw(g, s, t) {
          const f = i => s['x' + i] ? NB.F[i] / 40 : 1 - NB.F[i] / 40, o = i => s['x' + i] ? NB.O[i] / 60 : 1 - NB.O[i] / 60; g.table(.2, 7.8, [['100 台设备', '故障 40 台', '正常 60 台'], ...NB.n.map((n, i) => [n, `${NB.F[i]} 台`, `${NB.O[i]} 台`])], { cw: [2.6, 2.3, 2.3], rh: .58, head: true, fs: 15 });
          const k = seg(t, .2, 1.6), rows = [['故障', 'red', [.4, f(0), f(1), f(2)]], ['正常', 'blue', [.6, o(0), o(1), o(2)]]], hd = ['先验', ...NB.n.map((n, i) => (s['x' + i] ? '有' : '无') + n)]; hd.forEach((h, j) => g.text(2 + j * 1.75, 4.95, h, { c: 'mut', bold: 1, fs: 13 })); rows.forEach(([n, c, v], r) => { const y = 4.2 - r * .95; g.text(.2, y, n, { align: 'left', bold: 1, c, fs: 17 }); v.forEach((p, j) => { g.box(2 + j * 1.75, y, 1.2, .62, fmt(p), { fs: 16, c }); if (j) g.text(1.12 + j * 1.75, y, '×', { bold: 1 }); }); g.text(8.32, y, '= ' + fmt(v.reduce((a, b) => a * b, 1), 4), { align: 'left', bold: 1, c, fs: 16 }); });
          const P = rows.map(r => r[2].reduce((a, b) => a * b, 1)), z = sum(P); s.p = P[0] / z; g.text(.2, 1.95, '归一化之后：', { align: 'left', bold: 1 }); rows.forEach(([n, c], r) => { const w = 7.6 * P[r] / z * k; g.rect(1.2, 1.2 - r * .7, Math.max(.02, w), .5, { fill: c, fa: .75, c: null }); g.text(.2, 1.45 - r * .7, n, { align: 'left', c, bold: 1 }); g.text(1.2 + w, 1.45 - r * .7, fmt(P[r] / z, 3), { align: 'left', bold: 1, dx: 10 }); });
        },
        info: s => s.p != null ? `p(故障 | 这组特征) = <b class="no">${fmt(s.p, 3)}</b> → 判为<b>${s.p > .5 ? '故障' : '正常'}</b>` : ''
      },
      {
        sec: 'C 逻辑回归', title: 'sigmoid：把分数变成概率',
        why: ['分数可以是任何实数，概率只能在 0 到 1 之间。', '需要一个把整条数轴压进 (0,1) 的函数，还得和前面的推导吻合。', '日常：天气预报说"80% 会下雨"，不只说"会"｜工业现场：故障概率 55% 和 99%，处理方式完全不同'],
        q: '能不能跳过"每类长什么样"，直接学边界？',
        body: R`LDA 已经告诉我们：对数后验比是直线。记 \(p=p(y{=}1\mid\mathbf x)\)，由 \(\ln\frac p{1-p}=a\) 解出 \(p\)：\[p=\sigma(a)=\frac1{1+e^{-a}},\qquad a=\mathbf w^\top\mathbf x+b\]\(\sigma(\cdot)\) 叫 <b>sigmoid</b>（和标准差撞了字母，后面带括号的是函数）。<b>逻辑回归</b>就是直接假设这个形式，让数据来定 \(\mathbf w,b\)，不再管每类的分布。\(\sigma(0)=0.5\)，即边界；\(1-\sigma(a)=\sigma(-a)\)；\(\|\mathbf w\|\) 越大，过渡越陡。名字叫回归，做的是分类。`,
        bodyS: '一个<b>调光旋钮</b>：往左拧到底是全暗（0），往右拧到底是全亮（1），中间一段平滑过渡。分数就是拧的角度，亮度就是概率。<br>把 \\(w\\) 往大拖，过渡段变陡，像开关一样干脆；\\(w\\) 接近 0，过渡平缓，犹豫的区域很宽。拖动"边界位置"，半亮的位置左右平移。',
        one: 'σ(a) 把任意分数压成 0 到 1 的概率，a = 0 处是 0.5。', next: '有了模型，怎么给一组 w、b 打分？',
        ex: { q: R`\(a=2x-3\)。求 \(x=1,\ 1.5,\ 2\) 处的概率。`, s: [R`\(x=1\)：\(a=-1\)，\(\sigma(-1)=\frac1{1+e}=0.269\)`, R`\(x=1.5\)：\(a=0\)，\(p=0.5\)，就是决策边界`, R`\(x=2\)：\(a=1\)，\(\sigma(1)=0.731\)`], a: R`0.269、0.5、0.731。首尾相加为 1，因为 \(\sigma(-a)=1-\sigma(a)\)` },
        scene: '2d', view: V, knobs: [{ k: 'w', label: '\\(w\\)', min: -3, max: 5, step: .1, val: 1.4 }, { k: 'c', label: '边界位置 \\(-b/w\\)', min: -2, max: 2, step: .1, val: .3 }],
        init(s) { const r = rng(6); s.D = range(16, i => { const k = i % 2; return [r.n(k ? 1.2 : -1.1, .8), k]; }); },
        draw(g, s, t) {
          const p = L.P(g, [0, 0, 1, 1], { title: '蓝点标签 0，红点标签 1；曲线是 p(y=1 | x)', x: [-4, 4], y: [-.12, 1.14], at: [-4, 0], xt: [-3, -2, -1, 0, 1, 2, 3], yt: [0, .5, 1], xl: 'x' }), f = x => sigmoid(s.w * (x - s.c)); p.line(-4, .5, 4, .5, { c: 'line', dash: true }); p.line(-4, 1, 4, 1, { c: 'line' }); p.plot(f, -4, 4, { c: 'purple', w: 4.5, area: 0, fa: .08 }); s.D.forEach(([x, k]) => { p.line(x, k, x, f(x), { c: k ? 'red' : 'blue', w: 1.5, a: .5 }); p.dot(x, k, { r: 7, c: k ? 'red' : 'blue', ring: 'white' }); }); if (Math.abs(s.w) > .05) { p.dot(s.c, .5, { r: 8, c: 'gold', ring: 'ink' }); p.text(s.c, .5, '边界', { bold: 1, dx: 36, dy: 16, c: 'gold' }); }
        },
        info: s => `\\(b=-w\\times\\) 边界位置 = ${fmt(-s.w * s.c)}；边界处的斜率 \\(w/4\\) = <b>${fmt(s.w / 4)}</b>`
      },
      {
        sec: 'C 逻辑回归', title: '交叉熵损失',
        g: { q: '真实标签是 1。模型甲说概率 0.4，模型乙说 0.01。用 −ln p 当损失，乙的损失大约是甲的几倍？', o: ['约 5 倍', '一样，都判错了', '约 40 倍'], a: 0, why: R`\(-\ln0.4=0.92\)，\(-\ln0.01=4.61\)，约 5 倍。概率越接近 0，损失越往无穷大冲。` },
        q: '怎么给一组 w、b 打分？',
        body: R`老办法，写似然。标签为 1 的概率是 \(p_n\)，为 0 的概率是 \(1-p_n\)，合写成 \(p_n^{y_n}(1-p_n)^{1-y_n}\)（和第 3 章的硬币一样）。取负对数得<b>交叉熵</b>损失：\[E(\mathbf w,b)=-\sum_n\big[y_n\ln p_n+(1-y_n)\ln(1-p_n)\big]\]每个点只剩一项：正确类别的概率取 \(-\ln\)。画面横轴是分数 \(a\)：分得很对时损失趋近 0，不再像平方误差那样罚"太对"；错得越自信，损失近似按直线增长，坡度给出明确的改进方向。`,
        bodyS: '天气预报员按押注算钱：说"明天 99% 晴"结果下雨，<b>赔得倾家荡产</b>；说"55% 晴"结果下雨，只赔一点。猜对时，越有把握赔得越少，但也不会倒贴。<br>拖动分数旋钮，看两条曲线：标签是 1 时分数要往右，是 0 时要往左。',
        one: '损失 = −ln（正确类别的概率）。', next: '这个损失没有闭式解，要靠梯度往下走。梯度长什么样？',
        ex: { q: R`两个样本：\(y=1,p=0.9\)；\(y=0,p=0.3\)。求总损失。`, s: [R`第一个：\(-\ln0.9=0.105\)`, R`第二个：正确类别的概率是 \(1-0.3=0.7\)，\(-\ln0.7=0.357\)`], a: '0.462' },
        scene: '2d', view: V, knobs: [{ k: 'a', label: '分数 \\(a\\)', min: -5, max: 5, step: .1, val: -2 }],
        draw(g, s, t) {
          const lp = a => Math.log(1 + Math.exp(-a)), a = s.locked ? 0 : s.a, p = sigmoid(a), q = L.P(g, [0, 0, 1, .74], { title: '一个样本的损失', x: [-5.2, 5.2], y: [-.2, 5.4], at: [-5.2, 0], xt: [-4, -2, 0, 2, 4], yt: [0, 1, 2, 3, 4, 5], xl: '分数 a' }); q.plot(x => (sigmoid(x) - 1) ** 2 * 4, -5, 5, { c: 'gray', w: 2, dash: true }); q.plot(x => lp(x), -5, 5, { c: 'red', w: 4 }); q.plot(x => lp(-x), -5, 5, { c: 'blue', w: 4 }); q.text(-4.1, 4.75, '标签 1：−ln σ(a)', { c: 'red', bold: 1, align: 'left' }); q.text(4.1, 4.75, '标签 0：−ln(1 − σ(a))', { c: 'blue', bold: 1, align: 'right' }); q.text(0, 3.7, '灰虚线：平方误差（×4）\n错得离谱时反而变平', { c: 'mut', fs: 13 }); q.line(a, 0, a, 5.2, { c: 'mut', dash: true, w: 1.5 }); q.dot(a, lp(a), { r: 8, c: 'red', ring: 'ink' }); q.dot(a, lp(-a), { r: 8, c: 'blue', ring: 'ink' });
          g.text(.3, 1.55, `p(y=1) = σ(${fmt(a, 1)}) = ${fmt(p, 3)}`, { align: 'left', bold: 1, fs: 16 }); [[p, 'red'], [1 - p, 'blue']].reduce((x, [v, c]) => { g.rect(x, .5, 9.4 * v, .6, { fill: c, fa: .7, c: null, r: 0 }); return x + 9.4 * v; }, .3);
        },
        info: s => { const p = sigmoid(s.a); return `若标签是 1：损失 <b class="no">${fmt(-Math.log(p), 3)}</b>；若标签是 0：损失 <b style="color:#1f5fe0">${fmt(-Math.log(1 - p), 3)}</b>`; }
      },
      {
        sec: 'C 逻辑回归', title: '梯度：预测减真实，再乘输入',
        q: '没有闭式解，梯度长什么样？',
        body: R`逐层求导，中间项漂亮地约掉，得到：\[\nabla_{\mathbf w}E=\sum_n(p_n-y_n)\,\mathbf x_n,\qquad\frac{\partial E}{\partial b}=\sum_n(p_n-y_n)\]和线性回归的梯度形状完全一样，只是预测换成了 \(\sigma(\cdot)\)。<b>梯度下降</b>：沿梯度反方向走一小步，\(\mathbf w\leftarrow\mathbf w-\eta\nabla E\)，\(\eta\) 是步长，反复做。画面真的在训练：点的大小表示 \(|p_n-y_n|\)，分得好的点越来越小，几乎不再出力，边界附近的点说了算。`,
        bodyS: '一条木板夹在蓝红两队中间，每个人都在推它：<b>站对了边的人松手，站错边或贴着木板的人用力推</b>。推力的大小就是"预测和真实差多少"。<br>一开始大家都用力，木板转得快；后来只剩边界附近几个人在较劲，木板微调几下就停了。点"走一步"慢慢看。',
        one: '梯度 = Σ（预测 − 真实）× 输入。', next: '如果两类能被完全分开，训练会停在哪里？',
        hard: R`先求 sigmoid 的导数：\(\sigma'(a)=\frac{e^{-a}}{(1+e^{-a})^2}=\sigma(a)(1-\sigma(a))\)。对一个样本：\[\begin{aligned}\frac{\partial E_n}{\partial a_n}&=-\frac{y_n}{p_n}p_n(1-p_n)+\frac{1-y_n}{1-p_n}p_n(1-p_n)\\&=-y_n(1-p_n)+(1-y_n)p_n=p_n-y_n\end{aligned}\]再乘 \(\frac{\partial a_n}{\partial\mathbf w}=\mathbf x_n\)，对 \(n\) 求和即得。`,
        ex: { q: R`一维数据 \((x,y)=(1,0),(3,1)\)，从 \(w=0,b=0\) 出发，\(\eta=0.5\)，走一步梯度下降。损失怎么变？`, s: [R`两个点都是 \(p=0.5\)，误差 \(p-y\)：\(0.5,\ -0.5\)`, R`\(\partial E/\partial w=0.5\times1-0.5\times3=-1\)，\(\partial E/\partial b=0.5-0.5=0\)`, R`\(w=0-0.5\times(-1)=0.5\)，\(b=0\)`, R`原损失 \(2\ln2=1.386\)；新的 \(p\)：\(\sigma(0.5)=0.622,\ \sigma(1.5)=0.818\)，损失 \(0.974+0.201\)`], a: R`\(w=0.5,\ b=0\)，损失从 1.386 降到 1.176` },
        scene: '2d', view: V, knobs: L.btns(),
        init(s) { s.H = L.logreg(CL.X, CL.y, { it: 80, lr: .35, w0: [-.9, 1.6, .8] }); },
        draw(g, s, t) {
          const i = L.play(s, t, .12, 80), h = s.H[i], w = h.w.slice(0, 2), b = h.w[2], p = g.panel(0, 0, .64, 1, { title: `第 ${i} 步：底色是 p(y=1 | x)`, x: BX, y: BY, free: true }); L.phe(p, L.memo(s, 'G', [i], () => L.grid((x, y) => sigmoid(w[0] * x + w[1] * y + b), BX, BY, 40))); L.hline(p, w, b, { c: 'ink', w: 4 }); CL.X.forEach((x, n) => { const e = Math.abs(sigmoid(dot(w, x) + b) - CL.y[n]); p.dot(x[0], x[1], { r: 3 + 9 * e, c: CL.y[n] ? 'red' : 'blue', ring: 'white', w: 1.2 }); });
          const q = L.P(g, [.67, 0, 1, .6], { title: '平均损失', x: [0, 82], y: [0, 1.6], xt: [0, 40, 80], yt: [0, .5, 1, 1.5], xl: '步' }); q.path(s.H.slice(0, i + 1).map((v, k) => [k, Math.min(1.58, v.E)]), { c: 'purple', w: 3 }); q.dot(i, Math.min(1.58, h.E), { r: 6, c: 'purple' }); g.text(8.4, 2.5, '点越大 = 误差 |p − y| 越大', { c: 'mut', fs: 13, max: 260 }); s.h = h;
        },
        info: s => s.h ? `\\(\\mathbf w\\) = (${fmt(s.h.w[0])}, ${fmt(s.h.w[1])})，b = ${fmt(s.h.w[2])}，平均损失 <b class="no">${fmt(s.h.E, 3)}</b>` : ''
      },
      {
        sec: 'C 逻辑回归', title: '数据完全可分时的权重',
        g: { q: '两类数据能被一条直线完全分开，不加正则化，一直训练下去，‖w‖ 会怎样？', o: ['慢慢降到接近 0 为止', '停在某个有限的值上', '一直变大，没有上限'], a: 2, why: '已经全部分对后，把 w 整体放大，边界不动，但每个点的概率都更接近 0 或 1，损失还能再降一点，永远降不完。' },
        q: '两类能被完全分开时，训练会停在哪里？',
        body: R`停不下来。把 \((\mathbf w,b)\) 放大 \(c\) 倍，边界不变，而每个 \(-\ln\sigma\) 都更小，损失的下确界是 0，要 \(\|\mathbf w\|\to\infty\) 才达到。过渡带越来越陡，对边界附近的新点盲目自信，这是过拟合。办法和岭回归一样，加惩罚（等于给 \(\mathbf w\) 高斯先验的 MAP）：\[E_\lambda=E+\frac\lambda2\|\mathbf w\|^2,\qquad\nabla E_\lambda=\sum_n(p_n-y_n)\mathbf x_n+\lambda\mathbf w\]对比 \(\lambda=0\) 和 \(\lambda\gt0\) 的底色和右侧曲线。`,
        bodyS: '一个学生把题全做对了，老师还说"分数能再高一点"。他能做的只有<b>说得越来越斩钉截铁</b>："百分之百！""百分之一万！"边界一点没变，口气越来越大。<br>正则化等于提醒他：没必要喊那么响。于是底色保留了柔和的过渡，承认边界附近其实说不准。',
        one: '可分数据上不加正则化，‖w‖ 发散；加惩罚就稳住。', next: '类别不止两个时，sigmoid 换成什么？',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'l', label: '\\(\\lambda\\)', opts: [[0, '0'], [.01, '0.01'], [.1, '0.1']], val: 0 }],
        init(s) { const X = CL.X.filter((x, i) => (CL.y[i] ? 1 : -1) * (.9 * x[0] + .5 * x[1]) > .35), y = CL.y.filter((_, i) => (CL.y[i] ? 1 : -1) * (.9 * CL.X[i][0] + .5 * CL.X[i][1]) > .35); s.X = X; s.y = y; if (!SEP) { SEP = {}; [0, .01, .1].forEach(l => { SEP[l] = L.logreg(X, y, { it: 1500, lr: 1.2, lam: l }).filter((_, i) => i % 15 === 0); }); } s.H = SEP; },
        draw(g, s, t) {
          const i = Math.round(100 * clamp(t / 6, 0, 1)), n = h => norm(h.w.slice(0, 2)), l = s.locked ? .1 : s.l, h = s.H[l][s.locked ? 5 : i], w = h.w, p = g.panel(0, 0, .62, 1, { title: `λ = ${l}，第 ${(s.locked ? 5 : i) * 15} 步`, x: BX, y: BY, free: true }); L.phe(p, L.memo(s, 'G', w, () => L.grid((x, y) => sigmoid(w[0] * x + w[1] * y + w[2]), BX, BY, 44))); L.hline(p, w.slice(0, 2), w[2], { c: 'ink', w: 3.5 }); L.dots(p, s.X, s.y, { r: 5.5 }); if (s.locked) return;
          const q = L.P(g, [.65, 0, 1, 1], { title: '权重长度 ‖w‖', x: [0, 1550], y: [0, 14], xt: [0, 500, 1000, 1500], yt: [0, 5, 10], xl: '步' }); [[0, 'red'], [.01, 'orange'], [.1, 'green']].forEach(([v, c]) => { q.path(s.H[v].slice(0, i + 1).map((h, k) => [k * 15, Math.min(13.8, n(h))]), { c, w: v === l ? 4 : 2, a: v === l ? 1 : .55 }); const e = Math.min(13.8, n(s.H[v][i])); if (i > 60) q.text(1520, e, 'λ=' + v, { c, bold: 1, align: 'right', dy: -13 }); }); s.h = h;
        },
        info: s => s.h ? `‖w‖ = <b class="no">${fmt(norm(s.h.w.slice(0, 2)))}</b>，平均损失 ${fmt(s.h.E, 4)}` : ''
      },
      {
        sec: 'D 多类', title: 'softmax：把一排分数变成一排概率',
        q: '类别不止两个时，sigmoid 换成什么？',
        body: R`\(K\) 个类各有一组权重，各算一个分数 \(a_k=\mathbf w_k^\top\mathbf x+b_k\)，再用 <b>softmax</b> 变成概率：\[p_k=\frac{e^{a_k}}{\sum_{j=1}^Ke^{a_j}}\]先取指数保证为正，再除以总和保证加起来是 1。损失仍是 \(-\ln p_{\text{正确类}}\)，梯度仍是"预测减真实"：\[\frac{\partial E}{\partial a_k}=p_k-y_k\]\(y_k\) 在正确类处为 1，其余为 0（one-hot 编码）。两类的交界处 \(a_j=a_k\)，还是直线。所有分数同加一个常数，概率不变。`,
        bodyS: '三个候选人各得一个评分，评分先"放大差距"（取指数），再<b>按比例切一块饼</b>。分数最高的拿走大头，但别人也能分到一点。<br>拖动"新点"：走到蓝区深处，蓝色几乎独占整张饼；走到三区交界，三块差不多大。只看谁最大，就是最终判断。',
        one: 'softmax：取指数，再除以总和。', next: '手里有这么多线性分类器，到底选哪个？',
        ex: { q: R`分数 \(\mathbf a=(2,1,0)\)，正确类是第 2 类。求概率、损失和 \(\partial E/\partial\mathbf a\)。`, s: [R`\(e^2=7.389,\ e^1=2.718,\ e^0=1\)，和为 11.107`, R`\(\mathbf p=(0.665,\ 0.245,\ 0.090)\)`, R`损失 \(-\ln0.245=1.408\)`, R`\(\mathbf p-\mathbf y=(0.665,\ 0.245-1,\ 0.090)\)`], a: R`损失 1.408，梯度 \((0.665,-0.755,0.090)\)，三个数加起来为 0` },
        mis: '把 softmax 当成 K 个独立的 sigmoid。softmax 的概率之和必为 1，类别互斥；如果一张图可以同时有多个标签，才用多个 sigmoid。',
        drag: '拖动"新点"', scene: '2d', view: V, init(s) { s.p = [.25, .1]; s.G = L.grid((x, y) => { const a = lg3([x, y]); return a.indexOf(Math.max(...a)); }, BX, BY, 60); },
        draw(g, s) {
          const p = g.panel(0, 0, .62, 1, { title: '真训练出来的三类边界', x: BX, y: BY, free: true }); L.che(p, s.G, 3); L.dots(p, T3.X, T3.y, { r: 5.5 }); const a = lg3(s.p), q = softmax(a); p.handle('p', s.p, { c: 'ink', label: '新点' }); s.r = { a, q };
          const b = g.panel(.65, 0, 1, .48, { title: '分数 a', x: [0, 3], y: [-9, 9] }); b.line(0, 0, 3, 0, { c: 'mut', w: 1.2 }); a.forEach((v, k) => { const h = clamp(v, -8, 8); b.rect(k + .2, Math.min(0, h), .6, Math.abs(h), { fill: L.CC[k], fa: .8, c: null, r: 2 }); b.text(k + .5, h, fmt(v, 1), { bold: 1, dy: h >= 0 ? -11 : 12 }); }); const c = g.panel(.65, .52, 1, 1, { title: 'softmax 后的概率', x: [0, 3], y: [0, 1.15] }); c.line(0, 0, 3, 0, { c: 'mut', w: 1.2 }); q.forEach((v, k) => { c.rect(k + .2, 0, .6, Math.max(.004, v), { fill: L.CC[k], fa: .8, c: null, r: 2 }); c.text(k + .5, v, fmt(v, 3), { bold: 1, dy: -11 }); });
        },
        info: s => s.r ? `概率之和 = ${fmt(sum(s.r.q), 3)}；若它其实是蓝类，损失 = <b style="color:#1f5fe0">${fmt(-Math.log(s.r.q[0] + 1e-300))}</b>` : ''
      },
      {
        sec: 'D 多类', title: '生成式还是判别式：按数据来选',
        g: { q: '每类只有 7 个训练点，8 个特征确实互相独立。朴素贝叶斯和逻辑回归，谁在新数据上的平均错误率更低？', o: ['逻辑回归，因为它直接去学边界', '朴素贝叶斯，因为假设成立', '两者几乎一样，训练数据相同，用什么模型结果都差不多'], a: 1, why: '假设正确时，它等于额外的信息，在数据少时特别值钱。数据多起来，两者就差不多了。' },
        q: '手里有这么多线性分类器，选哪个？',
        body: R`<b>生成式</b>（LDA、QDA、朴素贝叶斯）：建模 \(p(\mathbf x\mid y)p(y)\)，知道每类长什么样，再用贝叶斯公式。<b>判别式</b>（逻辑回归、softmax）：直接建模 \(p(y\mid\mathbf x)\)。<table><tr><th></th><th>生成式</th><th>判别式</th></tr><tr><td>数据少、假设对</td><td>更好</td><td>较差</td></tr><tr><td>数据多、假设错</td><td>卡在高处</td><td>继续变好</td></tr><tr><td>缺特征、要造新样本</td><td>能做</td><td>不能</td></tr><tr><td>训练</td><td>数数、求均值</td><td>迭代优化</td></tr></table>曲线是真算的：8 个特征，每个样本量重复 40 次，取新数据错误率的平均。这里的朴素贝叶斯用一维高斯描述每个特征。`,
        bodyS: '认人有两种本事。一种是<b>会画像</b>：每个人的长相都记在心里，见谁像谁；另一种是<b>只记区别</b>："戴眼镜的是哥哥"，别的一概不管。<br>会画像的人看两眼就能上手，可是画错了会连累判断；只记区别的人要多看几次，但不会被无关的怪事带偏。换两种数据，看两条曲线谁低。',
        one: '数据少且假设对选生成式；数据多或假设可疑选判别式。', next: '逻辑回归要靠一步步下山来训练。怎么走得又快又稳？下一章讲优化。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '8 个特征', opts: [['0', '互相独立（假设成立）'], ['1', '彼此相关（假设不成立）']], val: '0' }],
        init(s) {
          s.NS = [4, 7, 10, 15, 25, 50, 150]; s.mk = (sd, n, cor) => { const r = rng(sd), X = [], y = []; for (let i = 0; i < 2 * n; i++) { const k = i % 2, c = r.n(), x = range(8, () => r.n()); if (cor) for (let d = 0; d < 8; d++) x[d] = .6 * x[d] + .8 * c; x[0] += k ? .8 : -.8; x[1] += k ? .5 : -.5; X.push(x); y.push(k); } return { X, y }; };
          s.nb = (X, y) => { const m = [0, 1].map(k => range(8, d => mean(X.filter((_, i) => y[i] === k).map(x => x[d])))), v = range(8, d => mean(X.map((x, i) => (x[d] - m[y[i]][d]) ** 2))), w = v.map((q, d) => (m[1][d] - m[0][d]) / q); return { w, b: -.5 * dot(add(m[0], m[1]), w) }; };
          s.lr = (X, y) => { const F = X.map(x => [...x, 1]); let w = Array(9).fill(0); for (let k = 0; k < 12; k++) { const H = range(9, i => range(9, j => i === j ? 1e-3 : 0)), G = w.map(v => 1e-3 * v); F.forEach((f, n) => { const p = sigmoid(dot(f, w)), q = p * (1 - p); for (let i = 0; i < 9; i++) { G[i] += (p - y[n]) * f[i]; for (let j = 0; j < 9; j++) H[i][j] += q * f[i] * f[j]; } }); w = sub(w, solve(H, G)); } return { w: w.slice(0, 8), b: w[8] }; };
          s.T = [0, 1].map(c => s.mk(9999, 600, c)); s.S = [0, 1].map(c => s.mk(77, 60, c));
        },
        draw(g, s, t) {
          const m = s.locked ? '0' : s.m, Q = GD[m], T = s.T[+m]; if (!s.locked && Q.R.length < s.NS.length) { const n = s.NS[Q.R.length], stop = Math.min(40, Q.a.length + Math.max(1, Math.round(60 / n))); for (let k = Q.a.length; k < stop; k++) { const D = s.mk(100 + k, n, +m); Q.a.push(err(s.nb(D.X, D.y), T.X, T.y)); Q.b.push(err(s.lr(D.X, D.y), T.X, T.y)); } if (Q.a.length === 40) { Q.R.push([mean(Q.a), mean(Q.b)]); Q.a = []; Q.b = []; } } const R0 = Q.R.slice(0, 1 + Math.floor(t / .25));
          const p = g.panel(0, .1, .4, .72, { title: '8 个特征里的前两个', x: [-3.6, 3.6], y: [-3.6, 3.6], free: true }); p.clip(() => L.dots(p, s.S[+m].X, s.S[+m].y, { r: 4.5 })); g.text(2, 1.7, m === '0' ? '同一类里，两个特征互不相干' : '同一类里，两个特征一起变', { c: 'mut' });
          const q = L.P(g, [.43, 0, 1, 1], { title: '新数据错误率（40 次平均）', x: [-.4, 6.6], y: [0, .4], at: [-.4, 0], xt: range(7), xn: s.NS.map(String), yt: [0, .1, .2, .3, .4], xl: '每类样本数' }); if (s.locked) return; [[0, 'teal', '朴素贝叶斯'], [1, 'orange', '逻辑回归']].forEach(([j, c, n]) => { q.path(R0.map((r, i) => [i, r[j]]), { c, w: 4 }); R0.forEach((r, i) => q.dot(i, r[j], { r: 5, c, ring: 'white' })); g.text(7.4, 7 - j * .5, '● ' + n, { c, bold: 1, align: 'left' }); }); s.r = R0;
        },
        info: s => s.r && s.r.length > 6 ? `每类 7 个：朴素贝叶斯 <b style="color:#0e8a9c">${fmt(s.r[1][0], 3)}</b>，逻辑回归 <b style="color:#e07a1f">${fmt(s.r[1][1], 3)}</b>；每类 150 个：${fmt(s.r[6][0], 3)} 对 ${fmt(s.r[6][1], 3)}` : '正在一档一档地训练……'
      }
    ],
    quiz: [
      { q: R`把 \((\mathbf w,b)\) 同时乘以 3，逻辑回归会发生什么变化？`, o: ['边界平移，概率保持不变', '边界旋转，概率保持不变', '边界不变，概率更接近 0 或 1', '边界和概率两样都不变'], a: 2, e: R`\(3(\mathbf w^\top\mathbf x+b)=0\) 和原来是同一条线，但分数变大 3 倍，\(\sigma\) 更陡。` },
      { q: 'LDA 的边界是直线，关键在于哪个假设？', o: ['两类的协方差矩阵相同', '两类的先验概率要相等', '各个特征之间互相独立', '两类协方差都是单位阵'], a: 0, e: R`协方差相同，\(\mathbf x^\top\boldsymbol\Sigma^{-1}\mathbf x\) 才会相消。先验不等只让直线平移。` },
      { q: R`逻辑回归对一个样本的梯度是 \((p-y)\mathbf x\)。某个样本 \(y=1\)，\(p=0.999\)，它对更新的影响？`, o: ['影响很大', '方向相反', '取决于学习率', '几乎没有'], a: 3, e: R`\(p-y=-0.001\)，已经分对且有把握的点几乎不出力。这正是它不怕"太对"的点的原因。` },
      { q: R`三分类的分数是 \((5,5,5)\)。softmax 给出？`, o: [R`\((e^5,e^5,e^5)\)`, R`\((\frac13,\frac13,\frac13)\)`, R`\((0.99,0.99,0.99)\)`, R`\((5,5,5)\)`], a: 1, e: R`三个数相同，概率均分。\((0,0,0)\) 也得到同样结果：softmax 只看差值。` },
      { q: '下面哪一组全是生成式模型？', o: ['逻辑回归、softmax 回归', 'LDA、逻辑回归', '朴素贝叶斯、LDA、QDA', 'kNN、逻辑回归'], a: 2, e: R`它们都先建模 \(p(\mathbf x\mid y)\)，再用贝叶斯公式得到后验。逻辑回归直接建模 \(p(y\mid\mathbf x)\)。` },
      { q: '朴素贝叶斯里，某个特征在"故障"类的训练数据中从没出现过。不做平滑会怎样？', o: ['带该特征的样本判不出故障', '这个特征在计算时会被忽略掉', '模型改成只用类先验来判断', '那个概率本来就很小，结果和做了拉普拉斯平滑几乎一样'], a: 0, e: '连乘里出现一个 0，整个乘积为 0，其他证据再强也没用。拉普拉斯平滑给每种计数加 1 来避免。' }
    ],
    drills: [
      { q: R`LDA：\(\boldsymbol\mu_0=(0,0)^\top,\ \boldsymbol\mu_1=(3,3)^\top,\ \boldsymbol\Sigma=\begin{bmatrix}2&1\\1&2\end{bmatrix}\)，先验相等。求边界，并求 \(p(y{=}1\mid(2,2))\)。`, en: R`LDA: \(\boldsymbol\mu_0=(0,0)^\top,\ \boldsymbol\mu_1=(3,3)^\top,\ \boldsymbol\Sigma=\begin{bmatrix}2&1\\1&2\end{bmatrix}\), equal priors. Determine the decision boundary and compute \(p(y{=}1\mid(2,2))\).`, s: [R`\(\boldsymbol\Sigma^{-1}=\frac13\begin{bmatrix}2&-1\\-1&2\end{bmatrix}\)，\(\mathbf w=\boldsymbol\Sigma^{-1}(3,3)^\top=(1,1)^\top\)`, R`\(b=-\frac12\boldsymbol\mu_1^\top\mathbf w=-\frac12\times6=-3\)`, R`\((2,2)\)：\(a=2+2-3=1\)，\(\sigma(1)=0.731\)`], a: R`边界 \(x_1+x_2=3\)；后验 0.731` },
      { q: '朴素贝叶斯：8 台故障机里 0 台漏油，12 台正常机里 2 台漏油。新机器漏油，只用这一个特征，用拉普拉斯平滑（每种结果加 1）求故障的概率。', en: R`Naive Bayes: 0 of 8 faulty machines leak oil, and 2 of 12 healthy machines leak oil. A new machine leaks oil. Using only this one feature and Laplace smoothing (add 1 to each outcome), compute the probability that it is faulty.`, s: [R`先验：\(8/20=0.4\) 和 \(0.6\)`, R`平滑：\(p(\text{漏}\mid\text{故障})=\frac{0+1}{8+2}=0.1\)，\(p(\text{漏}\mid\text{正常})=\frac{2+1}{12+2}=0.214\)`, R`分子：\(0.4\times0.1=0.04\)，\(0.6\times0.214=0.1286\)`, R`\(\frac{0.04}{0.04+0.1286}\)`], a: '约 0.237。不平滑则是 0，太绝对' },
      { q: R`逻辑回归加 L2 正则，\(\lambda=0.1\)（不罚 \(b\)）。当前 \(\mathbf w=(1,-1)^\top,\ b=0\)，样本 \(\mathbf x=(2,1)^\top,\ y=1\)，\(\eta=1\)。走一步。`, en: R`Logistic regression with L2 regularisation, \(\lambda=0.1\) (\(b\) is not penalised). Currently \(\mathbf w=(1,-1)^\top,\ b=0\); the sample is \(\mathbf x=(2,1)^\top,\ y=1\), and \(\eta=1\). Perform one gradient step.`, s: [R`\(a=2-1=1\)，\(p=0.731\)，\(p-y=-0.269\)`, R`\(\nabla_{\mathbf w}=-0.269\,(2,1)+0.1\,(1,-1)=(-0.438,\ -0.369)\)，\(\nabla_b=-0.269\)`, R`\(\mathbf w=(1.438,\ -0.631),\ b=0.269\)`, R`检查：新分数 \(2.876-0.631+0.269=2.514\)，\(p=0.925\)，更接近 1 ✓`], a: R`\(\mathbf w=(1.438,-0.631)^\top,\ b=0.269\)` },
      { q: R`(a) 证明 \(K=2\) 的 softmax 就是 sigmoid。(b) 推导 \(\partial E/\partial a_k=p_k-y_k\)，其中 \(E=-\sum_ky_k\ln p_k\)。`, en: R`(a) Show that the softmax with \(K=2\) is the sigmoid. (b) Derive \(\partial E/\partial a_k=p_k-y_k\), where \(E=-\sum_ky_k\ln p_k\).`, s: [R`(a) \(p_1=\frac{e^{a_1}}{e^{a_1}+e^{a_2}}=\frac1{1+e^{-(a_1-a_2)}}=\sigma(a_1-a_2)\)`, R`(b) \(\ln p_k=a_k-\ln\sum_je^{a_j}\)，设正确类是 \(c\)，则 \(E=-a_c+\ln\sum_je^{a_j}\)`, R`\(\frac{\partial}{\partial a_k}\ln\sum_je^{a_j}=\frac{e^{a_k}}{\sum_je^{a_j}}=p_k\)`, R`\(\frac{\partial(-a_c)}{\partial a_k}=-1\)（当 \(k=c\)），否则 0，即 \(-y_k\)`], a: R`\(\partial E/\partial a_k=p_k-y_k\)。先把对数拆开再求导，比直接对分式求导省事得多` }
    ],
    summary: [
      { t: '判别函数', d: '正负定类别，除以 ‖w‖ 是有符号距离', f: R`a(\mathbf x)=\mathbf w^\top\mathbf x+b` },
      { t: 'LDA', d: '共享协方差 → 直线边界', f: R`\mathbf w=\boldsymbol\Sigma^{-1}(\boldsymbol\mu_1-\boldsymbol\mu_0)` },
      { t: '朴素贝叶斯', d: '给定类别后特征独立，连乘', f: R`p(y{=}k\mid\mathbf x)\propto\pi_k\prod_dp(x_d\mid k)` },
      { t: '逻辑回归', d: '分数经 sigmoid 变概率', f: R`p=\sigma(\mathbf w^\top\mathbf x+b)` },
      { t: '交叉熵与梯度', d: '预测减真实，乘输入', f: R`\nabla E=\sum_n(p_n-y_n)\mathbf x_n` },
      { t: 'softmax', d: '多类的概率，梯度形状不变', f: R`p_k=e^{a_k}/\textstyle\sum_je^{a_j}` }
    ],
    read: [
      { b: 'bishop', s: '4.1–4.3 节', t: '读判别函数、生成式模型和逻辑回归' },
      { b: 'pml1', s: '9.2–9.4 节、10.2–10.3 节', t: '读 LDA、朴素贝叶斯和 softmax 回归' }
    ]
  });
  void gauss; void mul; void inv; void tr; void add;
})();
