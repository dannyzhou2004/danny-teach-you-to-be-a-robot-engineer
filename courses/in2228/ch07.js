/* IN2228 第 7 章：对极几何（极平面、对极约束、本质矩阵、极点、基础矩阵、极线搜索） */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, det, dot, cross, unit, hat, svd, T: tr, fmt, seg, clamp, range, lerp, rad, mean, invT, pt } = LA, PI = Math.PI, ZERO = [0, 0, 0];
  const wire = (w, P, E, o) => E.map(([i, j]) => w.line([P[i], P[j]], o));
  const Eof = (T1, T2) => { const g = L.rel(T1, T2), T = LA.t(g), n = norm(T); return n < 1e-9 ? LA.zeros(3, 3) : mul(hat(scale(T, 1 / n)), LA.R(g)); };
  const x2d = (T, X) => L.proj(T, X).slice(0, 2);
  /* 点 p 到直线 l 的距离 */
  const dl = (l, p) => Math.abs(l[0] * p[0] + l[1] * p[1] + l[2]) / Math.hypot(l[0], l[1]);
  /* 一对站位 + 房子，2D 画面共用 */
  const A1 = L.look([-1.1, 0, 1.2], [.15, 4.2, .9]), A2 = L.look([1.3, .3, 1.35], [-.1, 4.2, .9]), HO = L.house([0, 4.2, 0], .85, .45), EA = Eof(A1, A2), H1 = HO.P.map(p => x2d(A1, p)), H2 = HO.P.map(p => x2d(A2, p));
  const two = (g, o = {}) => [L.img(g, 2.35, 3.9, 2.25, 1.9, { hx: o.hx || .62, title: o.a || '图 1', c: 'blue' }), L.img(g, 7.65, 3.9, 2.25, 1.9, { hx: o.hx || .62, title: o.b || '图 2', c: 'orange' })];
  const draw3 = (q, P, E, o) => E.forEach(([i, j]) => q.seg(P[i], P[j], o));

  RCI.chapter(7, {
    title: '对极几何', en: 'Epipolar Geometry',
    intro: { need: '第 3 章的 g=(R,T) 和帽子矩阵；第 4 章的齐次坐标与直线 ℓ；第 6 章的对应点。', goals: ['画出基线、极平面、极线、极点，并说出它们的关系', '推导对极约束，并解释每一步消掉了什么', '由 R、T 手算本质矩阵、极线和极点', '证明本质矩阵奇异值的结构，数出 E 和 F 的自由度', '说清本质矩阵和基础矩阵的区别'] },
    steps: [
      {
        sec: 'A 极平面', title: '第二张照片里，该去哪儿找',
        q: '上一章找对应点要搜遍整张图。知道两台相机的关系以后，能不能少搜一点？',
        why: ['同一个点在两张照片里的位置不是随便的，中间有一条几何规律。', '用它可以大大缩小搜索范围，还能反过来算出相机怎么动的。', '日常：朋友指着某个方向说"鸟在那边"，你不用满天乱看｜工程里：双目相机靠它把像素匹配算得又快又稳'],
        g: { q: '让小球沿着相机 1 的视线往远处滑。它在相机 2 的照片里会怎么动？', o: ['原地不动', '沿一条直线移动', '沿一条弯弯的曲线移动'], a: 1, why: '相机 1 的视线是空间里的一条直线，直线拍出来还是直线（第 4 章），小球的像只能在这条线上走。' },
        body: $`图 1 里的点 \(\mathbf x_1\) 只告诉我们方向：三维点一定在这条蓝色视线上，深度 \(\lambda_1\) 未知。把整条视线拍进相机 2，得到一条直线，叫 \(\mathbf x_1\) 的<b>极线</b>（epipolar line）。<br>不管真实深度是多少，对应点 \(\mathbf x_2\) 都逃不出这条绿线。搜索范围从二维（整张图）降到一维（一条线）。拖动深度，看红点怎么走。`,
        bodyS: '你看见远处一根笔直的激光束，朋友站在旁边也在看。激光束在他眼里同样是<b>一条直线</b>。<br>激光上落着一只蚊子，你分不清它有多远；但朋友只要顺着他眼里那条线找，就一定能找到。绿线就是朋友眼里的激光束。',
        one: '图 1 的一个点，对应图 2 的一条线：极线。', next: '换一个点，绿线也跟着换。这些线之间有没有规律？',
        scene: '3d', cam: { target: [.2, 1.9, .9], r: 7, th: -1.25, ph: .46 },
        knobs: [{ k: 'd', label: $`深度 \(\lambda_1\)`, min: 1.4, max: 5.4, step: .05, val: 2.6 }],
        build(w, s) {
          w.ground({ size: 8, step: 1 }); s.T1 = L.look([-1.5, 0, 1.1], [-.2, 4, 1.1]); s.T2 = L.look([1.5, .2, 1.1], [.1, 4, 1.1]); s.D = 1.1; w.camera3(s.T1, { d: s.D, w: 1.6, h: 1.1, label: '相机 1' }); w.camera3(s.T2, { d: s.D, w: 1.6, h: 1.1, c: 'orange', label: '相机 2' });
          s.x1 = [.12, -.17]; w.line([LA.t(s.T1), L.on(s.T1, s.x1, 6)], { c: 'blue', r: .012 }); w.sphere(L.on(s.T1, s.x1, s.D), .045, { c: 'red' }); w.label('x1', '\\(\\mathbf x_1\\)', L.on(s.T1, s.x1, s.D), 'red');
          const l = mul(Eof(s.T1, s.T2), L.h(s.x1)), c = L.clip(l, .8 / s.D, .55 / s.D); s.l = w.line(c.map(p => L.on(s.T2, p, s.D)), { c: 'green', r: .016 }); s.ll = w.label('l', '极线', L.on(s.T2, c[0][0] > c[1][0] ? c[0] : c[1], s.D), 'green');
          s.X = w.sphere(ZERO, .1, { c: 'pink' }); s.i = w.sphere(ZERO, .045, { c: 'red' }); s.r = w.line([ZERO, [1, 0, 0]], { c: 'orange', r: .009 }); s.lx = w.label('x2', '\\(\\mathbf x_2\\)', ZERO, 'red'); s.E = Eof(s.T1, s.T2);
        },
        tick(w, s) { const X = L.on(s.T1, s.x1, s.d), x = L.proj(s.T2, X), P = L.on(s.T2, x, s.D); s.X.at(X); s.i.at(P); s.r.set([LA.t(s.T2), X]); s.lx.at(add(P, [0, 0, -.32])); s.x = x; s.e = dot(L.h(x), mul(s.E, L.h(s.x1))); [s.l, s.ll, s.i, s.lx, s.r].forEach(o => o.show(!s.locked)); },
        info: s => s.x && !s.locked ? `图 1：(${fmt(s.x1[0])}, ${fmt(s.x1[1])}) 不变　图 2：<b>(${fmt(s.x[0])}, ${fmt(s.x[1])})</b><br>到绿线的偏差：<b class="ok">${fmt(s.e, 6)}</b>` : ''
      },
      {
        sec: 'A 极平面', title: '极平面像书页，绕着基线翻',
        q: '不同的点有不同的极线，它们有什么共同点？',
        body: $`<ul><li><b>基线</b>：两个光心 \(\mathbf o_1,\mathbf o_2\) 的连线</li><li><b>极平面</b>：过 \(\mathbf o_1,\mathbf o_2,\mathbf X\) 三点的平面</li><li><b>极线</b>：极平面和像平面的交线，每张图各一条</li><li><b>极点</b> \(\mathbf e_1,\mathbf e_2\)：基线和像平面的交点，也就是另一台相机的光心在这张照片里的像</li></ul>点 \(\mathbf X\) 换位置，极平面绕着基线转，就像翻书。每一页都含有书脊（基线），所以<b>每条极线都经过极点</b>。两张图的极线成对出现：同一页在左图、右图各切出一条。`,
        bodyS: '翻开一本书，书脊是两台相机之间的连线，每一页是一个极平面。不管翻到哪页，书脊都在上面。<br>两张照片像两块竖着插进书里的玻璃，每页在玻璃上切出一条线，<b>所有切线都从书脊穿过玻璃的那个洞里散出来</b>。那个洞就是极点。',
        one: '极平面绕基线翻动，所有极线都过极点。', next: '"三点共面"这句话，怎么写成一个能算的公式？',
        mis: '极点一定在照片里——它常常在画面外。两台相机并排朝前时，极点甚至在无穷远。',
        scene: '3d', cam: { target: [0, 1.2, 1.1], r: 7.4, th: -1.35, ph: .55 },
        knobs: [{ k: 'a', label: '翻页（点的高低）', min: -14, max: 34, step: 1, val: 14, fmt: v => v + '°' }],
        build(w, s) {
          w.ground({ size: 8, step: 1 }); s.T1 = L.look([-1.9, 0, 1.1], [.4, 2.9, 1.1]); s.T2 = L.look([1.9, 0, 1.1], [-.4, 2.9, 1.1]); s.D = .8; const W = 2.5, H = 1.3; w.camera3(s.T1, { d: s.D, w: W, h: H, label: '\\(\\mathbf o_1\\)' }); w.camera3(s.T2, { d: s.D, w: W, h: H, c: 'orange', label: '\\(\\mathbf o_2\\)' }); s.C = [LA.t(s.T1), LA.t(s.T2)]; w.line(s.C, { c: 'gold', r: .02 }); w.label('b', '基线', [0, 0, 1.0], 'gold');
          s.E = Eof(s.T1, s.T2); s.lim = [W / 2 / s.D, H / 2 / s.D]; s.e = [x2d(s.T1, s.C[1]), x2d(s.T2, s.C[0])]; s.e.forEach((e, i) => { const P = L.on(i ? s.T2 : s.T1, e, s.D); w.sphere(P, .055, { c: 'green' }); w.label('e' + i, i ? '\\(\\mathbf e_2\\)' : '\\(\\mathbf e_1\\)', P, 'green'); });
          s.F = [-12, 0, 24, 36].map(a => [0, 1].map(() => w.line([ZERO, [1, 0, 0]], { c: 'green', op: .35 }))); s.ls = [0, 1].map(() => w.line([ZERO, [1, 0, 0]], { c: 'green', r: .015 })); s.pl = w.poly([ZERO, [1, 0, 0], [0, 1, 0]], { c: 'green', op: .2 }); s.X = w.sphere(ZERO, .09, { c: 'pink' }); s.rr = [0, 1].map(i => w.line([ZERO, [1, 0, 0]], { c: i ? 'orange' : 'blue', r: .01 })); s.lX = w.label('X', '\\(\\mathbf X\\)', ZERO, 'dark');
          s.P = a => [.25, 2.9 * Math.cos(rad(a)), 1.1 + 2.9 * Math.sin(rad(a))]; s.line = (a, i) => { const X = s.P(a), T = i ? s.T2 : s.T1, x = L.h(x2d(T, X)), l = cross(L.h(s.e[i]), x); return (L.clip(l, ...s.lim) || [[0, 0], [0, 1e-4]]).map(p => L.on(T, p, s.D)); };
          [-12, 0, 24, 36].forEach((a, k) => [0, 1].forEach(i => s.F[k][i].set(s.line(a, i))));
        },
        tick(w, s) { const X = s.P(s.a); s.X.at(X); s.lX.at(add(X, [0, 0, .12])); s.pl.set([s.C[0], s.C[1], X]); [0, 1].forEach(i => { s.rr[i].set([s.C[i], X]); s.ls[i].set(s.line(s.a, i)); }); const a = L.h(x2d(s.T1, X)), b = L.h(x2d(s.T2, X)); s.v = dot(b, mul(s.E, a)); },
        info: s => s.v == null ? '' : $`极点 \(\mathbf e_1\) = (${fmt(s.e[0][0])}, ${fmt(s.e[0][1])})，\(\mathbf e_2\) = (${fmt(s.e[1][0])}, ${fmt(s.e[1][1])})，翻页时不动<br>淡绿线：另外几页切出的极线`
      },
      {
        sec: 'A 极平面', title: '对极约束：三个向量躺在一张纸上',
        q: '怎样把"共面"写成一个只含图像点和相机运动的方程？',
        body: $`设 \(\mathbf X_2=\mathbf R\mathbf X_1+\mathbf T\)，图像点 \(\lambda_i\mathbf x_i=\mathbf X_i\)：\[\lambda_2\mathbf x_2=\lambda_1\mathbf R\mathbf x_1+\mathbf T\]在相机 2 的坐标里，\(\mathbf x_2\)、\(\mathbf R\mathbf x_1\)、\(\mathbf T\) 三个向量在同一个平面（极平面）里。\(\mathbf T\) 指向另一台相机的光心。共面 ⇔ 它们张成的平行六面体<b>体积为 0</b> ⇔ 混合积为 0：\[\mathbf x_2^{\top}\big(\mathbf T\times\mathbf R\mathbf x_1\big)=0\]叉乘写成帽子矩阵：\[\boxed{\mathbf x_2^{\top}\hat{\mathbf T}\mathbf R\,\mathbf x_1=0}\]这就是<b>对极约束</b>（epipolar constraint）。两个未知深度都消失了。拖动红箭头离开平面，盒子鼓起来，体积不再是 0。`,
        bodyS: '三根筷子从同一点伸出去：一根指向另一台相机，另外两根各是一台相机看到的方向。如果两台相机看的真是<b>同一个东西</b>，三根筷子能平放在一张桌面上。<br>只要有一根翘起来，三根筷子就撑出一个盒子，盒子有了体积，说明配错了。',
        one: $`三向量共面 ⇔ \(\mathbf x_2^{\top}\hat{\mathbf T}\mathbf R\mathbf x_1=0\)，深度被消掉了。`, next: '中间那个 3×3 矩阵，长什么样？',
        hard: $`从 \(\lambda_2\mathbf x_2=\lambda_1\mathbf R\mathbf x_1+\mathbf T\) 出发：<br>① 两边左乘 \(\hat{\mathbf T}\)。因为 \(\hat{\mathbf T}\mathbf T=\mathbf T\times\mathbf T=\mathbf 0\)，平移那项消失：\[\lambda_2\hat{\mathbf T}\mathbf x_2=\lambda_1\hat{\mathbf T}\mathbf R\mathbf x_1\]② 再左乘 \(\mathbf x_2^{\top}\)。左边 \(\mathbf x_2^{\top}(\mathbf T\times\mathbf x_2)=0\)，因为叉积和它自己垂直：\[0=\lambda_1\mathbf x_2^{\top}\hat{\mathbf T}\mathbf R\mathbf x_1\]③ 深度 \(\lambda_1\neq0\)，约去即得。`,
        scene: '3d', cam: { target: [.2, .7, .5], r: 4.6, th: -1.15, ph: .4 },
        knobs: [{ k: 'd', label: $`\(\mathbf x_2\) 离开平面`, min: -.4, max: .4, step: .01, val: 0 }],
        build(w, s) { s.T1 = L.look([-1.5, 0, 0], [.2, 2.4, .5]); s.T2 = L.look([0, 0, 0], [.1, 2.4, .5]); s.X = [.35, 2.6, .85]; w.ground({ size: 5, step: .5 }); s.a = scale(LA.t(s.T1), .8); s.b = mul(LA.R(s.T1), L.h(x2d(s.T1, s.X))); s.c0 = mul(LA.R(s.T2), L.h(x2d(s.T2, s.X))); s.n = unit(cross(s.a, s.b)); w.arrow(ZERO, s.a, { c: 'gold', r: .025 }); w.arrow(ZERO, s.b, { c: 'blue', r: .025 }); s.r = w.arrow(ZERO, s.c0, { c: 'red', r: .025 }); w.label('T', '\\(\\mathbf T\\)', add(s.a, [0, 0, .05]), 'gold'); w.label('Rx', '\\(\\mathbf R\\mathbf x_1\\)', s.b, 'blue'); s.lc = w.label('x2', '\\(\\mathbf x_2\\)', s.c0, 'red'); w.label('o', '\\(\\mathbf o_2\\)', [0, 0, -.28], 'dark'); w.poly([scale(s.a, 1.25), add(scale(s.a, 1.25), s.b, 1.25), add(scale(s.a, -.6), s.b, 1.25), scale(s.a, -.6)], { c: 'green', op: .22 }); s.F = range(6, () => w.poly([ZERO, [1, 0, 0], [0, 1, 0]], { c: 'red', op: .16 })); s.g = L.rel(s.T1, s.T2); s.x1 = L.h(x2d(s.T1, s.X)); },
        tick(w, s) { const c = add(s.c0, s.n, s.d), a = s.a, b = s.b, q = (u, v, o) => [o, add(o, u), add(add(o, u), v), add(o, v)]; s.r.set(ZERO, c); s.lc.at(c); [[a, b, ZERO], [a, b, c], [a, c, ZERO], [a, c, b], [b, c, ZERO], [b, c, a]].forEach(([u, v, o], i) => s.F[i].set(q(u, v, o))); const x2 = mul(tr(LA.R(s.T2)), c); s.v = dot(x2, mul(hat(LA.t(s.g)), LA.R(s.g), s.x1)); s.t0 = [x2, LA.t(s.g)]; },
        info: s => s.v == null ? '' : $`\(\mathbf x_2^{\top}\hat{\mathbf T}\mathbf R\mathbf x_1\) = <b class="${Math.abs(s.v) < 1e-6 ? 'ok' : 'no'}">${fmt(s.v, 3)}</b>　${Math.abs(s.v) < 1e-6 ? '共面：是同一个点' : '不共面：不可能是同一个点'}`
      },
      {
        sec: 'B 本质矩阵', title: '本质矩阵 E = T̂R：一台验票机',
        why: ['上一步的约束里，只有 T̂R 这个整体和相机有关。', '把它算出来一次，任何一对点都能立刻检验真假。', '日常：检票口只看票和名单对不对得上，不关心你坐哪趟车来的｜考试：给 R、T，求 E 并验证某对点，是最常见的热身题'],
        q: 'E 具体怎么算，怎么用？',
        body: $`<b>本质矩阵</b>（essential matrix）：\[\mathbf E=\hat{\mathbf T}\mathbf R\in\mathbb R^{3\times3},\qquad \mathbf x_2^{\top}\mathbf E\mathbf x_1=0\]用法：给一对候选点，算 \(\mathbf x_2^{\top}\mathbf E\mathbf x_1\)。为 0（考虑噪声就是很小）才可能是同一个点。画面上的条形是每一对的 \(|\mathbf x_2^{\top}\mathbf E\mathbf x_1|\)；切到"配错两对"，两根条立刻冒出来。<br>\(\mathbf E\) 整体乘一个数，约束不变，所以它<b>只定到差一个倍数</b>。`,
        bodyS: '检票机里存着一条规则：左边这张票和右边这张票，按规则一乘，结果必须是 0。真的一对过得去，随便拿两张凑一起，机器就亮红灯。<br>切到"配错两对"，看哪两根柱子冒出来。',
        one: $`\(\mathbf E=\hat{\mathbf T}\mathbf R\)；真的对应点满足 \(\mathbf x_2^{\top}\mathbf E\mathbf x_1=0\)。`, next: '约束只说"等于 0"。能不能直接写出图 2 里那条极线的方程？',
        ex: { q: $`\(\mathbf R=\begin{bmatrix}0&0&1\\0&1&0\\-1&0&0\end{bmatrix},\ \mathbf T=(1,0,2)\)。求 \(\mathbf E\)，并用三维点 \(\mathbf X_1=(-1,1,1)\) 验证。`, s: [$`\(\hat{\mathbf T}=\begin{bmatrix}0&-2&0\\2&0&-1\\0&1&0\end{bmatrix}\)`, $`按行算 \(\hat{\mathbf T}\mathbf R\)：第 1 行 = −2×(R 第 2 行)；第 2 行 = 2×(第 1 行) − (第 3 行)；第 3 行 = 第 2 行`, $`\(\mathbf E=\begin{bmatrix}0&-2&0\\1&0&2\\0&1&0\end{bmatrix}\)`, $`\(\mathbf X_2=\mathbf R\mathbf X_1+\mathbf T=(1,1,1)+(1,0,2)=(2,1,3)\)`, $`\(\mathbf x_1=(-1,1,1),\ \mathbf x_2=(\tfrac23,\tfrac13,1)\)；\(\mathbf E\mathbf x_1=(-2,1,1)\)`, $`\(\mathbf x_2^{\top}\mathbf E\mathbf x_1=-\tfrac43+\tfrac13+1=0\)`], a: $`\(\mathbf E=\begin{bmatrix}0&-2&0\\1&0&2\\0&1&0\end{bmatrix}\)，约束成立` },
        mis: $`写成 \(\mathbf x_1^{\top}\mathbf E\mathbf x_2=0\)。顺序由 \(\mathbf X_2=\mathbf R\mathbf X_1+\mathbf T\) 决定：第 2 张图的点在左边。反过来要用 \(\mathbf E^{\top}\)。`,
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ type: 'chips', k: 'm', label: '配对', opts: [[0, '全部正确'], [1, '配错两对']], val: 0 }],
        init(s) { s.id = [0, 2, 4, 5, 6, 8, 9]; s.C = ['blue', 'red', 'green', 'gold', 'purple', 'teal', 'pink']; },
        draw(g, s) { const [q, p] = [[2.35, 'blue', '图 1'], [7.65, 'orange', '图 2']].map(([x, c, t]) => L.img(g, x, 5.15, 2.25, 1.75, { hx: .57, title: t, c })); draw3(q, H1, HO.E, { c: 'gray', w: 1.5, a: .6 }); draw3(p, H2, HO.E, { c: 'gray', w: 1.5, a: .6 }); const id2 = s.id.slice(); if (s.m) { [id2[1], id2[5]] = [id2[5], id2[1]]; } const r = s.id.map((i, k) => Math.abs(dot(L.h(H2[id2[k]]), mul(EA, L.h(H1[i]))))); s.id.forEach((i, k) => { g.dot(...q(H1[i]), { r: 7, c: s.C[k] }); g.dot(...p(H2[id2[k]]), { r: 7, c: s.C[k] }); }); g.text(5, 2.85, '每一对颜色相同的点：|x₂ᵀ E x₁|', { bold: 1, fs: 14 }); g.line(1.2, .75, 8.8, .75, { c: 'mut' }); r.forEach((v, k) => { const x = 1.8 + k * 1.07, h = Math.min(1.6, v * 8); g.rect(x - .3, .75, .6, Math.max(h, .02), { fill: s.C[k], c: null, r: 3 }); g.text(x, .75 + h, fmt(v, 3), { fs: 13, dy: -11, bold: 1 }); g.dot(x, .45, { r: 6, c: s.C[k] }); }); s.r = r; },
        info: s => s.r ? $`\(\mathbf E\)（已把 \(\mathbf T\) 缩放到长度 1）\(=` + LA.tex(EA, 2) + $`\)<br>通过检验：<b>${s.r.filter(v => v < 1e-6).length}</b> / ${s.r.length} 对` : ''
      },
      {
        sec: 'B 本质矩阵', title: '极线方程：ℓ₂ = E x₁',
        q: '给一个点，怎么直接画出它的极线？',
        body: $`第 4 章：图像直线写成 \(\boldsymbol\ell^{\top}\mathbf x=0\)。把约束 \(\mathbf x_2^{\top}(\mathbf E\mathbf x_1)=0\) 对照着看，括号里就是直线的系数：\[\boldsymbol\ell_2\sim\mathbf E\mathbf x_1,\qquad \boldsymbol\ell_1\sim\mathbf E^{\top}\mathbf x_2\]拖动图 1 的点，图 2 的绿线是现算的 \(\mathbf E\mathbf x_1\)。把点拖到房子的角上：对应的角正好压在线上。反过来，图 2 的极线上每一点，在图 1 里的极线都是同一条，它们两两配成一对。`,
        bodyS: '在左边照片上点一下，右边照片就出现一条线，意思是："你要找的东西，只会在这条线上。"<br>试着点房顶的尖角，看右边房顶的尖角是不是正好压在线上。',
        one: $`\(\boldsymbol\ell_2=\mathbf E\mathbf x_1\)，\(\boldsymbol\ell_1=\mathbf E^{\top}\mathbf x_2\)。`, next: '所有极线都过极点。极点能不能也从 E 里读出来？',
        ex: { q: $`用上一步的 \(\mathbf E\)，求 \(\mathbf x_1=(-1,1,1)\) 在图 2 的极线。`, s: [$`\(\mathbf E\mathbf x_1=(-2\cdot1,\ -1+2,\ 1)=(-2,1,1)\)`, $`直线方程 \(-2x+y+1=0\)，即 \(y=2x-1\)`, $`检查 \(\mathbf x_2=(\tfrac23,\tfrac13)\)：\(2\cdot\tfrac23-1=\tfrac13\) ✓`], a: $`\(y=2x-1\)` },
        drag: '拖动图 1 的红点', scene: '2d', view: { x: [0, 10], y: [0, 7.4] },
        init(s) { s.p = [2.35 + H1[8][0] * 2.25 / .62, 3.9 - H1[8][1] * 2.25 / .62]; },
        draw(g, s) { const [q, p] = two(g); draw3(q, H1, HO.E, { c: 'gray', w: 2 }); draw3(p, H2, HO.E, { c: 'gray', w: 2 }); const x = q.inv(s.p), l = mul(EA, L.h(x)), k = 1 / Math.hypot(l[0], l[1]); s.x = x; s.l = scale(l, k); const c = p.line(l, { c: 'green', w: 4 }); const m = c ? [.31, 0].map((_, i) => (c[0][i] + c[1][i]) / 2) : [0, 0]; const l1 = mul(tr(EA), L.h(m)); q.line(l1, { c: 'green', w: 2, dash: true }); g.text(2.35, 1.65, '虚线：与它配对的那条极线', { c: 'green', fs: 13 }); g.text(7.65, 1.65, 'ℓ₂ = E x₁', { c: 'green', bold: 1, fs: 15 }); const n = H1.map((h, i) => [Math.hypot(h[0] - x[0], h[1] - x[1]), i]).sort((a, b) => a[0] - b[0])[0]; s.hit = n[0] < .035; if (s.hit) p.dot(H2[n[1]], { r: 7, c: 'red' }); g.handle('p', s.p, { c: 'red', min: [.2, 2.1], max: [4.5, 5.7] }); },
        info: s => s.l ? `x₁ = (${fmt(s.x[0])}, ${fmt(s.x[1])})<br>极线：<b>${fmt(s.l[0])} x ${s.l[1] < 0 ? '−' : '+'} ${fmt(Math.abs(s.l[1]))} y ${s.l[2] < 0 ? '−' : '+'} ${fmt(Math.abs(s.l[2]))} = 0</b>${s.hit ? '　<span class="ok">对应的角在线上</span>' : ''}` : ''
      },
      {
        sec: 'B 本质矩阵', title: '极点：E 的核',
        q: '极点怎么从 E 里算出来？它在画面的哪里？',
        g: { q: '相机笔直往前走一步，又拍一张。图 2 里的极线是什么样子？', o: ['一组互相平行的水平线', '一组竖直的平行线', '从画面中心向外散开'], a: 2, why: '极点是另一个光心的像。笔直往前走，上一个位置就在正后方，它的像落在画面中心，所有极线都从那里散开。' },
        body: $`每条 \(\boldsymbol\ell_2=\mathbf E\mathbf x_1\) 都过 \(\mathbf e_2\)：\(\mathbf e_2^{\top}\mathbf E\mathbf x_1=0\) 对所有 \(\mathbf x_1\) 成立，所以\[\mathbf E\mathbf e_1=\mathbf 0,\qquad \mathbf e_2^{\top}\mathbf E=\mathbf 0^{\top}\]\(\mathbf e_1\) 在 \(\mathbf E\) 的核里，\(\mathbf e_2\) 在 \(\mathbf E^{\top}\) 的核里。代入 \(\mathbf E=\hat{\mathbf T}\mathbf R\)：\[\mathbf e_1\sim\mathbf R^{\top}\mathbf T,\qquad \mathbf e_2\sim\mathbf T\]极点告诉我们<b>平移的方向</b>。横着走：\(\mathbf T=(1,0,0)\)，极点在无穷远，极线平行；往前走：极点在中心。`,
        bodyS: '开车时盯着前挡风玻璃：远处的东西都从正前方那一点<b>向四周散开</b>，那一点就是极点，也是你前进的方向。<br>换成坐火车看侧窗：所有东西都沿水平线往后退，线与线平行，极点跑到了无穷远。',
        one: $`\(\mathbf E\mathbf e_1=\mathbf 0\)，\(\mathbf e_2\sim\mathbf T\)：极点就是运动的方向。`, next: 'E 的核是 1 维，所以秩是 2。那另外两个奇异值有什么讲究？',
        ex: { q: $`求 \(\mathbf E=\begin{bmatrix}0&-2&0\\1&0&2\\0&1&0\end{bmatrix}\) 的两个极点。`, s: [$`\(\mathbf E\mathbf e_1=\mathbf 0\)：\(y=0,\ x+2z=0\)，取 \(z=1\)：\(\mathbf e_1=(-2,0,1)\)`, $`\(\mathbf E^{\top}\mathbf e_2=\mathbf 0\)：\(y=0\)，\(-2x+z=0\)：\(\mathbf e_2=(1,0,2)\sim(\tfrac12,0,1)\)`, $`检查：\(\mathbf T=(1,0,2)\) ✓，\(\mathbf R^{\top}\mathbf T=(-2,0,1)\) ✓`], a: $`图 1 极点 (−2, 0)，图 2 极点 (0.5, 0)` },
        scene: '2d', view: { x: [0, 10], y: [0, 7.4] },
        knobs: [{ type: 'chips', k: 'm', label: '相机怎么动', opts: [['f', '往前走'], ['s', '横着走'], ['d', '斜着走并转头']], val: 'f' }],
        init(s) { const r = LA.rng(8); s.P = range(9, () => [(r() - .5) * 3.6, (r() - .5) * 2.8, 4 + r() * 3]); },
        draw(g, s, t) {
          const [R, T] = { f: [LA.I(3), [0, 0, -1.3]], s: [LA.I(3), [-.9, 0, 0]], d: [LA.roty(-.22), [-.8, .1, -.9]] }[s.m], E = mul(hat(unit(T)), R), [q, p] = two(g, { hx: 1, a: '图 1', b: '图 2（箭头：每个点移动了多少）' }); const a = s.P.map(X => L.dh(X)), b = s.P.map(X => L.dh(add(mul(R, X), T))), e2 = T, e1 = mul(tr(R), T);
          if (!s.locked) { a.forEach((x, i) => { p.line(mul(E, L.h(x)), { c: 'green', w: 1.6, a: .75 }); q.line(mul(tr(E), L.h(b[i])), { c: 'green', w: 1.6, a: .75 }); }); [[q, e1], [p, e2]].forEach(([h, e], i) => { if (Math.abs(e[2]) > 1e-6) { const z = L.dh(e); if (h.in(z)) { g.dot(...h(z), { r: 9, fill: 'none', ring: 'red', w: 3 }); g.text(...h(z), i ? 'e₂' : 'e₁', { c: 'red', bold: 1, dy: -20 }); } } }); }
          const u = s.locked ? 0 : seg(t % 5, .5, 2.5); a.forEach((x, i) => { q.dot(x, { r: 5, c: 'blue' }); const y = lerp(x, b[i], u); if (p.in(x) && p.in(b[i])) g.arrow(...p(x), ...p(y), { c: 'orange', w: 2.5 }); p.dot(x, { r: 3, c: 'gray' }); p.dot(y, { r: 5, c: 'orange' }); }); s.e = [e1, e2]; g.text(5, 1.55, { f: '往前走：极点在中心，点向外散', s: '横着走：极点在无穷远，极线平行', d: '斜着走：极点跑到一侧' }[s.m], { bold: 1, a: s.locked ? 0 : 1 });
        },
        info: s => s.e && !s.locked ? s.e.map((e, i) => `e${i + 1} ~ (${e.map(x => fmt(x)).join(', ')})${Math.abs(e[2]) < 1e-6 ? '：无穷远点' : ` → 图上 <b>(${fmt(e[0] / e[2])}, ${fmt(e[1] / e[2])})</b>`}`).join('<br>') : ''
      },
      {
        sec: 'B 本质矩阵', title: 'E 的奇异值：单位球会被变成什么',
        why: ['不是随便一个 3×3 矩阵都能当本质矩阵。', '知道 E 长什么样，才能把有噪声的估计"修"成合法的 E。', '日常：身份证号有校验位，乱编一个会被识破｜考试：证明本质矩阵奇异值的结构，是经典证明题'],
        q: '一个 3×3 矩阵要满足什么，才能写成 T̂R？',
        g: { q: '把单位球上的每个点 u 都变成 E u，得到什么形状？', o: ['一个拉长的椭球', '一个圆盘', '一条线段'], a: 1, why: 'R 只是把球转一下，还是球；T 叉乘把沿 T 的方向压没，垂直 T 的方向放大 |T| 倍，两个方向放大得一样多，所以是正圆盘。' },
        body: $`画面分两步：先乘 \(\mathbf R\)，球还是球；再乘 \(\hat{\mathbf T}\)，沿 \(\mathbf T\) 的方向压扁成 0，垂直于 \(\mathbf T\) 的两个方向都放大 \(\|\mathbf T\|\) 倍。第 2 章：矩阵把单位球变成椭球，半轴就是奇异值。所以\[\mathbf E=\mathbf U\,\mathrm{diag}(\sigma,\sigma,0)\,\mathbf V^{\top},\qquad \sigma=\|\mathbf T\|\]反过来也对：非零矩阵 \(\mathbf E\) 是本质矩阵，<b>当且仅当</b>奇异值为 \((\sigma,\sigma,0)\)，\(\sigma>0\)。<br>自由度：旋转 3 + 平移 3 − 整体倍数 1 = <b>5</b>。`,
        bodyS: '拿一个面团球。先在手里转一转，还是球；再用一块平板压下去，压成一张饼。因为各个方向用力均匀，饼是<b>正圆</b>的，不会是椭圆。<br>"正圆的饼"就是本质矩阵的标志。算出来的饼要是椭圆的、或者还有厚度，那就说明有误差。',
        one: $`本质矩阵 ⇔ 奇异值 \((\sigma,\sigma,0)\)；5 个自由度。`, next: '到这里都假设知道 K。只有像素坐标时怎么办？',
        hard: $`证明"⇒"：\[\mathbf E\mathbf E^{\top}=\hat{\mathbf T}\mathbf R\mathbf R^{\top}\hat{\mathbf T}^{\top}=\hat{\mathbf T}\hat{\mathbf T}^{\top}=-\hat{\mathbf T}^2=\|\mathbf T\|^2\mathbf I-\mathbf T\mathbf T^{\top}\]最后一步用了 \(\hat{\mathbf T}^2=\mathbf T\mathbf T^{\top}-\|\mathbf T\|^2\mathbf I\)。看它的特征向量：<ul><li>取 \(\mathbf T\)：\(\|\mathbf T\|^2\mathbf T-\mathbf T\|\mathbf T\|^2=\mathbf 0\)，特征值 0</li><li>取任意 \(\mathbf u\perp\mathbf T\)：\(\|\mathbf T\|^2\mathbf u\)，特征值 \(\|\mathbf T\|^2\)，有两个这样的方向</li></ul>奇异值是特征值的平方根：\((\|\mathbf T\|,\|\mathbf T\|,0)\)。\(\mathbf R\) 完全没有影响。<br>"⇐"：下一章会直接从 \(\mathbf U,\mathbf V\) 构造出 \(\mathbf R\) 和 \(\mathbf T\)。`,
        scene: '3d', cam: { target: [0, 0, 0], r: 6, th: -.9, ph: .42 },
        knobs: [{ k: 'L', label: $`\(\|\mathbf T\|\)`, min: .5, max: 1.6, step: .05, val: 1.3 }],
        build(w, s) { s.u = []; const C = []; for (let i = 0; i <= 12; i++) for (let j = 0; j < 22; j++) { const a = PI * i / 12, b = 2 * PI * j / 22; s.u.push([Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)]); C.push(['blue', 'teal', 'green', 'gold', 'orange', 'red', 'purple'][Math.floor(j / 22 * 7)]); } s.p = w.points(s.u, { r: .045, colors: C }); s.C = C; s.n = unit([.25, .1, .95]); s.R = LA.axisAngle([.2, .9, .3], 1.1); s.a = w.arrow(ZERO, scale(s.n, 1.3), { c: 'gold', r: .03 }); s.l = w.label('T', '\\(\\mathbf T\\)', scale(s.n, 1.3), 'gold'); s.st = w.label('st', '', [0, 0, -1.9], 'dark'); w.ground({ size: 5, step: .5, z: -1.7 }); },
        tick(w, s, t) { const u = t % 9, a = seg(u, .6, 2.4), b = s.locked ? 0 : seg(u, 3.2, 5.4), Ra = LA.expSO3(scale(LA.logSO3(s.R), a)), M = add(scale(LA.I(3), 1 - b), hat(scale(s.n, s.L)), b); s.p.set(s.u.map(x => mul(M, mul(Ra, x))), s.C); s.a.set(ZERO, scale(s.n, s.L)); s.l.at(scale(s.n, s.L + .1)); s.st.set(b > 0 ? '再乘 \\(\\hat{\\mathbf T}\\)：压成圆盘' : a > 0 ? '先乘 \\(\\mathbf R\\)：还是球' : '单位球'); const E = mul(hat(scale(s.n, s.L)), s.R); s.S = svd(E).S; },
        info: s => s.S && !s.locked ? `E 的奇异值（现算）：<b>(${s.S.map(x => fmt(x, 3)).join(', ')})</b>　|T| = ${fmt(s.L)}` : ''
      },
      {
        sec: 'C 未标定', title: '基础矩阵 F：直接用像素',
        q: '没有标定过相机，手里只有像素坐标 x′ = K x。约束还在吗？',
        body: $`代入 \(\mathbf x=\mathbf K^{-1}\mathbf x'\)（两张图同一个 \(\mathbf K\)）：\[\mathbf x_2'^{\top}\underbrace{\mathbf K^{-\top}\hat{\mathbf T}\mathbf R\mathbf K^{-1}}_{\mathbf F}\mathbf x_1'=0\]\(\mathbf F\) 叫<b>基础矩阵</b>（fundamental matrix），\(\mathbf F=\mathbf K^{-\top}\mathbf E\mathbf K^{-1}\)，\(\mathbf E=\mathbf K^{\top}\mathbf F\mathbf K\)。<table><tr><td></td><td>E</td><td>F</td></tr><tr><td>输入坐标</td><td>归一化 x</td><td>像素 x′</td></tr><tr><td>秩</td><td>2</td><td>2</td></tr><tr><td>奇异值</td><td>(σ, σ, 0)</td><td>(σ₁, σ₂, 0)</td></tr><tr><td>自由度</td><td>5</td><td>7</td></tr></table>F 的 7 = 9 − 倍数 1 − 条件 \(\det\mathbf F=0\)。极线、极点的公式照抄，把 E 换成 F 即可。`,
        bodyS: 'E 用的是"角度"语言，要求相机先学会当量角器（标定）。F 用的是"第几个格子"语言，拿到照片就能用。<br>两台检票机规则一样，只是读的票面不同。F 更随和，代价是<b>知道得更少</b>：从 F 得不到真正的角度和形状。',
        one: $`\(\mathbf F=\mathbf K^{-\top}\mathbf E\mathbf K^{-1}\)，作用在像素上，7 个自由度。`, next: '有了极线，第 6 章的匹配能省多少力气？',
        ex: { q: $`\(\mathbf R=\mathbf I\) 时 \(\mathbf F\sim\widehat{\mathbf K\mathbf T}\)。设主点 (50, 50)、相机往前走 \(\mathbf T=(0,0,-1)\)。求像素 (70, 60) 在图 2 的极线。`, s: [$`\(\mathbf K\mathbf T=-(50,50,1)\sim(50,50,1)\)，这就是极点`, $`\(\boldsymbol\ell_2=\mathbf K\mathbf T\times\mathbf x_1'=(50,50,1)\times(70,60,1)=(-10,20,-500)\)`, $`化简：\(u-2v+50=0\)`, $`检查：极点 50 − 100 + 50 = 0 ✓，像素 70 − 120 + 50 = 0 ✓`], a: $`\(u-2v+50=0\)：过极点和原像素的直线，点沿它向外移动` },
        hard: $`为什么 \(\mathbf R=\mathbf I\) 时 \(\mathbf F\sim\widehat{\mathbf K\mathbf T}\)？对任意可逆 \(\mathbf K\) 有 \((\mathbf K\mathbf a)\times(\mathbf K\mathbf b)=\det(\mathbf K)\,\mathbf K^{-\top}(\mathbf a\times\mathbf b)\)。取 \(\mathbf a=\mathbf T,\ \mathbf b=\mathbf K^{-1}\mathbf x'\)：\[\widehat{\mathbf K\mathbf T}\,\mathbf x'=\det(\mathbf K)\,\mathbf K^{-\top}\hat{\mathbf T}\mathbf K^{-1}\mathbf x'\]去掉常数 \(\det\mathbf K\) 就是 \(\mathbf F\)。`,
        drag: '拖动图 1 的像素', scene: '2d', view: { x: [0, 10], y: [0, 7.4] },
        knobs: [{ k: 'f', label: '焦距 f（像素）', min: 350, max: 750, step: 10, val: 500, fmt: v => v }],
        init(s) { s.p = [3.1, 4.6]; s.a = '640'; },
        draw(g, s) { const mk = (cx, c, t) => { const W = 2.25, H = W * 480 / 640, q = u => [cx - W + u[0] / 640 * 2 * W, 3.9 + H - u[1] / 480 * 2 * H]; g.rect(cx - W, 3.9 - H, 2 * W, 2 * H, { fill: 'panel', c, w: 2, r: 4 }); g.text(cx - W, 3.9 + H, t, { align: 'left', bold: 1, c, dy: -14 }); g.text(cx - W, 3.9 - H, '(0, 480)', { fs: 12, c: 'mut', dy: 13, align: 'left' }); g.text(cx + W, 3.9 - H, '(640, 480)', { fs: 12, c: 'mut', dy: 13, align: 'right' }); q.inv = P => [(P[0] - cx + W) / 2 / W * 640, (3.9 + H - P[1]) / 2 / H * 480]; return q; }, q = mk(2.35, 'blue', '图 1（像素）'), p = mk(7.65, 'orange', '图 2（像素）'), K = [[s.f, 0, 320], [0, s.f, 240], [0, 0, 1]], Ki = LA.inv(K), F = mul(tr(Ki), EA, Ki), pix = x => L.dh(mul(K, L.h(x))), ins = u => u[0] >= 0 && u[0] <= 640 && u[1] >= 0 && u[1] <= 480; [[q, H1], [p, H2]].forEach(([h, P]) => HO.E.forEach(([i, j]) => { const a = pix(P[i]), b = pix(P[j]); if (ins(a) && ins(b)) g.line(...h(a), ...h(b), { c: 'gray', w: 2 }); })); const u = q.inv(s.p), l = mul(F, L.h(u)), P = []; [0, 640].forEach(x => { const y = -(l[0] * x + l[2]) / l[1]; if (y >= 0 && y <= 480) P.push([x, y]); }); [0, 480].forEach(y => { const x = -(l[1] * y + l[2]) / l[0]; if (x > 0 && x < 640) P.push([x, y]); }); if (P.length > 1) g.line(...p(P[0]), ...p(P[1]), { c: 'green', w: 4 }); s.u = u; s.F = scale(F, 1 / F[2][2]); s.sv = svd(F).S; s.sE = svd(mul(tr(K), F, K)).S; g.handle('p', s.p, { c: 'red', min: [.15, 2.25], max: [4.55, 5.55] }); g.text(7.65, 1.7, 'ℓ₂ = F x₁′', { c: 'green', bold: 1, fs: 15 }); },
        info: s => s.F ? $`像素 (${fmt(s.u[0], 0)}, ${fmt(s.u[1], 0)})　F 的奇异值之比 σ₂/σ₁ = <b>${fmt(s.sv[1] / s.sv[0], 5)}</b>，差得很远<br>换回 \(\mathbf K^{\top}\mathbf F\mathbf K\)：σ₂/σ₁ = <b class="ok">${fmt(s.sE[1] / s.sE[0], 3)}</b>` : ''
      },
      {
        sec: 'D 拿来用', title: '沿着极线找对应点',
        q: '只在一条线上搜，具体怎么做？',
        body: $`从图 1 的小窗口出发，沿图 2 的极线一格一格滑，每格算一次 NCC（第 6 章），取最高的。搜索次数从"整张图的像素数"降到"一条线的像素数"：640×480 的图，从约 30 万次降到几百次，而且误匹配的机会少得多。<br>画面里的墙是按真实几何渲染的两张照片，下面的曲线是现算的 NCC。<br>如果把两张照片先做一次变换，让所有极线都变成<b>水平线、行号相同</b>，搜索就更快，这一步叫<b>校正</b>（rectification），第 13 章的双目匹配都从它开始。`,
        bodyS: '在图书馆找一本书。不知道在哪层，就得一层层翻；有人告诉你"在三楼靠窗那一排"，你只要<b>沿那一排</b>走一遍。<br>绿线就是那一排，红框沿着它走，下面的曲线说"现在这本有多像"。最高的地方就是要找的书。',
        one: '沿极线滑动窗口、比 NCC，取最高。', next: '线上可能有几个地方都很像。满足对极约束就一定配对了吗？',
        drag: '拖动图 1 的方框', scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) {
          const I = L.tex2(31, 40, 1.9), T1 = L.look([-.55, 0, 0], [0, 3, 0]), T2 = L.look([.6, .25, .12], [.05, 3, 0]), N = unit([.25, -1, .1]), d = dot(N, [0, 3, 0]); s.h = .62; const ren = T => (x, y) => { const C = LA.t(T), r = mul(LA.R(T), [x, y, 1]), k = (d - dot(N, C)) / dot(N, r), X = add(C, r, k); return I(X[0], X[2]); }; s.I1 = ren(T1); s.I2 = ren(T2); s.T1 = T1; s.T2 = T2; s.N = N; s.dd = d; s.E = Eof(T1, T2); s.p = [2.7, 6.2];
          const M = f => range(44, j => range(52, i => f(-.62 + 1.24 * (i + .5) / 52, -.5236 + 1.0472 * (j + .5) / 44))); s.M1 = M(s.I1); s.M2 = M(s.I2);
        },
        draw(g, s, t) {
          const q = L.img(g, 2.35, 5.75, 2.25, 1.9, { hx: s.h, title: '图 1', c: 'blue' }), p = L.img(g, 7.65, 5.75, 2.25, 1.9, { hx: s.h, title: '图 2', c: 'orange' }); [[q, s.M1], [p, s.M2]].forEach(([h, M], i) => { const a = h([-h.hx, h.hy]), b = h([h.hx, -h.hy]); L.heat(g, s, 'I' + i, 0, M, { x: [a[0], b[0]], y: [a[1], b[1]], cm: 'gray', lo: 0, hi: 1 }); });
          const x = q.inv(s.p), key = x.map(v => v.toFixed(3)).join(), W = range(49, i => [(i % 7 - 3) * .022, (Math.floor(i / 7) - 3) * .022]);
          if (s.key !== key) { s.key = key; const l = mul(s.E, L.h(x)), c = L.clip(l, s.h - .07, s.h * 1.9 / 2.25 - .07); s.l = l; if (c && c[0][0] > c[1][0]) c.reverse(); s.c = c; const zn = a => { const m = mean(a), b = a.map(v => v - m), n = norm(b) || 1; return b.map(v => v / n); }, A = zn(W.map(o => s.I1(x[0] + o[0], x[1] + o[1]))); s.n = c ? range(140, i => { const y = lerp(c[0], c[1], i / 139); return dot(A, zn(W.map(o => s.I2(y[0] + o[0], y[1] + o[1])))); }) : []; const C = LA.t(s.T1), r = mul(LA.R(s.T1), L.h(x)), X = add(C, r, (s.dd - dot(s.N, C)) / dot(s.N, r)); s.g = x2d(s.T2, X); }
          const hw = .077, box = (h, y, c) => { const P = h(y), k = hw * h.s; g.rect(P[0] - k, P[1] - k, 2 * k, 2 * k, { c, w: 3, r: 0 }); };
          if (s.c) { p.line(s.l, { c: 'green', w: 3 }); const u = clamp((t % 6) / 3.5, 0, 1), b = s.n.indexOf(Math.max(...s.n)), i = u < 1 ? Math.round(u * 139) : b, y = lerp(s.c[0], s.c[1], i / 139); box(p, y, 'red'); const f = g.panel(.02, .57, .98, .98, { title: '沿极线的 NCC（横轴：在极线上的位置）', x: [-3, 142], y: [-1.1, 1.25] }); f.line(0, 0, 139, 0, { c: 'line' }); f.path(s.n.slice(0, u < 1 ? i + 1 : 140).map((v, k) => [k, v]), { c: 'purple', w: 3 }); f.dot(i, s.n[i], { r: 6, c: 'red' }); if (u >= 1) f.text(b, s.n[b], '最高', { c: 'red', bold: 1, dx: b > 110 ? -30 : 30 }); s.er = norm(sub(lerp(s.c[0], s.c[1], b / 139), s.g)); s.mx = s.n[b]; s.dn = u >= 1; }
          box(q, x, 'red'); g.handle('p', s.p, { c: 'red', r: 5, min: [.9, 4.5], max: [3.8, 7] });
        },
        info: s => s.mx == null ? '' : s.dn ? `最高 NCC = <b>${fmt(s.mx, 3)}</b>，离真实位置 <b class="${s.er < .02 ? 'ok' : 'no'}">${fmt(s.er, 3)}</b>（图像半宽 0.62）` : '正在沿极线搜索…'
      },
      {
        sec: 'D 拿来用', title: '落在线上，算不算配对了',
        q: '满足对极约束，是"一定对"还是"可能对"？',
        g: { q: $`某对点精确满足 \(\mathbf x_2^{\top}\mathbf E\mathbf x_1=0\)。能断定它们是同一个三维点的像吗？`, o: ['能，这个方程就是充分必要条件', '不能，线上别的点也满足', '能，只要相机标定过'], a: 1, why: '约束只要求点落在极线上。沿着线滑动，换来的只是另一个深度，每个深度都自圆其说。' },
        body: $`对极约束是<b>必要</b>条件，不充分：它能抓出偏离极线的错误，抓不出<b>沿着</b>极线滑动的错误。拖动候选点沿线走，右下的俯视图里三角化出的点在视线上前后跑，约束始终是 0。<br>有噪声时要量"偏了多少"。\(|\mathbf x_2^{\top}\mathbf E\mathbf x_1|\) 只是代数量，换成<b>点到极线的距离</b>：\[d(\mathbf x_2,\boldsymbol\ell_2)=\frac{|\mathbf x_2^{\top}\boldsymbol\ell_2|}{\sqrt{\ell_{2,1}^2+\ell_{2,2}^2}},\qquad \boldsymbol\ell_2=\mathbf E\mathbf x_1\]RANSAC 判断内点时用的就是它（两张图各算一次再相加更公平）。`,
        bodyS: '极线像一条街。报案人说"他就在这条街上"，这能排除不在街上的人，但街上每个人都符合。<br>想确定是哪一个，还得看<b>长相</b>（外观）或者再找一个目击者（第三张照片）。',
        one: '在极线上只是必要条件；偏离多少用点到线的距离量。', next: '反过来想：每对对应点给一条方程，能不能凑够方程求出相机的运动？',
        ex: { q: $`\(\boldsymbol\ell_2=(-2,1,1)\)。候选点 (1, 0) 离极线多远？`, s: [$`\(\mathbf x_2^{\top}\boldsymbol\ell_2=-2+0+1=-1\)`, $`\(\sqrt{(-2)^2+1^2}=\sqrt5\)`], a: $`\(d=1/\sqrt5\approx0.447\)（归一化坐标）；乘焦距才是像素` },
        drag: '拖动图 2 的红点', scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { s.x1 = H1[8]; s.l = mul(EA, L.h(s.x1)); s.p = null; },
        draw(g, s) {
          const q = L.img(g, 2.35, 5.75, 2.25, 1.9, { hx: .62, title: '图 1', c: 'blue' }), p = L.img(g, 7.65, 5.75, 2.25, 1.9, { hx: .62, title: '图 2', c: 'orange' }); if (!s.p) s.p = p([H2[8][0] - .12, 0]).map((v, i) => i ? p([0, -(s.l[0] * (H2[8][0] - .12) + s.l[2]) / s.l[1]])[1] : v); draw3(q, H1, HO.E, { c: 'gray', w: 2 }); draw3(p, H2, HO.E, { c: 'gray', w: 2 }); q.dot(s.x1, { r: 8, c: 'red' }); p.line(s.l, { c: 'green', w: 3 }); const x = p.inv(s.p); s.d = dl(s.l, x); s.v = dot(L.h(x), s.l); const n = Math.hypot(s.l[0], s.l[1]), ft = [x[0] - s.v * s.l[0] / n / n, x[1] - s.v * s.l[1] / n / n]; if (s.d > .004) g.line(...p(x), ...p(ft), { c: 'red', w: 3, dash: true });
          if (s.locked) return; const f = g.panel(.02, .57, .98, .99, { title: '俯视图：每个候选点对应一个深度', x: [-3.4, 3.4], y: [-.5, 6.2], free: false }); const c1 = LA.t(A1), c2 = LA.t(A2), r1 = mul(LA.R(A1), L.h(s.x1)), r2 = mul(LA.R(A2), L.h(ft)); f.clip(() => { f.poly([0, 1, 5, 9, 8, 4].slice(0, 0).concat([0, 1, 2, 3].map(i => HO.P[i].slice(0, 2))), { c: 'gray', w: 1.5 }); f.line(...HO.P[8].slice(0, 2), ...HO.P[9].slice(0, 2), { c: 'gray', w: 1.5 }); f.line(c1[0], c1[1], c1[0] + 8 * r1[0], c1[1] + 8 * r1[1], { c: 'blue', w: 2 }); f.line(c2[0], c2[1], c2[0] + 8 * r2[0], c2[1] + 8 * r2[1], { c: 'orange', w: 2 }); const g2 = L.rel(A1, A2), D = L.tri(s.x1, ft, LA.R(g2), LA.t(g2)), X = pt(A1, D.X); s.z = D.l1; s.z2 = D.l2; if (D.l1 > 0 && D.l1 < 9) f.dot(X[0], X[1], { r: 7, c: 'pink' }); f.dot(HO.P[8][0], HO.P[8][1], { r: 9, fill: 'none', ring: 'green', w: 3 }); }); f.dot(c1[0], c1[1], { r: 6, c: 'blue', label: '相机 1', dy: -14 }); f.dot(c2[0], c2[1], { r: 6, c: 'orange', label: '相机 2', dy: -14 }); g.handle('p', s.p, { c: 'red', min: [5.5, 3.95], max: [9.8, 7.55] });
        },
        info: s => s.d == null || s.locked ? '' : `到极线的距离：<b class="${s.d < .01 ? 'ok' : 'no'}">${fmt(s.d, 3)}</b>　对应深度 λ₁ = <b>${s.z > 0 && s.z2 > 0 ? fmt(s.z) : '在相机后面，排除'}</b>（真实 ${fmt(L.proj(A1, HO.P[8])[2])}）<br>绿圈 = 真实的屋脊角`
      },
      {
        sec: 'D 拿来用', title: '反过来：用对应点求运动',
        why: ['前面都是"知道运动，求极线"。', '真正的问题相反：手机随便拍两张，不知道自己怎么动的。', '日常：从两张旅游照反推你走了几步、转了多少｜工程里：这就是视觉里程计的第一步'],
        q: '一对对应点能定下多少？要几对才够？',
        body: $`每对对应点给出 <b>1 条</b>方程 \(\mathbf x_2^{\top}\mathbf E\mathbf x_1=0\)。\(\mathbf E\) 有 5 个自由度，所以理论上至少要 <b>5 对</b>。<br>为了能画出来，画面把运动限制在水平面内：只剩两个未知数，前进方向 \(\varphi\) 和转头角 \(\theta\)。对每个候选运动算出极线，看偏得最远的那个 \(\mathbf x_2\) 离极线多远：越绿越近。<ul><li>1 对点：一整条绿色的沟，沟里每个运动都说得通</li><li>2 对：几条沟相交，剩下个别候选</li><li>更多：只剩一个坑，就是真实运动（红圈）</li></ul>五点法直接解多项式方程组，麻烦；用 8 对点则可以变成线性方程组，下一章讲。`,
        bodyS: '一条线索只能说"嫌疑人在这条路上"；两条线索的路交叉，剩几个路口；再多几条，就只剩<b>一个路口</b>。<br>把点数从 1 调到 8，看绿色的沟怎么收缩成一个坑。',
        one: '每对点 1 条方程；E 要 5 对，线性做法用 8 对。', next: '怎么把"x₂ᵀ E x₁ = 0"变成一个线性方程组？下一章：八点算法。',
        scene: '2d', view: { x: [-1.35, 1.25], y: [-1.3, 1.2] },
        knobs: [{ type: 'chips', k: 'n', label: '对应点数', opts: [[1, '1 对'], [2, '2 对'], [3, '3 对'], [8, '8 对']], val: 1 }],
        init(s) { const r = LA.rng(12); s.R = LA.roty(-.28); s.f = .45; const T = [Math.sin(s.f), 0, Math.cos(s.f)].map(x => -x); s.X = range(8, () => { const z = 1.6 + r() * 3.4; return [(r() - .5) * 2.2 * z, (r() > .5 ? 1 : -1) * (.25 + r() * .65) * z, z]; }); s.a = s.X.map(L.dh); s.b = s.X.map(x => L.dh(add(mul(s.R, x), T))); s.Z = {}; },
        draw(g, s) { const N = 60, A = 1.05; if (!s.Z[s.n]) { const M = range(N, j => range(N, i => { const f = -A + 2 * A * (i + .5) / N, th = A - 2 * A * (j + .5) / N, E = mul(hat([Math.sin(f), 0, Math.cos(f)]), LA.roty(th)); return Math.max(...range(s.n, k => dl(mul(E, L.h(s.a[k])), s.b[k]))); })); s.Z[s.n] = M; } L.heat(g, s, 'Z' + s.n, 0, s.Z[s.n], { x: [-A, A], y: [-A, A], cm: k => g.mix('green', 'panel', Math.sqrt(k)), lo: 0, hi: .5 }); g.rect(-A, -A, 2 * A, 2 * A, { c: 'ink', w: 2, r: 0 }); g.dot(s.f, -.28, { r: 10, fill: 'none', ring: 'red', w: 3 }); g.text(s.f, -.28, '真实运动', { c: 'red', bold: 1, dy: 22 }); g.text(0, -A, '前进方向 φ（−60° … 60°）', { dy: 18, bold: 1, fs: 14 }); g.text(-A, 0, '转头角 θ', { rot: PI / 2, dx: -16, bold: 1, fs: 14 }); g.text(0, A, '越绿 = 误差越小', { dy: -14, c: 'green', bold: 1 }); s.v = s.Z[s.n].v != null ? s.Z[s.n].v : (s.Z[s.n].v = s.Z[s.n].flat().filter(x => x < .035).length / N / N); },
        info: s => s.v == null ? '' : `所有点到极线都小于 0.035 的运动占 <b>${fmt(s.v * 100, 1)}%</b>，对应点越多，剩下的可能越少`
      }
    ],
    quiz: [
      { q: '图 1 的一个点，在图 2 里对应的是？', o: ['一个确定的点', '整张图都有可能', '一条极线', '极点'], a: 2, e: '深度未知，三维点在一条视线上，视线的像是一条直线。加上外观比较才能定到一个点。' },
      { q: $`\(\mathbf X_2=\mathbf R\mathbf X_1+\mathbf T\) 时，正确的写法是？`, o: [$`\(\mathbf x_1^{\top}\hat{\mathbf T}\mathbf R\mathbf x_2=0\)`, $`\(\mathbf x_2^{\top}\hat{\mathbf T}\mathbf R\mathbf x_1=0\)`, $`\(\mathbf x_2^{\top}\mathbf R\hat{\mathbf T}\mathbf x_1=0\)`, $`\(\mathbf x_2^{\top}\mathbf R\mathbf x_1=0\)`], a: 1, e: $`左乘 \(\hat{\mathbf T}\) 消掉平移，再左乘 \(\mathbf x_2^{\top}\)。\(\mathbf T\) 在第 2 个相机的坐标系里，所以帽子在 \(\mathbf R\) 左边。` },
      { q: '下面哪组奇异值可以属于一个本质矩阵？', o: ['(3, 3, 0)', '(3, 2, 0)', '(3, 3, 3)', '(3, 0, 0)'], a: 0, e: '必须两个相等、第三个为 0。(3, 2, 0) 只能是基础矩阵；(3, 3, 3) 是旋转乘以 3；(3, 0, 0) 秩只有 1。' },
      { q: '两台相机朝向完全相同，只在水平方向错开。极点在哪？', o: ['两张图的中心', '图像左下角', '两张图各自的光心', '水平方向无穷远'], a: 3, e: $`\(\mathbf e_2\sim\mathbf T=(1,0,0)\)，第三个数是 0，是无穷远点。于是所有极线都是水平的平行线。` },
      { q: '基础矩阵比本质矩阵多出来的 2 个自由度，来自哪里？', o: ['F 的秩更高', '内参混入，奇异值可以不等', 'F 没有尺度不确定性', 'F 不需要 det = 0'], a: 1, e: $`E 的两个奇异值必须相等，只剩 5 个自由度；F 只要求 \(\det\mathbf F=0\)：9 − 1 − 1 = 7。两者都只定到差一个倍数，秩都是 2。` },
      { q: 'RANSAC 用对极约束留下的"内点"，会不会混进错误匹配？', o: ['不会，约束是充分必要的', '会，极线上的错配查不出', '不会，只要阈值够小', '会，但只在相机没标定时'], a: 1, e: '约束只检查点到极线的距离。恰好落在极线上的错误匹配照样通过，要靠第三张图或外观来排除。' }
    ],
    drills: [
      { en: $`\(\mathbf R=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix},\ \mathbf T=(0,3,4)\). Compute \(\mathbf E\), its singular values and both epipoles, and verify the result with \(\mathbf X_1=(1,1,1)\).`, q: $`\(\mathbf R=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix},\ \mathbf T=(0,3,4)\)。求 \(\mathbf E\)、奇异值和两个极点，并用 \(\mathbf X_1=(1,1,1)\) 验证。`, s: [$`\(\hat{\mathbf T}=\begin{bmatrix}0&-4&3\\4&0&0\\-3&0&0\end{bmatrix}\)`, $`\(\mathbf E=\hat{\mathbf T}\mathbf R=\begin{bmatrix}-4&0&3\\0&-4&0\\0&3&0\end{bmatrix}\)`, $`奇异值：\(\|\mathbf T\|=5\)，所以 (5, 5, 0)`, $`\(\mathbf e_1\sim\mathbf R^{\top}\mathbf T=(3,0,4)\)，图上 (0.75, 0)；\(\mathbf e_2\sim(0,3,4)\)，图上 (0, 0.75)`, $`\(\mathbf X_2=(-1,1,1)+(0,3,4)=(-1,4,5)\)；\(\mathbf E\mathbf X_1=(-1,-4,3)\)；点积 \(1-16+15=0\)`], a: $`E 如上，奇异值 (5, 5, 0)，极点 (0.75, 0) 和 (0, 0.75)，约束成立` },
      { en: $`Show that an essential matrix satisfies \(2\mathbf E\mathbf E^{\top}\mathbf E-\mathrm{tr}(\mathbf E\mathbf E^{\top})\,\mathbf E=\mathbf 0\).`, q: $`证明本质矩阵满足 \(2\mathbf E\mathbf E^{\top}\mathbf E-\mathrm{tr}(\mathbf E\mathbf E^{\top})\,\mathbf E=\mathbf 0\)。`, s: [$`\(\mathbf E\mathbf E^{\top}=\|\mathbf T\|^2\mathbf I-\mathbf T\mathbf T^{\top}\)（正文已证）`, $`\(\mathbf T^{\top}\mathbf E=\mathbf T^{\top}\hat{\mathbf T}\mathbf R=\mathbf 0^{\top}\)，所以 \(\mathbf E\mathbf E^{\top}\mathbf E=\|\mathbf T\|^2\mathbf E\)`, $`\(\mathrm{tr}(\mathbf E\mathbf E^{\top})=3\|\mathbf T\|^2-\|\mathbf T\|^2=2\|\mathbf T\|^2\)`, $`代入：\(2\|\mathbf T\|^2\mathbf E-2\|\mathbf T\|^2\mathbf E=\mathbf 0\)`], a: '得证。五点法就是把这组方程和 5 条对极约束联立求解' },
      { en: $`\(f=500\), principal point (320, 240), \(\mathbf R=\mathbf I\), \(\mathbf T=(0.2,0,1)\). Compute the pixel coordinates of the epipole in image 2, and the epipolar line of the pixel (320, 340).`, q: $`\(f=500\)，主点 (320, 240)，\(\mathbf R=\mathbf I\)，\(\mathbf T=(0.2,0,1)\)。求图 2 的极点像素，以及像素 (320, 340) 的极线。`, s: [$`极点：\(\mathbf K\mathbf T=(500\times0.2+320,\ 240,\ 1)=(420,240,1)\)`, $`\(\boldsymbol\ell_2=(420,240,1)\times(320,340,1)=(-100,-100,66000)\)`, $`除以 −100：\(u+v-660=0\)`, '检查：420 + 240 = 660 ✓，320 + 340 = 660 ✓'], a: $`极点 (420, 240)，极线 \(u+v=660\)` },
      { en: $`Show that for every 3D point the epipolar line \(\boldsymbol\ell_2=\mathbf E\mathbf x_1\) of \(\mathbf x_1\) passes through \(\mathbf e_2\sim\mathbf T\), and explain what happens when \(\mathbf x_1=\mathbf e_1\).`, q: $`证明：对任意三维点，\(\mathbf x_1\) 的极线 \(\boldsymbol\ell_2=\mathbf E\mathbf x_1\) 一定经过 \(\mathbf e_2\sim\mathbf T\)，并说明 \(\mathbf x_1=\mathbf e_1\) 时会怎样。`, s: [$`\(\mathbf e_2^{\top}\boldsymbol\ell_2\sim\mathbf T^{\top}\hat{\mathbf T}\mathbf R\mathbf x_1\)`, $`\(\mathbf T^{\top}\hat{\mathbf T}=-(\hat{\mathbf T}\mathbf T)^{\top}=\mathbf 0^{\top}\)，所以恒为 0`, $`\(\mathbf x_1=\mathbf e_1\) 时 \(\mathbf E\mathbf e_1=\mathbf 0\)，"极线"的系数全是 0`], a: '所有极线都过极点；恰好看向另一台相机的那个点没有极线，任何 x₂ 都满足约束，它提供不了信息' }
    ],
    summary: [
      { t: '极平面与极线', d: '两个光心加一个点；所有极线过极点', f: '\\boldsymbol\\ell_2=\\mathbf E\\mathbf x_1,\\ \\boldsymbol\\ell_1=\\mathbf E^{\\top}\\mathbf x_2' },
      { t: '对极约束', d: '三向量共面，深度被消掉', f: '\\mathbf x_2^{\\top}\\hat{\\mathbf T}\\mathbf R\\mathbf x_1=0' },
      { t: '本质矩阵', d: '奇异值 (σ, σ, 0)，5 个自由度', f: '\\mathbf E=\\hat{\\mathbf T}\\mathbf R' },
      { t: '极点', d: '另一台相机的光心的像 = 平移方向', f: '\\mathbf e_1\\sim\\mathbf R^{\\top}\\mathbf T,\\ \\mathbf e_2\\sim\\mathbf T' },
      { t: '基础矩阵', d: '直接作用在像素上，7 个自由度', f: '\\mathbf F=\\mathbf K^{-\\top}\\mathbf E\\mathbf K^{-1}' },
      { t: '只是必要条件', d: '偏离极线多远用点到线的距离量', f: 'd=|\\mathbf x_2^{\\top}\\boldsymbol\\ell_2|/\\sqrt{\\ell_1^2+\\ell_2^2}' }
    ],
    read: [
      { b: 'm', s: '第 5 章 5.1 节', t: '对极约束和本质矩阵性质的证明，考证明题先读它。' },
      { b: 'h', s: '第 9 章 9.1–9.2、9.6 节', t: '对极几何、基础矩阵和本质矩阵；官网可免费看本章样章。' }
    ]
  });
})();
