/* IN2064 第 12 章：EM 算法。GMM 上的 E/M 循环、一维手算一轮、M 步推导、Jensen、ELBO 与 KL、坐标上升、局部最优、与 k-means 的关系、硬币、缺失数据 */
(function () {
  const L = LIB_in2064, { fmt, range, sum, mean, clamp, rng, gauss, dot, lerp } = LA, V = { x: [0, 10], y: [0, 8] }, BX = [-3.4, 3.4], BY = [-2.7, 2.7], VB = { x: BX, y: BY };
  const D = L.blobs(33, [[[-1.4, .7], [[.7, .45], [.45, .5]], 70], [[.9, 1.1], [[.2, 0], [0, .25]], 40], [[.8, -1], [[.8, -.2], [-.2, .2]], 60]]), CC = ['blue', 'red', 'green'];
  /* 从第 sd 组随机起点跑 EM；结果只算一次 */
  const RUN = {}, run = sd => RUN[sd] || (RUN[sd] = (() => { const r = rng(400 + sd), M = range(3, () => D.X[r.int(D.X.length)]); return L.em(D.X, { pi: [1 / 3, 1 / 3, 1 / 3], mu: M, S: M.map(() => [[.6, 0], [0, .6]]) }, 45); })());
  const soft = (g, X, G) => { const C = X.length; range(C, i => { const r = G ? G[i] : null; if (!r) { g.dot(...X[i], { r: 4.5, c: 'gray', ring: 'white' }); return; } const k = r.indexOf(Math.max(...r)); g.dot(...X[i], { r: 4.8, c: CC[k], a: clamp(1.6 * r[k] - .6, .3, 1), ring: 'white' }); }); };
  const ell = (g, p, o = {}) => g.clip(() => p.mu.forEach((m, k) => { g.cov(m, p.S[k], 1, { c: CC[k], w: 3, a: o.a }); g.cov(m, p.S[k], 2, { c: CC[k], w: 1.6, dash: true, a: o.a }); g.dot(...m, { r: 8, c: CC[k], ring: 'ink' }); }));
  /* 一维手算例：x = 0, 1, 3 */
  const X1 = [0, 1, 3], E1 = p => X1.map(x => { const q = [0, 1].map(k => p.pi[k] * gauss(x, p.mu[k], Math.sqrt(p.v[k]))), s = sum(q); return { q, s, r: q.map(v => v / s) }; }), M1 = e => { const N = [0, 1].map(k => sum(e.map(z => z.r[k]))), mu = N.map((n, k) => sum(X1.map((x, i) => e[i].r[k] * x)) / n); return { N, mu, v: N.map((n, k) => sum(X1.map((x, i) => e[i].r[k] * (x - mu[k]) ** 2)) / n), pi: N.map(n => n / 3) }; }, P0 = { pi: [.5, .5], mu: [0, 2], v: [1, 1] }, E0 = E1(P0), P1 = M1(E0), LLK = p => sum(E1(p).map(z => Math.log(z.s)));
  /* 单参数例：第 1 组固定，只有第 2 组的均值 m 未知 */
  const Z1 = (() => { const r = rng(11); return range(40, i => i < 24 ? r.n(-1.2, .6) : r.n(1.4, .6)); })(), S1 = .6, A1 = Z1.map(x => .5 * gauss(x, -1.2, S1)), F1 = m => sum(Z1.map((x, i) => Math.log(A1[i] + .5 * gauss(x, m, S1) + 1e-300))), G1 = m => Z1.map((x, i) => { const b = .5 * gauss(x, m, S1); return b / (A1[i] + b + 1e-300); }), LB = (g, m) => sum(Z1.map((x, i) => { const r = g[i], a = 1 - r; return (a > 1e-12 ? a * Math.log(A1[i] / a) : 0) + (r > 1e-12 ? r * (Math.log(.5 / (S1 * Math.sqrt(2 * Math.PI))) - (x - m) ** 2 / (2 * S1 * S1) - Math.log(r)) : 0); }));
  /* 硬币 */
  const CH = [4, 1, 5], CO = (() => { let a = .7, b = .3; const H = []; for (let t = 0; t < 7; t++) { const g = CH.map(h => { const p = a ** h * (1 - a) ** (5 - h), q = b ** h * (1 - b) ** (5 - h); return p / (p + q); }); H.push({ a, b, g }); const n = sum(g); a = sum(g.map((v, i) => v * CH[i])) / (5 * n); b = sum(g.map((v, i) => (1 - v) * CH[i])) / (5 * (3 - n)); } return H; })();
  /* 缺失数据：x1 大时 x2 常常没测到 */
  const MI = (() => { const r = rng(5), X = range(90, () => r.mvn([0, 0], [[1.1, .75], [.75, .8]])), ms = X.map(x => x[0] > .35 && r() < .9), ok = X.filter((_, i) => !ms[i]), drop = mean(ok.map(x => x[1])), full = mean(X.map(x => x[1])); let m = [mean(X.map(x => x[0])), drop], C = [[1, 0], [0, 1]]; const H = []; for (let t = 0; t <= 30; t++) { const b = C[0][1] / C[0][0], cv = C[1][1] - b * C[0][1], Z = X.map((x, i) => ms[i] ? [x[0], m[1] + b * (x[0] - m[0]), cv] : [x[0], x[1], 0]); H.push({ m, C, Z }); const n = [mean(Z.map(z => z[0])), mean(Z.map(z => z[1]))], c = (i, j) => mean(Z.map(z => (z[i] - n[i]) * (z[j] - n[j]) + (i && j ? z[2] : 0))); C = [[c(0, 0), c(0, 1)], [c(1, 0), c(1, 1)]]; m = n; } return { X, ms, drop, full, H }; })();

  RCI.chapter(12, {
    title: 'EM 算法', en: 'Expectation Maximisation',
    intro: { need: '第 11 章的高斯混合和责任，第 8 章的拉格朗日乘子。', goals: ['手算一维 GMM 的一整轮 EM', '推导 M 步中 μ、Σ、π 的更新公式', '用 Jensen 不等式写出证据下界 ELBO', '分析每一轮 EM 对似然的影响，并给出证明', '把 EM 用到硬币、缺失数据等其他隐变量问题'] },
    steps: [
      {
        sec: 'A 两步循环', title: '先猜归属，再改参数',
        why: ['GMM 的参数和责任互相依赖，没有闭式解（第 11 章）。', 'EM 把难题拆成两个都有闭式解的小问题，轮流做。', '日常：先凭印象给照片分人，再按分好的更新"这人长什么样"｜工业现场：零件混料时，同时学出每批的尺寸分布和归属'],
        q: '参数和归属都不知道，怎么开始？',
        body: R`和 k-means 一样轮流来，只是换成软的：<ul><li><b>E 步</b>：参数不动，算每个点的责任 \[\gamma_{nk}=\frac{\pi_k\,\mathcal N(\mathbf x_n\mid\boldsymbol\mu_k,\boldsymbol\Sigma_k)}{\sum_j\pi_j\,\mathcal N(\mathbf x_n\mid\boldsymbol\mu_j,\boldsymbol\Sigma_j)}\]</li><li><b>M 步</b>：责任不动，按责任加权重新估计，\(N_k=\sum_n\gamma_{nk}\)：\[\boldsymbol\mu_k=\tfrac1{N_k}\sum_n\gamma_{nk}\mathbf x_n,\quad\pi_k=\tfrac{N_k}N\]\(\boldsymbol\Sigma_k\) 是加权协方差</li></ul>重复到对数似然几乎不再增加。这就是<b>期望最大化</b>（EM）算法。`,
        bodyS: '三个喇叭在广场上放歌，每个人按"听得多清楚"给三个喇叭打分，合计一百分，这是 E 步。然后每个喇叭搬到<b>自己听众的中心</b>，再按听众散得多开调整音量，这是 M 步。<br>大家重新打分，喇叭再搬。来回十几次，三个喇叭就各自站到了一群人中间，椭圆也变成合适的形状。',
        one: 'E 步算责任，M 步按责任加权更新参数，循环。', next: '用三个数字亲手算一轮。',
        scene: '2d', view: VB, knobs: [...L.btns(), { type: 'button', label: '换一组起点', on(s) { s.sd = ((s.sd || 0) + 1) % 8; s.i = 0; s.auto = true; } }],
        draw(g, s, t) { const H = run(s.sd || 0), mx = 60, i = L.play(s, t, i0(s.i), mx), n = Math.floor(i / 2), e = i % 2 === 0, p = H[n].p, G = e && !n ? null : e ? H[n - 1].g : H[n].g; g.grid(1); soft(g, D.X, G); ell(g, p); g.text(-3.25, 2.45, i === 0 ? '起点：三个随机中心' : e ? `第 ${n} 轮 M 步：移动椭圆` : `第 ${n + 1} 轮 E 步：重新上色`, { align: 'left', bold: 1, fs: 16, tag: true, c: e ? 'red' : 'blue' }); s.r = [n, H[n].ll]; },
        info: s => s.r ? `对数似然 <b class="no">${fmt(s.r[1], 1)}</b>（参数已更新 ${s.r[0]} 轮）。颜色越淡，归属越不确定` : ''
      },
      {
        sec: 'A 两步循环', title: '手算一整轮',
        why: ['考试的典型题：给几个一维数据，算一轮 EM。', '步骤固定：密度 → 责任 → 有效人数 → 加权平均。', '日常：合租分电费，先估各自用了几成，再重算每人的标准｜工业现场：核对自己写的 EM 代码，就拿这种小例子比对'],
        q: '三个数据、两个高斯，一轮 EM 怎么算？',
        body: R`数据 \(x=0,1,3\)。初值 \(\pi=(0.5,0.5)\)，\(\mu=(0,2)\)，\(\sigma^2=(1,1)\)。<br><b>E 步</b>：算 \(\pi_k\,\mathcal N(x_n|\mu_k,\sigma_k^2)\)，每行归一化。因为 \(\pi\) 和 \(\sigma\) 相同，公共系数会约掉，只需比较 \(e^{-(x-\mu_k)^2/2}\)。<br><b>M 步</b>：每列加起来是<b>有效人数</b> \(N_k\)，再按责任加权：\[\mu_k=\frac{\sum_n\gamma_{nk}x_n}{N_k},\quad\sigma_k^2=\frac{\sum_n\gamma_{nk}(x_n-\mu_k)^2}{N_k},\quad\pi_k=\frac{N_k}N\]\(\sigma_k^2\) 里用的是<b>刚更新的</b> \(\mu_k\)。画面逐格算出表格。`,
        bodyS: '三个人各坐在 0、1、3 的位置，两个小组长在 0 和 2。坐在 0 的人，近九成算一组的；坐在 1 的人正好在两个组长中间，<b>一人一半</b>；坐在 3 的人几乎全归二组。<br>然后两个组长各自走到自己组员的平均位置，半个人就按半个人算。',
        one: '先按行归一化得责任，再按列加权得新参数。', next: '为什么"加权平均"就是最好的更新？',
        ex: { q: '完成第一轮 EM（数据和初值如上）。', s: [R`\(x=0\)：\(e^0=1\) 对 \(e^{-2}=0.135\)，\(\gamma_1=1/1.135=0.881\)`, R`\(x=1\)：两边都是 \(e^{-0.5}\)，\(\gamma_1=0.5\)`, R`\(x=3\)：\(e^{-4.5}=0.0111\) 对 \(e^{-0.5}=0.6065\)，\(\gamma_1=0.018\)`, R`\(N_1=1.399,\ N_2=1.601\)`, R`\(\mu_1=(0+0.5+0.054)/1.399=0.396\)；\(\mu_2=(0+0.5+2.946)/1.601=2.152\)`, R`\(\sigma_1^2=0.316,\ \sigma_2^2=1.200\)；\(\pi=(0.466,\,0.534)\)`], a: R`\(\mu=(0.396,\,2.152)\)，对数似然从 \(-4.998\) 升到 \(-4.400\)` },
        scene: '2d', view: V, knobs: L.btns(),
        draw(g, s, t) {
          const i = L.play(s, t, 1.4, 5), P = i >= 4 ? P1 : P0, p = L.P(g, [0, 0, 1, .47], { title: i >= 4 ? 'M 步之后：两条加权密度' : '当前参数下的两条加权密度 πₖ·N(x)', x: [-2.6, 5.6], y: [-.05, .4], at: [-2.6, 0], xt: [-2, -1, 0, 1, 2, 3, 4, 5], yt: [0, .1, .2, .3], yn: 1, xl: 'x' }); if (i >= 4) [0, 1].forEach(k => p.plot(x => P0.pi[k] * gauss(x, P0.mu[k], 1), -2.6, 5.6, { c: CC[k], w: 1.5, dash: true, a: .6 })); [0, 1].forEach(k => p.plot(x => P.pi[k] * gauss(x, P.mu[k], Math.sqrt(P.v[k])), -2.6, 5.6, { c: CC[k], w: 3.5, area: 0 })); X1.forEach((x, n) => { p.line(x, 0, x, .36, { c: 'gold', w: 1.5, dash: true }); if (i >= 2) { const r = E0[n].r[0], R = .3, w = .24; p.rect(x - w, .365, 2 * w * r, .026, { fill: 'blue', c: null, r: 0 }); p.rect(x - w + 2 * w * r, .365, 2 * w * (1 - r), .026, { fill: 'red', c: null, r: 0 }); void R; } p.dot(x, 0, { r: 8, c: 'gold', ring: 'ink' }); });
          const q = (n, k) => i >= 1 ? fmt(E0[n].q[k], 4) : '', r = (n, k) => i >= 2 ? fmt(E0[n].r[k], 3) : ''; g.table(0, 4.05, [['x', 'π₁N₁', 'π₂N₂', 'γ₁', 'γ₂'], ...X1.map((x, n) => [x, q(n, 0), q(n, 1), r(n, 0), r(n, 1)]), ['每列之和', '', '', i >= 3 ? fmt(P1.N[0], 3) : '', i >= 3 ? fmt(P1.N[1], 3) : '']], { cw: 1.22, rh: .58, head: 1, fs: 14, hl: (a, b) => (i === 1 && a > 0 && a < 4 && (b === 1 || b === 2)) || (i === 2 && a > 0 && a < 4 && b > 2) || (i === 3 && a === 4 && b > 2) ? 'gold' : null }); g.text(g.narrow ? 6.25 : 6.5, 3.75, ['准备：初始参数', 'E 步 ①：先验 × 密度', 'E 步 ②：每行归一化', 'M 步 ①：有效人数 Nₖ', 'M 步 ②：加权均值和方差', '结果'][i], { align: 'left', bold: 1, fs: g.narrow ? 11.5 : 16, c: i > 2 ? 'red' : 'blue' }); (i >= 4 ? [`μ₁ = ${fmt(P1.mu[0], 3)}　μ₂ = ${fmt(P1.mu[1], 3)}`, `σ₁² = ${fmt(P1.v[0], 3)}　σ₂² = ${fmt(P1.v[1], 3)}`, `π₁ = ${fmt(P1.pi[0], 3)}　π₂ = ${fmt(P1.pi[1], 3)}`] : ['μ = (0, 2)', 'σ² = (1, 1)', 'π = (0.5, 0.5)']).forEach((z, k) => g.text(g.narrow ? 6.25 : 6.5, 3.05 - k * .55, z, { align: 'left', bold: 1, fs: g.narrow ? 11.5 : undefined })); s.ll = i >= 4 ? LLK(P1) : LLK(P0);
        },
        info: s => `对数似然 <b class="no">${fmt(s.ll || 0, 3)}</b>`
      },
      {
        sec: 'A 两步循环', title: 'M 步的公式从哪来',
        q: '为什么 M 步恰好是加权平均？',
        body: R`责任固定后，M 步最大化<b>期望完全对数似然</b>（对数终于能直接作用在每个高斯上）：\[Q=\sum_n\sum_k\gamma_{nk}\big[\ln\pi_k+\ln\mathcal N(\mathbf x_n\mid\boldsymbol\mu_k,\boldsymbol\Sigma_k)\big]\]<ul><li>\(\boldsymbol\mu_k\)：\(\sum_n\gamma_{nk}(\mathbf x_n-\boldsymbol\mu_k)=\mathbf 0\)，得加权平均。左图：平衡时力矩为 0</li><li>\(\pi_k\)：有约束 \(\sum_k\pi_k=1\)，用拉格朗日乘子（第 8 章）：\[\frac{N_k}{\pi_k}+\lambda=0,\ \ \lambda=-N\ \Rightarrow\ \pi_k=\frac{N_k}N\]</li></ul>就是第 4 章的最大似然，只是每个点带上了权重。`,
        bodyS: '左图是一根<b>跷跷板</b>：三个砝码放在 0、1、3 处，重量就是第 1 组的责任。支点放哪里才平？拖动支点，偏了就往一边倒，平的那个位置正是加权平均。<br>右图是"分人数"的得分：第 1 组分得太多太少都不好，最高点恰好是它的有效人数占比。',
        one: 'M 步 = 带权重的最大似然；πₖ 用拉格朗日乘子得 Nₖ/N。', next: '这样来回做，似然会怎么走？',
        hard: R`\(\boldsymbol\Sigma_k\)：\(Q\) 中相关的部分是 \(-\frac12\sum_n\gamma_{nk}\big[\ln|\boldsymbol\Sigma_k|+(\mathbf x_n-\boldsymbol\mu_k)^\top\boldsymbol\Sigma_k^{-1}(\mathbf x_n-\boldsymbol\mu_k)\big]\)。对 \(\boldsymbol\Sigma_k^{-1}\) 求导令零（与第 4 章完全相同，只多了权重）：\[\boldsymbol\Sigma_k=\frac1{N_k}\sum_n\gamma_{nk}(\mathbf x_n-\boldsymbol\mu_k)(\mathbf x_n-\boldsymbol\mu_k)^\top\]\(\lambda=-N\) 的由来：\(\pi_k=-N_k/\lambda\)，对 k 求和 \(1=-N/\lambda\)。`,
        ex: { q: R`责任 \(\gamma_{\cdot1}=(0.881,0.5,0.018)\)，\(N=3\)。用拉格朗日乘子求 \(\pi_1,\pi_2\)。`, s: [R`\(N_1=1.399,\ N_2=3-1.399=1.601\)`, R`最大化 \(1.399\ln\pi_1+1.601\ln\pi_2+\lambda(\pi_1+\pi_2-1)\)`, R`\(\pi_k=-N_k/\lambda\)，相加得 \(\lambda=-3\)`], a: R`\(\pi_1=0.466,\ \pi_2=0.534\)` },
        scene: '2d', view: V, knobs: [{ k: 'm', label: '支点 \\(\\mu_1\\)', min: -.5, max: 3, step: .05, val: 1.6 }, { k: 'p', label: '\\(\\pi_1\\)', min: .05, max: .95, step: .01, val: .8 }],
        draw(g, s) {
          const W = E0.map(z => z.r[0]), T = sum(W.map((w, i) => w * (X1[i] - s.m))), th = clamp(-T * .12, -.32, .32), p = g.panel(0, .1, .5, .86, { title: '跷跷板：砝码重量 = γ₁', x: [-1.4, 4.2], y: [-2.4, 3], free: false }), C = [s.m, -.4], Q = (x, h) => { const u = x - s.m; return [C[0] + u * Math.cos(th) - h * Math.sin(th), C[1] + u * Math.sin(th) + h * Math.cos(th)]; }; p.poly([[C[0], C[1] - .06], [C[0] - .38, C[1] - .95], [C[0] + .38, C[1] - .95]], { fill: 'gold', c: 'ink' }); p.line(...Q(-.9, 0), ...Q(3.8, 0), { c: 'ink', w: 7 }); X1.forEach((x, i) => { const h = .2 + 1.1 * W[i], a = Q(x - .24, .06), b = Q(x + .24, .06), c = Q(x + .24, h), d = Q(x - .24, h); p.poly([a, b, c, d], { fill: 'blue', fa: .7, c: 'ink' }); const e = Q(x, h); p.text(...e, fmt(W[i], 3), { bold: 1, dy: -14 }); }); p.text(s.m, -1.35, 'μ₁ = ' + fmt(s.m), { bold: 1, dy: 18 }); p.text(1.4, 2.6, Math.abs(T) < .04 ? '平了：Σγ(x − μ₁) = 0' : `力矩 Σγ(x − μ₁) = ${fmt(T)}`, { bold: 1, c: Math.abs(T) < .04 ? 'green' : 'red', fs: 15 }); const [a, b] = P1.N, F = x => a * Math.log(x) + b * Math.log(1 - x), q = L.P(g, [.53, .1, 1, .86], { title: '得分 N₁ ln π₁ + N₂ ln(1 − π₁)', x: [0, 1], y: [-5.4, -1.8], xt: [0, .25, .5, .75, 1], xn: 2, yt: [-5, -4, -3, -2], xl: 'π₁' }); q.clip(() => q.plot(F, .03, .97, { c: 'purple', w: 4 })); q.line(a / 3, -5.4, a / 3, F(a / 3), { c: 'green', dash: true, w: 2 }); q.text(a / 3, g.narrow ? -4.6 : -5.1, 'N₁/N = ' + fmt(a / 3, 3), { c: 'green', bold: 1, align: 'left', dx: 8 }); q.dot(s.p, F(s.p), { r: 9, c: 'gold', ring: 'ink' }); s.r = [T, F(s.p)];
        },
        info: s => s.r ? `力矩 ${fmt(s.r[0])}（在 μ₁ = ${fmt(P1.mu[0], 3)} 时为 0），得分 <b class="no">${fmt(s.r[1], 3)}</b>（在 π₁ = ${fmt(P1.pi[0], 3)} 时最高）` : ''
      },
      {
        sec: 'B 为什么有效', title: 'Jensen 不等式',
        g: { q: '两个数 1 和 9。"先平均再取对数"和"先取对数再平均"，哪个大？', o: ['先平均再取对数', '先取对数再平均', '一样大'], a: 0, why: 'ln 5 = 1.61，而 (ln 1 + ln 9)/2 = 1.10。对数曲线往上拱，弦总在曲线下方。' },
        q: '对数卡在求和外面，能不能搬进去？',
        body: R`\(\ln\) 是凹函数（向上拱），弦永远在曲线下方。所以对任何权重 \(q_k\ge0,\ \sum_kq_k=1\)：\[\ln\Big(\sum_kq_k\,u_k\Big)\ \ge\ \sum_kq_k\ln u_k\]这叫 <b>Jensen 不等式</b>。用它可以把对数搬进求和里面，代价是等号变成"≥"，得到一个<b>下界</b>。什么时候取等号？所有 \(u_k\) 都相等时，弦缩成一个点。下一步要用这一点：选一个好的 \(q\)，让下界正好贴住真实值。`,
        bodyS: '两个人站在一座拱桥上，一个低一个高。在他们之间拉一根<b>直绳子</b>，绳子上的任何一点都在桥面下方。<br>桥面上的高度是"先平均再取对数"，绳子上的高度是"先取对数再平均"。两人越靠近，绳子离桥面越近；站到同一个地方，绳子就贴着桥面了。',
        one: '凹函数：ln(平均) ≥ 平均(ln)，全相等时取等号。', next: '用它给似然做一个好算的下界。',
        ex: { q: R`\(u=(1,9)\)，\(q=(0.25,0.75)\)。验证 Jensen 不等式。`, s: [R`左边：\(\ln(0.25+6.75)=\ln7=1.946\)`, R`右边：\(0.25\ln1+0.75\ln9=1.648\)`], a: R`\(1.946\ge1.648\) ✓，差 0.298` },
        scene: '2d', view: V, knobs: [{ k: 'a', label: '\\(u_1\\)', min: .3, max: 9.5, step: .1, val: 1 }, { k: 'b', label: '\\(u_2\\)', min: .3, max: 9.5, step: .1, val: 9 }, { k: 'q', label: '\\(q_2\\)', min: 0, max: 1, step: .05, val: .5 }],
        draw(g, s) {
          const { a, b, q } = s, m = (1 - q) * a + q * b, c = (1 - q) * Math.log(a) + q * Math.log(b), p = L.P(g, [0, 0, 1, 1], { title: 'y = ln u', x: [0, 10], y: [-1.4, 2.9], at: [0, 0], xt: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], yt: [-1, 0, 1, 2], xl: 'u' }); p.clip(() => p.plot(Math.log, .2, 10, { c: 'blue', w: 4.5 })); p.dot(a, Math.log(a), { r: 8, c: 'orange', ring: 'ink' }); p.dot(b, Math.log(b), { r: 8, c: 'orange', ring: 'ink' }); p.text(a, Math.log(a), 'u₁', { c: 'orange', bold: 1, dx: -18, dy: -13 }); p.text(b, Math.log(b), 'u₂', { c: 'orange', bold: 1, dx: 14, dy: 18 }); if (s.locked) return; p.line(a, Math.log(a), b, Math.log(b), { c: 'orange', w: 3 }); p.line(m, 0, m, Math.log(m), { c: 'mut', dash: true, w: 1.5 }); p.line(m, c, m, Math.log(m), { c: 'red', w: 5 }); p.dot(m, Math.log(m), { r: 9, c: 'blue', ring: 'ink' }); p.dot(m, c, { r: 9, c: 'green', ring: 'ink' }); p.text(m, Math.log(m), `ln(平均) = ${fmt(Math.log(m), 3)}`, { c: 'blue', bold: 1, dy: -22, dx: -20 }); p.text(m, c, `平均(ln) = ${fmt(c, 3)}`, { c: 'green', bold: 1, dy: 24, dx: 30 }); s.r = Math.log(m) - c;
        },
        info: s => s.r == null ? '' : `差距（红线）= <b class="no">${fmt(s.r, 3)}</b>，永远不小于 0`
      },
      {
        sec: 'B 为什么有效', title: '证据下界：似然 = ELBO + KL',
        q: '怎样给对数似然造一个好算的下界？',
        body: R`对任意分布 \(q(z)\)，乘一个除一个，再用 Jensen：\[\ln p(x)=\ln\sum_zq(z)\frac{p(x,z)}{q(z)}\ge\underbrace{\sum_zq(z)\ln\frac{p(x,z)}{q(z)}}_{\text{ELBO}(q,\theta)}\]差多少可以精确写出：\[\ln p(x)=\mathrm{ELBO}(q,\theta)+\mathrm{KL}\big(q\,\|\,p(z|x)\big)\]<b>KL 散度</b>衡量两个分布的差别，不小于 0，相等时才为 0。所以取 \(q(z)=p(z|x)\)，也就是<b>责任</b>，下界就顶到天花板。这正是 E 步。例子：第 11 章的 \(x=1\)，后验 \((0.871,0.129)\)。`,
        bodyS: '天花板的高度是我们想知道、却不好量的似然。你手里有一根<b>伸缩杆</b>（绿色），无论怎么调，都不会超过天花板；离天花板还差的那截（红色）就是 KL。<br>拖动 \\(q_1\\)，也就是你猜"来自第 1 组"的把握。猜得和真正的后验一样时，红色那截正好消失，杆子顶到天花板。',
        one: 'ln p(x) = ELBO + KL；q 取后验时 KL = 0，下界贴紧。', next: '下界贴紧以后，再做 M 步会怎样？',
        hard: R`把 \(p(x,z)=p(z|x)\,p(x)\) 代入 ELBO：\[\sum_zq\ln\frac{p(z|x)\,p(x)}{q}=\ln p(x)\sum_zq-\sum_zq\ln\frac{q}{p(z|x)}=\ln p(x)-\mathrm{KL}(q\|p(z|x))\]移项就是上面的等式。\(\mathrm{KL}\ge0\) 由 Jensen 直接得到：\(-\mathrm{KL}=\sum q\ln\frac pq\le\ln\sum q\frac pq=\ln1=0\)。`,
        ex: { q: R`\(\pi_1\mathcal N_1=0.1452,\ \pi_2\mathcal N_2=0.0216\)。取 \(q=(0.5,0.5)\)，求 ELBO 和 KL。`, s: [R`\(\ln p(x)=\ln0.1668=-1.791\)`, R`\(\mathrm{ELBO}=0.5\ln\frac{0.1452}{0.5}+0.5\ln\frac{0.0216}{0.5}=-0.618-1.571=-2.189\)`, R`\(\mathrm{KL}=-1.791-(-2.189)\)`], a: R`ELBO \(=-2.189\)，KL \(=0.398\)` },
        scene: '2d', view: V, knobs: [{ k: 'q', label: '\\(q_1=q(z=1)\\)', min: .01, max: .99, step: .01, val: .3 }, { type: 'button', label: 'E 步：令 q = 后验', on(s) { s.q = .87; } }],
        draw(g, s) {
          const a = .6 * gauss(1, 0, 1), b = .4 * gauss(1, 3, 1), lp = Math.log(a + b), F = q => q * Math.log(a / q) + (1 - q) * Math.log(b / (1 - q)), e = F(s.q), y0 = -4.4, p = g.panel(0, 0, .42, 1, { title: 'ln p(x) 拆成两段', x: [0, 4], y: [y0 - .25, -1.35] }); p.rect(.35, y0, 1.1, lp - y0, { fill: 'blue', fa: .6, c: null, r: 0 }); p.text(.9, y0, 'ln p(x)', { bold: 1, dy: 14, c: 'blue' }); p.rect(2.1, y0, 1.1, e - y0, { fill: 'green', fa: .7, c: null, r: 0 }); p.rect(2.1, e, 1.1, lp - e, { fill: 'red', fa: .7, c: null, r: 0 }); p.text(2.65, y0, 'ELBO + KL', { bold: 1, dy: 14 }); p.line(.1, lp, 3.9, lp, { c: 'ink', w: 3 }); p.text(.9, lp, fmt(lp, 3), { bold: 1, dy: -14, c: 'blue' }); p.text(2.65, (y0 + e) / 2, 'ELBO\n' + fmt(e, 3), { bold: 1, bg: false }); if (lp - e > .12) p.text(3.25, (lp + e) / 2, 'KL ' + fmt(lp - e, 3), { bold: 1, c: 'red', align: 'left' }); const q = L.P(g, [.45, 0, 1, 1], { title: 'ELBO 随 q₁ 变化', x: [0, 1], y: [-4.4, -1.35], xt: [0, .25, .5, .75, 1], xn: 2, yt: [-4, -3, -2], xl: 'q₁' }); q.line(0, lp, 1, lp, { c: 'blue', w: 3, dash: true }); q.clip(() => q.plot(F, .005, .995, { c: 'green', w: 4.5 })); const r = a / (a + b); q.line(r, -4.4, r, lp, { c: 'mut', dash: true }); q.text(r, -4.2, '后验 ' + fmt(r, 3), { bold: 1, align: 'right', dx: -8, c: 'mut' }); q.line(s.q, e, s.q, lp, { c: 'red', w: 4 }); q.dot(s.q, e, { r: 9, c: 'gold', ring: 'ink' }); s.r = [e, lp - e];
        },
        info: s => s.r ? `ELBO = <b style="color:#0a8a5f">${fmt(s.r[0], 3)}</b>，KL = <b class="no">${fmt(s.r[1], 3)}</b>，两者之和总是 −1.791` : ''
      },
      {
        sec: 'B 为什么有效', title: 'E 步、M 步与下界',
        g: { q: 'E 步让下界在当前参数处贴住似然，M 步爬到下界的最高点。新位置的似然和原来比？', o: ['可能更低', '一定不低于原来', '直接到达似然的全局最高点，这一轮就能收工'], a: 1, why: '新位置的下界比原来高，而似然永远在下界上方，所以似然至少涨了那么多。' },
        why: ['迭代算法得弄清楚：每走一轮，结果是怎么变的。', '这套"先找下界，再优化下界"的办法，后来发展成变分推断。', '日常：爬一段陡坡，分几次落脚｜工业现场：训练时把对数似然画成曲线，盯着它的走势'],
        q: 'E 步、M 步轮流做，似然会怎么变？',
        body: R`两步都在提高<b>同一个</b> ELBO：<ul><li>E 步：\(\theta\) 固定，把 \(q\) 换成后验，KL 变 0，下界在 \(\theta_{\text{旧}}\) 处贴紧</li><li>M 步：\(q\) 固定，找下界最高的 \(\theta_{\text{新}}\)</li></ul>连起来：\[\ln p(\theta_{\text{新}})\ \ge\ \mathrm{ELBO}(q,\theta_{\text{新}})\ \ge\ \mathrm{ELBO}(q,\theta_{\text{旧}})\ =\ \ln p(\theta_{\text{旧}})\]画面：一维混合，只有第 2 组的均值 \(m\) 未知。蓝线是真正的对数似然，绿线是当前的下界（对高斯来说是抛物线）。不用选学习率，步长自动合适。`,
        bodyS: '浓雾里爬山，看不清整座山，只能摸到脚下。你在脚下搭一架<b>弯弯的梯子</b>：它刚好碰到脚下这一点，其他地方都在山坡下面。<br>爬到梯子最高处，山坡一定不比那里低，所以你肯定升高了。换个地方再搭一架，再爬。看绿色的弧线怎么一次次把金点往山顶送。',
        one: 'ln p(新) ≥ ELBO(新) ≥ ELBO(旧) = ln p(旧)：似然不降。', next: '不降，是不是就一定能到最高点？',
        scene: '2d', view: V, knobs: [{ k: 'm0', label: '起点 \\(m\\)', min: -2.4, max: 3.6, step: .1, val: 3.4 }, ...L.btns()],
        draw(g, s, t) {
          if (s.lm !== s.m0) { s.lm = s.m0; s.i = 0; s.tl = t; } const i = s.locked ? 0 : L.play(s, t, 1.1, 12), n = Math.floor(i / 2), P = L.memo(s, 'P', [s.m0], () => { const P = [s.m0]; range(7, () => { const r = G1(P[P.length - 1]); P.push(sum(r.map((v, k) => v * Z1[k])) / sum(r)); }); return P; }), C = s.C || (s.C = range(131, k => { const m = -2.6 + k * .05; return [m, F1(m)]; })), m = P[n], up = i % 2 === 1, r = L.memo(s, 'g', [m], () => G1(m)), p = L.P(g, [0, 0, 1, 1], { title: '对数似然（蓝）和当前的下界（绿）', x: [-2.7, 4], y: [-150, -46], xt: [-2, -1, 0, 1, 2, 3], yt: [-140, -120, -100, -80, -60], xl: 'm' }); p.clip(() => p.path(C, { c: 'blue', w: 4.5 })); if (s.locked) { p.dot(m, F1(m), { r: 9, c: 'gold', ring: 'ink' }); return; } const lb = x => LB(r, x), x2 = P[n + 1]; p.clip(() => p.plot(lb, -2.7, 4, { c: 'green', w: 3.5 })); P.slice(0, n + 1).forEach((q, k) => p.dot(q, F1(q), { r: 4.5, c: 'orange', a: k === n ? 0 : .8 })); p.dot(m, F1(m), { r: 9, c: up ? 'gray' : 'gold', ring: 'ink' }); if (up) { p.line(x2, lb(x2), x2, F1(x2), { c: 'gold', w: 3 }); p.dot(x2, lb(x2), { r: 7, c: 'green', ring: 'ink' }); p.dot(x2, F1(x2), { r: 9, c: 'gold', ring: 'ink' }); } p.text(-2.55, -51, up ? 'M 步：走到下界的最高点，似然升得更多' : 'E 步：在当前位置搭一条贴住的下界', { align: 'left', bold: 1, fs: 16, c: up ? 'red' : 'blue' }); s.r = up ? [x2, F1(x2)] : [m, F1(m)];
        },
        info: s => s.r ? `m = <b>${fmt(s.r[0], 3)}</b>，对数似然 <b class="no">${fmt(s.r[1], 2)}</b>` : ''
      },
      {
        sec: 'B 为什么有效', title: '只保证局部最优：多跑几次',
        q: '不下降，是不是就一定找到最好的？',
        body: R`不是。EM 只会上山，停在哪座山取决于起点。画面从 8 组随机起点真跑：每条线都<b>单调上升</b>，但终点有高有低。拖动编号看每次停在哪种分法上。<ul><li>多跑几次，取对数似然最高的</li><li>用 k-means 的结果做起点，又快又稳</li><li>停止条件：对数似然的增量小于某个阈值，例如 \(10^{-6}N\)</li></ul>EM 的收敛一般是<b>线性</b>的：开头几轮涨得快，后面越来越慢；各组重叠得越厉害越慢，因为归属老是定不下来。`,
        bodyS: '八个人被随机空投到一片山区，都按同一条规矩走：<b>只上不下</b>。结果有人登上最高峰，有人困在小山包上，再怎么努力也上不去了。<br>右边八条线就是他们的海拔记录。没有一条往下走，但停下的高度不一样。所以要多投放几个人，听最高的那个报位置。',
        one: 'EM 单调上升但只到局部最优；多起点取最高。', next: '它和 k-means 那么像，到底是什么关系？',
        scene: '2d', view: V, knobs: [{ k: 'n', label: '第几个起点', min: 1, max: 8, step: 1, val: 1 }, { k: 'it', label: '轮数', min: 0, max: 44, step: 1, val: 44 }],
        draw(g, s, t) {
          const nd = Math.min(8, 1 + Math.floor(t / .12)), H = run(s.n - 1), h = H[s.it], p = g.panel(0, .04, .56, .84, { title: `起点 ${s.n}，第 ${s.it} 轮`, x: BX, y: BY, free: false }); soft(p, D.X, h.g); ell(p, h.p); const q = L.P(g, [.59, .04, 1, .84], { title: '对数似然', x: [0, 45], y: [-560, -446], xt: [0, 10, 20, 30, 40], yt: [-540, -500, -460], xl: '轮', pad: { l: 48 } }); range(nd, k => { const R = run(k); if (k !== s.n - 1) q.clip(() => q.path(R.map((z, i) => [i, z.ll]), { c: 'gray', w: 2, a: .8 })); }); q.clip(() => q.path(H.map((z, i) => [i, z.ll]), { c: 'blue', w: 4 })); q.dot(s.it, Math.max(-560, h.ll), { r: 8, c: 'gold', ring: 'ink' }); s.r = h.ll; s.b = nd === 8 ? Math.max(...range(8, k => run(k)[44].ll)) : null;
        },
        info: s => s.r == null ? '' : `这次对数似然 <b class="no">${fmt(s.r, 1)}</b>${s.b == null ? '' : `，8 个起点里最好的是 ${fmt(s.b, 1)}`}`
      },
      {
        sec: 'C 更多用法', title: 'k-means 是 EM 的极限',
        q: '软的 EM 和硬的 k-means 是什么关系？',
        body: R`让所有分量共用一个固定的圆形协方差 \(\epsilon\mathbf I\)，责任变成：\[\gamma_{nk}=\frac{\pi_k\exp\!\big(-\|\mathbf x_n-\boldsymbol\mu_k\|^2/2\epsilon\big)}{\sum_j\pi_j\exp\!\big(-\|\mathbf x_n-\boldsymbol\mu_j\|^2/2\epsilon\big)}\]\(\epsilon\to0\) 时，最近的那个中心独占，责任变成 0/1，与 \(\pi_k\) 无关：这就是 k-means 的<b>分配步</b>。M 步的加权平均变成组内平均，就是<b>更新步</b>。对数似然乘以 \(-2\epsilon\) 后趋于 \(J\)。拖动 \(\epsilon\)，看过渡带从宽变窄，最后剩一条线。`,
        bodyS: '两家店争顾客。<b>宽松</b>的时候，住在中间的人今天去这家明天去那家，各算一部分；规矩越来越严，最后变成"离谁近就只许去谁家"，中间画出一条死板的分界线。<br>左边的颜色由渐变变成一刀切；右边那条曲线从缓坡变成一堵墙。',
        one: '共用协方差 εI，ε → 0，EM 就变成 k-means。', next: '隐变量不一定是"第几个高斯"。换成硬币试试。',
        scene: '2d', view: V, knobs: [{ k: 'e', label: '\\(\\log_{10}\\epsilon\\)', min: -2.5, max: .8, step: .1, val: .2 }, { k: 'p', label: '\\(\\pi_1\\)（蓝）', min: .1, max: .9, step: .1, val: .7 }],
        draw(g, s) {
          const A = [-1.4, -.6], B = [1.4, .8], e = 10 ** s.e, f = x => { const d = (L.d2(x, A) - L.d2(x, B)) / (2 * e) + Math.log((1 - s.p) / s.p); return LA.sigmoid(clamp(d, -500, 500)); }, G = L.memo(s, 'G', [s.e, s.p], () => L.grid((x, y) => f([x, y]), BX, BY, 54)), X = s.X || (s.X = L.blobs(14, [[A, [[.5, 0], [0, .45]], 40], [B, [[.5, 0], [0, .45]], 40]]).X), p = g.panel(0, .04, .6, .9, { title: '底色：第 2 组的责任 γ₂', x: BX, y: BY, free: false }); L.phe(p, G); X.forEach(x => { const r = f(x); p.dot(...x, { r: 4.8, c: r > .5 ? 'red' : 'blue', a: .35 + 1.3 * Math.abs(r - .5), ring: 'white' }); }); L.hline(p, LA.sub(B, A), -(dot(B, B) - dot(A, A)) / 2, { c: 'ink', w: 2.5, dash: true, x: BX, y: BY }); [[A, 'blue'], [B, 'red']].forEach(([m, c]) => { p.dot(...m, { r: 11, c, ring: 'ink' }); p.cross(...m, { c: 'white', r: 5, w: 2.5 }); }); const q = L.P(g, [.63, .16, 1, .78], { title: '沿两中心连线的 γ₂', x: [0, 1], y: [-.05, 1.1], at: [0, 0], xt: [0, .5, 1], xn: 1, yt: [0, .5, 1], yn: 1, xl: '位置' }); q.path(range(201, i => [i / 200, f([lerp(A[0], B[0], i / 200), lerp(A[1], B[1], i / 200)])]), { c: 'purple', w: 4 }); q.line(.5, 0, .5, 1, { c: 'ink', dash: true, w: 1.5 }); s.r = mean(X.map(x => { const r = f(x); return r > .05 && r < .95 ? 1 : 0; }));
        },
        info: s => s.r == null ? '' : `犹豫不决的点（责任在 0.05–0.95 之间）：<b class="no">${fmt(s.r * 100, 0)}%</b>。虚线是 k-means 的分界`
      },
      {
        sec: 'C 更多用法', title: '两枚硬币：换一种分布也一样',
        why: ['EM 不是高斯专用，只要有隐变量就能用。', '套路不变：先算隐变量的后验，再按"期望次数"估参数。', '日常：两个人轮流记账，笔迹难辨，只能按习惯猜是谁记的｜工业现场：两条产线混装，次品率不同，倒推每箱来自哪条线'],
        q: '隐变量是"用了哪枚硬币"，怎么做 EM？',
        body: R`两枚不均匀的硬币 A、B，正面概率 \(\theta_A,\theta_B\) 未知。每次随机拿一枚连抛 5 下，做 3 次，得到正面 \(4,1,5\) 次，但<b>没记下用的是哪枚</b>。<ul><li>E 步：第 i 次用 A 的责任 \[\gamma_i=\frac{\theta_A^{h_i}(1-\theta_A)^{5-h_i}}{\theta_A^{h_i}(1-\theta_A)^{5-h_i}+\theta_B^{h_i}(1-\theta_B)^{5-h_i}}\]</li><li>M 步：<b>期望正面数 ÷ 期望总次数</b> \[\theta_A=\frac{\sum_i\gamma_ih_i}{5\sum_i\gamma_i}\]</li></ul>\(\theta_B\) 同理，用 \(1-\gamma_i\)。组合数 \(\binom5{h}\) 上下都有，约掉了。`,
        bodyS: '两枚做过手脚的硬币装在一个口袋里，每次摸一枚抛五下。只记了正面几次，忘了是哪枚。<br>先随便猜：A 爱出正面，B 爱出反面。那么"5 次全正"几乎肯定是 A，<b>记 0.99 次给 A</b>，0.01 次给 B。三次都分完，再重新统计两枚硬币的正面率。猜得越来越准，直到不再变。',
        one: 'M 步 = 期望计数的比例；任何隐变量模型都能套。', next: '还有哪些问题里藏着隐变量？',
        ex: { q: R`初值 \(\theta_A=0.7,\ \theta_B=0.3\)，正面数 \(4,1,5\)（各抛 5 下）。算一轮 EM。`, s: [R`似然比 \(\big(\frac{0.7}{0.3}\big)^{2h-5}\)：\(h=4\) 时 \(2.333^3=12.7\)，\(h=1\) 时 \(1/12.7\)，\(h=5\) 时 \(2.333^5=69.2\)`, R`\(\gamma=(0.927,\ 0.073,\ 0.986)\)，和为 1.986`, R`\(\theta_A=\frac{0.927\cdot4+0.073\cdot1+0.986\cdot5}{5\times1.986}=\frac{8.71}{9.93}\)`, R`\(\theta_B=\frac{10-8.71}{15-9.93}=\frac{1.29}{5.07}\)`], a: R`\(\theta_A=0.877,\ \theta_B=0.254\)` },
        scene: '2d', view: V, knobs: L.btns('下一轮'),
        draw(g, s, t) {
          const i = L.play(s, t, 1.6, 6), h = CO[i]; g.text(0, 7.7, `第 ${i} 轮后的参数`, { align: 'left', bold: 1, fs: 17 }); CH.forEach((c, k) => { const y = 6.6 - k * 1.35; g.text(0, y, `第 ${k + 1} 次`, { align: 'left', bold: 1, c: 'mut' }); range(5, j => { g.circle(1.5 + j * .62, y, .25, { fill: j < c ? 'gold' : 'panel', c: 'ink', w: 1.6 }); g.text(1.5 + j * .62, y, j < c ? '正' : '反', { fs: 12, bg: false, bold: 1 }); }); const x0 = 5, w = 4.8; g.rect(x0, y - .28, w * h.g[k], .56, { fill: 'blue', fa: .75, c: null, r: 0 }); g.rect(x0 + w * h.g[k], y - .28, w * (1 - h.g[k]), .56, { fill: 'red', fa: .75, c: null, r: 0 }); g.text(x0 + w / 2, y, `γ_A = ${fmt(h.g[k], 3)}`, { bold: 1, tag: true }); }); g.text(7.4, 7.35, '这次用的是谁？　蓝 A　红 B', { bold: 1, c: 'mut' }); const p = L.P(g, [0, .57, 1, 1], { title: '估计的正面概率', x: [0, 6.3], y: [0, 1.08], xt: [0, 1, 2, 3, 4, 5, 6], yt: [0, .5, 1], yn: 1, xl: '轮' }); [['a', 'blue', 'θ_A'], ['b', 'red', 'θ_B']].forEach(([k, c, n]) => { p.path(CO.slice(0, i + 1).map((z, j) => [j, z[k]]), { c, w: 4 }); CO.slice(0, i + 1).forEach((z, j) => p.dot(j, z[k], { r: 5, c, ring: 'white' })); p.text(i, h[k], `${n} = ${fmt(h[k], 3)}`, { c, bold: 1, dy: (k === 'a' ? 20 : -20) * (g.narrow ? -.7 : 1), dx: i > 4 ? -30 : 34 }); });
        },
        info: s => { const h = CO[clamp(s.i || 0, 0, 6)]; return `θ_A = <b style="color:#1f5fe0">${fmt(h.a, 3)}</b>，θ_B = <b class="no">${fmt(h.b, 3)}</b>`; }
      },
      {
        sec: 'C 更多用法', title: '缺失数据，和实战清单',
        g: { q: '90 个工件测两个尺寸 x₁、x₂。这两个尺寸正相关（一个大，另一个往往也大）。x₁ 大的工件，x₂ 经常没测到。直接删掉不完整的行，x₂ 的平均值会？', o: ['基本不变', '系统性偏小', '系统性偏大'], a: 1, why: '两个尺寸正相关。删掉的多是 x₁ 大的，也就是 x₂ 大的，剩下的平均自然偏小。' },
        q: '除了混合模型，EM 还能用在哪？',
        body: R`把<b>没测到的值</b>当作隐变量：<ul><li>E 步：用当前的高斯，按条件分布 \(p(x_2|x_1)\) 补上期望值，并记住补的不确定性（条件方差）</li><li>M 步：用补好的数据重新算均值和协方差，方差要把那份不确定性加回去</li></ul><b>实战清单</b>：<ul><li>k-means 初始化，多次重启</li><li>在对数域里算责任，避免下溢</li><li>协方差加 \(10^{-6}\mathbf I\) 左右的下限</li><li>画对数似然曲线：下降就是代码有错</li></ul>同样的思路还用于隐马尔可夫模型和概率 PCA（第 13 章）。`,
        bodyS: '问卷里有些人没填体重，偏偏多是大个子。把他们整行删掉，全班平均体重就被<b>拉低</b>了。<br>更好的做法：按身高推一个最可能的体重先填上（空心圈），再重新算平均和"身高体重的关系"，关系变了，再重新推。几轮下来，平均值回到该在的地方，比直接删掉准得多。',
        one: '缺的值也是隐变量：按条件分布补，再重估，循环。', next: '数据有几百维时，怎么找出真正重要的几个方向？下一章：降维。',
        scene: '2d', view: V, knobs: L.btns('下一轮'),
        draw(g, s, t) {
          const i = s.locked ? 0 : L.play(s, t, .3, 30), h = MI.H[i], p = g.panel(0, .04, .6, .9, { title: s.locked ? '测到的数据（底部短线：x₂ 缺失）' : `第 ${i} 轮：空心圈是补上的期望值`, x: BX, y: BY, free: false }); p.line(-3.4, 0, 3.4, 0, { c: 'line' }); p.line(0, -2.7, 0, 2.7, { c: 'line' }); MI.X.forEach((x, k) => { if (!MI.ms[k]) p.dot(...x, { r: 4.8, c: 'blue', ring: 'white' }); else { p.line(x[0], -2.65, x[0], -2.4, { c: 'orange', w: 2.5 }); if (!s.locked) { p.line(x[0], -2.4, x[0], h.Z[k][1], { c: 'orange', w: 1, a: .3 }); p.circle(...h.Z[k].slice(0, 2), .09, { c: 'orange', w: 2 }); } } }); if (s.locked) return; p.clip(() => p.cov(h.m, h.C, 2, { c: 'ink', w: 3 })); p.dot(...h.m, { r: 8, c: 'gold', ring: 'ink' }); const q = L.P(g, [.63, .1, 1, .82], { title: 'x₂ 的平均值', x: [0, 31], y: [-.36, .16], xt: [0, 10, 20, 30], yt: [-.3, -.2, -.1, 0, .1], yn: 1, xl: '轮', pad: { l: 46 } }); q.line(0, MI.full, 31, MI.full, { c: 'green', w: 2.5, dash: true }); q.text(30, MI.full, '全部测到时', { c: 'green', bold: 1, align: 'right', dy: 17 }); q.line(0, MI.drop, 31, MI.drop, { c: 'red', w: 2.5, dash: true }); q.text(30, MI.drop, '删掉缺失行', { c: 'red', bold: 1, align: 'right', dy: g.narrow ? -12 : 16 }); q.path(MI.H.slice(0, i + 1).map((z, k) => [k, z.m[1]]), { c: 'gold', w: 4 }); q.dot(i, h.m[1], { r: 7, c: 'gold', ring: 'ink' }); s.r = h.m[1];
        },
        info: s => s.r == null ? '' : `EM 估计 <b class="no">${fmt(s.r, 3)}</b>；删行 ${fmt(MI.drop, 3)}；全部测到时 ${fmt(MI.full, 3)}`,
        note: '缺不缺只取决于测到的 x₁（随机缺失），EM 才能修正。如果缺失取决于 x₂ 自己，还需要对缺失机制建模。'
      }
    ],
    quiz: [
      { q: 'EM 的 E 步在做什么？', o: ['固定责任，更新模型的参数', '固定参数，算隐变量的后验', '对似然求梯度，走一步上升', '把责任改成 0 或 1'], a: 1, e: '参数不动，用贝叶斯公式算后验。这等于把 ELBO 中的 q 取成后验，使 KL 为 0。' },
      { q: 'EM 运行中，某一轮的对数似然（不含先验）比上一轮低了 5。最可能的原因？', o: ['学习率太大', '属于正常波动', '数据太少', '代码有错误'], a: 3, e: '理论保证每一轮不下降（只允许舍入误差）。EM 没有学习率。明显下降说明 E 步或 M 步写错了。' },
      { q: R`5 个点对第 2 组的责任是 \(1,\,0.5,\,0,\,0.5,\,1\)。更新后 \(\pi_2\) 是？`, o: ['0.6', '3', '0.5', '0.4'], a: 0, e: R`\(N_2=1+0.5+0+0.5+1=3\)，\(\pi_2=N_2/N=3/5=0.6\)。` },
      { q: 'ELBO 什么时候正好等于 ln p(x)？', o: ['数据恰好服从高斯分布时', '参数已经到达最优点时', 'q(z) 等于后验 p(z|x) 时', '分量个数 K 取得正确时'], a: 2, e: R`两者之差是 \(\mathrm{KL}(q\|p(z|x))\)，只有 q 等于后验时才为 0，与参数是否最优无关。` },
      { q: '关于 EM 收敛，哪句正确？', o: ['跑够轮数就能找到全局最优', '似然单调不降，常停在局部最优', '每一轮都严格上升，所以停不下来', '收敛速度只由样本数量决定，和各组之间重叠多少没有关系'], a: 1, e: '单调性由"下界 + 爬升"保证，但起点决定停在哪座山。组重叠越厉害收敛越慢。' },
      { q: '什么条件下 GMM 的 EM 会退化成 k-means？', o: ['分量个数 K 正好等于 2 时', '数据事先做过标准化处理时', '各个分量的混合比例相等时', R`协方差都是 \(\epsilon\mathbf I\)，\(\epsilon\to0\)`], a: 3, e: R`此时责任只认最近的中心，变成 0/1；加权平均变成组内平均。混合比例 \(\pi_k\) 不再起作用。` }
    ],
    drills: [
      { q: R`数据 \(x=2,4,6\)，E 步得到 \(\gamma_{\cdot1}=(1,\,0.5,\,0)\)。求 M 步之后两组的 \(\mu,\sigma^2,\pi\)。`, en: R`Data \(x=2,4,6\); the E-step yields \(\gamma_{\cdot1}=(1,\,0.5,\,0)\). Compute \(\mu,\sigma^2,\pi\) of both components after the M-step.`, s: [R`\(N_1=1.5,\ N_2=1.5\)`, R`\(\mu_1=(2+2)/1.5=2.667\)，\(\mu_2=(2+6)/1.5=5.333\)`, R`\(\sigma_1^2=\frac{1\cdot(-0.667)^2+0.5\cdot(1.333)^2}{1.5}=\frac{0.444+0.889}{1.5}\)`, '第 2 组由对称性相同'], a: R`\(\mu=(2.667,\,5.333)\)，\(\sigma^2=(0.889,\,0.889)\)，\(\pi=(0.5,0.5)\)` },
      { q: R`用拉格朗日乘子推导 \(\pi_k=N_k/N\)：最大化 \(\sum_kN_k\ln\pi_k\)，满足 \(\sum_k\pi_k=1\)。`, en: R`Derive \(\pi_k=N_k/N\) using a Lagrange multiplier: maximise \(\sum_kN_k\ln\pi_k\) subject to \(\sum_k\pi_k=1\).`, s: [R`\(\mathcal L=\sum_kN_k\ln\pi_k+\lambda\big(\sum_k\pi_k-1\big)\)`, R`\(\partial\mathcal L/\partial\pi_k=N_k/\pi_k+\lambda=0\Rightarrow\pi_k=-N_k/\lambda\)`, R`对 k 求和：\(1=-\frac1\lambda\sum_kN_k=-\frac N\lambda\Rightarrow\lambda=-N\)`], a: R`\(\pi_k=N_k/N\)。目标是凹函数，约束是线性的，所以这是最大值；\(\pi_k\ge0\) 自动满足` },
      { q: R`两枚硬币，\(\theta_A=0.8,\ \theta_B=0.5\)，每次抛 10 下，两次的正面数是 6 和 9。算一轮 EM。`, en: R`Two coins with \(\theta_A=0.8,\ \theta_B=0.5\). Each experiment consists of 10 tosses, and two experiments give 6 and 9 heads. Perform one EM iteration.`, s: [R`\(h=6\)：\(0.8^6\,0.2^4=4.19\times10^{-4}\)，\(0.5^{10}=9.77\times10^{-4}\)，\(\gamma_1=0.300\)`, R`\(h=9\)：\(0.8^9\,0.2=2.68\times10^{-2}\)，\(\gamma_2=0.965\)`, R`\(\theta_A=\frac{0.300\cdot6+0.965\cdot9}{10\times1.265}=\frac{10.49}{12.65}\)`, R`\(\theta_B=\frac{0.700\cdot6+0.035\cdot9}{10\times0.735}=\frac{4.51}{7.35}\)`], a: R`\(\theta_A=0.829,\ \theta_B=0.614\)` },
      { q: '证明：一轮 EM 之后，对数似然不会下降。', en: R`Show that the log-likelihood does not decrease after one EM iteration.`, s: [R`对任意 \(q\)：\(\ln p(x|\theta)=\mathrm{ELBO}(q,\theta)+\mathrm{KL}(q\|p(z|x,\theta))\)，且 \(\mathrm{KL}\ge0\)`, R`E 步取 \(q=p(z|x,\theta_{\text{旧}})\)，所以 \(\ln p(x|\theta_{\text{旧}})=\mathrm{ELBO}(q,\theta_{\text{旧}})\)`, R`M 步：\(\mathrm{ELBO}(q,\theta_{\text{新}})\ge\mathrm{ELBO}(q,\theta_{\text{旧}})\)`, R`下界性质：\(\ln p(x|\theta_{\text{新}})\ge\mathrm{ELBO}(q,\theta_{\text{新}})\)`], a: R`串起来：\(\ln p(x|\theta_{\text{新}})\ge\ln p(x|\theta_{\text{旧}})\)。M 步只要让 ELBO 提高（不必最大），结论仍成立` }
    ],
    summary: [
      { t: 'E 步', d: '固定参数，算后验（责任）', f: R`\gamma_{nk}=p(z_n=k\mid\mathbf x_n)` },
      { t: 'M 步', d: '按责任加权的最大似然', f: R`\boldsymbol\mu_k=\tfrac1{N_k}\sum_n\gamma_{nk}\mathbf x_n,\ \pi_k=\tfrac{N_k}N` },
      { t: 'Jensen', d: '凹函数：先平均再取对数更大', f: R`\ln\sum_kq_ku_k\ge\sum_kq_k\ln u_k` },
      { t: 'ELBO', d: '似然 = 下界 + KL', f: R`\ln p(x)=\mathrm{ELBO}+\mathrm{KL}(q\|p(z|x))` },
      { t: '单调上升', d: '贴紧，再爬；只到局部最优', f: R`\ln p(\theta_{\text{新}})\ge\ln p(\theta_{\text{旧}})` },
      { t: '极限', d: 'ε → 0 就是 k-means', f: R`\boldsymbol\Sigma_k=\epsilon\mathbf I,\ \epsilon\to0` }
    ],
    read: [
      { b: 'bishop', s: '9.3–9.4 节', t: '读 EM 的一般形式和下界分解' },
      { b: 'murphy', s: '11.4 节', t: '读 GMM 的 EM 推导和它的理论依据' }
    ]
  });
  function i0(i) { return i < 14 ? .55 : .25; }
})();
