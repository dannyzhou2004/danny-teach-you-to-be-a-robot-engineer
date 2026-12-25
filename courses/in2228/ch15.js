/* IN2228 第 15 章：增量重建、初始像对、径向畸变、相机+IMU、尺度、因子图、边缘化、形状表示、最小曲面、单图重建、时空重建 */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, dot, det, svd, inv, solve, lstsq, zeros, I, T: tr, fmt, seg, clamp, range, lerp, rng, mean, sum } = LA, PI = Math.PI;
  const tri2 = (b, x1, x2) => b / (x1 - x2);

  /* 初始像对：二维俯视，两台相机朝 +z，横向相距 b，像点带噪声 → 40 个点的相对深度误差均方根、还能匹配上的比例 */
  const PAIR = b => { const r = rng(5), pts = range(40, () => [(r() - .5) * 2, 4 + r() * 2]), sg = .002; let e = 0, n = 0; pts.forEach(([x, z]) => { for (let k = 0; k < 6; k++) { const x1 = x / z + sg * r.n(), x2 = (x - b) / z + sg * r.n(), d = x1 - x2; e += d > 1e-4 ? Math.min(1, ((b / d - z) / z) ** 2) : 1; n++; } }); return { err: Math.sqrt(e / n), match: Math.exp(-b * b / 3.2), pts }; };

  /* 径向畸变（除法模型）：x_u = x_d / (1 + k r_d²)。两台相机看一团三维点，像点加上畸变 */
  const ddist = (p, k) => { const r = Math.hypot(...p); if (!k || r < 1e-9) return p.slice(); const rd = (1 - Math.sqrt(1 - 4 * k * r * r)) / (2 * k * r); return scale(p, rd / r); };
  const und = (p, k) => scale(p, 1 / (1 + k * (p[0] * p[0] + p[1] * p[1])));
  const RIG = (() => { const r = rng(11), R = mul(LA.roty(-.25), LA.rotx(.06)), T = [1, .05, .1], a = [], b = []; while (a.length < 60) { const X = [(r() - .5) * 12, (r() - .5) * 9, 2 + r() * 5], Y = add(mul(R, X), T), p = [X[0] / X[2], X[1] / X[2]], q = [Y[0] / Y[2], Y[1] / Y[2]]; if (Math.abs(p[0]) < 1 && Math.abs(p[1]) < .75 && Math.abs(q[0]) < 1 && Math.abs(q[1]) < .75) { a.push(p); b.push(q); } } return { a, b }; })();
  const epiRms = (a, b) => { const { E } = L.eight(a, b, { norm: 1, F: 1 }); return Math.sqrt(mean(a.map((p, i) => { const l = mul(E, L.h(p)), m = mul(tr(E), L.h(b[i])), e = dot(L.h(b[i]), l); return e * e / (l[0] ** 2 + l[1] ** 2 + m[0] ** 2 + m[1] ** 2); }))); };
  const LAM = k => { const F = 500, r = rng(2), da = RIG.a.map(p => ddist(p, k).map(v => v + r.n() * .3 / F)), db = RIG.b.map(p => ddist(p, k).map(v => v + r.n() * .3 / F)), ks = range(61, i => -.4 + i * .01), res = ks.map(c => F * epiRms(da.map(p => und(p, c)), db.map(p => und(p, c)))), i = res.indexOf(Math.min(...res)); return { da, db, ks, res, best: ks[i], min: res[i] }; };

  /* IMU：一维运动，真实位置 p(t)=sin(1.3t)+0.3t；加速度计 200 Hz，带零偏和白噪声；相机 10 Hz，带噪声 */
  const P = t => Math.sin(1.3 * t) + .3 * t, V = t => 1.3 * Math.cos(1.3 * t) + .3, A = t => -1.69 * Math.sin(1.3 * t);
  const INS = (bias, camOn) => { const r = rng(4), dt = .005, T = 8, out = []; let p = P(0), v = V(0), bh = 0, k = 0; const cam = []; for (let i = 0; i <= T / dt; i++) { const t = i * dt, a = A(t) + bias + .15 * r.n() - bh; p += v * dt + .5 * a * dt * dt; v += a * dt; if (i % 20 === 0) { const z = P(t) + .02 * r.n(); cam.push([t, z]); if (camOn && i) { const e = z - p; p += .5 * e; v += 1.2 * e; bh -= .9 * e; } } if (i % 8 === 0) out.push([t, p]); k++; } const err = Math.abs(out[out.length - 1][1] - P(T)); return { out, cam, err, bh }; };

  /* 尺度：单目给出 z = p/s（少一个未知尺度 s）。取三个时刻的二阶差分，和 IMU 的加速度比 */
  const SCALE = (amp, noise) => { const r = rng(9), h = .25, s0 = 2.5, D = [], C = []; for (let t = h; t < 6; t += h) { const pos = u => amp * Math.sin(1.7 * u) + .8 * u, z = u => pos(u) / s0; const zz = [z(t - h) + noise * r.n(), z(t) + noise * r.n(), z(t + h) + noise * r.n()]; C.push((zz[0] - 2 * zz[1] + zz[2]) / (h * h)); D.push(-amp * 2.89 * Math.sin(1.7 * t) + .05 * r.n()); } const s = dot(C, D) / dot(C, C); return { C, D, s, s0 }; };

  /* 因子图：4 个关键帧位姿 x1..x4，3 个路标 l1..l3 */
  const VARS = ['x1', 'x2', 'x3', 'x4', 'l1', 'l2', 'l3'];
  const FAC = { vis: [[0, 4], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6]], imu: [[0, 1], [1, 2], [2, 3]], prior: [[0]] };
  const HESS = on => { const H = range(7, () => Array(7).fill(0)); Object.keys(FAC).forEach(k => { if (on[k]) FAC[k].forEach(f => { if (f.length === 1) H[f[0]][f[0]] += 1; else { const [i, j] = f; H[i][i] += 1; H[j][j] += 1; H[i][j] -= 1; H[j][i] -= 1; } }); }); return H; };

  /* 边缘化：链 x1-x2-x3-x4 加一个路标 l（被 x1、x2、x3 看到）。信息矩阵按 [x1,x2,x3,x4,l] 排 */
  const CHAIN = (() => { const H = zeros(5, 5), b = Array(5).fill(0), f = (J, z, w) => { for (let i = 0; i < 5; i++) { b[i] += w * J[i] * z; for (let j = 0; j < 5; j++) H[i][j] += w * J[i] * J[j]; } }; f([1, 0, 0, 0, 0], 0, 4); f([-1, 1, 0, 0, 0], 1.1, 2); f([0, -1, 1, 0, 0], .9, 2); f([0, 0, -1, 1, 0], 1.05, 2); f([-1, 0, 0, 0, 1], 2.1, 1); f([0, -1, 0, 0, 1], .95, 1); f([0, 0, -1, 0, 1], .1, 1); return { H, b }; })();
  const margin = (H, b, k) => { const keep = range(H.length, i => i).filter(i => i !== k), h = H[k][k]; return { keep, H: keep.map(i => keep.map(j => H[i][j] - H[i][k] * H[k][j] / h)), b: keep.map(i => b[i] - H[i][k] * b[k] / h) }; };

  /* 加权最小曲面的二维版：E(r) = 2πr·ρ(r)，ρ 在真实半径 1 处很小 */
  const rho = (r, d) => 1 - (1 - d) * Math.exp(-((r - 1) ** 2) / .03);

  /* 单图重建的二维版：剖面高度 h(x)，x∈[-1,1]，两端为 0，面积固定，长度最短。投影梯度下降 */
  const INFL = (area, it) => { const n = 41, dx = 2 / (n - 1); let h = range(n, i => area * .75 * (1 - (-1 + i * dx) ** 2)); const fix = () => { let a = sum(h) * dx; const d = (area - a) / ((n - 2) * dx); for (let i = 1; i < n - 1; i++) h[i] += d; }; fix(); for (let k = 0; k < it; k++) { const s = range(n - 1, i => { const m = (h[i + 1] - h[i]) / dx; return m / Math.sqrt(1 + m * m); }); const nh = h.slice(); for (let i = 1; i < n - 1; i++) nh[i] += .001 * (s[i] - s[i - 1]) / dx; h = nh; fix(); } let len = 0; for (let i = 0; i < n - 1; i++) len += Math.hypot(dx, h[i + 1] - h[i]); return { h, len, dx }; };

  /* 时空：半径随时间变化，逐帧观测带噪声；加时间平滑项后解三对角方程 (I + λDᵀD) r = z */
  const SPT = (lam, jump) => { const r = rng(21), n = 30, gt = range(n, i => 1 + .35 * Math.sin(i * .21) + (jump && i >= 15 ? .5 : 0)), z = gt.map(v => v + .12 * r.n()), M = zeros(n, n); for (let i = 0; i < n; i++) M[i][i] = 1; for (let i = 0; i < n - 1; i++) { M[i][i] += lam; M[i + 1][i + 1] += lam; M[i][i + 1] -= lam; M[i + 1][i] -= lam; } const x = solve(M, z), rms = a => Math.sqrt(mean(a.map((v, i) => (v - gt[i]) ** 2))); return { gt, z, x, e0: rms(z), e1: rms(x) }; };

  RCI.chapter(15, {
    title: '实践中的三维视觉', en: '3D Computer Vision in Practice',
    intro: { need: '八点算法（第 8 章）、光束法平差和 Schur 补（第 11 章）、变分与 TSDF（第 13 章）。', goals: ['说出增量式重建的步骤和容易失败的位置', '解释相机和惯性传感器为什么互补，尺度从哪里来', '画出一个小问题的因子图，写出信息矩阵的非零位置', '说清边缘化做了什么、付出什么代价', '解释最小曲面的收缩偏差和两种补救办法'] },
    steps: [
      {
        sec: 'A 增量重建', title: '一套现成的重建软件，内部怎么走',
        q: '前面学的零件都齐了。把它们接起来给一堆照片用，先做什么、后做什么？',
        why: ['考试要能说出流程和每一步用的是哪条几何。', '软件报错时，得知道是哪一环出的问题。', '日常：拼一幅大拼图，先找两块能对上的，再一块块接｜工业现场：给产线或工地建模，常直接用开源工具 COLMAP'],
        body: $`常用的开源流水线 <b>COLMAP</b> 做的是<b>增量式重建</b>：<ol><li>每张图提特征，两两匹配</li><li><b>几何验证</b>：用 RANSAC 估 \(\mathbf F\)、\(\mathbf E\) 或单应，内点太少的像对丢掉</li><li>挑一对图初始化，三角化第一批点</li><li>循环：用 PnP 给新图定位 → 三角化新点 → 光束法平差 → 剔除坏点</li></ol>容易出问题的地方：内参给错、阈值不合适、匹配质量差、初始像对选坏。拖动画面里的"出问题的地方"，看错误从哪一环往后传。`,
        bodyS: '像搭积木塔：先把两块<b>底座</b>放稳，以后每次只加一块，加完扶正一下。<br>底座放歪了，上面全歪；某一块认错了位置，塔从那里开始斜。',
        one: '匹配 → 几何验证 → 两图起步 → 一张张加，反复平差。', next: '起步用哪两张图，结果差别很大。该挑什么样的？',
        scene: '2d', view: { x: [0, 10], y: [0, 7] },
        knobs: [{ type: 'chips', k: 'f', label: '出问题的地方', opts: [[0, '一切正常'], [1, '匹配太差'], [2, '内参给错'], [3, '起步像对太近']], val: 0 }],
        draw(g, s, t) { const N = ['提特征、两两匹配', '几何验证（RANSAC）', '两张图初始化', '加一张图（PnP）', '三角化新点', '光束法平差'], bad = [null, 0, 1, 2][s.f], cur = Math.floor(t * 1.4) % 6, y = i => 6.35 - i * 1.05, w = g.narrow ? 7 : 4.6; N.forEach((n, i) => { const hit = bad != null && i === bad, down = bad != null && i > bad, c = hit ? 'red' : down ? 'orange' : 'green'; g.box(5, y(i), w, .72, n, { c, fill: c, fa: i === cur ? .35 : .08, w: i === cur ? 3.5 : 2, fs: 15 }); if (i < 5) g.arrow(5, y(i) - .37, 5, y(i + 1) + .37, { c: 'mut', w: 2 }); }); g.path([[5 + w / 2, y(5)], [5 + w / 2 + .7, y(5)], [5 + w / 2 + .7, y(3)], [5 + w / 2 + .05, y(3)]], { c: 'mut', w: 2, dash: true }); g.text(5 + w / 2 + .7, y(4), '下一张', { c: 'mut', fs: 13, dx: 26 }); },
        info: s => ['每一环都过：内点够多，相机和点一批批加进来。', '匹配错得太多时，RANSAC 找不到稳定的模型，像对被丢掉，图连不成一片。', '内参错了，几何验证和本质矩阵都带偏，初始化出来的形状是扭的。', '两张图几乎在同一位置拍：视差太小，第一批点的深度很不准，后面全靠这批点定位。'][s.f]
      },
      {
        sec: 'A 增量重建', title: '起步的两张图，该怎么挑',
        q: '匹配点最多的两张图，是不是最好的起点？',
        why: ['后面每一张图都靠起步这批点来定位，起步错了很难救回来。', '要在"认得出对应点"和"看得出远近"之间取舍。', '日常：判断一根柱子有多远，挪半步比原地看有用｜工业现场：无人机刚起飞时要先横向移动一段，视觉定位才初始化得起来'],
        g: { q: '要从一段视频里挑两帧做起步。挑哪种最合适？', o: ['匹配点最多的相邻两帧', '内点够多、视差也明显的两帧', '隔得最远、画面差别最大的两帧'], a: 1, why: '相邻帧匹配虽多，几乎没有视差，深度定不准；隔得太远则大量点认不出来。两头都要顾。' },
        body: $`两台相机并排时深度 \(Z=b/(x_1-x_2)\)。像点误差固定，视差 \(d=x_1-x_2\) 越小，深度的相对误差越大：\[\frac{\delta Z}{Z}\approx\frac{\delta d}{d}=\frac{Z\,\delta d}{b}\]基线 \(b\) 拉大，深度变准，但视角差大了，能匹配上的点变少。流水线因此要求起步像对同时满足：<b>内点足够多</b>、<b>三角化角足够大</b>、不是纯旋转、也不是只看到一个平面。画面里 40 个点的深度误差是按两张带噪声的像现算的。`,
        bodyS: '两只眼睛贴得太近，看远处分不出远近；分得太开，两边看到的东西<b>对不上号</b>。<br>挑一个中间的距离：认得出，也量得准。',
        note: '"还能匹配上的比例"是示意曲线，真实数值取决于场景和特征；深度误差是真算的。',
        one: '起步像对要内点多，也要视差大。', next: '镜头把直线拍弯了，后面的几何还成立吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'b', label: '基线 b（米）', min: .02, max: 2.5, step: .02, val: .1 }],
        draw(g, s) { const m = PAIR(s.b); s.R = m; const p = g.panel(.02, .03, .98, .97, { title: '随基线 b（米）怎么变', x: [0, 2.5], y: [0, 1.05], free: true, pad: { l: 34, r: 8, t: 8, b: 30 } }), key = 'c'; if (!s[key]) s[key] = range(63, i => { const b = .02 + i * .04, q = PAIR(b); return [b, q.err, q.match]; }); p.axes({ xl: '', yl: '', xt: [0, .5, 1, 1.5, 2, 2.5], yt: [.5] }); if (s.locked) { p.text(1.25, .55, '先猜，再看曲线', { c: 'mut', bold: 1 }); return; } p.path(s[key].map(q => [q[0], Math.min(1, q[1] * 6)]), { c: 'red', w: 3 }); p.path(s[key].map(q => [q[0], q[2]]), { c: 'blue', w: 3 }); p.line(s.b, 0, s.b, 1, { c: 'gold', w: 2, dash: true }); p.dot(s.b, Math.min(1, m.err * 6), { r: 6, c: 'red' }); p.dot(s.b, m.match, { r: 6, c: 'blue' }); p.text(1.75, .92, '蓝：还能匹配上的比例', { c: 'blue', bold: 1, fs: 13 }); p.text(1.75, .82, '红：深度误差（放大 6 倍）', { c: 'red', bold: 1, fs: 13 }); },
        info: s => s.R && !s.locked ? `基线 <b>${fmt(s.b, 2)}</b> m（场景深度 4–6 m）<br>深度相对误差 <b class="${s.R.err < .02 ? 'ok' : 'no'}">${fmt(s.R.err * 100, 1)}%</b>　匹配保留约 <b>${fmt(s.R.match * 100, 0)}%</b>` : ''
      },
      {
        sec: 'A 增量重建', title: '镜头把直线拍弯以后',
        q: '广角镜头的照片边缘是弯的。对极约束还能直接用吗？',
        why: ['针孔模型是前面所有公式的前提，畸变一大，前提就没了。', '能只靠照片对把畸变估出来，就能在重建之前把图拉直。', '日常：鱼眼镜头拍的门框是弧形的｜工业现场：机器人常用广角相机求视野，畸变必须处理'],
        g: { q: '有明显径向畸变的两张图，直接按针孔模型估基础矩阵。内点的极线误差会怎样？', o: ['和没有畸变时差不多', '明显变大，靠换矩阵消不掉', '只在图像中心附近明显变大'], a: 1, why: '畸变让像点沿半径方向挪动，挪多少和离中心的距离有关。任何一个 3×3 矩阵都描述不了这种弯曲，残差降不下去，边缘的点最严重。' },
        body: $`<b>径向畸变</b>的一种简单写法是除法模型：\[\mathbf x_u=\frac{\mathbf x_d}{1+\kappa\,r_d^2}\]\(\mathbf x_d\) 是拍到的点，\(r_d\) 是它到中心的距离，\(\kappa<0\) 对应常见的桶形畸变。一个办法：对一串候选 \(\kappa\) 把点拉直，各估一次基础矩阵，挑残差最小的那个。这一步用不到焦距，拉直以后再交给后面的流程。有的方法就是把畸变单独估出来、接到 COLMAP 前面。`,
        bodyS: '戴着一副边缘发弯的眼镜找东西，越靠边看到的位置越偏。<br>办法是先试几种"掰直"的力度，哪一种掰完以后两张照片<b>最对得上</b>，就用哪一种。',
        note: '画面是两张带畸变和 0.3 像素噪声的合成照片（焦距按 500 像素换算残差），曲线上每个点都跑了一次八点算法。',
        one: '畸变会让针孔几何失效；先估畸变，再做重建。', next: '只靠照片的系统，相机一晃、画面一糊就丢了。还能加什么传感器？',
        scene: '2d', view: { x: [0, 10], y: [0, 7] },
        knobs: [{ k: 'k', label: '镜头的真实 κ', min: -.3, max: 0, step: .05, val: -.25 }, { k: 'c', label: '候选 κ', min: -.4, max: .2, step: .01, val: 0 }],
        draw(g, s) { const k = s.locked ? -.25 : s.k; if (s.key !== k) { s.key = k; s.D = LAM(k); } const D = s.D, q = L.img(g, 2.45, 3.9, 2.3, 1.75, { hx: 1.05, title: '图 1（按候选 κ 拉直）', c: 'blue' }); range(9, i => (i - 4) * .23).forEach(v => { [range(41, j => [-1 + j * .05, v * .75]), range(33, j => [v, -.72 + j * .045])].forEach(line => { const P = line.map(p => und(ddist(p, k), s.locked ? 0 : s.c)).filter(p => q.in(p)).map(q); if (P.length > 1) g.path(P, { c: 'mut', w: 1, a: .7 }); }); }); D.da.forEach(p => q.dot(und(p, s.locked ? 0 : s.c), { r: 3.5, c: 'gold' })); if (s.locked) return; const p = g.panel(.5, .08, .99, .9, { title: '极线误差（像素）', x: [-.4, .2], y: [0, Math.max(2, Math.min(12, Math.max(...D.res) * 1.05))], free: true, pad: { l: 30, r: 8, t: 8, b: 26 } }); p.axes({ xl: 'κ', yl: '', xt: [-.4, -.2, 0, .2] }); p.clip(() => p.path(D.ks.map((c, i) => [c, D.res[i]]), { c: 'red', w: 3 })); const i = clamp(Math.round((s.c + .4) * 100), 0, 60); p.dot(s.c, D.res[i], { r: 7, c: 'gold' }); },
        info: s => s.D && !s.locked ? `候选 κ = ${fmt(s.c, 2)}：极线误差 <b>${fmt(s.D.res[clamp(Math.round((s.c + .4) * 100), 0, 60)], 2)}</b> 像素<br>曲线最低点在 κ = <b class="ok">${fmt(s.D.best, 2)}</b>（真实 ${fmt(s.k, 2)}）` : ''
      },
      {
        sec: 'B 视觉惯性', title: '相机和惯性传感器，各补什么',
        q: '手机里有一颗每秒采样几百次的传感器。为什么不能只靠它定位？',
        why: ['纯视觉在快速晃动、白墙、黑暗里会丢失。', '两种传感器的毛病刚好错开，组合后又稳又不漂。', '日常：闭着眼走几步还知道大概在哪，走远了就得睁眼看一下｜工业现场：无人机、头显常用"双目 + IMU"这种便宜组合'],
        g: { q: '只用加速度计，积分两次得到位置。零偏虽小，误差随时间怎样变化？', o: ['大致保持不变', '大致按时间成正比增大', '大致按时间的平方增大'], a: 2, why: '固定零偏积一次变成随时间线性增长的速度误差，再积一次是 ½·b·t²。时间加倍，误差约变成四倍。' },
        body: $`<b>IMU</b>（惯性测量单元）含陀螺仪（角速度）和加速度计，常见 200–1000 Hz，远快于相机的几十帧，也不怕黑和白墙。但读数带噪声和缓慢变化的<b>零偏</b> \(b\)，位置要积分两次：\[\delta p(t)\approx\tfrac12\,b\,t^2\]相机慢一些，但看到同一处景物就不会越走越偏。<b>视觉惯性里程计</b>把两者放进同一个代价里：IMU 管两帧之间的快速运动，相机把漂移和零偏拉回来。`,
        bodyS: '蒙着眼走路：脚下感觉很灵敏，每一步都知道，但走上一分钟，位置早就<b>偏到别处</b>了。<br>偶尔睁眼看一眼门框，马上就能纠正。脚感是 IMU，睁眼是相机。',
        note: '画面是一维仿真：加速度 200 Hz，相机位置 10 Hz。校正用的是固定增益，真实系统解的是优化问题。',
        one: 'IMU 快但漂，相机慢但不累积漂移，合起来用。', next: '单目相机定不出真实大小。IMU 能帮上忙吗？',
        scene: '2d', view: { x: [-.3, 8.3], y: [-1.6, 5], free: true },
        knobs: [{ k: 'b', label: '加速度计零偏', min: 0, max: .4, step: .02, val: .2, fmt: v => v.toFixed(2) + ' m/s²' }, { type: 'chips', k: 'c', label: '相机校正', opts: [[0, '关'], [1, '开']], val: 0 }],
        draw(g, s, t) { const k = s.b + '|' + s.c; if (s.key !== k) { s.key = k; s.R = INS(s.b, +s.c); s.t0 = t; } const R = s.R, T = s.locked ? 0 : clamp((t - s.t0) * 2.6, 0, 8); g.grid(1); g.axes({ xl: 't（秒）', yl: '' }); g.path(range(161, i => [i * .05, P(i * .05)]), { c: 'gray', w: 4, a: .6 }); if (!s.locked) { g.clip(() => g.path(R.out.filter(q => q[0] <= T), { c: 'red', w: 2.5 })); if (+s.c) R.cam.filter(q => q[0] <= T && q[0] % .5 < .05).forEach(q => g.dot(...q, { r: 3.5, c: 'blue' })); } g.text(.2, 4.55, '灰：真实位置', { align: 'left', c: 'mut', bold: 1, fs: 14 }); if (!s.locked) g.text(.2, 4.05, '红：估计位置', { align: 'left', c: 'red', bold: 1, fs: 14 }); },
        info: s => s.R && !s.locked ? `8 秒末的位置误差 <b class="${s.R.err < .1 ? 'ok' : 'no'}">${fmt(s.R.err, 2)}</b> m${+s.c ? `　估出的零偏 ${fmt(s.R.bh, 2)}` : `（只看零偏的理论值 ½bt² = ${fmt(32 * s.b, 1)} m）`}` : ''
      },
      {
        sec: 'B 视觉惯性', title: '单目的尺度，从哪里找回来',
        q: '单目轨迹整体差一个倍数 s。加速度计读的是米每二次方秒，怎么用它定出 s？',
        why: ['机器人要以米为单位避障和抓取。', '知道什么运动能定出尺度，才知道初始化时该怎么晃。', '日常：坐匀速电梯闭着眼感觉不到在动｜工业现场：视觉惯性系统启动时常要求拿着设备来回晃几下'],
        g: { q: '相机和 IMU 一起匀速直线运动。这段数据能定出尺度 s 吗？', o: ['能，积分加速度得到位移', '不能，加速度为零没有信息', '能，但要数据足够长才行'], a: 1, why: '匀速时加速度计只读到噪声。尺度方程是 s × 相机轨迹的加速度 = 测到的加速度，两边都接近 0，什么 s 都说得通。' },
        body: $`设单目轨迹为 \(\mathbf z(t)\)，真实位置 \(\mathbf p=s\,\mathbf z\)。两边求二阶导：\[s\,\ddot{\mathbf z}(t)=\mathbf a_{\text{IMU}}(t)\]一段数据给很多条方程，最小二乘解 \(s=\dfrac{\sum\ddot z\,a}{\sum\ddot z^{\,2}}\)。只有<b>加速度有变化</b>时分母才不趋于零。真实系统还要同时估重力方向、速度和零偏，并对 IMU 做预积分。画面里相机轨迹的二阶导用三个相邻帧的差分算。`,
        bodyS: '只看照片，分不清是小房间还是大厅。但身体知道自己<b>猛地冲出去</b>用了多大劲。<br>劲和画面里移动的快慢一对照，房间多大就出来了。一直匀速走，身体没感觉，就对不上。',
        one: '有加速和减速，IMU 才能定出单目的尺度。', next: '视觉、IMU、先验混在一个问题里，怎么画清楚谁约束谁？',
        note: '一维示意，忽略了重力和姿态。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: '来回晃动幅度', min: 0, max: 1, step: .05, val: .6 }, { k: 'n', label: '相机轨迹噪声', min: 0, max: .01, step: .001, val: .001 }],
        draw(g, s) { const k = s.a + '|' + s.n; if (s.key !== k) { s.key = k; s.R = SCALE(s.a, s.n); } const R = s.R, p = g.panel(.02, .03, .98, .97, { title: '每个时刻一个点', x: [-1.6, 1.6], y: [-3.6, 3.6], free: true, pad: { l: 30, r: 8, t: 8, b: 26 } }); p.axes({ xl: '', yl: '', xt: [-1, 0, 1], yt: [-2, 0, 2] }); p.text(1.15, -3, '横：相机轨迹的加速度', { fs: 13, c: 'mut' }); p.text(-.95, 3.1, '纵：IMU 读数', { fs: 13, c: 'mut' }); if (s.locked) return; p.clip(() => { R.C.forEach((c, i) => p.dot(c, R.D[i], { r: 4, c: 'blue' })); p.line(-1.6, -1.6 * R.s, 1.6, 1.6 * R.s, { c: 'red', w: 2.5 }); p.line(-1.6, -1.6 * R.s0, 1.6, 1.6 * R.s0, { c: 'gray', w: 1.5, dash: true }); }); },
        info: s => s.R && !s.locked ? `拟合直线的斜率就是尺度：<b class="${Math.abs(s.R.s - s.R.s0) < .15 ? 'ok' : 'no'}">${fmt(s.R.s, 2)}</b>（真实 ${fmt(s.R.s0, 1)}，灰虚线）` : ''
      },
      {
        sec: 'C 因子图', title: '因子图：谁和谁有关系',
        q: '位姿、路标、零偏、几类观测混在一起。怎样一眼看出问题的结构？',
        why: ['多传感器融合的论文和代码普遍用因子图描述问题。', '看图就能写出代价函数和信息矩阵的稀疏形状。', '日常：课程表上连线标出哪些课共用教室｜工业现场：自动驾驶和机器人的后端常用因子图库来搭'],
        body: $`<b>因子图</b>有两种节点：圆是要估的<b>变量</b>（位姿、路标、速度、零偏），方块是<b>因子</b>，每个因子是代价里的一项残差，只连它用到的变量：\[E(\boldsymbol\theta)=\sum_k\big\|\mathbf r_k(\boldsymbol\theta_{S_k})\big\|^2_{\boldsymbol\Sigma_k}\]视觉因子连一个位姿和一个路标；IMU 因子连相邻两个时刻的状态；先验因子只连一个变量。高斯–牛顿的矩阵 \(\mathbf H=\mathbf J^{\top}\boldsymbol\Sigma^{-1}\mathbf J\)：两个变量被同一个因子连着，对应的块才非零。`,
        bodyS: '一张关系网：圆圈是<b>不知道的事</b>，方块是<b>线索</b>。每条线索只说到其中一两件事。<br>没有任何线索连着的两件事，在账本上那一格就是空的。',
        one: '圆是变量，方块是残差；连着同一方块，矩阵里才有非零块。', next: '关键帧越来越多，旧的变量能直接扔掉吗？',
        scene: '2d', view: { x: [0, 10], y: [0, 7] },
        knobs: [{ type: 'chips', k: 'm', label: '加上哪些因子', opts: [['v', '只有视觉'], ['vi', '视觉 + IMU'], ['all', '再加先验']], val: 'v' }],
        draw(g, s) { const on = { vis: 1, imu: s.m !== 'v', prior: s.m === 'all' }, X = i => i < 4 ? [.9 + i * 1.45, 5.4] : [1.6 + (i - 4) * 1.45, 1.6], col = { vis: 'blue', imu: 'orange', prior: 'purple' }; s.H = HESS(on); Object.keys(FAC).forEach(k => { if (on[k]) FAC[k].forEach(f => { const a = X(f[0]), b = f.length > 1 ? X(f[1]) : [a[0], a[1] + 1.1], m = f.length > 1 ? scale(add(a, b), .5) : b; g.line(...a, ...m, { c: col[k], w: 2 }); if (f.length > 1) g.line(...m, ...b, { c: col[k], w: 2 }); g.rect(m[0] - .14, m[1] - .14, .28, .28, { fill: col[k], fa: 1, c: null }); }); }); VARS.forEach((v, i) => g.node(...X(i), v, { r: 17, c: i < 4 ? 'ink' : 'green', fill: 'panel' })); const x0 = 6.6, y0 = 5.6, c = .46; g.text(x0 + 3.5 * c, y0 + .75, 'H 的非零位置', { bold: 1, fs: 14 }); VARS.forEach((v, i) => { g.text(x0 + (i + .5) * c, y0 + .25, v, { fs: 12, c: 'mut' }); g.text(x0 - .28, y0 - (i + .5) * c, v, { fs: 12, c: 'mut' }); VARS.forEach((_, j) => g.rect(x0 + j * c + .02, y0 - (i + 1) * c + .02, c - .04, c - .04, { fill: s.H[i][j] ? (i === j ? 'green' : 'blue') : 'panel', fa: s.H[i][j] ? .8 : .5, c: 'line', w: 1, r: 2 })); }); },
        info: s => { if (!s.H) return ''; const n = s.H.flat().filter(v => v).length, ev = LA.eigSym(s.H).w, z = ev.filter(v => Math.abs(v) < 1e-9).length; return `非零格 <b>${n}</b> / 49　零特征值 <b class="${z ? 'no' : 'ok'}">${z}</b> 个${z ? '：有的量整体平移也不改变任何残差' : '：解是唯一的'}<br>（每个变量按 1 维示意）`; }
      },
      {
        sec: 'C 因子图', title: '旧变量扔掉之前，先把信息留下',
        q: '实时系统只能保留最近几帧。把旧位姿从问题里去掉，它带的约束去哪了？',
        why: ['直接删掉旧变量和它的残差，等于丢掉已经测到的信息。', '边缘化是滑动窗口里程计的核心操作，也常考它和 Schur 补的关系。', '日常：旧账本合并成一页期初余额，明细不留了｜工业现场：实时里程计靠它把计算量控制在固定范围'],
        g: { q: '把一个和几个变量相连的旧位姿边缘化掉。剩下的这些邻居之间会怎样？', o: ['原有的联系被切断', '多出它们彼此的直接联系', '联系的结构保持原样'], a: 1, why: '旧位姿原本间接地把邻居们联系在一起。消掉它以后，这层关系要直接写在邻居之间，矩阵里原来的零变成非零。' },
        body: $`把变量分成要去掉的 \(m\) 和留下的 \(k\)。在高斯近似下，对 \(m\) 做<b>边缘化</b>就是 Schur 补：\[\mathbf H'=\mathbf H_{kk}-\mathbf H_{km}\mathbf H_{mm}^{-1}\mathbf H_{mk},\qquad\mathbf b'=\mathbf b_k-\mathbf H_{km}\mathbf H_{mm}^{-1}\mathbf b_m\]\((\mathbf H',\mathbf b')\) 是加在剩余变量上的<b>先验因子</b>。线性问题里解和原来完全一样。代价：矩阵变稠；非线性问题里先验固定在边缘化那一刻的线性化点上，以后改不了。`,
        bodyS: '同事要调走了。走之前把他知道的事<b>写成备忘</b>留给原来和他打交道的几个人。<br>这几个人现在多了几条彼此之间的约定，账还是对得上的。',
        mis: '以为边缘化和"删掉旧帧"一样。删掉是连信息一起扔；边缘化把信息压成先验留下。',
        one: '边缘化 = Schur 补：信息保留为先验，矩阵变稠。', next: '有了相机位姿，稠密的表面用什么方式存？',
        scene: '2d', view: { x: [0, 10], y: [0, 7] },
        knobs: [{ type: 'chips', k: 'm', label: '对 x1 做什么', opts: [['keep', '保留'], ['drop', '直接删'], ['marg', '边缘化']], val: 'keep' }],
        draw(g, s) { const names = ['x1', 'x2', 'x3', 'x4', 'l'], m = s.locked ? 'keep' : s.m, { H, b } = CHAIN, full = solve(H, b); let idx = [0, 1, 2, 3, 4], M = H, bb = b; if (m === 'marg') { const q = margin(H, b, 0); idx = q.keep; M = q.H; bb = q.b; } else if (m === 'drop') { idx = [1, 2, 3, 4]; M = zeros(4, 4); bb = [0, 0, 0, 0]; [[0, 1, .9, 2], [1, 2, 1.05, 2], [0, 3, .95, 1], [1, 3, .1, 1]].forEach(([i, j, z, w]) => { M[i][i] += w; M[j][j] += w; M[i][j] -= w; M[j][i] -= w; bb[i] -= w * z; bb[j] += w * z; }); } const x = m === 'drop' ? null : solve(M, bb); s.R = { x, idx, full }; const c = g.narrow ? 1 : .72, x0 = 5 - idx.length * c / 2, y0 = 5.5; g.text(5, 6.45, m === 'marg' ? '边缘化之后的 H′' : m === 'drop' ? '删掉 x1 和它的残差后' : '原来的 H', { bold: 1 }); idx.forEach((v, i) => { g.text(x0 + (i + .5) * c, y0 + .25, names[v], { fs: 14, bold: 1 }); g.text(x0 - .35, y0 - (i + .5) * c, names[v], { fs: 14, bold: 1 }); idx.forEach((w, j) => { const e = M[i][j], fill = m === 'marg' && !H[v][w] && Math.abs(e) > 1e-9; g.rect(x0 + j * c + .03, y0 - (i + 1) * c + .03, c - .06, c - .06, { fill: fill ? 'orange' : Math.abs(e) > 1e-9 ? 'blue' : 'panel', fa: Math.abs(e) > 1e-9 ? .45 : .5, c: 'line', w: 1, r: 3 }); g.text(x0 + (j + .5) * c, y0 - (i + .5) * c, Math.abs(e) > 1e-9 ? fmt(e, g.narrow ? 1 : 2) : '0', { fs: 12, bg: false }); }); }); },
        info: s => { if (!s.R || s.locked) return ''; const R = s.R; if (!R.x) return '删掉以后，整个链条没有任何量固定住绝对位置：<b class="no">方程无唯一解</b>'; const j = R.idx.indexOf(3); return `x4 的解 <b>${fmt(R.x[j], 4)}</b>，保留全部变量时是 <b>${fmt(R.full[3], 4)}</b>${s.m === 'marg' ? '<br>橙色格：原来是 0、现在非零' : ''}`; }
      },
      {
        sec: 'D 稠密形状', title: '表面存成点，还是存成场',
        q: '要优化一个物体的形状，先得决定用什么数字来表示它。有哪两类做法？',
        why: ['表示方式决定内存、改形状的快慢和能不能换拓扑。', '后面的最小曲面和网络隐式表示都建立在这个选择上。', '日常：画一个圈，可以描一串控制点，也可以把圈内的格子涂色｜工业现场：CAD 多用显式曲面，三维扫描融合多用体素场'],
        body: $`<b>显式表示</b>直接给出表面上的点：点云、三角网格、样条 \(C(s)=\sum_iC_iB_i(s)\)。省内存，改几个控制点就能改形状；但两个面合并或分开时要改连接关系。<br><b>隐式表示</b>给空间里每个位置一个值：占据指示函数 \(u(x)\in\{0,1\}\)，或带符号距离 \(\phi(x)\)，表面是交界处。任意拓扑都能表示，很多优化问题可以写成凸问题；代价是内存随分辨率很快增长，更新要改整个体。`,
        bodyS: '记一个湖的形状：一种是沿岸边<b>插一圈标杆</b>；另一种是给地图上每个格子记"是水还是岸"。<br>两个小湖涨水连成一个时，插标杆的得重新排线，记格子的什么都不用管。',
        one: '显式省内存，隐式不怕拓扑变化。', next: '隐式表面里挑哪一个？让照片对得上的那个。怎么写成优化？',
        scene: '2d', view: { x: [0, 10], y: [0, 7] },
        knobs: [{ k: 'd', label: '两圆距离', min: 1.2, max: 4.2, step: .1, val: 4 }, { k: 'n', label: '每边格数', min: 12, max: 48, step: 4, val: 20 }],
        draw(g, s) { const c = [[5 - s.d / 2, 3.5], [5 + s.d / 2, 3.5]], R = 1.5, phi = p => Math.min(...c.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]) - R)), h = 6 / s.n; let inside = 0; for (let i = 0; i < Math.ceil(10 / h); i++) for (let j = 0; j < s.n; j++) { const p = [(i + .5) * h, .5 + (j + .5) * h]; if (p[0] < 10 && phi(p) < 0) { g.rect(p[0] - h / 2, p[1] - h / 2, h, h, { fill: 'blue', fa: .35, c: null }); inside++; } } c.forEach(q => { const P = range(25, k => [q[0] + R * Math.cos(k * PI / 12), q[1] + R * Math.sin(k * PI / 12)]); g.path(P, { c: 'orange', w: 2 }); P.forEach(p => g.dot(...p, { r: 2.5, c: 'orange' })); }); s.R = { n: s.n, pieces: s.d < 3 ? 1 : 2 }; g.text(5, 6.75, '橙：两个多边形（显式）　蓝：格子里 φ<0（隐式）', { fs: 13, bold: 1 }); },
        info: s => s.R ? `显式：2 × 24 个顶点 = <b>96</b> 个数<br>隐式：这一层 ${s.n}×${s.n} 网格就要 <b>${s.n * s.n}</b> 个数，三维是 <b>${(s.n ** 3).toLocaleString('en')}</b><br>隐式的连通块：<b>${s.R.pieces}</b>${s.R.pieces === 1 ? '（自动合并；多边形还是两条互相穿过的线）' : ''}` : ''
      },
      {
        sec: 'D 稠密形状', title: '只要照片一致，会得到什么曲面',
        q: '每个体素算一个"照片是否一致"的代价 ρ，找总代价最小的曲面。结果是物体表面吗？',
        why: ['这是很多稠密多视图重建的出发点。', '不认识这个偏差，就会对着"曲面缩没了"调半天参数。', '日常：让橡皮筋只求总代价小，它会缩成一团｜工业现场：扫描细杆、把手时，常见被磨掉或收缩'],
        g: { q: '最小化 ∫ρ(s) ds，ρ 恒为正、在真实表面处很小。全局最小的曲面是哪个？', o: ['正好落在真实表面上', '空的曲面，代价为零', '撑到整个体积的外边界'], a: 1, why: '每一小块曲面的代价都是正的。什么曲面都不放，总代价是 0，比任何非空曲面都小。这叫收缩偏差。' },
        body: $`<b>光度一致性</b> \(\rho(x)\in[0,1]\)：体素投到各张图上颜色越接近，值越小。重建写成加权最小曲面：\[\min_S\int_S\rho(s)\,ds\]曲面越小积分越小，全局最优是<b>空集</b>，这叫<b>收缩偏差</b>。早期做法从一个初始曲面做梯度下降，停在局部极小上。想求全局解，要加约束挡住收缩，例如<b>轮廓一致</b>：每张图轮廓内的视线上至少有一个体素被占据，轮廓外的视线上一个都没有。把 \(u\) 放宽到 \([0,1]\) 后约束集和能量都是凸的，解完再取阈值（第 13 章）。`,
        bodyS: '让一根橡皮筋去套一个杯子：它喜欢停在杯沿上，可<b>缩到没有</b>才是最省劲的。<br>所以要加一条规矩：照片里看得见杯子的那些方向上，橡皮筋里面必须有东西。',
        note: '二维版：曲面是半径 r 的圆，代价 E(r) = 2πr·ρ(r)。轮廓约束在这里简化成"半径不能小于轮廓给出的下限"。',
        one: '只最小化加权面积，最优解是什么都没有。', next: '只有一张照片时，连"两条视线相交"都没有了，还能重建吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'r', label: '圆的半径 r', min: 0, max: 1.6, step: .02, val: 1 }, { k: 'd', label: '表面处的 ρ', min: .02, max: .6, step: .02, val: .1 }, { type: 'chips', k: 'c', label: '轮廓约束', opts: [[0, '无'], [1, '有（r ≥ 0.9）']], val: 0 }],
        draw(g, s) { const E = r => 2 * PI * r * rho(r, s.d), p = g.panel(.02, .03, .98, .97, { title: '总代价 E(r)', x: [0, 1.6], y: [0, 11], free: true, pad: { l: 30, r: 8, t: 8, b: 26 } }); p.axes({ xl: 'r', yl: '', xt: [0, .5, 1, 1.5], yt: [0, 5, 10] }); if (s.locked) return; const lo = +s.c ? .9 : 0; if (lo) p.rect(0, 0, lo, 11, { fill: 'red', fa: .1, c: null, r: 0 }); p.path(range(161, i => [i * .01, E(i * .01)]), { c: 'blue', w: 3 }); let best = lo; for (let r = lo; r <= 1.6; r += .005) if (E(r) < E(best)) best = r; p.dot(best, E(best), { r: 8, c: 'green' }); p.text(best, E(best), '最小值', { c: 'green', bold: 1, dy: -16, dx: 24, fs: 13 }); p.dot(s.r, E(s.r), { r: 6, c: 'gold' }); s.R = { e: E(s.r), best }; },
        info: s => s.R && !s.locked ? `当前 E(${fmt(s.r, 2)}) = <b>${fmt(s.R.e, 2)}</b><br>允许范围内的最优半径 <b class="${s.R.best > .5 ? 'ok' : 'no'}">${fmt(s.R.best, 2)}</b>` : ''
      },
      {
        sec: 'D 稠密形状', title: '一张照片加一个体积，鼓出一个形状',
        q: '只有轮廓，背面完全看不见。要加什么假设才能给出一个合理的立体？',
        why: ['单张图没有视差，必须靠先验补信息。', '这是"用优化表达假设"的典型例子。', '日常：看到一张气球照片，默认它是鼓的、光滑的｜工业现场：给只有一张照片的零件或道具快速建个近似模型'],
        body: $`<b>单视图重建</b>的一种做法：投影要和图里的轮廓一致，体积等于用户给定的 \(V_0\)，在此之下表面积最小：\[\min_S|S|\quad\text{s.t.}\ \mathrm{Vol}(S)=V_0,\ \ \pi(S)=\Sigma_0\]写成指示函数 \(u\) 就是最小化 \(\int|\nabla u|\)，带一条线性的体积约束，放宽后是凸问题。结果像吹胀的气球。画面是二维版：固定两端（轮廓），固定剖面面积，让曲线长度最短。最优曲线是一段圆弧，这里由迭代算出。`,
        bodyS: '照着纸上画的轮廓剪两层薄膜，边缘缝死，往里<b>打气</b>。打多少气由你定，薄膜自己绷成最省料的样子。<br>看不见的背面，就当它和气球一样圆。',
        note: '对称的、鼓起来的物体适合这个假设；有凹陷、有孔的物体不适合。',
        one: '轮廓定边界，体积定胖瘦，最小面积定形状。', next: '如果相机不止多台，还在连续录像呢？',
        scene: '2d', view: { x: [-1.5, 1.5], y: [-.45, 1.45] },
        knobs: [{ k: 'a', label: '给定面积 V₀', min: .2, max: 1.5, step: .05, val: .9 }],
        draw(g, s, t) { if (s.key !== s.a) { s.key = s.a; s.t0 = t; s.it = -1; } const it = Math.min(1500, Math.floor(Math.max(0, t - s.t0) * 500 / 50) * 50); if (it !== s.it) { s.it = it; s.R = INFL(s.a, it); } const R = s.R, pts = R.h.map((v, i) => [-1 + i * R.dx, v]); g.line(-1.4, 0, 1.4, 0, { c: 'line', w: 1 }); g.poly(pts, { c: 'blue', w: 3, fill: 'blue', fa: .15 }); [-1, 1].forEach(x => g.dot(x, 0, { r: 7, c: 'red' })); g.text(0, -.22, '轮廓给出的宽度', { c: 'red', bold: 1, fs: 14 }); g.arrow(-1, -.11, 1, -.11, { c: 'red', both: 1, w: 1.5 }); },
        info: s => { if (!s.R) return ''; const h = s.R.h, top = Math.max(...h), area = sum(h) * s.R.dx, Rad = (1 + top * top) / (2 * top), arc = 2 * Rad * Math.asin(1 / Rad); return `面积 <b>${fmt(area, 3)}</b>　曲线长 <b>${fmt(s.R.len, 3)}</b><br>同样高度 ${fmt(top, 3)} 的圆弧长 ${fmt(arc, 3)}`; }
      },
      {
        sec: 'E 时间维', title: '动起来的物体：把时间也当一维',
        q: '十几台同步相机拍一个人做动作。一帧一帧分别重建，有什么可惜？',
        why: ['逐帧结果会抖动，被遮挡的部位这一帧缺、下一帧有。', '相邻时刻的形状很像，这个信息可以拿来用。', '日常：看一段有雪花噪点的旧录像，连着看比看单帧清楚｜工业现场：体育动作分析、可换视角的转播'],
        body: $`多相机视频可以做<b>时空重建</b>：未知量从三维的 \(u(x)\) 变成四维的 \(u(x,t)\)，在原来的数据项和空间平滑之外加一项时间方向的正则：\[\min_u\int\rho\,|\nabla_xu|+\lambda_t\,|\partial_tu|+\dots\]仍可写成凸变分问题。好处是噪声被时间方向抹平，一时看不见的部位由前后帧补上。\(\lambda_t\) 太大，快动作会被抹糊。画面用"一个量随时间变化"演示，时间项取平方，解一个线性方程组。`,
        bodyS: '一帧一帧单独猜，每帧都有自己的手抖。把前后几帧<b>放在一起商量</b>，抖动就抵消了。<br>但商量过头，真正的猛然一跳也会被当成手抖抹掉。',
        note: '画面里用平方惩罚，会把突变抹圆；上式里的绝对值（全变差）更能保住突变。',
        one: '时间当第四维加正则，抖动少了；过头会抹掉快动作。', next: '这些系统里，越来越多的环节换成了学习。下一章看看换了哪些。',
        scene: '2d', view: { x: [-1.5, 30.5], y: [.2, 2.5], free: true },
        knobs: [{ k: 'l', label: '时间权重 λ', min: 0, max: 30, step: .5, val: 0 }, { type: 'chips', k: 'j', label: '中途突变', opts: [[0, '无'], [1, '有']], val: 0 }],
        draw(g, s) { const k = s.l + '|' + s.j; if (s.key !== k) { s.key = k; s.R = SPT(s.l, +s.j); } const R = s.R; g.axes({ xl: '帧', yl: '', at: [0, .4] }); g.path(R.gt.map((v, i) => [i, v]), { c: 'gray', w: 4, a: .6 }); R.z.forEach((v, i) => g.dot(i, v, { r: 3.5, c: 'blue' })); g.path(R.x.map((v, i) => [i, v]), { c: 'red', w: 2.8 }); g.text(1, 2.28, '灰：真实　蓝点：逐帧重建　红：时空联合', { align: 'left', fs: 13, bold: 1 }); },
        info: s => s.R ? `逐帧误差 <b>${fmt(s.R.e0, 3)}</b>　联合估计误差 <b class="${s.R.e1 < s.R.e0 ? 'ok' : 'no'}">${fmt(s.R.e1, 3)}</b>` : ''
      }
    ],
    quiz: [
      { q: '增量式重建里，"几何验证"这一步做的是什么？', o: ['检查每张图的曝光是否一致', '用几何模型筛掉错误的匹配对', '把所有相机和点一起重新优化', '把深度图融合成一个表面网格'], a: 1, e: '对每个像对用 RANSAC 估基础矩阵、本质矩阵或单应，只保留符合模型的内点。联合优化是光束法平差，是另一步。' },
      { q: '加速度计有固定零偏，不做任何校正。运行时间变成 2 倍，位置误差大约变成几倍？', o: ['约 2 倍', '约 4 倍', '约 8 倍', '基本不变'], a: 1, e: $`\(\delta p\approx\tfrac12bt^2\)，时间加倍，误差约 4 倍。` },
      { q: '在因子图里，两个变量对应的矩阵块什么时候非零？', o: ['它们的数值大小相近时', '它们属于同一种类型时', '有某个因子同时连着它们时', '它们是按时间先后相邻时'], a: 2, e: '高斯–牛顿矩阵是各残差雅可比的外积之和，只有同时出现在某个残差里的变量才有交叉项。' },
      { q: '对旧位姿做边缘化之后，下面哪一项会发生？', o: ['剩余变量之间可能多出非零块', '剩余变量的解整体偏向零点', '信息矩阵一定变得更稀疏了', '旧位姿以后还能被重新优化'], a: 0, e: 'Schur 补会在原来经由旧位姿间接相连的变量之间产生填充。线性问题里解不变；被消掉的变量不再能优化。' },
      { q: $`只做 \(\min_S\int_S\rho\,ds\) 时重建结果缩没了。下面哪种改法对症？`, o: ['把图像分辨率提高一倍', '把梯度下降步长调大些', '给每个 ρ 都乘上一个常数', '加入轮廓或体积一类的约束'], a: 3, e: '空曲面代价为 0，是全局最优，与分辨率、步长和整体缩放无关。要靠约束把它排除。' },
      { q: '下面哪个任务，用隐式表示比显式网格方便得多？', o: ['只改几个控制点来调外形', '两个分开的部分融合成一个', '用很少的内存存一个大平面', '沿表面按固定间距放螺丝孔'], a: 1, e: '隐式场的值直接更新就能合并或分裂，网格则要重新连接三角形。' }
    ],
    drills: [
      { en: $`An accelerometer has a constant bias of \(0.05\,\mathrm{m/s}^2\). (a) Estimate the position error after 10 s of pure integration. (b) The system gets an accurate camera position every 0.5 s and resets position and velocity, but the bias is not estimated. How large is the position error just before a reset?`, q: $`加速度计有固定零偏 \(0.05\,\mathrm{m/s}^2\)。(a) 只做积分，10 秒后位置误差约多少？(b) 系统每 0.5 秒拿到一次准确的相机位置，把位置和速度都重置，但不估零偏。每次重置前误差多大？`, s: [$`(a) \(\tfrac12bt^2=0.5\times0.05\times100=2.5\) m`, $`(b) 每段从零误差开始，只积 0.5 秒：\(0.5\times0.05\times0.25=0.00625\) m`, '重置把误差关在每一小段里，不再累积；如果同时估出零偏，误差还会更小。'], a: '(a) 2.5 m；(b) 约 6 mm。' },
      { en: $`Monocular second differences of the trajectory at three instants are \(\ddot z=(0.4,\,-0.2,\,0.6)\), the accelerometer (gravity removed) reads \(a=(1.0,\,-0.6,\,1.5)\). Compute the least-squares scale \(s\) in \(s\,\ddot z=a\).`, q: $`三个时刻单目轨迹的二阶差分 \(\ddot z=(0.4,\,-0.2,\,0.6)\)，去掉重力后的加速度读数 \(a=(1.0,\,-0.6,\,1.5)\)。求 \(s\,\ddot z=a\) 的最小二乘尺度 \(s\)。`, s: [$`\(\sum\ddot z\,a=0.4+0.12+0.9=1.42\)`, $`\(\sum\ddot z^{\,2}=0.16+0.04+0.36=0.56\)`, $`\(s=1.42/0.56\approx2.54\)`], a: $`\(s\approx2.54\)` },
      { en: $`Scalar states \(x_1,x_2,x_3\) with information matrix \(\mathbf H=\begin{bmatrix}3&-1&-1\\-1&1&0\\-1&0&1\end{bmatrix}\) (order \(x_1,x_2,x_3\)) and \(\mathbf b=(0,1,2)^{\top}\). Marginalize \(x_1\). Give \(\mathbf H'\), \(\mathbf b'\), and solve for \(x_2,x_3\).`, q: $`标量状态 \(x_1,x_2,x_3\)，信息矩阵 \(\mathbf H=\begin{bmatrix}3&-1&-1\\-1&1&0\\-1&0&1\end{bmatrix}\)，\(\mathbf b=(0,1,2)^{\top}\)。边缘化 \(x_1\)，求 \(\mathbf H'\)、\(\mathbf b'\)，并解出 \(x_2,x_3\)。`, s: [$`\(\mathbf H'=\begin{bmatrix}1&0\\0&1\end{bmatrix}-\tfrac13\begin{bmatrix}1&1\\1&1\end{bmatrix}=\tfrac13\begin{bmatrix}2&-1\\-1&2\end{bmatrix}\)`, $`\(b_1=0\)，所以 \(\mathbf b'=(1,2)^{\top}\)`, $`\(\mathbf H'^{-1}=\begin{bmatrix}2&1\\1&2\end{bmatrix}\)，解得 \((x_2,x_3)=(4,5)\)`, $`原来 \(x_2,x_3\) 之间是 0，边缘化后出现 \(-\tfrac13\)`], a: $`\(\mathbf H'=\tfrac13\begin{bmatrix}2&-1\\-1&2\end{bmatrix},\ \mathbf b'=(1,2),\ (x_2,x_3)=(4,5)\)` },
      { en: $`(a) Show that \(\min_S\int_S\rho(s)\,ds\) with \(\rho>0\) has the empty set as global minimizer. (b) Show that the silhouette constraint "every ray through the silhouette satisfies \(\int u\ge1\), every other ray satisfies \(\int u=0\)" defines a convex set of functions \(u\in[0,1]\).`, q: $`(a) 证明 \(\rho>0\) 时 \(\min_S\int_S\rho\,ds\) 的全局最优是空集。(b) 证明轮廓约束"轮廓内的视线上 \(\int u\ge1\)，轮廓外的视线上 \(\int u=0\)"在 \(u\in[0,1]\) 上给出凸集。`, s: [$`(a) 非空曲面的积分为正；空集的积分为 0；所以空集更小`, $`(b) 取满足约束的 \(u_1,u_2\) 和 \(\alpha\in[0,1]\)，令 \(u=\alpha u_1+(1-\alpha)u_2\)`, $`\(u\in[0,1]\)；沿任一视线积分是线性的，所以 \(\ge1\) 和 \(=0\) 都保持`], a: '(a) 空集代价为零；(b) 线性约束和区间约束的凸组合仍满足。' }
    ],
    summary: [
      { t: '增量重建', d: '匹配、验证、两图起步、逐张加入', f: '' },
      { t: '视觉惯性', d: 'IMU 快但漂，加速度变化时能定尺度', f: '\\delta p\\approx\\tfrac12bt^2' },
      { t: '因子图与边缘化', d: '连着同一因子才非零；消变量用 Schur 补', f: "\\mathbf H'=\\mathbf H_{kk}-\\mathbf H_{km}\\mathbf H_{mm}^{-1}\\mathbf H_{mk}" },
      { t: '两类形状表示', d: '显式省内存，隐式任意拓扑', f: '' },
      { t: '最小曲面', d: '收缩偏差，要靠轮廓或体积约束', f: '\\min_S\\int_S\\rho\\,ds' }
    ],
    read: [
      { b: 'z', s: '第 11 章', t: '运动恢复结构和同时定位建图的整套流程，含视觉惯性。' },
      { b: 'h', s: '第 7 章 7.4 节', t: '径向畸变的模型和校正。' }
    ]
  });
})();
