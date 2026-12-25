/* IN2228 第 12 章：间接法与直接法、光度误差、雅可比链、图像对齐、金字塔、t 分布权重、逆深度滤波、关键帧、位姿图与 Sim(3) 闭环、DSO */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, dot, solve, eigSym, fmt, seg, clamp, range, lerp, rad, mean, invT, pt, expSE3 } = LA, ZERO = [0, 0, 0];

  /* ===== 合成场景：一面斜墙，纹理是高斯斑点之和（可以解析地模糊），两台相机都按真实几何渲染 ===== */
  const BLOB = (() => { const r = LA.rng(17); return range(130, () => [(r() - .5) * 5, 1.2 + (r() - .5) * 3.6, .045 + r() * r() * .1, (r() > .5 ? 1 : -1) * (.28 + r() * .17)]); })();
  const TEX = (() => { const C = {}; return sg => C[sg] || (C[sg] = (Q => (x, z) => { let t = .5; for (const [a, b, c, d] of Q) { const q = ((x - a) ** 2 + (z - b) ** 2) / d; if (q < 18) t += c * Math.exp(-q); } return t; })(BLOB.map(([a, b, w, k]) => { const q = w * w + sg * sg; return [a, b, k * w * w / q, 2 * q]; }))); })();
  const WN = [-.3, 1, 0], WD = 3, T1 = L.look([0, 0, 1.2], [0, 3, 1.2]), HX = .6, HY = .44;
  const hit = (T, x) => { const C = LA.t(T), R = LA.R(T), d = [R[0][0] * x[0] + R[0][1] * x[1] + R[0][2], R[1][0] * x[0] + R[1][1] * x[1] + R[1][2], R[2][0] * x[0] + R[2][1] * x[1] + R[2][2]], k = (WD - dot(WN, C)) / dot(WN, d); return [C[0] + k * d[0], C[1] + k * d[1], C[2] + k * d[2], k]; };
  const ren = (T, sg = 0) => { const I = TEX(sg), C = LA.t(T), [a, b, c] = LA.R(T), e = WD - dot(WN, C); return x => { const u = a[0] * x[0] + a[1] * x[1] + a[2], v = b[0] * x[0] + b[1] * x[1] + b[2], w = c[0] * x[0] + c[1] * x[1] + c[2], k = e / (WN[0] * u + WN[1] * v + WN[2] * w); return I(C[0] + k * u, C[2] + k * w); }; };
  const XI = [-.42, .1, -.2, .03, .06, -.04], gOf = m => { const v = XI.map(x => x * m); return expSE3(v.slice(0, 3), v.slice(3)); };
  /* 遮挡：图 2 里有个亮箱子挡在前面 */
  const OCC = y => Math.abs(y[0] - .16) < .17 && Math.abs(y[1] + .02) < .2, OI = y => .5 + .42 * Math.sin(24 * y[0] + 1) * Math.cos(20 * y[1]);
  const wt = (r, sg) => 6 / (5 + (r / sg) ** 2);
  /* 直接法对齐（高斯–牛顿）：m 真实运动的倍数，lv 各层模糊，rob 权重，occ 遮挡，ga/be 曝光变化，aff 是否估计曝光 */
  const ALI = function* (o) { const { m, lv = [0], rob = 0, occ = 0, ga = 1, be = 0, aff = 0, it = 10, nx = 20, ny = 14 } = o, gT = gOf(m), T2 = mul(T1, invT(gT)), px = range(nx * ny, i => [-HX * .95 + 1.9 * HX * (i % nx) / (nx - 1), -HY * .95 + 1.9 * HY * Math.floor(i / nx) / (ny - 1)]), Z = px.map(x => hit(T1, x)[3]); let g = LA.I(4), al = 1, bt = 0; const N = aff ? 8 : 6, H = [];
    const err = g => mean(px.map((x, i) => { const P = [x[0] * Z[i], x[1] * Z[i], Z[i]]; return norm(sub(L.dh(pt(g, P)), L.dh(pt(gT, P)))); })) * 500; H.push({ g, e: err(g), sg: lv[0], al, bt });
    for (const sg of lv) { const A = ren(T1, sg), B0 = ren(T2, sg), B = y => occ && OCC(y) ? OI(y) : ga * B0(y) + be, I1 = px.map(A), h = .004; for (let k = 0; k < it; k++) { const rs = []; px.forEach((x, i) => { const p = pt(g, [x[0] * Z[i], x[1] * Z[i], Z[i]]); if (p[2] < .1) return; const y = [p[0] / p[2], p[1] / p[2]]; if (Math.abs(y[0]) > HX || Math.abs(y[1]) > HY) return; const gx = (B([y[0] + h, y[1]]) - B([y[0] - h, y[1]])) / (2 * h), gy = (B([y[0], y[1] + h]) - B([y[0], y[1] - h])) / (2 * h), J = L.jac(p).J, r = B(y) - al * I1[i] - bt, q = J[0].map((v, c) => gx * v + gy * J[1][c]); if (aff) q.push(-I1[i], -1); rs.push([r, q]); }); let sc = 1; if (rob) { sc = .3; for (let z = 0; z < 8; z++) sc = Math.sqrt(mean(rs.map(([r]) => r * r * wt(r, sc)))) + 1e-9; } const M = LA.zeros(N, N), b = Array(N).fill(0); rs.forEach(([r, q]) => { const w = rob ? wt(r, sc) : 1; for (let a = 0; a < N; a++) { b[a] -= w * q[a] * r; for (let c = 0; c < N; c++) M[a][c] += w * q[a] * q[c]; } }); for (let a = 0; a < N; a++) M[a][a] += 1e-6 + 1e-4 * M[a][a]; const d = solve(M, b); if (!d || norm(d) > 3) break; g = mul(expSE3(d.slice(0, 3), d.slice(3, 6)), g); if (aff) { al += d[6]; bt += d[7]; } H.push({ g, e: err(g), sg, al, bt, sc, E: mean(rs.map(q => q[0] * q[0])) }); yield; if (norm(d) < 1e-6) break; } } const f = H[H.length - 1]; return { H, f, gT, T2, e: f.e, ro: L.rotErr(LA.R(f.g), LA.R(gT)), te: norm(sub(LA.t(f.g), LA.t(gT))) * 100 }; };
  const ALIGN = (C => o => { const key = JSON.stringify(o); if (!C[key]) { const it = ALI(o); let r = it.next(); while (!r.done) r = it.next(); C[key] = r.value; } return C[key]; })({});
  /* 第 5 步的两条曲线：每次只做一轮迭代，算完一个点再算下一个 */
  const CURVE = { P: [[], []], go() { const P = this.P, k = P[0].length > P[1].length ? 1 : 0; if (P[k].length > 11) return; if (!this.it) this.it = ALI({ m: +(.2 * (P[k].length + 1)).toFixed(1), lv: k ? [.5, .25, .1, 0] : [0], it: k ? 4 : 10, nx: 12, ny: 9 }); const r = this.it.next(); if (r.done) { P[k].push([r.value.H[0].e, r.value.e]); this.it = null; } } };
  /* 位姿图（俯视 2D，每个关键帧 = 位置 p、朝向 a、尺度 s）：里程计积分 → 漂移；加一条闭环边 → 重新分摊 */
  const LOOP = (() => { let R; return () => { if (R) return R; const n = 28, r = LA.rng(12), tp = range(n, i => { const u = i / n * 2 * Math.PI, c = Math.cos(u), q = Math.sin(u); return [3.4 * Math.sign(c) * Math.abs(c) ** .6, 2.3 * Math.sign(q) * Math.abs(q) ** .6]; }), ta = tp.map((p, i) => { const q = tp[(i + 1) % n]; return Math.atan2(q[1] - p[1], q[0] - p[0]); }), wr = a => Math.atan2(Math.sin(a), Math.cos(a)), R2 = (a, v) => [Math.cos(a) * v[0] - Math.sin(a) * v[1], Math.sin(a) * v[0] + Math.cos(a) * v[1]];
    const rel = (i, j) => ({ i, j, t: R2(-ta[i], sub(tp[j], tp[i])), a: wr(ta[j] - ta[i]), l: 0 }), E = range(n - 1, i => { const e = rel(i, i + 1); e.t = add(e.t, [r.n(0, .012), r.n(0, .012)]); e.a += r.n(.004, .012); e.l = r.n(-.018, .012); return e; }), lc = rel(n - 1, 0);
    const N0 = [{ p: tp[0], a: ta[0], l: 0 }]; E.forEach(e => { const q = N0[e.i]; N0.push({ p: add(q.p, scale(R2(q.a, e.t), Math.exp(q.l))), a: q.a + e.a, l: q.l + e.l }); });
    /* mode 7：连尺度一起优化（Sim）；mode 6：尺度固定在里程计积出来的值 */
    const opt = sim => { let N = N0.map(q => ({ p: q.p.slice(), a: q.a, l: q.l })); const D = sim ? 4 : 3, Ed = [...E.map(e => Object.assign({ w: 1 }, e)), Object.assign({ w: 3 }, lc)], res = (e, A, B) => { const d = scale(R2(-A.a, sub(B.p, A.p)), Math.exp(-A.l)), o = [(d[0] - e.t[0]) * e.w * 8, (d[1] - e.t[1]) * e.w * 8, wr(B.a - A.a - e.a) * e.w * 12]; if (sim) o.push((B.l - A.l - e.l) * e.w * 12); return o; }, mv = (q, k, h) => ({ p: [q.p[0] + (k === 0 ? h : 0), q.p[1] + (k === 1 ? h : 0)], a: q.a + (k === 2 ? h : 0), l: q.l + (k === 3 ? h : 0) }), M = D * (n - 1); for (let it = 0; it < 12; it++) { const H = LA.zeros(M, M), b = Array(M).fill(0); Ed.forEach(e => { const A = N[e.i], B = N[e.j], r0 = res(e, A, B), J = []; [e.i, e.j].forEach((q, z) => { if (!q) return; for (let k = 0; k < D; k++) { const h = 1e-6, r1 = z ? res(e, A, mv(B, k, h)) : res(e, mv(A, k, h), B); J.push([D * (q - 1) + k, r1.map((v, c) => (v - r0[c]) / h)]); } }); J.forEach(([i, u]) => { b[i] -= dot(u, r0); J.forEach(([j, v]) => { H[i][j] += dot(u, v); }); }); }); for (let i = 0; i < M; i++) H[i][i] += 1e-6; const d = solve(H, b); N = N.map((q, i) => i ? { p: [q.p[0] + d[D * (i - 1)], q.p[1] + d[D * (i - 1) + 1]], a: q.a + d[D * (i - 1) + 2], l: q.l + (sim ? d[D * (i - 1) + 3] : 0) } : q); } return N; };
    const er = N => Math.sqrt(mean(N.map((q, i) => norm(sub(q.p, tp[i])) ** 2))), A = { o: N0, e: opt(0), s: opt(1) }; return R = { n, tp, A, er: { o: er(A.o), e: er(A.e), s: er(A.s) }, gap: norm(sub(N0[n - 1].p, tp[n - 1])), sc: Math.exp(N0[n - 1].l) }; }; })();

  /* 一张图：I(x) 缓存成热力图。S 控制格数 */
  const pic = (g, s, id, key, q, I, o = {}) => { const a = q([-q.hx, q.hy]), b = q([q.hx, -q.hy]), nx = o.nx || 48, ny = Math.round(nx * q.hy / q.hx); L.heat(g, s, id, key, () => range(ny, j => range(nx, i => I([-q.hx + 2 * q.hx * (i + .5) / nx, -q.hy + 2 * q.hy * (j + .5) / ny]))), Object.assign({ lazy: 1, x: [a[0], b[0]], y: [a[1], b[1]], cm: 'gray', lo: 0, hi: 1.15 }, o)); };
  const I1 = ren(T1), warp = (gg, B) => x => { const z = hit(T1, x)[3], p = pt(gg, [x[0] * z, x[1] * z, z]), y = [p[0] / p[2], p[1] / p[2]]; return p[2] > .1 && Math.abs(y[0]) < HX && Math.abs(y[1]) < HY ? B(y) : NaN; };

  /* 角点和有梯度的像素（第 1 步） */
  const PICK = (() => { let R; return () => { if (R) return R; const nx = 60, ny = 44, h = .008, P = range(ny, j => range(nx, i => { const x = [-HX + 2 * HX * (i + .5) / nx, -HY + 2 * HY * (j + .5) / ny]; return [(I1([x[0] + h, x[1]]) - I1([x[0] - h, x[1]])) / (2 * h), (I1([x[0], x[1] + h]) - I1([x[0], x[1] - h])) / (2 * h)]; })), G = P.map(r => r.map(v => Math.hypot(...v))), lm = range(ny, j => range(nx, i => { if (i < 3 || j < 3 || i > nx - 4 || j > ny - 4) return 0; let a = 0, b = 0, c = 0; for (let u = -2; u < 3; u++) for (let v = -2; v < 3; v++) { const [p, q] = P[j + v][i + u]; a += p * p; b += p * q; c += q * q; } return (a + c) / 2 - Math.sqrt(((a - c) / 2) ** 2 + b * b); })), mx = Math.max(...lm.flat()), K = []; lm.forEach((r, j) => r.forEach((v, i) => { if (v > .12 * mx && range(25, k => (lm[j + Math.floor(k / 5) - 2] || [])[i + k % 5 - 2] || 0).every(w => w <= v)) K.push([-HX + 2 * HX * (i + .5) / nx, -HY + 2 * HY * (j + .5) / ny]); })); const n = G.flat().filter(v => v > 4).length; return R = { G, K, n, N: nx * ny }; }; })();

  RCI.chapter(12, {
    title: '直接法视觉 SLAM', en: 'Direct Approaches to Visual SLAM',
    intro: { need: '第 6 章的光流，第 11 章的高斯–牛顿和投影雅可比。', goals: ['说出间接法和直接法各最小化什么', '写出直接法的误差函数，并用链式法则写出 1×6 的雅可比', '解释金字塔和鲁棒权重各解决什么问题', '手算一次逆深度的高斯融合', '说明单目 SLAM 闭环时要一起优化哪些量，为什么'] },
    steps: [
      {
        sec: 'A 直接法', title: '两条路线：先找点，还是直接用像素',
        q: '前面的流程都是"先找特征点，再算几何"。一定要先找点吗？',
        why: ['找特征点时，绝大部分像素被扔掉了。', '白墙、走廊、草地上角点很少，但不是没有信息：边缘和渐变也能定位。', '日常：你认路靠的是整个街景，不只是几个墙角｜工程里：扫地机、VR 头显、无人机都要在纹理少的房间里定位'],
        g: { q: '直接法不提取特征点。它让什么最小？', o: ['像点到极线的距离', '重投影误差（像素）', '两张图间的亮度差'], a: 2, why: '猜一个相机运动，把图 1 的像素搬到图 2，看亮度对不对得上。对不上就改运动。全程没有"匹配"这一步。' },
        body: $`<b>SLAM</b>（同时定位与建图）：相机边走边估计自己的位姿，同时建出周围的三维地图，要实时。<table><tr><td></td><td>间接法</td><td>直接法</td></tr><tr><td>第一步</td><td>提取、匹配特征点</td><td>没有这一步</td></tr><tr><td>最小化</td><td>重投影误差（像素）</td><td><b>光度误差</b>（亮度）</td></tr><tr><td>用到的像素</td><td>角点附近</td><td>有梯度的都行</td></tr><tr><td>优点</td><td>大位移、光照变化更稳</td><td>少纹理也能用，地图更密</td></tr><tr><td>怕什么</td><td>角点太少</td><td>位移大、曝光变、卷帘快门</td></tr></table>切换三种选法，看照片里有多少像素派上用场。`,
        bodyS: '认一张脸，可以只比较<b>几个标记点</b>（眼角、嘴角），也可以把两张照片叠在一起，<b>整张对齐</b>，看哪里对不上。<br>第一种快，不怕光线变化；第二种用上了每一块皮肤的明暗，但两张照片不能差太远。',
        one: '间接法比位置，直接法比亮度。', next: '"亮度对不对得上"怎么写成一个式子？',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'm', label: '用哪些像素', opts: [['k', '角点'], ['g', '有梯度的'], ['a', '全部']], val: 'k' }],
        draw(g, s) { const D = PICK(), q = L.img(g, 5, 3.85, 4.6, 4.6 * HY / HX, { hx: HX, title: '一张照片（按真实几何渲染的墙面）', c: 'ink' }); pic(g, s, 'I', 0, q, I1, { nx: 60 }); s.D = D; if (s.locked) return; if (s.m === 'k') D.K.forEach(p => { const h = .06 * q.s, c = q(p); g.rect(c[0] - h, c[1] - h, 2 * h, 2 * h, { c: 'green', w: 2.5, r: 0 }); q.dot(p, { r: 3, c: 'green' }); }); else { const a = q([-HX, HY]), b = q([HX, -HY]); L.heat(g, s, 'M' + s.m, 0, () => D.G.map(r => r.map(v => s.m === 'a' || v > 4 ? 1 : NaN)), { lazy: 1, x: [a[0], b[0]], y: [a[1], b[1]], cm: () => g.mix('orange', 'panel', .1), lo: 0, hi: 1, a: .42 }); } },
        info: s => { if (!s.D || s.locked) return ''; const D = s.D; return s.m === 'k' ? `找到 <b>${D.K.length}</b> 个角点，每个用周围一小块` : s.m === 'g' ? `有明显梯度的像素：<b>${fmt(100 * D.n / D.N, 0)}%</b>。纯色区域没有信息，跳过（半稠密）` : '全部像素（稠密）：计算量最大，纯色区域几乎不提供约束'; }
      },
      {
        sec: 'A 直接法', title: '光度误差：猜一个运动，比亮度',
        q: '怎么用亮度检验一个猜测的相机运动？',
        body: $`图 1 的像素 \(\mathbf x\)，深度 \(D_1(\mathbf x)\) 已知。四步：<ol><li>反投影成三维点：\(\mathbf X=D_1(\mathbf x)\,\mathbf x\)</li><li>用猜的运动搬到相机 2：\(\mathbf X'=e^{\hat{\boldsymbol\xi}}\mathbf X\)</li><li>投影：\(w(\mathbf x,\boldsymbol\xi)=\pi(\mathbf X')\)</li><li>读图 2 在那里的亮度，和图 1 比</li></ol>\[E(\boldsymbol\xi)=\sum_{\mathbf x}\big[I_2\big(w(\mathbf x,\boldsymbol\xi)\big)-I_1(\mathbf x)\big]^2\]猜对了，每个像素都落在自己的位置上，误差为 0（前提是亮度恒定，第 6 章）。拖动滑块改变猜的运动，1.00 倍就是真实运动。`,
        bodyS: '透过窗户描下外面的景色，然后你挪了一步，再把描的画贴到窗上。猜对了自己挪了多少，画和景色<b>严丝合缝</b>；猜错了，明暗就对不上。<br>橙色相机是"猜的位置"。滑到 1 倍时，两边亮度相等。',
        one: '反投影 → 搬运 → 投影 → 比亮度。', next: '不能把所有运动都试一遍。往哪个方向改，误差会变小？',
        scene: '3d', cam: { target: [0, 1.5, 1.2], r: 5.6, th: -1.15, ph: .4 },
        knobs: [{ k: 'u', label: '猜的运动（真实的几倍）', min: -.5, max: 2.5, step: .05, val: .5 }],
        build(w, s) { w.ground({ size: 7, step: .5 }); const I = TEX(0), nx = 20, nz = 12; range(nx * nz, k => { const i = k % nx, j = Math.floor(k / nx), x0 = -1.9 + 3.8 * i / nx, x1 = -1.9 + 3.8 * (i + 1) / nx, z0 = .1 + 2.3 * j / nz, z1 = .1 + 2.3 * (j + 1) / nz, y = x => WD + .3 * x; w.poly([[x0, y(x0), z0], [x1, y(x1), z0], [x1, y(x1), z1], [x0, y(x0), z1]], { c: 'ink', op: clamp(.95 - .85 * I((x0 + x1) / 2, (z0 + z1) / 2), .03, .9) }); }); s.gT = gOf(1.4); s.T2 = mul(T1, invT(s.gT)); const o = { d: .7, w: 1.4 * HX, h: 1.4 * HY }; w.camera3(T1, Object.assign({ label: '相机 1' }, o)); s.c = w.camera3(T1, Object.assign({ c: 'orange', label: '猜的相机 2' }, o)); s.x = [.12, .16]; s.X = hit(T1, s.x).slice(0, 3); w.line([LA.t(T1), s.X], { c: 'blue', r: .011 }); w.sphere(s.X, .055, { c: 'pink' }); w.sphere(L.on(T1, s.x, .7), .03, { c: 'pink' }); s.l = w.line([ZERO, s.X], { c: 'orange', r: .011 }); s.y = w.sphere(ZERO, .03, { c: 'red' }); s.B = ren(s.T2); s.px = range(280, i => { const x = [-.57 + 1.14 * (i % 20) / 19, -.41 + .82 * Math.floor(i / 20) / 13]; return { x, i: I1(x) }; }); },
        tick(w, s) { const v = XI.map(x => x * 1.4 * s.u), g = expSE3(v.slice(0, 3), v.slice(3)), T = mul(T1, invT(g)), y = L.proj(T, s.X).slice(0, 2); s.c.set(T); s.l.set([LA.t(T), s.X]); s.y.at(L.on(T, y, .7)); if (s.key === s.u) return; s.key = s.u; const e = s.px.map(p => warp(g, s.B)(p.x) - p.i).filter(isFinite); s.E = mean(e.map(r => r * r)); s.a = I1(s.x); s.b = s.B(y); },
        info: s => s.E == null ? '' : `这个像素：I₁ = ${fmt(s.a, 3)}，I₂(w) = ${fmt(s.b, 3)}，差 <b class="${Math.abs(s.b - s.a) < .02 ? 'ok' : 'no'}">${fmt(s.b - s.a, 3)}</b><br>280 个像素的平均平方误差：<b class="${s.E < .001 ? 'ok' : 'no'}">${fmt(s.E, 4)}</b>`
      },
      {
        sec: 'A 直接法', title: '雅可比：一个像素能说出多少运动信息',
        q: '相机动一点点，这个像素的亮度差会变多少？',
        g: { q: '某个像素处在纯色区域，图像梯度为 0。它对估计相机运动有多大贡献？', o: ['和其他像素一样', '只能估计旋转', '没有贡献'], a: 2, why: '亮度差对运动的导数 = 图像梯度乘以像点移动。梯度是 0，导数就是 0，怎么动都看不出来。' },
        body: $`链式法则，把第 6 章和第 11 章接在一起：\[\underbrace{\frac{\partial r}{\partial\boldsymbol\xi}}_{1\times6}=\underbrace{\nabla I_2^{\top}}_{1\times2\ (\text{光流})}\ \underbrace{\frac{\partial\pi}{\partial\boldsymbol\xi}}_{2\times6\ (\text{光束法平差})}\]然后照搬高斯–牛顿：\[\Big(\sum\mathbf J^{\top}\mathbf J\Big)\boldsymbol\Delta=-\sum\mathbf J^{\top}r,\qquad g\leftarrow e^{\hat{\boldsymbol\Delta}}g\]每个像素只给一条方程（孔径问题还在），但几百上千个像素一起解 6 个未知数，绰绰有余。这就是把 Lucas–Kanade 的"窗口里共享一个位移"换成"整张图共享一个相机运动"。`,
        bodyS: '站在斜坡上挪一步，高度会变；站在平地上怎么挪，高度都不变。<b>图像的明暗就是地形</b>，梯度就是坡度。<br>拖动左图的红点，右边六根柱子显示：相机沿每个自由度动一下，这个像素的亮度变多少。拖到纯色处，柱子全趴下。',
        one: '1×6 雅可比 = 图像梯度 × 投影雅可比。', next: '零件都有了，真跑一次看看。',
        ex: { q: $`三维点在相机坐标 \((1,0,2)\)，像点处的梯度 \(\nabla I=(20,0)\)，亮度差 \(r=0.1\)。写出 1×6 雅可比；若只有左右平移 \(v_1\) 未知，更新量是多少？`, s: [$`第 11 章算过第 1 行：\((0.5,\ 0,\ -0.25,\ 0,\ 1.25,\ 0)\)`, $`乘 20：\(\mathbf J=(10,\ 0,\ -5,\ 0,\ 25,\ 0)\)`, $`只看 \(v_1\)：\(\Delta=-r/J_1=-0.1/10\)`], a: $`\(\Delta v_1=-0.01\) m。注意 \(\omega_2\) 那一列最大：很小的转头就能造成很大的亮度变化` },
        drag: '拖动左图的红点', scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        init(s) { const q = 2.6 / HX; let b = 0; for (let i = 0; i < 300; i++) { const x = [-.25 + .5 * (i % 20) / 19, -.2 + .4 * Math.floor(i / 20) / 14], v = Math.hypot(I1([x[0] + .006, x[1]]) - I1([x[0] - .006, x[1]]), I1([x[0], x[1] + .006]) - I1([x[0], x[1] - .006])); if (v > b) { b = v; s.p = [2.75 + x[0] * q, 3.9 - x[1] * q]; } } },
        draw(g, s) { const q = L.img(g, 2.75, 3.9, 2.6, 2.6 * HY / HX, { hx: HX, title: '图像', c: 'blue' }); pic(g, s, 'I', 0, q, I1, { nx: 54 }); const x = q.inv(s.p), h = .006, G = [(I1([x[0] + h, x[1]]) - I1([x[0] - h, x[1]])) / (2 * h), (I1([x[0], x[1] + h]) - I1([x[0], x[1] - h])) / (2 * h)], z = hit(T1, x)[3], { J } = L.jac([x[0] * z, x[1] * z, z]), R = J[0].map((v, i) => G[0] * v + G[1] * J[1][i]); s.R = R; s.G = G; const m = norm(G); if (m > .3) { const u = scale(G, .16 / Math.max(m, 6)); g.arrow(...q(x), ...q(add(x, u)), { c: 'yellow', w: 4 }); } g.handle('p', s.p, { c: 'red', r: 7, min: [.35, 2.2], max: [5.15, 5.6] }); const p = g.panel(.6, .12, 1, .88, { title: '1×6 雅可比（亮度变化 / 单位运动）', x: [-.6, 5.6], y: [-19, 19] }); p.line(-.5, 0, 5.5, 0, { c: 'ink', w: 1.5 }); ['v₁', 'v₂', 'v₃', 'ω₁', 'ω₂', 'ω₃'].forEach((t, i) => { const v = s.locked ? 0 : clamp(R[i], -16, 16); if (Math.abs(v) > .05) p.rect(i - .32, Math.min(0, v), .64, Math.abs(v), { fill: i < 3 ? 'blue' : 'purple', fa: .8, c: null, r: 2 }); p.text(i, -17.6, t, { bold: 1, c: i < 3 ? 'blue' : 'purple' }); if (!s.locked) p.text(i, v, fmt(R[i], 1), { fs: 12, dy: v < 0 ? 12 : -12, bold: 1 }); }); },
        info: s => s.R && !s.locked ? `∇I = (${s.G.map(v => fmt(v, 1)).join(', ')})，长度 <b class="${norm(s.G) > 2 ? 'ok' : 'no'}">${fmt(norm(s.G), 1)}</b>　${norm(s.G) > 2 ? '有信息' : '几乎没有信息'}` : ''
      },
      {
        sec: 'B 跑起来', title: '真跑一次：残差图一轮轮变白',
        q: '高斯–牛顿对齐两张真实渲染的照片，要几轮？',
        body: $`两张照片由同一面斜墙按真实几何渲染，深度已知，运动未知。从"没有动"（\(\boldsymbol\xi=\mathbf 0\)）开始：<ol><li>用当前位姿把图 2 搬回图 1 的视角（中间）</li><li>相减得到残差图（右）：红 = 偏亮，蓝 = 偏暗，白 = 一致</li><li>解一次 6×6 方程，更新位姿</li></ol>一般 5–10 轮收敛。误差用"像点平均差多少像素"（\(f=500\)）衡量。<br>深度从哪来？RGB-D 相机（彩色之外还直接测深度，D 即 depth）直接给；单目就用已有的地图（第 7 步）。这一步叫<b>稠密跟踪</b>（dense tracking）。`,
        bodyS: '两张透明照片叠着看，没对齐的地方有<b>红蓝重影</b>。每一轮把其中一张挪一挪、转一转，重影越来越淡，最后完全消失。<br>消失的那一刻，挪了多少、转了多少，就是相机的运动。',
        one: '搬回来、相减、解 6×6、更新，几轮就对齐。', next: '两张照片差得更远时，还能对齐吗？',
        note: '合成图像没有噪声，所以误差能降到 0。真实照片会停在噪声水平。',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'mm', label: '真实运动的大小', min: .2, max: .9, step: .1, val: .6 }, { type: 'chips', k: 'au', label: '迭代', opts: [[1, '自动播放'], [0, '手动']], val: 1 }, { k: 'it', label: '第几轮', min: 0, max: 8, step: 1, val: 0 }],
        draw(g, s, t) { const R = ALIGN({ m: +s.mm.toFixed(1), it: 9 }), n = Math.min(8, R.H.length - 1), k = Math.min(n, s.au ? Math.floor(Math.max(0, t - .8) * 1.3) : s.it), q = [1.7, 5, 8.3].map((c, i) => L.img(g, c, 5.6, 1.58, 1.58 * HY / HX, { hx: HX, title: ['图 1', '图 2 搬回来', '残差'][i], c: ['blue', 'orange', 'red'][i] })), B = ren(R.T2), W = warp(R.H[k].g, B), key = s.mm + '|' + k; pic(g, s, 'I1', 0, q[0], I1, { nx: 40 }); pic(g, s, 'W', key, q[1], W, { nx: 40 }); pic(g, s, 'R', key, q[2], x => W(x) - I1(x), { nx: 40, cm: 'div', lo: -.7, hi: .7 }); const p = g.panel(.02, .55, .98, .98, { title: '像点平均误差（像素）', x: [-.7, 8.6], y: [-.12 * R.H[0].e, 1.15 * R.H[0].e] }); p.line(0, 0, 8.3, 0, { c: 'line' }); range(9, i => p.text(i, 0, String(i), { dy: 14, fs: 12, c: 'mut' })); const P = range(k + 1, i => [i, R.H[i].e]); if (k) p.path(P, { c: 'blue', w: 3 }); P.forEach((v, i) => { p.dot(...v, { r: 5, c: 'blue' }); if (v[1] > .3) p.text(...v, fmt(v[1], 1), { fs: 13, bold: 1, dx: 18, dy: -10 }); void i; }); s.k = k; s.e = R.H[k].e; },
        info: s => s.e == null ? '' : `第 ${s.k} 轮，像点平均误差 <b class="${s.e < .1 ? 'ok' : 'no'}">${fmt(s.e, 2)}</b> 像素${s.e < .01 ? '　对齐了' : ''}`
      },
      {
        sec: 'B 跑起来', title: '金字塔：先糊着对，再清楚地对',
        why: ['直接法靠梯度指路，只能看到眼前一小段。', '相机快速移动时，两帧差几十个像素，梯度就指错了方向。', '日常：远处看招牌先认出大色块，走近再看清字｜工程里：所有直接法系统都从最小、最糊的那层开始'],
        g: { q: '运动很大时，先在模糊的图上对齐。模糊为什么有帮助？', o: ['像素变少，算得快，别无好处', '细节被抹掉，坡变长，远处也能感觉到往哪走', '模糊能去掉外点'], a: 1, why: '清晰图里到处是小坑，梯度只在小坑附近有效。模糊后只剩大的起伏，吸引范围变宽。算得快只是附带的好处。' },
        q: '怎么让直接法撑得住更大的运动？',
        body: $`直接法的代价有很多局部最小，只有初值足够近才能走对，这个"足够近"的范围叫<b>收敛域</b>。大致规律：能容忍的位移和图像里最细的纹理差不多大。<br><b>由粗到精</b>：在最模糊（最小）的一层对齐，结果当作下一层的初值，逐层变清楚，最后一层保证精度。<br>下图是真跑的：横轴是运动大小，红线只用原图，绿线用 4 层金字塔。其他扩大收敛域的手段：假设匀速运动给初值，或用 IMU 预测。`,
        bodyS: '在雾里找山谷：雾里只看得见<b>大的坡度</b>，反而不会掉进路边的小坑。先跟着大坡走到谷底附近，雾散了，再一步步找最低点。<br>切换模糊程度看图像，再看下面的曲线：红线到某个大小突然失控，绿线一直贴着 0。',
        one: '模糊层看得远，清晰层看得准，从糊到清。', next: '画面里有人走过，挡住了一部分，怎么办？',
        note: '模糊图为了看清，单独拉高了对比度。曲线上的点是逐个现算的，所以会慢慢长出来。',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'bl', label: '上图的模糊程度', opts: [[0, '原图'], [.1, '第 1 层'], [.25, '第 2 层'], [.5, '第 3 层']], val: .25 }],
        draw(g, s) { const q = [2.7, 7.3].map((c, i) => L.img(g, c, 5.75, 2, 2 * HY / HX, { hx: HX, title: ['图 1', '图 2'][i], c: ['blue', 'orange'][i] })); const lh = s.bl ? { nx: 40, lo: null, hi: null } : { nx: 40 }; pic(g, s, 'A', s.bl, q[0], ren(T1, s.bl), lh); pic(g, s, 'B', s.bl, q[1], ren(mul(T1, invT(gOf(1.2))), s.bl), lh); s.P = CURVE.P; CURVE.go(); const p = g.panel(.02, .53, .98, .98, { title: '对齐后的误差（像素，截到 50）　横轴：运动造成的像点位移（像素）', x: [-6, 122], y: [-6, 55] }); p.line(0, 0, 118, 0, { c: 'line' }); [0, 25, 50].forEach(v => p.text(0, v, String(v), { align: 'right', dx: -8, fs: 12, c: 'mut' })); [20, 40, 60, 80, 100].forEach(v => p.text(v, 0, String(v), { dy: 14, fs: 12, c: 'mut' })); if (!s.locked) s.P.forEach((L2, k) => { const Q = L2.map(([a, b]) => [a, Math.min(50, b)]); if (Q.length > 1) p.path(Q, { c: k ? 'green' : 'red', w: 3 }); Q.forEach(v => p.dot(...v, { r: 4.5, c: k ? 'green' : 'red' })); }); p.text(14, 40, '红：只用原图', { c: 'red', bold: 1, align: 'left' }); p.text(14, 30, '绿：4 层金字塔', { c: 'green', bold: 1, align: 'left' }); },
        info: s => { if (!s.P || s.locked) return ''; const f = k => { const i = s.P[k].findIndex(v => v[1] > 2); return i < 0 ? `${fmt(s.P[k].length ? s.P[k][s.P[k].length - 1][0] : 0, 0)} 像素内全部成功` : `${fmt(s.P[k][i][0], 0)} 像素起开始失败`; }; return `只用原图：<b class="no">${f(0)}</b><br>金字塔：<b class="ok">${f(1)}</b>`; }
      },
      {
        sec: 'B 跑起来', title: '鲁棒权重：别听走路的人的',
        q: '画面里有东西在动、有反光，这些像素会把结果带偏多少？',
        body: $`亮度恒定会被移动的人、遮挡、反光破坏。实测残差的分布比高斯更"尖头长尾"，用 <b>t 分布</b>拟合得更好（Kerl、Sturm、Cremers，2013）。对应的权重：\[w(r)=\frac{\nu+1}{\nu+(r/\sigma)^2},\qquad\nu=5\]\(\sigma\) 从数据里估计。每轮重算权重，解加权的正规方程 \(\sum w\,\mathbf J^{\top}\mathbf J\,\boldsymbol\Delta=-\sum w\,\mathbf J^{\top}r\)（第 11 章的 IRLS）。<br>画面：图 2 里多了一个不属于墙面的花箱子。右边的权重图是算法<b>自己</b>发现它的：没有人告诉它箱子在哪。`,
        bodyS: '投票选方向，绝大多数人指东，几个捣乱的乱指。公平的办法是：<b>谁和大家差得太远，就把他的票打折</b>。<br>打开权重，右图里箱子的位置自动变黑（票数接近 0），误差从几个像素降到几乎为零。',
        one: '和大家差太远的像素，自动降低发言权。', next: '相机运动会算了。没有深度相机时，深度从哪来？',
        ex: { q: $`\(\nu=5\)。残差是 \(\sigma\) 的 0、1、5、10 倍时，权重各是多少？`, s: [$`0 倍：\(6/5=1.2\)；1 倍：\(6/6=1\)`, $`5 倍：\(6/(5+25)=0.2\)`, $`10 倍：\(6/(5+100)=0.057\)`], a: '差 10 倍的像素，发言权只有正常像素的约 1/20' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'rb', label: '权重', opts: [[0, '不加权'], [1, 't 分布权重']], val: 0 }],
        draw(g, s) { const R = ALIGN({ m: .3, occ: 1, rob: s.rb, it: 18 }), q = [1.7, 5, 8.3].map((c, i) => L.img(g, c, 5.6, 1.58, 1.58 * HY / HX, { hx: HX, title: ['图 2（有箱子）', '对齐后的残差', '权重（白 = 高）'][i], c: ['orange', 'red', 'ink'][i] })), B0 = ren(R.T2), B = y => OCC(y) ? OI(y) : B0(y), W = warp(R.f.g, B); pic(g, s, 'I2', 0, q[0], B, { nx: 40 }); pic(g, s, 'R', s.rb, q[1], x => W(x) - I1(x), { nx: 40, cm: 'div', lo: -.7, hi: .7 }); pic(g, s, 'W', s.rb, q[2], x => { const r = W(x) - I1(x); return isFinite(r) ? s.rb ? wt(r, R.f.sc) : 1.2 : NaN; }, { nx: 40, lo: 0, hi: 1.25 }); s.R = R; const p = g.panel(.02, .55, .98, .98, { title: '残差越大，发言权越小（横轴：r / σ）', x: [-8.6, 8.6], y: [-.15, 1.5] }); p.line(-8, 0, 8, 0, { c: 'line' }); [-8, -4, 0, 4, 8].forEach(v => p.text(v, 0, String(v), { dy: 14, fs: 12, c: 'mut' })); p.plot(() => 1, -8, 8, { c: s.rb ? 'line' : 'red', w: s.rb ? 2 : 4 }); p.plot(r => 6 / (5 + r * r), -8, 8, { c: s.rb ? 'green' : 'gray', w: s.rb ? 4 : 2 }); p.text(6.6, 1, '平方：一视同仁', { c: s.rb ? 'mut' : 'red', dy: -13, bold: 1, fs: 13 }); p.text(5.6, .33, 't 分布', { c: s.rb ? 'green' : 'mut', bold: 1, fs: 13 }); },
        info: s => s.R ? `像点平均误差 <b class="${s.R.e < .3 ? 'ok' : 'no'}">${fmt(s.R.e, 2)}</b> 像素　平移误差 <b>${fmt(s.R.te, 1)}</b> cm，旋转误差 <b>${fmt(s.R.ro, 2)}°</b>` : ''
      },
      {
        sec: 'C 建图', title: '逆深度滤波：每来一帧，更确定一点',
        q: '单目相机没有深度，怎么一边走一边把深度算准？',
        body: $`每个像素保存一个<b>逆深度</b> \(d=1/Z\) 和它的方差。新的一帧来了：沿极线搜索（第 7 章）得到一次新测量 \(d_2\pm\sigma_2\)，和旧的 \(d_1\pm\sigma_1\) 融合：\[d=\frac{\sigma_2^2d_1+\sigma_1^2d_2}{\sigma_1^2+\sigma_2^2},\qquad\sigma^2=\frac{\sigma_1^2\sigma_2^2}{\sigma_1^2+\sigma_2^2}\]越准的权重越大，融合后方差<b>一定变小</b>。这就是一维卡尔曼滤波的更新。<br>为什么存 1/Z？像素误差对应的是<b>逆深度</b>的均匀误差（\(d=\text{视差}/(fb)\)），分布接近高斯；而且无穷远就是 \(d=0\)，不用特殊处理。基线越长，这次测量越准。`,
        bodyS: '估一个瓶子有多重：第一次掂，"大概半斤到一斤"；第二次用厨房秤，准一些。把两次按<b>可信程度加权平均</b>，比任何一次都准。<br>每拖一格就多一帧观测，绿色的钟形越来越窄、越来越高，靠近粉色的真值。',
        one: '按方差加权平均，每融合一次方差必降。', next: '一秒 30 帧，每一帧都存进地图吗？',
        ex: { q: $`旧估计 \(d_1=0.5\pm0.1\)，新测量 \(d_2=0.4\pm0.05\)（单位 1/m）。融合结果是多少？对应多深？`, s: [$`\(\sigma_1^2=0.01,\ \sigma_2^2=0.0025\)，和为 0.0125`, $`\(d=\dfrac{0.0025\cdot0.5+0.01\cdot0.4}{0.0125}=\dfrac{0.00525}{0.0125}=0.42\)`, $`\(\sigma^2=\dfrac{0.01\cdot0.0025}{0.0125}=0.002\Rightarrow\sigma=0.0447\)`], a: '0.42 ± 0.045，深度约 1/0.42 = 2.38 m。比两次测量都更确定' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'n', label: '融合了几帧', min: 0, max: 8, step: 1, val: 2 }],
        init(s) { const r = LA.rng(8), d = .4; let a = .62, v = .15 ** 2; s.S = [{ d: a, v }]; range(8, k => { const sg = .12 / (k + 1) ** .5, m = d + r.n(0, sg * .8); const nv = v * sg * sg / (v + sg * sg); a = (a * sg * sg + m * v) / (v + sg * sg); v = nv; s.S.push({ d: a, v, m, sg }); }); s.true = d; },
        draw(g, s) { const q = s.S[s.n], pr = s.n ? s.S[s.n - 1] : null, N = (x, m, v) => Math.exp(-((x - m) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v), p = g.panel(.02, .03, .98, .62, { title: '逆深度的概率分布（横轴：d = 1/Z）', x: [-.02, 1.02], y: [-1, 13.5] }); p.line(0, 0, 1, 0, { c: 'line' }); [0, .2, .4, .6, .8, 1].forEach(v => p.text(v, 0, fmt(v, 1), { dy: 14, fs: 12, c: 'mut' })); p.line(s.true, 0, s.true, 12.4, { c: 'pink', dash: true, w: 2 }); p.text(s.true, 12.9, '真值 0.4（2.5 m）', { c: 'pink', bold: 1, fs: 13 }); if (pr) { p.plot(x => N(x, pr.d, pr.v), 0, 1, { c: 'gray', w: 2, dash: true, n: 120 }); p.plot(x => N(x, q.m, q.sg ** 2), 0, 1, { c: 'orange', w: 2.5, n: 120 }); } p.plot(x => N(x, q.d, q.v), 0, 1, { c: 'green', w: 4, n: 120 }); [['灰虚线：融合前', 'mut'], ['橙：新的一次测量', 'orange'], ['绿：融合后', 'green']].forEach(([t, c], i) => p.text(.72, 11.4 - i * 1.5, t, { align: 'left', c, bold: 1, fs: 13 })); const b = g.panel(.02, .68, .98, .98, { title: '深度的估计和 ±σ 范围（米）', x: [-.8, 8.6], y: [.6, 7.6] }); b.line(-.5, 2.5, 8.4, 2.5, { c: 'pink', dash: true }); s.S.slice(0, s.n + 1).forEach((v, i) => { const sd = Math.sqrt(v.v), lo = 1 / (v.d + sd), hi = Math.min(7.4, 1 / Math.max(.05, v.d - sd)); b.line(i, lo, i, hi, { c: 'green', w: 5 }); b.dot(i, 1 / v.d, { r: 5, c: 'ink' }); }); },
        info: s => { const q = s.S && s.S[s.n]; return q ? `d = <b>${fmt(q.d, 3)}</b> ± ${fmt(Math.sqrt(q.v), 3)}　⇒　深度 <b>${fmt(1 / q.d)}</b> m（真实 2.50 m）` : ''; }
      },
      {
        sec: 'C 建图', title: 'LSD-SLAM：三件事同时做',
        q: '一个实时的直接法 SLAM 系统，内部是怎么分工的？',
        body: $`<b>LSD-SLAM</b>（Large-Scale Direct，大范围直接法；Engel、Schöps、Cremers，2014）在普通 CPU 上实时跑，三个线程并行：<ol><li><b>跟踪</b>：每一帧都和当前<b>关键帧</b>做直接法对齐（第 2–6 步）</li><li><b>深度估计</b>：用跟踪好的帧做逆深度滤波，只更新有梯度的像素，叫<b>半稠密</b>地图</li><li><b>地图优化</b>：关键帧连成位姿图，做闭环（下一步）</li></ol><b>关键帧</b>：离上一个关键帧太远就新建一个，深度图投影过去当初值。判断用的是<b>平移 ÷ 平均深度</b>：同样挪 10 cm，看桌子很大，看远山几乎没动。拖动阈值看关键帧数量。`,
        bodyS: '旅行写日记：不会每秒都写，<b>到了新地方才写一页</b>。每页是一个关键帧，路上的零碎见闻都补进当前这一页。<br>一个人看路，一个人记笔记，一个人晚上整理地图，三个人同时干活，谁也不等谁。',
        one: '跟踪每帧，深度细化，关键帧连成图。', next: '绕了一圈回到起点，发现地图接不上，怎么修？',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'th', label: '新建关键帧的阈值（平移 ÷ 深度）', min: .08, max: .6, step: .02, val: .24 }],
        init(s) { s.F = range(161, i => { const u = i / 160; return { p: [.6 + 8.8 * u, 1.75 + .75 * Math.sin(u * 7)], z: 1.5 + 2.6 * Math.max(0, Math.sin(u * 3.4 - .4)) }; }); },
        draw(g, s, t) { if (s.key !== s.th) { s.key = s.th; s.K = [0]; s.F.forEach((f, i) => { const k = s.F[s.K[s.K.length - 1]]; if (norm(sub(f.p, k.p)) / k.z > s.th) s.K.push(i); }); } const i = Math.floor(t * 14) % 161, f = s.F[i], kn = s.K.filter(k => k <= i), last = s.F[kn[kn.length - 1]], nw = i - kn[kn.length - 1] < 5; [['跟踪', '每一帧\n求位姿 ξ', 'blue', 1.75, true], ['深度估计', '更新当前关键帧的\n逆深度和方差', 'orange', 5, i % 3 < 2], ['地图优化', '新关键帧进来\n调整整张位姿图', 'green', 8.25, nw]].forEach(([a, b, c, x, on]) => { g.box(x, 6.3, 2.9, 1.9, '', { c, fill: on ? c : 'panel', fa: on ? .18 : 1 }); g.text(x, 6.85, a, { c, bold: 1, fs: 18 }); g.text(x, 6.05, b, { fs: 14 }); }); g.arrow(3.25, 6.3, 3.5, 6.3, { c: 'ink' }); g.arrow(6.5, 6.3, 6.75, 6.3, { c: 'ink' }); g.rect(.2, .3, 9.6, 4.35, { c: 'line', fill: 'panel', r: 10 }); g.text(.45, 4.35, '俯视：相机一路向右走，灰色的墙越远，关键帧越稀', { align: 'left', bold: 1, fs: 14 }); g.path(s.F.map(q => [q.p[0], Math.min(4.1, q.p[1] + q.z * .55)]), { c: 'gray', w: 5 }); g.path(s.F.map(q => q.p), { c: 'line', w: 2 }); s.K.forEach(k => g.dot(...s.F[k].p, { r: 5, fill: 'none', ring: 'gray', w: 1.5 })); kn.forEach(k => g.dot(...s.F[k].p, { r: 7, c: 'green' })); g.line(...last.p, ...f.p, { c: 'blue', w: 2, dash: true }); g.dot(...f.p, { r: 8, c: 'blue' }); g.line(...f.p, f.p[0], Math.min(4.1, f.p[1] + f.z * .55), { c: 'orange', w: 1.5, dash: true }); s.r = norm(sub(f.p, last.p)) / last.z; },
        info: s => s.K ? `全程 161 帧，关键帧 <b>${s.K.length}</b> 个（绿）　当前 平移 ÷ 深度 = <b>${fmt(s.r)}</b>，阈值 ${fmt(s.th)}` : ''
      },
      {
        sec: 'C 建图', title: '闭环：绕一圈回来，哪里对不上',
        why: ['增量走法会漂移（第 10 章），单目相机漂掉的东西还要多一样。', '认出"我来过这里"，就有机会把一路的误差摊平。', '日常：绕湖走一圈回到起点，才发现地图首尾没接上｜工程里：扫地机认出充电座，整张地图一下子变正'],
        g: { q: '单目 SLAM 绕一圈回到起点。除了位置和朝向，还会对不上什么？', o: ['照片的颜色', '相机的内参', '重建的尺度'], a: 2, why: '单目的尺度本来就是任意的（第 9 章），每传一步差一点点，走一圈下来单位长度可能差了近一半。' },
        q: '回到起点发现接不上，误差怎么摊回去？',
        body: $`<b>位姿图</b>：节点 = 关键帧位姿 \(g_i\)（这里取相机 → 世界，是第 3 章 \(g\) 的逆），边 = 两帧之间测到的相对位姿 \(\boldsymbol\xi_{ij}\)。认出老地方就加一条<b>闭环边</b>，然后最小化所有边的矛盾：\[E=\sum_{(i,j)}\big\|\log\big(g_{ij}^{-1}\,g_i^{-1}g_j\big)\big\|^2_{\Sigma_{ij}}\]不碰任何三维点，几千个关键帧也很快。<br>单目要用 <b>Sim(3)</b>：在旋转、平移之外多一个尺度 \(s\)，共 7 个自由度：\[\mathbf X'=s\,\mathbf R\mathbf X+\mathbf T\]画面三选一都是真算的。圆圈大小 = 那一段地图的尺度。只优化位姿时，两头单位不同，硬接只会把形状拉歪。`,
        bodyS: '一条用皮筋串起来的手链，围成一圈却合不上口。把两头<b>扣上</b>，每段皮筋都分担一点点，整条就圆了。<br>可如果珠子越往后越小（尺度漂移），不让珠子变大，硬扣上只会扭成怪形。切换三种做法看看。',
        one: '闭环把误差摊到整圈；单目必须用 Sim(3)。', next: '特征法有光束法平差，直接法能不能也把所有东西一起优化？',
        scene: '2d', view: { x: [-4.6, 4.6], y: [-3.4, 3.6] },
        knobs: [{ type: 'chips', k: 'm', label: '做法', opts: [['o', '不闭环'], ['e', '只优化位姿'], ['s', '连尺度一起']], val: 'o' }],
        draw(g, s, t, dt) { const D = LOOP(), P = D.A[s.m]; s.D = D; const k = 1 - Math.exp(-(dt || .05) * 4); s.q = (s.q || D.A.o).map((a, i) => ({ p: lerp(a.p, P[i].p, k), l: lerp(a.l, P[i].l, k) })); g.poly(D.tp, { c: 'gray', w: 6, a: .35 }); g.text(0, 0, '灰 = 真实路线', { c: 'mut', bold: 1 }); if (s.locked) return; const c = { o: 'orange', e: 'red', s: 'green' }[s.m]; g.path(s.q.map(q => q.p), { c, w: 3 }); if (s.m !== 'o') g.line(...s.q[D.n - 1].p, ...s.q[0].p, { c, w: 3, dash: true }); s.q.forEach(q => g.dot(...q.p, { r: 8 * Math.exp(q.l), c })); g.dot(...D.tp[0], { r: 9, fill: 'none', ring: 'ink', w: 3 }); g.text(...D.tp[0], '起点', { bold: 1, dx: 30 }); g.dot(...s.q[D.n - 1].p, { r: 12, fill: 'none', ring: 'blue', w: 3 }); g.text(...s.q[D.n - 1].p, '最后一个关键帧', { c: 'blue', bold: 1, dy: 24 }); },
        info: s => s.D && !s.locked ? `关键帧位置误差 <b class="${s.D.er[s.m] < .3 ? 'ok' : 'no'}">${fmt(s.D.er[s.m])}</b>（路线宽约 6.8）　最后一帧的尺度 <b>${fmt(Math.exp(s.D.A[s.m][s.D.n - 1].l))}</b>（应为 1）` : ''
      },
      {
        sec: 'D 联合优化', title: 'DSO：窗口里全部一起调',
        q: '直接法也能做光束法平差吗？',
        body: $`<b>DSO</b>（Direct Sparse Odometry，Engel、Koltun、Cremers）：在最近几个关键帧组成的<b>滑动窗口</b>里，用高斯–牛顿<b>同时</b>优化位姿、逆深度、内参，代价是光度误差。<ul><li><b>稀疏</b>：均匀挑一些有梯度的点，点与点不相连，Schur 补照样好用（第 11 章）</li><li><b>边缘化</b>：旧帧移出窗口时，用 Schur 补把它的信息留成一个先验</li><li><b>曝光参数</b>：每帧多两个未知数 \(a,b\)，允许整张图变亮变暗</li></ul>\[r=I_2(w(\mathbf x))-\big(e^{a}I_1(\mathbf x)+b\big)\]画面：图 2 的曝光变暗了。不估计 \(a,b\)，亮度差被误当成运动。下面是四个代表系统的位置。`,
        bodyS: '同一间屋子，相机自动调了曝光，照片整体变暗。不知道这件事，就会以为"东西挪了才变暗"。给每张照片配一个<b>亮度旋钮和对比度旋钮</b>，让程序自己去调，就不会冤枉相机运动。<br>切换开关，看误差从有到无。',
        one: 'DSO = 直接法 + 稀疏点 + 窗口内联合优化。', next: '地图还是稀稀拉拉的点。怎么得到一整片光滑的表面？下一章：稠密重建。',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'af', label: '曝光参数 a、b', opts: [[0, '不估计'], [1, '一起估计']], val: 0 }],
        draw(g, s) { const R = ALIGN({ m: .3, ga: .75, be: .12, aff: s.af, it: 12 }), q = [1.7, 5, 8.3].map((c, i) => L.img(g, c, 5.85, 1.55, 1.55 * HY / HX, { hx: HX, title: ['图 1', '图 2（对比度变了）', '对齐后的残差'][i], c: ['blue', 'orange', 'red'][i] })), B0 = ren(R.T2), B = y => .75 * B0(y) + .12, W = warp(R.f.g, B); pic(g, s, 'I1', 0, q[0], I1, { nx: 40 }); pic(g, s, 'I2', 0, q[1], B, { nx: 40 }); pic(g, s, 'R', s.af, q[2], x => W(x) - R.f.al * I1(x) - R.f.bt, { nx: 40, cm: 'div', lo: -.5, hi: .5 }); s.R = R; const X = [2.9, 5.1, 7.3], cw = 2.1, y0 = 3.9; ['稀疏', '半稠密', '稠密'].forEach((t, i) => g.text(X[i], y0, t, { bold: 1 })); [['间接法', 'blue', ['ORB-SLAM', '', '']], ['直接法', 'orange', ['DSO', 'LSD-SLAM', 'DTAM']]].forEach(([t, c, r], j) => { const y = y0 - .85 - j * 1.25; g.text(1, y, t, { c, bold: 1 }); r.forEach((v, i) => { g.rect(X[i] - cw / 2, y - .5, cw, 1, { c: 'line', fill: v ? c : 'panel', fa: v ? .16 : 1, r: 8 }); if (v) g.text(X[i], y, v, { bold: 1, fs: 16 }); }); }); g.text(5.1, .85, '横向：用多少像素　　纵向：最小化位置误差还是亮度误差', { c: 'mut', fs: 13 }); },
        info: s => s.R ? `像点误差 <b class="${s.R.e < .1 ? 'ok' : 'no'}">${fmt(s.R.e, 2)}</b> 像素，平移误差 <b>${fmt(s.R.te, 1)}</b> cm${s.af ? `<br>估计出：对比度 ${fmt(s.R.f.al)}（真实 0.75），偏移 ${fmt(s.R.f.bt)}（真实 0.12）` : ''}` : ''
      }
    ],
    quiz: [
      { q: '直接法和间接法最根本的区别是？', o: ['直接法只用关键帧估计运动，间接法每帧都用', '直接法最小化亮度差，间接法最小化像点位置差', '直接法不需要相机内参，间接法必须先做标定', '直接法能实时运行，间接法做不到实时'], a: 1, e: '光度误差对重投影误差。直接法跳过特征提取和匹配，几何和对应关系在同一个优化里求出来。' },
      { q: '光度误差对相机运动的雅可比是？', o: ['梯度乘投影雅可比', '投影雅可比矩阵的逆', '只用图像梯度就够', '深度对时间的导数'], a: 0, e: '链式法则：(1×2)(2×6) = 1×6。梯度为 0 的像素没有贡献。' },
      { q: '用图像金字塔的主要目的是？', o: ['去掉匹配外点', '估计曝光时间', '节省硬盘空间', '扩大收敛域'], a: 3, e: '模糊层里细节消失，坡变长，远处的初值也能走对方向，所以能容忍更大的运动。计算量减少是附带的好处。' },
      { q: $`两个独立的逆深度估计，方差分别是 \(\sigma_1^2\) 和 \(\sigma_2^2\)。融合后的方差？`, o: ['取两者的平均', '取较大的', '比两者都小', '两者之和'], a: 2, e: $`\(\sigma^2=\sigma_1^2\sigma_2^2/(\sigma_1^2+\sigma_2^2)\)，即 \(1/\sigma^2=1/\sigma_1^2+1/\sigma_2^2\)：信息量相加。` },
      { q: '单目 SLAM 的闭环优化为什么用 Sim(3) 而不是 SE(3)？', o: ['Sim(3) 的参数比较少', 'SE(3) 表示不了绕光轴的旋转', '尺度也会漂移，要允许每个关键帧调整尺度', '为了顺便补偿镜头的径向畸变'], a: 2, e: '单目每传一步尺度都有小误差。闭环两端单位不同，必须多一个尺度自由度才能接上。双目和 RGB-D 的尺度已知，用 SE(3) 就够。' },
      { q: 'LSD-SLAM 的地图叫"半稠密"，因为？', o: ['只保存一半的关键帧', '只给有梯度的像素估深度', '分辨率降了一半', '一半用特征点，一半用像素'], a: 1, e: '没有梯度的地方，沿极线搜索时处处一样，深度定不出来，所以跳过。' }
    ],
    drills: [
      { en: $`State one Gauss–Newton iteration of direct image alignment, and give the size of every quantity (n pixels).`, q: $`写出直接法图像对齐的一轮高斯–牛顿，并说明每个量的大小（n 个像素）。`, s: [$`对每个像素：\(\mathbf X'=e^{\hat{\boldsymbol\xi}}D_1(\mathbf x)\mathbf x\)，\(r=I_2(\pi(\mathbf X'))-I_1(\mathbf x)\)（1 个数）`, $`\(\mathbf J=\nabla I_2^{\top}\,\partial\pi/\partial\boldsymbol\xi\)：(1×2)(2×6) = 1×6`, $`累加 \(\mathbf A=\sum\mathbf J^{\top}\mathbf J\)（6×6），\(\mathbf b=\sum\mathbf J^{\top}r\)（6×1）`, $`解 \(\mathbf A\boldsymbol\Delta=-\mathbf b\)，更新 \(g\leftarrow e^{\hat{\boldsymbol\Delta}}g\)`], a: '和像素数无关，每轮只解一个 6×6 的方程组；n 只影响累加的时间，而且容易并行' },
      { en: $`A point has camera coordinates \((0,0,4)\), and the image gradient at its projection is \((8,-4)\). Compute the 1×6 Jacobian.`, q: $`点在相机坐标 \((0,0,4)\)，像点处梯度 \((8,-4)\)。求 1×6 雅可比。`, s: [$`\(x=y=0,\ 1/Z=0.25\)`, $`第 1 行：\((0.25,0,0,0,1,0)\)；第 2 行：\((0,0.25,0,-1,0,0)\)`, $`\(8\times\) 第 1 行 \(-4\times\) 第 2 行`], a: $`\((2,\ -1,\ 0,\ 4,\ 8,\ 0)\)。图像中心的点对前后移动和歪头完全不敏感` },
      { en: $`The inverse depth prior is \(0.5\pm0.2\), followed by two measurements \(0.3\pm0.2\) and \(0.25\pm0.1414\) (variance 0.02). Compute the final estimate.`, q: $`逆深度先验 \(0.5\pm0.2\)，连续两次测量 \(0.3\pm0.2\) 和 \(0.25\pm0.1414\)（方差 0.02）。求最终估计。`, s: [$`第一次：方差相同，\(d=0.4\)，\(\sigma^2=0.04\cdot0.04/0.08=0.02\)`, $`第二次：方差又相同（都是 0.02），\(d=(0.4+0.25)/2=0.325\)，\(\sigma^2=0.01\)`], a: '0.325 ± 0.1，深度约 3.08 m。融合顺序不影响结果，因为信息量是相加的' },
      { en: $`Compare: a corridor (white walls, little texture, stable lighting) and a handheld outdoor video with fast shaking (strong lighting changes, large inter-frame motion). Is a direct or an indirect method better suited to each? Justify your answer.`, q: '比较：走廊（白墙、少纹理、光照稳定）和户外快速摇晃的手持视频（光照变化大、帧间位移大）。分别适合直接法还是间接法？说明理由。', s: ['走廊：角点少，但门框、墙角线有梯度；光照稳定，满足亮度恒定', '手持视频：位移大超出收敛域，自动曝光破坏亮度恒定；特征描述子对亮度变化和大位移不敏感'], a: '走廊用直接法，手持视频用间接法。也有混合做法：直接法跟踪，特征点做重定位和闭环' }
    ],
    summary: [
      { t: '光度误差', d: '反投影、搬运、投影、比亮度', f: 'E(\\boldsymbol\\xi)=\\sum[I_2(w(\\mathbf x,\\boldsymbol\\xi))-I_1(\\mathbf x)]^2' },
      { t: '雅可比', d: '图像梯度乘投影雅可比', f: '\\mathbf J=\\nabla I_2^{\\top}\\,\\partial\\pi/\\partial\\boldsymbol\\xi' },
      { t: '金字塔', d: '从模糊到清楚，扩大收敛域', f: '' },
      { t: '鲁棒权重', d: '残差大的像素自动打折', f: 'w=\\frac{\\nu+1}{\\nu+(r/\\sigma)^2}' },
      { t: '逆深度融合', d: '按方差加权，信息量相加', f: '\\frac1{\\sigma^2}=\\frac1{\\sigma_1^2}+\\frac1{\\sigma_2^2}' },
      { t: '闭环', d: '单目用 Sim(3)，尺度一起摊平', f: '\\mathbf X\'=s\\mathbf R\\mathbf X+\\mathbf T' }
    ],
    read: [
      { b: 'z', s: '第 9 章、第 11 章', t: '先读运动估计里的直接对齐，再读由运动恢复结构与 SLAM。' },
      { b: 'm', s: '第 4 章 4.3.1 节', t: '小基线下的亮度恒定假设，直接法的出发点。' }
    ]
  });
})();
