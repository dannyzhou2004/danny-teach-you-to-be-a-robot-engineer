/* IN2228 第 10 章：第三张图、多视图矩阵、秩条件、三线性约束、直线、点转移、多视图分解、增量式重建 */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, dot, cross, unit, hat, svd, det, T: tr, fmt, seg, clamp, range, lerp, rad, invT, pt, I } = LA, ZERO = [0, 0, 0], HX = .61, HY = .47;
  const x2d = (T, X) => L.proj(T, X).slice(0, 2), hide = (o, v) => o.show(v), CI = ['blue', 'orange', 'purple', 'teal'];
  const cams = (Cs, X) => Cs.map(c => L.look(c, X)), GEN = [[-1.4, 0, .7], [1.4, .1, .8], [.1, -.3, 2.2], [-.2, .4, -.1]], X0 = [0, 3.2, 1];
  /* 相机 1 到相机 i 的 (Rᵢ,Tᵢ)，以及 M_p 的两列 aᵢ=x̂ᵢRᵢx₁、bᵢ=x̂ᵢTᵢ */
  const rel = Ts => Ts.map(T => { const g = L.rel(Ts[0], T); return { R: LA.R(g), T: LA.t(g) }; });
  const ab = (g, x1, x) => g.slice(1).map((q, k) => [mul(hat(L.h(x[k + 1])), mul(q.R, L.h(x1))), mul(hat(L.h(x[k + 1])), q.T)]);
  const Mp = A => A.flatMap(([a, b]) => a.map((v, i) => [v, b[i]])), epl = (gi, gj, x) => { const R = mul(gj.R, tr(gi.R)), T = sub(gj.T, mul(R, gi.T)); return mul(hat(T), mul(R, L.h(x))); };

  /* 多视图分解：交替估计运动和深度。返回每轮的重投影误差 */
  const MULTI = (() => { const C = {}; return (m, sig) => { const key = m + '|' + sig; if (C[key]) return C[key]; const r = LA.rng(11), n = 24, X = range(n, () => { const z = 2.2 + r() * 3.8; return [(r() - .5) * 1.3 * z, (r() - .5) * z, z]; }), g = [{ R: I(3), T: ZERO }, ...range(m - 1, i => { const a = (i + 1) / (m - 1); return { R: LA.expSO3([.12 * Math.sin(3 * a), -.32 * a, .06 * a]), T: [-1.5 * a, .5 * Math.sin(4 * a), .3 * a] }; })], x = g.map(q => X.map(P => add(L.dh(add(mul(q.R, P), q.T)), [r.n(0, sig), r.n(0, sig)])));
      const e8 = L.eight(x[0], x[m - 1], { norm: 1 }), b = L.best(e8.E, x[0], x[m - 1]); let al = x[0].map((p, j) => 1 / Math.abs(L.depth(p, x[m - 1][j], b.R, b.T)[0])); const h = [], a0 = al[0]; al = al.map(v => v / a0); let G;
      for (let it = 0; it < 8; it++) { G = [g[0], ...range(m - 1, i => { const P = []; x[i + 1].forEach((p, j) => { const H = hat(L.h(p)), y = L.h(x[0][j]); for (let k = 0; k < 2; k++) P.push([...y.flatMap(v => H[k].map(q => v * q)), ...H[k].map(q => al[j] * q)]); }); const v = LA.nullvec(mul(tr(P), P)), Rt = L.unstack(v.slice(0, 9)), { U, S, V } = svd(Rt), s = Math.sign(det(mul(U, tr(V)))) || 1; const R = scale(mul(U, tr(V)), s), M = LA.zeros(3, 3), b = [0, 0, 0]; x[i + 1].forEach((p, j) => { const H = hat(L.h(p)), Q = mul(tr(H), H), y = mul(Q, mul(R, L.h(x[0][j]))); for (let u = 0; u < 3; u++) { b[u] -= al[j] * y[u]; for (let w = 0; w < 3; w++) M[u][w] += al[j] * al[j] * Q[u][w]; } }); return { R, T: LA.solve(M, b) }; })]; const rep = () => { let c = 0; G.forEach((q, i) => i && x[i].forEach((p, j) => { const y = L.dh(add(mul(q.R, L.h(x[0][j])), q.T, al[j])); c += (y[0] - p[0]) ** 2 + (y[1] - p[1]) ** 2; })); return Math.sqrt(c / (n * (m - 1))); }; h.push(rep()); al = al.map((_, j) => { let u = 0, d = 0; G.forEach((q, i) => { if (!i) return; const H = hat(L.h(x[i][j])), a = mul(H, mul(q.R, L.h(x[0][j]))), b = mul(H, q.T); u -= dot(b, a); d += dot(b, b); }); return u / d; }); const k = al[0]; al = al.map(v => v / k); }
      const s = 1 / al[0] * X[0][2], er = Math.sqrt(LA.mean(X.map((P, j) => (P[2] / X[0][2] * al[j] - 1) ** 2))); return C[key] = { h, er, s, rot: LA.mean(G.slice(1).map((q, i) => L.rotErr(q.R, g[i + 1].R))) }; }; })();

  /* 沿街增量重建：每加一台相机只用已重建的点定位姿 */
  const STREET = (() => { const C = {}; return sig => { if (C[sig]) return C[sig]; const m = 10, r = LA.rng(8), T = range(m, i => L.look([i * .6 - 2.7, 0, 1], [i * .6 - 2.7, 3, 1])), X = range(80, () => [-4.2 + r() * 8.4, 2.4 + r() * 1.6, r() * 2.1]), obs = T.map((t, i) => X.flatMap((P, j) => { const x = L.proj(t, P); return Math.abs(x[0]) < .62 && Math.abs(x[1]) < .47 ? [{ j, x: [x[0] + r.n(0, sig), x[1] + r.n(0, sig)] }] : []; })), G = T.map(invT), est = [G[0], G[1]], Z = {}, born = {}, D = []; const tri = () => X.forEach((_, j) => { const o = []; est.forEach((g, i) => { const q = obs[i].find(z => z.j === j); if (q) o.push([g.slice(0, 3), q.x]); }); if (o.length > 1) { Z[j] = L.triN(o.map(q => q[0]), o.map(q => q[1])); if (born[j] == null) born[j] = est.length; } });
      for (let i = 2; i < m; i++) { tri(); const o = obs[i].filter(q => Z[q.j]); D.push(o.length); est.push(L.gnPose(o.map(q => Z[q.j]), o.map(q => q.x), est[i - 1], { iters: 6 }).g); } tri(); const E = est.map(invT); return C[sig] = { T, E, Z, born, D, er: E.map((e, i) => norm(sub(LA.t(e), LA.t(T[i])))) }; }; })();

  RCI.chapter(10, {
    title: '多视图与秩约束', en: 'Multiview Matrices and Rank Constraints',
    intro: { need: '第 7 章的对极约束和极线，第 9 章的三角化；矩阵的秩。', goals: ['说出第三张图能带来什么新信息', '写出点的多视图矩阵，并证明它的秩不超过 1', '由秩条件推出对极约束和三线性约束', '解释两张图对直线能不能给出约束', '描述多视图分解算法和增量式重建的流程'] },
    steps: [
      {
        sec: 'A 第三张图', title: '第三张图：x₃ 还能在哪儿',
        q: '两张图只能把对应点限制在一条线上。多一张图，情况会好多少？',
        why: ['两张图时，"在极线上"不等于"是同一点"，总有漏网的错误。', '第三张图能把这种漏网的错误抓出来。', '日常：两个人指认"在那条街上"，第三个人从另一条街看过来，能看出更多｜工程里：手机全景、无人机测绘都是几十到几千张图一起用'],
        g: { q: '三台相机位置已知、光心不共线，点也不在三光心所在平面上。知道 x₁ 和 x₂，x₃ 在哪里？', o: ['在一条线上的某处', '整张图都有可能', '唯一的一个点'], a: 2, why: 'x₁ 在图 3 里给出一条极线，x₂ 给出另一条，两条线的交点就是 x₃。例外：点落在三个光心所在的平面上时，两条极线重合，靠交点定不出 x₃，得改用 x₁、x₂ 先三角化出 X，再投影到图 3。' },
        body: $`\(\mathbf x_1\) 和 \(\mathbf x_2\) 各在图 3 里画出一条极线（蓝、橙）：\[\mathbf x_3^{\top}\mathbf E_{13}\mathbf x_1=0,\qquad \mathbf x_3^{\top}\mathbf E_{23}\mathbf x_2=0\]两条方程，两个未知数，交点就是 \(\mathbf x_3\)。<br>但当点和三个光心同在一个平面时，两条极线<b>重合</b>（切到"光心共线"，任何点都是这样）：图 3 里这条线上的点都满足两个约束，靠它们定不出 \(\mathbf x_3\)。所以只把图像两两配对是不够的，需要一个把所有图放在一起的条件。`,
        bodyS: '有人喊救命。第一个人说"声音在这个方向"，第二个人说"在那个方向"，地图上两条线一交叉，<b>位置就定了</b>。<br>可要是两个人站在同一条直线上往前指，两条线叠在一起，就交不出点来。切换相机的摆法，看紫色图里的两条线怎么变。',
        one: '前两张图定下 X，也就定下第三张图里的点。', next: '怎样用一个式子，把任意多张图的条件全写进去？',
        scene: '3d', cam: { target: [0, 1.4, 1.1], r: 6.4, th: -1.25, ph: .42 },
        knobs: [{ type: 'chips', k: 'm', label: '相机摆法', opts: [['g', '一般'], ['l', '光心共线']], val: 'g' }, { k: 'u', label: '移动三维点', min: -.7, max: .7, step: .02, val: .25 }],
        build(w, s) { w.ground({ size: 8, step: 1 }); s.K = { g: cams(GEN.slice(0, 3), X0), l: cams([[-1.5, 0, 1], [0, 0, 1], [1.5, 0, 1]], [0, 4.5, 1]) }; const o = { d: .85, w: 2 * HX * .85, h: 2 * HY * .85 }; s.c = range(3, i => w.camera3(s.K.g[i], Object.assign({ c: CI[i], label: '相机 ' + (i + 1) }, o))); s.r = range(3, i => w.line([ZERO, [0, 1, 0]], { c: CI[i], op: .75 })); s.X = w.sphere(ZERO, .08, { c: 'pink' }); s.p = range(3, i => w.sphere(ZERO, .035, { c: i === 2 ? 'green' : 'pink' })); s.e = [0, 1].map(i => w.line([ZERO, [0, 1, 0]], { c: CI[i], r: .013 })); },
        tick(w, s) { const T = s.K[s.m], X = add(X0, [s.u, .3 * s.u, s.m === 'l' ? .12 : .25 - .3 * s.u]), g = rel(T), x = T.map(t => x2d(t, X)); T.forEach((t, i) => { s.c[i].set(t); s.r[i].set([LA.t(t), X]); s.p[i].at(L.on(t, x[i], .85)); }); s.X.at(X); const l = [epl(g[0], g[2], x[0]), epl(g[1], g[2], x[1])]; l.forEach((v, i) => { const c = L.clip(v, HX, HY), on = !!c && !s.locked; hide(s.e[i], on); if (on) s.e[i].set(c.map(p => L.on(T[2], p, .85 + (i ? .004 : 0)))); }); hide(s.p[2], !s.locked); hide(s.r[2], !s.locked); const n = l.map(v => unit(v.slice(0, 2))); s.an = LA.deg(Math.acos(clamp(Math.abs(dot(...n)), 0, 1))); s.x3 = x[2]; },
        info: s => s.an == null || s.locked ? '' : `图 3 里两条极线的夹角：<b class="${s.an > 1 ? 'ok' : 'no'}">${fmt(s.an, 1)}°</b><br>${s.an > 1 ? `交点 = (${s.x3.map(v => fmt(v, 3)).join(', ')})，正是 x₃` : '两条线重合，交不出点'}`
      },
      {
        sec: 'A 第三张图', title: '多视图矩阵：每张图占一行',
        q: '怎么把所有图像的条件写成一个矩阵？',
        body: $`对第 \(i\) 张图（\(i=2,\dots,m\)）：\(\lambda_i\mathbf x_i=\lambda_1\mathbf R_i\mathbf x_1+\mathbf T_i\)。左乘 \(\hat{\mathbf x}_i\)，\(\lambda_i\) 消失：\[\lambda_1\,\hat{\mathbf x}_i\mathbf R_i\mathbf x_1+\hat{\mathbf x}_i\mathbf T_i=\mathbf 0\]所有图共用<b>同一个</b> \(\lambda_1\)，叠起来：\[\underbrace{\begin{bmatrix}\hat{\mathbf x}_2\mathbf R_2\mathbf x_1&\hat{\mathbf x}_2\mathbf T_2\\\vdots&\vdots\\\hat{\mathbf x}_m\mathbf R_m\mathbf x_1&\hat{\mathbf x}_m\mathbf T_m\end{bmatrix}}_{\mathbf M_p\ \in\ \mathbb R^{3(m-1)\times2}}\begin{bmatrix}\lambda_1\\1\end{bmatrix}=\mathbf 0\]核里有非零向量，所以 \(\boxed{\mathrm{rank}\,\mathbf M_p\le1}\)。拖动 \(\lambda_1\)：红点是"假设深度是这么多"时各图的预测，只有一个深度让所有图<b>同时</b>对上。`,
        bodyS: '一群人对表：每个人看着同一座钟，各报各的时间。只要钟只有一座，所有人的答案就该<b>同时对上</b>。<br>拖动深度滑块，几张照片里的红点一起沿线滑动。停在某一处，所有红点同时盖住粉点，这就是真实的深度。',
        one: $`所有图共用一个 \(\lambda_1\)，所以 \(\mathrm{rank}\,\mathbf M_p\le1\)。`, next: '秩可以是 2、1、0，每一种在空间里是什么样子？',
        scene: '3d', cam: { target: [0, 1.5, .9], r: 6.6, th: -1.2, ph: .45 },
        knobs: [{ k: 'lam', label: $`猜的深度 \(\lambda_1\)`, min: 1.6, max: 6, step: .02, val: 2.4 }],
        build(w, s) { w.ground({ size: 8, step: 1, z: -.6 }); s.Ts = cams(GEN, X0); s.X = [.15, 3.1, 1.1]; s.x = s.Ts.map(t => x2d(t, s.X)); s.g = rel(s.Ts); s.M = Mp(ab(s.g, s.x[0], s.x)); s.D = .75; s.Ts.forEach((t, i) => { w.camera3(t, { d: s.D, w: 2 * HX * s.D, h: 2 * HY * s.D, c: CI[i], label: '相机 ' + (i + 1) }); w.sphere(L.on(t, s.x[i], s.D), .042, { c: 'pink' }); }); w.line([LA.t(s.Ts[0]), L.on(s.Ts[0], s.x[0], 6)], { c: 'blue', r: .01 }); w.sphere(s.X, .07, { c: 'pink' }); s.q = w.sphere(ZERO, .06, { c: 'red' }); s.r = range(3, i => w.sphere(ZERO, .03, { c: 'red' })); s.l = range(3, i => w.line([ZERO, [0, 1, 0]], { c: CI[i + 1], op: .7 })); },
        tick(w, s) { const Q = L.on(s.Ts[0], s.x[0], s.lam); s.q.at(Q); s.e = []; s.r.forEach((o, i) => { const t = s.Ts[i + 1], y = x2d(t, Q), on = Math.abs(y[0]) < HX && Math.abs(y[1]) < HY; hide(o, on); o.at(L.on(t, y, s.D + .01)); s.l[i].set([LA.t(t), Q]); s.e.push(norm(mul(hat(L.h(s.x[i + 1])), add(mul(s.g[i + 1].R, scale(L.h(s.x[0]), s.lam)), s.g[i + 1].T)))); }); s.S = svd(s.M).S; s.lt = -dot(s.M.map(r => r[0]), s.M.map(r => r[1])) / dot(s.M.map(r => r[0]), s.M.map(r => r[0])); },
        info: s => s.e ? `各图的残差：${s.e.map((v, i) => `图 ${i + 2} <b class="${v < .03 ? 'ok' : 'no'}">${fmt(v, 3)}</b>`).join('　')}<br>由 M_p 直接解出 λ₁ = <b>${fmt(s.lt)}</b>　奇异值 ${fmt(s.S[0], 3)}，${fmt(s.S[1], 3)}` : ''
      },
      {
        sec: 'A 第三张图', title: '秩 2、1、0 各长什么样',
        why: ['秩只有三种可能，正好对应三种几何情形。', '看一眼秩就知道：对应错了、正常、还是没救。', '考试："解释多视图矩阵秩的几何含义"是经典问法｜工程里：第二个奇异值大小就是一条轨迹可不可信的打分'],
        g: { q: '三台相机排在一条直线上，点也恰好在这条直线上（正前方）。多视图矩阵的秩是？', o: ['0，点的位置完全定不出来', '1，和平常一样', '2，说明对应错了'], a: 0, why: '三条视线完全重合，点沿着这条线怎么走，像都不变。每一行都是 0。' },
        q: '矩阵的秩，在三维空间里看起来是什么？',
        body: $`<table><tr><td>秩</td><td>几何含义</td><td>怎么办</td></tr><tr><td>2</td><td>视线不交于一点：对应错了</td><td>扔掉这条轨迹</td></tr><tr><td>1</td><td>所有视线交于<b>唯一</b>一点</td><td>正常，核给出 \(\lambda_1\)</td></tr><tr><td>0</td><td>点和所有光心<b>共线</b></td><td>深度定不出，换视角</td></tr></table>秩为 1 时，核由 \((\lambda_1,1)^{\top}\) 张成，深度唯一。秩为 0 时 \(\hat{\mathbf x}_i\mathbf R_i\mathbf x_1=\mathbf 0\) 且 \(\hat{\mathbf x}_i\mathbf T_i=\mathbf 0\)：\(\mathbf x_i\) 同时平行于 \(\mathbf R_i\mathbf x_1\) 和 \(\mathbf T_i\)，也就是点在基线上（每张图的像都是极点）。<br>有噪声时秩永远是 2，看的是第二个奇异值有多小。`,
        bodyS: '三根手指同时指东西。指得准，三条线<b>碰在一点</b>；有人指错了，三条线各走各的；最怕三个人排成一列，朝正前方指，线全叠在一起，东西是远是近谁也说不清。<br>切换三种情形，对照下面的秩。',
        one: '秩 2 = 配错了，秩 1 = 唯一一点，秩 0 = 全部共线。', next: '拿具体数字算一遍。',
        scene: '3d', cam: { target: [0, 1.8, .9], r: 6.6, th: -.9, ph: .42 },
        knobs: [{ type: 'chips', k: 'm', label: '情形', opts: [['bad', '配错了'], ['ok', '正常'], ['zero', '全部共线']], val: 'ok' }],
        build(w, s) { w.ground({ size: 9, step: 1 }); s.K = { ok: cams(GEN.slice(0, 3), X0), zero: cams([[0, -.9, .9], [0, 0, .9], [0, .9, .9]], [0, 9, .9]) }; s.K.bad = s.K.ok; const o = { d: .6, w: 2 * HX * .6, h: 2 * HY * .6 }; s.c = range(3, i => w.camera3(s.K.ok[i], Object.assign({ c: CI[i], label: '相机 ' + (i + 1) }, o))); s.r = range(3, i => w.line([ZERO, [0, 1, 0]], { c: CI[i], r: .011 })); s.p = range(3, () => w.sphere(ZERO, .035, { c: 'pink' })); s.X = w.sphere(ZERO, .085, { c: 'pink' }); s.st = {}; Object.keys(s.K).forEach(m => { const T = s.K[m], X = m === 'zero' ? [0, 3.6, .9] : [.1, 3.1, 1.05], x = T.map(t => x2d(t, X)); if (m === 'bad') x[2] = add(x[2], [.16, .1]); const S = svd(Mp(ab(rel(T), x[0], x))).S; s.st[m] = { T, X, x, S, rk: S.filter(v => v > 1e-9).length }; }); },
        tick(w, s, t) { const { T, X, x } = s.st[s.m]; s.q = s.st[s.m]; T.forEach((q, i) => { s.c[i].set(q); s.p[i].at(L.on(q, x[i], .6)); const f = L.on(q, x[i], s.m === 'zero' ? 6 : 4.6); s.r[i].set([LA.t(q), add(f, [0, 0, s.m === 'zero' ? .012 * (i - 1) : 0])]); }); hide(s.X, s.m !== 'bad' && !(s.locked && s.m === 'zero')); s.X.at(s.m === 'zero' ? add(X, [0, 1 * Math.sin(t * 1.6), 0]) : X); },
        info: s => s.q && !s.locked ? `M_p 的奇异值：${s.q.S.map(v => fmt(v, 3)).join('，')}　秩 = <b class="${s.q.rk === 1 ? 'ok' : 'no'}">${s.q.rk}</b><br>${{ bad: '三条视线碰不到一起', ok: '唯一的交点', zero: '粉球前后滑动，三张照片一点都不变' }[s.m]}` : ''
      },
      {
        sec: 'B 秩条件', title: '手算：每一行都在报深度',
        q: '给三个像点，怎么用笔检查它们是不是同一点？',
        body: $`秩 ≤ 1 就是说两列成比例。第 \(i\) 张图的每一行都独立报出一个深度：\[\lambda_1=-\frac{(\hat{\mathbf x}_i\mathbf T_i)_k}{(\hat{\mathbf x}_i\mathbf R_i\mathbf x_1)_k}\]各行报的数一样，秩就是 1；不一样，秩就是 2。<br>取 \(\mathbf R_2=\mathbf R_3=\mathbf I\)，\(\mathbf T_2=(-1,0,0)\)，\(\mathbf T_3=(0,-1,0)\)，\(\mathbf x_1=(0.25,0.5)\)，\(\mathbf x_2=(0,0.5)\)。滑块改 \(\mathbf x_3\) 的纵坐标 \(v\)：图 2 坚持说 4，图 3 说 \(1/(0.5-v)\)，只有 \(v=0.25\) 时意见一致。`,
        bodyS: '几个证人分别估算同一件事：各说各的数字。<b>数字全一样</b>，口供可信；有一个对不上，就有人认错了人。<br>表格最右边一列就是每一行报出来的深度。拖滑块，让右边的数全变成 4。',
        one: '两列成比例 ⟺ 每行报的深度都一样 ⟺ 秩为 1。', next: '这个条件和对极约束是什么关系？更强还是一样？',
        ex: { q: $`\(\mathbf x_3=(0.25,0.25)\)，其余同上。算 \(\mathbf M_p\) 和深度。`, s: [$`\(\hat{\mathbf x}_2\mathbf x_1=(0,0.5,1)\times(0.25,0.5,1)=(0,\ 0.25,\ -0.125)\)`, $`\(\hat{\mathbf x}_2\mathbf T_2=(0,0.5,1)\times(-1,0,0)=(0,\ -1,\ 0.5)\)`, $`\(\hat{\mathbf x}_3\mathbf x_1=(0.25,0.25,1)\times(0.25,0.5,1)=(-0.25,\ 0,\ 0.0625)\)`, $`\(\hat{\mathbf x}_3\mathbf T_3=(0.25,0.25,1)\times(0,-1,0)=(1,\ 0,\ -0.25)\)`, '每个非零行的比值 −b/a：4、4、4、4'], a: $`秩 1，\(\lambda_1=4\)，\(\mathbf X_1=(1,2,4)\)` },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'v', label: 'x₃ 的纵坐标 v', min: 0, max: .45, step: .01, val: .3 }],
        draw(g, s) { const x1 = [.25, .5, 1], x2 = [0, .5, 1], x3 = [.25, s.v, 1], R = [[...cross(x2, x1)], [...cross(x2, [-1, 0, 0])], [...cross(x3, x1)], [...cross(x3, [0, -1, 0])]], rows = [0, 1, 2].map(k => [R[0][k], R[1][k]]).concat([0, 1, 2].map(k => [R[2][k], R[3][k]])); const X = [1.05, 2.6, 4.35, 6.1], h = .82, y0 = 6.55; ['', 'x̂ᵢRᵢx₁', 'x̂ᵢTᵢ', '报的深度'].forEach((t, i) => t && g.text(X[i], y0 + .62, t, { bold: 1, c: i === 3 ? 'green' : 'ink' })); const ds = []; rows.forEach((r, i) => { const y = y0 - i * h - .1, c = i < 3 ? 'orange' : 'purple'; g.rect(1.75, y - h / 2 + .04, 3.5, h - .08, { fill: c, fa: .1, c: 'line', r: 6 }); g.text(X[1], y, fmt(r[0], 3), { fs: 16 }); g.text(X[2], y, fmt(r[1], 3), { fs: 16 }); const z = Math.abs(r[0]) < 1e-9, d = -r[1] / r[0]; if (!z) ds.push(d); g.text(X[3], y, z ? '—' : fmt(d), { fs: 17, bold: 1, c: z ? 'mut' : Math.abs(d - 4) < 1e-6 ? 'green' : 'red' }); }); g.text(X[0], y0 - h - .1, '图 2', { c: 'orange', bold: 1 }); g.text(X[0], y0 - 4 * h - .1, '图 3', { c: 'purple', bold: 1 }); const S = svd(rows).S; s.S = S; s.rk = S[1] > 1e-9 ? 2 : 1; g.bars(7.5, 2.1, 1.9, 4.2, S, { max: 2, c: i => i ? S[1] > 1e-9 ? 'red' : 'green' : 'blue', labels: ['σ₁', 'σ₂'], vals: v => fmt(v, 3) }); s.d = ds; },
        info: s => s.S ? `图 2 报 4.00，图 3 报 ${fmt(1 / (.5 - s.v))}　⇒　秩 = <b class="${s.rk === 1 ? 'ok' : 'no'}">${s.rk}</b>${s.rk === 1 ? '，意见一致' : '，这三个点不是同一个三维点'}` : ''
      },
      {
        sec: 'B 秩条件', title: '一个秩条件，能拆出哪些约束',
        why: ['秩 ≤ 1 等价于任意两行都成比例，这能拆成一堆具体的方程。', '拆开看，就知道两张图管什么、三张图多管什么、四张图还有没有用。', '考试：由 rank ≤ 1 推出对极约束和三线性约束，是标准证明题｜工程里：三焦点张量就是三线性约束的系数'],
        g: { q: '已经检查过所有的两张图和三张图组合。第四张图还会带来全新的约束吗？', o: ['会，每加一张图都冒出新约束', '不会，两行最多牵涉三张图', '只有相机未标定时会'], a: 1, why: '秩 ≤ 1 看的是 2×2 子式，一次只取两行，最多来自图 1 加另外两张图。' },
        q: '秩 ≤ 1 拆开来是哪些方程？',
        body: $`记 \(\mathbf a_i=\hat{\mathbf x}_i\mathbf R_i\mathbf x_1,\ \mathbf b_i=\hat{\mathbf x}_i\mathbf T_i\)。两列成比例等价于对所有 \(i,j\)：\(\mathbf a_i\mathbf b_j^{\top}-\mathbf b_i\mathbf a_j^{\top}=\mathbf 0\)。<ul><li>\(i=j\)（对角格）：\(\mathbf a_i\parallel\mathbf b_i\) ⇒ <b>对极约束</b> \(\mathbf x_i^{\top}\hat{\mathbf T}_i\mathbf R_i\mathbf x_1=0\)</li><li>\(i\ne j\)：<b>三线性约束</b></li></ul>\[\hat{\mathbf x}_i\big(\mathbf T_i\mathbf x_1^{\top}\mathbf R_j^{\top}-\mathbf R_i\mathbf x_1\mathbf T_j^{\top}\big)\hat{\mathbf x}_j=\mathbf 0\]每条最多牵涉 3 张图。切到"沿极线滑"：三台相机共线，\(\mathbf x_3\) 沿极线挪一点，对角格全绿，两视图<b>查不出</b>，三视图的格子变红。`,
        bodyS: '查账时，每两本账对着看都没问题，三本放在一起却<b>对不上</b>：有人在两本之间倒来倒去。<br>表格里每一格是一次对账。对角线上是"两本对着看"，其他格子是"三本一起对"。切换情形，看哪些格子报警。',
        one: '对角 = 对极约束，非对角 = 三线性约束，没有更多了。', next: '点讲完了。换成直线，两张图能互相检验吗？',
        hard: $`<b>为什么对角格就是对极约束</b>：\(\hat{\mathbf x}_i\mathbf R_i\mathbf x_1\) 和 \(\hat{\mathbf x}_i\mathbf T_i\) 都垂直于 \(\mathbf x_i\)。它们平行 ⟺ \(\mathbf x_i,\mathbf R_i\mathbf x_1,\mathbf T_i\) 共面 ⟺ \(\mathbf x_i^{\top}(\mathbf T_i\times\mathbf R_i\mathbf x_1)=0\)。<br><b>三线性</b>：把 \(\mathbf a_i\mathbf b_j^{\top}=\hat{\mathbf x}_i\mathbf R_i\mathbf x_1\mathbf T_j^{\top}\hat{\mathbf x}_j^{\top}\) 和 \(\mathbf b_i\mathbf a_j^{\top}=\hat{\mathbf x}_i\mathbf T_i\mathbf x_1^{\top}\mathbf R_j^{\top}\hat{\mathbf x}_j^{\top}\) 相减，再用 \(\hat{\mathbf x}_j^{\top}=-\hat{\mathbf x}_j\) 就得到正文的式子。它是 3×3 的矩阵方程，9 条里一般有 4 条独立。<br>反过来，三线性约束一般能推出对极约束，只在少数退化位置例外。`,
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'm', label: '图 3 的点', opts: [['ok', '正确'], ['off', '偏离极线'], ['sl', '沿极线滑']], val: 'sl' }],
        init(s) { const T = [-1.5, -.4, .7, 1.7].map(c => L.look([c, 0, 1], [c, 1, 1])), X = [.2, 3.4, 1.4], g = rel(T); s.D = {}; ['ok', 'off', 'sl'].forEach(m => { const x = T.map(t => x2d(t, X)); if (m === 'off') x[2] = add(x[2], [0, .06]); if (m === 'sl') x[2] = add(x[2], [.06, 0]); const A = ab(g, x[0], x); s.D[m] = { n: A.map(([a, b]) => A.map(([c, d]) => norm(sub(LA.outer(a, d), LA.outer(b, c)).flat()))), x, S: svd(Mp(A)).S }; }); },
        draw(g, s) { const D = s.D[s.m]; const x0 = 3, y0 = 5.7, h = 1.72; g.text(x0 + 1.5 * h, 6.85, '每格：这几张图一起对账，差多少（0 = 对得上）', { bold: 1, fs: 15 }); range(3, i => { g.text(x0 + (i + .5) * h, y0 + .35, '图 ' + (i + 2), { bold: 1, c: CI[i + 1] }); g.text(x0 - .5, y0 - (i + .5) * h, '图 ' + (i + 2), { bold: 1, c: CI[i + 1] }); range(3, j => { const v = D.n[i][j], bad = v > 1e-9, x = x0 + j * h, y = y0 - (i + 1) * h; g.rect(x + .05, y + .05, h - .1, h - .1, { fill: s.locked ? 'gray' : bad ? 'red' : 'green', fa: .18, c: i === j ? 'ink' : 'line', w: i === j ? 2.5 : 1.5, r: 8 }); g.text(x + h / 2, y + h * .64, i === j ? `图 1、${i + 2}` : `图 1、${Math.min(i, j) + 2}、${Math.max(i, j) + 2}`, { fs: 13, c: 'mut' }); if (!s.locked) g.text(x + h / 2, y + h * .34, fmt(v, 3), { bold: 1, fs: 17, c: bad ? 'red' : 'green' }); }); }); s.q = D; },
        info: s => { if (!s.q || s.locked) return ''; const d = [0, 1, 2].filter(i => s.q.n[i][i] > 1e-9).length, o = [[0, 1], [0, 2], [1, 2]].filter(([i, j]) => s.q.n[i][j] > 1e-9).length; return `两视图约束报警 <b class="${d ? 'no' : 'ok'}">${d}</b> 个，三视图约束报警 <b class="${o ? 'no' : 'ok'}">${o}</b> 组${!d && o ? '：只有三张图一起看才查得出' : ''}`; }
      },
      {
        sec: 'C 直线', title: '两张图里的直线，能检验对错吗',
        why: ['建筑、走廊里直线比角点多得多，丢掉可惜。', '直线能给的约束和点不一样，先弄清差在哪。', '日常：两个人隔着窗各看到一条电线，想知道是不是同一根｜工程里：室内和城市场景的 SLAM 常用线段来补充角点'],
        g: { q: '两张图里各画了一条直线，相机运动已知。能检验它们是不是同一条直线的像吗？', o: ['能，拿对极约束一查就知道', '能，看两条线平不平行', '不能，怎么画都行'], a: 2, why: '每条像直线加光心是一个平面，两个平面总会相交成一条直线。那条线就是一个合理的答案。' },
        q: '直线在多张图之间满足什么条件？',
        body: $`像直线 \(\boldsymbol\ell_i\) 和光心张成一个平面。三维直线是这些平面的公共交线。<ul><li><b>2 张图</b>：两个平面总有交线，<b>没有约束</b></li><li><b>3 张图</b>：第三个平面必须经过同一条线，这才有检验</li></ul>写成矩阵：\[\mathbf M_l=\begin{bmatrix}\boldsymbol\ell_2^{\top}\mathbf R_2\hat{\boldsymbol\ell}_1&\boldsymbol\ell_2^{\top}\mathbf T_2\\\vdots&\vdots\\\boldsymbol\ell_m^{\top}\mathbf R_m\hat{\boldsymbol\ell}_1&\boldsymbol\ell_m^{\top}\mathbf T_m\end{bmatrix}\in\mathbb R^{(m-1)\times4}\]\(\mathrm{rank}\,\mathbf M_l\le1\)。两张图时它只有 1 行，秩天然 ≤ 1，印证了"没有约束"。`,
        bodyS: '两把刀切一块豆腐，两个切面<b>总会交在一条线上</b>，怎么切都行。第三把刀也要经过同一条线，就得对准了才行。<br>先选 2 张图，随便转动图里的线，粉线总是存在。再选 3 张图，一转，紫色切面就和前两个对不上了。',
        one: '直线：2 张图无约束，3 张图起才有检验。', next: '知道 1 和 2，能不能直接算出图 3 里的位置？',
        hard: $`<b>证明秩 ≤ 1</b>：直线上的点 \(\bar{\mathbf X}\) 满足 \(\boldsymbol\ell_i^{\top}[\mathbf R_i\ \ \mathbf T_i]\bar{\mathbf X}=0\)。把 m 行叠成 \(\mathbf W_l\in\mathbb R^{m\times4}\)，一条直线在齐次坐标里是 2 维子空间，所以核至少 2 维，\(\mathrm{rank}\,\mathbf W_l\le2\)。<br>第 1 行是 \([\boldsymbol\ell_1^{\top}\ \ 0]\)。右乘满秩的 \(\begin{bmatrix}\boldsymbol\ell_1&\hat{\boldsymbol\ell}_1&\mathbf 0\\0&\mathbf 0&1\end{bmatrix}\)，第 1 行变成 \([\boldsymbol\ell_1^{\top}\boldsymbol\ell_1\ \ \mathbf 0\ \ 0]\)，其余行变成 \([\ast\ \ \boldsymbol\ell_i^{\top}\mathbf R_i\hat{\boldsymbol\ell}_1\ \ \boldsymbol\ell_i^{\top}\mathbf T_i]\)。第 1 行用掉一个秩，剩下的正是 \(\mathbf M_l\)，所以 \(\mathrm{rank}\,\mathbf M_l=\mathrm{rank}\,\mathbf W_l-1\le1\)。<br>秩为 0 表示直线和所有光心共面，这时直线定不出来。`,
        scene: '3d', cam: { target: [0, 1.7, 1], r: 6.8, th: -1.2, ph: .4 },
        knobs: [{ type: 'chips', k: 'm', label: '图像数', opts: [[2, '2 张'], [3, '3 张']], val: 2 }, { k: 'e', label: '转动最后一张图里的线', min: -20, max: 20, step: 1, val: 0, fmt: v => v + '°' }],
        build(w, s) { w.ground({ size: 8, step: 1 }); s.T = cams(GEN.slice(0, 3), X0); s.P = [-.9, 3.3, .7]; s.Q = [.9, 3, 1.6]; const D = s.D = .75; s.c = s.T.map((t, i) => w.camera3(t, { d: D, w: 2 * HX * D, h: 2 * HY * D, c: CI[i] })); s.lb = s.T.map((t, i) => w.label('c' + i, '相机 ' + (i + 1), add(LA.t(t), [0, 0, -.22]))); s.pl = range(3, i => w.poly([ZERO, [1, 0, 0], [0, 1, 0]], { c: CI[i], op: .17 })); s.li = range(3, i => w.line([ZERO, [1, 0, 0]], { c: CI[i], r: .014 })); s.L = w.line([s.P, s.Q], { c: 'pink', r: .028 }); s.B = w.line([s.P, s.Q], { c: 'red', r: .02 }); s.g = rel(s.T); },
        tick(w, s) { const l = s.T.map((t, i) => { let p = x2d(t, s.P), q = x2d(t, s.Q); if (i === s.m - 1 && !s.locked) { const c = scale(add(p, q), .5), R = LA.rot2(rad(s.e)); p = add(c, mul(R, sub(p, c))); q = add(c, mul(R, sub(q, c))); } return unit(cross(L.h(p), L.h(q))); }), nw = l.map((v, i) => mul(LA.R(s.T[i]), v)), C = s.T.map(t => LA.t(t)), mid = scale(add(s.P, s.Q), .5), inter = (i, j) => { const d = unit(cross(nw[i], nw[j])), p = LA.solve([nw[i], nw[j], d], [dot(nw[i], C[i]), dot(nw[j], C[j]), dot(d, mid)]); return p && [add(p, d, -1.15), add(p, d, 1.15)]; }; range(3, i => { const on = i < s.m, c = on && L.clip(l[i], HX, HY); [s.c[i], s.lb[i], s.pl[i], s.li[i]].forEach(o => hide(o, on && !!c)); if (!c) return; s.li[i].set(c.map(p => L.on(s.T[i], p, s.D + .005))); s.pl[i].set([C[i], ...c.map(p => L.on(s.T[i], p, 3.9))]); }); const a = inter(0, 1); s.L.set(a); hide(s.L, !s.locked); const b = s.m === 3 && s.e ? inter(0, 2) : null; hide(s.B, !!b && !s.locked); if (b) s.B.set(b); s.S = svd(range(s.m - 1, k => [...mul(tr(mul(s.g[k + 1].R, hat(l[0]))), l[k + 1]), dot(l[k + 1], s.g[k + 1].T)]).concat([[0, 0, 0, 0]])).S; },
        info: s => s.S && !s.locked ? `M_l 有 ${s.m - 1} 行，奇异值 ${s.S.slice(0, s.m - 1).map(v => fmt(v, 3)).join('，')}　秩 = <b class="${s.S[1] > 1e-6 ? 'no' : 'ok'}">${s.S[1] > 1e-6 ? 2 : 1}</b><br>${s.m === 2 ? '怎么转都有交线（粉），查不出错' : s.e ? '粉 = 图 1、2 的交线，红 = 图 1、3 的交线：不是同一条' : '三个平面共用一条线'}` : ''
      },
      {
        sec: 'C 直线', title: '点转移：直接算出图 3 的位置',
        q: '不先求三维点，能从前两张图直接跳到第三张吗？',
        body: $`在图 2 里过 \(\mathbf x_2\) 随便画一条直线 \(\boldsymbol\ell_2\)。它和光心 2 张成一个平面，\(\mathbf x_1\) 的视线<b>穿过</b>这个平面，穿点就是 \(\mathbf X\)。由 \(\boldsymbol\ell_2^{\top}(\lambda_1\mathbf R_2\mathbf x_1+\mathbf T_2)=0\) 解出 \(\lambda_1\)，代入图 3：\[\boxed{\mathbf x_3\sim(\boldsymbol\ell_2^{\top}\mathbf R_2\mathbf x_1)\,\mathbf T_3-(\boldsymbol\ell_2^{\top}\mathbf T_2)\,\mathbf R_3\mathbf x_1}\]它对 \(\mathbf x_1\) 和 \(\boldsymbol\ell_2\) 都是线性的，系数排成 3×3×3 的数组，就叫<b>三焦点张量</b>。<br>唯一要避开的：\(\boldsymbol\ell_2\) 恰好是极线，此时平面包含整条视线，两个系数都是 0。下图是有噪声时的误差随方向的变化。`,
        bodyS: '一根针（视线）去扎一张纸（平面），扎到哪里就是哪里。纸<b>正对着针</b>，扎点清清楚楚；纸几乎和针平行，稍微歪一点，扎点就跑出老远。<br>转动图 2 里的线，看图 3 里的红点什么时候开始乱跑。',
        one: '视线穿平面，一步得到 x₃；平面别包含视线。', next: '相机运动本身未知时，这个秩条件怎么用来求 R、T？',
        ex: { q: $`\(\mathbf x_1=(0.5,0.25,1)\)，\(\mathbf x_2=(0.25,0.25,1)\)，\(\mathbf R_2=\mathbf R_3=\mathbf I\)，\(\mathbf T_2=(-1,0,0)\)，\(\mathbf T_3=(0,-1,0)\)。取竖线 \(\boldsymbol\ell_2=(1,0,-0.25)\)，求 \(\mathbf x_3\)。`, s: [$`\(\boldsymbol\ell_2^{\top}\mathbf x_1=0.5-0.25=0.25\)，\(\boldsymbol\ell_2^{\top}\mathbf T_2=-1\)`, $`\(\mathbf x_3\sim0.25\,(0,-1,0)+1\cdot(0.5,0.25,1)=(0.5,0,1)\)`, $`检验：第 9 章算过 \(\mathbf X=(2,1,4)\)，加 \(\mathbf T_3\) 得 \((2,0,4)\) ✓`], a: $`\(\mathbf x_3=(0.5,0)\)` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'a', label: 'ℓ₂ 与极线的夹角', min: 1, max: 179, step: 1, val: 80, fmt: v => v + '°' }, { type: 'chips', k: 'n', label: '像点噪声', opts: [[0, '无'], [1, '有']], val: 1 }],
        init(s) { const T = cams([[-1.5, 0, .9], [.2, -.3, 1.7], [1.7, .2, .7]], [0, 3.3, .8]), H = L.house([0, 3.3, .1], .72, .35); s.g = rel(T); s.H = H; s.y = T.map(t => H.P.map(p => x2d(t, p))); const x = s.y.map(q => q[8]), f = (n, a) => { const x1 = add(x[0], [.004, -.003], n), x2 = add(x[1], [-.003, .005], n), le = mul(hat(s.g[1].T), mul(s.g[1].R, L.h(x1))), t = Math.atan2(-le[0], le[1]) + rad(a), l = cross(L.h(x2), L.h(add(x2, [Math.cos(t), Math.sin(t)]))), y = sub(scale(s.g[2].T, dot(l, mul(s.g[1].R, L.h(x1)))), scale(mul(s.g[2].R, L.h(x1)), dot(l, s.g[1].T))); return { x1, x2, le, l, x3: L.dh(y), er: norm(sub(L.dh(y), x[2])) }; }; s.f = f; s.cv = range(178, i => [i + 1, f(1, i + 1).er]); s.xt = x[2]; },
        draw(g, s) { const q = [1.7, 5, 8.3].map((c, i) => L.img(g, c, 5.95, 1.55, 1.2, { hx: .5, title: '图 ' + (i + 1), c: CI[i] })), r = s.f(s.n, s.a); s.r = r; s.H.E.forEach(([i, j]) => q.forEach((h, k) => h.seg(s.y[k][i], s.y[k][j], { c: 'gray', w: 1.5 }))); q[0].dot(r.x1, { r: 6, c: 'pink' }); q[1].line(r.le, { c: 'blue', w: 1.5 }); q[1].line(r.l, { c: 'green', w: 3 }); q[1].dot(r.x2, { r: 6, c: 'pink' }); q[2].dot(s.xt, { r: 9, c: 'pink' }); if (Math.abs(r.x3[0]) < .48 && Math.abs(r.x3[1]) < .37) q[2].dot(r.x3, { r: 5, c: 'red' }); const p = g.panel(.02, .5, .98, .98, { title: '有噪声时图 3 的预测误差（横轴：ℓ₂ 与极线的夹角）', x: [-12, 184], y: [-.012, .11] }); [0, .05, .1].forEach(y => { p.line(0, y, 180, y, { c: 'line' }); p.text(0, y, fmt(y, 2), { align: 'right', dx: -6, fs: 12, c: 'mut' }); }); [0, 90, 180].forEach(x => p.text(x, 0, x + '°', { dy: 14, fs: 12, c: 'mut' })); p.clip(() => p.path(s.cv, { c: 'purple', w: 3 })); p.dot(s.a, Math.min(.1, s.n ? r.er : 0), { r: 7, c: 'red' }); },
        info: s => s.r ? `预测与真实相差 <b class="${s.r.er < .012 ? 'ok' : 'no'}">${s.r.er < 9 ? fmt(s.r.er, 3) : '很大'}</b>（图像半宽 0.5）　蓝 = 极线，绿 = 选的 ℓ₂` : ''
      },
      {
        sec: 'D 算法', title: '多视图分解：运动和深度轮流解',
        why: ['八点算法只用两张图。有 m 张图，应该一起用上。', '秩条件把"深度"和"运动"分成两半，固定一半，另一半是线性的。', '日常：先假设桌子摆得正，量椅子；再按椅子校桌子，来回几次就都正了｜考试：写出算法步骤和每步解的线性方程'],
        q: '运动和深度都不知道，怎么用多张图一起求？',
        body: $`设 \(\alpha^j=1/\lambda_1^j\)。秩条件改写成 \(\hat{\mathbf x}_i^j\mathbf R_i\mathbf x_1^j+\alpha^j\hat{\mathbf x}_i^j\mathbf T_i=\mathbf 0\)。<ol><li>用两张图的八点算法得到初始 \(\alpha^j\)，再整体缩放使 \(\alpha^1=1\)</li><li><b>固定 \(\alpha\) 求运动</b>：对每张图 \(i\)，12 个未知数 \((\mathbf R_i^s,\mathbf T_i)\) 的齐次线性方程，SVD 求解，把 \(\mathbf R_i\) 拉回旋转矩阵，再重解一次 \(\mathbf T_i\)</li><li><b>固定运动求深度</b>：每个点一元最小二乘</li></ol>\[\alpha^j=-\frac{\sum_i(\hat{\mathbf x}_i^j\mathbf T_i)^{\top}\hat{\mathbf x}_i^j\mathbf R_i\mathbf x_1^j}{\sum_i\|\hat{\mathbf x}_i^j\mathbf T_i\|^2}\]算重投影误差，没收敛就回到 2。`,
        bodyS: '两个人抬沙发进门：你先不动，我调整我这头；然后我不动，你调整你那头。<b>轮流来</b>，几下就进去了。<br>左边是流程，右边是真跑出来的误差：两三轮就贴近灰色虚线（照片本身的噪声），再转也降不下去了。',
        one: $`固定 \(\alpha\) 解运动，固定运动解 \(\alpha\)，轮流到收敛。`, next: '真实项目里照片是一张一张来的，怎么边来边算？',
        note: '这是线性算法，最小化的是代数误差。实际会拿它当初值，再做第 11 章的光束法平差。',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'm', label: '图像数', opts: [[3, '3 张'], [5, '5 张'], [8, '8 张']], val: 5 }, { type: 'chips', k: 'sg', label: '像点噪声', opts: [[0, '无'], [.001, '0.5 像素'], [.004, '2 像素']], val: .001 }],
        draw(g, s, t) { const R = MULTI(s.m, s.sg); s.R = R; const k = Math.floor(t * 1.2) % 3, y = [6.1, 4.1, 2.1], T = ['① 两张图八点算法\n得到初始 α', '② 固定 α，解每张图的\nRᵢ、Tᵢ（12 元线性）', '③ 固定运动，更新\n每个点的 α']; T.forEach((s2, i) => g.box(2.05, y[i], 3.5, 1.15, s2, { c: i === 0 ? 'gray' : i === 1 ? 'blue' : 'pink', fill: i && k === i ? 'gold' : 'panel', fa: i && k === i ? .3 : 1, fs: 15 })); g.arrow(2.05, 5.48, 2.05, 4.72, { c: 'ink' }); g.arrow(1.5, 3.48, 1.5, 2.72, { c: 'ink' }); g.arrow(2.6, 2.72, 2.6, 3.48, { c: 'green', w: 3 }); g.text(2.75, 3.1, '没收敛就再来', { c: 'green', align: 'left', fs: 13, bold: 1 }); const top = Math.max(2, 1150 * R.h[0]), p = g.panel(.46, .06, 1, .94, { title: '重投影误差（×10⁻³，归一化坐标）', x: [-1, 7.6], y: [-.12 * top, 1.1 * top] }); [0, .5, 1].forEach(v => { p.line(0, v * top, 7.4, v * top, { c: 'line' }); p.text(0, v * top, fmt(v * top, 1), { align: 'right', dx: -8, fs: 12, c: 'mut' }); }); if (s.sg) { const f = 1414 * s.sg; p.line(0, f, 7.4, f, { c: 'gray', dash: true, w: 2 }); p.text(7.4, f, '噪声本身的大小', { align: 'right', c: 'mut', fs: 13, dy: 13, bold: 1 }); } const n = Math.min(R.h.length, 1 + Math.floor(t * 1.6)), P = R.h.slice(0, n).map((v, i) => [i, 1000 * v]); if (n > 1) p.path(P, { c: 'blue', w: 3 }); P.forEach(q => p.dot(...q, { r: 4.5, c: 'blue' })); range(8, i => p.text(i, 0, String(i + 1), { dy: 14, fs: 12, c: 'mut' })); s.n = n; },
        info: s => s.R ? `8 轮后：重投影误差 <b>${s.R.h[7] < 1e-9 ? '0' : fmt(s.R.h[7] * 1000, 2) + '×10⁻³'}</b>　旋转误差 <b>${fmt(s.R.rot, 3)}°</b>　深度相对误差 <b>${fmt(s.R.er * 100, 2)}%</b>` : ''
      },
      {
        sec: 'D 算法', title: '一张一张加进来，误差会怎样',
        q: '几百张照片，实际是怎么一步步重建的？',
        g: { q: '相机沿一条直街往前走，每一步都只靠前面重建出来的点来定位。走得越远，位置误差会？', o: ['一直差不多大', '越来越大', '越来越小，因为点变多了'], a: 1, why: '新相机靠旧的点定位，新的点又靠新相机三角化。每一步的小误差都传给下一步，这叫漂移。' },
        body: $`<b>增量式重建</b>（incremental structure from motion）：<ol><li>选一对基线够大、匹配够多的图，八点算法 + 三角化</li><li>新来一张图：用"已知三维点 ↔ 像点"求位姿（<b>PnP</b> 问题，第 5 章的标定思路，但内参已知，最少 3 点）</li><li>用新位姿三角化更多的点</li><li>定期把所有位姿和点<b>一起</b>优化（光束法平差，第 11 章）</li></ol>画面是真跑的：灰色是真实位置，橙色是只做 1–3 步的估计。误差逐步累积，叫<b>漂移</b>。回到走过的地方认出来，就能一次性消掉，这叫闭环（第 12 章）。`,
        bodyS: '闭着眼沿街走，每步都以为自己笔直向前，其实每步歪一点点，走到街尾已经<b>偏出去好几米</b>。<br>橙色相机一台接一台放上去，看它们和灰色的真实位置越拉越开。把噪声调大，偏得更快。',
        one: '新图靠旧点定位，新点靠新图三角化，误差一路累积。', next: '单个点的线性解法和中点法，给的是同一个点吗？',
        note: '漂移的具体大小取决于随机噪声，这里固定了一组随机数，方便对比。',
        scene: '3d', cam: { target: [0, 1.6, .9], r: 8.2, th: -1.45, ph: .75 },
        knobs: [{ type: 'chips', k: 'sg', label: '像点噪声', opts: [[0, '无'], [.002, '1 像素'], [.004, '2 像素']], val: .004 }],
        build(w, s) { w.ground({ size: 11, step: 1 }); const o = { d: .32, w: .4, h: .3, axes: false }; s.R = STREET(s.sg); s.a = s.R.T.map(T => w.camera3(T, Object.assign({ c: 'gray' }, o))); s.b = s.R.E.map(T => w.camera3(T, Object.assign({ c: 'orange' }, o))); s.l0 = w.line(s.R.T.map(T => LA.t(T)), { c: 'gray', r: .012 }); s.l1 = w.line(s.R.E.map(T => LA.t(T)), { c: 'orange', r: .02 }); s.p = w.points(range(80, () => ZERO), { r: .035, c: 'pink' }); s.er = w.line([ZERO, [0, 0, 1]], { c: 'red', r: .02 }); },
        tick(w, s, t) { s.R = STREET(s.sg); const n = s.locked ? 2 : clamp(2 + Math.floor(t * 1.4), 2, 10); s.n = n; const key = s.sg + '|' + n; if (s.key === key) return; s.key = key; s.b.forEach((c, i) => { hide(c, i < n); c.set(s.R.E[i]); }); s.l1.set(s.R.E.slice(0, n).map(T => LA.t(T))); s.p.set(range(80, j => s.R.Z[j] && s.R.born[j] <= n ? s.R.Z[j] : [0, 0, -50])); const a = LA.t(s.R.T[n - 1]), b = LA.t(s.R.E[n - 1]); hide(s.er, norm(sub(a, b)) > .02); s.er.set([a, add(b, [0, 0, 1e-4])]); },
        info: s => s.R && !s.locked ? `已放入 ${s.n} / 10 台，最新一台离真实位置 <b class="${s.R.er[s.n - 1] < .05 ? 'ok' : 'no'}">${fmt(s.R.er[s.n - 1], 3)}</b>（每步走 0.6）` : ''
      },
      {
        sec: 'E 补充', title: '补充：三条视线不交于一点，取哪个',
        q: '有噪声时几条视线错开了。线性解法、中点法、最小重投影误差，给出的是同一个点吗？',
        why: ['练习和考题常要求推导线性三角化和中点法，并说出它们和几何最优差在哪。', '知道各自偏向哪台相机，就知道什么时候能直接用线性解。', '日常：三个人各指一个方向找走失的风筝，离得远的人手一抖，差出去更多｜工业现场：固定相机加机械臂上的相机，远近悬殊，直接平均会被远处那台带偏'],
        body: $`<b>线性解（DLT）</b>：\(\hat{\mathbf x}_i\Pi_i\mathbf X=\mathbf 0\) 有 3 行，因为 \(\mathbf x_i^{\top}\hat{\mathbf x}_i=\mathbf 0\)，只有 2 行独立。\(N\) 张图叠成 \(2N\times4\) 的 \(\mathbf A\)，取最小奇异值的右奇异向量。它最小化的是代数误差，残差大约是"深度 × 像素误差"。<br><b>中点法</b>（两条视线 \(\mathbf C_i+t_i\mathbf d_i\)）：让 \(\|\mathbf r_1(t_1)-\mathbf r_2(t_2)\|^2\) 最小，对 \(t_1,t_2\) 求导得 2×2 方程组，取最近两点的中点。它量的是空间距离。<br><b>几何最优</b>：最小化 \(\sum_i\|\mathbf x_i-\pi(\Pi_i\mathbf X)\|^2\)，需要迭代，常用线性解当初值。`,
        bodyS: '找一个"离三根指线都近"的点。<b>按米量</b>：远处的人手抖一点就差很多米，他的意见反而占了上风。<br><b>按照片上的像素量</b>：每个人都按自己看到的偏差算账，才公平。',
        hard: $`<b>只转头时怎么求 \(\mathbf R\)</b>（此时没有三角化可做）。矩阵法：\(\hat{\mathbf x}_2\mathbf R\mathbf x_1=\mathbf 0\) 对 9 个元素是线性的，每对点 2 条独立方程，定到一个倍数需要 4 对，再用 SVD 投回 \(SO(3)\)。四元数法：把 \(\mathbf x\) 归一化成单位向量，写成纯四元数 \(p\)，\(p_2=q\,p_1q^{*}\Rightarrow p_2q-qp_1=0\)，对 \(q\) 线性，每对点秩为 2，2 对不共线的点就够。<br><b>射影歧义怎么消掉</b>：任意可逆 \(\mathbf H\) 给出同样的照片（15 个自由度）；知道 \(\mathbf K\) 后剩相似变换（7）；再知道一个真实长度，只剩世界坐标系的选法（6）。`,
        one: '线性解和中点法让远相机分量偏重；像素上最优的点要迭代求。', next: '能不能把所有相机和所有点放在一起，一次调到最好？下一章：光束法平差。',
        note: '画面是二维俯视图，每张"照片"只有一条线，像素误差是归一化坐标里的一个数。',
        scene: '2d', view: { x: [-5, 5], y: [-.8, 7.4] },
        knobs: [{ k: 'd', label: '相机 3 的距离', min: 2, max: 7, step: .25, val: 6 }, { k: 'e', label: '像素误差（放大）', min: 0, max: 1, step: .05, val: .7 }],
        draw(g, s) {
          const X = [0, 3], k = s.d + '|' + s.e;
          if (s.key !== k) {
            s.key = k; const { solve, mean } = LA, C = [[-1.6, 1.6], [1.5, .9], [X[0] + .6 * s.d, X[1] + .55 * s.d]], err = [.05, -.04, .06].map(v => v * s.e);
            const cams = C.map((c, i) => { const f = scale(sub(X, c), 1 / norm(sub(X, c))), r = [f[1], -f[0]], u = err[i]; return { c, f, r, u, d: unit(add(f, scale(r, u))) }; });
            const proj = (m, P) => { const q = sub(P, m.c); return dot(q, m.r) / dot(q, m.f); };
            const A = cams.map(m => { const P1 = [m.r[0], m.r[1], -dot(m.r, m.c)], P3 = [m.f[0], m.f[1], -dot(m.f, m.c)]; return add(scale(P3, m.u), P1, -1); }), v = LA.nullvec(A), lin = [v[0] / v[2], v[1] / v[2]];
            const H = [[0, 0], [0, 0]], b = [0, 0]; cams.forEach(m => { const n = [-m.d[1], m.d[0]]; for (let a = 0; a < 2; a++) { b[a] += n[a] * dot(n, m.c); for (let c = 0; c < 2; c++) H[a][c] += n[a] * n[c]; } }); const mid = solve(H, b);
            let P = lin.slice(); for (let it = 0; it < 12; it++) { const N = [[0, 0], [0, 0]], h = [0, 0]; cams.forEach(m => { const q = sub(P, m.c), z = dot(q, m.f), e = dot(q, m.r) / z - m.u, J = [0, 1].map(a => (m.r[a] - m.f[a] * dot(q, m.r) / z) / z); for (let a = 0; a < 2; a++) { h[a] += J[a] * e; for (let c = 0; c < 2; c++) N[a][c] += J[a] * J[c]; } }); P = add(P, solve(N, h), -1); }
            const rms = Q => Math.sqrt(mean(cams.map(m => (proj(m, Q) - m.u) ** 2)));
            s.R = { cams, pts: [['线性解', lin, 'orange'], ['中点法', mid, 'purple'], ['重投影最优', P, 'green']].map(([n, p, c]) => ({ n, p, c, rms: rms(p) })) };
          }
          const R = s.R; R.cams.forEach((m, i) => { const c = ['blue', 'blue', 'red'][i]; g.clip(() => g.line(...m.c, ...add(m.c, scale(m.d, 12)), { c, w: 1.8, a: .8 })); g.dot(...m.c, { r: 7, c, label: '相机 ' + (i + 1), dy: 18 }); });
          g.cross(...X, { c: 'ink', r: 6 }); g.text(...X, '真实点', { dx: -38, dy: -14, fs: 13 });
          const z = g.panel(.01, .02, .36, .42, { title: '放大看', x: [-.42, .42], y: [2.58, 3.42] }); R.cams.forEach((m, i) => z.clip(() => z.line(...add(m.c, scale(m.d, .1)), ...add(m.c, scale(m.d, 12)), { c: ['blue', 'blue', 'red'][i], w: 1.5, a: .7 }))); z.cross(...X, { c: 'ink', r: 5 }); R.pts.forEach(q => z.dot(...q.p, { r: 6, c: q.c }));
        },
        info: s => s.R ? s.R.pts.map(q => `<b>${q.n}</b>（${{ orange: '橙', purple: '紫', green: '绿' }[q.c]}点）重投影均方根 <b>${fmt(q.rms, 4)}</b>`).join('<br>') : ''
      }
    ],
    quiz: [
      { q: $`点的多视图矩阵 \(\mathbf M_p\) 秩为 1，意味着？`, o: ['对应点配错了', '点和所有光心共线', '视线交于一点', '相机没有移动'], a: 2, e: $`核由 \((\lambda_1,1)^{\top}\) 张成，深度唯一。秩 2 是配错，秩 0 是全部共线。` },
      { q: '两张图里各有一条直线，已知相机运动。关于约束，正确的是？', o: ['没有任何约束，总能找到一条三维直线', '两条直线要像一对对应点那样满足对极约束', '两条直线在两张图里必须保持互相平行', '两条直线必须分别经过各自图像里的极点'], a: 0, e: '两个平面总有交线。第三张图里的直线才带来检验。' },
      { q: '三线性约束每一条涉及几张图？', o: ['2 张', '3 张', '4 张', '全部 m 张'], a: 1, e: $`\(\hat{\mathbf x}_i(\mathbf T_i\mathbf x_1^{\top}\mathbf R_j^{\top}-\mathbf R_i\mathbf x_1\mathbf T_j^{\top})\hat{\mathbf x}_j=\mathbf 0\) 牵涉图 1、i、j。更多的图不产生全新的约束。` },
      { q: '三台相机的光心共线，点在图 3 里沿极线滑动了一点。能查出错误吗？', o: ['三张图合起来也查不出', '仅靠两两之间的对极约束就足以查出', '要先把三台相机都标定好才行', '两两查不出，三张一起才查得出'], a: 3, e: '光心共线时 x₁ 和 x₂ 在图 3 里的极线重合，沿它滑动仍满足全部对极约束，但三张图报的深度不再一致。' },
      { q: $`多视图分解算法里，固定 \(\alpha^j\) 后求 \(\mathbf R_i,\mathbf T_i\) 是什么问题？`, o: ['非线性优化问题', '齐次线性方程组', '特征点匹配问题', '一元二次方程'], a: 1, e: '未知数是 12 个，每个点给 3 条（2 条独立）线性方程，至少 6 个点，用 SVD 解。解出的 R 还要拉回旋转矩阵。' },
      { q: '增量式重建为什么会漂移？', o: ['照片越来越多，内存装不下', '八点算法全程只能用一次', '靠旧点定位，误差传下去', '像点误差的平均值本来就不为零'], a: 2, e: '每一步的误差都成为下一步的输入。即使噪声均值为零，累积起来也会越来越大。' }
    ],
    drills: [
      { en: $`\(\mathbf R_2=\mathbf R_3=\mathbf I\), \(\mathbf T_2=(-1,0,0)\), \(\mathbf T_3=(-2,0,0)\), \(\mathbf x_1=(0.5,0.25)\), \(\mathbf x_2=(0.25,0.25)\), \(\mathbf x_3=(0,0.25)\). State \(\mathbf M_p\), and compute its rank and \(\lambda_1\).`, q: $`\(\mathbf R_2=\mathbf R_3=\mathbf I\)，\(\mathbf T_2=(-1,0,0)\)，\(\mathbf T_3=(-2,0,0)\)，\(\mathbf x_1=(0.5,0.25)\)，\(\mathbf x_2=(0.25,0.25)\)，\(\mathbf x_3=(0,0.25)\)。写出 \(\mathbf M_p\)，求秩和 \(\lambda_1\)。`, s: [$`\(\hat{\mathbf x}_2\mathbf x_1=(0,0.25,-0.0625)\)，\(\hat{\mathbf x}_2\mathbf T_2=(0,-1,0.25)\)`, $`\(\hat{\mathbf x}_3\mathbf x_1=(0,0.5,-0.125)\)，\(\hat{\mathbf x}_3\mathbf T_3=(0,-2,0.5)\)`, '四个非零行的 −b/a 全是 4，两列成比例'], a: $`秩 1，\(\lambda_1=4\)，\(\mathbf X_1=(2,1,4)\)` },
      { en: $`Derive the two-view epipolar constraint from \(\mathrm{rank}\,\mathbf M_p\le1\).`, q: $`由 \(\mathrm{rank}\,\mathbf M_p\le1\) 推出两视图的对极约束。`, s: [$`取第 \(i\) 块的 3 行：\([\hat{\mathbf x}_i\mathbf R_i\mathbf x_1\ \ \hat{\mathbf x}_i\mathbf T_i]\) 秩也 ≤ 1，两列线性相关`, $`于是存在不全为 0 的 \(\mu,\nu\)：\(\hat{\mathbf x}_i(\mu\mathbf R_i\mathbf x_1+\nu\mathbf T_i)=\mathbf 0\)，即括号里的向量平行于 \(\mathbf x_i\)（或为零）`, $`所以 \(\mathbf x_i,\mathbf R_i\mathbf x_1,\mathbf T_i\) 线性相关，三者的混合积为 0`], a: $`\(\mathbf x_i^{\top}(\mathbf T_i\times\mathbf R_i\mathbf x_1)=\mathbf x_i^{\top}\hat{\mathbf T}_i\mathbf R_i\mathbf x_1=0\)` },
      { en: $`Explain why the pairwise epipolar constraints are not sufficient to determine x₃ when the optical centers of three cameras are collinear. Give specific numbers.`, q: '说明：三台相机光心共线时，为什么两两之间的对极约束不足以确定 x₃？举出具体的数。', s: [$`沿用第 1 题：\(\mathbf R=\mathbf I\)，光心都在 x 轴上，所有极线都是水平线 \(y=0.25\)`, $`\(\mathbf x_1\) 和 \(\mathbf x_2\) 在图 3 里的极线都是 \(y=0.25\)，重合`, $`例如 \(\mathbf x_3'=(0.1,0.25)\) 满足全部对极约束，但图 3 报的深度是 \(2/(0.5-0.1)=5\)，和图 2 报的 4 矛盾`], a: '两条极线重合就没有交点；只有三线性约束（深度一致）能把 0 和 0.1 分开' },
      { en: $`Each image contains at least 6 points. In the multiple-view factorization, why does \(\hat{\mathbf x}_i^j\mathbf R_i\mathbf x_1^j+\alpha^j\hat{\mathbf x}_i^j\mathbf T_i=\mathbf 0\) require at least 6 points? How is the computed \(\tilde{\mathbf R}\) turned into a rotation matrix?`, q: $`每张图 6 个以上的点。多视图分解里，为什么 \(\hat{\mathbf x}_i^j\mathbf R_i\mathbf x_1^j+\alpha^j\hat{\mathbf x}_i^j\mathbf T_i=\mathbf 0\) 至少要 6 个点？解出的 \(\tilde{\mathbf R}\) 怎样变成旋转矩阵？`, s: ['每个点 3 条方程，但 x̂ 的秩是 2，只有 2 条独立', '未知数 9 + 3 = 12 个，差一个倍数，要 11 条独立方程，6 个点给 12 条', $`SVD：\(\tilde{\mathbf R}=\mathbf U\mathbf S\mathbf V^{\top}\)，取 \(\mathbf R=\mathrm{sign}(\det\mathbf U\mathbf V^{\top})\,\mathbf U\mathbf V^{\top}\)`], a: $`\(\mathbf T\) 用同一个符号，并除以 \(\sqrt[3]{\det\mathbf S}\) 来统一尺度` }
    ],
    summary: [
      { t: '点的秩条件', d: '所有图共用同一个 λ₁', f: '\\mathbf M_p\\begin{bmatrix}\\lambda_1\\\\1\\end{bmatrix}=\\mathbf 0,\\ \\mathrm{rank}\\le1' },
      { t: '秩的含义', d: '2 配错；1 唯一一点；0 全部共线', f: '\\mathrm{rank}\\,\\mathbf M_p\\in\\{0,1,2\\}' },
      { t: '三线性约束', d: '三张图一起才有；不会有更高阶的新约束', f: '\\hat{\\mathbf x}_i(\\mathbf T_i\\mathbf x_1^{\\top}\\mathbf R_j^{\\top}-\\mathbf R_i\\mathbf x_1\\mathbf T_j^{\\top})\\hat{\\mathbf x}_j=\\mathbf 0' },
      { t: '直线', d: '两张图无约束，三张图起才能检验', f: '\\mathrm{rank}\\,\\mathbf M_l\\le1' },
      { t: '点转移', d: '视线穿过 ℓ₂ 的平面，直接得到 x₃', f: '\\mathbf x_3\\sim(\\boldsymbol\\ell_2^{\\top}\\mathbf R_2\\mathbf x_1)\\mathbf T_3-(\\boldsymbol\\ell_2^{\\top}\\mathbf T_2)\\mathbf R_3\\mathbf x_1' },
      { t: '算法', d: '固定深度解运动，固定运动解深度；增量式会漂移', f: '\\alpha^j\\leftrightarrow(\\mathbf R_i,\\mathbf T_i)' }
    ],
    read: [
      { b: 'm', s: '第 8 章 8.1–8.4 节', t: '多视图矩阵、秩条件和直线，本章主要依据。' },
      { b: 'h', s: '第 15 章', t: '从三焦点张量的角度看点转移；官网可免费看本章样章。' }
    ]
  });
})();
