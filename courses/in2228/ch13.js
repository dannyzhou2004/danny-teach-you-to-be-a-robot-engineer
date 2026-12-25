/* IN2228 第 13 章：视差、代价体、窗口与平滑、变分法与欧拉–拉格朗日、TV 去噪、凸提升、稠密双目、剪影与体积重建、TSDF 融合、提取表面 */
(function () {
  const $ = String.raw, L = LIB_in2228, { add, sub, scale, norm, fmt, clamp, range, lerp, mean } = LA, ZERO = [0, 0, 0];

  /* ===== 合成双目：W×H 像素，整数视差，按 z-buffer 渲染右图（近的挡住远的），加一点噪声 ===== */
  const W = 56, H = 36, ND = 12, TH = .035;
  const ST = (() => { const r = LA.rng(5), rnd = range(H, () => range(W + 14, () => r())), sm = range(H, y => range(W, x => { let s = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const v = (rnd[y + j] || [])[x + i]; if (v != null) { const w = i || j ? .5 : 2; s += w * v; n += w; } } return s / n; })), d = range(H, y => range(W, x => { if (x >= 13 && x < 27 && y >= 8 && y < 24) return 8; if (x >= 31 && x < 33 && y >= 11) return 9; if ((x - 44) ** 2 + (y - 21) ** 2 < 60) return 6; return x < 20 ? 2 : x < 40 ? 3 : 4; })), blank = (x, y) => y > 2 && y < 9 && x > 30 && x < 50 && d[y][x] < 5, A = range(H, y => range(W, x => clamp((blank(x, y) ? .55 : .1 + 1.6 * (sm[y][x] - .25)) + r.n(0, TH), 0, 1))), B = range(H, () => Array(W).fill(null)), zb = range(H, () => Array(W).fill(-1)); d.forEach((row, y) => row.forEach((v, x) => { const q = x - v; if (q >= 0 && v > zb[y][q]) { zb[y][q] = v; B[y][q] = clamp(A[y][x] + r.n(0, TH), 0, 1); } })); B.forEach(row => row.forEach((v, x) => { if (v == null) row[x] = r(); })); const vis = d.map((row, y) => row.map((v, x) => x - v >= 0 && zb[y][x - v] === v)); return { d, A, B, blank, vis }; })();
  /* 代价体 C[y][x][k]，窗口半径 r（盒式平均） */
  const COST = (() => { const C = {}; return r => { if (C[r]) return C[r]; const raw = range(ND, k => range(H, y => range(W, x => x - k < 0 ? .12 : Math.min(.12, (ST.A[y][x] - ST.B[y][x - k]) ** 2)))), box = M => { if (!r) return M; const I = LA.zeros(H + 1, W + 1); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) I[y + 1][x + 1] = M[y][x] + I[y][x + 1] + I[y + 1][x] - I[y][x]; return range(H, y => range(W, x => { const a = Math.max(0, y - r), b = Math.min(H, y + r + 1), c = Math.max(0, x - r), e = Math.min(W, x + r + 1); return (I[b][e] - I[a][e] - I[b][c] + I[a][c]) / ((b - a) * (e - c)); })); }, V = raw.map(box); return C[r] = range(H, y => range(W, x => range(ND, k => V[k][y][x]))); }; })();
  const amin = a => { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; };
  const bad = (D, f) => { let n = 0, m = 0; D.forEach((r, y) => r.forEach((v, x) => { if (!ST.vis[y][x] || f && !f(x, y)) return; m++; if (Math.abs(v - ST.d[y][x]) > 1) n++; })); return n / m; }, POLE = (x, y) => x >= 31 && x < 33 && y >= 11;
  const WTA = (() => { const C = {}; return r => C[r] || (C[r] = (D => ({ D, e: bad(D) }))(COST(r).map(row => row.map(amin)))); })();
  /* 一条扫描线的全局最优（动态规划）：Σ C(x,d) + λ Σ|d(x+1)−d(x)| */
  const DP = (c, lam) => { const n = c.length, V = [c[0].slice()], P = []; for (let x = 1; x < n; x++) { const v = [], p = []; for (let k = 0; k < ND; k++) { let b = Infinity, bi = 0; for (let j = 0; j < ND; j++) { const e = V[x - 1][j] + lam * Math.abs(k - j); if (e < b) { b = e; bi = j; } } v.push(b + c[x][k]); p.push(bi); } V.push(v); P.push(p); } const u = Array(n); u[n - 1] = amin(V[n - 1]); for (let x = n - 1; x > 0; x--) u[x - 1] = P[x - 1][u[x]]; return { u, E: V[n - 1][u[n - 1]] }; };
  const EN = (c, u, lam) => { let e = 0; u.forEach((k, x) => { e += c[x][k] + (x ? lam * Math.abs(k - u[x - 1]) : 0); }); return e; };
  /* 局部下降：每次只动一个像素、挪一格，直到动不了 */
  const LOCAL = (c, lam, u0) => { const u = u0.slice(), hist = [u.slice()]; for (let it = 0; it < 80; it++) { let ch = 0; u.forEach((k, x) => { const f = v => c[x][v] + (x ? lam * Math.abs(v - u[x - 1]) : 0) + (x < u.length - 1 ? lam * Math.abs(v - u[x + 1]) : 0); let b = k; [k - 1, k + 1].forEach(v => { if (v >= 0 && v < ND && f(v) < f(b) - 1e-12) b = v; }); if (b !== k) { u[x] = b; ch++; } }); hist.push(u.slice()); if (!ch) break; } return { u, hist, E: EN(c, u, lam) }; };
  /* 全变差 ROF：min ½Σ(u−f)² + λ Σ|∇u|，Chambolle–Pock 原始–对偶；it 次；返回 u（可给初值） */
  const tv = (f, lam, it = 80, S = null) => { const h = f.length, w = f[0].length, u = S ? S.u : f.map(r => r.slice()), b = u.map(r => r.slice()), p = S ? S.p : f.map(r => r.map(() => 0)), q = S ? S.q : f.map(r => r.map(() => 0)), t = .35, s = .35; for (let k = 0; k < it; k++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = p[y][x] + s * (x < w - 1 ? b[y][x + 1] - b[y][x] : 0), c = q[y][x] + s * (y < h - 1 ? b[y + 1][x] - b[y][x] : 0); const m = Math.max(1, Math.hypot(a, c) / (lam || 1e-9)); p[y][x] = a / m; q[y][x] = c / m; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dv = p[y][x] - (x ? p[y][x - 1] : 0) + q[y][x] - (y ? q[y - 1][x] : 0), v = (u[y][x] + t * dv + t * f[y][x]) / (1 + t); b[y][x] = 2 * v - u[y][x]; u[y][x] = v; } } return { u, p, q }; };
  /* 二次正则：min ½Σ(u−f)² + ½λ Σ|∇u|²，Gauss–Seidel */
  const quad = (f, lam, it = 80) => { const h = f.length, w = f[0].length, u = f.map(r => r.slice()); for (let k = 0; k < it; k++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; if (x) { s += u[y][x - 1]; n++; } if (x < w - 1) { s += u[y][x + 1]; n++; } if (y) { s += u[y - 1][x]; n++; } if (y < h - 1) { s += u[y + 1][x]; n++; } u[y][x] = (f[y][x] + lam * s) / (1 + lam * n); } return u; };
  /* 提升后的凸问题：φ(x,y,k)=1 表示 视差 ≥ k。min Σ c(x,k)·[φ_k−φ_{k+1}] + λ Σ|∇φ|，φ∈[0,1]，φ 随 k 递减。原始–对偶 */
  const LIFT = (r, lam, it = 150) => { const c = Float64Array.from(COST(r).flat(2)), n = W * H, K = ND - 1, P = new Float64Array(n * K).fill(.5), B = P.slice(), px = new Float64Array(n * K), py = new Float64Array(n * K), pk = new Float64Array(n * ND), t = .3, s = .28; for (let q = 0; q < it; q++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; for (let k = 0; k < K; k++) { const j = i * K + k, b = B[j]; let a = px[j] + s * (x < W - 1 ? B[j + K] - b : 0), d = py[j] + s * (y < H - 1 ? B[j + W * K] - b : 0); const m = Math.max(1, Math.sqrt(a * a + d * d) / lam); px[j] = a / m; py[j] = d / m; } for (let k = 0; k < ND; k++) { const hi = k ? B[i * K + k - 1] : 1, lo = k < K ? B[i * K + k] : 0, j = i * ND + k; pk[j] = Math.max(-c[j], pk[j] + s * (lo - hi)); } } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; for (let k = 0; k < K; k++) { const j = i * K + k, dv = px[j] - (x ? px[j - K] : 0) + py[j] - (y ? py[j - W * K] : 0) + pk[i * ND + k + 1] - pk[i * ND + k], z = P[j] + t * dv, v = z < 0 ? 0 : z > 1 ? 1 : z; B[j] = 2 * v - P[j]; P[j] = v; } } } return range(H, y => range(W, x => { let k = 0; const i = (y * W + x) * K; while (k < K && P[i + k] > .5) k++; return k; })); };
  /* ===== 二维体积融合：真实物体是一块带凹口的形状，深度相机绕着它拍 ===== */
  const SDF = (x, y) => { const a = Math.hypot(x, y) - 1.5, dx = Math.max(-.45 - x, x - .45), dy = .35 - y, b = Math.max(dx, dy); return Math.max(a, -b); };
  const CAMS = n => range(n, i => { const a = Math.PI / 2 + 2 * Math.PI * (i < 12 ? i * 5 / 12 : (i - 12) * 5 / 12 + 1 / 24); return [3.3 * Math.cos(a), 3.3 * Math.sin(a), a + Math.PI]; });
  const TR = .3, NV = 60, HB = 2.1;
  /* 一次深度扫描：61 条光线，球面步进求真实交点，再加噪声 */
  const SCAN = (c, r) => range(61, i => { const a = c[2] + (i - 30) / 30 * .5; let t = 0; for (let k = 0; k < 90; k++) { const d = SDF(c[0] + t * Math.cos(a), c[1] + t * Math.sin(a)); t += d; if (d < 1e-4 || t > 6) break; } return t > 6 ? Infinity : t + r.n(0, .06); });
  const FUSE = (() => { const C = {}; return n => { if (C[n]) return C[n]; const r = LA.rng(3), F = range(NV, () => Array(NV).fill(1)), Q = range(NV, () => Array(NV).fill(0)), cs = CAMS(n), S = cs.map(c => SCAN(c, r)); cs.forEach((c, k) => { for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) { const x = -HB + 2 * HB * (i + .5) / NV - c[0], y = -HB + 2 * HB * (j + .5) / NV - c[1]; let a = Math.atan2(y, x) - c[2]; a = Math.atan2(Math.sin(a), Math.cos(a)); const q = Math.round(a / .5 * 30 + 30); if (q < 0 || q > 60) continue; const d = S[k][q] - Math.hypot(x, y); if (d < -TR) continue; const v = clamp(d / TR, -1, 1); F[j][i] = (F[j][i] * Q[j][i] + v) / (Q[j][i] + 1); Q[j][i]++; } }); return C[n] = { F, Q, cs, S }; }; })();
  /* 等值线 0（marching squares）；Q：只在看过的格子里画 */
  const ISO = (F, Q) => { const R = [], P = (i, j) => [-HB + 2 * HB * (i + .5) / NV, -HB + 2 * HB * (j + .5) / NV]; for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NV - 1; i++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; if (Q && c.some(([a, b]) => !Q[b][a])) continue; const v = c.map(([a, b]) => F[b][a]), e = []; for (let k = 0; k < 4; k++) { const a = v[k], b = v[(k + 1) % 4]; if (a > 0 !== b > 0) e.push(LA.lerp(P(...c[k]), P(...c[(k + 1) % 4]), a / (a - b))); } for (let k = 0; k + 1 < e.length; k += 2) R.push([e[k], e[k + 1]]); } return R; };
  const ISOT = (() => { let R; return () => R || (R = ISO(range(NV, j => range(NV, i => SDF(-HB + 2 * HB * (i + .5) / NV, -HB + 2 * HB * (j + .5) / NV))))); })();
  const LF = (() => { const C = {}; return lam => C[lam] || (C[lam] = (D => ({ D, e: bad(D) }))(LIFT(0, lam, 120))); })();
  const PCT = v => fmt(100 * v, v < .1 ? 1 : 0) + '%';
  /* 把一张 H×W 的矩阵画在 (cx,cy) 为中心、半宽 w 的框里；返回 像素→画布 */
  const map = (g, s, id, key, cx, cy, w, M, o) => { const h = w * H / W; if (o.title) g.text(cx - w, cy + h, o.title, { align: 'left', bold: 1, dy: -13, fs: 14, c: o.tc || 'ink' }); L.heat(g, s, id, key, M, Object.assign({ x: [cx - w, cx + w], y: [cy - h, cy + h] }, o)); g.rect(cx - w, cy - h, 2 * w, 2 * h, { c: o.tc || 'ink', w: 2, r: 0 }); return (x, y) => [cx - w + 2 * w * (x + .5) / W, cy + h - 2 * h * (y + .5) / H]; };
  const DISP = { cm: 'blue', lo: 0, hi: 9 }, ERR = D => range(H, y => range(W, x => !ST.vis[y][x] ? .5 : Math.abs(D[y][x] - ST.d[y][x]) > 1 ? 1 : 0)), errcm = g => k => k > .75 ? g.mix('red', 'red', 1) : k > .25 ? g.mix('gray', 'panel', .35) : g.mix('green', 'panel', .14);
  /* 去噪用的图 */
  const DEN = (() => { const r = LA.rng(11), nx = 44, ny = 30, c = range(ny, y => range(nx, x => (x >= 6 && x < 20 && y >= 6 && y < 20) ? .85 : ((x - 31) ** 2 + (y - 17) ** 2 < 64) ? .15 : .5)), f = c.map(R => R.map(v => v + r.n(0, .13))), C = {}; return (m, lam) => { const k = m + lam; if (C[k]) return C[k]; const u = m === 'n' ? f : m === 't' ? tv(f, lam, 60).u : quad(f, lam, 60); return C[k] = { u, c, f, e: Math.sqrt(mean(u.flatMap((R, y) => R.map((v, x) => (v - c[y][x]) ** 2)))) }; }; })();
  /* 欧拉–拉格朗日的一维例子：梯度下降流 */
  const FLOW = (() => { const r = LA.rng(4), f = range(60, i => .8 + .3 * Math.sin(i / 6) + (i > 34 ? 1.6 : 0) + r.n(0, .2)), C = {}; return lam => { if (C[lam]) return C[lam]; let u = f.slice(); const E = u => u.reduce((a, v, i) => a + .5 * (v - f[i]) ** 2 + (i ? .5 * lam * (v - u[i - 1]) ** 2 : 0), 0), H = [{ u, E: E(u) }], t = .9 / (1 + 4 * lam); for (let k = 0; k < 240; k++) { const v = u; u = v.map((a, i) => a - t * (a - f[i] - lam * ((v[i - 1] == null ? a : v[i - 1]) + (v[i + 1] == null ? a : v[i + 1]) - 2 * a))); H.push({ u, E: E(u) }); } return C[lam] = { f, H }; }; })();
  /* 碗的剪影雕刻：体素、凸包剪影 */
  const BOWL = { R: .8, z0: .2, z1: 1.5, r: .55, zb: .55 }, inB = p => { const q = Math.hypot(p[0], p[1]); return q < BOWL.R && p[2] > BOWL.z0 && p[2] < BOWL.z1 && !(q < BOWL.r && p[2] > BOWL.zb); };
  const HCAM = range(8, i => { const a = -1.15 + [0, 4, 2, 6, 1, 5, 3, 7][i] * Math.PI / 4, e = i % 2 ? .35 : .75; return L.look([3 * Math.cos(e) * Math.cos(a), 3 * Math.cos(e) * Math.sin(a), .8 + 3 * Math.sin(e)], [0, 0, .85]); });
  const HULL = P => { const S = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = Q => { const h = []; Q.forEach(p => { while (h.length > 1 && X(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }); h.pop(); return h; }; return half(S).concat(half(S.reverse())); };
  const SIL = HCAM.map(T => HULL(range(96, i => { const a = i / 48 * Math.PI * 2; return L.proj(T, [BOWL.R * Math.cos(a), BOWL.R * Math.sin(a), i < 48 ? BOWL.z0 : BOWL.z1]).slice(0, 2); })));
  const CARVE = (() => { const C = {}, st = .115, n = 25, m = 17, P = [], id = (i, j, k) => (k * n + j) * n + i; for (let k = 0; k < m; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.push([(i - 12) * st, (j - 12) * st, .06 + k * st]); const ok = HCAM.map(() => null), see = c => ok[c] || (ok[c] = P.map(p => { const x = L.proj(HCAM[c], p), h = SIL[c]; for (let a = 0; a < h.length; a++) { const u = h[a], v = h[(a + 1) % h.length]; if ((v[0] - u[0]) * (x[1] - u[1]) - (v[1] - u[1]) * (x[0] - u[0]) < 0) return 0; } return 1; })); return c => { if (C[c]) return C[c]; const V = P.map(() => 1); for (let q = 0; q < c; q++) see(q).forEach((v, i) => { if (!v) V[i] = 0; }); const S = [], K = []; let vol = 0, tr = 0, pit = 0; P.forEach((p, a) => { if (inB(p)) tr++; if (!V[a]) return; vol++; if (!inB(p) && Math.hypot(p[0], p[1]) < BOWL.r && p[2] > BOWL.zb && p[2] < BOWL.z1) pit++; const i = a % n, j = Math.floor(a / n) % n, k = Math.floor(a / n / n); if (i && j && k && i < n - 1 && j < n - 1 && k < m - 1 && V[id(i - 1, j, k)] && V[id(i + 1, j, k)] && V[id(i, j - 1, k)] && V[id(i, j + 1, k)] && V[id(i, j, k - 1)] && V[id(i, j, k + 1)]) return; S.push(p); K.push(inB(p) ? 'teal' : 'red'); }); return C[c] = { S, K, vol, tr, pit }; }; })();

  RCI.chapter(13, {
    title: '稠密几何与变分法', en: 'Dense Geometry and Variational Methods',
    intro: { need: '第 7 章的极线，第 12 章的光度误差；会求导数和二次函数的最小值。', goals: ['用视差算深度，并说出误差随距离怎么变', '画出代价体，说明逐像素取最小为什么不够', '写出变分问题，推出欧拉–拉格朗日方程', '说明 TV 为什么能保住边缘', '手算一次 TSDF 融合并找出表面'] },
    steps: [
      {
        sec: 'A 双目稠密', title: '视差：左右眼差多少，就有多远',
        why: ['稀疏的点云能定位，但不能抓东西、不能避障。', '机器人要知道每个像素有多远，才知道哪里能走、哪里能伸手。', '日常：轮流闭左右眼，近处的手指跳得多，远处的楼几乎不动｜工程里：双目相机、手机人像虚化都靠它'],
        q: '相机位姿已知，怎么得到每个像素的深度？',
        body: $`先做<b>校正</b>（rectification）：用单应把两张图变成"平行并排拍的"。于是极线都变成水平线，同一个点在两图里只差水平方向的<b>视差</b> \(d=u_1-u_2\)（像素）。由相似三角形：\[Z=\frac{f\,b}{d}\]\(b\) 是基线，\(f\) 是像素焦距。对 \(d\) 求导得误差：\[\delta Z=\frac{Z^2}{f\,b}\,\delta d\]距离加倍，误差变 4 倍（第 9 章见过）。于是"求稠密深度"变成"给每个像素选一个视差"。`,
        bodyS: '把一根手指放在眼前，轮流闭左右眼，手指<b>左右跳</b>。跳得越多，手指越近；看远处的楼，几乎不跳。跳的幅度就是视差。<br>拖动滑块推远粉色的点，看两张图里的红点差距怎么缩小。',
        one: '深度和视差成反比：Z = f b / d。', next: '难的是：怎么知道左图这个像素对应右图哪一个？',
        ex: { q: $`双目相机 \(f=700\) 像素，\(b=0.12\) m。(a) 视差 42 像素，多远？(b) 20 m 远处，视差差 1 个像素，深度误差多大？`, s: [$`\(f\,b=84\)`, $`(a) \(Z=84/42=2\) m`, $`(b) 视差 \(84/20=4.2\)。公式：\(\delta Z=\dfrac{20^2}{84}\cdot1\approx4.76\) m`], a: '2 m；约 4.8 m。远处的双目深度基本不能用来量尺寸' },
        scene: '3d', cam: { target: [.3, 1.6, .8], r: 6, th: -1.25, ph: .62 },
        knobs: [{ k: 'Z', label: '深度 Z', min: 1, max: 5, step: .1, val: 2.4, fmt: v => fmt(v, 1) + ' m' }, { k: 'b', label: '基线 b', min: .2, max: 1.4, step: .1, val: .8, fmt: v => fmt(v, 1) + ' m' }],
        build(w, s) { w.ground({ size: 8, step: .5 }); const P = x => [[1, 0, 0, x], [0, 0, 1, 0], [0, -1, 0, .9], [0, 0, 0, 1]]; s.P = P; const o = { d: .8, w: 1.1, h: .8 }; w.camera3(P(-.4), Object.assign({ label: '左相机' }, o)); s.c = w.camera3(P(.4), Object.assign({ c: 'orange', label: '右相机' }, o)); s.X = w.sphere(ZERO, .07, { c: 'pink' }); s.l1 = w.line([ZERO, [0, 1, 0]], { c: 'blue', r: .012 }); s.l2 = w.line([ZERO, [0, 1, 0]], { c: 'orange', r: .012 }); s.a = w.sphere(ZERO, .035, { c: 'red' }); s.e = w.sphere(ZERO, .035, { c: 'red' }); s.g1 = w.line([ZERO, [0, 1, 0]], { c: 'green', r: .008 }); s.g2 = w.line([ZERO, [0, 1, 0]], { c: 'green', r: .008 }); s.B = w.line([ZERO, [1, 0, 0]], { c: 'ink', r: .014 }); w.label('b', '基线 b', ZERO, 'dark'); w.label('X', 'X', ZERO, 'red'); },
        tick(w, s) { const T1 = s.P(-.4), T2 = s.P(-.4 + s.b), X = [-.12, s.Z, 1.1]; s.c.set(T2); s.X.at(X); s.l1.set([LA.t(T1), X]); s.l2.set([LA.t(T2), X]); const x1 = L.proj(T1, X), x2 = L.proj(T2, X); s.a.at(L.on(T1, x1, .8)); s.e.at(L.on(T2, x2, .8)); const e = (T, y) => [L.on(T, [-.68, y], .8), L.on(T, [.68, y], .8)]; s.g1.set(e(T1, x1[1])); s.g2.set(e(T2, x2[1])); s.B.set([LA.t(T1), LA.t(T2)]); w.label('b', '基线 b', add(scale(add(LA.t(T1), LA.t(T2)), .5), [0, 0, -.18]), 'dark'); w.label('X', 'X', add(X, [0, 0, .2]), 'red'); s.d = 500 * (x1[0] - x2[0]); },
        info: s => s.d == null ? '' : `\\(f=500\\) 像素　视差 d = 500 × ${fmt(s.b, 1)} / ${fmt(s.Z, 1)} = <b>${fmt(s.d, 0)}</b> 像素<br>视差错 1 个像素，深度错 <b>${fmt(s.Z ** 2 / (500 * s.b) * 100, 1)}</b> cm`
      },
      {
        sec: 'A 双目稠密', title: '代价体：每个像素试遍所有视差',
        q: '左图的一个像素，怎么在右图里找到它？',
        g: { q: '有一块纯色区域。把每个候选视差的代价画成曲线，会是什么样？', o: ['一个很尖的谷', '几乎是平的，看不出最低点', '两个一样深的谷'], a: 1, why: '纯色区域处处一样，挪到哪里都"对得上"。最低点由噪声决定，等于随机选。' },
        body: $`对每个像素 \(\mathbf x\) 和每个候选视差 \(d\)，算"挪过去像不像"：\[\rho(\mathbf x,d)=\big(I_1(x,y)-I_2(x-d,\,y)\big)^2\]全部存成一个三维数组 \(W\times H\times D\)，叫<b>代价体</b>。最简单的做法是<b>赢者通吃</b>（WTA）：每个像素各自选代价最小的 \(d\)。<br>单个像素的亮度太容易撞上，所以通常先在小窗口里求平均（第 6 章的 SSD）。拖动左图的方框，下面是它的代价曲线：谷底又尖又准，才靠得住。`,
        bodyS: '拿着半张撕开的照片去找另一半，<b>沿着一条线一格一格比</b>，记下每格的"不像程度"，最不像的分高，最像的分低，选最低分。<br>撕口花纹清楚，一眼就找到；要是一片白纸，哪里都像，只能瞎猜。把方框拖到白色区域试试。',
        one: '代价体 = 每个像素 × 每个候选视差的"不像程度"。', next: '白墙上曲线是平的。把窗口开大，行不行？',
        drag: '拖动左图里的方框', scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        init(s) { s.p = [2.2, 5.4]; },
        draw(g, s) { const C = COST(1), q = map(g, s, 'A', 0, 2.5, 5.6, 2.3, ST.A, { cm: 'gray', lo: 0, hi: 1, title: '左图', tc: 'blue' }), r = map(g, s, 'B', 0, 7.5, 5.6, 2.3, ST.B, { cm: 'gray', lo: 0, hi: 1, title: '右图', tc: 'orange' }); g.handle('p', s.p, { c: 'red', r: 5, min: [.9, 4.25], max: [4.7, 6.95] }); const x = clamp(Math.round((s.p[0] - .2) / 4.6 * W - .5), 0, W - 1), y = clamp(Math.round((5.6 + 2.3 * H / W - s.p[1]) / 4.6 * W - .5), 0, H - 1), c = C[y][x], k = amin(c), u = 4.6 / W, bx = (Q, a, b, col) => { const m = Q(a, b); g.rect(m[0] - 1.5 * u, m[1] - 1.5 * u, 3 * u, 3 * u, { c: col, w: 3, r: 0 }); }; bx(q, x, y, 'red'); const e0 = r(Math.max(0, x - ND + 1), y), e1 = r(x, y); g.line(...e0, ...e1, { c: 'green', w: 3 }); const p = g.panel(.02, .55, .98, .98, { title: '这个像素的代价曲线（横轴：候选视差 d，像素）', x: [-.8, 11.8], y: [-.014, .125] }); p.line(-.5, 0, 11.5, 0, { c: 'line' }); range(ND, i => p.text(i, 0, String(i), { dy: 14, fs: 12, c: 'mut' })); s.x = x; s.y = y; s.k = k; if (s.locked) return; bx(r, x - k, y, 'red'); p.path(c.map((v, i) => [i, Math.min(.118, v)]), { c: 'blue', w: 3 }); c.forEach((v, i) => p.dot(i, Math.min(.118, v), { r: i === k ? 7 : 4, c: i === k ? 'red' : 'blue' })); const t = ST.d[y][x]; p.line(t, 0, t, .11, { c: 'pink', dash: true, w: 2 }); p.text(t, .117, '真值', { c: 'pink', bold: 1, fs: 13 }); s.f = Math.max(...c) - Math.min(...c); },
        info: s => s.k == null || s.locked ? '' : `选中 d = <b class="${Math.abs(s.k - ST.d[s.y][s.x]) <= 1 ? 'ok' : 'no'}">${s.k}</b>，真值 <b>${ST.d[s.y][s.x]}</b>　${!ST.vis[s.y][s.x] ? '这个点在右图里被挡住了，本来就没有正确答案' : ST.blank(s.x, s.y) ? '白墙区域：代价几乎一样低' : ''}`
      },
      {
        sec: 'A 双目稠密', title: '窗口大小：左右为难',
        q: '窗口开大能稳住白墙，代价是什么？',
        body: $`窗口里所有像素被<b>假设成同一个视差</b>。<ul><li><b>窗口小</b>：白墙、噪声处乱跳</li><li><b>窗口大</b>：细杆子被背景淹没，物体边缘变胖</li></ul>画面是真算的：绿色对，红色错（差 1 个以上），灰色是右图里被挡住、没有答案的像素。中间那根 2 像素宽的杆子，窗口一大就整根消失。<br>更好的办法是把"相邻像素深度差不多"写进目标，<b>全图一起优化</b>：\[E(d)=\sum_{\mathbf x}\rho\big(\mathbf x,d(\mathbf x)\big)+\lambda\sum_{\mathbf x}|\nabla d|\]第一项听照片的（数据项），第二项要求平滑（正则项）。`,
        bodyS: '听不清一个字时，可以听<b>整句话</b>来猜。只听一个字，容易听错；听太长一段，中间插的一个小词就被忽略了。<br>窗口就是"听多长"。拖动滑块：白墙的红点变少了，可是细杆子也不见了。没有一个长度对所有地方都合适。',
        one: '小窗口怕白墙，大窗口丢细节。', next: '全图一起优化，未知数是一整个函数。对函数怎么求导？',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'r', label: '窗口半径（像素）', min: 0, max: 5, step: 1, val: 0 }],
        draw(g, s) { const R = WTA(s.r); s.R = R; map(g, s, 'A', 0, 2.5, 5.75, 2.3, ST.A, { cm: 'gray', lo: 0, hi: 1, title: '左图' }); map(g, s, 'T', 0, 7.5, 5.75, 2.3, ST.d, Object.assign({ title: '真实视差（越深越近）', tc: 'pink' }, DISP)); map(g, s, 'D', s.r, 2.5, 2, 2.3, R.D, Object.assign({ title: `算出的视差（窗口 ${2 * s.r + 1}×${2 * s.r + 1}）`, tc: 'blue' }, DISP)); map(g, s, 'E', s.r, 7.5, 2, 2.3, () => ERR(R.D), { lazy: 1, cm: errcm(g), lo: 0, hi: 1, title: '对错图', tc: 'red' }); g.arrow(8.05, 3.98, 7.72, 3.3, { c: 'ink', w: 2 }); g.text(8.2, 4.05, '细杆', { bold: 1, fs: 13, align: 'left' }); },
        info: s => s.R ? `总错误率 <b>${PCT(s.R.e)}</b>　白墙 <b>${PCT(bad(s.R.D, ST.blank))}</b>　细杆 <b class="${bad(s.R.D, POLE) > .5 ? 'no' : 'ok'}">${PCT(bad(s.R.D, POLE))}</b>` : ''
      },
      {
        sec: 'B 变分法', title: '欧拉–拉格朗日：对函数求导',
        q: '未知数是一整条曲线，怎么找让能量最小的那条？',
        body: $`<b>泛函</b>：输入一个函数，输出一个数。最简单的去噪泛函：\[E[u]=\int\tfrac12\big(u-f\big)^2+\tfrac{\lambda}{2}\,(u')^2\,dx\]\(f\) 是带噪声的观测，\(u\) 是想要的干净曲线。普通函数在最小处导数为 0；泛函在最小处满足<b>欧拉–拉格朗日方程</b>：\[\frac{\partial\mathcal L}{\partial u}-\frac{d}{dx}\frac{\partial\mathcal L}{\partial u'}=0\]代入得 \((u-f)-\lambda u''=0\)。求解可以用梯度下降：\(\partial_tu=(f-u)+\lambda u''\)，右边第二项就是<b>热扩散</b>。画面从噪声曲线出发，一步步下降。`,
        bodyS: '一根橡皮筋用小弹簧连在一串钉子上。弹簧要它贴着钉子，橡皮筋自己又想绷直。最后停在<b>两边拉力相等</b>的位置，每一点都平衡，这就是那个方程。<br>\\(\\lambda\\) 是橡皮筋的劲。拉大它，曲线更直，也离钉子更远。',
        hard: $`\(\mathcal L(u,u')=\tfrac12(u-f)^2+\tfrac\lambda2u'^2\)。给 \(u\) 加一个小扰动 \(\varepsilon h\)（端点处 \(h=0\)）：\[\begin{aligned}\frac{d}{d\varepsilon}E[u+\varepsilon h]\Big|_0&=\int\frac{\partial\mathcal L}{\partial u}h+\frac{\partial\mathcal L}{\partial u'}h'\,dx\\&=\int\Big(\frac{\partial\mathcal L}{\partial u}-\frac{d}{dx}\frac{\partial\mathcal L}{\partial u'}\Big)h\,dx\end{aligned}\]第二行用了分部积分，边界项因 \(h=0\) 消失。它对<b>任意</b> \(h\) 都为 0，括号里就必须处处为 0。`,
        one: '弹簧拉力和橡皮筋张力处处平衡。', next: '这根"橡皮筋"把台阶也抹平了。能只去噪声、不动台阶吗？',
        ex: { q: $`只有两个像素，\(f=(0,\,3)\)，能量 \(\tfrac12u_1^2+\tfrac12(u_2-3)^2+\tfrac\lambda2(u_2-u_1)^2\)，\(\lambda=1\)。求 \(u\)。`, s: [$`对 \(u_1\)：\(u_1-(u_2-u_1)=0\Rightarrow u_2=2u_1\)`, $`对 \(u_2\)：\((u_2-3)+(u_2-u_1)=0\Rightarrow 2u_2=3+u_1\)`, $`代入：\(4u_1=3+u_1\)`], a: $`\(u=(1,\,2)\)。差距从 3 缩到 1，一般是缩成 \(1/(1+2\lambda)\)` },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'lam', label: 'λ（平滑的力度）', min: 0, max: 20, step: 1, val: 6 }],
        draw(g, s, t) { const F = FLOW(s.lam); if (s.key !== s.lam) { s.key = s.lam; s.t0 = t; } const k = Math.min(240, Math.floor(Math.max(0, t - s.t0 - .4) * 40)), q = F.H[k], p = g.panel(.02, .03, .98, .62, { title: '灰点：观测 f　蓝线：当前的 u', x: [-1, 60], y: [-.4, 3.6] }); F.f.forEach((v, i) => { p.line(i, v, i, q.u[i], { c: 'orange', w: 1.5, a: .7 }); p.dot(i, v, { r: 3.5, c: 'gray' }); }); p.path(q.u.map((v, i) => [i, v]), { c: 'blue', w: 4 }); const e = g.panel(.02, .67, .98, .98, { title: '能量 E 随下降步数', x: [-6, 246], y: [F.H[240].E * .7 - .3, F.H[0].E * 1.12 + .3] }); e.path(F.H.slice(0, k + 1).filter((v, i) => i % 3 === 0).map((v, i) => [3 * i, v.E]).concat([[k, q.E]]), { c: 'red', w: 3 }); e.dot(k, q.E, { r: 6, c: 'red' }); s.k = k; s.E = q.E; s.st = q.u[35] - q.u[34]; s.f0 = F.f[35] - F.f[34]; },
        info: s => s.E == null ? '' : `第 ${s.k} 步，能量 <b>${fmt(s.E)}</b>　橙线 = 弹簧（离观测多远）<br>台阶处相邻两点的差：观测 ${fmt(s.f0)}，现在 <b>${fmt(s.st)}</b>${s.lam ? '' : '　（λ = 0：不要求平滑，u 就等于 f）'}`
      },
      {
        sec: 'B 变分法', title: '全变差：抹掉噪声，留下边缘',
        q: '换一个惩罚，为什么边缘就保住了？',
        g: { q: '从 0 到 1 的变化，一步跳上去，或分十小步爬上去。惩罚"梯度的绝对值"时，哪个更贵？', o: ['一样贵', '一步跳更贵', '分十步更贵'], a: 0, why: '绝对值相加：一步是 1，十步是 10×0.1 = 1，一样。平方相加：一步是 1，十步只要 10×0.01 = 0.1，所以平方惩罚偏爱慢慢爬，把边缘抹糊。' },
        body: $`把平方换成绝对值，就是<b>全变差</b>（TV）去噪，也叫 ROF 模型（Rudin、Osher、Fatemi，1992）：\[\min_u\int\tfrac12(u-f)^2+\lambda\,|\nabla u|\,dx\]两像素例子看得最清楚：平方惩罚把每个差距都<b>乘以</b> \(1/(1+2\lambda)\)，大小一起缩；TV 把每个差距都<b>减去</b> \(2\lambda\)，小的直接归零，大的只损失一点点。噪声是小差距，边缘是大差距，所以 TV 正合适。<br>这个泛函是<b>凸</b>的：只有一个谷底，从哪里开始都到同一个答案。`,
        bodyS: '平方惩罚像<b>按比例收税</b>：人人交三成，大户小户一起变穷。全变差像<b>人头税</b>：每人固定交 0.3，小额的直接归零，大额的几乎没感觉。<br>噪声是"小额"，边缘是"大额"。切换两种做法，看下面剖面线上的台阶。',
        hard: $`二维的欧拉–拉格朗日方程：平方惩罚给出 \(u-f-\lambda\Delta u=0\)（拉普拉斯，处处同速扩散）。TV 给出\[u-f-\lambda\,\operatorname{div}\!\Big(\frac{\nabla u}{|\nabla u|}\Big)=0\]相当于扩散系数是 \(1/|\nabla u|\)：<b>梯度越大，扩散越慢</b>，边缘自动被保护。\(\nabla u=0\) 处分母为 0，要用对偶变量求解：\(|\nabla u|=\max_{|\mathbf p|\le1}\mathbf p\cdot\nabla u\)，画面用的就是这种原始–对偶迭代。`,
        one: '平方按比例缩，TV 减固定值，所以边缘留得住。', next: '去噪的能量是凸的。立体匹配的数据项坑坑洼洼，怎么办？',
        ex: { q: $`两像素、TV 惩罚 \(\lambda=0.15\)。原来的差距分别是 0.2（噪声）和 3（边缘），处理后各剩多少？平方惩罚呢？`, s: [$`TV：差距 \(\to\max(0,\,D-2\lambda)\)，即减 0.3`, $`平方：差距 \(\to D/(1+2\lambda)=D/1.3\)`], a: 'TV：0 和 2.7。平方：0.154 和 2.31。TV 把噪声清零，边缘只少一成；平方两样都没做好' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'm', label: '惩罚', opts: [['n', '原图'], ['q', '平方'], ['t', '全变差 TV']], val: 'n' }, { k: 'lam', label: 'λ', min: .05, max: 1.5, step: .05, val: .15 }],
        draw(g, s) { const m = s.locked ? 'n' : s.m, R = DEN(m, m === 'n' ? 0 : s.lam); s.R = R; const y0 = 5.6, w = 2.2, h = w * 30 / 44, Y = 13, put = (id, k, cx, M, t, c) => { g.text(cx - w, y0 + h, t, { align: 'left', bold: 1, dy: -13, fs: 14, c }); L.heat(g, s, id, k, M, { x: [cx - w, cx + w], y: [y0 - h, y0 + h], cm: 'gray', lo: -.15, hi: 1.15 }); g.rect(cx - w, y0 - h, 2 * w, 2 * h, { c, w: 2, r: 0 }); const yy = y0 + h - 2 * h * (Y + .5) / 30; g.line(cx - w, yy, cx + w, yy, { c: 'red', w: 2, dash: true }); }; put('F', 0, 2.5, R.f, '带噪声的图', 'ink'); put('U', m + s.lam, 7.5, R.u, { n: '处理后（还没处理）', q: '平方惩罚', t: '全变差 TV' }[m], 'blue'); const p = g.panel(.02, .55, .98, .98, { title: '沿红线的剖面　灰：真实　蓝：处理后', x: [-1, 44], y: [-.15, 1.2] }); const st = v => v.flatMap((a, i) => [[i - .5, a], [i + .5, a]]); p.path(st(R.c[Y]), { c: 'gray', w: 6, a: .6 }); p.path(R.u[Y].map((v, i) => [i, v]), { c: 'blue', w: 3 }); },
        info: s => s.R && !s.locked ? `和真实图的均方根误差 <b class="${s.R.e < .05 ? 'ok' : 'no'}">${fmt(s.R.e, 3)}</b>（原来 0.129）<br>试试：TV 在 λ = 0.15 附近最好；平方惩罚要到 λ ≈ 1，而且边缘已经糊了` : ''
      },
      {
        sec: 'B 变分法', title: '凸提升：多一维，少掉所有假谷底',
        q: '数据项坑坑洼洼，下降法卡在半路怎么办？',
        body: $`画面是一条扫描线的代价体切片：横轴像素，纵轴视差，越红越贵。解是一条从左到右的路。每次挪一格的<b>局部下降</b>结果取决于起点，而且离最优差得远。<br><b>提升</b>（lifting）：不直接求 \(d(\mathbf x)\)，改求高一维的指示函数 \(\phi(\mathbf x,\gamma)\)：视差大于 \(\gamma\) 时为 1，否则为 0。能量变成\[E(\phi)=\int\rho\,|\partial_\gamma\phi|+\lambda\,|\nabla\phi|\ d\mathbf x\,d\gamma\]\(\rho\) 只是固定的系数，所以 \(E\) 对 \(\phi\) 是<b>凸的</b>。放松到 \(\phi\in[0,1]\) 求解，再在 0.5 处切一刀，就是全局最优（Pock、Cremers 等，2008；要求正则项是凸的）。`,
        bodyS: '在山里找<b>最省力的路</b>，走一步看一步，会困在小山谷。换个办法：把整片山地看成一块蛋糕，要从左到右<b>切一刀</b>，刀经过的地方越便宜越好。把整刀一起考虑，就不会被困住。<br>切换三种解法，比较能量。',
        one: '把"选高度"变成"切一刀"，问题就凸了。', next: '用在整张图上，效果如何？',
        note: '一条扫描线上，这一刀可以用动态规划精确求出，画面用的就是它。整张图要用原始–对偶迭代，见下一步。',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'm', label: '解法', opts: [['z', '下降（从 0 出发）'], ['w', '下降（从最便宜处）'], ['g', '全局最优']], val: 'z' }, { k: 'll', label: 'λ × 1000', min: 1, max: 40, step: 1, val: 5 }],
        draw(g, s, t) { const Y = 14, c = COST(0)[Y], k = s.m + s.ll; if (s.key !== k) { s.key = k; s.t0 = t; const l = s.ll / 1000, D = DP(c, l); s.r = s.m === 'g' ? { hist: [D.u], E: D.E } : LOCAL(c, l, s.m === 'z' ? Array(W).fill(0) : c.map(amin)); s.Eg = D.E; s.ok = s.r.hist[s.r.hist.length - 1].filter((v, x) => ST.vis[Y][x] && Math.abs(v - ST.d[Y][x]) > 1).length; } L.heat(g, s, 'C', 0, () => range(ND, j => c.map(v => v[ND - 1 - j])), { lazy: 1, x: [.9, 9.7], y: [1.6, 7.1], cm: 'heat', lo: 0, hi: .12 }); g.rect(.9, 1.6, 8.8, 5.5, { c: 'ink', w: 2, r: 0 }); g.text(.9, 7.4, '代价体切片（浅 = 便宜，深红 = 贵）', { align: 'left', bold: 1 }); const X = i => .9 + 8.8 * (i + .5) / W, V = k => 1.6 + 5.5 * (k + .5) / ND; range(6, i => g.text(.6, V(2 * i), String(2 * i), { fs: 12, c: 'mut' })); g.text(.35, 7.05, 'd', { bold: 1, c: 'mut' }); range(W, x => { if (ST.vis[Y][x]) g.dot(X(x), V(ST.d[Y][x]), { r: 5, fill: 'none', ring: 'pink', w: 2.5 }); }); const h = s.r.hist, u = h[Math.min(h.length - 1, Math.floor(Math.max(0, t - s.t0 - .5) * 2.5))]; g.path(u.flatMap((v, i) => [[X(i) - .078, V(v)], [X(i) + .078, V(v)]]), { c: { z: 'orange', w: 'purple', g: 'green' }[s.m], w: 4.5 }); g.text(5.3, 1.1, '横轴：像素　　粉圈 = 真实视差　　粗线 = 当前解', { c: 'mut', bold: 1, fs: 13 }); },
        info: s => s.r ? `能量 <b class="${s.m === 'g' ? 'ok' : 'no'}">${fmt(s.r.E, 3)}</b>（最小可能值 ${fmt(s.Eg, 3)}）　错 <b>${s.ok}</b> 个像素` : ''
      },
      {
        sec: 'B 变分法', title: '整张图一起解：λ 该多大',
        q: '全图优化比窗口法好多少？还剩什么问题？',
        body: $`画面是对整张 56×36 的图真跑凸提升（120 轮原始–对偶迭代），数据项只用<b>单个像素</b>的代价，不开窗口：<ul><li>λ 太小：白墙仍有散点</li><li>λ 合适：总错误率低于任何一个窗口大小</li><li>λ 太大：近处的方块被"磨"掉</li></ul>细杆仍然吃亏：TV 按<b>边界长度</b>收费，细长的东西边界多、面积小，抹掉它更划算。这是能量本身的偏好，不是求解的错。改进：让 λ 在图像边缘处变小（物体边界常和亮度边界重合），或用学习出来的代价（第 14 章）。`,
        bodyS: '拼图时，一块蓝天碎片单独看，放哪都行；看<b>四周已经拼好的</b>，就知道它该在哪。全图一起解就是让每个像素都参考邻居，邻居再参考邻居。<br>可是"随大流"太厉害，细小的东西也会被同化。滑动 λ，找一个平衡点。',
        one: '数据项 + λ × 平滑项，全图一起解。', next: '两张图能得到一面。绕着物体拍一圈，怎么得到完整的外形？',
        ex: { q: '一根宽 2、长 25 像素的杆子，和背景差 5 个视差。留住它，数据项每像素省 0.02；抹掉它就不用付边界的平滑费。每单位边界、每一级视差收 λ。λ 多大时，抹掉更划算？（只算两条长边）', s: ['留住能省：2 × 25 × 0.02 = 1', '留住要付：两条长边 2 × 25 × 5 × λ = 250 λ', '250 λ &gt; 1 时抹掉更划算'], a: 'λ &gt; 0.004。换成边长 14 的方块：省 196 × 0.02 = 3.92，付 56 × 5 λ = 280 λ，要 λ &gt; 0.014 才会被抹掉。越细越吃亏' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'lm', label: 'λ', opts: [[.0002, '0.0002'], [.001, '0.001'], [.01, '0.01'], [.05, '0.05']], val: .0002 }],
        draw(g, s) { const R = LF(s.lm); s.R = R; map(g, s, 'A', 0, 2.5, 5.75, 2.3, WTA(3).D, Object.assign({ title: '对照：7×7 窗口' }, DISP)); map(g, s, 'T', 0, 7.5, 5.75, 2.3, ST.d, Object.assign({ title: '真实视差', tc: 'pink' }, DISP)); map(g, s, 'D', s.lm, 2.5, 2, 2.3, R.D, Object.assign({ title: '全图优化', tc: 'blue' }, DISP)); map(g, s, 'E', s.lm, 7.5, 2, 2.3, () => ERR(R.D), { lazy: 1, cm: errcm(g), lo: 0, hi: 1, title: '对错图', tc: 'red' }); },
        info: s => s.R ? `错误率：全图优化 <b class="${s.R.e < .04 ? 'ok' : 'no'}">${PCT(s.R.e)}</b>，最好的窗口 ${PCT(WTA(3).e)}<br>白墙 ${PCT(bad(s.R.D, ST.blank))}　细杆 ${PCT(bad(s.R.D, POLE))}` : ''
      },
      {
        sec: 'C 立体重建', title: '剪影雕刻与多视图曲面',
        why: ['一张深度图只有一个面，背后是空的。', '要做 3D 打印、数字文物、仿真模型，需要封闭的完整表面。', '日常：雕塑家绕着石头走，从每个角度看轮廓、凿掉多余的｜工程里：摄影棚用几十台相机同时拍，重建整个人'],
        g: { q: '只用轮廓（剪影），从无数个外面的角度拍一只碗。碗里面的凹坑能重建出来吗？', o: ['能，只要拍的角度足够多就行', '只能重建出大约一半的深度', '不能，凹坑不进轮廓'], a: 2, why: '任何角度的轮廓里，凹坑都被碗沿挡住。剪影法的极限叫"视觉外壳"，它一定包住真实物体，但填平了这种凹坑。要用照片的亮度才能挖进去。' },
        q: '有很多张已知位姿的照片，怎么得到完整的外形？',
        body: $`<b>雕刻</b>：空间切成小方块（体素），投影到每张照片，只要在<b>任何一张</b>里落在轮廓外，就凿掉。画面是真投影：青色在真实碗里，红色是多余的。<br><b>变分多视图重建</b>：再加上照片一致性 \(\rho\)（各相机看到的亮度是否一致），求代价最小的曲面：\[E(S)=\int_S\rho(\mathbf X)\,dA\]它有个毛病：面积越小越便宜，表面会<b>缩成一个点</b>。办法是加剪影约束：轮廓内的每条视线上，至少要有一个内部点。写成指示函数 \(u\in[0,1]\) 后，能量和约束都是凸的（Kolev、Cremers 等）。`,
        bodyS: '用手电筒从不同方向照一块橡皮泥，把<b>影子以外的部分切掉</b>。照的方向越多，剩下的越像碗。<br>但碗里的坑永远切不出来，因为它从来不影响影子。多加几台相机，外围的红色越来越少，碗口那一片却始终盖着。',
        one: '剪影给外壳，照片一致性挖出凹坑。', next: '如果有深度相机，每帧都直接给一张深度图，怎么合成一个表面？',
        ex: { q: $`真实表面是半径 1 的球，那里 \(\rho=0.1\)，其他地方 \(\rho=1\)。比较真实球面和一个半径 0.2 的小球的能量 \(E=\int\rho\,dA\)。`, s: [$`真实球面：\(0.1\times4\pi\cdot1^2=1.257\)`, $`小球：\(1\times4\pi\cdot0.2^2=0.503\)`], a: '错误的小球反而更便宜。这就是"收缩偏差"，必须靠剪影或体积约束来挡住' },
        scene: '3d', cam: { target: [0, 0, .9], r: 6.4, th: -.9, ph: .62 },
        knobs: [{ k: 'n', label: '相机数', min: 0, max: 8, step: 1, val: 2 }],
        build(w, s) { w.ground({ size: 7, step: .5 }); s.pt = w.points([ZERO], { r: .062, c: 'teal', max: 4200, colors: ['teal'] }); s.cs = HCAM.map((T, i) => { const c = w.camera3(T, { d: .45, w: .4, h: .4, c: ['blue', 'orange', 'purple', 'teal'][i % 4] }), l = SIL[i].filter((p, k) => k % 7 === 0).map(p => w.line([LA.t(T), L.on(T, p, 2.9)], { c: ['blue', 'orange', 'purple', 'teal'][i % 4], r: .004, op: .35 })); return { c, l }; }); },
        tick(w, s) { const n = s.locked ? 0 : s.n; if (s.key === n) return; s.key = n; const R = CARVE(n); s.R = R; s.pt.set(R.S, R.K); s.cs.forEach((o, i) => { o.c.show(i < n); o.l.forEach(l => l.show(i < n)); }); },
        info: s => s.R && !s.locked ? `剩下的体积是真实碗的 <b>${fmt(s.R.vol / s.R.tr)}</b> 倍<br>多出来的部分里，碗的凹坑占 <b>${fmt(100 * s.R.pit / (s.R.vol - s.R.tr), 0)}%</b>${s.n > 5 ? '。再加相机，外面还能削，凹坑削不掉' : ''}` : ''
      },
      {
        sec: 'C 立体重建', title: 'TSDF 融合：深度图加权平均',
        q: '几百张带噪声的深度图，怎么合成一个干净的表面？',
        g: { q: $`每个体素存"到表面的带符号距离"，外面为正，里面为负。表面在哪里？`, o: ['数值最大、也就是最靠外的地方', '数值从正变负、等于 0 的地方', '数值最小、也就是最靠里的地方'], a: 1, why: '距离为 0 就是在表面上。相邻两个体素一正一负，表面就从它们中间穿过，用线性插值可以定位得比体素更细。' },
        body: $`每个体素记两个数：<b>截断带符号距离</b> \(F\) 和权重 \(W\)。来一张深度图 \(D_k\)，对每个体素：<ol><li>投影到相机，读深度，\(d_k=D_k-Z\)（正 = 在表面前面）</li><li>截断到 \([-\mu,\mu]\)；在表面后面超过 \(\mu\) 就跳过（被挡住，不知道）</li><li>加权平均：</li></ol>\[F\leftarrow\frac{W F+w_k d_k}{W+w_k},\qquad W\leftarrow W+w_k\]每帧只做平均，GPU 上很快（KinectFusion，2011；想法来自 Curless 和 Levoy，1996）。它正好是 \(\sum_kw_k(F-d_k)^2\) 的最小值，再加 TV 正则就是变分融合。`,
        bodyS: '很多人站在池塘边估水面高度，每人说"我在水面上方几厘米"或"下方几厘米"。<b>取平均</b>，再找出平均值为 0 的地方，就是水面。<br>蓝色是表面外，红色是里面，黑线是零线。增加深度图数量，凹口出来了，线也变平滑了。',
        one: '每个体素对带符号距离做加权平均，零线就是表面。', next: '零线藏在格子之间，怎么取出来变成三角形？',
        ex: { q: $`沿一条视线，体素 A 在 2.00 m，B 在 2.04 m。三张深度图测到表面 2.06、2.01、1.98 m，权重都是 1，\(\mu=0.1\)。求融合后的表面位置。`, s: [$`A：\(0.06,\ 0.01,\ -0.02\)，平均 \(0.0167\)`, $`B：\(0.02,\ -0.03,\ -0.06\)，平均 \(-0.0233\)`, $`插值：\(2.00+0.04\cdot\dfrac{0.0167}{0.0167+0.0233}\)`], a: '2.0167 m，正好是三次测量的平均值。体素边长 4 cm，结果却精确到毫米' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'n', label: '融合几张深度图', opts: [[1, '1'], [2, '2'], [3, '3'], [6, '6'], [12, '12'], [24, '24']], val: 1 }, { type: 'chips', k: 'tr', label: '真实形状', opts: [[0, '隐藏'], [1, '显示']], val: 0 }],
        draw(g, s) { const R = FUSE(s.n), k = 1.12, O = [5, 3.9], P = p => [O[0] + p[0] * k, O[1] + p[1] * k]; if (s.key !== s.n) { s.key = s.n; s.I = ISO(R.F, R.Q); s.e = mean(s.I.map(q => Math.abs(SDF((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2)))); } g.rect(O[0] - HB * k, O[1] - HB * k, 2 * HB * k, 2 * HB * k, { fill: 'panel', c: 'line', r: 0 }); if (!s.locked) L.heat(g, s, 'F', s.n, () => range(NV, j => range(NV, i => R.Q[NV - 1 - j][i] ? -R.F[NV - 1 - j][i] : NaN)), { lazy: 1, x: [O[0] - HB * k, O[0] + HB * k], y: [O[1] - HB * k, O[1] + HB * k], cm: 'div', lo: -1, hi: 1, a: .75 }); R.cs.forEach((c, i) => { const p = P(c), a = c[2], u = .28, q = v => [p[0] + u * Math.cos(a + v), p[1] + u * Math.sin(a + v)]; g.poly([p, q(.5), q(-.5)], { c: i === R.cs.length - 1 ? 'orange' : 'blue', w: 2 }); }); const c = R.cs[R.cs.length - 1], S = R.S[R.S.length - 1]; if (s.n <= 3) S.forEach((z, i) => { if (!isFinite(z)) return; const a = c[2] + (i - 30) / 30 * .5, e = P([c[0] + z * Math.cos(a), c[1] + z * Math.sin(a)]); if (i % 4 === 0) g.line(...P(c), ...e, { c: 'orange', w: 1, a: .5 }); g.dot(...e, { r: 2.5, c: 'orange' }); }); if (s.tr) ISOT().forEach(q => g.line(...P(q[0]), ...P(q[1]), { c: 'pink', w: 6, a: .5 })); if (!s.locked) s.I.forEach(q => g.line(...P(q[0]), ...P(q[1]), { c: 'ink', w: 3 })); g.text(3.9, 1.2, '蓝 = 表面外', { c: 'blue', bold: 1, fs: 13 }); g.text(6.1, 1.2, '红 = 表面内', { c: 'red', bold: 1, fs: 13 }); },
        info: s => s.e == null || s.locked ? '' : `融合 <b>${s.n}</b> 张，表面平均误差 <b class="${s.e < .015 ? 'ok' : 'no'}">${fmt(s.e * 100, 1)}</b> cm（单次测量噪声 6 cm）<br>没有颜色的格子：从没被看到，或在表面后面太深`
      },
      {
        sec: 'C 立体重建', title: '提取表面，以及几种地图怎么选',
        q: '零线怎么变成网格？点云、体素、网格该用哪个？',
        body: $`<b>移动立方体</b>（marching cubes）：逐个格子看顶点的正负号。有正有负，表面就穿过它；在变号的边上做线性插值，交点连成三角形。二维版本：4 个顶点、16 种情况，画面里拖动四个角的数值试试。<table><tr><td>表示</td><td>优点</td><td>缺点</td><td>用在</td></tr><tr><td>点云</td><td>简单、直接</td><td>没有表面</td><td>SLAM 定位</td></tr><tr><td>深度图</td><td>省内存</td><td>只有一个视角</td><td>避障、增强现实（AR）</td></tr><tr><td>TSDF 体素</td><td>融合方便</td><td>内存随边长立方涨</td><td>室内扫描</td></tr><tr><td>网格</td><td>紧凑、能渲染</td><td>难更新</td><td>仿真、打印</td></tr></table>大场景只在表面附近存体素（哈希或八叉树）。`,
        bodyS: '地图上画等高线：四个角的海拔知道了，<b>海平面线从哪里穿过</b>？在一高一低两角之间按比例找位置，连起来就行。<br>拖动四个角的数，看黑线怎么变。四个角同号，这一格里就没有表面。',
        one: '变号的边上插值，连起来就是表面。', next: '第 14 章：神经网络和辐射场给这条流水线带来了什么？',
        ex: { q: $`一条边长 5 cm，两端的带符号距离是 \(+0.6\) 和 \(-0.2\)（单位 cm 的倍数，只看比例）。表面离正的那端多远？`, s: [$`\(t=\dfrac{0.6}{0.6-(-0.2)}=0.75\)`, $`\(0.75\times5\)`], a: '3.75 cm。离数值小的那端更近，符合直觉' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'a', label: '左上', min: -1, max: 1, step: .1, val: .6 }, { k: 'b', label: '右上', min: -1, max: 1, step: .1, val: -.2 }, { k: 'c', label: '右下', min: -1, max: 1, step: .1, val: -.8 }, { k: 'd', label: '左下', min: -1, max: 1, step: .1, val: -.4 }],
        draw(g, s) { const V = [s.a, s.b, s.c, s.d], P = [[2.2, 6.4], [7.4, 6.4], [7.4, 1.2], [2.2, 1.2]]; L.heat(g, s, 'q', V.join(), () => range(26, j => range(26, i => { const u = (i + .5) / 26, v = (j + .5) / 26; return -((1 - v) * ((1 - u) * V[0] + u * V[1]) + v * ((1 - u) * V[3] + u * V[2])); })), { lazy: 1, x: [2.2, 7.4], y: [1.2, 6.4], cm: 'div', lo: -1, hi: 1, a: .55 }); g.rect(2.2, 1.2, 5.2, 5.2, { c: 'ink', w: 2, r: 0 }); const E = []; V.forEach((v, i) => { const u = V[(i + 1) % 4], a = P[i], b = P[(i + 1) % 4]; if (v > 0 !== u > 0) { const t = v / (v - u), q = lerp(a, b, t); E.push(q); } }); for (let i = 0; i + 1 < E.length; i += 2) g.line(...E[i], ...E[i + 1], { c: 'ink', w: 6 }); E.forEach(q => g.dot(...q, { r: 8, c: 'green' })); V.forEach((v, i) => { g.dot(...P[i], { r: 20, c: 'panel', ring: v > 0 ? 'blue' : 'red', w: 4 }); g.text(...P[i], fmt(v, 1), { c: v > 0 ? 'blue' : 'red', bold: 1, fs: 15 }); }); s.E = E; s.V = V; },
        info: s => s.E ? s.E.length === 0 ? '四个角同号：这一格里没有表面' : `${s.E.length} 条边变号，连成 <b>${s.E.length / 2}</b> 段${s.E.length === 4 ? '（对角同号，有两种连法，这里任选一种）' : ''}` : ''
      }
    ],
    quiz: [
      { q: $`双目相机的深度误差随距离怎么增长？`, o: ['和距离成线性正比关系', '和距离平方成正比', '不随距离变化', '和距离成反比'], a: 1, e: $`\(\delta Z=Z^2\delta d/(fb)\)。加长基线或焦距可以压低它。` },
      { q: '代价体里存的是什么？', o: ['每个像素经过平滑优化后最终定下的深度', '每个三维体素被物体表面占据的概率大小', '两张图里检测到、并且互相配上对的特征点', '每个像素取每个候选视差时的匹配代价'], a: 3, e: '大小是 宽 × 高 × 视差数。后面的平滑、全局优化都在它上面进行。' },
      { q: $`泛函 \(\int\mathcal L(u,u')\,dx\) 的最小值必须满足什么？`, o: [$`\(\frac{\partial\mathcal L}{\partial u}-\frac{d}{dx}\frac{\partial\mathcal L}{\partial u'}=0\)`, $`\(\frac{\partial\mathcal L}{\partial u'}-\frac{d}{dx}\frac{\partial\mathcal L}{\partial u}=0\)`, $`\(\frac{\partial\mathcal L}{\partial u}+\frac{d}{dx}\frac{\partial\mathcal L}{\partial u'}=0\)`, $`\(\frac{\partial\mathcal L}{\partial u}=\frac{\partial\mathcal L}{\partial u'}\)`], a: 0, e: '欧拉–拉格朗日方程。它是"导数为 0"在函数空间里的版本。' },
      { q: 'TV 正则比平方正则更能保住边缘，原因是？', o: ['TV 对噪声不作任何惩罚', 'TV 不额外重罚大跳变', 'TV 需要的 λ 比较小', 'TV 只在白墙区域起作用'], a: 1, e: '一步跳 1 和十步各跳 0.1，TV 收费一样；平方惩罚下一步跳贵 10 倍，于是边缘被抹成斜坡。' },
      { q: '凸提升（lifting）的好处是？', o: ['从此不再需要数据项来约束深度', '把内存占用降到原来的一小部分', '把非凸问题变成高一维的凸问题', '不用正则项也能得到光滑结果'], a: 2, e: '代价是多一维，内存更大。正则项是凸的时候，切一刀得到的就是全局最优，不受初值影响。' },
      { q: 'TSDF 融合时，为什么表面后面太深的体素不更新？', o: ['那里被表面挡住，相机并不知道有什么', '为了节省显存，也省掉权重累加的时间', '那里的带符号距离恰好是 0', '深度相机发出的红外光照不到那么远'], a: 0, e: '一张深度图只说明"表面前面是空的，表面在这里"。后面可能是实心，也可能是另一个空腔。硬写成负值会抹掉薄墙的另一面。' }
    ],
    drills: [
      { en: $`Derive the Euler–Lagrange equation of the functional \(E[u]=\int\tfrac12(u-f)^2+\lambda\sqrt{u'^2+\varepsilon^2}\,dx\), and explain the role of \(\varepsilon\).`, q: $`推导泛函 \(E[u]=\int\tfrac12(u-f)^2+\lambda\sqrt{u'^2+\varepsilon^2}\,dx\) 的欧拉–拉格朗日方程，并解释 \(\varepsilon\) 的作用。`, s: [$`\(\partial\mathcal L/\partial u=u-f\)`, $`\(\partial\mathcal L/\partial u'=\lambda u'/\sqrt{u'^2+\varepsilon^2}\)`, $`代入：\(u-f-\lambda\dfrac{d}{dx}\dfrac{u'}{\sqrt{u'^2+\varepsilon^2}}=0\)`], a: $`\(\varepsilon\) 让 \(u'=0\) 处也可导。\(\varepsilon\to0\) 就是 TV。扩散系数 \(\lambda/\sqrt{u'^2+\varepsilon^2}\) 在陡的地方小，边缘因此保留` },
      { en: $`A scanline has 3 pixels, and the disparity can only be 0 or 1. The data cost \(\rho\) is (0, 3) for pixel 1, (2, 1) for pixel 2 and (0, 3) for pixel 3. The smoothness cost is \(\lambda|d_i-d_{i+1}|\). Compute the optimal solution for \(\lambda=0.2\) and for \(\lambda=1\).`, q: $`一条扫描线有 3 个像素，视差只能取 0、1。代价 \(\rho\)：像素 1 为 (0, 3)，像素 2 为 (2, 1)，像素 3 为 (0, 3)。平滑费 \(\lambda|d_i-d_{i+1}|\)。求 \(\lambda=0.2\) 和 \(\lambda=1\) 时的最优解。`, s: [$`逐像素最小：\((0,1,0)\)，数据 1，跳变 2 次：\(E=1+2\lambda\)`, $`全 0：数据 2，跳变 0 次：\(E=2\)`, $`\(\lambda=0.2\)：1.4 对 2；\(\lambda=1\)：3 对 2`], a: $`\(\lambda=0.2\) 选 (0,1,0)，\(\lambda=1\) 选 (0,0,0)。分界是 \(\lambda=0.5\)。中间的像素可能是噪声，也可能是细杆，能量分不清` },
      { en: $`A voxel currently stores \(F=0.03,\ W=4\). A new depth map measures \(d=-0.02\) with weight 1. What are the updated values? What if a further measurement \(d=0.5\) with weight 1 follows, with \(\mu=0.1\)?`, q: $`体素已有 \(F=0.03,\ W=4\)。新深度图测到 \(d=-0.02\)，权重 1。更新后是多少？再来一张 \(d=0.5\)，\(\mu=0.1\)，权重 1 呢？`, s: [$`\(F=(4\cdot0.03-0.02)/5=0.02,\ W=5\)`, $`第二张截断为 0.1：\(F=(5\cdot0.02+0.1)/6\)`], a: $`先是 0.02，再是 0.0333（\(W=6\)）。截断把离谱的测量限制在 \(\mu\) 以内，作用类似鲁棒代价` },
      { en: $`Why are the images rectified before stereo matching? Which transformation is used for rectification? Does it change the 3D information?`, q: '为什么双目匹配前要做校正？校正用什么变换？会改变三维信息吗？', s: ['校正后极线水平，搜索只在同一行内进行，视差是一个数', '两台相机各绕自己的光心旋转到平行朝向，用纯旋转的单应（第 9 章）', '光心没动，光线没变，只是换了成像平面'], a: '让匹配变成一维搜索；用两个单应；不改变三维信息，只有重采样带来的轻微模糊' }
    ],
    summary: [
      { t: '视差与深度', d: '误差随距离平方增长', f: 'Z=\\frac{fb}{d},\\quad\\delta Z=\\frac{Z^2}{fb}\\delta d' },
      { t: '能量', d: '听照片的 + 要平滑', f: 'E=\\sum\\rho(\\mathbf x,d)+\\lambda\\sum|\\nabla d|' },
      { t: '欧拉–拉格朗日', d: '函数空间里的"导数为 0"', f: '\\frac{\\partial\\mathcal L}{\\partial u}-\\frac{d}{dx}\\frac{\\partial\\mathcal L}{\\partial u\'}=0' },
      { t: 'TV', d: '小差距归零，大差距保留', f: '\\min_u\\int\\tfrac12(u-f)^2+\\lambda|\\nabla u|' },
      { t: '凸提升', d: '选高度变成切一刀，不怕初值', f: '' },
      { t: 'TSDF', d: '加权平均带符号距离，零线是表面', f: 'F\\leftarrow\\frac{WF+w_kd_k}{W+w_k}' }
    ],
    read: [
      { b: 'z', s: '第 12 章、第 13 章', t: '深度估计（双目匹配）和三维重建（深度图融合、表面表示）。' },
      { b: 'm', s: '第 11 章 11.5 节', t: '极线校正和稠密匹配的简明流程。' }
    ]
  });
})();
