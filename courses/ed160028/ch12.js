/* ED160028 第 12 章：轨迹规划二，环境、搜索、优化 */
(function () {
  const { fmt, rad, deg, range, add, sub, scale, dot, norm, unit, clamp, lerp, mul } = LA, PI = Math.PI, B = window.LIB_ed160028;
  const D = v => v + '°', V = (a, n = 2) => '(' + a.map(x => fmt(x, n)).join(', ') + ')';
  /* ---- 栅格搜索：4 邻接，map[y][x]=1 为墙。md: 'd' Dijkstra，'a' A*，'g' 贪心 ---- */
  const gridSearch = (map, S, E, md) => { const H = map.length, W = map[0].length, id = p => p[1] * W + p[0], gc = Array(W * H).fill(Infinity), pa = Array(W * H).fill(-1), done = Array(W * H).fill(false), ord = [], h = i => Math.abs(i % W - E[0]) + Math.abs(Math.floor(i / W) - E[1]), key = i => md === 'd' ? gc[i] : md === 'a' ? gc[i] + h(i) : h(i), open = [id(S)]; gc[id(S)] = 0; while (open.length) { let b = 0; for (let k = 1; k < open.length; k++) { const d = key(open[k]) - key(open[b]); if (d < 0 || (d === 0 && gc[open[k]] > gc[open[b]])) b = k; } const i = open.splice(b, 1)[0]; if (done[i]) continue; done[i] = true; ord.push(i); if (i === id(E)) break; const x = i % W, y = Math.floor(i / W); [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([a, c]) => { const X = x + a, Y = y + c; if (X < 0 || Y < 0 || X >= W || Y >= H || map[Y][X]) return; const j = Y * W + X; if (gc[i] + 1 < gc[j]) { gc[j] = gc[i] + 1; pa[j] = i; open.push(j); } }); } const path = []; if (gc[id(E)] < Infinity) for (let i = id(E); i >= 0; i = pa[i]) path.unshift(i); return { W, H, ord, gc, path }; };
  const MAP = ['........................', '........................', '.............#####......', '.................#......', '.................#......', '.................#......', '......#..........#......', '......#..........#......', '......#..........#......', '......#....#######......', '......#.................', '......#.................', '......#####.............', '........................', '........................', '........................'].map(r => [...r].map(c => +(c === '#')));
  const gridDraw = (g, m, R, k, S, E) => { const W = R.W, mx = Math.max(1, ...R.ord.map(i => R.gc[i])); for (let n = 0; n < Math.min(k, R.ord.length); n++) { const i = R.ord[n]; g.rect(i % W + .04, Math.floor(i / W) + .04, .92, .92, { fill: 'sky', fa: .25 + .6 * R.gc[i] / mx, c: 'transparent', w: 1 }); } m.forEach((r, y) => r.forEach((c, x) => { if (c) g.rect(x, y, 1, 1, { fill: 'ink', fa: .8, c: 'transparent', w: 1 }); })); g.rect(0, 0, W, R.H, { c: 'mut', w: 1.5 }); if (k >= R.ord.length && R.path.length > 1) g.path(R.path.map(i => [i % W + .5, Math.floor(i / W) + .5]), { c: 'red', w: 5 }); g.dot(S[0] + .5, S[1] + .5, { r: 10, c: 'green', ring: 'white' }); g.dot(E[0] + .5, E[1] + .5, { r: 10, c: 'red', ring: 'white' }); g.text(S[0] + .5, S[1] + .5, '起', { c: 'white', bold: 1, fs: 12, bg: false }); g.text(E[0] + .5, E[1] + .5, '终', { c: 'white', bold: 1, fs: 12, bg: false }); };
  /* ---- 平面双连杆与圆形障碍 ---- */
  const pSeg = (p, a, b) => { const d = sub(b, a), u = clamp(dot(sub(p, a), d) / (dot(d, d) || 1), 0, 1), c = add(a, d, u); return { d: norm(sub(p, c)), c, u }; };
  const ARM = [1, .85], RAD = .07, RQ = [[-1.2, 3.4], [-2.7, 2.7]], QS = [.1, .15], QE = [2.75, -.2];
  const OBS = [[.85, 1.1, .2], [-.8, 1.12, .2], [1.38, -.35, .18]];
  const clear2 = (q, obs) => { const x1 = ARM[0] * Math.cos(q[0]), y1 = ARM[0] * Math.sin(q[0]), x2 = x1 + ARM[1] * Math.cos(q[0] + q[1]), y2 = y1 + ARM[1] * Math.sin(q[0] + q[1]); let m = 9; for (const o of obs) { m = Math.min(m, pSeg([o[0], o[1]], [0, 0], [x1, y1]).d - o[2], pSeg([o[0], o[1]], [x1, y1], [x2, y2]).d - o[2]); } return m - RAD; };
  const freeSeg = (a, b, obs, h = .07) => { const n = Math.max(1, Math.ceil(norm(sub(b, a)) / h)); for (let i = 0; i <= n; i++) if (clear2(lerp(a, b, i / n), obs) < 0) return false; return true; };
  /* C 空间禁区：按行合并成长条，画起来快 */
  const cspace = (obs, nx = 58, ny = 54) => { const dx = (RQ[0][1] - RQ[0][0]) / nx, dy = (RQ[1][1] - RQ[1][0]) / ny, o = []; for (let j = 0; j < ny; j++) { let s = -1; for (let i = 0; i <= nx; i++) { const h = i < nx && clear2([RQ[0][0] + (i + .5) * dx, RQ[1][0] + (j + .5) * dy], obs) < 0; if (h && s < 0) s = i; if (!h && s >= 0) { o.push([RQ[0][0] + s * dx, RQ[1][0] + j * dy, (i - s) * dx, dy * 1.03]); s = -1; } } } return o; };
  const cPanel = (g, s, box, obs, title) => { const C = g.panel(...box, { x: RQ[0], y: RQ[1], title, pad: { l: 34, r: 8, t: 30, b: 26 } }), Z = B.memo(s, 'cs', obs, () => cspace(obs)); if (!s.locked) Z.forEach(r => C.rect(...r, { fill: 'red', fa: .32, c: 'transparent', w: 1 })); C.rect(RQ[0][0], RQ[1][0], RQ[0][1] - RQ[0][0], RQ[1][1] - RQ[1][0], { c: 'mut', w: 1.2 }); [0, PI / 2, PI].forEach((v, i) => C.text(v, RQ[1][0], ['0°', '90°', '180°'][i], { fs: 12, c: 'mut', dy: 12 })); [-PI / 2, 0, PI / 2].forEach((v, i) => C.text(RQ[0][0], v, ['−90°', '0°', '90°'][i], { fs: 12, c: 'mut', dx: -17 })); C.text(2.36, RQ[1][0], 'q₁', { fs: 13, bold: 1, dy: 12 }); C.text(RQ[0][0], RQ[1][1], 'q₂', { fs: 13, bold: 1, dx: 14, dy: 14 }); return C; };
  const armW = (g, box, obs, title) => { const A = g.panel(...box, { x: [-2, 2], y: [-1.2, 2.05], free: false, title }); obs.forEach(o => A.circle(o[0], o[1], o[2], { fill: 'red', fa: .55, c: 'red' })); return A; };
  const drawArm = (A, q, o = {}) => { const p = B.fk(q, ARM); if (!o.a) A.dot(0, 0, { r: 13, c: 'gray' }); B.arm2(A, p, Object.assign({ w: 11 }, o)); };
  const plen = P => P.slice(1).reduce((s, p, i) => s + norm(sub(p, P[i])), 0);
  const along = (P, z) => { const L = plen(P) * z; let a = 0; for (let i = 1; i < P.length; i++) { const d = norm(sub(P[i], P[i - 1])); if (a + d >= L || i === P.length - 1) return lerp(P[i - 1], P[i], clamp((L - a) / (d || 1), 0, 1)); a += d; } return P[0]; };
  const rrt = (S, E, obs, seed, step = .22, bias = .08, max = 1500) => { const r = LA.rng(seed), T = [{ q: S, p: -1 }]; for (let k = 0; k < max; k++) { const g = r() < bias ? E : RQ.map(([a, b]) => a + (b - a) * r()); let b = 0, bd = 1e9; for (let i = 0; i < T.length; i++) { const d = (T[i].q[0] - g[0]) ** 2 + (T[i].q[1] - g[1]) ** 2; if (d < bd) { bd = d; b = i; } } const d = Math.sqrt(bd); if (d < 1e-6) continue; const n = d < step ? g : lerp(T[b].q, g, step / d); if (!freeSeg(T[b].q, n, obs)) continue; T.push({ q: n, p: b }); if (norm(sub(n, E)) < step && freeSeg(n, E, obs)) { T.push({ q: E, p: T.length - 1 }); break; } } const path = []; if (T[T.length - 1].q === E) for (let i = T.length - 1; i >= 0; i = T[i].p) path.unshift(T[i].q); return { T, path }; };
  const prm = (S, E, obs, seed, n, k = 6) => { const r = LA.rng(seed), P = [S, E]; let c = 0; while (P.length < n + 2 && c++ < 5000) { const q = RQ.map(([a, b]) => a + (b - a) * r()); if (clear2(q, obs) > 0) P.push(q); } const Ed = [], ad = P.map(() => []); P.forEach((p, i) => { P.map((q, j) => [norm(sub(p, q)), j]).filter(z => z[1] !== i && z[0] < 1.3).sort((a, b) => a[0] - b[0]).slice(0, k).forEach(([d, j]) => { if (ad[i].some(z => z[0] === j)) return; if (freeSeg(p, P[j], obs)) { Ed.push([i, j]); ad[i].push([j, d]); ad[j].push([i, d]); } }); }); const g = P.map(() => Infinity), pa = P.map(() => -1), dn = P.map(() => 0); g[0] = 0; for (;;) { let b = -1; g.forEach((v, i) => { if (!dn[i] && v < Infinity && (b < 0 || v < g[b])) b = i; }); if (b < 0 || b === 1) break; dn[b] = 1; ad[b].forEach(([j, d]) => { if (g[b] + d < g[j]) { g[j] = g[b] + d; pa[j] = b; } }); } const path = []; if (g[1] < Infinity) for (let i = 1; i >= 0; i = pa[i]) path.unshift(P[i]); return { P, Ed, path }; };
  /* 随机抄近路：返回每次尝试后的路径 */
  const shortcut = (P, obs, seed, n) => { const r = LA.rng(seed), H = [P]; let Q = P; for (let k = 0; k < n; k++) { const c = [0]; for (let i = 1; i < Q.length; i++) c.push(c[i - 1] + norm(sub(Q[i], Q[i - 1]))); const pick = () => { const s = r() * c[c.length - 1]; let i = 1; while (i < Q.length - 1 && c[i] < s) i++; return { i, s, p: lerp(Q[i - 1], Q[i], clamp((s - c[i - 1]) / ((c[i] - c[i - 1]) || 1), 0, 1)) }; }; let a = pick(), b = pick(); if (a.s > b.s) [a, b] = [b, a]; if (a.i < b.i && freeSeg(a.p, b.p, obs, .05)) Q = [...Q.slice(0, a.i), a.p, b.p, ...Q.slice(b.i)]; H.push(Q); } return H; };
  /* 沿关节空间直线的时间最优（可达性分析，x = 路径速度的平方） */
  const topp = (qA, qB, lim, gr, n = 100) => { const d = sub(qB, qA), P = Object.assign({}, B.P, { g: gr }), ds = 1 / n, K = range(n + 1, i => { const z = B.dyn2(add(qA, scale(d, i / n)), d, P); return [mul(z.M, d), z.c, z.g]; }), iv = (i, x) => { let lo = -1e9, hi = 1e9; for (let j = 0; j < 2; j++) { const m = K[i][0][j], c = K[i][1][j] * x + K[i][2][j]; if (Math.abs(m) < 1e-6) { if (Math.abs(c) > lim[j]) return [1, -1]; continue; } const a = (-lim[j] - c) / m, b = (lim[j] - c) / m; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); } return [lo, hi]; }, bis = (b, ok) => { if (ok(b)) return b; let a = 0; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; ok(m) ? a = m : b = m; } return a; }, mv = range(n + 1, i => bis(400, x => { const [l, h] = iv(i, x); return l <= h; })), X = Array(n + 1).fill(0); for (let i = n - 1; i >= 0; i--) X[i] = bis(mv[i], x => { const [l, h] = iv(i, x); return l <= h && x + 2 * ds * l <= X[i + 1] && x + 2 * ds * h >= 0; }); const x = [0], u = [], t = [0]; for (let i = 0; i < n; i++) { const U = Math.min(iv(i, x[i])[1], (X[i + 1] - x[i]) / 2 / ds); u.push(U); x.push(Math.max(0, x[i] + 2 * ds * U)); t.push(t[i] + 2 * ds / ((Math.sqrt(x[i]) + Math.sqrt(x[i + 1])) || 1e-6)); } return { x, mv, t, T: t[n], tau: u.map((U, i) => [0, 1].map(j => K[i][0][j] * U + K[i][1][j] * x[i] + K[i][2][j])) }; };
  /* ---- 势场 ---- */
  const FO = { one: [[.2, .1, .45]], cup: [[.9, -.75, .28], [1.15, -.25, .28], [1.15, .25, .28], [.9, .75, .28], [.45, .95, .28], [.45, -.95, .28]] }, GOAL = [2.1, .05];
  const force = (p, obs) => { const d = sub(GOAL, p), n = norm(d); let F = scale(d, 1 / Math.max(n, .6)); obs.forEach(o => { const v = sub(p, [o[0], o[1]]), r = norm(v), e = Math.max(.02, r - o[2]); if (e < .5) F = add(F, scale(v, .025 * (1 / e - 2) / e / e / r)); }); return F; };
  const slide = (p, obs) => { const P = [p]; for (let k = 0; k < 500; k++) { const F = force(p, obs), n = norm(F); if (norm(sub(GOAL, p)) < .06) break; p = add(p, scale(F, Math.min(.025, .025 * n) / Math.max(n, 1e-6))); P.push(p); } return P; };
  /* ---- 环境（第 1 步）---- */
  const SH = [['b', -.9, -.75, .55, .3], ['c', .35, -.1, .38], ['b', 1.35, .6, .32, .55]], CAM = [-2.1, 1.35];
  const sdf = p => Math.min(...SH.map(h => { if (h[0] === 'c') return norm(sub(p, [h[1], h[2]])) - h[3]; const x = Math.abs(p[0] - h[1]) - h[3], y = Math.abs(p[1] - h[2]) - h[4]; return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(0, Math.max(x, y)); }));
  const ray = a => { const d = [Math.cos(a), Math.sin(a)]; let r = 0; for (let k = 0; k < 60; k++) { const h = sdf(add(CAM, d, r)); if (h < .004) return r; r += h; if (r > 5.5) return null; } return null; };

  RCI.chapter(12, {
    title: '轨迹规划二：环境、搜索、优化', en: 'Umweltmodell, Suche, Optimierung / Planning and Optimization',
    intro: { need: R`第 5 章的关节空间概念，第 11 章的路径 \(\mathbf x(s)\) 和时间表 \(s(t)\)，点到直线的距离。`, goals: ['比较几种环境模型的优缺点', '会算点到线段的距离，解释包围体', '说清什么是 C 空间，障碍在里面为什么会变形', '手工跑几步 Dijkstra 和 A*，说出 PRM、RRT、势场的思路和短处', '写出轨迹优化的目标函数，解释时间最优轨迹长什么样'] },
    steps: [
      {
        sec: 'A 环境模型', title: '怎么告诉机器人周围有什么',
        why: ['第 11 章假设周围是空的。真实工位有桌子、夹具、人。', '模型选得好，后面的碰撞检查又快又稳。', '日常：同一间屋子可以画成平面图、拍成照片，或列一张家具清单｜工业现场：固定设备用 CAD 模型，来回走动的东西靠相机实时更新'],
        q: '环境用什么形式存进电脑？',
        body: R`<b>环境建模</b>（Umweltmodellierung, environment modelling）的四种常用形式：<table><tr><th>模型</th><th>长处</th><th>短处</th></tr><tr><td>点云 Punktwolke</td><td>传感器直接给</td><td>有噪声，只有表面</td></tr><tr><td>占据栅格 Belegungsgitter</td><td>形状任意，能记"未知"</td><td>占内存，精度 = 格子大小</td></tr><tr><td>几何体（球、盒、网格）</td><td>省内存，精确</td><td>要先识别或手工建</td></tr><tr><td>距离场 Abstandsfeld</td><td>查一次就知道离障碍多远</td><td>要预先计算</td></tr></table>栅格的改进是<b>八叉树</b>（Octree）：空旷处用大格，靠近物体才细分。相机<b>看不见</b>的地方是"未知"，安全起见要当作障碍。`,
        bodyS: '黑屋子里打着手电找路。手电照到的点（点云）很准，但背面一团黑。于是在方格纸上记：<b>空、有东西、没看到</b>。<br>切换四种画法。注意物体背后的灰色：那是相机看不到的地方，不能当成空地走过去。',
        one: '点云、栅格、几何体、距离场：精度、内存、查询速度各有取舍。', next: '有了环境模型，怎么判断手臂离障碍还有多远？',
        ex: { q: R`工位 2 m × 2 m × 2 m，栅格边长 1 cm，每格 1 字节。要多少内存？边长改成 2 cm 呢？`, s: [R`每边 200 格：\(200^3=8\times10^6\)`, R`2 cm：\(100^3=10^6\)`], a: '8 MB；1 MB。格子边长减半，内存变 8 倍' },
        scene: '2d', view: { x: [-2.4, 2.4], y: [-1.75, 1.75] },
        knobs: [{ type: 'chips', k: 'md', label: '模型', opts: [['p', '点云'], ['g', '栅格'], ['b', '几何体'], ['d', '距离场']], val: 'g' }, { k: 'h', label: '格子边长', min: 10, max: 40, step: 5, val: 20, unit: ' cm' }],
        draw(g, s, t) {
          const h = s.h / 100, C = B.memo(s, 'g', s.h, () => { const nx = Math.round(4.6 / h), ny = Math.round(3.4 / h), o = []; range(ny, j => range(nx, i => { const c = [-2.3 + (i + .5) * h, -1.7 + (j + .5) * h], v = sub(c, CAM), r = ray(Math.atan2(v[1], v[0])), occ = sdf(c) < h * .5, vis = r == null || norm(v) < r + h * .7; o.push([c, !vis ? 2 : occ ? 1 : 0]); })); return o; }), R1 = B.memo(s, 'r', 1, () => { const q = LA.rng(3); return range(150, i => { const a = -1.5 + i * 1.75 / 150, r = ray(a); return r == null ? null : add(add(CAM, [Math.cos(a), Math.sin(a)], r + (q() - .5) * .05), [0, 0]); }).filter(Boolean); });
          if (s.md === 'd') { const F = B.memo(s, 'd', 1, () => range(27, j => range(36, i => Math.max(0, Math.min(1.2, sdf([-2.4 + (i + .5) * 4.8 / 36, 1.75 - (j + .5) * 3.5 / 27])))))); g.heat(F, { x: [-2.4, 2.4], y: [-1.75, 1.75], cm: 'blue' }); } if (s.md === 'g') C.forEach(([c, k]) => { if (k) g.rect(c[0] - h / 2, c[1] - h / 2, h * .95, h * .95, { fill: k === 1 ? 'red' : 'gray', fa: k === 1 ? .6 : .3, c: 'transparent', w: 1 }); });
          if (s.md !== 'p') SH.forEach(q => { const o = s.md === 'g' ? { c: 'mut', dash: true, w: 1.2 } : { c: 'ink', w: 2, fill: s.md === 'b' ? 'gold' : undefined, fa: .5 }; if (q[0] === 'c') g.circle(q[1], q[2], q[3], o); else g.rect(q[1] - q[3], q[2] - q[4], 2 * q[3], 2 * q[4], o); }); if (s.md === 'b') { g.text(-.9, -.75, '盒 1', { bold: 1, bg: false }); g.text(.35, -.1, '圆柱', { bold: 1, bg: false }); g.text(1.35, .6, '盒 2', { bold: 1, bg: false }); } if (s.md === 'd') { const a = t * .5, p = [.2 + 1.5 * Math.cos(a), -.05 + 1.2 * Math.sin(a)], d = sdf(p); if (d > .03) { g.circle(...p, d, { c: 'orange', w: 2.5 }); g.dot(...p, { r: 5, c: 'orange' }); g.text(...p, fmt(100 * d, 0) + ' cm', { c: 'orange', bold: 1, dy: -16 }); } }
          if (s.md === 'p' || s.md === 'g') { const n = R1.length, k = Math.floor(clamp(t / 2, 0, 1) * n); if (s.md === 'p') R1.slice(0, k).forEach(p => g.dot(...p, { r: 3, c: 'blue' })); if (k > 0 && k < n) g.line(...CAM, ...R1[k], { c: 'gold', w: 2 }); g.rect(CAM[0] - .12, CAM[1] - .09, .24, .18, { fill: 'purple', c: 'purple' }); g.text(...CAM, '相机', { c: 'purple', bold: 1, fs: 13, dx: 38 }); } s.o = [C.length, C.filter(c => c[1] === 2).length];
        },
        info: s => s.o ? s.md === 'g' ? `${s.o[0]} 格，其中 <b>${s.o[1]}</b> 格"没看到"（灰）` : s.md === 'p' ? '只有朝向相机的那一面有点，背面没有' : s.md === 'b' ? '3 个物体，只存 11 个数' : '橙圈半径 = 查到的距离，圈里保证没有障碍' : ''
      },
      {
        sec: 'A 环境模型', title: '包围体：把手臂当成胶囊',
        why: ['真实连杆有几万个三角面，逐个算距离太慢。', '规划器要检查成千上万个姿势，每次必须在微秒级完成。', '日常：停车时脑子里把车当成一个长方块，不会去想后视镜的弧线｜工业现场：机器人的安全包络、自碰撞检查都用这种简化外形'],
        q: '怎么又快又稳地算出手臂离障碍多远？',
        body: R`用简单形状把零件整个包住，叫<b>包围体</b>（Hüllkörper, bounding volume）：球、盒子、<b>胶囊</b>（Kapsel / capsule，一条线段加半径）。连杆细长，胶囊最合适。<br>线段 AB 到点 P 的距离：\[u=\frac{(\mathbf p-\mathbf a)\cdot(\mathbf b-\mathbf a)}{\|\mathbf b-\mathbf a\|^2},\quad u\leftarrow\min(1,\max(0,u))\]\[\mathbf c=\mathbf a+u(\mathbf b-\mathbf a),\qquad d=\|\mathbf p-\mathbf c\|\]\(u\) 截到 0–1，保证最近点落在线段上。最后减去两边的半径：<b>净距</b> \(=d-r_{\text{杆}}-r_{\text{障碍}}\)。小于 0 就是碰撞。包围体比真实零件大，结果<b>偏保守</b>：可能误报，不会漏报。`,
        bodyS: '给手臂套上充气袖套。只要袖套没碰到东西，里面的胳膊一定没事；袖套碰到了，胳膊倒不一定碰到，但<b>宁可多躲一点</b>。<br>拖动红球靠近手臂：橙线始终连着最近的两点。变红就是袖套碰到了。',
        one: '净距 = 点到线段的距离 − 两边的半径；小于 0 即碰撞。', next: '每个姿势都能判断撞不撞了。所有姿势放在一起，是什么样子？',
        ex: { q: R`连杆从 (0,0) 到 (2,1) m，半径 0.1 m；障碍球心 (1,2)，半径 0.3 m。求净距。`, s: [R`\(u=(1\cdot2+2\cdot1)/(4+1)=0.8\)，在 0–1 之间`, R`\(\mathbf c=(1.6,\ 0.8)\)`, R`\(d=\sqrt{0.6^2+1.2^2}=1.342\)`, R`\(1.342-0.1-0.3\)`], a: '0.942 m，安全' },
        scene: '2d', view: { x: [-1.9, 2.3], y: [-1.2, 2.2] }, drag: '拖动红色障碍',
        knobs: [{ k: 'q1', label: R`\(q_1\)`, min: -30, max: 180, step: 5, val: 35, fmt: D }, { k: 'q2', label: R`\(q_2\)`, min: -150, max: 150, step: 5, val: 45, fmt: D }, { k: 'rr', label: '袖套半径', min: 5, max: 25, step: 1, val: 12, unit: ' cm' }],
        init(s) { s.p = [1.35, .35]; },
        draw(g, s, t) {
          const p = B.fk([rad(s.q1), rad(s.q2)], ARM), r = s.rr / 100, Z = [pSeg(s.p, p[0], p[1]), pSeg(s.p, p[1], p[2])], k = Z[0].d < Z[1].d ? 0 : 1, z = Z[k], c = z.d - r - .2, col = c < 0 ? 'red' : c < .1 ? 'gold' : 'green'; g.grid(.5); range(2, i => { const a = p[i], b = p[i + 1], e = unit(sub(b, a)), n = scale([-e[1], e[0]], r), h = Math.atan2(e[1], e[0]); g.poly([...range(13, j => add(b, scale([Math.cos(h - PI / 2 + j * PI / 12), Math.sin(h - PI / 2 + j * PI / 12)], r))), ...range(13, j => add(a, scale([Math.cos(h + PI / 2 + j * PI / 12), Math.sin(h + PI / 2 + j * PI / 12)], r)))], { fill: i === k ? col : 'sky', fa: .22, c: i === k ? col : 'sky', w: 2 }); }); B.arm2(g, p, { w: 9 }); g.circle(...s.p, .2, { fill: 'red', fa: .5, c: 'red' }); g.line(...z.c, ...s.p, { c: 'orange', w: 3 }); g.dot(...z.c, { r: 5, c: 'orange' }); g.handle('o', s.p, { c: 'red', r: 7, label: '障碍', min: [-1.8, -1], max: [2.2, 2.1] }); s.o = [z, c, k];
        },
        info: s => s.o ? `最近的是杆 ${s.o[2] + 1}，u = ${fmt(s.o[0].u)}，d = ${fmt(s.o[0].d)}，净距 <b>${fmt(s.o[1])}</b> m${s.o[1] < 0 ? '：碰撞' : ''}` : ''
      },
      {
        sec: 'A 环境模型', title: 'C 空间：机器人缩成一个点',
        g: { q: '桌面上有一个小圆障碍。换到"以两个关节角为坐标"的平面里，会撞上它的姿势组成什么形状？', o: ['还是一个一样的小圆', '一条又长又弯的带子', '一个方方正正的矩形'], a: 1, why: '同一个障碍，手臂可以用很多姿势碰到：伸直用末端碰，弯着用小臂中段碰。这些角度组合连成一条弯曲的带。' },
        why: ['在普通空间里规划，要同时照看整条手臂的每个部位，很乱。', '换到关节角的平面，机器人只是一个点，问题变成"给一个点找路"。', '日常：在地图上找路时，人就是一个点，不用管手脚怎么摆｜工业现场：所有主流规划软件内部都在这个空间里搜索'],
        q: '整条手臂的避障，怎样变成一个点的避障？',
        body: R`<b>构型空间 / C 空间</b>（Konfigurationsraum, configuration space）：以全部关节变量 \(\mathbf q=(q_1,\dots,q_n)\) 为坐标的空间。一个点 = 整台机器人的一个姿势；一条曲线 = 一段完整的动作。<br>会碰撞的姿势组成<b>禁区</b> \(\mathcal C_{\text{obst}}\)，其余是<b>自由空间</b> \(\mathcal C_{\text{frei}}\)。规划问题写成一句话：在 \(\mathcal C_{\text{frei}}\) 里，从 \(\mathbf q_{\text{起}}\) 连一条线到 \(\mathbf q_{\text{终}}\)。<br>禁区的形状写不出公式，只能<b>逐点检查</b>：给一个 \(\mathbf q\)，算正运动学，再用上一步的净距判断。`,
        bodyS: '夹娃娃机有两根摇杆。把"摇杆 1 的位置"和"摇杆 2 的位置"画成横纵坐标，整台机器此刻的状态就是<b>一个点</b>。哪些组合会撞，涂成红色。<br>拖动右边的点，左边的手臂跟着动；点一进红区，手臂就碰到障碍。',
        one: 'C 空间里机器人是一个点，障碍变成弯曲的禁区。', next: '地图有了，怎样在上面找路？',
        note: '这里两个关节都有限位（图的边框），所以没有画"转过 360° 又回来"的情况。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '拖动右图里的点',
        knobs: [{ type: 'chips', k: 'ob', label: '障碍', opts: [[1, '一个'], [3, '三个'], [0, '一个，靠近底座']], val: 1 }],
        init(s) { s.p = [.35, -.6]; },
        draw(g, s, t) { const obs = s.ob === 0 ? [[.45, .6, .2]] : OBS.slice(0, s.ob), A = armW(g, [0, 0, .5, 1], obs, '真实空间'), C = cPanel(g, s, [.52, 0, 1, 1], obs, 'C 空间'), c = clear2(s.p, obs); drawArm(A, s.p, { c: c < 0 ? 'red' : 'blue' }); if (!s.locked) C.handle('q', s.p, { c: c < 0 ? 'red' : 'purple', r: 11, label: '整条手臂', min: [RQ[0][0], RQ[1][0]], max: [RQ[0][1], RQ[1][1]] }); else C.text(1.1, 0, '先猜一猜禁区的形状', { c: 'mut' }); s.o = c; },
        info: s => s.locked ? '' : `\\(\\mathbf q\\) = (${fmt(deg(s.p[0]), 0)}°, ${fmt(deg(s.p[1]), 0)}°)，净距 ${fmt(s.o || 0)} m → <b>${s.o < 0 ? '碰撞' : '安全'}</b>`
      },
      {
        sec: 'B 搜索', title: 'Dijkstra：水波一样扩散',
        why: ['把空间切成格子，找路就变成"图上找最短路"，这是计算机的老本行。', '后面的 A* 只在它身上改一行。', '日常：往池塘扔块石头，水波最先碰到的地方就是最近的｜工业现场：移动机器人的全局路径规划，栅格上的最短路是标配'],
        q: '格子地图上，怎样保证找到最短的路？',
        body: R`把自由格当<b>节点</b>（Knoten），相邻格连一条<b>边</b>（Kante），边长是代价。\(g(n)\) 记"从起点到 \(n\) 目前已知的最小代价"。<b>Dijkstra 算法</b>：<ol><li>\(g(\text{起点})=0\)，其余 \(\infty\)；起点放进<b>待处理表</b>（open list）</li><li>取出 \(g\) 最小的节点 \(n\)，它的最短路已确定</li><li>对每个邻居 \(m\)：若 \(g(n)+\text{边长}\lt g(m)\)，更新 \(g(m)\)，记下"从 \(n\) 来"，放进表</li><li>重复，直到取出终点；沿"从哪来"倒推出路径</li></ol>边长非负时，结果保证最短。`,
        bodyS: '往迷宫起点倒水，水一格一格漫开，每格记下"水是从哪边流来的"。水碰到终点那一刻，顺着来路倒推回去，就是最短的路。<br>颜色越浓，表示离起点越远。注意它<b>朝所有方向</b>都漫，连反方向也不放过。点格子可以加墙或拆墙。',
        one: '总是先处理离起点最近的节点，保证最短，但四面八方都搜。', next: '明知道终点在右边，为什么还往左搜？',
        scene: '2d', view: { x: [-.5, 24.5], y: [-.5, 16.5] }, drag: '点格子：加墙 / 拆墙',
        knobs: [{ type: 'button', label: '从头再放', on(s) { s.re = 1; } }],
        init(s) { s.m = MAP.map(r => r.slice()); s.S = [4, 6]; s.E = [21, 7]; s.v = 0; s.t0 = 0; },
        tap(g, s, [x, y]) { const X = Math.floor(x), Y = Math.floor(y); if (s.m[Y] && s.m[Y][X] != null && !(X === s.S[0] && Y === s.S[1]) && !(X === s.E[0] && Y === s.E[1])) { s.m[Y][X] ^= 1; s.v++; s.re = 1; } },
        draw(g, s, t) { if (s.re) { s.t0 = t; s.re = 0; } const R1 = B.memo(s, 'R', s.v, () => gridSearch(s.m, s.S, s.E, 'd')), k = Math.floor((t - s.t0) * 90); gridDraw(g, s.m, R1, k, s.S, s.E); s.o = [Math.min(k, R1.ord.length), R1.path.length - 1, k >= R1.ord.length]; },
        info: s => s.o ? `已处理 <b>${s.o[0]}</b> 格${s.o[2] ? s.o[1] > 0 ? `，最短路 ${s.o[1]} 步` : '，没有路' : ''}` : ''
      },
      {
        sec: 'B 搜索', title: 'A*：带着方向感去搜',
        why: ['Dijkstra 不知道终点在哪个方向，白搜了大半张图。', '加一个"估计还剩多远"，搜索量常常降到几分之一，结果仍然最短。', '日常：去市中心，先试朝市中心方向的路｜工业现场：游戏、导航、仓库机器人里用得最多的就是它'],
        q: '怎样让搜索偏向终点，又不丢掉最短的保证？',
        body: R`排序依据从 \(g\) 换成\[f(n)=\underbrace{g(n)}_{\text{已走}}+\underbrace{h(n)}_{\text{估计还剩}}\]\(h\) 叫<b>启发函数</b>（Heuristik, heuristic）。只要 \(h\) <b>从不高估</b>真实剩余代价（zulässig，可采纳），A* 就保证最短。只能上下左右走时用\[h=|x-x_{\text{终}}|+|y-y_{\text{终}}|\]可以斜走或连续移动时用直线距离。三种情况放在一起：\(h=0\) 就是 Dijkstra；只看 \(h\) 不看 \(g\) 是<b>贪心搜索</b>，快但不保证最短。`,
        bodyS: '找朋友家：Dijkstra 是把每条街都问一遍；贪心是埋头朝着他家方向冲，碰到死胡同再绕出来；A* 是两样都算：<b>已经走了多远 + 大概还剩多远</b>。<br>三种都放一遍，比较蓝色面积和红线步数。贪心处理的格子最少，路却绕了。',
        one: R`\(f=g+h\)；\(h\) 不高估就保证最短，而且少搜很多。`, next: '两个关节能切格子，六个关节呢？',
        ex: { q: R`5 列 3 行的格子，左下角是 (0,0)。墙在 (2,0) 和 (2,1)。起点 (0,1)，终点 (4,1)，只能上下左右。算出前三个被处理的节点和最短路长度。`, s: [R`起点：\(g=0,h=4,f=4\)`, R`它的邻居：(1,1) \(f=1+3=4\)；(0,2)、(0,0) 都是 \(1+5=6\) → 处理 (1,1)`, R`(1,1) 右边是墙；(1,2)、(1,0) 都是 \(g=2,h=4,f=6\)。\(f\) 相同取 \(g\) 大的，先处理 (1,2)`, '往后 (2,2)、(3,2)、(4,2)、(4,1)'], a: '(0,1) → (1,1) → (1,2)…；最短 6 步，共处理 7 个节点；Dijkstra 要处理 11 个' },
        scene: '2d', view: { x: [-.5, 24.5], y: [-.5, 16.5] }, drag: '点格子：加墙 / 拆墙',
        knobs: [{ type: 'chips', k: 'md', label: '算法', opts: [['d', 'Dijkstra'], ['a', 'A*'], ['g', '贪心']], val: 'a', on(v, s) { s.re = 1; } }, { type: 'button', label: '从头再放', on(s) { s.re = 1; } }],
        init(s) { s.m = MAP.map(r => r.slice()); s.S = [4, 6]; s.E = [21, 7]; s.v = 0; s.t0 = 0; },
        tap(g, s, [x, y]) { const X = Math.floor(x), Y = Math.floor(y); if (s.m[Y] && s.m[Y][X] != null && !(X === s.S[0] && Y === s.S[1]) && !(X === s.E[0] && Y === s.E[1])) { s.m[Y][X] ^= 1; s.v++; s.re = 1; } },
        draw(g, s, t) { if (s.lm !== s.md) { s.lm = s.md; s.re = 1; } if (s.re) { s.t0 = t; s.re = 0; } const A = B.memo(s, 'R', s.v, () => ['d', 'a', 'g'].reduce((o, m) => { o[m] = gridSearch(s.m, s.S, s.E, m); return o; }, {})), k = Math.floor((t - s.t0) * 60); gridDraw(g, s.m, A[s.md], k, s.S, s.E); s.o = A; },
        info: s => s.o ? '处理格数 / 路长：' + [['d', 'Dijkstra'], ['a', 'A*'], ['g', '贪心']].map(([m, n]) => `${s.md === m ? '<b>' : ''}${n} ${s.o[m].ord.length} / ${s.o[m].path.length - 1}${s.md === m ? '</b>' : ''}`).join('，') : ''
      },
      {
        sec: 'B 搜索', title: '概率路线图 PRM：撒点连线',
        g: { q: '六轴机器人，每个关节只切成 100 格。C 空间一共多少格？', o: ['600', '一万', '一万亿'], a: 2, why: '100⁶ = 10¹²，一万亿格。每微秒查一格也要 11 天多。维数一高，切格子这条路就走不通，叫"维数灾难"。' },
        why: ['切格子的办法，关节一多还行不行，要先算一笔账。', '随机撒点不需要覆盖每个角落，只要够连通就行。', '日常：画地铁图不用标出每条街，标出站点和连线就能出行｜工业现场：同一工位反复规划时，路线图建一次可以一直用'],
        q: '不切格子，怎样在高维空间里找路？',
        body: R`<b>概率路线图</b>（Probabilistic Roadmap, PRM），两个阶段：<ol><li><b>建图</b>：在 C 空间随机撒 \(N\) 个点，丢掉碰撞的；每个点和最近的 \(k\) 个邻居试着连线，连线上隔一小段查一次碰撞，全程安全才保留</li><li><b>查询</b>：把起点、终点接进图，用 Dijkstra 或 A* 找路</li></ol>性质是<b>概率完备</b>（probabilistisch vollständig, probabilistically complete）：有路的话，点越多，找到的概率越趋近 1。但有限时间内没找到，<b>不能</b>证明没有路。弱点是<b>狭窄通道</b>：随机点很难正好落进去。`,
        bodyS: '在陌生山区建路标：随便撒一批人出去，掉进悬崖的不算；剩下的人互相喊话，<b>能直接走过去的就拉一根绳</b>。最后要从 A 到 B，顺着绳子走就行。<br>点太少时绳网断成几块，起点和终点连不上；慢慢加点，网才连通。',
        one: '随机撒点、就近连线，再在图上搜；点够多就能找到。', next: '如果只规划一次，还值得先建整张图吗？',
        ex: { q: R`一条直线连接，长 1.2 rad，每 0.05 rad 检查一次碰撞，每次 20 μs。120 个点、每点试 6 个邻居，建图大约多久？`, s: [R`每条线 \(1.2/0.05=24\) 段，25 次检查`, R`最多 \(120\times6=720\) 条：\(720\times25=18000\) 次`, R`\(18000\times20\,\mu\text{s}\)`], a: '约 0.36 s。时间几乎全花在碰撞检查上' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'n', label: '撒多少点', min: 20, max: 160, step: 10, val: 30 }, { k: 'sd', label: '换一批随机点', min: 1, max: 9, step: 1, val: 4, fmt: v => '第 ' + v + ' 批' }],
        draw(g, s, t) { const Rm = B.memo(s, 'R', [s.n, s.sd], () => prm(QS, QE, OBS, s.sd, s.n)), A = armW(g, [0, 0, .46, 1], OBS, '真实空间'), C = cPanel(g, s, [.48, 0, 1, 1], OBS, 'C 空间里的路线图'), ok = Rm.path.length > 1, z = ok ? clamp((t % 5 - .5) / 3.5, 0, 1) : 0, q = ok ? along(Rm.path, z) : QS; if (!s.locked) { Rm.Ed.forEach(([i, j]) => C.line(...Rm.P[i], ...Rm.P[j], { c: 'sky', w: 1, a: .7 })); Rm.P.forEach((p, i) => { if (i > 1) C.dot(...p, { r: 2.5, c: 'blue' }); }); if (ok) C.path(Rm.path, { c: 'orange', w: 4 }); C.dot(...q, { r: 7, c: 'purple', ring: 'white' }); } C.dot(...QS, { r: 8, c: 'green', ring: 'white' }); C.dot(...QE, { r: 8, c: 'red', ring: 'white' }); drawArm(A, QS, { c: 'green', a: .25, w: 8 }); drawArm(A, QE, { c: 'red', a: .25, w: 8 }); drawArm(A, s.locked ? QS : q); s.o = [Rm.Ed.length, ok ? plen(Rm.path) : 0]; },
        info: s => s.o && !s.locked ? `${s.o[0]} 条连线，${s.o[1] ? `找到路，长 <b>${fmt(s.o[1], 1)}</b> rad` : '<b>还没连通</b>，加点或换一批试试'}` : ''
      },
      {
        sec: 'B 搜索', title: '快速扩展随机树 RRT',
        why: ['PRM 先建整张图。只走一次的任务，不值得。', 'RRT 从起点往外长，边长边找，长到终点就停。', '日常：藤蔓从根部往有空隙的地方伸，碰到墙就换个方向｜工业现场：抓取、上下料这类单次规划，常用它和它的改进版'],
        q: '只要一条路，怎样边探索边找？',
        body: R`<b>Rapidly-exploring Random Tree</b>，每一轮：<ol><li>随机取一个点 \(\mathbf q_{\text{rand}}\)（以小概率直接取终点，叫 goal bias）</li><li>找树上离它最近的节点 \(\mathbf q_{\text{near}}\)</li><li>从 \(\mathbf q_{\text{near}}\) 朝它走一小步 \(\varepsilon\)，得 \(\mathbf q_{\text{new}}\)</li><li>这一小段安全就加进树，否则丢掉</li></ol>离终点一步之内就连上，沿父节点倒推。它天然往<b>没去过的大片空地</b>长，因为那里的随机点最多。同样概率完备。路径通常弯弯曲曲，<b>不是最短</b>；改进版 RRT* 会不断重新接线，随点数增加趋近最短。`,
        bodyS: '在黑暗的大厅里摸索：随便指一个方向，从已经站着人的地方里挑<b>离它最近的那个人</b>，让他朝那边伸一步，站上一个新人。碰墙就算了，再指下一个方向。<br>看树怎样很快铺满空地，绕过红色禁区。',
        one: '随机指方向，最近的枝条往那边长一步；快，但不求最短。', next: '有没有不搜索、直接"流"向目标的办法？',
        ex: { q: R`树上有节点 A(0,0)、B(1,0.5)、C(0.4,1.2)，随机点 (1.4,1.7)，步长 0.2。求新节点。`, s: [R`到 A：\(\sqrt{1.96+2.89}=2.20\)；到 B：\(\sqrt{0.16+1.44}=1.26\)；到 C：\(\sqrt{1+0.25}=1.12\) → 最近是 C`, R`方向 \((1,0.5)/1.118=(0.894,0.447)\)`, R`\((0.4,1.2)+0.2\,(0.894,0.447)\)`], a: '(0.579, 1.289)，检查这一小段不碰撞后加入，父节点是 C' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'sd', label: '随机种子', min: 1, max: 9, step: 1, val: 6 }, { k: 'bi', label: '朝终点的概率', min: 0, max: 40, step: 5, val: 10, fmt: v => v + '%' }],
        draw(g, s, t) { const Tr = B.memo(s, 'R', [s.sd, s.bi], () => rrt(QS, QE, OBS, s.sd, .22, s.bi / 100, 1200)), key = s.sd + ',' + s.bi; if (s.key !== key) { s.key = key; s.t0 = t; } const n = Tr.T.length, tg = Math.min(5, n / 45), u = t - s.t0, k = Math.min(n, Math.floor(u / tg * n) + 1), ok = Tr.path.length > 1, dn = k >= n && ok, z = dn ? clamp(((u - tg) % 5 - .4) / 3.6, 0, 1) : 0, q = dn ? along(Tr.path, z) : Tr.T[k - 1].q, A = armW(g, [0, 0, .46, 1], OBS, '真实空间'), C = cPanel(g, s, [.48, 0, 1, 1], OBS, 'C 空间里的树'); Tr.T.slice(1, k).forEach(e => C.line(...Tr.T[e.p].q, ...e.q, { c: 'blue', w: 1.3, a: .75 })); if (dn) C.path(Tr.path, { c: 'orange', w: 4 }); C.dot(...QS, { r: 8, c: 'green', ring: 'white' }); C.dot(...QE, { r: 8, c: 'red', ring: 'white' }); C.dot(...q, { r: 6, c: 'purple', ring: 'white' }); drawArm(A, QE, { c: 'red', a: .25, w: 8 }); drawArm(A, q, { a: dn ? undefined : .8 }); s.o = [k, dn ? plen(Tr.path) : 0, k >= n && !ok]; },
        info: s => s.o ? `树上 ${s.o[0]} 个节点${s.o[1] ? `，找到路，长 <b>${fmt(s.o[1], 1)}</b> rad` : s.o[2] ? '，次数用完还没找到' : ''}` : ''
      },
      {
        sec: 'B 搜索', title: '势场法：目标吸引，障碍排斥',
        g: { q: '目标吸引机器人，障碍排斥机器人，顺着合力走。这种办法一定能到达目标吗？', o: ['一定，目标处势能最低', '不一定，可能停在半路', '排斥力够大就一定能到'], a: 1, why: '在凹形障碍里，吸引和排斥正好抵消的地方也会停下来。那里是局部最低点，不是全局最低点。加大排斥也无济于事。所以它常和全局规划搭配：全局给路线，势场管临时躲避。' },
        why: ['搜索要算一阵子。人突然伸手过来时，得在毫秒内躲开。', '势场每个周期只要算一次力，适合实时避障。', '日常：磁铁一吸一推，带着小铁球走｜工业现场：协作机器人临时避让突然伸过来的手'],
        q: '怎样用一个力同时表达"去那里"和"别碰这个"？',
        body: R`造一个势能 \(U=U_{\text{吸}}+U_{\text{斥}}\)，沿 \(\mathbf F=-\nabla U\) 走（<b>Potentialfeldmethode</b>, potential field）：\[\mathbf F_{\text{吸}}=k_a(\mathbf x_{\text{终}}-\mathbf x)\]\[F_{\text{斥}}=\begin{cases}k_r\Big(\dfrac1d-\dfrac1{d_0}\Big)\dfrac1{d^2}&d\le d_0\\0&d\gt d_0\end{cases}\]\(d\) 是到障碍的距离，\(d_0\) 是影响范围；排斥力指向离开障碍的方向。机械臂上，对连杆的危险点算出力，再用第 10 章的 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\) 换成关节力矩。主要毛病是<b>局部极小</b>（lokales / local minimum）。`,
        bodyS: '把地面捏成一个斜坡：目标在最低处，障碍是<b>小土包</b>。放一颗弹珠，它自己滚过去，绕开土包。可要是障碍围成一个口袋，弹珠滚进去就<b>出不来</b>。<br>切到"凹形障碍"，从左边放手，看它停在哪。换个起点再试。',
        one: '吸引 + 排斥，算得极快，但会困在局部极小。', next: '搜到的路弯弯曲曲，怎么修得又短又顺？',
        ex: { q: R`\(k_r=0.01\) N·m³，\(d_0=0.5\) m。距离 0.2 m 时排斥力多大？0.6 m 时呢？`, s: [R`\(\frac1{0.2}-\frac1{0.5}=5-2=3\)`, R`\(0.01\times3\times\frac{1}{0.04}\)`], a: '0.75 N；0.6 m > 0.5 m，为 0' },
        scene: '2d', view: { x: [-2.4, 2.5], y: [-1.75, 1.75] }, drag: '拖动起点',
        knobs: [{ type: 'chips', k: 'ob', label: '障碍', opts: [['one', '单个圆'], ['cup', '凹形']], val: 'one' }],
        init(s) { s.p = [-1.9, .1]; },
        draw(g, s, t) { const obs = FO[s.ob], F = B.memo(s, 'F', s.ob, () => { const o = []; range(17, i => range(12, j => { const p = [-2.25 + i * .28, -1.6 + j * .29]; if (obs.some(q => norm(sub(p, [q[0], q[1]])) < q[2] + .04)) return; const f = force(p, obs), n = norm(f); o.push([p, scale(f, .17 / Math.max(n, .5))]); })); return o; }), P = B.memo(s, 'P', [s.ob, s.p], () => slide(s.p, obs)); if (!s.locked) F.forEach(([p, f]) => { g.line(...p, ...add(p, f), { c: 'sky', w: 1.6 }); g.dot(...add(p, f), { r: 2, c: 'sky' }); }); obs.forEach(o => g.circle(o[0], o[1], o[2], { fill: 'red', fa: .5, c: 'red' })); const k = s.locked ? 0 : Math.min(P.length - 1, Math.floor((t % 7) / 5 * Math.max(P.length, 160))); if (k > 0) g.path(P.slice(0, k + 1), { c: 'orange', w: 4 }); g.cross(...GOAL, { c: 'green', r: 10, w: 4 }); g.text(...GOAL, '目标', { c: 'green', bold: 1, dy: -20 }); g.handle('p', s.p, { c: 'purple', r: 9, label: '起点', min: [-2.3, -1.6], max: [-.4, 1.6] }); g.dot(...P[k], { r: 10, c: 'blue', ring: 'white' }); const e = norm(sub(P[P.length - 1], GOAL)); s.o = e; if (k === P.length - 1 && e > .1) g.text(...P[k], '困住了', { c: 'red', bold: 1, dy: -22, tag: true }); },
        info: s => s.o != null && !s.locked ? s.o < .1 ? '到达目标' : `停在离目标 <b>${fmt(s.o)}</b> m 处：这里合力为零` : ''
      },
      {
        sec: 'C 优化', title: '抄近路：给搜到的路修形',
        why: ['PRM、RRT 找到的路拐来拐去，照着走又慢又抖。', '几行代码的后处理，常能砍掉一小半长度。', '日常：在草地上踩出的小径总比规划的石板路直｜工业现场：规划软件出结果前几乎都要做这一步'],
        q: '怎样把弯弯绕绕的路变短变顺？',
        body: R`<b>抄近路</b>（shortcutting）：<ol><li>在路径上随机取两点 a、b</li><li>检查 a 到 b 的<b>直线段</b>是否全程安全</li><li>安全就用直线替换中间那一段；重复若干次</li></ol>每次替换只会变短，不会变长。之后再做<b>光滑</b>（Glättung）：拐角抹圆，或用样条拟合（第 11 章），光滑后要<b>重新检查碰撞</b>。<br>它只能把这条路"拉紧"，不能翻到障碍的另一侧去：绕上方的路，拉紧后仍在上方。`,
        bodyS: '把搜到的路想成一根松松垮垮的绳子，绕在几根柱子之间。抓住两处一拉，中间就<b>绷直</b>了；碰到柱子就绷不动，只好贴着走。<br>拖动"尝试次数"：一开始缩得很快，后来几乎不变，绳子已经绷紧。',
        one: '随机取两点，直线安全就替换；只变短，不换边。', next: '能不能把"短、顺、远离障碍"写成一个目标，直接优化？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'n', label: '尝试次数', min: 0, max: 80, step: 2, val: 0 }, { k: 'sd', label: '原始路径（种子）', min: 1, max: 9, step: 1, val: 3 }],
        draw(g, s, t) { const H = B.memo(s, 'H', s.sd, () => { const r = rrt(QS, QE, OBS, s.sd, .22, .08, 1500); return shortcut(r.path.length ? r.path : [QS, QE], OBS, 5, 80); }), P = H[s.n], A = armW(g, [0, 0, .46, .62], OBS, '真实空间'), C = cPanel(g, s, [.48, 0, 1, 1], OBS, 'C 空间：灰为原路，橙为修后'); C.path(H[0], { c: 'gray', w: 3, a: .7 }); C.path(P, { c: 'orange', w: 4 }); P.forEach(p => C.dot(...p, { r: 3.5, c: 'orange' })); const q = along(P, clamp((t % 5 - .5) / 3.8, 0, 1)); C.dot(...QS, { r: 8, c: 'green', ring: 'white' }); C.dot(...QE, { r: 8, c: 'red', ring: 'white' }); C.dot(...q, { r: 7, c: 'purple', ring: 'white' }); drawArm(A, QE, { c: 'red', a: .25, w: 8 }); drawArm(A, q); B.plot(g, [0, .64, .46, 1], { title: '路径长度 / rad', x: [0, 80], y: [0, 9], xt: [0, 20, 40, 60, 80], yt: [0, 3, 6, 9], xl: '尝试次数', series: [{ pts: H.map((h, i) => [i, plen(h)]), c: 'blue', w: 3 }] }).dot(s.n, plen(P), { r: 6, c: 'red', ring: 'white' }); s.o = [plen(H[0]), plen(P), P.length]; },
        info: s => s.o ? `长度 ${fmt(s.o[0])} → <b>${fmt(s.o[1])}</b> rad，拐点剩 ${s.o[2] - 2} 个` : ''
      },
      {
        sec: 'C 优化', title: '轨迹优化：把愿望写成代价',
        why: ['抄近路只管长度。实际还想离障碍远、动作顺、省力。', '写成一个数（代价），让计算机自己把它变小。', '日常：选路线时你心里也在加权：时间、过路费、好不好开｜工业现场：点焊机器人几百个动作，优化后节拍能省出一截'],
        q: '怎样同时照顾长度、平滑和安全距离？',
        body: R`把路径离散成 \(N\) 个点 \(\mathbf x_0,\dots,\mathbf x_N\)，两端固定，定义<b>代价函数</b>（Gütefunktional, cost function）：\[J=\underbrace{\sum_i\|\mathbf x_{i+1}-\mathbf x_i\|^2}_{\text{短而匀}}+w\underbrace{\sum_i\max(0,\ d_0-d(\mathbf x_i))^2}_{\text{离障碍太近就罚}}\]<b>梯度下降</b>（Gradientenabstieg, gradient descent）：每一步往代价下降最快的方向挪\[\mathbf x_i\leftarrow\mathbf x_i-\alpha\,\frac{\partial J}{\partial\mathbf x_i}\]可以再加入力矩平方 \(\int\boldsymbol\tau^{\top}\boldsymbol\tau\,dt\)、时间、加加速度。同样会停在<b>局部极小</b>：结果取决于初始路径在障碍的哪一侧。所以常先用 RRT 找一条，再拿它当起点来优化。`,
        bodyS: '一串用橡皮筋连起来的珠子，两头钉住。橡皮筋想缩短，障碍周围有一圈<b>弹性护垫</b>把珠子往外推。松手后，珠子自己抖几下，停在两股力气平衡的位置。<br>换初始路径：从上面开始就停在上面，从下面开始就停在下面。',
        one: '代价 = 短而匀 + 安全；梯度下降只保证局部最好。', next: '路径定了，最快多久能走完？',
        ex: { q: R`一维例子：两端固定在 0 和 4，中间点在 \(x=1\)，代价 \(J=x^2+(4-x)^2\)（两段长度的平方和），步长 \(\alpha=0.1\)。走一步。`, s: [R`\(J(1)=1+9=10\)`, R`\(\dfrac{dJ}{dx}=2x-2(4-x)=-4\)`, R`\(x\leftarrow1-0.1\times(-4)=1.4\)`, R`\(J(1.4)=1.96+6.76=8.72\)`], a: 'x = 1.4，代价从 10 降到 8.72；最优是正中间 x = 2（代价 8）' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'ini', label: '初始路径', opts: [['u', '从上方'], ['l', '从下方'], ['s', '直线']], val: 'u' }, { k: 'w', label: '安全的权重', min: 0, max: 20, step: 1, val: 6 }],
        draw(g, s, t) { const O = [[-.35, .15, .55], [.95, -.55, .4]], d0 = .35, N = 26, H = B.memo(s, 'H', [s.ini, s.w], () => { const f = z => s.ini === 's' ? 0 : (s.ini === 'u' ? 1.5 : -1.5) * Math.sin(PI * z) + .18 * Math.sin(19 * z), X = range(N + 1, i => [-2 + 4 * i / N, f(i / N)]), c = p => { let v = 0, G = [0, 0]; O.forEach(o => { const a = sub(p, [o[0], o[1]]), r = norm(a) || 1e-6, d = r - o[2]; if (d < d0) { v += (d0 - d) ** 2; G = add(G, scale(a, -2 * (d0 - d) / r)); } }); return [v, G]; }, out = []; let P = X; for (let k = 0; k <= 400; k++) { if (k % 4 === 0) out.push({ P, L: plen(P), J: P.slice(1).reduce((q, p, i) => q + dot(sub(p, P[i]), sub(p, P[i])), 0) + s.w * P.reduce((q, p) => q + c(p)[0], 0), m: Math.min(...P.map(p => Math.min(...O.map(o => norm(sub(p, [o[0], o[1]])) - o[2])))) }); P = P.map((p, i) => i === 0 || i === N ? p : sub(p, scale(add(scale(sub(scale(p, 2), add(P[i - 1], P[i + 1])), 2), scale(c(p)[1], s.w)), Math.min(.12, .7 / (4 + s.w))))); } return out; }), key = s.ini + s.w; if (s.key !== key) { s.key = key; s.t0 = t; } const k = Math.min(100, Math.floor(Math.max(0, t - s.t0 - .4) * 25)), z = H[k], A = g.panel(0, 0, .62, 1, { x: [-2.25, 2.25], y: [-1.85, 1.85], free: false, title: '第 ' + k * 4 + ' 次迭代' }); O.forEach(o => { A.circle(o[0], o[1], o[2] + d0, { fill: 'gold', fa: .16, c: 'gold', dash: true }); A.circle(o[0], o[1], o[2], { fill: 'red', fa: .5, c: 'red' }); }); A.path(H[0].P, { c: 'gray', w: 2, dash: true }); A.path(z.P, { c: z.m < 0 ? 'red' : 'blue', w: 4 }); z.P.forEach(p => A.dot(...p, { r: 3.5, c: 'blue' })); A.dot(...z.P[0], { r: 9, c: 'green', ring: 'white' }); A.dot(...z.P[N], { r: 9, c: 'red', ring: 'white' }); const m = Math.max(1, Math.ceil(H[0].J)); B.plot(g, [.64, 0, 1, 1], { title: '代价 J', x: [0, 400], y: [0, m], xt: [0, 200, 400], yt: range(6, i => m * i / 5), xl: '迭代次数', series: [{ pts: H.map((h, i) => [i * 4, h.J]), c: 'purple', w: 3, to: k * 4 }] }); s.o = z; },
        info: s => s.o ? `长度 ${fmt(s.o.L)} m，最小净距 <b>${fmt(s.o.m)}</b> m${s.o.m < 0 ? '：穿过了障碍，权重太小或初始路径不好' : ''}` : ''
      },
      {
        sec: 'C 优化', title: '时间最优：最快能走多快',
        g: { q: '沿一条固定路径，在力矩上限内走得最快。过程中各电机的力矩会怎样？', o: ['各电机都只用到上限的一半左右', '几乎每一刻都有电机顶着上限', '所有电机从头到尾全部顶着上限'], a: 1, why: '如果某一刻谁都没到上限，就还能再加速一点，说明不是最快。但路径把各关节绑在一起，只有一个自由度可调，所以通常只有一个能顶满。' },
        why: ['第 11 章的梯形速度用固定的限速，姿势不同时有余量没用上。', '把真正的力矩上限放进来，能算出理论最短节拍。', '日常：赶时间开车，快到什么程度由车的性能决定｜工业现场：冲压线上下料，节拍少 0.1 s 一年就多出几万件'],
        q: '给定路径和力矩上限，最短时间是多少？',
        body: R`路径 \(\mathbf q(s)\) 固定，把 \(\dot{\mathbf q}=\mathbf q'\dot s\)、\(\ddot{\mathbf q}=\mathbf q'\ddot s+\mathbf q''\dot s^2\) 代入运动方程，每个关节变成\[\tau_i=m_i(s)\,\ddot s+c_i(s)\,\dot s^2+g_i(s),\qquad|\tau_i|\le\tau_{\max,i}\]整台机器人只剩<b>一个</b>自由度 \(s\)。在<b>相平面</b> \((s,\dot s)\) 里：每一点上，力矩上限给出允许的 \(\ddot s\) 区间；区间缩成空的地方连成<b>最大速度曲线</b>，不能越过。最快的走法（<b>时间最优轨迹</b>）是先用最大 \(\ddot s\)，到某处切换成最小 \(\ddot s\)（<b>bang-bang</b>）。<br>只求快会很费电、很抖，实际常用折中目标 \(J=\int(1+\rho\,\boldsymbol\tau^{\top}\boldsymbol\tau)\,dt\)。`,
        bodyS: '过山车道已经铺好，你只能管一个把手：<b>加速或刹车</b>。想最快到终点，就一路加到不能再加，在恰好来得及的那一刻全力刹车。早刹浪费时间，晚刹冲出终点。<br>右上图是走到哪、多快，红线是绝不能越过的上限。下面两张力矩图里，总有一条线贴着虚线。',
        one: '路径固定只剩一个自由度；最快 = 先猛加再猛刹，总有电机在上限。', next: '规划给出了每个时刻该在哪。怎样让机器人真的跟上？第 13 章。',
        hard: R`时间和能耗的折中，用第 11 章的时间缩放。动态部分力矩平方的积分按 \(1/k^3\) 变（力矩平方 \(1/k^4\)，时间 \(k\)），重力部分按 \(k\) 变。设基准动作 \(\int\tau_{\text{动}}^2dt=a\)，\(\int g^2dt=b\)，交叉项为 0：\[E(k)=\frac{a}{k^3}+b\,k,\quad E'=0\Rightarrow k^*=\Big(\frac{3a}{b}\Big)^{1/4}\]\(a=27,\ b=1\) 时 \(k^*=3\)，\(E=1+3=4\)，而原速是 28。再慢反而更费：一直举着也要发热。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'l1', label: '关节 1 上限', min: 35, max: 80, step: 5, val: 45, unit: ' N·m' }, { k: 'l2', label: '关节 2 上限', min: 12, max: 40, step: 2, val: 20, unit: ' N·m' }],
        draw(g, s, t) {
          const qA = [rad(-20), rad(100)], qB = [rad(80), rad(10)], L = [s.l1, s.l2], Z = B.memo(s, 'Z', L, () => topp(qA, qB, L, 9.81)), u = s.locked ? 0 : Math.min(Z.T, (t % (3 * Z.T + 1.5)) / 3); let i = 0; while (i < 99 && Z.t[i + 1] < u) i++; const z = clamp((i + (u - Z.t[i]) / ((Z.t[i + 1] - Z.t[i]) || 1)) / 100, 0, 1), sd = Z.x.map(x => Math.sqrt(x)), my = 5, A = g.panel(0, 0, .36, .55, { x: [-.7, 2.1], y: [-.8, 2.1], free: false, title: '慢放 3 倍' }), q = add(qA, scale(sub(qB, qA), z)); B.arm2(A, B.fk(qB, [1, 1]), { c: 'red', a: .25, w: 8, tip: false }); A.dot(0, 0, { r: 11, c: 'gray' }); const p = B.fk(q, [1, 1]); B.arm2(A, p, { w: 10, tip: false }); [p[1], p[2]].forEach(e => A.dot(...e, { r: 9, c: 'purple', ring: 'white' }));
          B.plot(g, [.38, 0, 1, .55], { title: '相平面：路径速度', x: [0, 1], y: [0, my], xt: [0, .25, .5, .75, 1], xn: ['0', '0.25', '0.5', '0.75', '1'], yt: [0, 1, 2, 3, 4, 5], xl: '路径参数 s', series: s.locked ? [] : [{ pts: Z.mv.map((x, k) => [k / 100, Math.min(9, Math.sqrt(x))]), c: 'red', w: 2.5 }, { pts: sd.map((x, k) => [k / 100, x]), c: 'blue', w: 3.5 }], legend: s.locked ? null : [['上限', 'red'], ['最快走法', 'blue']] }).dot(z, s.locked ? 0 : sd[Math.round(z * 100)], { r: 7, c: 'purple', ring: 'white' });
          range(2, j => { const m = L[j] * 1.35; B.plot(g, [j * .51, .57, j * .51 + .49, 1], { title: ['关节 1 力矩 / N·m', '关节 2 力矩 / N·m'][j], x: [0, 1], y: [-m, m], xt: [0, .5, 1], xn: ['0', '0.5', '1'], yt: [-L[j], 0, L[j]], now: z, series: [{ f: () => L[j], c: 'red', dash: true, w: 1.5 }, { f: () => -L[j], c: 'red', dash: true, w: 1.5 }, ...(s.locked ? [] : [{ pts: Z.tau.map((v, k) => [k / 100, v[j]]), c: ['orange', 'green'][j], w: 3 }])] }); }); s.o = Z.T;
        },
        info: s => s.o && !s.locked ? `最短时间 <b>${fmt(s.o, 3)}</b> s。横轴都是路径参数 s` : ''
      }
    ],
    quiz: [
      { q: '相机看不到的区域，在占据栅格里最稳妥的处理是？', o: ['标成"空闲"，允许机器人通过', '标成"未知"，按障碍来对待', '用邻近格子里的数值填进去', '直接从地图数据里整格删掉'], a: 1, e: '没看到不等于没有。标成空闲可能一头撞上；标成未知后可以再移动相机去补看。' },
      { q: '用比真实连杆大一圈的胶囊做碰撞检查，会带来什么？', o: ['可能误报碰撞，但不会漏报', '可能漏报碰撞，但不会误报', '两种错误都不会有', '计算变慢'], a: 0, e: '胶囊把零件整个包住，胶囊不碰则零件一定不碰。代价是窄缝可能被判成过不去。' },
      { q: R`A* 的启发函数取 \(h=0\)，结果是？`, o: ['没有启发值就根本找不到路', '变成只看启发值的贪心搜索，不保证最短', '仍在用启发信息，只是不再保证最短', '变成 Dijkstra：仍然最短，但搜得多'], a: 3, e: R`\(f=g\)，正是 Dijkstra。零当然不会高估，所以最短的保证还在，只是没有方向感。` },
      { q: 'RRT 跑了 1 万次仍没找到路，可以得出什么结论？', o: ['说明两点之间没有路', '说明起点落在障碍里', '还不能断定没有路', '启发函数没有选对'], a: 2, e: '概率完备只保证"有路时，次数趋于无穷必能找到"。没找到可能是没有路，也可能是通道太窄。' },
      { q: '哪种方法最容易停在半路、离目标还很远？', o: ['人工势场法', 'A* 搜索', 'PRM 路线图', 'Dijkstra'], a: 0, e: '势场只看当前位置的合力，合力为零就停。其他三种都会保留多条候选路线。' },
      { q: '在 C 空间里规划六轴机械臂，机器人被表示成？', o: ['六条首尾相接的线段', '六维空间里的一个点', '一串首尾相接的胶囊体', '末端处的一个三维点'], a: 1, e: '六个关节角就是六个坐标，一组值就是一个点。连杆外形只在碰撞检查时才用到。' }
    ],
    drills: [
      { q: R`连杆从 (0,0) 到 (1,0) m，半径 0.08 m。障碍球半径 0.15 m，球心分别在 (0.4,0.5) 和 (1.3,0.4)。求两个净距。`, en: R`A link runs from (0,0) to (1,0) m and has a radius of 0.08 m. A spherical obstacle of radius 0.15 m is centred at (0.4,0.5) in one case and at (1.3,0.4) in the other. Compute both clearances.`, de: R`Ein Glied reicht von (0,0) bis (1,0) m und hat den Radius 0,08 m. Ein kugelförmiges Hindernis mit Radius 0,15 m liegt einmal bei (0.4,0.5) und einmal bei (1.3,0.4). Berechnen Sie beide lichten Abstände.`, s: [R`第一个：\(u=0.4\)，\(d=0.5\)，净距 \(0.5-0.23=0.27\)`, R`第二个：\(u=1.3\to\) 截到 1，最近点 (1,0)`, R`\(d=\sqrt{0.09+0.16}=0.5\)，净距 0.27`], a: '都是 0.27 m；第二个若忘了截断，会错算成 0.4 − 0.23 = 0.17 m' },
      { q: R`图：S–A 边长 2，S–B 5，A–B 2，A–G 7，B–G 3。启发值 \(h(S)=6,\ h(A)=5,\ h(B)=2,\ h(G)=0\)。用 A* 求处理顺序和最短路。`, en: R`Graph with edge lengths S–A 2, S–B 5, A–B 2, A–G 7, B–G 3 and heuristic values \(h(S)=6,\ h(A)=5,\ h(B)=2,\ h(G)=0\). Apply A* and give the order in which nodes are processed and the shortest path.`, de: R`Graph mit den Kantenlängen S–A 2, S–B 5, A–B 2, A–G 7, B–G 3 und den Heuristikwerten \(h(S)=6,\ h(A)=5,\ h(B)=2,\ h(G)=0\). Wenden Sie A* an und geben Sie die Reihenfolge der bearbeiteten Knoten und den kürzesten Weg an.`, s: [R`S：\(g=0,f=6\)。更新 A：\(g=2,f=7\)；B：\(g=5,f=7\)`, R`\(f\) 相同取 \(g\) 大的，处理 B：更新 G：\(g=8,f=8\)；A 不更新`, R`处理 A（\(f=7\)）：B 改为 \(g=4,f=6\)，重新放进表；G 经 A 是 9，不更新`, R`处理 B（\(f=6\)）：G 改为 \(g=7,f=7\)；处理 G，结束`], a: R`最短路 S–A–B–G，长 7。\(h\) 从不高估（B 到 G 真实是 3，\(h=2\)；A 真实 5；S 真实 7），所以保证最短；但 \(h\) 不满足"一致性"时节点可能要重新处理` },
      { q: R`势场：目标在 (3,0)，\(k_a=1\) N/m；障碍点在 (1.5,0)，\(k_r=0.05\) N·m³，\(d_0=0.6\) m。机器人在 (1.2,0)。合力朝哪边？说明什么？`, en: R`Potential field: goal at (3,0), \(k_a=1\) N/m; point obstacle at (1.5,0), \(k_r=0.05\) N·m³, \(d_0=0.6\) m. The robot is at (1.2,0). In which direction does the resultant force point? What does this show?`, de: R`Potentialfeld: Ziel bei (3,0), \(k_a=1\) N/m; punktförmiges Hindernis bei (1.5,0), \(k_r=0.05\) N·m³, \(d_0=0.6\) m. Der Roboter befindet sich bei (1.2,0). In welche Richtung zeigt die resultierende Kraft? Was folgt daraus?`, s: [R`吸引：\(1\times(3-1.2)=1.8\) N，向右`, R`\(d=0.3\)：\(\big(\tfrac1{0.3}-\tfrac1{0.6}\big)/0.09=1.667/0.09=18.5\)，乘 0.05 得 0.926 N，向左`, '合力 0.87 N 向右，还会继续靠近；再近一点排斥就会超过吸引'], a: '0.87 N 向右。正对障碍时，两力在某处抵消，机器人停在障碍前：直线上的局部平衡点' },
      { q: '（概念）给一台七轴协作臂做"从料箱抓取再放进机床"的规划，机床门洞很窄。你会怎么组合本章的方法？', en: R`(Conceptual) Plan the motion of a seven-axis collaborative arm that picks parts from a bin and loads them into a machine tool with a very narrow door opening. How would you combine the methods of this chapter?`, de: R`(Verständnisfrage) Planen Sie für einen siebenachsigen kollaborativen Arm die Bewegung „Teil aus der Kiste greifen und in die Werkzeugmaschine einlegen“; die Türöffnung der Maschine ist sehr eng. Wie würden Sie die Methoden dieses Kapitels kombinieren?`, s: ['固定的机床和料箱用几何体建模，料箱里的工件用相机点云', '七维不能切格子；狭窄门洞让 PRM 难采样，可以从门内外两头同时长 RRT', '先抄近路，再做轨迹优化，加大安全距离的权重', '最后按力矩上限安排时间；人伸手时用势场或减速处理'], a: '几何体 + 点云 → 双向 RRT → 抄近路和优化 → 时间安排 → 实时避让。说出每步的理由即可' }
    ],
    summary: [
      { t: '环境模型', d: '点云、栅格、几何体、距离场；未知当障碍', f: '' },
      { t: '净距', d: '点到线段，u 截到 0–1', f: R`d-r_1-r_2` },
      { t: 'C 空间', d: '机器人是一个点，障碍变成禁区', f: R`\mathbf q=(q_1,\dots,q_n)` },
      { t: 'A*', d: '已走 + 估计还剩，h 不高估', f: R`f=g+h` },
      { t: '随机采样', d: 'PRM 建图多次用；RRT 一次长到底', f: '' },
      { t: '优化', d: '代价往下走，注意局部极小', f: R`J=J_{\text{长}}+w\,J_{\text{安全}}` }
    ],
    read: [
      { b: 'mr', s: '第 10 章 10.4–10.8 节', t: '读栅格、采样、势场、优化和平滑。' },
      { b: 'sic', s: '第 12 章 Motion Planning', t: '读构型空间和概率方法。' }
    ]
  });
})();
