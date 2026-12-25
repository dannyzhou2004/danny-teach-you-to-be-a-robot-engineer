RCI.course({
  id: 'in2064', code: 'IN2064', title: '机器学习', en: 'Machine Learning', color: '#b36a00', version: 1,
  intro: '从"让机器自己找规律"和最基本的概率开始，一路推到支持向量机、高斯过程、神经网络、EM 和学习理论。官方目标一句话：懂得算法背后的概率基础，并能针对具体问题选出、描述并推导合适的算法。',
  exam: '笔试 120 分钟（官方描述）：为具体问题选出合适的学习算法，并证明自己理解了概率基础。冬季学期开课，8 ECTS，英文授课',
  source: { name: 'TUMonline 模块描述 IN2064（2026/27 冬季学期查阅）', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=456537' },
  chapters: [
    { title: '机器学习与概率', en: 'Machine Learning and Probability' },
    { title: 'k 近邻', en: 'k-Nearest Neighbours' },
    { title: '参数估计', en: 'Parameter Estimation: MLE, MAP, Bayes' },
    { title: '多元高斯', en: 'Multivariate Gaussian' },
    { title: '线性回归', en: 'Linear Regression' },
    { title: '线性分类', en: 'Linear Classification' },
    { title: '优化与随机搜索', en: 'Optimisation and Stochastic Search' },
    { title: '约束优化与 SVM', en: 'Constrained Optimisation and SVM' },
    { title: '核方法与高斯过程', en: 'Kernels and Gaussian Processes' },
    { title: '神经网络', en: 'Neural Networks and Backpropagation' },
    { title: '聚类与混合模型', en: 'Clustering and Mixture Models' },
    { title: 'EM 算法', en: 'Expectation Maximisation' },
    { title: '降维与表示', en: 'Dimensionality Reduction' },
    { title: '学习理论与综合', en: 'Learning Theory and Wrap-up' }
  ],
  books: {
    bishop: { a: 'Christopher M. Bishop', t: 'Pattern Recognition and Machine Learning', e: 'Springer，2006（课程官网列出）', url: 'https://www.microsoft.com/en-us/research/publication/pattern-recognition-machine-learning/', free: true },
    murphy: { a: 'Kevin P. Murphy', t: 'Machine Learning: A Probabilistic Perspective', e: 'MIT Press，2012（课程官网列出）', url: 'https://probml.github.io/pml-book/book0.html' },
    pml1: { a: 'Kevin P. Murphy', t: 'Probabilistic Machine Learning: An Introduction', e: 'MIT Press，2022', url: 'https://probml.github.io/pml-book/book1.html', free: true },
    uml: { a: 'Shai Shalev-Shwartz, Shai Ben-David', t: 'Understanding Machine Learning: From Theory to Algorithms', e: 'Cambridge University Press，2014', url: 'https://www.cambridge.org/universitypress/subjects/computer-science/pattern-recognition-and-machine-learning/understanding-machine-learning-theory-algorithms' }
  },
  syllabus: [
    { off: 'Wahrscheinlichkeitstheorie / probability theory', zh: '概率论', ch: [1, 3, 4] },
    { off: 'kNN', zh: 'k 近邻', ch: [2] },
    { off: 'k-means', zh: 'k 均值聚类', ch: [11] },
    { off: 'lineare Methoden / linear regression and classification', zh: '线性方法：线性回归与线性分类', ch: [5, 6] },
    { off: 'Bayes-Regel', zh: '贝叶斯公式', ch: [1, 3, 6] },
    { off: 'MLE-Schätzer', zh: '最大似然估计', ch: [3, 4, 5] },
    { off: 'MAP-Schätzer', zh: '最大后验估计', ch: [3, 5] },
    { off: 'Erwartungs-Maximierung / expectation maximisation', zh: '期望最大化（EM）', ch: [12] },
    { off: 'nichtlineare neuronale Netze und Fehlerpropagierung / neural network', zh: '非线性神经网络与误差反向传播', ch: [10] },
    { off: 'Mixturmodelle', zh: '混合模型', ch: [11, 12] },
    { off: 'Stützvektormaschinen / SVM', zh: '支持向量机', ch: [8, 9] },
    { off: 'stochastische Suche', zh: '随机搜索', ch: [7] },
    { off: 'unüberwachtes Lernen / unsupervised learning', zh: '无监督学习', ch: [11, 12, 13] },
    { off: 'multi-variate gaussian', zh: '多元高斯分布', ch: [4] },
    { off: 'kernels', zh: '核方法', ch: [9] },
    { off: 'constrained optimisation', zh: '约束优化', ch: [8] },
    { off: 'GP', zh: '高斯过程', ch: [9] },
    { off: 'learning theory', zh: '学习理论', ch: [14] }
  ],
  beyond: '第 7 章的梯度下降、牛顿法和 Adam 没有单独列在官方条目里，但逻辑回归和神经网络的训练离不开它们，所以和"随机搜索"放在同一章。评价指标（准确率、召回率）、自编码器和 t-SNE 是为了让"选算法"和"无监督学习"讲得完整。决策树、隐私、公平性没有出现在官方模块描述里，这里不设章；当学期课堂讲不讲，以老师发布的课程页为准。'
});

/* ============ 本课多章共用的函数：真训练、真计算 ============ */
(function () {
  const { dot, sub, add, mul, solve, range, sum, T: tr, I, sigmoid, rng, mvn } = LA, L = {};
  L.CC = ['blue', 'red', 'green', 'orange', 'purple', 'teal'];
  /* ---- 画图 ---- */
  L.dots = (g, X, y, o = {}) => X.forEach((x, i) => g.dot(x[0], x[1], { r: o.r || 5, c: y ? (o.cols || L.CC)[y[i]] : o.c || 'blue', a: o.a, ring: o.ring === undefined ? 'white' : o.ring, w: 1.2 }));
  /* 带坐标轴的小图：u = [u0,v0,u1,v1] */
  L.P = (g, u, o = {}) => { const p = g.panel(...u, { title: o.title, x: o.x, y: o.y, free: o.free, pad: Object.assign({ l: o.yt ? 40 : 16, r: 16, b: o.xt || o.xl ? 28 : 14, t: o.title ? 34 : 14 }, o.pad) }); if (o.axes !== false) p.axes({ at: o.at || [o.x[0], o.y[0]], xt: o.xt, yt: o.yt, xl: o.xl, yl: o.yl, xn: o.xn, yn: o.yn, fmt: o.fmt }); return p; };
  /* 函数网格：V[0] 是最上面一行；取格子中心 */
  L.grid = (f, x, y, n = 56, m) => { m = m || Math.max(2, Math.round(n * (y[1] - y[0]) / (x[1] - x[0]))); const xs = range(n, i => x[0] + (i + .5) / n * (x[1] - x[0])), ys = range(m, j => y[1] - (j + .5) / m * (y[1] - y[0])); return { x, y, n, m, xs, ys, V: ys.map(v => xs.map(u => f(u, v))) }; };
  const lazy = f => { let c; return k => (c || (c = f()))(k); };
  /* 等高线：线段算一次就存在 G 上，之后每帧只描线 */
  const segs = (G, lv) => { const M = G._s || (G._s = {}); if (M[lv]) return M[lv]; const { xs, ys, V } = G, S = []; for (let j = 0; j < G.m - 1; j++) for (let i = 0; i < G.n - 1; i++) { const a = V[j][i] - lv, b = V[j][i + 1] - lv, d = V[j + 1][i + 1] - lv, e = V[j + 1][i] - lv, k0 = (a < 0) + (b < 0) + (d < 0) + (e < 0); if (k0 === 0 || k0 === 4) continue; const P = [], it = (p, q, x1, y1, x2, y2) => { if ((p < 0) !== (q < 0)) { const k = p / (p - q); P.push(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); } }; it(a, b, xs[i], ys[j], xs[i + 1], ys[j]); it(b, d, xs[i + 1], ys[j], xs[i + 1], ys[j + 1]); it(d, e, xs[i + 1], ys[j + 1], xs[i], ys[j + 1]); it(e, a, xs[i], ys[j + 1], xs[i], ys[j]); for (let k = 0; k + 3 < P.length; k += 4) S.push([P[k], P[k + 1], P[k + 2], P[k + 3]]); } return M[lv] = S; };
  L.contour = (g, G, levels, o = {}) => { const c = g.ctx, X = g.X, Y = g.Y; c.globalAlpha = o.a == null ? 1 : o.a; c.lineWidth = o.w || 2; c.setLineDash(o.dash === true ? [6, 5] : o.dash || []); c.strokeStyle = g.col(o.c || 'ink'); c.lineCap = 'round'; (Array.isArray(levels) ? levels : [levels]).forEach(lv => { c.beginPath(); segs(G, lv).forEach(q => { c.moveTo(X(q[0]), Y(q[1])); c.lineTo(X(q[2]), Y(q[3])); }); c.stroke(); }); c.globalAlpha = 1; c.setLineDash([]); };
  /* 热力图：同一个 G 第二次画时存成小画布，以后每帧只贴一次图。key 区分配色 */
  L.heat = (g, G, o = {}, key = '') => { const id = (g.dark ? 'd' : 'l') + key + '|' + o.lo + '|' + o.hi, H = G._h || (G._h = {}), q = Object.assign({ x: G.x, y: G.y }, o); if (!H[id]) { H[id] = 1; return g.heat(G.V, q); } if (H[id] === 1) { const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = G.n; cv.height = G.m; let lo = o.lo, hi = o.hi; if (lo == null) lo = Math.min(...G.V.flat()); if (hi == null) hi = Math.max(...G.V.flat()); G.V.forEach((r, j) => r.forEach((v, i) => { c.fillStyle = o.cm(LA.clamp((v - lo) / ((hi - lo) || 1), 0, 1)); c.fillRect(i, j, 1, 1); })); H[id] = cv; } const c = g.ctx; c.save(); c.globalAlpha = o.a == null ? 1 : o.a; c.imageSmoothingEnabled = false; c.drawImage(H[id], g.X(q.x[0]), g.Y(q.y[1]), (q.x[1] - q.x[0]) * g.ux, (q.y[1] - q.y[0]) * g.uy); c.restore(); };
  /* 参数没变就不重算：L.memo(s, 名字, 参数数组, 计算函数) */
  L.memo = (s, n, key, f) => { const k = JSON.stringify(key), M = s._m || (s._m = {}); if (!M[n] || M[n].k !== k) M[n] = { k, v: f() }; return M[n].v; };
  /* 概率底色：0 = 蓝，1 = 红 */
  L.pcm = (g, k0 = .42) => { const C = range(41, i => { const k = i / 40 * 2 - 1; return k < 0 ? g.mix('bg', 'blue', -k * k0) : g.mix('bg', 'red', k * k0); }); return k => C[Math.round(k * 40)]; };
  L.phe = (g, G, o = {}) => L.heat(g, G, Object.assign({ lo: 0, hi: 1, cm: lazy(() => L.pcm(g, o.k)) }, o), 'p' + o.k);
  L.ccm = (g, K, k0 = .3) => { const C = range(K, i => g.mix('bg', L.CC[i], k0)); return k => C[Math.round(k * (K - 1))]; };
  L.che = (g, G, K, o = {}) => L.heat(g, G, Object.assign({ lo: 0, hi: K - 1, cm: lazy(() => L.ccm(g, K, o.k)) }, o), 'c' + K + o.k);
  /* 单色底：从背景色到 c，预先算好 65 档，每帧画热力图时用 */
  L.pal = (g, c, k0 = .55, p = .5, k1 = 0) => { const C = range(65, i => g.mix("bg", c, k1 + (i / 64) ** p * (k0 - k1))); return k => C[Math.round(k * 64)]; };
  L.hp = (g, G, c, k0 = .55, p = .5, k1 = 0, o = {}) => L.heat(g, G, Object.assign({ cm: lazy(() => L.pal(g, c, k0, p, k1)) }, o), [c, k0, p, k1].join());
  /* 直线 w·x + b = c 在矩形内的两端 */
  L.lineIn = (w, b, x, y) => { const P = []; if (Math.abs(w[1]) > 1e-9) x.forEach(u => { const v = -(b + w[0] * u) / w[1]; if (v >= y[0] - 1e-9 && v <= y[1] + 1e-9) P.push([u, v]); }); if (Math.abs(w[0]) > 1e-9) y.forEach(v => { const u = -(b + w[1] * v) / w[0]; if (u > x[0] && u < x[1]) P.push([u, v]); }); if (P.length < 2) return null; P.sort((a, c) => a[0] - c[0] || a[1] - c[1]); return [P[0], P[P.length - 1]]; };
  L.hline = (g, w, b, o = {}) => { const q = L.lineIn(w, b, o.x || g.vx, o.y || g.vy); if (q) g.line(...q[0], ...q[1], Object.assign({ w: 3 }, o)); return q; };
  /* 单步 / 自动播放：s.i 是当前步，s.auto 为真时每 dt 秒走一格 */
  L.play = (s, t, dt, max) => { if (s.i == null) s.i = 0; if (s.auto == null) s.auto = true; if (s.tl == null || t < s.tl) s.tl = t; if (s.auto && s.i < max && t - s.tl > dt) { s.i++; s.tl = t; } s.i = LA.clamp(s.i, 0, max); s.max = max; return s.i; };
  L.btns = (a = '走一步') => [{ type: 'button', label: a, on(s) { s.auto = false; s.i = (s.i || 0) + 1; } }, { type: 'button', label: '自动播放', on(s) { s.auto = true; if (s.i >= s.max) s.i = 0; } }, { type: 'button', label: '回到开头', on(s) { s.auto = false; s.i = 0; } }];
  /* ---- 数据 ---- */
  L.blobs = (seed, spec) => { const r = rng(seed), X = [], y = []; spec.forEach(([m, S, n], k) => { for (let i = 0; i < n; i++) { X.push(r.mvn(m, S)); y.push(k); } }); return { X, y }; };
  L.moons = (seed, n, s = .18) => { const r = rng(seed), X = [], y = []; for (let i = 0; i < n; i++) { const a = Math.PI * r(), k = i % 2; X.push(k ? [1 - Math.cos(a) + r.n(0, s), .5 - Math.sin(a) + r.n(0, s)] : [Math.cos(a) + r.n(0, s), Math.sin(a) + r.n(0, s)]); y.push(k); } return { X, y }; };
  L.ring = (seed, n, r0 = .9, r1 = 2.2, s = .22) => { const r = rng(seed), X = [], y = []; for (let i = 0; i < n; i++) { const k = i % 2, a = 2 * Math.PI * r(), q = (k ? r1 : r0 * Math.sqrt(r())) + r.n(0, k ? s : .05); X.push([q * Math.cos(a), q * Math.sin(a)]); y.push(k); } return { X, y }; };
  /* ---- 算法 ---- */
  L.d2 = (a, b) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0);
  L.nn = (X, q, k) => X.map((x, i) => [L.d2(x, q), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map(z => z[1]);
  L.knn = (X, y, q, k, K = 2) => { const c = Array(K).fill(0), id = L.nn(X, q, k); id.forEach(i => c[y[i]]++); const m = Math.max(...c); for (const i of id) if (c[y[i]] === m) return y[i]; };
  L.ridge = (F, y, lam = 0) => { const A = mul(tr(F), F).map((r, i) => r.map((v, j) => v + (i === j ? lam : 0))); return solve(A, mul(tr(F), y)); };
  L.poly = (x, M) => range(M + 1, j => x ** j);
  /* 逻辑回归：梯度下降，返回每步的 [w..., b] 和损失 */
  L.logreg = (X, y, o = {}) => { const D = X[0].length, N = X.length, H = []; let w = (o.w0 || Array(D + 1).fill(0)).slice(); const E = w => { let e = 0; X.forEach((x, n) => { const a = dot(x, w.slice(0, D)) + w[D]; e += Math.log(1 + Math.exp(-Math.abs(a))) + (a > 0 ? (1 - y[n]) * a : -y[n] * a); }); return e / N + (o.lam || 0) / 2 * dot(w.slice(0, D), w.slice(0, D)); }; for (let i = 0; i <= (o.it || 200); i++) { H.push({ w: w.slice(), E: E(w) }); const G = Array(D + 1).fill(0); X.forEach((x, n) => { let a = w[D]; for (let d = 0; d < D; d++) a += w[d] * x[d]; const r = (sigmoid(a) - y[n]) / N; for (let d = 0; d < D; d++) G[d] += r * x[d]; G[D] += r; }); w = w.map((v, d) => v - (o.lr || .5) * (G[d] + (d < D ? (o.lam || 0) * v : 0))); } return H; };
  /* SVM 对偶：SMO（最大违反对）。y ∈ {−1,+1}，返回 a、b、支持向量、f(x) */
  L.svm = (X, y, C = 1e3, K = dot, o = {}) => { const N = X.length, Q = X.map(a => X.map(b => K(a, b))), a = Array(N).fill(0), G = Array(N).fill(-1), H = []; let b = 0; for (let it = 0; it < (o.it || 4000); it++) { let i = -1, j = -1, m = -1e18, M = 1e18; for (let t = 0; t < N; t++) { const v = -y[t] * G[t]; if ((y[t] > 0 && a[t] < C - 1e-12) || (y[t] < 0 && a[t] > 1e-12)) { if (v > m) { m = v; i = t; } } if ((y[t] < 0 && a[t] < C - 1e-12) || (y[t] > 0 && a[t] > 1e-12)) { if (v < M) { M = v; j = t; } } } b = (m + M) / 2; if (o.hist) H.push({ a: a.slice(), b, i, j }); if (i < 0 || j < 0 || m - M < (o.tol || 1e-5)) break; const eta = Math.max(1e-9, Q[i][i] + Q[j][j] - 2 * Q[i][j]); let d = (m - M) / eta; d = Math.min(d, y[i] > 0 ? C - a[i] : a[i], y[j] > 0 ? a[j] : C - a[j]); a[i] += y[i] * d; a[j] -= y[j] * d; for (let t = 0; t < N; t++) G[t] += y[t] * d * (Q[t][i] - Q[t][j]); } const sv = range(N).filter(i => a[i] > 1e-6), f = x => sv.reduce((s, i) => s + a[i] * y[i] * K(X[i], x), 0) + b; return { a, b, sv, f, hist: H, w: K === dot ? X[0].map((_, d) => sv.reduce((s, i) => s + a[i] * y[i] * X[i][d], 0)) : null }; };
  L.rbf = (l, sf = 1) => (a, b) => sf * sf * Math.exp(-(Array.isArray(a) ? L.d2(a, b) : (a - b) ** 2) / (2 * l * l));
  /* 高斯过程回归：Cholesky */
  L.gp = (X, y, k, sn) => { const N = X.length; if (!N) return { mu: () => 0, v: x => k(x, x), lml: 0 }; const K = X.map((a, i) => X.map((b, j) => k(a, b) + (i === j ? sn * sn + 1e-8 : 0))), Lc = LA.chol(K), fs = b => { const z = []; for (let i = 0; i < N; i++) { let s = b[i]; for (let j = 0; j < i; j++) s -= Lc[i][j] * z[j]; z.push(s / Lc[i][i]); } return z; }, al = solve(K, y), z = fs(y); return { al, K, mu: x => X.reduce((s, xi, i) => s + al[i] * k(xi, x), 0), v: x => { const q = fs(X.map(xi => k(xi, x))); return Math.max(0, k(x, x) - dot(q, q)); }, lml: -.5 * dot(z, z) - sum(range(N, i => Math.log(Lc[i][i]))) - N / 2 * Math.log(2 * Math.PI), fit: -.5 * dot(z, z), cx: -sum(range(N, i => Math.log(Lc[i][i]))) }; };
  /* k-means：给初始中心，返回每个半步的状态 */
  L.assign = (X, M) => X.map(x => { let b = 0, bd = 1e18; M.forEach((m, k) => { const d = L.d2(x, m); if (d < bd - 1e-12) { bd = d; b = k; } }); return b; });
  L.J = (X, M, z) => sum(X.map((x, n) => L.d2(x, M[z[n]])));
  L.kmeans = (X, M0, it = 30) => { let M = M0.map(m => m.slice()), z = null; const H = [{ M, z: null, J: null, ph: 'init' }]; for (let i = 0; i < it; i++) { const z2 = L.assign(X, M), same = z && z2.every((v, n) => v === z[n]); z = z2; H.push({ M, z, J: L.J(X, M, z), ph: 'assign' }); if (same) break; M = M.map((m, k) => { const S = X.filter((_, n) => z[n] === k); return S.length ? m.map((_, d) => LA.mean(S.map(x => x[d]))) : m; }); H.push({ M, z, J: L.J(X, M, z), ph: 'update' }); } return H; };
  L.kpp = (X, K, r) => { const M = [X[r.int(X.length)]]; while (M.length < K) { const d = X.map(x => Math.min(...M.map(m => L.d2(x, m)))); let u = r() * sum(d), i = 0; while (i < X.length - 1 && (u -= d[i]) > 0) i++; M.push(X[i]); } return M; };
  /* 高斯混合：E、M 两步。par = {pi, mu, S} */
  L.estep = (X, p) => { let ll = 0; const g = X.map(x => { const q = p.pi.map((w, k) => w * mvn(x, p.mu[k], p.S[k])), s = sum(q); ll += Math.log(s + 1e-300); return q.map(v => v / (s + 1e-300)); }); return { g, ll }; };
  L.mstep = (X, g, reg = 1e-3) => { const N = X.length, K = g[0].length, D = X[0].length, Nk = range(K, k => sum(g.map(r => r[k])) + 1e-12), mu = range(K, k => range(D, d => sum(X.map((x, n) => g[n][k] * x[d])) / Nk[k])), S = range(K, k => range(D, a => range(D, b => sum(X.map((x, n) => g[n][k] * (x[a] - mu[k][a]) * (x[b] - mu[k][b]))) / Nk[k] + (a === b ? reg : 0)))); return { pi: Nk.map(v => v / N), mu, S, Nk }; };
  L.em = (X, p0, it = 30) => { let p = p0; const H = []; for (let i = 0; i < it; i++) { const e = L.estep(X, p); H.push({ p, g: e.g, ll: e.ll }); p = L.mstep(X, e.g); } return H; };
  /* 二维快速 EM：只返回最后一轮，用于批量比较（和 L.em 结果相同） */
  L.em2 = (X, p0, it = 100, reg = 1e-3) => { const N = X.length, K = p0.pi.length; let pi = p0.pi.slice(), mu = p0.mu.map(m => m.slice()), S = p0.S.map(s => [s[0][0], s[0][1], s[1][1]]), g = [], ll = 0; for (let t = 0; t < it; t++) { const Q = S.map((s, k) => { const d = s[0] * s[2] - s[1] * s[1]; return [s[2] / d, -s[1] / d, s[0] / d, pi[k] / (2 * Math.PI * Math.sqrt(d))]; }); ll = 0; g = X.map(x => { let s = 0; const r = Q.map((q, k) => { const a = x[0] - mu[k][0], b = x[1] - mu[k][1], v = q[3] * Math.exp(-.5 * (q[0] * a * a + 2 * q[1] * a * b + q[2] * b * b)); s += v; return v; }); s += 1e-300; ll += Math.log(s); return r.map(v => v / s); }); if (t === it - 1) break; for (let k = 0; k < K; k++) { let n = 1e-12, a = 0, b = 0, c = 0, d = 0, e = 0; for (let i = 0; i < N; i++) { const w = g[i][k]; n += w; a += w * X[i][0]; b += w * X[i][1]; } a /= n; b /= n; for (let i = 0; i < N; i++) { const w = g[i][k], u = X[i][0] - a, v = X[i][1] - b; c += w * u * u; d += w * u * v; e += w * v * v; } pi[k] = n / N; mu[k] = [a, b]; S[k] = [c / n + reg, d / n, e / n + reg]; } } return { p: { pi, mu, S: S.map(s => [[s[0], s[1]], [s[1], s[2]]]) }, g, ll }; };
  /* 多层感知机。act: tanh|relu|sig，out: sig|lin。W[l] 形状 (下一层, 本层) */
  const AC = { tanh: [Math.tanh, (z, a) => 1 - a * a], relu: [z => Math.max(0, z), z => z > 0 ? 1 : 0], sig: [sigmoid, (z, a) => a * (1 - a)], lin: [z => z, () => 1] }; L.AC = AC;
  L.net = (sz, o = {}) => { const r = rng(o.seed || 1), act = o.act || 'tanh'; return { sz, act, out: o.out || 'sig', W: sz.slice(1).map((m, l) => range(m, () => range(sz[l], () => r.n(0, (o.std != null ? o.std : Math.sqrt((act === 'relu' ? 2 : 1) / sz[l])))))), b: sz.slice(1).map(m => range(m, () => o.b0 ? r.n(0, o.b0) : 0)) }; };
  L.fwd = (n, x) => { const A = [x], Z = []; n.W.forEach((W, l) => { const f = AC[l === n.W.length - 1 ? n.out : n.act][0], z = W.map((w, i) => { let s = n.b[l][i]; for (let j = 0; j < w.length; j++) s += w[j] * A[l][j]; return s; }); Z.push(z); A.push(z.map(f)); }); return { A, Z, y: A[A.length - 1] }; };
  L.grad = (n, X, Y, lam = 0, mask) => { const gW = n.W.map(W => W.map(w => w.map(() => 0))), gb = n.b.map(b => b.map(() => 0)); let E = 0; const N = X.length, LL = n.W.length; X.forEach((x, k) => { const f = L.fwd(n, x), t = Array.isArray(Y[k]) ? Y[k] : [Y[k]]; let d = f.y.map((v, i) => v - t[i]); f.y.forEach((v, i) => { E += n.out === 'sig' ? -(t[i] * Math.log(v + 1e-12) + (1 - t[i]) * Math.log(1 - v + 1e-12)) : .5 * (v - t[i]) ** 2; }); for (let l = LL - 1; l >= 0; l--) { for (let i = 0; i < d.length; i++) { gb[l][i] += d[i] / N; const row = gW[l][i], a = f.A[l]; for (let j = 0; j < a.length; j++) row[j] += d[i] * a[j] / N; } if (l) { const df = AC[n.act][1]; d = f.A[l].map((a, j) => { let s = 0; for (let i = 0; i < d.length; i++) s += n.W[l][i][j] * d[i]; return s * df(f.Z[l - 1][j], a); }); } } }); if (lam) n.W.forEach((W, l) => W.forEach((w, i) => w.forEach((v, j) => { gW[l][i][j] += lam * v; }))); void mask; return { W: gW, b: gb, E: E / N }; };
  const cl = n => Object.assign({}, n, { W: n.W.map(W => W.map(w => w.slice())), b: n.b.map(b => b.slice()) }); L.cl = cl;
  /* 训练（Adam 或普通梯度下降），按 snap 列表存快照 */
  L.train = (n0, X, Y, o = {}) => { const n = cl(n0), H = [], m = [], v = [], it = o.it || 500, every = o.every || 10; const all = f => { n.W.forEach((W, l) => W.forEach((w, i) => w.forEach((_, j) => f(w, j, l, i, 0)))); n.b.forEach((b, l) => b.forEach((_, i) => f(b, i, l, i, 1))); }; for (let k = 0; k <= it; k++) { const g = L.grad(n, X, Y, o.lam || 0); if (k % every === 0) H.push({ it: k, net: cl(n), E: g.E }); if (k === it) break; let q = 0; all((p, j, l, i, isB) => { const G = isB ? g.b[l][i] : g.W[l][i][j]; if (o.gd) p[j] -= (o.lr || .5) * G; else { m[q] = .9 * (m[q] || 0) + .1 * G; v[q] = .999 * (v[q] || 0) + .001 * G * G; p[j] -= (o.lr || .02) * (m[q] / (1 - .9 ** (k + 1))) / (Math.sqrt(v[q] / (1 - .999 ** (k + 1))) + 1e-8); } q++; }); } return H; };
  /* ---- 分布 ---- */
  L.lgam = z => { const c = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (z < .5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - L.lgam(1 - z); z -= 1; let x = .99999999999980993; c.forEach((v, i) => { x += v / (z + i + 1); }); const t = z + 7.5; return .5 * Math.log(2 * Math.PI) + (z + .5) * Math.log(t) - t + Math.log(x); };
  L.beta = (t, a, b) => t <= 0 || t >= 1 ? (t <= 0 ? (a < 1 ? Infinity : a === 1 ? b : 0) : (b < 1 ? Infinity : b === 1 ? a : 0)) : Math.exp((a - 1) * Math.log(t) + (b - 1) * Math.log(1 - t) + L.lgam(a + b) - L.lgam(a) - L.lgam(b));
  L.binom = (n, k) => Math.exp(L.lgam(n + 1) - L.lgam(k + 1) - L.lgam(n - k + 1));
  L.erf = x => { const t = 1 / (1 + .5 * Math.abs(x)), r = 1 - t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? r : -r; };
  L.cdf = (x, m = 0, s = 1) => .5 * (1 + L.erf((x - m) / (s * Math.SQRT2)));
  window.LIB_in2064 = L; void sub; void add; void I;
})();
