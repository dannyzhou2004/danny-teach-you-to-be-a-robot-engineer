/* IN2228 第 11 章：重投影误差、极大似然与 Huber、规范自由度、梯度下降、牛顿、高斯–牛顿、LM、Matlab 实现、投影雅可比、Schur 补、幂级数、完整光束法平差 */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, dot, unit, solve, inv, svd, T: tr, fmt, seg, clamp, range, lerp, rad, mean, sum, invT, pt, expSE3, zeros } = LA, ZERO = [0, 0, 0], F = 500;
  const x2d = (T, X) => L.proj(T, X).slice(0, 2);

  /* 手算例：前后移动 t 的相机看两个点，u = X/(Z+t) */
  const GX = [2, 4], GZ = [2, 4], Gx = [.5, .75], res1 = t => GX.map((a, i) => a / (GZ[i] + t) - Gx[i]), jac1 = t => GX.map((a, i) => -a / (GZ[i] + t) ** 2), E1 = t => sum(res1(t).map(v => v * v));
  const gn1 = (t, o = {}) => { const r = res1(t), J = o.bug === 2 ? jac1(0) : jac1(t), H = dot(J, J), b = dot(J, r), d = (o.bug === 1 ? 1 : -1) * b / H; return { t, r, J, H, b, d, n: t + d }; };
  const run1 = (t0, n, o) => { const h = []; let t = t0; for (let k = 0; k < n; k++) { const q = gn1(t, o); h.push(q); t = q.n; if (!isFinite(t) || Math.min(...GZ) + t < .02) { h.push({ t, bad: 1 }); break; } } return h; };

  /* 两个未知数的例子：y = a·exp(−b·x) */
  const EX = range(8, i => i * .5), EY = [2.02, 1.31, .93, .58, .44, .24, .2, .11], R2 = ([a, b]) => EX.map((x, i) => a * Math.exp(-b * x) - EY[i]), J2 = ([a, b]) => EX.map(x => [Math.exp(-b * x), -a * x * Math.exp(-b * x)]), E2 = p => sum(R2(p).map(v => v * v)), P0 = [.6, 2];
  const lm = (p, l) => { const j = J2(p), H = mul(tr(j), j); H[0][0] += l; H[1][1] += l; const d = solve(H, mul(tr(j), R2(p)).map(v => -v)); return d ? add(p, d) : p; };
  const PATH = (() => { const C = {}; return (m, e) => { const key = m === 'f' ? 'f' + e : m; if (C[key]) return C[key]; let p = P0, l = m === 'g' ? 0 : m === 'f' ? 10 ** e : .1, c = E2(p); const h = [{ p, c, l }]; for (let k = 0; k < 12; k++) { const q = lm(p, l), d = E2(q); if (m !== 'a') { if (!isFinite(d) || d > 1e4) { h.push({ p: q, c: d, l, out: 1 }); break; } p = q; c = d; } else if (d < c) { p = q; c = d; l /= 5; } else l *= 5; h.push({ p, c, l }); } return C[key] = h; }; })();

  /* 小型光束法问题的正规方程块：U（相机）、V（点）、W（相机×点） */
  const SYS = (() => { const C = {}; return lam => { if (C[lam]) return C[lam]; const m = 5, n = 18, r = LA.rng(4), T = range(m, i => L.look([i * .8 - 1.6, 0, 1], [i * .8 - 1.6, 3, 1])), X = range(n, i => [-2.4 + 4.8 * (i + .5) / n, 2.4 + r() * 1.4, .3 + r() * 1.5]), G = T.map(invT), U = zeros(6 * m, 6 * m), W = zeros(6 * m, 3 * n), Vi = zeros(3 * n, 3 * n), vis = zeros(m, n), b = Array(6 * m).fill(0), Vb = range(n, () => zeros(3, 3)); G.forEach((g, i) => X.forEach((P, j) => { const p = pt(g, P); if (Math.abs(p[0] / p[2]) > .62) return; vis[i][j] = 1; const { A, J } = L.jac(p), B = mul(A, LA.R(g)); for (let k = 0; k < 2; k++) { const e = r.n(0, 1); for (let a = 0; a < 6; a++) { b[6 * i + a] += J[k][a] * e; for (let c = 0; c < 6; c++) U[6 * i + a][6 * i + c] += J[k][a] * J[k][c]; for (let c = 0; c < 3; c++) W[6 * i + a][3 * j + c] += J[k][a] * B[k][c]; } for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) Vb[j][a][c] += B[k][a] * B[k][c]; } })); for (let k = 0; k < 6 * m; k++) U[k][k] *= 1 + lam; Vb.forEach((v, j) => { for (let k = 0; k < 3; k++) v[k][k] = v[k][k] * (1 + lam) + 1e-9; const q = inv(v); q.forEach((row, a) => row.forEach((x, c) => { Vi[3 * j + a][3 * j + c] = x; })); }); const Q = mul(mul(W, Vi), tr(W)), S = sub(U, Q), Ui = inv(U), P = mul(Ui, Q), xs = solve(S, b); let z = mul(Ui, b), x = z.slice(); const er = [norm(sub(x, xs)) / norm(xs)]; for (let k = 0; k < 40; k++) { z = mul(P, z); x = add(x, z); er.push(norm(sub(x, xs)) / norm(xs)); } const nz = S.map((row, i) => row.map((_, j) => vis[Math.floor(i / 6)].some((v, q) => v && vis[Math.floor(j / 6)][q]))); return C[lam] = { m, n, vis, nz, er }; }; })();

  /* 环形拍摄的完整光束法平差 */
  const RING = (() => { const C = {}; return (out, hub) => { const key = out + '|' + hub; if (C[key]) return C[key]; const m = 8, r = LA.rng(6), T = range(m, i => { const a = -1.9 + i * 2 * Math.PI / m; return L.look([3.4 * Math.cos(a), 3.4 * Math.sin(a), 1.5 + .4 * Math.sin(2 * a)], [0, 0, .7]); }), H = L.house([0, 0, 0], .75, .3), X = [...H.P, ...range(22, () => [(r() - .5) * 2.8, (r() - .5) * 2.8, r() * 1.5])], G = T.map(invT), obs = []; G.forEach((g, i) => X.forEach((P, j) => { const x = L.dh(pt(g, P)); let e = [r.n(0, .002), r.n(0, .002)]; if (out && r() < .05) { const a = r() * 6.283; e = [.22 * Math.cos(a), .22 * Math.sin(a)]; } obs.push({ i, j, x: add(x, e) }); })); const q = LA.rng(9), G0 = G.map((g, i) => i ? mul(expSE3([q.n(0, .14), q.n(0, .14), q.n(0, .14)], [q.n(0, .05), q.n(0, .05), q.n(0, .05)]), g) : g), XX = X.map(P => P.map(v => v + q.n(0, .16))), R = L.ba(G0, XX, obs, { iters: 9, keep: 1, lam: 1e-3, huber: hub ? .008 : 0 }); const c0 = LA.t(T[0]), S = R.st.map(({ G, X: Y }) => { const k = mean(X.map(P => norm(sub(P, c0)))) / mean(Y.map(P => norm(sub(P, c0)))), al = P => add(c0, scale(sub(P, c0), k)), Z = Y.map(al), Tc = G.map(g => { const M = invT(g); return LA.rt(LA.R(M), al(LA.t(M))); }); let e = obs.map(({ i, j, x }) => norm(sub(L.dh(pt(G[i], Y[j])), x)) * F).sort((a, b) => a - b); return { T: Tc, X: Z, med: e[Math.floor(e.length / 2)], ex: Math.sqrt(mean(Z.map((P, j) => norm(sub(P, X[j])) ** 2))), et: Math.sqrt(mean(Tc.map((M, i) => norm(sub(LA.t(M), LA.t(T[i]))) ** 2))) }; }); return C[key] = { T, X, E: H.E, S, m, n: X.length, no: obs.length, hist: R.hist }; }; })();

  RCI.chapter(11, {
    title: '光束法平差与非线性优化', en: 'Bundle Adjustment and Nonlinear Optimization',
    intro: { need: '第 2 章的最小二乘，第 3 章的指数映射，第 9 章的三角化；导数的意思。', goals: ['写出光束法平差的代价函数，说出每一项是什么', '解释为什么高斯噪声对应平方误差，为什么要用 Huber', '手算一步高斯–牛顿，并说出 LM 改了什么', '推导投影对相机位姿的 2×6 雅可比', '用 Schur 补把点先消掉，解释为什么快几个数量级'] },
    steps: [
      {
        sec: 'A 目标函数', title: '该让什么最小：先定义什么叫"好"',
        q: '前面几章得到的 R、T、X 都有误差。怎样算"最好"？',
        why: ['线性算法把 9 个数当成互相独立的，最小化的是没有几何意义的代数量。', '要给"好"下一个精确的定义，电脑才能去找最好的。', '日常：配眼镜时不停微调，直到视力表最清楚｜工程里：几乎所有三维重建软件的最后一步都是光束法平差'],
        g: { q: '同时调整相机和三维点，应该让什么最小？', o: ['照片上预测位置和实测位置的距离', '三维点到上一次估计位置的距离', '对极约束左边那个式子的数值'], a: 0, why: '噪声发生在照片上：检测角点会偏一两个像素。所以误差也要在照片上量，单位是像素。' },
        body: $`<b>光束法平差</b>（bundle adjustment）的代价：\[E=\sum_{i=1}^{m}\sum_{j=1}^{n}\theta_{ij}\,\big\|\mathbf x_i^j-\pi(\mathbf R_i,\mathbf T_i,\mathbf X_j)\big\|^2\]<ul><li>\(\mathbf x_i^j\)：第 \(i\) 张图里实测到的第 \(j\) 个点</li><li>\(\pi\)：把三维点变到相机坐标、除以深度、乘内参（第 4 章）</li><li>\(\theta_{ij}\)：看得见为 1，看不见为 0</li></ul>每条红线就是一个<b>重投影误差</b>。"光束"指从每个点射向各个光心的一束光线，"平差"就是一起调整。代价里 \(\pi\) 有除法和旋转，是<b>非线性</b>的，一般没有直接的公式解。`,
        bodyS: '把估计出来的房子重新"拍一张"（蓝色），和真照片里的角点（粉点）比。每条红线是一根<b>绷紧的橡皮筋</b>，长度就是误差。<br>拖动三个滑块，让所有橡皮筋一起缩短。你手动做的事，就是这一章要教电脑做的事。',
        one: '代价 = 所有照片上所有橡皮筋长度的平方和。', next: '为什么是平方？不是绝对值，也不是四次方？',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'tx', label: '左右移动相机', min: -.6, max: .6, step: .01, val: .3 }, { k: 'ry', label: '左右转头', min: -8, max: 8, step: .1, val: -4, fmt: v => v.toFixed(1) + '°' }, { k: 'tz', label: '前后移动', min: -.8, max: .8, step: .01, val: .4 }],
        init(s) { const T = L.look([.4, 0, 1.2], [0, 4, .7]); s.H = L.house([0, 4, 0], .85, .45); s.g0 = invT(T); const r = LA.rng(5); s.x = s.H.P.map(P => add(L.dh(pt(s.g0, P)), [r.n(0, .003), r.n(0, .003)])); },
        draw(g, s) { const q = L.img(g, 5, 3.8, 4.7, 3.35, { hx: .56, title: s.locked ? '照片里检测到的角点' : '照片：粉点 = 实测的角点，蓝线 = 按当前估计重新投影', c: 'ink' }), G = mul(expSE3([s.tx, 0, s.tz], [0, rad(s.ry), 0]), s.g0), y = s.H.P.map(P => L.dh(pt(G, P))); if (!s.locked) s.H.E.forEach(([i, j]) => q.seg(y[i], y[j], { c: 'blue', w: 2.5 })); let c = 0; y.forEach((p, i) => { if (!s.locked) g.line(...q(p), ...q(s.x[i]), { c: 'red', w: 4 }); q.dot(s.x[i], { r: 7, c: 'pink' }); if (!s.locked) q.dot(p, { r: 4, c: 'blue' }); c += (norm(sub(p, s.x[i])) * F) ** 2; }); s.c = c; s.r = Math.sqrt(c / 10); },
        info: s => s.c == null ? '' : `E = <b class="${s.c < 400 ? 'ok' : 'no'}">${fmt(s.c, 0)}</b> 像素²　平均每点差 <b>${fmt(s.r, 1)}</b> 像素${s.r < 3 ? '　只剩检测噪声了' : ''}`
      },
      {
        sec: 'A 目标函数', title: '假设什么噪声，就得到什么代价',
        q: '平方是从哪来的？什么时候不该用平方？',
        body: $`假设每个误差独立，服从高斯分布 \(\propto e^{-r^2/2\sigma^2}\)。让"看到这些数据"的概率最大（<b>极大似然</b>）：\[\max\prod_k e^{-r_k^2/2\sigma^2}\iff\min\sum_k r_k^2\]取负对数，乘积变求和，就是平方和。<br>可是配错的点（外点）误差巨大，高斯分布认为这几乎不可能，于是拼命迁就它。换成 <b>Huber</b> 代价：\[\rho(r)=\begin{cases}r^2&|r|\le\delta\\2\delta|r|-\delta^2&|r|>\delta\end{cases}\]近处还是平方，远处变直线，外点的拉力封顶。解法：每轮给残差乘权重 \(w=\min(1,\delta/|r|)\)，叫<b>迭代重加权最小二乘</b>（IRLS）。`,
        bodyS: '用平方，就像橡皮筋：拉得越长，力气越大。一个离谱的点能把结果<b>整个拽走</b>。<br>Huber 像一根带保险的橡皮筋：拉到一定长度，力气就不再增加。拖动坏点，看红色（平方）跟着跑，绿色（Huber）基本不动。',
        one: '高斯噪声 ⇒ 平方；有外点 ⇒ 远处改成直线。', next: '代价有了。它的最小值是唯一的吗？',
        ex: { q: $`4 个测量 1、2、3、10，求位置 \(\mu\)。分别用平方和 Huber（\(\delta=1\)）。`, s: ['平方：μ = 平均值 = 16 / 4 = 4', 'Huber 的条件：每个残差截到 ±1 之内，加起来等于 0', 'μ = 2.5：1 → −1.5 截成 −1；2 → −0.5；3 → 0.5；10 → 7.5 截成 1', '−1 − 0.5 + 0.5 + 1 = 0 ✓'], a: '平方给 4，Huber 给 2.5。坏点 10 的影响被压住了' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'o', label: '坏点的位置', min: 3.5, max: 10, step: .1, val: 9 }],
        draw(g, s) { const D = [1.9, 2.3, 2.6, 2.8, 3.1, 3.3, 3.7, s.o], dl = .8; if (s.key !== s.o) { s.key = s.o; const hu = r => Math.abs(r) <= dl ? r * r : 2 * dl * Math.abs(r) - dl * dl, X = range(201, i => i * .05 + .5); s.c1 = X.map(m => [m, sum(D.map(d => (d - m) ** 2))]); s.c2 = X.map(m => [m, sum(D.map(d => hu(d - m)))]); s.m1 = mean(D); let m = s.m1; for (let k = 0; k < 60; k++) { const w = D.map(d => Math.min(1, dl / Math.max(1e-9, Math.abs(d - m)))); m = dot(w, D) / sum(w); s.w = w; } s.m2 = m; } const p = g.panel(.02, .04, .98, .36, { title: '数据（最右边是坏点，圆越大 = Huber 权重越大）', x: [.5, 10.5], y: [-1, 1.4] }); p.line(.7, 0, 10.3, 0, { c: 'line', w: 2 }); D.forEach((d, i) => p.dot(d, 0, { r: 4 + 7 * s.w[i], c: i === 7 ? 'red' : 'pink', a: .75 })); [[s.m1, 'red', '平方', -.62], [s.m2, 'green', 'Huber', .72]].forEach(([m, c, t, y]) => { p.line(m, -.5, m, .5, { c, w: 4 }); p.text(m, y, t + ' ' + fmt(m), { c, bold: 1 }); }); const mx = Math.max(...s.c1.map(v => v[1])) * .55, q = g.panel(.02, .42, .98, .97, { title: '代价随 μ 的变化（各自按比例画）', x: [.5, 10.5], y: [-.08, 1.08] }), n1 = Math.min(...s.c1.map(v => v[1])), n2 = Math.min(...s.c2.map(v => v[1])), k2 = Math.max(...s.c2.map(v => v[1])) * .9; q.clip(() => { q.path(s.c1.map(([m, c]) => [m, c / mx]), { c: 'red', w: 3 }); q.path(s.c2.map(([m, c]) => [m, c / k2]), { c: 'green', w: 3 }); }); q.dot(s.m1, n1 / mx, { r: 7, c: 'red' }); q.dot(s.m2, n2 / k2, { r: 7, c: 'green' }); q.text(8.6, .42, 'Huber', { c: 'green', bold: 1 }); q.text(6.3, .8, '平方', { c: 'red', bold: 1 }); },
        info: s => s.m1 ? `平方的最小点：<b class="no">${fmt(s.m1)}</b>　Huber 的最小点：<b class="ok">${fmt(s.m2)}</b>　坏点的权重只有 <b>${fmt(s.w[7])}</b>` : ''
      },
      {
        sec: 'A 目标函数', title: '七个调不动的自由度',
        q: '把所有相机和点一起搬走，代价会变吗？',
        body: $`整个场景一起平移（3）、旋转（3）、缩放（1），所有照片<b>一张都不变</b>，代价也不变。所以最小值不是一个点，而是一整片 7 维的"山谷底"，叫<b>规范自由度</b>（gauge freedom）。<br>算法上的后果：正规方程的矩阵有 7 个零特征值，不可逆。常见做法：<ul><li>固定第 1 台相机（去掉 6 个），再固定一段基线的长度（去掉 1 个）</li><li>或者加阻尼（第 6 步的 LM），自然就可逆了</li></ul>计数：\(m\) 台相机、\(n\) 个点，真正的未知数是 \(6m+3n-7\)；每个看得见的点给 2 条方程。`,
        bodyS: '一座乐高城连同周围的摄影师，整个搬到隔壁房间，再按比例放大：每位摄影师拍到的<b>照片一模一样</b>。照片分不清这些情况，优化程序也分不清。<br>选一种搬法，看画面大变，误差那一行却纹丝不动。',
        one: $`未知数 \(6m+3n-7\)：平移 3、旋转 3、尺度 1 定不了。`, next: '目标有了。站在山坡上，怎么走到谷底？',
        ex: { q: '两张图、内参已知。至少几个点，方程数才够？', s: [$`未知数：\(6\cdot2+3n-7=5+3n\)`, $`方程数：\(2\cdot2\cdot n=4n\)`, $`\(4n\ge5+3n\Rightarrow n\ge5\)`], a: '5 个点。正好对应本质矩阵的 5 个自由度，这就是"五点法"的来历' },
        scene: '3d', cam: { target: [0, 0, .7], r: 7.6, th: -.85, ph: .6 },
        knobs: [{ type: 'chips', k: 'm', label: '一起做', opts: [['t', '平移'], ['r', '旋转'], ['s', '缩放']], val: 'r' }, { k: 'a', label: '幅度', min: 0, max: 1, step: .02, val: .4 }],
        build(w, s) { w.ground({ size: 10, step: 1 }); s.T = range(3, i => { const a = -2.3 + i * .75; return L.look([2.9 * Math.cos(a), 2.9 * Math.sin(a), 1.3], [0, 0, .6]); }); s.H = L.house([0, 0, 0], .7, .3); s.c = s.T.map((t, i) => w.camera3(t, { d: .5, w: .6, h: .45, c: ['blue', 'orange', 'purple'][i] })); s.w = s.H.E.map(() => w.line([ZERO, [1, 0, 0]], { c: 'pink', r: .02 })); s.H.E.forEach(([i, j]) => w.line([s.H.P[i], s.H.P[j]], { c: 'gray', op: .4 })); s.r = s.T.map((_, i) => w.line([ZERO, [1, 0, 0]], { c: ['blue', 'orange', 'purple'][i], op: .7 })); const r = LA.rng(2); s.x = s.T.map(t => s.H.P.map(P => add(x2d(t, P), [r.n(0, .003), r.n(0, .003)]))); },
        tick(w, s) { const R = s.m === 'r' ? LA.rotz(1.4 * s.a) : LA.I(3), k = s.m === 's' ? 1 + .6 * s.a : 1, d = s.m === 't' ? [1.4 * s.a, .8 * s.a, .5 * s.a] : ZERO, f = P => add(scale(mul(R, P), k), d), P = s.H.P.map(f), T = s.T.map(t => LA.rt(mul(R, LA.R(t)), f(LA.t(t)))); s.c.forEach((c, i) => c.set(T[i])); s.H.E.forEach(([i, j], q) => s.w[q].set([P[i], P[j]])); s.r.forEach((l, i) => l.set([LA.t(T[i]), P[8]])); s.e = sum(T.map((t, i) => sum(P.map((p, j) => (norm(sub(x2d(t, p), s.x[i][j])) * F) ** 2)))); },
        info: s => s.e == null ? '' : `代价 E = <b class="ok">${fmt(s.e, 3)}</b> 像素²，怎么搬都不变<br>这里 m = 3、n = 10：未知数 18 + 30 − 7 = 41，方程 60 条`
      },
      {
        sec: 'B 怎么下山', title: '梯度下降与牛顿法',
        why: ['代价函数只能算出"脚下多高、往哪边陡"，看不见全貌。', '不同的下山办法，步数可以差上百倍。', '日常：蒙着眼睛下山，只能用脚探坡度｜考试：写出梯度下降和牛顿法的更新式并比较优缺点，是必考内容'],
        g: { q: '梯度下降总嫌太慢。把步长调到很大，会怎样？', o: ['一定更快到谷底', '没有影响', '在山谷两侧来回跳，甚至越跳越高'], a: 2, why: '梯度只告诉你脚下的方向。步子太大会跨过谷底，落到对面更高的地方。' },
        q: '有哪两种最基本的下山办法？',
        body: $`<b>梯度下降</b>：沿最陡方向走一小步\[\mathbf x_{k+1}=\mathbf x_k-\eta\,\nabla E(\mathbf x_k)\]简单、每步便宜，但狭长山谷里会来回折线，步长 \(\eta\) 太大就发散。<br><b>牛顿法</b>：用二次函数（一个碗）贴合脚下，直接跳到碗底\[\mathbf x_{k+1}=\mathbf x_k-\mathbf H^{-1}\nabla E(\mathbf x_k),\quad\mathbf H=\nabla^2E\]如果地形本来就是个碗，<b>一步到位</b>；靠近谷底时收敛极快（二次收敛）。代价：要算二阶导数；而且 \(\mathbf H\) 不正定时，"碗"是倒扣的或马鞍形，会往高处跳。`,
        bodyS: '梯度下降像水珠：总往<b>最陡的方向</b>流。在狭长的山沟里，最陡的方向是对面的沟壁，于是左右乱撞。<br>牛顿法像先量一量沟的弯曲程度，算出沟底在哪，<b>直接跳过去</b>。调步长，看折线什么时候开始发散。',
        one: '梯度下降只看坡度；牛顿法还看弯曲，跳得准。', next: '二阶导数太麻烦。我们的代价是平方和，能不能偷个懒？',
        scene: '2d', view: { x: [-3.6, 3.6], y: [-2.1, 2.1] },
        knobs: [{ type: 'chips', k: 'm', label: '办法', opts: [['g', '梯度下降'], ['n', '牛顿']], val: 'g' }, { k: 'h', label: $`步长 \(\eta\)`, min: .02, max: .26, step: .005, val: .2 }],
        draw(g, s, t) { const E = (x, y) => .5 * (x * x + 8 * y * y); L.heat(g, s, 'E', 0, (x, y) => Math.sqrt(E(x, y)), { n: 60, cm: 'blue', a: .75, lo: -1, hi: 5.5 }); g.clip(() => [.25, 1, 2.5, 5, 9].forEach(c => g.ellipse(0, 0, Math.sqrt(2 * c), Math.sqrt(c / 4), 0, { c: 'white', w: 1.5 }))); let p = [-3, 1.3]; const P = [p]; for (let k = 0; k < 30; k++) { p = s.m === 'n' ? [0, 0] : [p[0] * (1 - s.h), p[1] * (1 - 8 * s.h)]; P.push(p); if (s.m === 'n' || Math.abs(p[1]) > 6) break; } const n = s.locked ? 0 : Math.min(P.length - 1, Math.floor(t * 3)); g.clip(() => { g.path(P.slice(0, n + 1), { c: 'red', w: 3 }); P.slice(0, n + 1).forEach(q => g.dot(...q, { r: 4.5, c: 'red' })); }); g.dot(-3, 1.3, { r: 8, c: 'orange' }); g.text(-3, 1.3, '起点', { c: 'orange', bold: 1, dy: -20 }); g.cross(0, 0, { c: 'green', w: 3, r: 9 }); s.n = n; s.e = E(...P[n]); s.dv = s.m === 'g' && s.h >= .25; },
        info: s => s.e == null || s.locked ? '' : `第 ${s.n} 步，E = <b class="${s.e < .01 ? 'ok' : s.e > 12 ? 'no' : ''}">${s.e > 1e4 ? '很大' : fmt(s.e, 4)}</b>${s.m === 'n' ? '　地形是标准的碗，一步就到' : s.dv ? '　步长 ≥ 0.25：发散' : ''}`
      },
      {
        sec: 'B 怎么下山', title: '高斯–牛顿：手算一步',
        q: '不算二阶导数，怎么得到牛顿法那样的速度？',
        body: $`代价是平方和 \(E=\|\mathbf r(\mathbf x)\|^2\)。把<b>残差</b>（不是代价）线性化：\(\mathbf r(\mathbf x+\boldsymbol\Delta)\approx\mathbf r+\mathbf J\boldsymbol\Delta\)，剩下的就是第 2 章的线性最小二乘：\[\boxed{\mathbf J^{\top}\mathbf J\,\boldsymbol\Delta=-\mathbf J^{\top}\mathbf r}\]和牛顿法比：真正的二阶导数是 \(2(\mathbf J^{\top}\mathbf J+\sum_kr_k\nabla^2r_k)\)，高斯–牛顿丢掉了后一项。残差小的时候几乎没有损失，而且 \(\mathbf J^{\top}\mathbf J\) 永远半正定。<br>画面：相机只能前后移动 \(t\)，两个点的像是 \(X/(Z+t)\)。绿线是实测方向，蓝线是当前估计；右图的红色抛物线是高斯–牛顿的"碗"。`,
        bodyS: '要把相机放到合适的距离，让两根蓝线和两根绿线重合。<b>每一步</b>：看看现在差多少，再看看"往后挪一点，差距会变多少"，一除就知道该挪多远。<br>不是一次到位，因为"变化率"自己也在变，但三四步就到了。',
        one: $`解 \(\mathbf J^{\top}\mathbf J\boldsymbol\Delta=-\mathbf J^{\top}\mathbf r\)，加上去，再来一遍。`, next: '起点不好时，"碗"会贴得很离谱，一步跳到天边怎么办？',
        ex: { q: $`点 (X,Z) = (2,2)、(4,4)，实测 \(0.5,\ 0.75\)，从 \(t=0\) 开始做一步。`, s: [$`预测 2/2 = 1、4/4 = 1，残差 \(\mathbf r=(0.5,\ 0.25)\)`, $`\(\dfrac{\partial}{\partial t}\dfrac{X}{Z+t}=-\dfrac{X}{(Z+t)^2}\)：\(\mathbf J=(-0.5,\ -0.25)\)`, $`\(\mathbf J^{\top}\mathbf J=0.25+0.0625=0.3125\)`, $`\(\mathbf J^{\top}\mathbf r=-0.25-0.0625=-0.3125\)`, $`\(\Delta=0.3125/0.3125=1\)`], a: $`\(t:0\to1\)，E 从 0.3125 降到 0.0303。再做一步 \(\Delta=0.6006\)，最后停在 \(t=1.6996\)` },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'k', label: '第几次迭代', min: 0, max: 5, step: 1, val: 0 }, { k: 't0', label: $`起点 \(t_0\)`, min: -.8, max: 4, step: .1, val: 0 }],
        draw(g, s) { if (s.key !== s.t0) { s.key = s.t0; s.h = run1(s.t0, 6); } const q = s.h[Math.min(s.k, s.h.length - 1)]; s.q = q; if (q.bad) { g.text(5, 4, '点跑到了相机后面，迭代失败', { c: 'red', bold: 1, fs: 20 }); return; } const p = g.panel(.0, .03, .44, .97, { title: '俯视：相机在 (0, −t)', x: [-1.4, 5.4], y: [-4.6, 5.6], free: false }), c = [0, -q.t]; p.clip(() => { GX.forEach((X, i) => { p.line(...c, X, GZ[i], { c: 'blue', w: 2.5 }); p.line(...c, c[0] + Gx[i] * 12, c[1] + 12, { c: 'green', w: 2, dash: true }); }); p.line(-1.2, c[1] + 1, 5, c[1] + 1, { c: 'gray', w: 1.5 }); GX.forEach((X, i) => p.line(X / (GZ[i] + q.t), c[1] + 1, Gx[i], c[1] + 1, { c: 'red', w: 6 })); }); GX.forEach((X, i) => { p.dot(X, GZ[i], { r: 7, c: 'pink' }); p.text(X, GZ[i], `(${X},${GZ[i]})`, { c: 'pink', bold: 1, dy: -16, fs: 13 }); }); p.dot(...c, { r: 8, c: 'blue' }); const e = g.panel(.48, .03, 1, .97, { title: '代价 E(t) 和高斯–牛顿的碗', x: [-1.5, 5.6], y: [-.05, .56] }); e.line(-1.2, 0, 5.4, 0, { c: 'line' }); range(6, i => e.text(i, 0, String(i), { dy: 14, fs: 12, c: 'mut' })); e.clip(() => { e.plot(E1, -1.25, 5.4, { c: 'ink', w: 3 }); e.plot(u => sum(q.r.map((r, i) => (r + q.J[i] * (u - q.t)) ** 2)), -1.25, 5.4, { c: 'red', w: 2, dash: true }); }); e.dot(q.t, E1(q.t), { r: 7, c: 'blue' }); const em = sum(q.r.map((r, i) => (r + q.J[i] * q.d) ** 2)); e.dot(q.n, em, { r: 6, c: 'red' }); if (Math.abs(q.d) > .05) e.arrow(q.t, E1(q.t) + .035, q.n, E1(q.t) + .035, { c: 'green', w: 3 }); },
        info: s => !s.q ? '' : s.q.bad ? '<span class="no">这个起点不行</span>' : `t = <b>${fmt(s.q.t, 4)}</b>　r = (${s.q.r.map(v => fmt(v, 4)).join(', ')})　J = (${s.q.J.map(v => fmt(v, 4)).join(', ')})<br>JᵀJ = ${fmt(s.q.H, 4)}，Jᵀr = ${fmt(s.q.b, 4)}　⇒　Δ = <b>${fmt(s.q.d, 4)}</b>，E = ${fmt(E1(s.q.t), 4)}`
      },
      {
        sec: 'B 怎么下山', title: 'LM：怎样既快又稳',
        why: ['高斯–牛顿在谷底附近极快，但离得远时会乱跳。', '梯度下降稳，但慢。能不能要两者的好处？', '日常：开车，高速路上大胆踩，看不清路就慢慢挪｜工程里：Ceres、g2o、GTSAM 这些优化库默认就提供 LM'],
        g: { q: $`在 \(\mathbf J^{\top}\mathbf J\) 上加一个很大的 \(\lambda\mathbf I\)，算出的一步会变成？`, o: ['更长的高斯–牛顿步', '一小步梯度下降', '方向完全随机'], a: 1, why: $`\(\lambda\) 很大时 \(\mathbf J^{\top}\mathbf J\) 可以忽略，\(\boldsymbol\Delta\approx-\tfrac1\lambda\mathbf J^{\top}\mathbf r\)，正是沿负梯度走一小步。` },
        q: '怎样既快又不乱跳？',
        body: $`<b>Levenberg–Marquardt</b>（LM）加一个阻尼：\[(\mathbf J^{\top}\mathbf J+\lambda\mathbf I)\,\boldsymbol\Delta=-\mathbf J^{\top}\mathbf r\]<ul><li>\(\lambda\to0\)：高斯–牛顿，步子大</li><li>\(\lambda\to\infty\)：短短的梯度下降，稳</li></ul>自动调节：走一步，代价<b>下降</b>就接受，\(\lambda\) 除以 5；<b>上升</b>就退回去，\(\lambda\) 乘以 5。常用变体把 \(\lambda\mathbf I\) 换成 \(\lambda\,\mathrm{diag}(\mathbf J^{\top}\mathbf J)\)，避免不同单位的未知数吃亏。加了阻尼矩阵必定可逆，第 3 步的 7 个规范自由度也不再是麻烦。<br>画面：用 \(y=ae^{-bx}\) 拟合 8 个数据。纯高斯–牛顿第一步就跳到 \(b=-5.1\)，飞出画面。`,
        bodyS: '下山的人手里有个旋钮。拧到"大胆"，就按算出来的碗底直接跳；拧到"谨慎"，就贴着坡慢慢挪。<br>聪明的做法：<b>跳对了就更大胆，跳错了就退回来、更谨慎</b>。三种办法都从橙点出发，看谁先到绿叉。',
        one: $`变好就减小 \(\lambda\)，变坏就退回并增大 \(\lambda\)。`, next: '写成程序是什么样？',
        scene: '2d', view: { x: [-.1, 3.3], y: [-.9, 2.9], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '办法', opts: [['g', '高斯–牛顿'], ['f', $`固定 \(\lambda\)`], ['a', 'LM 自动']], val: 'a' }, { k: 'e', label: $`固定时的 \(\log_{10}\lambda\)`, min: -3, max: 2, step: .25, val: 1 }],
        draw(g, s, t) { L.heat(g, s, 'E', 0, (a, b) => Math.log10(.004 + E2([a, b])), { n: 60, m: 50, cm: 'blue', a: .85, lo: -2.4, hi: 2.2 }); const H = PATH(s.m, s.e), n = s.locked ? 0 : Math.min(H.length - 1, Math.floor(t * 1.5)); s.H = H; s.n = n; g.clip(() => { g.path(H.slice(0, n + 1).map(q => q.p.map((v, i) => clamp(v, i ? -9 : -9, 9))), { c: 'red', w: 3.5 }); H.slice(0, n + 1).forEach(q => g.dot(...q.p.map(v => clamp(v, -9, 9)), { r: 5, c: 'red' })); }); g.dot(...P0, { r: 8, c: 'orange' }); g.text(...P0, '起点', { c: 'orange', bold: 1, dy: -20 }); g.cross(2.009, .803, { c: 'green', w: 3, r: 9 }); g.text(1.6, 2.75, '横轴 a　纵轴 b　颜色越浅 = 代价越小', { bold: 1, fs: 14 }); if (H[n].out || H[n].p[1] < -.9) g.text(1.9, -.7, '飞出画面了 ↓', { c: 'red', bold: 1, fs: 16 }); },
        info: s => { if (!s.H || s.locked) return ''; const q = s.H[s.n]; return `第 ${s.n} 次：a = ${fmt(q.p[0])}，b = ${fmt(q.p[1])}，E = <b class="${q.c < .01 ? 'ok' : q.c > 5 ? 'no' : ''}">${q.c > 1e6 ? '爆炸' : fmt(q.c, 4)}</b>${s.m === 'a' ? `，λ = ${q.l < .001 ? '&lt; 0.001' : fmt(q.l, 3)}` : ''}`; }
      },
      {
        sec: 'B 怎么下山', title: 'Matlab 十行写完，外加两个坑',
        q: '高斯–牛顿的程序长什么样？常见的错会造成什么症状？',
        body: $`代码对应第 5 步的例子。三个习惯：<ul><li>残差统一写成<b>预测 − 实测</b>，那么更新必须带负号</li><li>雅可比<b>每轮重算</b>，它随 \(t\) 变</li><li>用 <code>\</code> 解方程，不写 <code>inv</code>，更快更准</li></ul>切换三种版本真跑：<ul><li><b>少了负号</b>：往上坡走，点很快跑到相机后面</li><li><b>雅可比不更新</b>：磨磨蹭蹭，而且最后停在 1.78，不是 1.70（它解的是 \(\mathbf J_0^{\top}\mathbf r=0\)）</li></ul>调试第一招：用数值差分 \((r(t+h)-r(t-h))/2h\) 检查手写的雅可比。`,
        bodyS: '程序就是把手算抄成代码，一圈一圈转。绿色标出正在执行的那一行，右边是<b>这一行算出来的数</b>。<br>选"少负号"，看 t 往反方向跑；选"不更新"，看它慢吞吞地走过了头，停不到绿线上。',
        one: '循环：残差 → 雅可比 → 解方程 → 更新 → 判断停。', next: '真正的未知数是相机位姿。对旋转怎么求导？',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'b', label: '版本', opts: [[0, '正确'], [1, '少负号'], [2, 'J 不更新']], val: 0 }],
        draw(g, s, t) { const b = s.b, H = s['h' + b] || (s['h' + b] = run1(0, 9, { bug: b })), ln = [2, 3, 4, 5], q = Math.floor(t * 1.6), k = Math.min(Math.floor(q / 4), H.length - 1), on = H[k].bad ? 6 : ln[q % 4]; s.H = H; s.k = k; const C = ['t = 0;                     % 初值', 'for k = 1:10', '  r = X./(Z+t) - x;        % 残差', b === 2 ? '  J = -X./(Z+0).^2;        % 错：不更新' : '  J = -X./(Z+t).^2;        % 雅可比', b === 1 ? "  d = (J'*J) \\ (J'*r);     % 错：少负号" : "  d = -(J'*J) \\ (J'*r);    % 解方程", '  t = t + d;               % 更新', '  if abs(d) < 1e-6, break, end', 'end']; L.code(g, .1, 7.3, C, { w: 5.95, lh: .5, fs: 14, hi: on }); const n = Math.min(H.length, k + 1), X = g.narrow ? [6.35, 7.45, 9] : [6.55, 7.5, 8.45, 9.4], y0 = 6.95, tf = g.narrow ? 11 : 14; ['k', 't', 'Δ', 'E'].slice(0, X.length).forEach((v, i) => g.text(X[i], y0, v, { bold: 1 })); H.slice(0, n).forEach((h, i) => { const y = y0 - .42 * (i + 1); g.text(X[0], y, String(i), { c: 'mut', fs: 14 }); g.text(X[1], y, fmt(h.t, 4), { fs: tf, c: h.bad ? 'red' : 'ink' }); g.text(X[2], y, h.bad ? '停' : fmt(h.d, 4), { fs: tf, c: h.bad ? 'red' : 'ink' }); if (!h.bad && !g.narrow) g.text(X[3], y, fmt(E1(h.t), 4), { fs: 14 }); }); const p = g.panel(.02, .62, .98, .97, { title: 't 的变化（绿虚线 = 正确答案 1.6996）', x: [-.6, 9.2], y: [-2.4, 2.2] }); p.line(0, 1.6996, 9, 1.6996, { c: 'green', dash: true, w: 2 }); p.line(0, 0, 9, 0, { c: 'line' }); p.path(H.slice(0, n).map((h, i) => [i, h.t]), { c: b ? 'red' : 'blue', w: 3 }); H.slice(0, n).forEach((h, i) => p.dot(i, h.t, { r: 5, c: b ? 'red' : 'blue' })); },
        info: s => { if (!s.H) return ''; const h = s.H[s.k]; return h.bad ? `<span class="no">t = ${fmt(h.t, 3)}：点的深度变成 0 或负数，程序失去意义</span>` : `第 ${s.k} 轮：t = <b>${fmt(h.t, 4)}</b>，离答案 ${fmt(Math.abs(h.t - 1.69955), 4)}`; }
      },
      {
        sec: 'C 结构', title: '相机动一点，像点怎么动',
        q: '位姿有 6 个自由度，像点对它们的导数是什么？',
        g: { q: '相机不平移，只转一点点。照片里近处的点和远处的点，挪动的距离？', o: ['近处挪得多', '远处挪得多', '和远近无关'], a: 2, why: $`旋转对应的三列里没有深度 \(Z\)。所以旋转看不出远近（和第 9 章的纯旋转一致），平移那三列才有 \(1/Z\)。` },
        body: $`旋转矩阵不能随便加一个小矩阵。用第 3 章的指数映射做更新：\(g\leftarrow e^{\hat{\boldsymbol\xi}}g\)，\(\boldsymbol\xi=(\mathbf v,\boldsymbol\omega)\)，结果永远是合法的刚体运动。<br>相机坐标里的点 \((X,Y,Z)\) 变化 \(\mathbf v+\boldsymbol\omega\times\mathbf X\)，再对 \(x=X/Z,\ y=Y/Z\) 用链式法则：\[\frac{\partial(x,y)}{\partial\boldsymbol\xi}=\begin{bmatrix}\frac1Z&0&-\frac xZ&-xy&1+x^2&-y\\0&\frac1Z&-\frac yZ&-1-y^2&xy&x\end{bmatrix}\]前 3 列（平移）含 \(1/Z\)：近的点挪得多。后 3 列（旋转）<b>不含深度</b>。画面里大点是近的（2 m），小点是远的（6 m）。`,
        bodyS: '坐火车看窗外：近处的电线杆飞快往后退，远山几乎不动，这是<b>平移</b>。坐在转椅上转，所有东西<b>一起</b>划过去，不分远近，这是旋转。<br>选一个自由度，箭头就是每个点往哪边挪、挪多少。',
        one: '平移的导数带 1/Z，旋转的导数不带。', next: '几百台相机、几十万个点，方程组大得吓人，怎么解？',
        ex: { q: $`点 \((1,0,2)\)，绕 y 轴转 \(\omega_y=0.1\) 弧度。用雅可比预测 \(x\) 的新值，再和精确值比。`, s: [$`\(x=0.5,\ y=0\)，第 5 列：\(1+x^2=1.25\)`, $`预测：\(0.5+1.25\times0.1=0.625\)`, $`精确：\(\dfrac{\cos0.1+2\sin0.1}{-\sin0.1+2\cos0.1}=\dfrac{1.1947}{1.8902}=0.632\)`], a: '0.625 对 0.632，差 0.007。转角越小越准' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'q', label: '自由度', opts: [[0, '左右 v₁'], [1, '上下 v₂'], [2, '前后 v₃'], [3, '点头 ω₁'], [4, '摇头 ω₂'], [5, '歪头 ω₃']], val: 0 }],
        init(s) { s.P = range(48, i => { const x = -.52 + 1.04 * (i % 8) / 7, y = -.35 + .7 * Math.floor(i / 8) / 5, z = (i % 8 + Math.floor(i / 8)) % 2 ? 6 : 2; return { x: [x, y], z, J: L.jac([x * z, y * z, z]).J }; }); },
        draw(g, s, t) { const q = L.img(g, 5, 3.9, 4.6, 3.3, { hx: .62, title: '照片里每个点的移动', c: 'blue' }), a = [.2, .2, .5, .1, .1, .16][s.q], k = s.locked ? 0 : .5 - .5 * Math.cos(t * 2.4); s.P.forEach(p => { const d = [p.J[0][s.q] * a, p.J[1][s.q] * a], y = add(p.x, d); if (!s.locked) g.arrow(...q(p.x), ...q(y), { c: p.z === 2 ? 'orange' : 'teal', w: p.z === 2 ? 3 : 2 }); q.dot(add(p.x, d, k), { r: p.z === 2 ? 7 : 4, c: p.z === 2 ? 'orange' : 'teal' }); }); const m = z => mean(s.P.filter(p => p.z === z).map(p => Math.hypot(p.J[0][s.q], p.J[1][s.q]))); s.m = [m(2), m(6)]; },
        info: s => s.m && !s.locked ? `平均每单位运动：近点（橙，2 m）挪 <b>${fmt(s.m[0], 3)}</b>，远点（青，6 m）挪 <b>${fmt(s.m[1], 3)}</b><br>${s.q < 3 ? '平移：相差 3 倍，正是 6 / 2' : '旋转：两者几乎一样，和深度无关'}` : ''
      },
      {
        sec: 'C 结构', title: 'Schur 补：先把点消掉',
        q: '3 万个未知数的方程组，怎么几秒内解完？',
        body: $`把未知数排成"先相机、后点"，正规方程是\[\begin{bmatrix}\mathbf U&\mathbf W\\\mathbf W^{\top}&\mathbf V\end{bmatrix}\begin{bmatrix}\boldsymbol\Delta_c\\\boldsymbol\Delta_p\end{bmatrix}=\begin{bmatrix}\mathbf b_c\\\mathbf b_p\end{bmatrix}\]一个残差只牵涉 1 台相机和 1 个点，所以 \(\mathbf U\) 只有 6×6 的对角块，\(\mathbf V\) 只有 <b>3×3</b> 的对角块，求逆非常便宜。先消去点：\[\underbrace{(\mathbf U-\mathbf W\mathbf V^{-1}\mathbf W^{\top})}_{\mathbf S\ (\text{Schur 补})}\boldsymbol\Delta_c=\mathbf b_c-\mathbf W\mathbf V^{-1}\mathbf b_p\]解出相机，再逐点代回。100 台相机、1 万个点：从 30600 阶变成 <b>600 阶</b>。`,
        bodyS: '全班一起安排聚会：每个人的时间都和别人纠缠。可是如果"点"之间<b>互不认识</b>，每个点只跟几台相机打交道，就可以先让每个点说"只要相机定了，我就定了"，然后只需要相机们开会。<br>粉色小方块互不相连，就是这个意思。',
        one: '点与点无关，V 是小块对角，先消掉它。', next: 'S 也很大的时候，连它都不想存，怎么办？',
        ex: { q: $`1 个"相机"未知数 \(c\)，2 个"点" \(p_1,p_2\)：\[\begin{bmatrix}6&2&2\\2&4&0\\2&0&4\end{bmatrix}\begin{bmatrix}c\\p_1\\p_2\end{bmatrix}=\begin{bmatrix}12\\6\\10\end{bmatrix}\]`, s: [$`\(S=6-2\cdot\tfrac14\cdot2-2\cdot\tfrac14\cdot2=4\)`, $`右边：\(12-\tfrac24\cdot6-\tfrac24\cdot10=12-3-5=4\)`, $`\(c=4/4=1\)`, $`代回：\(p_1=(6-2)/4=1\)，\(p_2=(10-2)/4=2\)`], a: $`\(c=1,\ p_1=1,\ p_2=2\)。检验第 1 行：6 + 2 + 4 = 12 ✓` },
        scene: '2d', view: { x: [0, 10], y: [0, 8.2] },
        knobs: [{ type: 'chips', k: 'm', label: '看哪个矩阵', opts: [['h', '完整的 JᵀJ'], ['s', '消掉点之后']], val: 'h' }],
        draw(g, s) { const D = SYS(.01); s.D = D; const N = 6 * D.m + 3 * D.n, S0 = 7, u = S0 / N, X0 = 1.5, Y0 = 7.5, R = (i, j, h, w, c, a) => g.rect(X0 + j * u, Y0 - (i + h) * u, w * u, h * u, { fill: c, fa: a || .8, c: null, r: 0 }); if (s.m === 'h') { g.rect(X0, Y0 - S0, S0, S0, { c: 'ink', w: 2, r: 0, fill: 'panel' }); range(D.m, i => R(6 * i, 6 * i, 6, 6, 'blue')); range(D.n, j => R(6 * D.m + 3 * j, 6 * D.m + 3 * j, 3, 3, 'pink')); D.vis.forEach((r, i) => r.forEach((v, j) => { if (v) { R(6 * i, 6 * D.m + 3 * j, 6, 3, 'green', .55); R(6 * D.m + 3 * j, 6 * i, 3, 6, 'green', .55); } })); const k = 6 * D.m * u; g.text(X0 + k / 2, Y0 - k - .28, 'U 相机', { c: 'blue', bold: 1 }); g.text(X0 + k + (S0 - k) * .62, Y0 - k * .5, 'W', { c: 'green', bold: 1, fs: 20 }); g.text(X0 + k + (S0 - k) * .72, Y0 - k - (S0 - k) * .35, 'V 点', { c: 'pink', bold: 1, fs: 20 }); } else { const z = 5.6 / (6 * D.m), y0 = 7; D.nz.forEach((r, i) => r.forEach((v, j) => { if (v && i % 6 === 0 && j % 6 === 0) g.rect(2.2 + j * z, y0 - (i + 6) * z, 6 * z - .04, 6 * z - .04, { fill: i === j ? 'blue' : 'teal', fa: i === j ? .8 : .45, c: null, r: 3 }); })); g.rect(2.2, y0 - 5.6, 5.6, 5.6, { c: 'ink', w: 2, r: 0 }); g.text(5, y0 + .35, `S：只剩 ${6 * D.m} × ${6 * D.m}`, { bold: 1, c: 'blue', fs: 17 }); g.text(5, y0 - 6, '有颜色 = 这两台相机看到过同一个点', { c: 'mut', fs: 14 }); } },
        info: s => s.D ? `5 台相机、18 个点：完整矩阵 <b>84 × 84</b>，消元后 <b class="ok">30 × 30</b>　计算量大约按阶数的三次方长` : ''
      },
      {
        sec: 'C 结构', title: '幂级数：连 S 都不用求逆',
        q: '城市级重建有上万台相机，S 也太大了，怎么办？',
        body: $`把 \(\mathbf S\) 写成 \(\mathbf U(\mathbf I-\mathbf P)\)，\(\mathbf P=\mathbf U^{-1}\mathbf W\mathbf V^{-1}\mathbf W^{\top}\)。像等比数列 \(\tfrac1{1-q}=1+q+q^2+\cdots\) 一样展开：\[\mathbf S^{-1}=\Big(\sum_{i=0}^{\infty}\mathbf P^{\,i}\Big)\mathbf U^{-1}\]前提是 \(\mathbf P\) 的特征值都小于 1（带阻尼的正规方程满足）。实际只取前若干项，每一项只要做几次"稀疏矩阵 × 向量"，不必存 \(\mathbf S\)，也容易并行。这就是<b>幂级数光束法平差</b>（Power Bundle Adjustment，2023）的主要想法。<br>画面：用上一步的小问题真算，误差随项数下降；阻尼越大，降得越快。`,
        bodyS: '不会除法，只会乘法和加法，能算 1 ÷ 0.75 吗？可以：1 + 0.25 + 0.0625 + … 越加越接近 1.333。<br>矩阵求逆也能这样<b>一项一项加出来</b>。加几项就够用，因为反正下一轮还要重来。',
        one: $`\(\mathbf S^{-1}=\sum\mathbf P^i\,\mathbf U^{-1}\)，取前几项就停。`, next: '零件齐了。把它们拼起来，真跑一次完整的光束法平差。',
        ex: { q: $`用上一步例题：\(U=6\)，\(WV^{-1}W^{\top}=2\)。用幂级数算 \(S^{-1}\)，取 1、2、3、4 项。`, s: [$`\(P=2/6=1/3\)，\(U^{-1}=1/6\)`, '1 项：0.1667', '2 项：0.1667 × (1 + 1/3) = 0.2222', '3 项：0.2407；4 项：0.2469'], a: $`精确值 \(1/S=1/4=0.25\)，每多一项误差变成 1/3` },
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ type: 'chips', k: 'l', label: $`阻尼 \(\lambda\)`, opts: [[.01, '0.01'], [.1, '0.1'], [.5, '0.5']], val: .1 }, { k: 'n', label: '取到第几项', min: 0, max: 40, step: 1, val: 8 }],
        draw(g, s) { const lg = v => Math.log10(Math.max(v, 1e-9)), p = g.panel(.02, .03, .98, .97, { title: '相机更新量的相对误差（对数轴）', x: [-4, 43], y: [-9.3, .9] }); [0, -2, -4, -6, -8].forEach(v => { p.line(0, v, 41, v, { c: 'line' }); p.text(0, v, { 0: '1', '-2': '10⁻²', '-4': '10⁻⁴', '-6': '10⁻⁶', '-8': '10⁻⁸' }[v], { align: 'right', dx: -8, fs: 13, c: 'mut' }); }); [0, 10, 20, 30, 40].forEach(x => p.text(x, -9, String(x), { fs: 12, c: 'mut' })); [.01, .1, .5].forEach(l => { const e = SYS(l).er, on = l === s.l; p.clip(() => p.path(e.map((v, i) => [i, lg(v)]), { c: on ? 'blue' : 'gray', w: on ? 4 : 1.5 })); if (lg(e[40]) > -9) p.text(40, lg(e[40]), 'λ = ' + l, { c: on ? 'blue' : 'mut', bold: on, fs: 13, dy: -14, dx: -20 }); else p.text(31, lg(e[24]), 'λ = ' + l, { c: on ? 'blue' : 'mut', bold: on, fs: 13 }); }); const e = SYS(s.l).er[s.n]; s.e = e; p.line(s.n, lg(e), s.n, -8.6, { c: 'red', dash: true }); p.dot(s.n, lg(e), { r: 7, c: 'red' }); },
        info: s => s.e == null ? '' : `取前 ${s.n + 1} 项：相对误差 <b class="${s.e < .1 ? 'ok' : 'no'}">${s.e > .001 ? fmt(s.e * 100, 2) + '%' : s.e.toExponential(1).replace('e-', ' × 10^−')}</b>`
      },
      {
        sec: 'D 真跑一次', title: '完整的光束法平差',
        why: ['前面每个零件都单独看过了，合在一起才知道效果。', '要亲眼看到：初值差不多就行，剩下的交给优化。', '日常：修图软件里"自动对齐"的背后｜工程里：地图、电影特效、文物数字化都靠它收尾'],
        g: { q: '5% 的观测是配错的点。用普通平方代价做光束法平差，结果会？', o: ['多迭代几轮就能把错配冲淡', '只有配错的那几个点偏了', '相机位姿和别的点也跟着偏了'], a: 2, why: '平方让错得最离谱的那几个点最有发言权，多迭代只会收敛到被带偏的解。换成 Huber，它们的拉力封顶。' },
        q: '几何、最小二乘、李代数、Schur 补，合起来是什么样？',
        body: $`8 台相机绕房子一圈，32 个点，每张图都看得见：未知数 \(6\cdot8+3\cdot32-7=137\)，方程 512 条。初值故意加了明显的误差。每轮做：<ol><li>算所有残差和雅可比（第 8 步）</li><li>（可选）Huber 权重</li><li>累加 \(\mathbf U,\mathbf V,\mathbf W\)，加阻尼</li><li>Schur 补解相机，代回求点</li><li>\(g\leftarrow e^{\hat{\boldsymbol\xi}}g\)，\(\mathbf X\leftarrow\mathbf X+\Delta\)；变好就接受</li></ol>灰色是真实位置，彩色是估计。它仍是<b>局部</b>优化：初值太离谱会掉进错误的谷底，所以要先有八点算法、三角化和 RANSAC。<br>打开下面的“5% 配错”，看平方代价怎么被带偏，再换 Huber 对比。`,
        bodyS: '一开始房子歪歪扭扭，相机东倒西歪。每转一圈，所有相机和所有点<b>一起</b>挪一点，几圈之后严丝合缝，和灰色重合。<br>打开"5% 配错"，看平方代价怎么被带偏；再换 Huber，它又回来了。',
        one: '好初值 + LM + Schur + 鲁棒代价 = 光束法平差。', next: '有些未知数能直接解出来，还要不要让它参与迭代？',
        scene: '3d', cam: { target: [0, 0, .6], r: 9.4, th: -1.0, ph: .55 },
        knobs: [{ type: 'chips', k: 'o', label: '观测', opts: [[0, '全部正确'], [1, '5% 配错']], val: 0 }, { type: 'chips', k: 'h', label: '代价', opts: [[0, '平方'], [1, 'Huber']], val: 0 }, { k: 'it', label: '第几轮（手动时）', min: 0, max: 9, step: 1, val: 0 }, { type: 'chips', k: 'au', label: '播放', opts: [[1, '自动'], [0, '手动']], val: 1 }],
        build(w, s) { w.ground({ size: 11, step: 1 }); const R = s.R = RING(s.o, s.h), o = { d: .45, w: .55, h: .4 }; R.T.forEach(T => w.camera3(T, Object.assign({ c: 'gray' }, o))); R.E.forEach(([i, j]) => w.line([R.X[i], R.X[j]], { c: 'gray', op: .5 })); s.c = R.S[0].T.map(T => w.camera3(T, Object.assign({ c: 'blue' }, o))); s.w = R.E.map(([i, j]) => w.line([R.X[i], R.X[j]], { c: 'pink', r: .02 })); s.p = w.points(R.X, { r: .045, c: 'pink' }); },
        tick(w, s, t) { const R = s.R = RING(s.o, s.h), f = s.locked ? 0 : s.au ? clamp(t * 1.1 - .8, 0, 9) : s.it, a = Math.floor(f), b = Math.min(9, a + 1), u = seg(f - a, 0, 1), key = s.o + '|' + s.h + '|' + f.toFixed(3); s.f = Math.round(f); if (key === s.key) return; s.key = key; const A = R.S[a], B = R.S[b], X = A.X.map((P, i) => lerp(P, B.X[i], u)); s.c.forEach((c, i) => { const M = LA.rt(u < .5 ? LA.R(A.T[i]) : LA.R(B.T[i]), lerp(LA.t(A.T[i]), LA.t(B.T[i]), u)); c.set(M); }); s.p.set(X); R.E.forEach(([i, j], q) => s.w[q].set([X[i], X[j]])); },
        info: s => { if (!s.R || s.f == null || s.locked) return ''; const q = s.R.S[s.f]; return `第 ${s.f} 轮：重投影误差中位数 <b class="${q.med < 1.5 ? 'ok' : 'no'}">${fmt(q.med, 1)}</b> 像素<br>点的误差 <b>${fmt(q.ex * 100, 1)}</b> cm，相机位置误差 <b>${fmt(q.et * 100, 1)}</b> cm（真实尺度对齐后）`; }
      },
      {
        sec: 'E 补充', title: '补充：能一步解出的变量，别让它迭代',
        q: '有些未知数一旦别的定下来，就能一步算出最优值。迭代时还需要带着它们吗？',
        why: ['平差里初值很差时，相机和点一起迭代很容易走进死胡同。', '变量投影是大规模、无初值平差的一个重要工具，也和 Schur 补常被放在一起问。', '日常：调合影站位时，每换一个机位，身高自然排好，不用和机位一起试｜工业现场：拟合传感器衰减曲线，幅值能直接解出，只需搜索衰减率'],
        body: $`代价写成 \(E(\mathbf a,\mathbf b)\)，其中固定 \(\mathbf a\) 时，\(\mathbf b\) 是线性最小二乘，有闭式解 \(\mathbf b^{*}(\mathbf a)\)。<b>变量投影</b>（variable projection）把它代回去，只对 \(\mathbf a\) 迭代：\[\min_{\mathbf a}E\big(\mathbf a,\ \mathbf b^{*}(\mathbf a)\big)\]平差里，固定相机后每个点可以单独求解；在仿射、射影相机模型下这一步是线性的。和 <b>Schur 补</b>的区别：Schur 补是在某一步线性化的方程里消掉点；变量投影是在原来的非线性问题里，每一步都把点重新解到最优。画面用曲线 \(y=c\,e^{-kt}\) 演示：\(c\) 可一步解出，只迭代 \(k\)。`,
        bodyS: '两个旋钮一起拧，一个拧错，另一个跟着补偿，容易越拧越偏。<br>如果其中一个有"自动挡"，每次都能自己跳到最好的位置，你就只需要管<b>另一个</b>。',
        mis: '以为变量投影和 Schur 补是同一件事。两者都能把点从大方程里拿掉，但走出来的迭代路径不同。',
        one: '能闭式解的变量随时解到最优，迭代只在剩下的变量上走。', next: '特征点只用了图像的一小部分。能不能把每个像素都用上？下一章：直接法。',
        note: '演示用两个变量，是为了能画出整张代价图。这里的高斯–牛顿不加阻尼，实际会用 LM。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k0', label: '起点 k', min: .05, max: 2.2, step: .05, val: 1.8 }, { k: 'c0', label: '起点 c', min: .5, max: 6, step: .25, val: 1 }],
        draw(g, s) {
          const T = [0, .5, 1, 2, 3, 4], Y = [4.05, 2.95, 2.25, 1.38, .82, .55], e = k => T.map(t => Math.exp(-k * t)), cOf = k => dot(Y, e(k)) / dot(e(k), e(k)), cost = (c, k) => sum(T.map((t, i) => (Y[i] - c * Math.exp(-k * t)) ** 2)), key = s.k0 + '|' + s.c0;
          if (s.key !== key) {
            s.key = key; const J = [], V = []; let c = s.c0, k = s.k0; J.push([k, c]); for (let i = 0; i < 8; i++) { const E = e(k), r = Y.map((y, j) => y - c * E[j]), A = E.map((v, j) => [-v, c * T[j] * v]), d = LA.lstsq(A, r.map(x => -x)); if (!d) break; c += d[0]; k += d[1]; if (!isFinite(c + k)) break; J.push([k, c]); if (Math.abs(k) > 6 || Math.abs(c) > 40) break; }
            let q = s.k0; V.push([q, s.c0], [q, cOf(q)]); for (let i = 0; i < 8; i++) { const res = x => Y.map((y, j) => y - cOf(x) * Math.exp(-x * T[j])), r = res(q), h = 1e-5, D = res(q + h).map((v, j) => (v - res(q - h)[j]) / (2 * h)); q -= dot(D, r) / dot(D, D); V.push([q, cOf(q)]); }
            s.R = { J, V, jc: cost(J[J.length - 1][1], J[J.length - 1][0]), vc: cost(V[V.length - 1][1], V[V.length - 1][0]), jn: J.length - 1 };
          }
          const R = s.R, p = g.panel(.02, .03, .98, .97, { title: '代价地图：横轴 k，纵轴 c', x: [0, 2.4], y: [0, 6.5], free: true, pad: { l: 34, r: 8, t: 28, b: 30 } });
          L.heat(p, s, 'c', 'a', (k, c) => Math.log(cost(c, k) + .02), { cm: 'blue', n: 56, m: 44 });
          p.axes({ xl: '', yl: '', xt: [0, .5, 1, 1.5, 2], yt: [0, 2, 4, 6] });
          const path = (P, c, dash) => p.clip(() => { p.path(P, { c, w: 2.8, dash }); P.forEach(q => p.dot(...q, { r: 3.5, c })); });
          path(R.J, 'red'); path(R.V, 'green'); p.dot(s.k0, s.c0, { r: 7, c: 'ink' }); p.text(s.k0, s.c0, '起点', { dy: 16, fs: 13 });
          p.text(1.75, 6, '红：k、c 一起迭代', { c: 'red', bold: 1, fs: 13 }); p.text(1.75, 5.45, '绿：c 每步直接解出', { c: 'green', bold: 1, fs: 13 });
        },
        info: s => s.R ? `一起迭代：走了 ${s.R.jn} 步，代价 <b class="${s.R.jc < .05 ? 'ok' : 'no'}">${s.R.jc < 1e4 ? fmt(s.R.jc, 3) : '很大'}</b>${Math.abs(s.R.J[s.R.jn][0]) > 6 || Math.abs(s.R.J[s.R.jn][1]) > 40 ? '（跑飞了）' : ''}<br>变量投影：代价 <b class="${s.R.vc < .05 ? 'ok' : 'no'}">${fmt(s.R.vc, 3)}</b>` : ''
      }
    ],
    quiz: [
      { q: '光束法平差最小化的是什么？', o: ['三维点之间的距离平方和', '重投影误差的平方和', '对极约束的代数残差', '相机移动的总路程'], a: 1, e: '噪声在图像上，误差也在图像上量。这在高斯噪声下等价于极大似然。' },
      { q: '4 台相机、50 个点，真正能确定的未知数有几个？', o: ['174', '167', '200', '150'], a: 1, e: '6·4 + 3·50 − 7 = 24 + 150 − 7 = 167。减去的 7 个是整体平移、旋转、尺度。' },
      { q: '高斯–牛顿和牛顿法的区别是？', o: ['高斯–牛顿丢掉残差的二阶导数项，只用 JᵀJ', '高斯–牛顿不需要任何导数，只靠反复试探步长', '牛顿法处理不了多个未知数，高斯–牛顿可以', '两者只是叫法不同，每一步的算法一样'], a: 0, e: '残差小或接近线性时，丢掉的项很小。好处是只要一阶导数，而且 JᵀJ 半正定。' },
      { q: 'LM 走了一步，代价反而升高了。接下来应该？', o: ['接受这一步，减小 λ', '接受这一步，增大 λ', '退回去，减小 λ', '退回去，增大 λ'], a: 3, e: '升高说明线性近似在这么大的步子上不成立。退回并加大阻尼，步子变小，方向更接近梯度下降。' },
      { q: '为什么先消去三维点，而不是先消去相机？', o: ['点的数量比相机少得多，先消掉更省事', '点不如相机重要，先丢掉也不影响结果', '点和点互不耦合，V 块对角，求逆便宜', '相机那块 U 不可逆，所以先消点'], a: 2, e: '点数通常远多于相机数，而每个点只需一次 3×3 求逆。剩下的方程组只和相机数有关。' },
      { q: '更新旋转时用 e^{ω̂}R，而不是 R + ΔR，原因是？', o: ['计算起来更快更省', '整个过程不用再求导数', '能让代价函数变成凸的', '结果仍是旋转矩阵'], a: 3, e: '两个旋转矩阵相加一般不再正交。指数映射把 3 个数变成旋转，相乘后仍在 SO(3) 里，也没有多余的参数。' }
    ],
    drills: [
      { en: $`Derive the cost function of bundle adjustment from the assumption that the residuals are independent and distributed as \(N(0,\sigma^2)\).`, q: $`由"残差独立，服从 \(N(0,\sigma^2)\)"推导光束法平差的代价函数。`, s: [$`似然：\(\prod_{i,j}\tfrac1{2\pi\sigma^2}\exp\!\big(-\tfrac{\|\mathbf x_i^j-\pi_i(\mathbf X_j)\|^2}{2\sigma^2}\big)\)`, '取负对数：常数 + 每项 ‖·‖² / 2σ² 之和', 'σ 对所有观测相同，不影响最小点的位置，去掉'], a: $`\(\min\sum_{i,j}\theta_{ij}\|\mathbf x_i^j-\pi_i(\mathbf X_j)\|^2\)。若各观测的方差不同，则每项除以各自的 \(\sigma_{ij}^2\)` },
      { en: $`Minimize \(E(t)=\big(\tfrac{2}{2+t}-0.5\big)^2+\big(\tfrac{4}{4+t}-0.75\big)^2\). Perform one Gauss–Newton step starting from \(t=1\) (keep 4 decimal places).`, q: $`最小化 \(E(t)=\big(\tfrac{2}{2+t}-0.5\big)^2+\big(\tfrac{4}{4+t}-0.75\big)^2\)。从 \(t=1\) 做一步高斯–牛顿（保留 4 位小数）。`, s: [$`\(\mathbf r=(0.6667-0.5,\ 0.8-0.75)=(0.1667,\ 0.05)\)`, $`\(\mathbf J=(-2/9,\ -4/25)=(-0.2222,\ -0.16)\)`, $`\(\mathbf J^{\top}\mathbf J=0.0494+0.0256=0.0750\)，\(\mathbf J^{\top}\mathbf r=-0.0370-0.0080=-0.0450\)`, $`\(\Delta=0.0450/0.0750=0.6006\)（用未舍入的数算）`], a: $`\(t=1.6006\)，E 从 0.0303 降到 0.0044` },
      { en: $`Solve the following system using the Schur complement: \[\begin{bmatrix}5&1&2\\1&1&0\\2&0&2\end{bmatrix}\begin{bmatrix}c\\p_1\\p_2\end{bmatrix}=\begin{bmatrix}13\\3\\8\end{bmatrix}\]`, q: $`用 Schur 补解 \[\begin{bmatrix}5&1&2\\1&1&0\\2&0&2\end{bmatrix}\begin{bmatrix}c\\p_1\\p_2\end{bmatrix}=\begin{bmatrix}13\\3\\8\end{bmatrix}\]`, s: [$`\(S=5-1\cdot1\cdot1-2\cdot\tfrac12\cdot2=2\)`, $`右边：\(13-1\cdot3-2\cdot\tfrac12\cdot8=2\)`, $`\(c=1\)，\(p_1=3-1=2\)，\(p_2=(8-2)/2=3\)`], a: $`\(c=1,\ p_1=2,\ p_2=3\)。检验第 1 行：5 + 2 + 6 = 13 ✓` },
      { en: $`Show that the Levenberg–Marquardt update is always a descent direction (\(\lambda>0\), \(\mathbf J^{\top}\mathbf r\ne\mathbf 0\)).`, q: $`证明 LM 的更新方向一定是下降方向（\(\lambda>0\)，\(\mathbf J^{\top}\mathbf r\ne\mathbf 0\)）。`, s: [$`记 \(\mathbf g=\mathbf J^{\top}\mathbf r\)（梯度的一半），\(\mathbf A=\mathbf J^{\top}\mathbf J+\lambda\mathbf I\)`, $`对任意 \(\mathbf v\ne\mathbf 0\)：\(\mathbf v^{\top}\mathbf A\mathbf v=\|\mathbf J\mathbf v\|^2+\lambda\|\mathbf v\|^2>0\)，所以 \(\mathbf A\) 正定，\(\mathbf A^{-1}\) 也正定`, $`\(\boldsymbol\Delta^{\top}\mathbf g=-\mathbf g^{\top}\mathbf A^{-1}\mathbf g<0\)`], a: '更新方向与梯度夹角大于 90°，步子足够小时代价必然下降；LM 正是靠增大 λ 来缩短步子' }
    ],
    summary: [
      { t: '代价', d: '所有照片上重投影误差的平方和', f: 'E=\\sum\\theta_{ij}\\|\\mathbf x_i^j-\\pi_i(\\mathbf X_j)\\|^2' },
      { t: '噪声模型', d: '高斯 ⇒ 平方；有外点 ⇒ Huber，权重封顶', f: 'w=\\min(1,\\delta/|r|)' },
      { t: '高斯–牛顿', d: '线性化残差，解小方程，重复', f: '\\mathbf J^{\\top}\\mathbf J\\boldsymbol\\Delta=-\\mathbf J^{\\top}\\mathbf r' },
      { t: 'LM', d: '变好减小 λ，变坏退回并增大 λ', f: '(\\mathbf J^{\\top}\\mathbf J+\\lambda\\mathbf I)\\boldsymbol\\Delta=-\\mathbf J^{\\top}\\mathbf r' },
      { t: '位姿更新', d: '在李代数上走一步；平移列带 1/Z，旋转列不带', f: 'g\\leftarrow e^{\\hat{\\boldsymbol\\xi}}g' },
      { t: 'Schur 补', d: '先消去互不相关的点；更大时用幂级数', f: '\\mathbf S=\\mathbf U-\\mathbf W\\mathbf V^{-1}\\mathbf W^{\\top}' }
    ],
    read: [
      { b: 'm', s: '第 5 章 5.2.3 节、附录 C', t: '带噪声时的最优位姿和结构，以及非线性优化基础。' },
      { b: 'h', s: '第 18 章 18.1 节、附录 6', t: '光束法平差，以及 LM 和稀疏分块解法。' }
    ]
  });
})();
