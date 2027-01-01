/* IN2064 第 13 章：降维与表示。PCA（投影、方差最大、重建误差、手算、选维数）、SVD、PCA 的坑、概率 PCA、自编码器、t-SNE */
(function () {
  const L = LIB_in2064, { fmt, range, sum, mean, clamp, rng, dot, eigSym, lerp, rad, deg } = LA, V = { x: [0, 10], y: [0, 8] }, BX = [-3.4, 3.4], BY = [-2.7, 2.7];
  const cen = X => { const m = X[0].map((_, d) => mean(X.map(x => x[d]))); return { m, Z: X.map(x => x.map((v, d) => v - m[d])) }; }, covm = Z => Z[0].map((_, a) => Z[0].map((_, b) => mean(Z.map(z => z[a] * z[b])))), pca = X => { const { m, Z } = cen(X), S = covm(Z), E = eigSym(S); return { m, Z, S, w: E.w, U: E.w.map((_, k) => E.V.map(r => r[k])) }; };
  const ONE = {}, once = (k, f) => ONE[k] || (ONE[k] = f());
  /* 主数据：二维斜椭圆 */
  const D2 = (() => { const r = rng(17), X = range(60, () => r.mvn([0, 0], [[1.35, .82], [.82, .85]])), { Z } = cen(X); return Z; })(), P2 = pca(D2), TH = Math.atan2(P2.U[0][1], P2.U[0][0]), VAR = th => { const u = [Math.cos(th), Math.sin(th)]; return mean(D2.map(x => dot(x, u) ** 2)); }, TOT = P2.w[0] + P2.w[1];
  /* 三维：靠近一个斜平面的点 */
  const D3 = (() => { const r = rng(31), u = LA.unit([1, .5, .45]), n = LA.unit(LA.cross(u, [0, 1, .3])), v = LA.cross(n, u); return range(90, () => { const a = r.n(0, 1.35), b = r.n(0, .75), c = r.n(0, .13); return range(3, i => a * u[i] + b * v[i] + c * n[i]); }); })(), P3 = pca(D3);
  /* 手算例 */
  const HX = [[1, 1], [2, 3], [3, 2], [4, 4], [5, 5]], HP = pca(HX), SX = [[2, 1], [-2, -1], [1, 2], [-1, -2]];
  /* 合成的 10×10 小图案：圈、竖、折 */
  const IM = () => once('im', () => { const S = 10, sg = (x, y, a, b, c, d) => { const q = (c - a) ** 2 + (d - b) ** 2, k = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / q, 0, 1); return Math.hypot(x - a - k * (c - a), y - b - k * (d - b)); }, r = rng(3), img = k => { const cx = 4.5 + r.n(0, .5), cy = 4.5 + r.n(0, .4), s = 1 + r.n(0, .1), tl = r.n(0, .15); return range(100, i => { const x = i % S - cx, y = Math.floor(i / S) - cy, u = (x + tl * y) / s, v = y / s, d = k === 0 ? Math.abs(Math.hypot(u / 2.3, v / 3.1) - 1) * 2.6 : k === 1 ? sg(u, v, 0, -3.2, 0, 3.2) : Math.min(sg(u, v, -2.2, -3, 2.2, -3), sg(u, v, 2.2, -3, -.6, 3.2)); return clamp(Math.exp(-d * d / .7) + r.n(0, .06), 0, 1); }); }, X = range(180, i => img(i % 3)), P = pca(X), tot = sum(P.w); let c = 0; return { X, P, cum: P.w.map(v => { c += v; return c / tot; }), Q: P.Z.map(z => range(40, k => dot(z, P.U[k]))) }; });
  const pic = (v, S = 10) => ({ x: [0, 1], y: [0, 1], n: S, m: S, V: range(S, j => v.slice(j * S, j * S + S)) });
  /* 弯曲数据 + 自编码器 */
  const AD = (() => { const r = rng(8); return cen(range(70, () => { const u = r() * 3.4 - 1.7; return [u * 1.35 + r.n(0, .1), 1.1 * u * u - 1.5 + r.n(0, .12)]; })).Z; })(), AP = pca(AD), AE = k => once('ae' + k, () => L.train(L.net(k === 'lin' ? [2, 1, 2] : [2, 10, 1, 10, 2], { seed: 2, act: k === 'lin' ? 'lin' : 'tanh', out: 'lin', b0: .3 }), AD, AD, k === 'lin' ? { it: 400, every: 10, lr: .05 } : { it: 800, every: 20, lr: .02 }));
  /* 小型 t-SNE：10 维、5 团、70 点 */
  const HD = (() => { const r = rng(12), C = range(5, () => range(10, () => r.n(0, 1.15))), y = range(70, i => i % 5); return { X: y.map(k => C[k].map(c => c + r.n(0, .55))), y }; })(), HPC = () => once('hpc', () => { const P = pca(HD.X); return { Y: P.Z.map(z => [dot(z, P.U[0]), dot(z, P.U[1])]), r: (P.w[0] + P.w[1]) / sum(P.w) }; });
  const tsne = perp => once('ts' + perp, () => { const X = HD.X, N = X.length, D = X.map(a => X.map(b => L.d2(a, b))), P = range(N, () => Array(N).fill(0)); for (let i = 0; i < N; i++) { let lo = 1e-4, hi = 1e4, p; for (let s = 0; s < 50; s++) { const b = Math.sqrt(lo * hi); p = D[i].map((d, j) => j === i ? 0 : Math.exp(-d * b)); const S = sum(p); p = p.map(v => v / S); const H = -sum(p.map(v => v > 1e-12 ? v * Math.log(v) : 0)); if (H > Math.log(perp)) lo = b; else hi = b; } p.forEach((v, j) => { P[i][j] += v / (2 * N); P[j][i] += v / (2 * N); }); } const q = rng(4), H = []; let Y = range(N, () => [q.n(0, .01), q.n(0, .01)]), W0 = range(N, () => [0, 0]); for (let s = 0; s <= 300; s++) { const ex = s < 60 ? 4 : 1, m = s < 60 ? .5 : .8; let Z = 0; const W = range(N, i => range(N, j => { if (i === j) return 0; const w = 1 / (1 + (Y[i][0] - Y[j][0]) ** 2 + (Y[i][1] - Y[j][1]) ** 2); Z += w; return w; })); if (s % 5 === 0) { let kl = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (P[i][j] > 1e-12) kl += P[i][j] * Math.log(P[i][j] * Z / W[i][j]); H.push({ it: s, Y: Y.map(y => y.slice()), kl }); } const G = range(N, i => { let a = 0, b = 0; for (let j = 0; j < N; j++) { const c = 4 * (ex * P[i][j] - W[i][j] / Z) * W[i][j]; a += c * (Y[i][0] - Y[j][0]); b += c * (Y[i][1] - Y[j][1]); } return [a, b]; }); Y = Y.map((y, i) => { W0[i] = [m * W0[i][0] - 12 * G[i][0], m * W0[i][1] - 12 * G[i][1]]; return [y[0] + W0[i][0], y[1] + W0[i][1]]; }); } return H; });
  /* PCA 的坑 */
  const BAD = { raw: { n: '单位没统一', X: (() => { const r = rng(6); return range(80, () => r.mvn([0, 0], [[.012, .085], [.085, .95]])); })() }, std: { n: '标准化后' }, ring: { n: '弯的数据', d: L.ring(5, 120, .8, 2.1, .12) }, cls: { n: '类别藏在小方差里', d: L.blobs(3, [[[0, .55], [[1.25, 0], [0, .035]], 60], [[0, -.55], [[1.25, 0], [0, .035]], 60]]) } }; BAD.std.X = (() => { const { Z } = cen(BAD.raw.X), s = [0, 1].map(d => Math.sqrt(mean(Z.map(z => z[d] ** 2)))); return Z.map(z => z.map((v, d) => v / s[d])); })();
  /* 概率 PCA 的样本：协方差正好是 [[2,1.8],[1.8,2]] 的一半 */
  const LIK = (S, W, s2) => { const C = [[W[0] ** 2 + s2, W[0] * W[1]], [W[0] * W[1], W[1] ** 2 + s2]], d = C[0][0] * C[1][1] - C[0][1] ** 2; return { C, l: -.5 * (2 * Math.log(2 * Math.PI) + Math.log(d) + (C[1][1] * S[0][0] + C[0][0] * S[1][1] - 2 * C[0][1] * S[0][1]) / d) }; };

  RCI.chapter(13, {
    title: '降维与表示', en: 'Dimensionality Reduction',
    intro: { need: '第 4 章的协方差矩阵和它的特征向量，第 8 章的拉格朗日乘子，第 10 章的神经网络。', goals: ['推导怎样从协方差矩阵直接求出方差最大的方向', '手算一个二维 PCA：中心化、协方差、特征分解、投影、重建', '用解释方差比选维数，会用 SVD 算 PCA', '写出概率 PCA 的闭式解', '说明自编码器、t-SNE 和 PCA 的区别与误用'] },
    steps: [
      {
        sec: 'A PCA', title: '高维数据常常躺在薄片上',
        why: ['维数高，画不出来，算得慢，还有维数灾难（第 2 章）。', '找到真正在变化的少数方向，其余当作噪声扔掉。', '日常：给立体的东西拍照，选一个最能看清它的角度｜工业现场：200 路传感器，实际只由几个物理量驱动'],
        q: '数据有很多维，真的都有用吗？',
        body: R`画面里的点有三个坐标，但几乎都贴着一张<b>斜放的薄片</b>。沿薄片的两个方向变化大，垂直方向只有一点噪声。换到薄片自己的坐标，两个数就能描述每个点，几乎不丢信息。<br><b>降维</b>：找到 \(M\lt D\) 个方向，用 \(M\) 个新坐标代替原来的 \(D\) 个。最常用的方法是<b>主成分分析</b>（PCA）：依次找方差最大、互相垂直的方向，叫<b>主成分</b>。点按钮，看点一步步压到平面、再压到直线上，留意每次丢了多少。`,
        bodyS: '空中飘着一群蚊子，其实都贴着一块<b>看不见的斜玻璃</b>飞。既然都在玻璃上，说"往右多少、往上多少"两个数就够了，不用三个。<br>先把蚊子按到玻璃上，几乎没挪地方；再按到玻璃上的一根线上，这次挪得多，丢的信息也多。',
        one: '数据往往集中在低维面附近，换套坐标就能少存几维。', next: '先看最简单的：压到一条线上，线该朝哪？',
        scene: '3d', cam: { target: [0, 0, .2], r: 8.4, th: -1.15, ph: .38 }, knobs: [{ type: 'chips', k: 'm', label: '保留几维', opts: [[3, '3（原始）'], [2, '2'], [1, '1']], val: 3 }],
        init(s) { s.a = 0; s.b = 0; },
        build(w, s) { w.ground({ size: 6, step: 1, z: -1.9 }); s.P = D3.map(p => w.sphere(p, .062, { c: 'blue' })); const [u, v, n] = P3.U, q = (a, b) => range(3, i => P3.m[i] + a * u[i] + b * v[i]); s.pl = w.poly([q(-3.1, -2), q(3.1, -2), q(3.1, 2), q(-3.1, 2)], { c: 'gold', op: .28 }); s.ln = w.line([q(-3.5, 0), q(3.5, 0)], { c: 'red', r: .03 }); const o = P3.m, e = (d, k) => LA.add(o, LA.scale(d, k)); w.arrow(o, e(u, 1.9), { c: 'red', r: .045 }); w.arrow(o, e(v, 1.25), { c: 'green', r: .045 }); w.arrow(o, e(n, .7), { c: 'gray', r: .035 }); w.label('u', '第 1 主成分', e(u, 2.25), 'red'); w.label('v', '第 2 主成分', e(v, 1.55), 'green'); w.label('n', '几乎不变', e(n, .95), 'dim'); },
        tick(w, s, t, dt) { const m = +s.m, go = (k, v) => { s[k] += clamp(v - s[k], -dt * 1.1, dt * 1.1); }; go('a', m <= 2 ? 1 : 0); go('b', m <= 1 ? 1 : 0); P3.Z.forEach((z, i) => { const c = P3.U.map(u => dot(z, u)); s.P[i].at(range(3, d => P3.m[d] + c[0] * P3.U[0][d] + c[1] * (1 - s.b) * P3.U[1][d] + c[2] * (1 - s.a) * P3.U[2][d])); }); s.pl.show(m === 2 || (m === 1 && s.b < .98)); s.ln.show(m === 1); },
        info: s => { const T = sum(P3.w), k = +s.m; return `三个方向的方差：${P3.w.map(v => fmt(v, 3)).join('、')}。保留 ${k} 维 = <b class="no">${fmt(sum(P3.w.slice(0, k)) / T * 100, 1)}%</b> 的方差`; }
      },
      {
        sec: 'A PCA', title: '投影到一条线：方差和误差',
        q: '压到一条线上，怎么算压得好？',
        body: R`先<b>中心化</b>：每个点减去均值，之后都假设均值为 0。取一个单位向量 \(\mathbf u\)（\(\|\mathbf u\|=1\)）：<ul><li>新坐标 \(z_n=\mathbf u^\top\mathbf x_n\)</li><li>投影点 \(\hat{\mathbf x}_n=z_n\mathbf u\)</li><li>丢掉的是 \(\mathbf x_n-\hat{\mathbf x}_n\)，与 \(\mathbf u\) 垂直</li></ul>两种打分：投影后的<b>方差</b> \(\frac1N\sum_nz_n^2\) 越大越好（点分得开）；<b>重建误差</b> \(\frac1N\sum_n\|\mathbf x_n-\hat{\mathbf x}_n\|^2\) 越小越好。转动方向，右图里两条曲线一个最高时，另一个正好最低。`,
        bodyS: '阳光照着一群人，影子落在一面墙上。从正面照，影子排得<b>又宽又散</b>，还认得出谁是谁；从侧面照，影子挤成一团，全混在一起。<br>转动墙的方向：红线是每个人到影子的距离。影子散得最开的时候，红线加起来也最短。',
        one: '投影坐标 z = uᵀx；方差最大和误差最小是同一个方向。', next: '怎么不用转，直接算出这个方向？',
        ex: { q: R`\(\mathbf u=(0.6,0.8)^\top\)，点 \(\mathbf x=(3,1)^\top\)（已中心化）。求 \(z\)、投影点和重建误差的平方。`, s: [R`\(z=0.6\cdot3+0.8\cdot1=2.6\)`, R`\(\hat{\mathbf x}=2.6\,(0.6,0.8)=(1.56,\,2.08)\)`, R`差：\((1.44,\,-1.08)\)，平方和 \(2.0736+1.1664=3.24\)`], a: R`误差平方 3.24。验证：\(\|\mathbf x\|^2-z^2=10-6.76=3.24\) ✓` },
        scene: '2d', view: V, knobs: [{ k: 'a', label: '方向 \\(\\mathbf u\\)', min: 0, max: 180, step: 1, val: 110, fmt: v => v + '°' }],
        draw(g, s) { const th = rad(s.a), u = [Math.cos(th), Math.sin(th)], p = g.panel(0, .04, .6, .92, { title: '点、投影点、丢掉的部分（红线）', x: BX, y: BY, free: false }); p.clip(() => p.line(-5 * u[0], -5 * u[1], 5 * u[0], 5 * u[1], { c: 'ink', w: 3 })); D2.forEach(x => { const z = dot(x, u); p.line(...x, z * u[0], z * u[1], { c: 'red', w: 1.6, a: .6 }); }); D2.forEach(x => { const z = dot(x, u); p.dot(...x, { r: 4.5, c: 'blue', ring: 'white' }); p.dot(z * u[0], z * u[1], { r: 3.6, c: 'gold', ring: 'ink', w: 1 }); }); p.arrow(0, 0, u[0], u[1], { c: 'green', w: 5, label: 'u' }); const q = L.P(g, [.63, .1, 1, .86], { title: '绿：方差　红：重建误差', x: [0, 180], y: [0, 2.6], xt: [0, 60, 120, 180], yt: [0, 1, 2], xl: '角度' }); q.plot(a => VAR(rad(a)), 0, 180, { c: 'green', w: 4 }); q.plot(a => TOT - VAR(rad(a)), 0, 180, { c: 'red', w: 4 }); q.line(0, TOT, 180, TOT, { c: 'mut', dash: true }); q.text(90, TOT, '两者之和不变', { c: 'mut', bold: 1, dy: -14 }); const v = VAR(th); q.dot(s.a, v, { r: 7, c: 'green', ring: 'ink' }); q.dot(s.a, TOT - v, { r: 7, c: 'red', ring: 'ink' }); s.v = v; },
        info: s => `方差 <b style="color:#0a8a5f">${fmt(s.v || 0, 3)}</b> + 误差 <b class="no">${fmt(TOT - (s.v || 0), 3)}</b> = ${fmt(TOT, 3)}`
      },
      {
        sec: 'A PCA', title: '直接算出方差最大的方向',
        g: { q: '把协方差矩阵 S 乘到方向 u 上，一般会得到另一个方向 Su。什么时候 u 就是方差最大（或最小）的方向？', o: ['Su 与 u 在同一直线时', 'Su 与 u 互相垂直时', 'Su 的长度恰好是 1 时'], a: 0, why: 'Su = λu 正是特征向量的定义。对称矩阵的特征向量，恰好是方差取极值的方向。' },
        q: '怎么直接算出方差最大的方向？',
        body: R`方差可以写成 \(\frac1N\sum_n(\mathbf u^\top\mathbf x_n)^2=\mathbf u^\top\mathbf S\mathbf u\)，其中 \(\mathbf S=\frac1N\sum_n\mathbf x_n\mathbf x_n^\top\)。要最大化它，同时 \(\mathbf u^\top\mathbf u=1\)，用拉格朗日乘子：\[\mathcal L=\mathbf u^\top\mathbf S\mathbf u-\lambda(\mathbf u^\top\mathbf u-1)\]\[\nabla_{\mathbf u}\mathcal L=2\mathbf S\mathbf u-2\lambda\mathbf u=\mathbf 0\ \Rightarrow\ \mathbf S\mathbf u=\lambda\mathbf u\]所以 \(\mathbf u\) 是<b>特征向量</b>。左乘 \(\mathbf u^\top\)：方差正好等于 \(\lambda\)。选<b>最大的特征值</b>对应的那个。第 2 主成分是第二大的，与第一个垂直。`,
        bodyS: '把方向 \\(\\mathbf u\\) 想成一根指针，矩阵 \\(\\mathbf S\\) 是一阵风，总把指针往数据最长的那个方向<b>吹歪</b>。红箭头是吹过之后的方向。<br>慢慢转动指针，只有在两个特别的方向上，风吹过来指针不歪，只会变长或变短。变得最长的那个，就是数据铺得最开的方向。',
        one: 'Su = λu：主成分是特征向量，方差就是特征值。', next: '那"重建误差最小"为什么也是同一个方向？',
        hard: R`第 2 主成分：最大化 \(\mathbf u^\top\mathbf S\mathbf u\)，满足 \(\mathbf u^\top\mathbf u=1\) 和 \(\mathbf u^\top\mathbf u_1=0\)。\(\mathcal L\) 多一项 \(-\eta\,\mathbf u^\top\mathbf u_1\)，求导：\(2\mathbf S\mathbf u-2\lambda\mathbf u-\eta\mathbf u_1=\mathbf 0\)。左乘 \(\mathbf u_1^\top\)：\(2\mathbf u_1^\top\mathbf S\mathbf u=2\lambda_1\mathbf u_1^\top\mathbf u=0\)，所以 \(\eta=0\)，仍然是 \(\mathbf S\mathbf u=\lambda\mathbf u\)，取剩下最大的 \(\lambda_2\)。`,
        ex: { q: R`\(\mathbf S=\begin{bmatrix}2&1.8\\1.8&2\end{bmatrix}\)。求主成分和各自的方差。`, s: [R`\(\det(\mathbf S-\lambda\mathbf I)=(2-\lambda)^2-1.8^2=0\Rightarrow2-\lambda=\pm1.8\)`, R`\(\lambda_1=3.8,\ \lambda_2=0.2\)`, R`\(\lambda_1\)：\(-1.8u_1+1.8u_2=0\Rightarrow\mathbf u_1=(1,1)/\sqrt2\)；\(\lambda_2\)：\(\mathbf u_2=(1,-1)/\sqrt2\)`], a: R`第 1 主成分 \((1,1)/\sqrt2\)，方差 3.8；第 2 主成分 \((1,-1)/\sqrt2\)，方差 0.2。对角线相同的 \(2\times2\) 矩阵总是这两个方向` },
        scene: '2d', view: { x: BX, y: BY }, knobs: [{ k: 'a', label: '方向 \\(\\mathbf u\\)', min: 0, max: 180, step: 1, val: 80, fmt: v => v + '°' }, { type: 'button', label: '转到第 1 主成分', on(s) { s.a = Math.round(deg(TH)); } }],
        draw(g, s) { const th = rad(s.a), u = [Math.cos(th), Math.sin(th)], Su = LA.mul(P2.S, u), v = dot(u, Su), n = LA.norm(Su), an = deg(Math.acos(clamp(v / n, -1, 1))); g.grid(1); D2.forEach(x => g.dot(...x, { r: 4.5, c: 'blue', a: .55, ring: 'white' })); g.cov([0, 0], P2.S, 2, { c: 'sky', w: 2.5 }); if (!s.locked) P2.U.forEach((q, k) => { const l = 2 * Math.sqrt(P2.w[k]); g.line(-q[0] * l, -q[1] * l, q[0] * l, q[1] * l, { c: 'mut', w: 1.5, dash: true }); }); g.circle(0, 0, 1, { c: 'line', w: 1.5 }); if (!s.locked) { g.arrow(0, 0, ...Su, { c: 'red', w: 5 }); g.text(Su[0], Su[1], 'Su', { c: 'red', bold: 1, fs: 17, dx: 18, dy: -10 }); } g.arrow(0, 0, ...u, { c: 'green', w: 6 }); g.text(u[0], u[1], 'u', { c: 'green', bold: 1, fs: 17, dx: -14, dy: -10 }); if (!s.locked && an < 1) g.text(-3.2, 2.4, 'Su 和 u 同向：找到特征向量', { align: 'left', bold: 1, c: 'green', fs: 17, tag: true }); s.r = s.locked ? null : [v, an]; },
        info: s => s.r ? `方差 \\(\\mathbf u^\\top\\mathbf S\\mathbf u\\) = <b class="no">${fmt(s.r[0], 3)}</b>，夹角 ${fmt(s.r[1], 1)}°；特征值 ${fmt(P2.w[0], 3)} 和 ${fmt(P2.w[1], 3)}` : ''
      },
      {
        sec: 'A PCA', title: '另一种看法：弹簧把杆子拉到位',
        q: '为什么"误差最小"和"方差最大"是同一回事？',
        body: R`勾股定理：每个点 \(\|\mathbf x_n\|^2=z_n^2+\|\mathbf x_n-\hat{\mathbf x}_n\|^2\)。对所有点求平均：\[\underbrace{\tfrac1N\textstyle\sum_n\|\mathbf x_n\|^2}_{\text{固定}}=\underbrace{\mathbf u^\top\mathbf S\mathbf u}_{\text{方差}}+\underbrace{\tfrac1N\textstyle\sum_n\|\mathbf x_n-\hat{\mathbf x}_n\|^2}_{\text{重建误差}}\]左边不变，一个最大，另一个必然最小。保留 M 个主成分时，平均重建误差等于<b>扔掉的特征值之和</b> \(\sum_{k\gt M}\lambda_k\)。<br>画面是真的物理模拟：每个点用弹簧（只能垂直于杆拉）连着杆子，杆子自己转到能量最低的位置，就是第 1 主成分。`,
        bodyS: '一根杆子中间钉在墙上，可以转。每个点都用一根<b>弹簧</b>拉着它。一松手，杆子被拉得晃来晃去，最后停在一个谁也拉不动的角度。<br>这时所有弹簧拉得最短，也就是总误差最小。不用解方程，弹簧自己就把主成分"算"出来了。点"拨一下"再看一次。',
        one: '总量 = 方差 + 误差，所以方差最大就是误差最小。', next: '把整套流程用五个点亲手算一遍。',
        scene: '2d', view: { x: BX, y: BY }, knobs: [{ type: 'button', label: '拨一下', on(s) { s.th = TH + 1.35 * (s.k = -(s.k || 1)); s.om = 0; } }], init(s) { s.th = TH + 1.35; s.om = 0; },
        draw(g, s, t, dt) { const n = Math.max(1, Math.round(Math.min(dt, .05) / .004)), h = Math.min(dt, .05) / n; range(n, () => { const u = [Math.cos(s.th), Math.sin(s.th)], T = mean(D2.map(x => dot(x, u) * (x[1] * u[0] - x[0] * u[1]))); s.om += h * (9 * T - 1.5 * s.om); s.th += h * s.om; }); const u = [Math.cos(s.th), Math.sin(s.th)]; g.clip(() => g.line(-5 * u[0], -5 * u[1], 5 * u[0], 5 * u[1], { c: 'ink', w: 8 })); D2.forEach(x => { const z = dot(x, u), q = [z * u[0], z * u[1]], d = LA.sub(x, q), l = LA.norm(d); if (l > .03) { const m = 9, nn = [-d[1] / l, d[0] / l]; g.path(range(m + 1, i => { const k = i / m, o = i === 0 || i === m ? 0 : (i % 2 ? .05 : -.05); return [q[0] + d[0] * k + nn[0] * o, q[1] + d[1] * k + nn[1] * o]; }), { c: 'red', w: 1.5, a: .75 }); } }); D2.forEach(x => g.dot(...x, { r: 5, c: 'blue', ring: 'white' })); g.dot(0, 0, { r: 9, c: 'gold', ring: 'ink' }); const e = TOT - VAR(s.th); g.text(-3.2, 2.45, `弹簧能量（平均误差）${fmt(e, 3)}，最低 ${fmt(P2.w[1], 3)}`, { align: 'left', bold: 1, fs: 16, tag: true }); s.e = e; },
        info: s => { let a = ((deg(s.th) % 180) + 180) % 180; return `杆子角度 <b class="no">${fmt(a, 1)}°</b>，第 1 主成分 ${fmt(deg(TH), 1)}°`; },
        note: '杆子按 θ″ = 9·平均力矩 − 1.5·θ′ 积分，9 和 1.5 只影响晃动快慢，不影响停在哪里。'
      },
      {
        sec: 'A PCA', title: '手算 PCA 全流程',
        why: ['"给几个二维点，求主成分并投影"是常见的手算题。', '五步固定：中心化 → 协方差 → 特征值 → 投影 → 重建。', '日常：把一家人的身高和臂展合成一个"个头"分数｜工业现场：两路高度相关的温度合成一路，剩下的差值用来查传感器故障'],
        q: '五个点，完整的 PCA 怎么算？',
        body: R`数据 \((1,1),(2,3),(3,2),(4,4),(5,5)\)。<ol><li>均值 \((3,3)\)，每个点减去它</li><li>\(\mathbf S=\frac1N\sum\tilde{\mathbf x}_n\tilde{\mathbf x}_n^\top=\begin{bmatrix}2&1.8\\1.8&2\end{bmatrix}\)</li><li>特征值 \(3.8,\ 0.2\)，\(\mathbf u_1=(1,1)^\top/\sqrt2\)</li><li>投影 \(z_n=\mathbf u_1^\top\tilde{\mathbf x}_n\)</li><li>重建 \(\hat{\mathbf x}_n=\bar{\mathbf x}+z_n\mathbf u_1\)，记得<b>加回均值</b></li></ol>保留的方差比例 \(3.8/4=95\%\)。有的书用 \(\frac1{N-1}\)，特征值会差一个倍数，方向和比例都不变。`,
        bodyS: '五个小朋友站在格子上。先找到<b>队伍中心</b>，把它当原点；再看大家主要往哪个方向排开，沿这个方向拉一根绳；每人走到绳子上离自己最近的点。<br>现在报位置只要一个数：离中心几步。五步依次播放，金点就是压缩后再还原的位置。',
        one: '中心化 → 协方差 → 特征分解 → 投影 → 加回均值。', next: '真实数据有几百维，留几个主成分才够？',
        ex: { q: '按画面里的数据，算出 S、投影坐标和平均重建误差。', s: [R`中心化：\((-2,-2),(-1,0),(0,-1),(1,1),(2,2)\)`, R`\(S_{11}=(4+1+0+1+4)/5=2\)，\(S_{22}=(4+0+1+1+4)/5=2\)，\(S_{12}=(4+0+0+1+4)/5=1.8\)`, R`\(z=(x_1+x_2)/\sqrt2\)：\(-2.828,\ -0.707,\ -0.707,\ 1.414,\ 2.828\)`, R`\((2,3)\) 重建成 \((3,3)-0.707\,(0.707,0.707)=(2.5,2.5)\)，误差平方 0.5；\((3,2)\) 同理`], a: R`平均误差 \((0.5+0.5)/5=0.2=\lambda_2\) ✓` },
        scene: '2d', view: V, knobs: L.btns(),
        draw(g, s, t) {
          const i = L.play(s, t, 1.5, 4), c = i >= 1, k = i >= 1 ? 1 : 0, p = L.P(g, [0, .04, .56, .94], { title: ['原始数据', '减去均值（3, 3）', '协方差椭圆和主成分', '投影到 u₁', '重建：加回均值（换回原坐标）'][i], x: [-3, 3], y: [-3, 3], at: [0, 0], xt: [-2, -1, 1, 2].filter(() => c && i < 4), yt: [-2, -1, 1, 2].filter(() => c && i < 4), xl: c && i < 4 ? 'x̃₁' : 'x₁', yl: c && i < 4 ? 'x̃₂' : 'x₂', free: false, pad: { l: 16, b: 16 } }); const u = HP.U[0][0] < 0 ? HP.U[0].map(v => -v) : HP.U[0], S = k; void S; if (i >= 2) { p.cov([0, 0], HP.S, 1, { c: 'sky', w: 2.5 }); p.line(-3 * u[0] * 1.35, -3 * u[1] * 1.35, 3 * u[0] * 1.35, 3 * u[1] * 1.35, { c: 'red', w: 2, a: .6 }); p.arrow(0, 0, ...LA.scale(u, Math.sqrt(3.8)), { c: 'red', w: 4.5, label: 'u₁' }); if (i < 4) p.arrow(0, 0, Math.sqrt(.2) * .707, -Math.sqrt(.2) * .707, { c: 'green', w: 4 }); } HP.Z.forEach((z, n) => { const a = dot(z, u), q = [a * u[0], a * u[1]]; if (i >= 3) { p.line(...z, ...q, { c: 'red', w: 2, dash: true }); p.dot(...q, { r: 7, c: 'gold', ring: 'ink' }); } p.dot(...z, { r: 6.5, c: 'blue', ring: 'white', a: i >= 3 ? .6 : 1 }); if (i === 0) p.text(...z, `(${HX[n].join(', ')})`, { bold: 1, dy: 18 }); if (i === 4 && (n === 1 || n === 3)) p.text(...q, `(${fmt(3 + q[0], 1)}, ${fmt(3 + q[1], 1)})`, { bold: 1, dx: g.narrow ? -34 : 36, dy: g.narrow ? -14 : 14 }); });
          g.table(5.85, 7.4, [['x̃₁', 'x̃₂', 'z', '误差²'], ...HP.Z.map(z => { const a = dot(z, u); return [c ? fmt(z[0], 0) : '', c ? fmt(z[1], 0) : '', i >= 3 ? fmt(a, 3) : '', i >= 4 ? fmt(dot(z, z) - a * a, 1) : '']; }), ['', '均值', i >= 3 ? '0' : '', i >= 4 ? '0.2' : '']], { cw: 1.03, rh: .58, head: 1, fs: 14 }); (i >= 2 ? ['S = [2, 1.8; 1.8, 2]', 'λ₁ = 3.8，λ₂ = 0.2', 'u₁ = (0.707, 0.707)', '保留方差 3.8 / 4 = 95%'] : ['均值 = (3, 3)']).forEach((q, n) => g.text(5.85, 2.75 - n * .58, q, { align: 'left', bold: 1, fs: 15, c: n === 3 ? 'red' : 'ink' }));
        },
        info: s => ['第 1 步：看数据', '第 1 步：中心化', '第 2、3 步：协方差、特征分解', '第 4 步：投影', '第 5 步：重建'][s.i || 0]
      },
      {
        sec: 'A PCA', title: '留几维：解释方差比',
        g: { q: '180 张 10×10 的小图案（100 维），有圈、竖线、折线三种，位置和倾斜各不同。留多少个主成分能保住 90% 的方差？', o: ['大约 3 个', '大约 17 个', '大约 90 个'], a: 1, why: '真算出来是 17 个：真正变化的是形状、位置、倾斜和大小，远少于 100 个像素。' },
        q: '高维数据该留几个主成分？',
        body: R`每个主成分解释的方差占比是 \(\lambda_k/\sum_j\lambda_j\)。留 M 个，累计<b>解释方差比</b>：\[\frac{\sum_{k=1}^{M}\lambda_k}{\sum_{k=1}^{D}\lambda_k}\]常见取法：达到 90% 或 95%；或看特征值曲线的拐弯；若后面接监督任务，就用交叉验证选 M。<br>重建：\(\hat{\mathbf x}=\bar{\mathbf x}+\sum_{k=1}^{M}z_k\mathbf u_k\)。每个主成分本身也是一张 100 维的"图"，画面下排就是前 6 张：红色加、蓝色减。每张图案 = 平均图 + 几张主成分图的加权和。`,
        bodyS: '每张小图都用同一套<b>印章</b>叠出来：先盖平均图，再盖第一枚印章，力度可轻可重，还可以反着盖；再盖第二枚……<br>拖动印章的数量，上排中间的图从一团模糊渐渐变清楚。十几枚就很像原图了，剩下的八十多枚，主要在描噪点。',
        one: '累计解释方差比达到 90%–95% 就够；重建 = 均值 + 加权主成分。', next: '大矩阵先算协方差再分解太慢，有没有更直接的算法？',
        scene: '2d', view: V, knobs: [{ k: 'M', label: '保留 \\(M\\) 个主成分', min: 0, max: 40, step: 1, val: 5 }, { k: 'n', label: '第几张图', min: 1, max: 30, step: 1, val: 3 }],
        draw(g, s) {
          const I = IM(), n = s.n - 1, box = (x, y, w, key, f, ti, dv) => { const G = L.memo(s, key[0], key.slice(1), () => { const v = f(); return Object.assign(pic(v), { a: Math.max(...v.map(Math.abs)) }); }); G.x = [x, x + w]; G.y = [y, y + w]; if (dv) L.heat(g, G, { lo: -G.a, hi: G.a, cm: L.pcm(g, .85) }, 'dv'); else L.hp(g, G, 'ink', .9, 1, 0, { lo: 0, hi: 1 }); g.rect(x, y, w, w, { c: 'mut', w: 1.5, r: 0 }); g.text(x + w / 2, y + w, ti, { bold: 1, dy: -13 }); }; box(.1, 4.75, 2.55, ['or', n], () => I.X[n], '原图'); if (s.locked) { range(3, k => box(3.1 + k * 2.3, 4.95, 2, ['o' + k, k], () => I.X[k + 9], ['圈', '竖', '折'][k])); return; } const M = s.M; box(3, 4.75, 2.55, ['rc', n, M], () => range(100, d => I.P.m[d] + sum(range(M, k => I.Q[n][k] * I.P.U[k][d]))), `用 ${M} 个主成分重建`); const p = L.P(g, [.58, 0, 1, .6], { title: '累计解释方差比', x: [0, 41], y: [0, 1.06], xt: [0, 10, 20, 30, 40], yt: [0, .5, .9, 1], yn: 1, xl: 'M' }); p.line(0, .9, 40, .9, { c: 'mut', dash: true }); p.path([[0, 0], ...I.cum.slice(0, 40).map((v, k) => [k + 1, v])], { c: 'green', w: 4 }); p.dot(M, M ? I.cum[M - 1] : 0, { r: 8, c: 'gold', ring: 'ink' }); range(6, k => box(.1 + k * 1.66, .45, 1.42, ['pc' + k, k], () => I.P.U[k], `u${'₁₂₃₄₅₆'[k]}：${fmt(100 * (I.cum[k] - (k ? I.cum[k - 1] : 0)), 0)}%`, 1)); s.r = M ? I.cum[M - 1] : 0;
        },
        info: s => s.r == null ? '' : `保留 <b class="no">${fmt(s.r * 100, 1)}%</b> 的方差，存储从 100 个数变成 ${s.M} 个（外加共用的均值和主成分）`,
        note: '图案是程序合成的，不是真实手写数据。'
      },
      {
        sec: 'B 换个角度', title: 'SVD：不算协方差也能做 PCA',
        q: '有没有更直接、更稳的算法？',
        body: R`把中心化的数据排成矩阵 \(\mathbf X\)（N 行 D 列），做<b>奇异值分解</b>：\(\mathbf X=\mathbf U\boldsymbol\Sigma\mathbf V^\top\)。代入协方差：\[\mathbf S=\tfrac1N\mathbf X^\top\mathbf X=\mathbf V\,\tfrac{\boldsymbol\Sigma^2}{N}\,\mathbf V^\top\]所以：<ul><li>\(\mathbf V\) 的列就是主成分</li><li>\(\lambda_k=s_k^2/N\)，\(s_k\) 是奇异值</li><li>新坐标 \(\mathbf Z=\mathbf X\mathbf V=\mathbf U\boldsymbol\Sigma\)</li></ul>只留前 M 个奇异值，得到<b>秩为 M 的最佳近似</b>（平方误差意义下）。不用形成 \(\mathbf X^\top\mathbf X\)，舍入误差更小，实际软件都这么做。`,
        bodyS: '一张表格可以拆成三张：<b>每个人有多少</b>、<b>每种成分有多强</b>、<b>每种成分长什么样</b>，乘起来正好还原。<br>中间那张只有对角线上有数，从大到小排。把小的划掉，表格几乎不变。左右拖动"保留几个"，看还原出的表格和原表差多少。',
        one: 'X = UΣVᵀ：V 的列是主成分，λ = s²/N。', next: 'PCA 是不是拿来就能用？',
        ex: { q: R`中心化数据的奇异值是 6、3、1，N = 10。求三个特征值、前两个的解释方差比，以及只留两个时的平均重建误差。`, s: [R`\(\lambda=s^2/N\)：\(3.6,\ 0.9,\ 0.1\)`, R`比例：\(4.5/4.6=0.978\)`], a: '97.8%；平均重建误差 = 扔掉的特征值 = 0.1' },
        scene: '2d', view: V, knobs: [{ k: 'M', label: '保留奇异值个数', min: 1, max: 2, step: 1, val: 2 }],
        draw(g, s) {
          const q = once('svd', () => LA.svd(SX)), M = s.M, Vt = LA.T(q.V), R = SX.map((_, i) => range(2, j => sum(range(M, k => q.U[i][k] * q.S[k] * Vt[k][j])))), off = k => k >= M ? 'gray' : k ? 'green' : 'red', T = (x, y, r, o) => g.table(x, y, r, Object.assign({ cw: .78, rh: .62, fs: 14 }, o)); g.text(.78, 7.5, 'X（4 个点）', { bold: 1 }); T(0, 7.2, SX.map(r => r.map(v => fmt(v, 0)))); g.text(1.95, 5.95, '=', { bold: 1, fs: 24 }); g.text(3.1, 7.5, 'U', { bold: 1 }); T(2.32, 7.2, q.U.map(r => r.map(v => fmt(v, 1))), { hl: (i, j) => off(j) }); g.text(4.15, 5.95, '·', { bold: 1, fs: 28 }); g.text(5.3, 7.5, 'Σ（奇异值）', { bold: 1 }); T(4.5, 6.6, [[fmt(q.S[0], 3), '0'], ['0', M > 1 ? fmt(q.S[1], 3) : '0']], { cw: .85, hl: (i, j) => i === j ? off(i) : null }); g.text(6.45, 5.95, '·', { bold: 1, fs: 28 }); g.text(7.65, 7.5, 'Vᵀ（行是主成分）', { bold: 1 }); T(6.75, 6.6, Vt.map(r => r.map(v => fmt(v, 3))), { cw: .95, hl: i => off(i) }); const p = L.P(g, [0, .44, .52, 1], { title: '蓝：原始点　金：还原的点', x: [-3, 3], y: [-2.5, 2.5], at: [0, 0], xt: [-2, 2], yt: [-2, 2], free: false }); p.line(-2.4, -2.4, 2.4, 2.4, { c: 'red', w: 2, a: .6 }); SX.forEach((x, i) => { p.line(...x, ...R[i], { c: 'red', w: 2, dash: true }); p.dot(...x, { r: 7, c: 'blue', ring: 'white' }); p.dot(...R[i], { r: 5.5, c: 'gold', ring: 'ink' }); }); g.text(5.7, 4, `还原的 X（秩 ${M}）`, { align: 'left', bold: 1 }); T(5.7, 3.75, R.map(r => r.map(v => fmt(v, 1))), { cw: 1 }); g.text(5.7, .8, `λ₁ = ${fmt(q.S[0], 3)}² / 4 = ${fmt(q.S[0] ** 2 / 4, 1)}`, { align: 'left', bold: 1, c: 'red' }); g.text(5.7, .25, `λ₂ = ${fmt(q.S[1], 3)}² / 4 = ${fmt(q.S[1] ** 2 / 4, 1)}`, { align: 'left', bold: 1, c: 'green' }); s.e = sum(SX.map((x, i) => L.d2(x, R[i]))) / 4;
        },
        info: s => `平均重建误差 <b class="no">${fmt(s.e || 0, 2)}</b>${s.M === 1 ? '，正好等于扔掉的 λ₂' : ''}`
      },
      {
        sec: 'B 换个角度', title: '用 PCA 之前要看什么',
        g: { q: '用 PCA 压到 1 维，再做分类。第 1 主成分（方差最大的方向）一定对分类最有用吗？', o: ['是的，方差大就意味着信息更多', '是的，因为它对应最大特征值', '不一定，类别差别可能藏在方差很小的方向上'], a: 2, why: 'PCA 根本没看标签。两条平行的长带，差别在窄的方向，PCA 恰好把它扔掉。' },
        why: ['PCA 用起来只要一行代码，误用也只要一行代码。', '动手前要先看清自己的数据适不适合用它。', '日常：按单一指标给东西排序之前，先想想这个指标管不管用｜工业现场：转速几千、温度几十，不标准化就只剩转速'],
        q: 'PCA 是不是拿来就能用？',
        body: R`<ul><li><b>单位不统一</b>：第 1 维是米、第 2 维是千克，数字大的那维方差大，PCA 只看见它。对策：先标准化</li><li><b>弯的结构</b>：PCA 只能找直的方向。圆环没有任何一条直线能保住内外之分。对策：核 PCA、自编码器、t-SNE</li><li><b>没看标签</b>：方差大 ≠ 对分类有用。对策：有标签时用第 6 章的 LDA 找能分开类别的方向</li></ul>另外，离群点会把主成分拉歪（平方放大了它）。右图是压到第 1 主成分之后剩下的样子，两类还能不能分开，一眼就看出来。`,
        bodyS: 'PCA 是一个只看<b>"散得多开"</b>的摄影师。你量身高用米，量体重用克，他就只拍体重；你给他一个甜甜圈，他从侧面拍，洞就不见了；两队人排成两条平行的长龙，他沿着龙的方向拍，两队叠成一队。<br>摄影师没有错，是要求没说清楚。逐个点开看看。',
        one: '先标准化；弯的用非线性方法；要分类就看标签。', next: 'PCA 能不能也有一个概率模型，像 GMM 那样？',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'c', label: '情形', opts: Object.keys(BAD).map(k => [k, BAD[k].n]), val: 'cls' }],
        draw(g, s) {
          const B = BAD[s.locked ? 'cls' : s.c], X = B.d ? B.d.X : B.X, y = B.d ? B.d.y : null, P = L.memo(s, 'p', [s.c], () => pca(X)), u = P.U[0][0] + P.U[0][1] * .01 < 0 ? P.U[0].map(v => -v) : P.U[0], z = P.Z.map(q => dot(q, u)), p = g.panel(0, .04, .58, .9, { title: s.c === 'raw' ? '横轴：身高差（m）　纵轴：体重差（十 kg）' : '原始数据' + (s.locked ? '' : '和第 1 主成分'), x: BX, y: BY, free: false }); p.line(-3.4, 0, 3.4, 0, { c: 'line' }); p.line(0, -2.7, 0, 2.7, { c: 'line' }); X.forEach((x, i) => p.dot(...x, { r: 4.6, c: y ? L.CC[y[i]] : 'blue', ring: 'white' })); if (s.locked) return; const m = P.m; p.clip(() => p.line(m[0] - 5 * u[0], m[1] - 5 * u[1], m[0] + 5 * u[0], m[1] + 5 * u[1], { c: 'ink', w: 2.5, dash: true })); p.arrow(...m, m[0] + u[0] * 1.6, m[1] + u[1] * 1.6, { c: 'green', w: 5, label: 'u₁' }); const q = g.panel(.61, .18, 1, .76, { title: '只剩第 1 主成分的坐标 z', x: [-3.6, 3.6], y: [-1, 10] }); q.line(-3.5, 0, 3.5, 0, { c: 'mut', w: 1.5 }); const K = 18, H = [0, 1].map(k => { const h = Array(K).fill(0); z.forEach((v, i) => { if ((y ? y[i] : 0) === k) h[clamp(Math.floor((v + 3.6) / 7.2 * K), 0, K - 1)]++; }); return h; }), mx = Math.max(...H.flat()); H.forEach((h, k) => h.forEach((v, i) => { if (v) q.rect(-3.6 + i * .4, 0, .37, 8.6 * v / mx, { fill: y ? L.CC[k] : 'blue', fa: .5, c: null, r: 2 }); })); let ac = null; if (y) { const o = z.map((v, i) => [v, y[i]]).sort((a, b) => a[0] - b[0]), n1 = sum(y), N = y.length; let c1 = 0, best = 0; o.forEach(([, k], i) => { c1 += k; const a = ((i + 1 - c1) + (n1 - c1)) / N; best = Math.max(best, a, 1 - a); }); ac = best; } s.r = [P.w[0] / (P.w[0] + P.w[1]), u, ac];
        },
        info: s => s.r ? `第 1 主成分 (${fmt(s.r[1][0])}, ${fmt(s.r[1][1])})，保留方差 ${fmt(s.r[0] * 100, 1)}%${s.r[2] == null ? '' : `；只用它，最好的分类正确率 <b class="no">${fmt(s.r[2] * 100, 0)}%</b>`}` : ''
      },
      {
        sec: 'B 换个角度', title: '概率 PCA：给 PCA 一个生成故事',
        q: 'PCA 能不能写成概率模型？',
        body: R`假设数据这样生成：先抽低维的 \(\mathbf z\sim\mathcal N(\mathbf 0,\mathbf I)\)，再 \[\mathbf x=\mathbf W\mathbf z+\boldsymbol\mu+\boldsymbol\varepsilon,\quad\boldsymbol\varepsilon\sim\mathcal N(\mathbf 0,\sigma^2\mathbf I)\]高斯的线性变换还是高斯（第 4 章）：\(\mathbf x\sim\mathcal N(\boldsymbol\mu,\mathbf C)\)，\(\mathbf C=\mathbf W\mathbf W^\top+\sigma^2\mathbf I\)。最大似然有<b>闭式解</b>：\[\sigma^2=\frac{1}{D-M}\sum_{k\gt M}\lambda_k,\quad\mathbf W=\mathbf U_M(\boldsymbol\Lambda_M-\sigma^2\mathbf I)^{1/2}\]\(\sigma^2\) 是扔掉的特征值的平均。好处：有似然，能比较模型，能处理缺失值，能用 EM 求解。\(\sigma^2\to0\) 时就是普通 PCA。`,
        bodyS: '一根笔直的铁丝，珠子先随机<b>串到铁丝上</b>某个位置，再被风随便吹歪一点点。落在地上的珠子，就是我们看到的数据。<br>反过来，从珠子的分布可以推出：铁丝朝哪、珠子在铁丝上散多开、风有多大。拖动两个旋钮，让模型的实线椭圆和数据的蓝色虚线椭圆重合。',
        one: 'x = Wz + μ + ε，C = WWᵀ + σ²I，有闭式最大似然解。', next: '铁丝如果是弯的呢？',
        hard: R`\(\mathbf W\) 右乘任意旋转 \(\mathbf R\)，\(\mathbf W\mathbf R\mathbf R^\top\mathbf W^\top=\mathbf W\mathbf W^\top\) 不变，所以 \(\mathbf W\) 只确定到一个旋转，张成的平面才是确定的。把 \(\sigma^2\mathbf I\) 换成任意对角矩阵，就是因子分析，那时没有闭式解，要用 EM。`,
        ex: { q: R`\(\mathbf S=\begin{bmatrix}2&1.8\\1.8&2\end{bmatrix}\)，M = 1。求概率 PCA 的 \(\sigma^2\)、\(\mathbf W\)，并验证 \(\mathbf C\)。`, s: [R`\(\lambda=(3.8,\,0.2)\)，\(\sigma^2=0.2\)`, R`\(\mathbf W=\sqrt{3.8-0.2}\,(1,1)^\top/\sqrt2=(1.342,\,1.342)^\top\)`, R`\(\mathbf W\mathbf W^\top=\begin{bmatrix}1.8&1.8\\1.8&1.8\end{bmatrix}\)，加 \(0.2\mathbf I\)`], a: R`\(\mathbf C=\mathbf S\)，这里完全吻合（D = 2，M = 1 时总是如此）` },
        scene: '2d', view: { x: BX, y: BY }, knobs: [{ k: 'w', label: '\\(\\|\\mathbf W\\|\\)', min: .1, max: 2.2, step: .02, val: .6 }, { k: 's2', label: '\\(\\sigma^2\\)', min: .02, max: 1.2, step: .02, val: .6 }, { type: 'button', label: '用闭式解', on(s) { s.s2 = Math.round(P2.w[1] * 50) / 50; s.w = Math.round(Math.sqrt(P2.w[0] - P2.w[1]) * 50) / 50; } }],
        draw(g, s, t) { const u = P2.U[0][0] < 0 ? P2.U[0].map(v => -v) : P2.U[0], W = LA.scale(u, s.w), q = LIK(P2.S, W, s.s2); g.grid(1); D2.forEach(x => g.dot(...x, { r: 4.5, c: 'blue', a: .6, ring: 'white' })); g.clip(() => { g.line(-5 * u[0], -5 * u[1], 5 * u[0], 5 * u[1], { c: 'orange', w: 2.5 }); g.cov([0, 0], P2.S, 2, { c: 'blue', w: 2.5, dash: true }); g.cov([0, 0], q.C, 2, { c: 'ink', w: 3.5 }); }); const r = s.R || (s.R = (() => { const r = rng(9); return range(40, () => [r.n(), r.n(), r.n()]); })()), k = Math.floor(t / 1.6) % 40, f = (t % 1.6) / 1.6, z = r[k], a = LA.scale(W, z[0]), b = LA.add(a, [z[1] * Math.sqrt(s.s2), z[2] * Math.sqrt(s.s2)]), e = clamp((f - .35) / .3, 0, 1), c = [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]; g.clip(() => { g.line(...a, ...c, { c: 'red', w: 2.5 }); g.dot(...a, { r: 6, c: 'orange', ring: 'ink' }); g.dot(...c, { r: 8, c: 'gold', ring: 'ink' }); }); g.text(-3.2, 2.45, '蓝虚线：数据的 2σ　实线：模型 C 的 2σ', { align: 'left', bold: 1, tag: true }); s.r = [q.l, LIK(P2.S, LA.scale(u, Math.sqrt(P2.w[0] - P2.w[1])), P2.w[1]).l]; },
        info: s => s.r ? `每个点的平均对数似然 <b class="no">${fmt(s.r[0], 3)}</b>，最大 ${fmt(s.r[1], 3)}` : ''
      },
      {
        sec: 'C 非线性', title: '自编码器：让网络自己学压缩',
        q: '数据躺在弯的面上，怎么压缩？',
        body: R`<b>自编码器</b>：一个网络，目标是<b>输出等于输入</b>，但中间故意留一个很窄的瓶颈：\[\mathbf z=f_{\text{编码}}(\mathbf x),\quad\hat{\mathbf x}=f_{\text{解码}}(\mathbf z),\quad\min\sum_n\|\mathbf x_n-\hat{\mathbf x}_n\|^2\]瓶颈逼它只留最重要的信息。<ul><li>没有激活函数（线性）：最优解张成的子空间<b>和 PCA 相同</b></li><li>加上非线性隐藏层：能学出弯的曲线</li></ul>画面真的训练两种网络：2–1–2 线性，和 2–10–1–10–2（tanh）。绿虚线是 PCA 的误差，线性网络刚好降到那里，再也降不下去。`,
        bodyS: '传话游戏：第一个人看一幅图，只许说<b>一个数字</b>，第二个人听了要把图画回来。为了画得像，两人会商量出一套最省的暗号。<br>线性的人只会说"沿直线走多远"，画出来全在一条直线上。非线性的人会说"沿这条弯路走多远"，画回来就贴着弯弯的数据了。',
        one: '自编码器 = 瓶颈 + 重建误差；线性时等于 PCA。', next: '如果只想画出来看看有没有分团呢？',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'k', label: '网络', opts: [['lin', '线性'], ['non', '非线性']], val: 'non' }, ...L.btns()],
        draw(g, s, t) {
          if (s.lk !== s.k) { s.lk = s.k; s.i = 0; s.tl = t; } const H = AE(s.k), i = L.play(s, t, .14, H.length - 1), h = H[i], Q = L.memo(s, 'q', [s.k, i], () => { const R = AD.map(x => { const f = L.fwd(h.net, x), b = s.k === 'lin' ? 1 : 2; return { y: f.y, z: f.A[b][0] }; }), zs = R.map(r => r.z), lo = Math.min(...zs), hi = Math.max(...zs), sub = { W: h.net.W.slice(s.k === 'lin' ? 1 : 2), b: h.net.b.slice(s.k === 'lin' ? 1 : 2), act: h.net.act, out: 'lin' }, C = range(61, j => L.fwd(sub, [lerp(lo, hi, j / 60)]).y); return { R, C, lo, hi }; }), p = g.panel(0, .04, .6, .9, { title: `训练 ${h.it} 步：金点是还原的位置`, x: BX, y: BY, free: false }); p.clip(() => { AD.forEach((x, n) => p.line(...x, ...Q.R[n].y, { c: 'red', w: 1.3, a: .5 })); p.path(Q.C, { c: 'gold', w: 4 }); AD.forEach((x, n) => { p.dot(...x, { r: 4.5, c: 'blue', ring: 'white' }); p.dot(...Q.R[n].y, { r: 3.2, c: 'gold', ring: 'ink', w: 1 }); }); }); const mx = 1.3, q = L.P(g, [.63, .1, 1, .82], { title: '损失（½·平方误差）', x: [0, H[H.length - 1].it * 1.03], y: [0, mx + .05], xt: [0, H[H.length - 1].it / 2, H[H.length - 1].it], yt: [0, .5, 1], yn: 1, xl: '步' }); q.line(0, AP.w[1] / 2, H[H.length - 1].it, AP.w[1] / 2, { c: 'green', dash: true, w: 2.5 }); q.text(H[H.length - 1].it * .98, AP.w[1] / 2, 'PCA 的误差', { c: 'green', bold: 1, dy: -14, align: 'right' }); q.path(H.slice(0, i + 1).map(z => [z.it, Math.min(mx, z.E)]), { c: 'blue', w: 4 }); q.dot(h.it, Math.min(mx, h.E), { r: 7, c: 'blue', ring: 'ink' }); s.r = h.E;
        },
        info: s => `损失 <b class="no">${fmt(s.r || 0, 4)}</b>；PCA（留 1 维）是 ${fmt(AP.w[1] / 2, 4)}`
      },
      {
        sec: 'C 非线性', title: 't-SNE',
        noterm: ['间隔'],
        g: { q: '一张 t-SNE 图上，A 团离 B 团很近，离 C 团很远。能说原数据里 A 和 B 更像吗？', o: ['能，图上的距离就代表相似度', '数据量足够大的时候才能', '不能，团与团的距离和团的大小基本不可靠'], a: 2, why: 't-SNE 只尽力保住近邻关系。团间距离、团的大小会随参数和随机起点改变。' },
        q: '只想看看高维数据有没有分团，怎么画？',
        body: R`<b>t-SNE</b>：把"距离"变成"互为邻居的概率"。高维用高斯算 \(p_{ij}\)，二维用尾巴更长的 t 分布算 \(q_{ij}\)，再用梯度下降移动二维的点，让 \(\mathrm{KL}(P\|Q)\) 最小。困惑度约等于"每个点看几个邻居"。<br>只用来<b>看图</b>：距离和大小没有意义，每次结果不同，也不能直接处理新点。<table><tr><th>想要</th><th>用</th></tr><tr><td>压缩、去噪、可解释</td><td>PCA</td></tr><tr><td>似然、缺失值</td><td>概率 PCA</td></tr><tr><td>弯的结构、可用于新点</td><td>自编码器</td></tr><tr><td>画图找团</td><td>t-SNE</td></tr></table>`,
        bodyS: '给一大家子排座位拍合照，只有一个要求：<b>原来挨着的人还要挨着</b>。摄影师反复微调，近亲互相拉，外人互相推，最后一家一家聚成团。<br>但团和团之间隔多远，纯粹看站位顺不顺手，不代表两家关系远近。换个"看几个邻居"的数字，团的样子会变。',
        one: 't-SNE 保近邻，适合看图；团间距离和大小不能解读。', next: '算法学完了。训练得好，凭什么相信它在新数据上也好？最后一章：学习理论。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'p', label: '困惑度', opts: [[3, '3'], [12, '12'], [30, '30']], val: 12 }, ...L.btns()],
        draw(g, s, t) {
          const Q = HPC(), p = g.panel(0, .1, .49, .86, { title: `PCA 前两维（保留 ${fmt(Q.r * 100, 0)}% 方差）`, x: [-5.5, 5.5], y: [-5.2, 5.2], free: false }), q = g.panel(.51, .1, 1, .86, { title: 't-SNE', x: [-1, 1], y: [-.95, .95], free: false }); Q.Y.forEach((y, i) => p.dot(...y, { r: 5, c: L.CC[HD.y[i]], ring: 'white' })); if (s.locked) { q.text(0, 0, '先猜，再看', { bold: 1, c: 'mut', fs: 18 }); return; } if (s.lp !== s.p) { s.lp = s.p; s.i = 0; s.tl = t; } const H = tsne(+s.p), i = L.play(s, t, .1, H.length - 1), h = H[i], m = Math.max(...h.Y.flat().map(Math.abs)) * 1.08; h.Y.forEach((y, k) => q.dot(y[0] / m, y[1] / m * .92, { r: 5, c: L.CC[HD.y[k]], ring: 'white' })); q.text(-.96, -.88, `第 ${h.it} 步，画面已缩放`, { align: 'left', bold: 1, c: 'mut' }); s.r = [h.it, h.kl, m];
        },
        info: s => s.r ? `KL = <b class="no">${fmt(s.r[1], 3)}</b>。10 维、5 团、70 个点；颜色只用来对照，算法没看过` : ''
      }
    ],
    quiz: [
      { q: 'PCA 的第 1 主成分是？', o: ['数据均值的方向', '协方差矩阵最小特征值对应的特征向量', '协方差矩阵最大特征值对应的特征向量', '能最好地分开两类的方向'], a: 2, e: R`最大化 \(\mathbf u^\top\mathbf S\mathbf u\)（\(\|\mathbf u\|=1\)）得 \(\mathbf S\mathbf u=\lambda\mathbf u\)，方差等于 \(\lambda\)，所以取最大的。它不看标签。` },
      { q: '特征值是 6、3、0.8、0.2。保留 2 个主成分，解释方差比和平均重建误差是？', o: ['90%，1.0', '60%，4.0', '90%，9.0', '95%，0.2'], a: 0, e: R`\((6+3)/10=90\%\)；误差等于扔掉的特征值之和 \(0.8+0.2=1\)。` },
      { q: '一个特征单位是毫米（数值上千），另一个是米（数值零点几）。直接做 PCA 会？', o: ['PCA 内部会先做标准化，两个特征自动平衡到同一尺度', '单位不一致，算法直接报错', '结果和单位的选择没有关系', '第 1 主成分几乎就是毫米那维'], a: 3, e: '方差随单位平方放大。应先标准化每个特征，再做 PCA。' },
      { q: R`中心化数据矩阵 \(\mathbf X=\mathbf U\boldsymbol\Sigma\mathbf V^\top\)（N 行）。协方差 \(\frac1N\mathbf X^\top\mathbf X\) 的特征值是？`, o: [R`\(s_k\)`, R`\(s_k^2/N\)`, R`\(s_k/N\)`, R`\(\sqrt{s_k}\)`], a: 1, e: R`\(\frac1N\mathbf X^\top\mathbf X=\mathbf V\frac{\boldsymbol\Sigma^2}N\mathbf V^\top\)，特征向量是 \(\mathbf V\) 的列。` },
      { q: '没有激活函数的自编码器，瓶颈宽度为 M，训练到最优时？', o: ['结果和对数据做一次 t-SNE 一样', '编码解码后能表示任意弯曲的面', '重建误差与 M 维 PCA 相同', '不论 M 多小，重建误差都是 0'], a: 2, e: '线性编码再线性解码，最多表示一个 M 维平面，误差最小的那个就是 PCA 的平面。基向量本身可以不同。' },
      { q: '关于 t-SNE，哪种做法是合理的？', o: ['先看有没有分团，再另行验证', '根据图上两团的远近判断两类有多像', '把画图时学到的那张映射保存下来，直接套用到新来的样本上', '用图上团的面积比较各类的方差'], a: 0, e: '它只保近邻关系。团间距离和大小不可靠，也没有给新点用的公式。' }
    ],
    drills: [
      { q: R`数据 \((2,1),(-2,-1),(1,2),(-1,-2)\)（均值已是 0）。求 \(\mathbf S\)、主成分、第 1 主成分上的坐标和保留的方差比例。`, en: R`Data \((2,1),(-2,-1),(1,2),(-1,-2)\) (the mean is already 0). Compute \(\mathbf S\), the principal components, the coordinates on the first principal component and the fraction of variance retained.`, s: [R`\(S_{11}=(4+4+1+1)/4=2.5=S_{22}\)，\(S_{12}=(2+2+2+2)/4=2\)`, R`\((2.5-\lambda)^2=4\Rightarrow\lambda=4.5,\ 0.5\)`, R`\(\mathbf u_1=(1,1)/\sqrt2,\ \mathbf u_2=(1,-1)/\sqrt2\)`, R`\(z=(x_1+x_2)/\sqrt2=\pm3/\sqrt2\)`], a: R`\(z=(2.121,-2.121,2.121,-2.121)\)，比例 \(4.5/5=90\%\)。\((2,1)\) 重建为 \((1.5,1.5)\)` },
      { q: R`用拉格朗日乘子推导：在 \(\mathbf u^\top\mathbf u=1\) 下最大化 \(\mathbf u^\top\mathbf S\mathbf u\)，并说明最大值是多少。`, en: R`Using a Lagrange multiplier, derive the maximisation of \(\mathbf u^\top\mathbf S\mathbf u\) subject to \(\mathbf u^\top\mathbf u=1\), and state what the maximum value is.`, s: [R`\(\mathcal L=\mathbf u^\top\mathbf S\mathbf u-\lambda(\mathbf u^\top\mathbf u-1)\)`, R`\(\mathbf S\) 对称，\(\nabla_{\mathbf u}(\mathbf u^\top\mathbf S\mathbf u)=2\mathbf S\mathbf u\)（第 5 章）`, R`令零：\(\mathbf S\mathbf u=\lambda\mathbf u\)`, R`左乘 \(\mathbf u^\top\)：\(\mathbf u^\top\mathbf S\mathbf u=\lambda\mathbf u^\top\mathbf u=\lambda\)`], a: R`驻点都是特征向量，目标值等于对应特征值，所以最大值是 \(\lambda_{\max}\)，在它的特征向量处取到` },
      { q: R`\(D=3\)，特征值 \(5,2,1\)。做 M = 1 的概率 PCA，求 \(\sigma^2\) 和 \(\|\mathbf W\|^2\)。模型给第 1 主成分方向的方差是多少？其他方向呢？`, en: R`\(D=3\) with eigenvalues \(5,2,1\). For probabilistic PCA with M = 1, compute \(\sigma^2\) and \(\|\mathbf W\|^2\). What variance does the model assign to the direction of the first principal component, and to the other directions?`, s: [R`\(\sigma^2=(2+1)/2=1.5\)`, R`\(\|\mathbf W\|^2=\lambda_1-\sigma^2=3.5\)`], a: R`第 1 方向：\(3.5+1.5=5=\lambda_1\)，完全吻合；其余两个方向都是 1.5，把 2 和 1 平均了` },
      { q: R`说明为什么 \(\mathbf X\) 有 N = 50 个样本、D = 10000 维时，最多只有 49 个非零主成分方差，并给出省时的算法。`, en: R`Explain why there are at most 49 non-zero principal-component variances when \(\mathbf X\) has N = 50 samples in D = 10000 dimensions, and give a time-saving algorithm.`, s: [R`中心化后各行之和为 0，所以 \(\mathbf X\) 的秩最多 \(N-1=49\)`, R`\(\mathbf S=\frac1N\mathbf X^\top\mathbf X\) 的秩不超过 \(\mathbf X\) 的秩`, R`\(10000\times10000\) 的分解太贵；改为分解 \(50\times50\) 的 \(\frac1N\mathbf X\mathbf X^\top\)，或直接对 \(\mathbf X\) 做 SVD`, R`若 \(\frac1N\mathbf X\mathbf X^\top\mathbf v=\lambda\mathbf v\)，左乘 \(\mathbf X^\top\)：\(\mathbf S(\mathbf X^\top\mathbf v)=\lambda(\mathbf X^\top\mathbf v)\)`], a: R`主成分是 \(\mathbf X^\top\mathbf v\) 归一化后的向量，非零特征值相同。\(\mathbf X\mathbf X^\top\) 正是线性核的格拉姆矩阵，换成别的核就是核 PCA` }
    ],
    summary: [
      { t: '中心化与投影', d: '减均值，点乘单位向量', f: R`z_n=\mathbf u^\top(\mathbf x_n-\bar{\mathbf x})` },
      { t: '主成分', d: '协方差的特征向量，方差是特征值', f: R`\mathbf S\mathbf u=\lambda\mathbf u` },
      { t: '重建误差', d: '等于扔掉的特征值之和', f: R`\sum_{k\gt M}\lambda_k` },
      { t: 'SVD', d: '不算协方差，更稳', f: R`\mathbf X=\mathbf U\boldsymbol\Sigma\mathbf V^\top,\ \lambda_k=s_k^2/N` },
      { t: '概率 PCA', d: '低维隐变量 + 各向同性噪声', f: R`\mathbf C=\mathbf W\mathbf W^\top+\sigma^2\mathbf I` },
      { t: '非线性', d: '自编码器学弯面；t-SNE 只看近邻', f: R`\min\sum_n\|\mathbf x_n-\hat{\mathbf x}_n\|^2` }
    ],
    read: [
      { b: 'bishop', s: '12.1–12.2 节', t: '读 PCA 的两种推导和概率 PCA' },
      { b: 'pml1', s: '20.1 节、20.3–20.4 节', t: '读 PCA、自编码器和 t-SNE' }
    ]
  });
})();
