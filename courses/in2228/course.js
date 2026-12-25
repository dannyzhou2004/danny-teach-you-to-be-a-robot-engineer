RCI.course({
  id: 'in2228', code: 'IN2228', title: '计算机视觉 II：三维视觉（多视图几何）', en: 'Computer Vision II: Multiple View Geometry (3D Computer Vision)', color: '#0f8f6b', version: 1,
  intro: '给你几张照片，要算出两件事：相机当时在哪里，照片里的东西在三维空间长什么样。从矩阵的秩讲起，走到对极几何、八点算法、光束法平差和视觉 SLAM，最后是稠密重建、工程里的整套系统和学习方法。',
  exam: '笔试两小时，夏季学期，8 ECTS，英文授课。2026 夏季学期第 9 讲的考试说明：不许带小抄和计算器；不公布旧题，没有模拟考；考小推导和证明、算法的理解和应用、判断说法对错；不考写代码；要看练习题。没有写哪几章不考。（2025 夏季学期曾说明讲义第 9、10 章不考，那是 2025 年的说法。）以当年公告为准',
  source: { name: 'TUMonline 模块描述 IN2228；章节和练习题目对照 TUM 计算机视觉组课程页 3D Computer Vision（2026 夏季学期）', url: 'https://cvg.cit.tum.de/teaching/ss2026/3dcv' },
  books: {
    m: { a: 'Y. Ma, S. Soatto, J. Košecká, S. S. Sastry', t: 'An Invitation to 3-D Vision', e: 'Springer，2004', url: 'https://link.springer.com/book/10.1007/978-0-387-21779-6' },
    h: { a: 'R. Hartley, A. Zisserman', t: 'Multiple View Geometry in Computer Vision', e: '第 2 版，Cambridge University Press', url: 'https://www.robots.ox.ac.uk/~vgg/hzbook/' },
    z: { a: 'R. Szeliski', t: 'Computer Vision: Algorithms and Applications', e: '第 2 版，Springer，2022', url: 'https://szeliski.org/Book/', free: true }
  },
  chapters: [
    { title: '从两张照片到三维', en: 'From Photos to 3D: Vector Spaces, Rank, Kernel' },
    { title: 'SVD、最小二乘与矩阵群', en: 'Eigenvalues, SVD, Least Squares, Matrix Groups' },
    { title: '运动的场景', en: 'Representing a Moving Scene' },
    { title: '透视投影', en: 'Perspective Projection' },
    { title: '相机标定', en: 'Camera Calibration' },
    { title: '对应点估计', en: 'Estimating Point Correspondence' },
    { title: '对极几何', en: 'Epipolar Geometry' },
    { title: '八点算法', en: 'The Eight-Point Algorithm' },
    { title: '三角化与特殊情形', en: 'Triangulation, Homography, Degenerate Cases' },
    { title: '多视图与秩约束', en: 'Multiview Matrices and Rank Constraints' },
    { title: '光束法平差与非线性优化', en: 'Bundle Adjustment and Nonlinear Optimization' },
    { title: '直接法视觉 SLAM', en: 'Direct Approaches to Visual SLAM' },
    { title: '稠密几何与变分法', en: 'Dense Geometry and Variational Reconstruction' },
    { title: '新进展与全课综合', en: 'Recent Developments and Wrap-up' },
    { title: '实践中的三维视觉', en: '3D Computer Vision in Practice' },
    { title: '学习、动态场景与事件相机', en: 'Recent Developments II: Learning, Dynamic Scenes, Event Cameras' }
  ],
  syllabus: [
    { off: 'review of the main concepts of linear algebra: matrix rank', zh: '线性代数复习：向量空间、秩、核与像', ch: [1] },
    { off: 'linear algebra: SVD', zh: '线性代数复习：特征值、SVD、伪逆、最小二乘', ch: [2] },
    { off: 'linear algebra: various matrix groups', zh: '矩阵群 GL / SL / O / SO / E / SE', ch: [2, 3] },
    { off: 'camera motion', zh: '相机运动、刚体运动、李代数', ch: [3] },
    { off: 'perspective projection', zh: '透视投影', ch: [4] },
    { off: 'camera calibration', zh: '相机标定', ch: [5, 9] },
    { off: 'epipolar geometry', zh: '对极几何', ch: [7] },
    { off: 'the epipolar constraint', zh: '对极约束', ch: [7] },
    { off: 'the 8-point algorithm', zh: '八点算法', ch: [8, 9] },
    { off: 'multiview matrices', zh: '多视图矩阵', ch: [10] },
    { off: 'rank constraints', zh: '秩约束', ch: [10] },
    { off: 'bundle adjustment', zh: '光束法平差', ch: [11] },
    { off: 'reconstruction of dense geometry', zh: '稠密几何重建', ch: [13] },
    { off: 'implemented in Matlab', zh: 'Matlab 实现', ch: [8, 11, 14] },
    { off: 'Chapter 01: Mathematical Background - Linear Algebra', zh: '讲义第 1 章：数学基础——线性代数', ch: [1, 2] },
    { off: 'Chapter 02: Representing a Moving Scene', zh: '讲义第 2 章：运动场景的表示', ch: [3] },
    { off: 'Chapter 03: Perspective Projection', zh: '讲义第 3 章：透视投影（含标定）', ch: [4, 5] },
    { off: 'Chapter 04: Estimating Point Correspondence', zh: '讲义第 4 章：对应点估计', ch: [6] },
    { off: 'Chapter 05: Reconstruction from Two Views - Linear Algorithms', zh: '讲义第 5 章：两视图重建的线性算法', ch: [7, 8, 9] },
    { off: 'Chapter 06: Bundle Adjustment & Nonlinear Optimization', zh: '讲义第 6 章：光束法平差与非线性优化', ch: [11] },
    { off: 'Chapter 07: Direct Methods for Visual SLAM', zh: '讲义第 7 章：直接法视觉 SLAM', ch: [12] },
    { off: 'Chapter 08: 3D Computer Vision in Practice', zh: '讲义第 8 章：实践中的三维视觉', ch: [13, 15] },
    { off: 'Chapter 09: Recent Developments in 3D Computer Vision', zh: '讲义第 9 章：三维视觉的新进展', ch: [14, 16] },
    { off: 'Exercise 1: Groups, Vector Spaces, Inner Products, SVD', zh: '练习 1：群、向量空间、内积、SVD', ch: [1, 2] },
    { off: 'Exercise 2: Representing a Moving Scene', zh: '练习 2：运动场景的表示', ch: [3] },
    { off: 'Exercise 3: Perspective Projection', zh: '练习 3：透视投影', ch: [4, 5] },
    { off: 'Exercise 4: Estimating Point Correspondence', zh: '练习 4：对应点估计', ch: [6] },
    { off: 'Exercise 5: Reconstruction from Two Views - Linear Algorithms', zh: '练习 5：两视图重建的线性算法', ch: [7, 8, 9] },
    { off: 'Exercise 6: Reconstruction from Multiple Views', zh: '练习 6：多视图重建', ch: [10] },
    { off: 'Exercise 7: Bundle Adjustment & Nonlinear Optimization', zh: '练习 7：光束法平差与非线性优化', ch: [11] },
    { off: 'Exercise 8: Photometric Optimization', zh: '练习 8：光度优化', ch: [12] }
  ],
  beyond: '相机标定的棋盘平面法、RANSAC、符号距离融合没有单独列在官方条目里：前两者是标定和对应点估计在实际里绕不开的一步，后者是稠密重建最常用的融合方式，所以各占一两步。2026 版讲义不再单独设"多视图重建"和"变分多视图重建"两章，但模块描述仍写着多视图矩阵、秩约束和稠密几何，练习 6 也还在考，所以第 10、13 章保留。第 14、16 章的学习方法只作概览。'
});

/* ===== 本课共用函数。约定：相机坐标 x 右、y 下、z 朝前；g=(R,T) 把世界（或第 1 个相机）坐标变到相机坐标；
   画 3D 相机时用的是它的逆（相机到世界）。颜色：相机1 blue，相机2 orange，相机3 purple，世界点 pink，对极量 green，误差 red。 ===== */
window.LIB_in2228 = (function () {
  const L = {}, { mul, add, sub, scale, dot, cross, unit, norm, svd, det, inv, invT, pt, rt, hat, I, T: tr, range, rng, clamp } = LA;
  L.look = (C, X, up = [0, 0, 1]) => { const z = unit(sub(X, C)), x = unit(cross(scale(up, -1), z)), y = cross(z, x); return rt(tr([x, y, z]), C); };
  L.proj = (Tcw, X) => { const p = pt(invT(Tcw), X); return [p[0] / p[2], p[1] / p[2], p[2]]; };
  L.on = (Tcw, x, d) => pt(Tcw, [x[0] * d, x[1] * d, d]);
  L.h = p => [p[0], p[1], 1];
  L.dh = p => [p[0] / p[2], p[1] / p[2]];
  /* 相机 i 到相机 j 的相对运动 g：X_j = R X_i + T */
  L.rel = (Ti, Tj) => mul(invT(Tj), Ti);
  L.house = (c = [0, 0, 0], s = 1, a = 0) => { const P = [[-1, -.8, 0], [1, -.8, 0], [1, .8, 0], [-1, .8, 0], [-1, -.8, 1.1], [1, -.8, 1.1], [1, .8, 1.1], [-1, .8, 1.1], [-1, 0, 1.8], [1, 0, 1.8]].map(p => add(c, scale(mul(LA.rotz(a), p), s))), E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7], [4, 8], [7, 8], [5, 9], [6, 9], [8, 9]]; return { P, E }; };
  L.cloud = (n, seed, c, s) => { const r = rng(seed); return range(n, () => c.map((v, i) => v + (r() - .5) * 2 * s[i])); };
  L.kron = (a, b) => a.flatMap(x => b.map(y => x * y));
  /* 列堆叠还原：9 维向量 → 3×3（按列） */
  L.unstack = v => [[v[0], v[3], v[6]], [v[1], v[4], v[7]], [v[2], v[5], v[8]]];
  L.stack = E => [0, 1, 2].flatMap(j => [E[0][j], E[1][j], E[2][j]]);
  L.chi = (x1, x2) => x1.map((p, i) => L.kron(L.h(p), L.h(x2[i])));
  L.nrmT = X => { const m = [0, 1].map(k => LA.mean(X.map(p => p[k]))), d = LA.mean(X.map(p => Math.hypot(p[0] - m[0], p[1] - m[1]))) || 1, s = Math.SQRT2 / d; return [[s, 0, -s * m[0]], [0, s, -s * m[1]], [0, 0, 1]]; };
  L.eight = (x1, x2, o = {}) => { let N1 = I(3), N2 = I(3), a = x1, b = x2; if (o.norm) { N1 = L.nrmT(x1); N2 = L.nrmT(x2); a = x1.map(p => L.dh(mul(N1, L.h(p)))); b = x2.map(p => L.dh(mul(N2, L.h(p)))); } const chi = L.chi(a, b), A = chi.length < 9 ? chi.concat(LA.zeros(9 - chi.length, 9)) : chi, s = svd(A), raw = L.unstack(s.V.map(r => r[8])), e = svd(raw), D = o.F || o.norm ? [e.S[0], e.S[1], 0] : [1, 1, 0]; let E = mul(e.U, LA.diag(D), tr(e.V)); if (o.norm) { E = mul(tr(N2), E, N1); if (!o.F) { const q = svd(E); E = mul(q.U, LA.diag([1, 1, 0]), tr(q.V)); } } return { E, raw, chi, S: s.S, sv: e.S }; };
  L.Rz90 = s => [[0, -s, 0], [s, 0, 0], [0, 0, 1]];
  L.decompE = E => { let { U, V } = svd(E); if (det(U) < 0) U = scale(U, -1); if (det(V) < 0) V = scale(V, -1); const out = []; [1, -1].forEach(s => { const R = mul(U, tr(L.Rz90(s)), tr(V)), t = U.map(r => r[2]); [1, -1].forEach(k => out.push({ R, T: scale(t, k) })); }); return out; };
  /* 两视图深度：λ2 x2 = λ1 R x1 + T 的最小二乘解 */
  L.depth = (x1, x2, R, T) => { const a = mul(R, L.h(x1)), b = L.h(x2), A = a.map((v, i) => [v, -b[i]]), l = LA.lstsq(A, scale(T, -1)); return l; };
  L.tri = (x1, x2, R, T) => { const [l1, l2] = L.depth(x1, x2, R, T); return { l1, l2, X: scale(L.h(x1), l1) }; };
  /* 线性三角化：多个相机矩阵 P（3×4）和像点 */
  L.triN = (Ps, xs) => { const A = []; Ps.forEach((P, i) => { A.push(add(scale(P[2], xs[i][0]), P[0], -1), add(scale(P[2], xs[i][1]), P[1], -1)); }); const v = LA.nullvec(A); return v.slice(0, 3).map(x => x / v[3]); };
  L.best = (E, x1, x2) => { const c = L.decompE(E).map(s => { let n = 0; x1.forEach((p, i) => { const [a, b] = L.depth(p, x2[i], s.R, s.T); if (a > 0 && b > 0) n++; }); return Object.assign(s, { n }); }); return c.sort((a, b) => b.n - a.n)[0]; };
  L.rotErr = (A, B) => LA.deg(norm(LA.logSO3(mul(tr(A), B))));
  L.dirErr = (a, b) => LA.deg(Math.acos(clamp(dot(unit(a), unit(b)), -1, 1)));
  /* 单应 DLT */
  L.homog = (a, b) => { const A = []; a.forEach((p, i) => { const [x, y] = p, [u, v] = b[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, -u], [0, 0, 0, x, y, 1, -v * x, -v * y, -v]); }); const h = LA.nullvec(A); return [h.slice(0, 3), h.slice(3, 6), h.slice(6, 9)].map(r => r.map(x => x / (h[8] || 1))); };
  /* 直线 l=(a,b,c) 与矩形 |x|<=X,|y|<=Y 的两个交点 */
  L.clip = (l, X, Y) => { const [a, b, c] = l, P = []; if (Math.abs(b) > 1e-12) [-X, X].forEach(x => { const y = -(a * x + c) / b; if (Math.abs(y) <= Y * 1.0000001) P.push([x, y]); }); if (Math.abs(a) > 1e-12) [-Y, Y].forEach(y => { const x = -(b * y + c) / a; if (Math.abs(x) <= X * 1.0000001) P.push([x, y]); }); if (P.length < 2) return null; let best = [P[0], P[1]], d = 0; P.forEach(p => P.forEach(q => { const e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e > d) { d = e; best = [p, q]; } })); return d < 1e-9 ? null : best; };
  /* 2D 画布上的一张"照片"：中心 (cx,cy)，半宽 W、半高 H（画布单位），hx = 图像坐标半宽；图像坐标 y 向下 */
  L.img = (g, cx, cy, W, H, o = {}) => { const s = W / (o.hx || 1), hy = H / s; g.rect(cx - W, cy - H, 2 * W, 2 * H, { fill: 'panel', c: o.c || 'ink', w: 2, r: 6 }); if (o.title) g.text(cx - W, cy + H, o.title, { align: 'left', bold: 1, c: o.c || 'ink', dy: -13, fs: 14 }); const q = p => [cx + p[0] * s, cy - p[1] * s]; q.s = s; q.hx = o.hx || 1; q.hy = hy; q.in = p => Math.abs(p[0]) <= q.hx && Math.abs(p[1]) <= hy; q.inv = P => [(P[0] - cx) / s, (cy - P[1]) / s]; q.dot = (p, k = {}) => { if (q.in(p)) g.dot(...q(p), k); }; q.seg = (a, b, k = {}) => { if (q.in(a) && q.in(b)) g.line(...q(a), ...q(b), k); }; q.line = (l, k = {}) => { const c = L.clip(l, q.hx, hy); if (c) g.line(...q(c[0]), ...q(c[1]), k); return c; }; q.min = [cx - W, cy - H]; q.max = [cx + W, cy + H]; return q; };
  /* 代码面板：左上角 (x,y)，lines = [[代码, 注释]]，hi = 高亮行号 */
  L.code = (g, x, y, lines, o = {}) => { const lh = o.lh || .42, w = o.w || 6; g.rect(x, y - lines.length * lh - .24, w, lines.length * lh + .3, { fill: 'panel', c: 'line', w: 1.5, r: 10 }); lines.forEach((l, i) => { const yy = y - .15 - (i + .5) * lh, on = o.hi && (Array.isArray(o.hi) ? o.hi.includes(i) : o.hi === i); if (on) g.rect(x + .06, yy - lh / 2, w - .12, lh, { fill: 'green', fa: .18, c: null, r: 5 }); g.text(x + .18, yy, l, { align: 'left', mono: 1, fs: o.fs || 13, bg: false, bold: on, c: /^\s*%/.test(l) ? 'mut' : 'ink', max: (w - .3) * g.ux }); }); };
  /* 光滑的合成纹理（可重复），返回 I(x,y)，值大约在 0..1 */
  L.tex2 = (seed, n = 14, R = 1.4) => { const r = rng(seed), B = range(n, () => [(r() - .5) * 2 * R, (r() - .5) * 2 * R, .16 + r() * .22, r() > .5 ? 1 : -1]); return (x, y) => .5 + .42 * Math.tanh(B.reduce((s, [a, b, w, k]) => s + k * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * w * w)), 0)); };
  /* 重投影残差的雅可比：X=[x,y,z] 是相机坐标里的点，左乘更新 g ← exp(ξ)g，ξ=(v,ω)。返回 {A: 2×3 对点（相机坐标）, J: 2×6 对 ξ} */
  L.jac = ([x, y, z]) => { const i = 1 / z, u = x * i, v = y * i; return { A: [[i, 0, -u * i], [0, i, -v * i]], J: [[i, 0, -u * i, -u * v, 1 + u * u, -v], [0, i, -v * i, -1 - v * v, u * v, u]] }; };
  /* 单张图的位姿优化（高斯–牛顿）：世界点 X[]、像点 x[]、初值 g（世界到相机）→ {g, hist} */
  L.gnPose = (X, x, g, o = {}) => { const hist = []; for (let k = 0; k <= (o.iters || 8); k++) { const H = LA.zeros(6, 6), b = Array(6).fill(0); let c = 0; X.forEach((P, n) => { const p = pt(g, P), e = [p[0] / p[2] - x[n][0], p[1] / p[2] - x[n][1]], { J } = L.jac(p), q = Math.hypot(...e), w = o.huber && q > o.huber ? o.huber / q : 1; c += w * q * q; for (let a = 0; a < 6; a++) { b[a] += w * (J[0][a] * e[0] + J[1][a] * e[1]); for (let d = 0; d < 6; d++) H[a][d] += w * (J[0][a] * J[0][d] + J[1][a] * J[1][d]); } }); hist.push(c); if (k === (o.iters || 8)) break; const s = LA.solve(H, b.map(v => -v)); g = mul(LA.expSE3(s.slice(0, 3), s.slice(3)), g); } return { g, hist }; };
  /* 光束法平差（LM + Schur 补）：G[] 世界到相机，X[] 点，obs[] = {i 相机, j 点, x}；前 fix 台相机固定 → {G, X, hist} */
  L.ba = (G, X, obs, o = {}) => {
    const fix = o.fix == null ? 1 : o.fix, m = G.length, N = 6 * (m - fix), hu = o.huber, by = X.map(() => []); obs.forEach(q => by[q.j].push(q)); let lam = o.lam == null ? 1e-3 : o.lam;
    const res = (g, P, x) => { const p = pt(g, P); return [p[0] / p[2] - x[0], p[1] / p[2] - x[1], p]; }, cost = (G, X) => { let c = 0; obs.forEach(({ i, j, x }) => { const e = res(G[i], X[j], x), q = Math.hypot(e[0], e[1]); c += hu && q > hu ? 2 * hu * q - hu * hu : q * q; }); return c; }; let c = cost(G, X); const hist = [c], st = o.keep ? [{ G, X }] : null;
    for (let it = 0; it < (o.iters || 10); it++) {
      const S = LA.zeros(N, N), rh = Array(N).fill(0), B = by.map((Q, j) => { const V = LA.zeros(3, 3), gp = [0, 0, 0], W = []; Q.forEach(({ i, x }) => { const [e0, e1, p] = res(G[i], X[j], x), { A, J } = L.jac(p), R = LA.R(G[i]), P = mul(A, R), q = Math.hypot(e0, e1), w = hu && q > hu ? hu / q : 1, e = [e0, e1], M = LA.zeros(6, 3), a = 6 * (i - fix); for (let k = 0; k < 2; k++) for (let r = 0; r < 3; r++) { gp[r] += w * P[k][r] * e[k]; for (let t = 0; t < 3; t++) V[r][t] += w * P[k][r] * P[k][t]; } if (i >= fix) { for (let k = 0; k < 2; k++) for (let r = 0; r < 6; r++) { rh[a + r] -= w * J[k][r] * e[k]; for (let t = 0; t < 6; t++) S[a + r][a + t] += w * J[k][r] * J[k][t]; for (let t = 0; t < 3; t++) M[r][t] += w * J[k][r] * P[k][t]; } W.push([a, M]); } }); return { V, gp, W }; });
      for (let k = 0; k < N; k++) S[k][k] *= 1 + lam; B.forEach(b => { for (let k = 0; k < 3; k++) b.V[k][k] = b.V[k][k] * (1 + lam) + 1e-12; b.Vi = inv(b.V); b.W.forEach(([a, M]) => { const Y = mul(M, b.Vi), y = mul(Y, b.gp); for (let r = 0; r < 6; r++) rh[a + r] += y[r]; b.W.forEach(([d, Q]) => { for (let r = 0; r < 6; r++) for (let t = 0; t < 6; t++) S[a + r][d + t] -= Y[r][0] * Q[t][0] + Y[r][1] * Q[t][1] + Y[r][2] * Q[t][2]; }); }); });
      const dc = N ? LA.solve(S, rh) : []; if (!dc) { lam *= 10; hist.push(c); continue; } const G2 = G.map((g, i) => i < fix ? g : mul(LA.expSE3(dc.slice(6 * (i - fix), 6 * (i - fix) + 3), dc.slice(6 * (i - fix) + 3, 6 * (i - fix) + 6)), g)), X2 = X.map((P, j) => { const b = B[j]; if (!by[j].length) return P; const v = b.gp.map(x => -x); b.W.forEach(([a, M]) => { for (let t = 0; t < 3; t++) for (let r = 0; r < 6; r++) v[t] -= M[r][t] * dc[a + r]; }); return add(P, mul(b.Vi, v)); }), c2 = cost(G2, X2); if (c2 < c) { G = G2; X = X2; c = c2; lam /= 10; } else lam *= 10; hist.push(c); if (st) st.push({ G, X });
    } return { G, X, hist, st };
  };
  /* 带缓存的热力图：key 不变时每帧只贴一张小图。用法 L.heat(g, s, 名字, key, f, o)；f 是 (x,y)->值、矩阵（第 0 行在最上）、或 o.lazy 时返回矩阵的函数；o 同 g.heat（x y n m cm lo hi a） */
  const RAMP = { heat: ['#fff7e6', '#fbd38d', '#f0803c', '#b3263f'], blue: ['#eef4ff', '#9dbdf7', '#3f78e8', '#123c9c'], div: ['#1f5fe0', '#a9c3f5', '#fffaf2', '#f3a7b0', '#d92d43'], gray: ['#1d1b19', '#ffffff'], green: ['#effaf4', '#9fe0c2', '#2fae7d', '#0b5d41'] }, LUT = {};
  const lut = cm => typeof cm === 'function' ? range(256, i => cm(i / 255)) : LUT[cm] || (LUT[cm] = range(256, i => { const A = RAMP[cm], u = i / 255 * (A.length - 1), k = Math.min(A.length - 2, Math.floor(u)); return G2.mixHex(A[k], A[k + 1], u - k); }));
  L.heat = (g, s, id, key, f, o = {}) => {
    const C = s._hc || (s._hc = {}), bx = o.x || g.vx, by = o.y || g.vy, k = key + '|' + g.dark; let c = C[id];
    if (!c || c.key !== k) {
      if (o.lazy) f = f(); const mat = Array.isArray(f), nx = mat ? f[0].length : o.n || 48, ny = mat ? f.length : o.m || Math.max(2, Math.round(nx * (by[1] - by[0]) * g.uy / ((bx[1] - bx[0]) * g.ux))), V = mat ? f : range(ny, j => range(nx, i => f(bx[0] + (i + .5) / nx * (bx[1] - bx[0]), by[1] - (j + .5) / ny * (by[1] - by[0]))));
      let lo = o.lo, hi = o.hi; if (lo == null || hi == null) { let a = Infinity, b = -Infinity; V.forEach(r => r.forEach(v => { if (isFinite(v)) { if (v < a) a = v; if (v > b) b = v; } })); if (lo == null) lo = a; if (hi == null) hi = b; }
      const cv = c && c.nx === nx && c.ny === ny ? c.cv : document.createElement('canvas'), x = cv.getContext('2d'), T = lut(o.cm || 'heat'), d = 255 / ((hi - lo) || 1); cv.width = nx; cv.height = ny; let last = -1;
      V.forEach((r, j) => r.forEach((v, i) => { if (!isFinite(v)) return; const q = Math.round(clamp((v - lo) * d, 0, 255)); if (q !== last) x.fillStyle = T[last = q]; x.fillRect(i, j, 1, 1); }));
      c = C[id] = { key: k, cv, nx, ny, lo, hi };
    }
    const x = g.ctx, X = Math.floor(g.X(bx[0])), Y = Math.floor(g.Y(by[1])); x.save(); x.imageSmoothingEnabled = false; x.globalAlpha = o.a == null ? 1 : o.a; x.drawImage(c.cv, X, Y, Math.ceil(g.X(bx[1])) - X, Math.ceil(g.Y(by[0])) - Y); x.restore(); return c;
  };
  return L;
})();
