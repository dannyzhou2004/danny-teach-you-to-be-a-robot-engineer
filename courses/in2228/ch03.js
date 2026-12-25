/* IN2228 第 3 章：SO(3)、SE(3)、李代数、指数映射、twist、相机速度 */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, det, dot, cross, unit, fmt, seg, clamp, range, lerp, rad, rotx, roty, rotz, rt, pt, invT, I, hat, expSO3, logSO3, expSE3, axisAngle, T: tr } = LA, PI = Math.PI;
  /* 一栋小房子（组），用 .set(4×4) 摆放 */
  const houseG = (w, c = 'blue', s = .5, op = 1) => { const G = w.group(), h = L.house([0, 0, 0], s); h.E.forEach(([i, j]) => w.cyl(h.P[i], h.P[j], .018, { c, in: G, op })); [[4, 5, 9, 8], [7, 6, 9, 8]].forEach(f => w.poly(f.map(i => h.P[i]), { c: 'orange', op: .45 * op, in: G })); G.h = h; return G; };
  const Z = a => rt(a, [0, 0, 0]), ZERO3 = [0, 0, 0];

  RCI.chapter(3, {
    title: '运动的场景', en: 'Representing a Moving Scene',
    intro: { need: '第 2 章的 SO(n)、SE(n) 和齐次坐标；会求简单函数的导数。', goals: ['说清 (R, T) 把哪个坐标系变到哪个坐标系，并由它求出相机中心', '把叉乘写成反对称矩阵，证明旋转的导数是"反对称矩阵 × R"', '用 Rodrigues 公式算指数映射，用迹算对数', '写出 twist 的 4×4 形式，说出相机坐标里一个静止点的速度公式'] },
    steps: [
      {
        sec: 'A 刚体运动', title: '刚体运动：什么东西始终不变',
        q: '相机在空中又转又走，世界在它眼里也又转又走。这种运动有什么共同点？',
        why: ['重建时假设场景是硬的：相机动，场景的形状不动。', '"形状不动"写成条件，就把 12 个数减到只剩 6 个自由度。', '日常：搬家具时沙发可以转、可以挪，不会变形｜工程里：手持相机、无人机、车载相机的运动全是刚体运动'],
        g: { q: '照镜子（镜像）也保持所有点之间的距离。它算刚体运动吗？', o: ['算，距离没变就行', '不算，左右手被换了', '只有物体对称时才不算'], a: 1, why: '实心物体再怎么转也变不成自己的镜像：右手手套转不成左手手套。所以还要加一条"保持叉积"。' },
        body: $`映射 \(g\) 是<b>刚体运动</b>，要同时满足：<ul><li>保持距离：\(\|g(\mathbf X)-g(\mathbf Y)\|=\|\mathbf X-\mathbf Y\|\)</li><li>保持叉积（左右手）：\(g_*(\mathbf u)\times g_*(\mathbf v)=g_*(\mathbf u\times\mathbf v)\)</li></ul>这里 \(g_*\) 指它对<b>向量</b>的作用（两点之差，平移抵消）。这样的 \(g\) 一定能写成\[g(\mathbf X)=\mathbf R\mathbf X+\mathbf T,\quad \mathbf R\in SO(3),\ \mathbf T\in\mathbb R^3\]3 个转动 + 3 个平移 = 6 个自由度。切换三种变换，盯着红线段的长度和屋顶的朝向。`,
        bodyS: '搬一个玻璃房子模型：可以端着走、可以转，但不能捏扁，也不能"搬进镜子里"。<br>切到<b>压扁</b>：红线变短，露馅了。切到<b>镜像</b>：红线长度没变，但门跑到了另一边，再怎么转都转不回原样。',
        one: $`刚体运动 = 旋转 + 平移，共 6 个自由度。`, next: '同一对 (R, T)，说的是"相机动"还是"点动"？',
        scene: '3d', cam: { target: [.6, 0, .4], r: 6, th: -1.2, ph: .42 },
        knobs: [{ type: 'chips', k: 'm', label: '变换', opts: [['r', '刚体运动'], ['s', '压扁'], ['m', '镜像']], val: 'r' }],
        build(w, s) { w.ground({ size: 7, step: .5 }); s.h0 = houseG(w, 'gray', .6, .5); s.h0.set(rt(I(3), [-1.4, 0, 0])); s.h = houseG(w, 'blue', .6); const mk = () => { const G = w.group(); w.box([.25, -.5, .22], [.22, .04, .42], { c: 'green', in: G }); return G; }; s.d0 = mk(); s.d0.set(rt(I(3), [-1.4, 0, 0])); s.d = mk(); s.r0 = w.line([[0, 0, 0], [0, 0, 1]], { c: 'red', r: .03 }); s.r = w.line([[0, 0, 0], [0, 0, 1]], { c: 'red', r: .03 }); w.label('a', '原来', [-1.4, 0, 1.25], 'dim'); s.l = w.label('b', '变换后', [1, 0, 1.4], 'blue'); },
        tick(w, s, t) { const k = seg(t % 6, .3, 2.4), A = s.m === 'r' ? rotz(1.1 * k) : s.m === 's' ? lerp3(I(3), [[1, 0, .2], [0, .6, 0], [0, 0, .55]], k) : k < .5 ? I(3) : LA.diag([-1, 1, 1]), T = rt(A, [-1.4 + 2.6 * k, .3 * k, 0]); s.h.set(T); s.d.set(T); const P = s.h.h.P, a = P[0], b = P[9], o = [-1.4, 0, 0]; s.r0.set([add(a, o), add(b, o)]); s.r.set([pt(T, a), pt(T, b)]); s.L0 = norm(sub(a, b)); s.L = norm(sub(pt(T, a), pt(T, b))); s.dt = det(A); s.l.at(add(LA.t(T), [0, 0, 1.4])); },
        info: s => s.L == null ? '' : `红线长度：${fmt(s.L0)} → <b class="${Math.abs(s.L - s.L0) < 1e-6 ? 'ok' : 'no'}">${fmt(s.L)}</b>　左右手（行列式符号）：<b class="${s.dt > 0 ? 'ok' : 'no'}">${s.dt > 0 ? '+ 保持' : '− 翻了'}</b>`
      },
      {
        sec: 'A 刚体运动', title: '(R, T) 的约定：T 是什么，相机在哪',
        why: ['上一步：运动写成 X → RX + T，但没说从谁变到谁。', '约定搞反，后面每个公式的 R 和 T 都会错。', '日常："我往前走一步"和"墙离我近了一步"说的是同一件事｜考试：给 (R, T) 求相机中心，是最常见的小题之一'],
        g: { q: $`\(\mathbf X_c=\mathbf R\mathbf X_w+\mathbf T\) 把世界坐标变成相机坐标。相机中心在世界里的坐标是？`, o: [$`\(\mathbf T\)`, $`\(-\mathbf T\)`, $`\(-\mathbf R^{\top}\mathbf T\)`], a: 2, why: $`相机中心在相机坐标里是 \(\mathbf 0\)：解 \(\mathbf R\mathbf C+\mathbf T=\mathbf 0\)，得 \(\mathbf C=-\mathbf R^{\top}\mathbf T\)。` },
        q: '说"相机的运动是 (R, T)"，到底是什么意思？',
        body: $`这门课统一约定：\(g=(\mathbf R,\mathbf T)\) 把<b>世界坐标变成相机坐标</b>\[\mathbf X_c=\mathbf R\,\mathbf X_w+\mathbf T\]场景不动，换的是观察者。把 \(\mathbf X_w=\mathbf 0\) 代进去：\(\mathbf T\) 是<b>世界原点在相机眼里的位置</b>。相机中心要反过来求：\[\mathbf C=-\mathbf R^{\top}\mathbf T\]常把第 1 台相机的坐标系当作世界，这时 \(\mathbf X_2=\mathbf R\mathbf X_1+\mathbf T\)。画相机时要用它的逆 \(g^{-1}\)（相机坐标 → 世界坐标）。`,
        bodyS: '你坐在转椅上往右转，会看到整个房间往左转。"我动"和"房间动"，方向正好相反。<br>(R, T) 记的是<b>房间在你眼里</b>怎么动。所以想知道你自己坐在哪，要把它倒过来算。转动相机，看青色箭头 T 和相机位置 C 并不一样。',
        one: $`\(g\)：世界 → 相机；相机中心 \(\mathbf C=-\mathbf R^{\top}\mathbf T\)。`, next: '旋转 R 随时间变化时，变化率长什么样？要先认识一种特别的矩阵。',
        ex: { q: $`\(\mathbf R=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix},\ \mathbf T=(1,2,3)\)。求相机中心。`, s: [$`\(\mathbf R^{\top}=\begin{bmatrix}0&1&0\\-1&0&0\\0&0&1\end{bmatrix}\)`, $`\(\mathbf R^{\top}\mathbf T=(2,-1,3)\)，取负号`, $`验证：\(\mathbf R(-2,1,-3)^{\top}=(-1,-2,-3)\)，加 \(\mathbf T\) 得 \(\mathbf 0\)`], a: $`\(\mathbf C=(-2,1,-3)\)` },
        scene: '3d', cam: { target: [.8, .7, .5], r: 6.4, th: -1.1, ph: .55 },
        knobs: [{ k: 'a', label: '相机朝向', min: -90, max: 90, step: 1, val: 20, fmt: v => v + '°' }, { k: 'x', label: '相机位置 x', min: -1, max: 2.6, step: .1, val: 1.8 }],
        build(w, s) { if (w.S.W < 760) { const c = { target: [.8, .7, .5], r: 6.4, th: -1.1, ph: .55 }; w.view(Object.assign({}, c, { r: c.r * 1.3 }), true); } w.ground({ size: 6, step: .5 }); w.frame(I(4), .9, { label: '世界 w' }); const P = [.4, 2.2, .7]; s.P = P; w.sphere(P, .08, { c: 'pink' }); w.label('P', '\\(\\mathbf X\\)', add(P, [0, 0, .1]), 'dark'); s.cam = w.camera3(I(4), { d: .6, w: .8, h: .6, axes: true, label: '相机' }); s.ta = w.arrow([0, 0, 0], [1, 0, 0], { c: 'teal', r: .022 }); s.c = w.arrow([0, 0, 0], [1, 0, 0], { c: 'orange', r: .022 }); s.v = w.line([P, P], { c: 'blue', dash: true }); s.v2 = w.line([[0, 0, 0], P], { c: 'gray', dash: true }); s.lt = w.label('T', '\\(\\mathbf T\\)：相机 → 世界原点', [0, 0, 0], 'dim'); s.lc = w.label('C', '\\(\\mathbf C\\)：世界原点 → 相机', [0, 0, 0], 'gold'); },
        tick(w, s) { const C = [s.x, -.6, .8], a = rad(s.a), T = L.look(C, add(C, [Math.sin(a), Math.cos(a), 0])), g = invT(T); s.cam.set(T); s.g = g; s.C = C; s.Xc = pt(g, s.P); s.ta.set(add(C, [0, 0, .05]), [0, 0, .05]); s.c.set([0, 0, -.03], add(C, [0, 0, -.03])); s.v.set([C, s.P]); s.ta.show(!s.locked); s.lt.show(!s.locked).at(add(scale(C, .62), [0, 0, .12])); s.lc.at(add(scale(C, .3), [0, 0, -.35])); },
        info: s => { if (!s.g) return ''; const R = LA.R(s.g), T = LA.t(s.g), C = scale(mul(tr(R), T), -1); return `T = (${T.map(x => fmt(x)).join(', ')})<br>−RᵀT = (<b>${C.map(x => fmt(x)).join(', ')}</b>) = 相机位置 ✓<br>点在相机眼里：(${s.Xc.map(x => fmt(x)).join(', ')})`; }
      },
      {
        sec: 'B 李代数', title: '反对称矩阵：把叉乘写成矩阵乘法',
        why: ['旋转速度、对极约束、三角化，公式里全是叉乘。', '写成矩阵后就能和 R、T 连乘，也能放进线性方程组。', '日常：拧螺丝，手转的平面和螺丝前进的方向垂直，这就是叉乘｜这门课里：本质矩阵就是一个反对称矩阵乘旋转矩阵'],
        q: '叉乘不是矩阵乘法，怎么混进矩阵公式里？',
        body: $`给向量 \(\mathbf w=(w_1,w_2,w_3)\) 戴一顶"帽子"（hat）：\[\hat{\mathbf w}=\begin{bmatrix}0&-w_3&w_2\\w_3&0&-w_1\\-w_2&w_1&0\end{bmatrix},\qquad \hat{\mathbf w}\,\mathbf u=\mathbf w\times\mathbf u\]它满足 \(\hat{\mathbf w}^{\top}=-\hat{\mathbf w}\)，叫<b>反对称矩阵</b>。所有 3×3 反对称矩阵组成集合 \(so(3)\)，只有 3 个自由数。两条常用性质：<br>• \(\hat{\mathbf w}\mathbf w=\mathbf 0\)，所以 \(\mathbf w\neq\mathbf 0\) 时<b>秩为 2</b>，核就是 \(\mathbf w\) 自己；<br>• 对任意 \(\mathbf u\)，\(\mathbf u^{\top}\hat{\mathbf w}\,\mathbf u=0\)。`,
        bodyS: '红箭头 w 和蓝箭头 u 平放在桌上，绿箭头 w × u 就从桌面<b>竖起来</b>，同时垂直于两者。两根越接近垂直，绿的越长；两根平行，绿的缩成零。<br>"帽子矩阵"只是把"和 w 做叉乘"这个动作抄成一张 3×3 的表，效果完全一样。',
        one: $`\(\hat{\mathbf w}\mathbf u=\mathbf w\times\mathbf u\)，反对称，秩 2，核是 \(\mathbf w\)。`, next: '它和旋转有什么关系？',
        ex: { q: $`\(\mathbf w=(1,2,3),\ \mathbf u=(1,0,1)\)，用帽子矩阵算 \(\mathbf w\times\mathbf u\)。`, s: [$`\(\hat{\mathbf w}=\begin{bmatrix}0&-3&2\\3&0&-1\\-2&1&0\end{bmatrix}\)`, $`三行分别乘 \(\mathbf u\)：\(0+0+2,\ 3+0-1,\ -2+0+0\)`, $`检查垂直：\((1,2,3)\cdot(2,2,-2)=2+4-6=0\)`], a: $`\((2,2,-2)\)` },
        mis: '负号的位置随便——口诀：第 1 行第 2 列是 −w₃，第 1 行第 3 列是 +w₂；上三角三个数从左到右、从上到下是 −w₃, +w₂, −w₁。',
        scene: '3d', cam: { target: [0, 0, .5], r: 5, th: -1, ph: .45 },
        knobs: [{ k: 'a', label: $`\(\mathbf w,\mathbf u\) 夹角`, min: 0, max: 180, step: 1, val: 60, fmt: v => v + '°' }, { k: 'n', label: $`\(\|\mathbf w\|\)`, min: .4, max: 1.6, step: .1, val: 1.2 }],
        build(w, s) { w.ground({ size: 4, step: .5 }); s.w = w.arrow([0, 0, 0], [1, 0, 0], { c: 'red', r: .035 }); s.u = w.arrow([0, 0, 0], [1, 0, 0], { c: 'blue', r: .035 }); s.x = w.arrow([0, 0, 0], [0, 0, 1], { c: 'green', r: .035 }); s.p = w.poly([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], { c: 'gold', op: .3 }); s.lw = w.label('w', '\\(\\mathbf w\\)', [0, 0, 0], 'red'); s.lu = w.label('u', '\\(\\mathbf u\\)', [0, 0, 0], 'blue'); s.lx = w.label('x', '\\(\\hat{\\mathbf w}\\mathbf u\\)', [0, 0, 0], 'green'); },
        tick(w, s) { const W = [s.n, 0, 0], a = rad(s.a), U = scale([Math.cos(a), Math.sin(a), 0], 1.2), X = cross(W, U); s.W = W; s.U = U; s.X = X; s.w.set([0, 0, 0], W); s.u.set([0, 0, 0], U); s.x.set([0, 0, 0], norm(X) > .01 ? X : [0, 0, .001]); s.p.set([[0, 0, .002], add(W, [0, 0, .002]), add(add(W, U), [0, 0, .002]), add(U, [0, 0, .002])]); s.lw.at(scale(W, 1.12)); s.lu.at(scale(U, 1.12)); s.lx.at(add(X, [0, 0, .08])); },
        info: s => s.X ? $`\(\hat{\mathbf w}\mathbf u=` + LA.tex(hat(s.W)) + LA.tex(s.U) + '=' + LA.tex(s.X) + $`\)<br>长度 = 黄色平行四边形面积 = <b>` + fmt(norm(s.X)) + '</b>' : ''
      },
      {
        sec: 'B 李代数', title: '旋转的导数：一定是"反对称 × R"',
        q: '旋转矩阵 R(t) 随时间变化，它的导数能是任意矩阵吗？',
        body: $`旋转矩阵始终满足 \(\mathbf R(t)\mathbf R(t)^{\top}=\mathbf I\)。两边求导：\[\dot{\mathbf R}\mathbf R^{\top}+\mathbf R\dot{\mathbf R}^{\top}=\mathbf 0\ \Rightarrow\ \dot{\mathbf R}\mathbf R^{\top}=-(\dot{\mathbf R}\mathbf R^{\top})^{\top}\]所以 \(\dot{\mathbf R}\mathbf R^{\top}\) 是反对称的，记作 \(\hat{\mathbf w}(t)\)：\[\boxed{\dot{\mathbf R}(t)=\hat{\mathbf w}(t)\,\mathbf R(t)}\]\(\mathbf w\) 就是<b>角速度</b>：方向是转轴，长度是转得多快。球面上每个点的速度都是 \(\mathbf w\times\mathbf p\)，离轴越远越快。在 \(\mathbf R=\mathbf I\) 处的所有可能速度，正好组成 \(so(3)\)。`,
        bodyS: '旋转木马上，每个人的速度方向都是"绕着柱子的切线"，离柱子越远越快，柱子上的人不动。只要知道<b>柱子的方向和转速</b>（3 个数），所有人的速度就都定了。<br>9 个数的矩阵在变，可真正能自由变化的只有这 3 个。画面里红箭头是柱子，蓝箭头是每个点的速度。',
        one: $`\(\dot{\mathbf R}=\hat{\mathbf w}\mathbf R\)：旋转的瞬时变化只有 3 个自由度。`, next: '已知角速度，怎么反过来得到旋转矩阵？',
        note: '这里的 w 写在左边，是用不动的坐标系表示的角速度。写成 R 乘反对称矩阵时，用的是物体自己的坐标系。',
        scene: '3d', cam: { target: [0, 0, 0], r: 4.6, th: -.9, ph: .4 },
        knobs: [{ k: 'n', label: '转速', min: 0, max: 1.5, step: .1, val: .8 }, { k: 'el', label: '转轴倾斜', min: 0, max: 90, step: 1, val: 30, fmt: v => v + '°' }],
        build(w, s) { const r = LA.rng(4); s.p0 = range(46, () => unit([r.n(), r.n(), r.n()])); w.sphere([0, 0, 0], .985, { c: 'panel', op: .55 }); s.pc = w.points(s.p0, { r: .035, c: 'pink' }); s.ar = s.p0.map(() => w.arrow([0, 0, 0], [.1, 0, 0], { c: 'blue', r: .012 })); s.w = w.arrow([0, 0, 0], [0, 0, 1], { c: 'red', r: .03 }); s.lw = w.label('w', '\\(\\mathbf w\\)', [0, 0, 0], 'red'); s.R = I(3); },
        tick(w, s, t, dt) { const e = rad(s.el), k = [Math.sin(e), 0, Math.cos(e)], W = scale(k, s.n); s.R = mul(expSO3(scale(W, dt)), s.R); const P = s.p0.map(p => mul(s.R, p)); s.pc.set(P); P.forEach((p, i) => { const v = cross(W, p); s.ar[i].set(p, add(p, scale(v, .45))); }); s.w.set(scale(k, -1.4), scale(k, 1.55)); s.lw.at(scale(k, 1.62)); s.W = W; },
        info: s => s.W ? $`\(\hat{\mathbf w}=` + LA.tex(hat(s.W)) + $`\)　检查 \(\mathbf R\mathbf R^{\top}=\mathbf I\)：误差 ` + norm(sub(mul(s.R, tr(s.R)), I(3))).toExponential(1) : ''
      },
      {
        sec: 'B 李代数', title: '指数映射：把速度累积成旋转',
        why: ['上一步得到微分方程 Ṙ = ŵR。', '它的解就是指数函数，把 so(3) 里的 3 个数变成旋转矩阵。', '日常：知道车速和时间，就能算走了多远｜工程里：陀螺仪给角速度，要累积成姿态；优化时用 3 个数改 R，改完仍是旋转'],
        q: '角速度不变地转 1 秒，最后的旋转矩阵是什么？',
        body: $`普通方程 \(\dot x=ax\) 的解是 \(x(t)=e^{at}x(0)\)。矩阵也一样：\(\mathbf w\) 不变、\(\mathbf R(0)=\mathbf I\) 时\[\mathbf R(t)=e^{\hat{\mathbf w}t}=\mathbf I+\hat{\mathbf w}t+\frac{(\hat{\mathbf w}t)^2}{2!}+\frac{(\hat{\mathbf w}t)^3}{3!}+\cdots\]这就是<b>指数映射</b> \(\exp:so(3)\to SO(3)\)。画面是平面版本：从 \((1,0)\) 出发，每多加一项，就接上一段比前一段再转 90° 的箭头，最后收敛到圆上转角为 \(\theta\) 的点。`,
        bodyS: '想画一个圆弧，但只会画直线：先朝切线方向走一大步，走过头了；转 90° 补一小步，又多了一点；再转 90° 补更小的一步……<br>补的步子越来越短，最后正好落在圆上。项数越多，落点越准。拖动"加到第几项"看它收敛。',
        one: $`\(\mathbf R=e^{\hat{\mathbf w}}\)：绕 \(\mathbf w/\|\mathbf w\|\) 转 \(\|\mathbf w\|\) 弧度。`, next: '无穷多项没法手算，有没有现成的公式？',
        hard: $`为什么 \(e^{\hat{\mathbf w}}\) 一定是旋转？反对称意味着 \((e^{\hat{\mathbf w}})^{\top}=e^{\hat{\mathbf w}^{\top}}=e^{-\hat{\mathbf w}}\)，而 \(e^{-\hat{\mathbf w}}\) 正是 \(e^{\hat{\mathbf w}}\) 的逆，所以 \(\mathbf R^{\top}\mathbf R=\mathbf I\)。又 \(\det e^{\hat{\mathbf w}}=e^{\mathrm{tr}\,\hat{\mathbf w}}=e^0=1\)，所以在 \(SO(3)\) 里。`,
        mis: $`\(e^{\hat{\mathbf a}}e^{\hat{\mathbf b}}=e^{\hat{\mathbf a}+\hat{\mathbf b}}\)——只有两根转轴平行时才对。旋转不能交换顺序，加法却能，所以一般不成立。`,
        scene: '2d', view: { x: [-2.6, 2.6], y: [-2, 2.3] },
        knobs: [{ k: 'N', label: '加到第几项', min: 0, max: 10, step: 1, val: 4 }, { k: 'th', label: $`\(\theta=\|\mathbf w\|\)`, min: .3, max: 3.1, step: .1, val: 2 }],
        draw(g, s) { const th = s.th, N = Math.round(s.N); g.grid(1); g.circle(0, 0, 1, { c: 'line', w: 2 }); g.arc(0, 0, .3, 0, th, { c: 'gold', wedge: true, label: 'θ' }); const goal = [Math.cos(th), Math.sin(th)]; g.arrow(0, 0, ...goal, { c: 'green', w: 3 }); g.dot(...goal, { r: 8, fill: 'none', ring: 'green', w: 3 }); let p = [1, 0], a = 1; g.arrow(0, 0, 1, 0, { c: 'gray', w: 3 }); const cs = ['red', 'blue', 'orange', 'purple']; g.clip(() => { for (let k = 1; k <= N; k++) { a *= th / k; const q = add(p, scale([Math.cos(k * PI / 2), Math.sin(k * PI / 2)], a)); g.arrow(...p, ...q, { c: cs[(k - 1) % 4], w: 3.5 }); p = q; } g.dot(...p, { r: 6, c: 'red' }); }); s.e = norm(sub(p, goal)); g.text(1, 0, '起点', { c: 'mut', dy: 16, dx: 16, fs: 13 }); },
        info: s => s.e == null ? '' : `前 ${Math.round(s.N) + 1} 项之和离真正的旋转：<b class="${s.e < .01 ? 'ok' : 'no'}">${fmt(s.e, 4)}</b>`
      },
      {
        sec: 'B 李代数', title: 'Rodrigues 公式：三项就够',
        q: '指数级数有没有简短的写法？',
        body: $`记 \(\theta=\|\mathbf w\|\)，单位轴 \(\mathbf k=\mathbf w/\theta\)。因为 \(\hat{\mathbf k}^3=-\hat{\mathbf k}\)，无穷级数合并成三项：\[e^{\hat{\mathbf w}}=\mathbf I+\sin\theta\,\hat{\mathbf k}+(1-\cos\theta)\,\hat{\mathbf k}^2\]也常写成 \(\mathbf I+\frac{\hat{\mathbf w}}{\|\mathbf w\|}\sin\|\mathbf w\|+\frac{\hat{\mathbf w}^2}{\|\mathbf w\|^2}(1-\cos\|\mathbf w\|)\)。<br>画面：向量 \(\mathbf u\) 拆成<b>沿轴</b>（金）和<b>垂直轴</b>（蓝）两部分。沿轴的不动，垂直的在圆上转 \(\theta\)。`,
        bodyS: '伞柄是转轴，伞骨的尖端是要转的点。转伞时，尖端<b>沿伞柄的高度不变</b>，只是在水平圆圈上走一段弧。<br>所以只要算好"离柄多远"和"转了多少度"，就能一步写出新位置，不用加无穷多项。',
        one: $`\(\mathbf R=\mathbf I+\sin\theta\,\hat{\mathbf k}+(1-\cos\theta)\hat{\mathbf k}^2\)。`, next: '反过来：给你一个旋转矩阵，怎么找回轴和角？',
        hard: $`先证 \(\hat{\mathbf k}^2=\mathbf k\mathbf k^{\top}-\mathbf I\)（用 \(\mathbf k\times(\mathbf k\times\mathbf u)=\mathbf k(\mathbf k^{\top}\mathbf u)-\mathbf u\)）。再乘一次 \(\hat{\mathbf k}\)，由 \(\hat{\mathbf k}\mathbf k=\mathbf 0\) 得 \(\hat{\mathbf k}^3=-\hat{\mathbf k}\)。于是\[\begin{aligned}e^{\theta\hat{\mathbf k}}&=\mathbf I+\Big(\theta-\tfrac{\theta^3}{3!}+\cdots\Big)\hat{\mathbf k}\\&\quad+\Big(\tfrac{\theta^2}{2!}-\tfrac{\theta^4}{4!}+\cdots\Big)\hat{\mathbf k}^2\end{aligned}\]两个括号正好是 \(\sin\theta\) 和 \(1-\cos\theta\)。`,
        ex: { q: $`\(\mathbf w=\tfrac{\pi}{2}(0,0,1)\)，求 \(e^{\hat{\mathbf w}}\)。`, s: [$`\(\theta=\tfrac\pi2,\ \sin\theta=1,\ 1-\cos\theta=1\)`, $`\(\hat{\mathbf k}=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&0\end{bmatrix}\)，\(\hat{\mathbf k}^2=\begin{bmatrix}-1&0&0\\0&-1&0\\0&0&0\end{bmatrix}\)`, $`三项相加：\(\mathbf I+\hat{\mathbf k}+\hat{\mathbf k}^2\)`], a: $`\(\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix}\)，绕 z 转 90°` },
        scene: '3d', cam: { target: [0, 0, .6], r: 4.6, th: -.7, ph: .42 },
        knobs: [{ k: 'th', label: $`\(\theta\)`, min: 0, max: 360, step: 1, val: 110, fmt: v => v + '°' }],
        build(w, s) { w.ground({ size: 4, step: .5 }); s.k = unit([.25, 0, 1]); s.u = [1.25, .2, .9]; w.arrow([0, 0, 0], scale(s.k, 2), { c: 'red', r: .028 }); w.label('k', '轴 \\(\\mathbf k\\)', scale(s.k, 2.08), 'red'); s.par = scale(s.k, dot(s.k, s.u)); s.per = sub(s.u, s.par); const e = cross(s.k, s.per); w.line(range(49, i => add(s.par, add(scale(s.per, Math.cos(i / 24 * PI)), e, Math.sin(i / 24 * PI)))), { c: 'gray', r: .007 }); w.arrow([0, 0, 0], s.par, { c: 'gold', r: .03 }); w.arrow([0, 0, 0], s.u, { c: 'gray', r: .022 }); w.label('u', '\\(\\mathbf u\\)', add(s.u, [0, 0, .06]), 'dim'); s.r = w.arrow([0, 0, 0], s.u, { c: 'green', r: .03 }); s.q = w.arrow(s.par, s.u, { c: 'blue', r: .02 }); s.q0 = w.line([s.par, s.u], { c: 'blue', dash: true }); s.lr = w.label('r', '\\(e^{\\hat{\\mathbf w}}\\mathbf u\\)', s.u, 'green'); w.label('p', '沿轴的部分，不动', scale(s.par, .55), 'gold'); },
        tick(w, s, t) { const a = rad(s.th) * seg(t, .3, 2), v = mul(axisAngle(s.k, a), s.u); s.r.set([0, 0, 0], v); s.q.set(s.par, v); s.lr.at(add(v, [0, 0, .06])); s.R = axisAngle(s.k, rad(s.th)); },
        info: s => s.R ? $`\(e^{\hat{\mathbf w}}=` + LA.tex(s.R) + $`\)` : ''
      },
      {
        sec: 'B 李代数', title: '对数映射：从矩阵找回轴和角',
        why: ['上一步从 3 个数到矩阵；这一步从矩阵回到 3 个数。', '比较两个姿态差多少，就看 log 的长度。', '日常：看到指针的位置，反推它转了多少度｜工程里：评价 SLAM 时，旋转误差就是 log(R 估计ᵀ R 真实) 的长度'],
        g: { q: $`每个旋转矩阵对应的 \(\mathbf w\) 是唯一的吗？`, o: ['唯一，一个姿态只对应一个 w', '不唯一，转 θ 和转 θ − 360° 到同一个位置', '恰好两个，w 和 −w 给出同一个旋转矩阵'], a: 1, why: $`绕同一根轴多转整圈，矩阵不变，所以有无穷多个 \(\mathbf w\)。通常取 \(\theta\in[0,\pi]\) 的那一个。` },
        q: '给定一个旋转矩阵，它绕哪根轴转了多少度？',
        body: $`对 Rodrigues 公式两边求<b>迹</b>（对角线之和）：\(\mathrm{tr}(\mathbf R)=1+2\cos\theta\)。再看反对称部分 \(\mathbf R-\mathbf R^{\top}=2\sin\theta\,\hat{\mathbf k}\)：\[\theta=\arccos\frac{\mathrm{tr}(\mathbf R)-1}{2},\quad \mathbf w=\frac{\theta}{2\sin\theta}\begin{bmatrix}r_{32}-r_{23}\\r_{13}-r_{31}\\r_{21}-r_{12}\end{bmatrix}\]这叫<b>对数映射</b> \(\log:SO(3)\to so(3)\)。\(\theta=0\) 时 \(\mathbf w=\mathbf 0\)；\(\theta=\pi\) 时分母为 0，要另外从 \(\mathbf R+\mathbf I=2\mathbf k\mathbf k^{\top}\) 读轴。拖到 180° 以上，看轴翻到对面。`,
        bodyS: '钟表指针从 12 点走到 9 点，可以说"顺时针 270°"，也可以说"逆时针 90°"。指针停的位置一样。<br>对数映射总是报<b>较短的那条路</b>。画面里转过 180° 之后，黄色箭头会突然翻个身，因为反着转更近了。',
        one: $`\(\theta=\arccos\frac{\mathrm{tr}\mathbf R-1}2\)，轴从 \(\mathbf R-\mathbf R^{\top}\) 里读。`, next: '旋转说清楚了。加上平移，怎么连着做好几次运动？',
        ex: { q: $`求 \(\mathbf R=\begin{bmatrix}0&0&1\\1&0&0\\0&1&0\end{bmatrix}\) 的对数 \(\mathbf w\)。`, s: [$`迹 = 0：\(\theta=\arccos(-\tfrac12)=\tfrac{2\pi}3\approx2.094\)`, $`\((r_{32}-r_{23},\,r_{13}-r_{31},\,r_{21}-r_{12})=(1,1,1)\)`, $`\(2\sin\tfrac{2\pi}3=\sqrt3\)，所以 \(\mathbf w=\tfrac{2\pi}{3\sqrt3}(1,1,1)\)`], a: $`\(\mathbf w\approx1.209\,(1,1,1)\)，绕体对角线转 120°` },
        scene: '3d', cam: { target: [0, 0, .1], r: 4.8, th: -.8, ph: .4 },
        knobs: [{ k: 'th', label: '实际转角', min: 0, max: 360, step: 1, val: 100, fmt: v => v + '°' }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -1.2 }); w.frame(I(4), 1.2, { op: .3, r: .014 }); s.f = w.frame(I(4), 1.05); s.k = unit([.5, .2, 1]); w.line([scale(s.k, -1.7), scale(s.k, 1.7)], { c: 'gray', dash: true }); s.w = w.arrow([0, 0, 0], [0, 0, 1], { c: 'yellow', r: .035 }); s.l = w.label('w', '\\(\\mathbf w=\\log\\mathbf R\\)', [0, 0, 0], 'gold'); },
        tick(w, s) { const R = axisAngle(s.k, rad(s.th)), v = logSO3(R); s.f.set(Z(R)); s.v = v; const a = norm(v) > .02 ? scale(v, 1.6 / PI) : [0, 0, .001]; s.w.set([0, 0, 0], a); s.l.at(add(scale(a, 1.1), [0, 0, .05])); s.tr = LA.trace(R); s.w.show(!s.locked); s.l.show(!s.locked); },
        info: s => s.v ? `迹 = ${fmt(s.tr)}　→　log 给出的角度 <b>${fmt(LA.deg(norm(s.v)), 0)}°</b>${s.th > 180 ? '（反向转更近）' : ''}<br>w = (${s.v.map(x => fmt(x)).join(', ')})` : ''
      },
      {
        sec: 'C 完整运动', title: 'SE(3)：运动连着做、倒着做',
        q: '相机从位置 1 到 2，再从 2 到 3，总运动怎么写？',
        body: $`用齐次坐标把 \(g=(\mathbf R,\mathbf T)\) 写成 4×4 矩阵，记 \(g_{ij}\) 为"从坐标系 \(j\) 变到坐标系 \(i\)"：\[g=\begin{bmatrix}\mathbf R&\mathbf T\\\mathbf 0^{\top}&1\end{bmatrix},\quad g^{-1}=\begin{bmatrix}\mathbf R^{\top}&-\mathbf R^{\top}\mathbf T\\\mathbf 0^{\top}&1\end{bmatrix}\]\[g_{31}=g_{32}\,g_{21},\qquad g_{12}=g_{21}^{-1}\]<b>相邻的下标要相同</b>（2 和 2 相消），相消不了就说明乘错了。画面：同一个点依次换到三台相机的坐标里，数字现算。`,
        bodyS: '三个城市之间的车票：1→2 和 2→3 两张票接起来，就是 1→3。接票时，<b>前一张的终点必须是后一张的起点</b>。<br>回程票 2→1 不能只把每个数字取负号，要把"转弯"也倒着来。画面里跟着箭头看点的读数怎么换。',
        one: $`\(g_{31}=g_{32}g_{21}\)；逆是 \((\mathbf R^{\top},-\mathbf R^{\top}\mathbf T)\)。`, next: '那 SE(3) 里的运动，有没有"速度"和"指数映射"？',
        ex: { q: $`\(\mathbf R_{21}=\mathbf I,\ \mathbf T_{21}=(0,2,0)\)；\(\mathbf R_{32}=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix},\ \mathbf T_{32}=(1,0,0)\)。求 \(g_{31}\)。`, s: [$`\(\mathbf R_{31}=\mathbf R_{32}\mathbf R_{21}=\mathbf R_{32}\)`, $`\(\mathbf T_{31}=\mathbf R_{32}\mathbf T_{21}+\mathbf T_{32}=(-2,0,0)+(1,0,0)\)`], a: $`\(\mathbf R_{31}=\mathbf R_{32},\ \mathbf T_{31}=(-1,0,0)\)` },
        scene: '3d', cam: { target: [.3, 1.2, .6], r: 7, th: -1.25, ph: .6 },
        build(w, s) { w.ground({ size: 7, step: .5 }); s.T = [L.look([-1.6, -.4, .7], [-.6, 3, .7]), L.look([.4, -.7, .9], [.3, 3, .7]), L.look([2.3, .1, .7], [.6, 3, .7])]; const cs = ['blue', 'orange', 'purple']; s.T.forEach((T, i) => w.camera3(T, { d: .5, w: .66, h: .5, c: cs[i], label: '相机 ' + (i + 1) })); s.X = [.4, 2.8, .8]; w.sphere(s.X, .09, { c: 'pink' }); w.label('X', '\\(\\mathbf X\\)', add(s.X, [0, 0, .1]), 'dark'); s.rays = s.T.map((T, i) => w.line([LA.t(T), s.X], { c: cs[i], r: .01 })); const C = s.T.map(T => add(LA.t(T), [0, 0, -.35])); s.a = w.arrow(C[0], C[1], { c: 'teal', r: .02 }); s.b = w.arrow(C[1], C[2], { c: 'teal', r: .02 }); s.c = w.arrow(add(C[0], [0, -.4, -.2]), add(C[2], [0, -.4, -.2]), { c: 'red', r: .02 }); w.label('a', '\\(g_{21}\\)', scale(add(C[0], C[1]), .5), 'dim'); w.label('b', '\\(g_{32}\\)', scale(add(C[1], C[2]), .5), 'dim'); s.lc = w.label('c', '\\(g_{31}=g_{32}g_{21}\\)', add(scale(add(C[0], C[2]), .5), [0, -.4, -.2]), 'red'); s.lc.at(add(scale(add(C[0], C[2]), .5), [0, -.7, -.35])); },
        tick(w, s, t) { const u = t % 7; s.k = u < 1.6 ? 0 : u < 3.2 ? 1 : 2; s.rays.forEach((r, i) => r.op(i === s.k ? 1 : .2)); s.c.show(u > 4.2); s.lc.show(u > 4.2); },
        info: s => s.T ? s.T.map((T, i) => `相机 ${i + 1} 里：(${pt(invT(T), s.X).map(x => fmt(x)).join(', ')})`).map((x, i) => i === s.k ? '<b>' + x + '</b>' : x).join('<br>') : ''
      },
      {
        sec: 'C 完整运动', title: 'twist：把转和走合成 6 个数',
        why: ['上一步：运动是 4×4 矩阵，有 12 个数，却只有 6 个自由度。', 'twist 就是这 6 个数，优化相机位姿时直接改它。', '日常：拧螺丝，一边转一边往里走｜这门课里：第 12 章的直接法，每次迭代解出来的就是一个 twist'],
        q: 'SE(3) 也有自己的"速度"吗？',
        body: $`对 \(g(t)\) 求导，\(\dot g\,g^{-1}\) 总有下面的形状，叫 <b>twist</b>，全体记作 \(se(3)\)：\[\hat{\boldsymbol\xi}=\begin{bmatrix}\hat{\mathbf w}&\mathbf v\\\mathbf 0^{\top}&0\end{bmatrix},\quad \boldsymbol\xi=\begin{bmatrix}\mathbf v\\\mathbf w\end{bmatrix}\in\mathbb R^6\]\(\mathbf v\) 管平移速度，\(\mathbf w\) 管转动。指数映射仍然成立：\[e^{\hat{\boldsymbol\xi}}=\begin{bmatrix}e^{\hat{\mathbf w}}&\dfrac{(\mathbf I-e^{\hat{\mathbf w}})\hat{\mathbf w}\mathbf v+\mathbf w\mathbf w^{\top}\mathbf v}{\|\mathbf w\|^2}\\\mathbf 0^{\top}&1\end{bmatrix}\]\(\mathbf w=\mathbf 0\) 时就是纯平移 \(\mathbf T=\mathbf v\)。一般情况走的是<b>螺旋线</b>。`,
        bodyS: '开车时方向盘固定打一个角度、油门固定，车会走出一段圆弧。再让整辆车匀速上升，就成了<b>螺旋楼梯</b>。<br>只要 6 个数不变（怎么转、怎么走），整条轨迹就定了。调旋钮，看轨迹从直线变成圆弧，再变成螺旋。',
        one: $`6 个数 \(\boldsymbol\xi=(\mathbf v,\mathbf w)\)，指数之后就是一个刚体运动。`, next: '相机带着速度飞，静止的点在它眼里怎么动？',
        mis: '平移部分 T 就是 v——只有不转时才对。边转边走，走出来的是弧线，终点和 v 不一样。',
        hard: $`乘方可以逐项算：\(\hat{\boldsymbol\xi}^k=\begin{bmatrix}\hat{\mathbf w}^k&\hat{\mathbf w}^{k-1}\mathbf v\\\mathbf 0&0\end{bmatrix}\)。代入指数级数，右上角是\[\mathbf T=\Big(\mathbf I+\tfrac{\hat{\mathbf w}}{2!}+\tfrac{\hat{\mathbf w}^2}{3!}+\cdots\Big)\mathbf v\]令 \(\theta=\|\mathbf w\|\)，像 Rodrigues 那样合并得到\[\mathbf T=\Big(\mathbf I+\tfrac{1-\cos\theta}{\theta^2}\hat{\mathbf w}+\tfrac{\theta-\sin\theta}{\theta^3}\hat{\mathbf w}^2\Big)\mathbf v\]它和正文里的写法是同一个结果。`,
        ex: { q: $`\(\mathbf v=(\tfrac\pi2,0,0),\ \mathbf w=(0,0,\tfrac\pi2)\)，求 \(e^{\hat{\boldsymbol\xi}}\) 的平移部分。`, s: [$`\(\hat{\mathbf w}\mathbf v=\mathbf w\times\mathbf v=(0,\tfrac{\pi^2}4,0)\)，\(\mathbf w^{\top}\mathbf v=0\)`, $`\(\mathbf I-e^{\hat{\mathbf w}}=\begin{bmatrix}1&1&0\\-1&1&0\\0&0&0\end{bmatrix}\)，乘上去得 \(\tfrac{\pi^2}4(1,1,0)\)`, $`除以 \(\|\mathbf w\|^2=\tfrac{\pi^2}4\)`], a: $`\(\mathbf T=(1,1,0)\)：走了半径为 1 的四分之一圆，终点不是 \((\tfrac\pi2,0,0)\)` },
        scene: '3d', cam: { target: [.3, .8, .8], r: 6.4, th: -1, ph: .45 },
        knobs: [{ k: 'wz', label: $`转动 \(w_z\)`, min: 0, max: 6, step: .1, val: 4.5 }, { k: 'vx', label: $`前进 \(v_x\)`, min: 0, max: 5, step: .1, val: 3.5 }, { k: 'vz', label: $`上升 \(v_z\)`, min: 0, max: 2, step: .1, val: 1.2 }],
        build(w, s) { w.ground({ size: 6, step: .5 }); w.frame(I(4), .7, { op: .35, label: '起点' }); s.f = w.frame(I(4), .7); s.tr = w.line([[0, 0, 0], [0, 0, .01]], { c: 'gold', r: .02 }); s.b = w.box([0, 0, 0], [.5, .3, .16], { c: 'blue', op: .8 }); },
        tick(w, s, t) { const k = clamp((t % 6) / 4, 0, 1), xi = u => expSE3([s.vx * u, 0, s.vz * u], [0, 0, s.wz * u]), T = xi(Math.max(k, .001)); s.T = xi(1); s.f.set(T); s.b.setT(T); s.tr.set(range(41, i => LA.t(xi(i / 40 * Math.max(k, .01))))); },
        info: s => s.T ? `v = (${fmt(s.vx, 1)}, 0, ${fmt(s.vz, 1)})，走 1 秒后<br>实际位移 T = <b>(${LA.t(s.T).map(x => fmt(x)).join(', ')})</b>` : ''
      },
      {
        sec: 'C 完整运动', title: '静止的点，在运动的相机眼里',
        q: '相机一边飞一边转，墙上的点在相机坐标里以多快的速度移动？',
        g: { q: '相机匀速<b>前进</b>（沿自己的 z 轴）。在相机坐标系里，前方静止的点会？', o: ['静止不动，因为点本身没动', '朝相机迎面而来（z 变小）', '顺着前进方向退远（z 变大）'], a: 1, why: '相机往前走，等于世界朝它走来。两种运动正好相反，这也是符号最容易错的地方。' },
        body: $`点的相机坐标 \(\mathbf X(t)=g(t)\mathbf X_0\)。求导并代入 \(\mathbf X_0=g^{-1}(t)\mathbf X(t)\)：\[\dot{\mathbf X}(t)=\underbrace{\dot g\,g^{-1}}_{\hat{\mathbf V}}\mathbf X(t)\ \Rightarrow\ \boxed{\dot{\mathbf X}=\hat{\mathbf w}\,\mathbf X+\mathbf v}\]\(\mathbf v,\mathbf w\) 描述的是"世界相对相机"的运动。相机前进 1 m/s，对应 \(\mathbf v=(0,0,-1)\)。切换三种运动，箭头是每个点的速度。注意：平移时所有点速度相同；转动时，越远的点速度越大。`,
        bodyS: '坐在火车上看窗外：火车往右开，树都往左跑；火车不动、你转头，整片风景绕着你转。<br>前者每棵树在"真实空间"里退得一样快；后者越远的树扫过的弧越长。箭头画的就是每个点在相机眼里的速度。',
        one: $`\(\dot{\mathbf X}=\hat{\mathbf w}\mathbf X+\mathbf v\)，方向和相机自己的运动相反。`, next: '把这一章的所有对象摆在一起看一遍。',
        hard: $`<b>换一个坐标系看同一个速度</b>（伴随变换）。设 \(\mathbf Y=g_{xy}\mathbf X\)，则 \(\dot{\mathbf Y}=g_{xy}\dot{\mathbf X}=g_{xy}\hat{\mathbf V}\mathbf X=g_{xy}\hat{\mathbf V}g_{xy}^{-1}\mathbf Y\)。所以在 y 坐标系里的速度矩阵是\[\hat{\mathbf V}_y=g_{xy}\,\hat{\mathbf V}\,g_{xy}^{-1}\]这个映射记作 \(\mathrm{ad}_{g_{xy}}:se(3)\to se(3)\)，叫 \(se(3)\) 上的<b>伴随映射</b>。`,
        ex: { q: $`\(\mathbf w=(0,0,1),\ \mathbf v=(1,0,0)\)，点 \(\mathbf X=(2,1,5)\)。求 \(\dot{\mathbf X}\)。`, s: [$`\(\mathbf w\times\mathbf X=(0\cdot5-1\cdot1,\ 1\cdot2-0\cdot5,\ 0)=(-1,2,0)\)`, $`加上 \(\mathbf v\)：\((0,2,0)\)`], a: $`\(\dot{\mathbf X}=(0,2,0)\)` },
        scene: '3d', cam: { target: [0, 1.9, .9], r: 6.2, th: -.6, ph: .42 },
        knobs: [{ type: 'chips', k: 'm', label: '相机在', opts: [['f', '前进'], ['r', '右移'], ['y', '向右转头']], val: 'f' }],
        build(w, s) { if (w.S.W < 760) { const c = { target: [0, 1.9, .9], r: 6.2, th: -.6, ph: .42 }; w.view(Object.assign({}, c, { r: c.r * 1.3 }), true); } w.ground({ size: 7, step: .5 }); s.T = L.look([0, 0, 1], [0, 4, 1]); w.camera3(s.T, { d: .6, w: .8, h: .6, axes: true, label: '相机（自己觉得自己没动）' }); s.X = L.cloud(26, 9, [0, 0, 3], [1.4, .8, 1.3]); s.pc = w.points(s.X.map(p => pt(s.T, p)), { r: .05, c: 'pink' }); s.ar = s.X.map(() => w.arrow([0, 0, 0], [.1, 0, 0], { c: 'blue', r: .014 })); s.own = w.arrow([0, 0, 0], [0, .1, 0], { c: 'green', r: .035 }); s.lo = w.label('o', '相机真实的运动', [0, 0, 0], 'green'); },
        tick(w, s, t) { const k = .55 * ((t % 3) / 3), V = { f: [[0, 0, -1], [0, 0, 0]], r: [[-1, 0, 0], [0, 0, 0]], y: [[0, 0, 0], [0, -.4, 0]] }[s.m], [v, om] = V; s.V = V; s.X.forEach((p, i) => { const q = pt(expSE3(scale(v, k), scale(om, k)), p), d = add(cross(om, q), v), a = pt(s.T, q); s.q = s.q || []; s.q[i] = a; s.ar[i].set(a, add(a, scale(mul(LA.R(s.T), d), .4))); }); s.pc.set(s.q); const o = s.m === 'f' ? [[0, 0, -.15], [0, 0, -.95]] : s.m === 'r' ? [[.2, .35, 0], [1.1, .35, 0]] : [[-.1, -.45, .55], [.65, -.45, .3]]; if (s.m === 'f') { s.own.set(pt(s.T, [0, .45, 0]), pt(s.T, [0, .45, .95])); } else s.own.set(pt(s.T, o[0]), pt(s.T, o[1])); s.lo.at(s.m === 'f' ? pt(s.T, [0, .5, 1]) : pt(s.T, add(o[1], [0, -.05, 0]))); s.own.show(!s.locked); s.lo.show(!s.locked); s.ar.forEach(a => a.show(!s.locked)); },
        info: s => s.V ? `v = (${s.V[0].join(', ')})，w = (${s.V[1].join(', ')})<br>点 (0, 0, 3) 的速度 = (${add(cross(s.V[1], [0, 0, 3]), s.V[0]).map(x => fmt(x, 1)).join(', ')})` : ''
      },
      {
        sec: 'D 对照', title: '一张图：群和代数，指数和对数',
        q: '弯曲的旋转集合，为什么能用直直的 3 个数来代表？',
        body: $`旋转集合是"弯"的（两个旋转相加不是旋转），李代数是它在单位元处的<b>切空间</b>，是"直"的，可以随便加减。画面用平面旋转演示：竖线是代数，圆是群，指数映射把竖线<b>卷</b>到圆上。<table><tr><th></th><th>旋转</th><th>刚体运动</th></tr><tr><td>群</td><td>\(SO(3)\)，3×3</td><td>\(SE(3)\)，4×4</td></tr><tr><td>代数</td><td>\(\hat{\mathbf w}\in so(3)\)，3 个数</td><td>\(\hat{\boldsymbol\xi}\in se(3)\)，6 个数</td></tr><tr><td>速度</td><td>\(\dot{\mathbf R}=\hat{\mathbf w}\mathbf R\)</td><td>\(\dot g=\hat{\mathbf V}g\)</td></tr><tr><td>exp / log</td><td>Rodrigues / 求迹</td><td>螺旋线 / 先 log R 再解 v</td></tr></table>`,
        bodyS: '地球是圆的，但你家小区的地图是平的，在附近走走完全够用。<br>李代数就是贴在"单位旋转"那一点上的<b>平面地图</b>：在地图上随便加减，再用指数映射贴回球面。走太远（超过 180°）会绕回来，同一个地方对应地图上的好几个点。',
        one: '李代数 = 群在单位元处的切空间；exp 卷上去，log 展开来。', next: '记旋转还有两种常见写法：欧拉角和四元数。它们各有什么脾气？',
        note: '也可以用三个欧拉角或四元数代表旋转。欧拉角有万向锁；四元数用 4 个数加一条单位长度约束。这门课推导和优化时用 3 个数的李代数。',
        scene: '2d', view: { x: [-2.6, 3.4], y: [-3.4, 3.4] },
        knobs: [{ k: 'w', label: '代数里的数 w', min: -3.4, max: 3.4, step: .05, val: 1.6 }],
        draw(g, s, t) { const k = seg(t, .4, 1.8), w = s.w; g.circle(0, 0, 1, { c: 'blue', w: 4 }); g.line(1, -3.3, 1, 3.3, { c: 'orange', w: 4 }); [-PI, PI].forEach(v => { g.dot(1, v, { r: 4, c: 'gray' }); g.text(1, v, v > 0 ? 'π' : '−π', { c: 'mut', dx: 18 }); }); const n = 30; range(n, i => { const u = w * (i + 1) / n * k; if (i % 5 === 4) g.line(1, u, Math.cos(u), Math.sin(u), { c: 'line', w: 1.2 }); }); g.line(1, 0, 1, w * k, { c: 'red', w: 6 }); g.arc(0, 0, 1, 0, w * k, { c: 'red', w: 6 }); g.dot(1, 0, { r: 6, label: '单位元', dx: -34, dy: 0 }); g.dot(1, w * k, { r: 8, c: 'orange', label: 'w', dx: 20, dy: 0 }); g.dot(Math.cos(w * k), Math.sin(w * k), { r: 8, c: 'blue' }); g.arrow(0, 0, Math.cos(w * k), Math.sin(w * k), { c: 'blue', w: 2.5 }); g.text(-1.55, -1.35, '群 SO(2)：弯的', { c: 'blue', bold: 1 }); g.text(1.15, -2.5, '代数 so(2)：直的', { c: 'orange', bold: 1, align: 'left' }); g.text(2.2, w * k / 2, 'exp 卷过去\nlog 展开来', { c: 'mut', bold: 1, fs: 13 }); },
        info: s => $`\(\exp\begin{bmatrix}0&${fmt(-s.w)}\\${fmt(s.w)}&0\end{bmatrix}=`.replace(/−/g, '-') + LA.tex(LA.rot2(s.w)) + $`\)${Math.abs(s.w) > PI ? '　<span class="no">超过 π，圆上的位置重复了</span>' : ''}`
      },
      {
        sec: 'E 补充', title: '补充：用三个角记姿态，会遇到什么',
        q: '旋转只有 3 个自由度。直接用 3 个角来记，会出什么问题？',
        why: ['无人机、手机和机器人的日志里，姿态常用欧拉角或四元数给出，要能读也要能换算。', '知道欧拉角在哪里失灵，写优化和插值时就不会选错表示。', '日常：在南极点上，"往东走一米"没有意义｜工业现场：机械臂控制器遇到某些手腕姿态会减速或报错，根源类似'],
        g: { q: '用"偏航、俯仰、横滚"三个角记姿态。俯仰转到 90° 时，会发生什么？', o: ['数值变大，但三个方向照样能转', '有两个角转的是同一根轴，少了一个方向', '旋转矩阵不再正交，需要重新归一化'], a: 1, why: '俯仰 90° 时横滚轴被抬到竖直方向，和偏航轴重合。改偏航和改横滚效果相同（差个符号），另一个方向没有角能负责。旋转矩阵本身完全正常。' },
        body: $`<b>欧拉角</b>把旋转拆成三次绕轴转动：\(\mathbf R=\mathbf R_z(\psi)\mathbf R_y(\theta)\mathbf R_x(\phi)\)。角速度和角的变化率差一个 3×3 矩阵，它的行列式是 \(\cos\theta\)：\(\theta=\pm90^\circ\) 时不可逆，叫<b>万向节锁</b>。<br><b>单位四元数</b> \(q=(\cos\tfrac\alpha2,\ \mathbf n\sin\tfrac\alpha2)\)：绕单位轴 \(\mathbf n\) 转 \(\alpha\)。旋转一个点是 \(q\,p\,q^{*}\)，连续旋转是四元数相乘。4 个数加 1 条约束 \(\|q\|=1\)，没有奇异位置；代价是 \(q\) 和 \(-q\) 表示同一个旋转。`,
        bodyS: '三个圆环一个套一个，每个环管一种转动。把中间的环立到 90°，里外两个环就<b>转到了同一个平面</b>：三个旋钮只剩两种效果。<br>四元数换个记法：直接记"绕哪根轴、转多少"，任何姿态都记得下。',
        hard: $`\[\boldsymbol\omega=\underbrace{[\,\mathbf e_z,\ \ \mathbf R_z\mathbf e_y,\ \ \mathbf R_z\mathbf R_y\mathbf e_x\,]}_{\mathbf B}\begin{bmatrix}\dot\psi\\\dot\theta\\\dot\phi\end{bmatrix}\]\(\mathbf B\) 的三列就是画面里三根轴。\(\theta=90^\circ\) 时第三列等于 \(-\mathbf e_z\)，与第一列共线，\(\mathrm{rank}\,\mathbf B=2\)。接近 90° 时，要绕缺失方向转动，需要的角速率按 \(1/\cos\theta\) 放大。`,
        mis: '以为万向节锁是旋转本身的毛病。出问题的只是"用三个角当坐标"这种记法；换成旋转矩阵或四元数，同一个姿态一切正常。',
        one: '三个欧拉角在俯仰 ±90° 处丢一个方向，四元数没有这种点。', next: '相机怎么动已经会写了。相机怎么把三维点变成照片？下一章：透视投影。',
        scene: '3d', cam: { target: [0, 0, .2], r: 5.2, th: -1.0, ph: .4 },
        knobs: [{ k: 'y', label: '偏航 ψ', min: -90, max: 90, step: 1, val: 30, fmt: v => v + '°' }, { k: 'p', label: '俯仰 θ', min: -90, max: 90, step: 1, val: 20, fmt: v => v + '°' }, { k: 'r', label: '横滚 φ', min: -90, max: 90, step: 1, val: 0, fmt: v => v + '°' }],
        build(w, s) { w.ground({ size: 5, step: .5, z: -1.1 }); const G = w.group(), h = L.house([0, 0, -.35], .55); h.E.forEach(([i, j]) => w.cyl(h.P[i], h.P[j], .016, { c: 'ink', in: G })); s.G = G; s.A = [['blue', '偏航轴'], ['green', '俯仰轴'], ['orange', '横滚轴']].map(([c, n], i) => ({ a: w.arrow(ZERO3, [1, 0, 0], { c, r: .024 }), l: w.label('e' + i, n, ZERO3, c === 'orange' ? 'gold' : c), len: [1.55, 1.3, 1.75][i] })); },
        tick(w, s) { const p = s.locked ? 20 : s.p, Z = rotz(rad(s.y)), Y = mul(Z, roty(rad(p))), R = mul(Y, rotx(rad(s.r))); s.G.set(rt(R, ZERO3)); const ax = [[0, 0, 1], mul(Z, [0, 1, 0]), mul(Y, [1, 0, 0])]; s.A.forEach((o, i) => { const e = scale(ax[i], o.len); o.a.set(ZERO3, e); o.l.at(add(e, [0, 0, i === 2 && Math.abs(p) > 80 ? -.14 : .14])); }); s.R = R; s.B = tr(ax); s.sv = LA.svd(s.B).S; },
        info: s => { if (!s.sv || s.locked) return ''; const w = logSO3(s.R), a = norm(w), n = a > 1e-9 ? scale(w, 1 / a) : [0, 0, 1], q = [Math.cos(a / 2), ...scale(n, Math.sin(a / 2))], m = s.sv[2]; return `三根轴拼成的矩阵，最小奇异值 <b class="${m < .05 ? 'no' : 'ok'}">${fmt(m, 3)}</b>${m < 1e-6 ? '：三根轴只张成一个平面' : ''}<br>同一个姿态的四元数 (${q.map(v => fmt(v, 2)).join(', ')})，长度 ${fmt(norm(q), 3)}`; }
      }
    ],
    quiz: [
      { q: $`\(\mathbf X_c=\mathbf R\mathbf X_w+\mathbf T\) 里，\(\mathbf T\) 的几何含义是？`, o: ['相机中心在世界坐标系里的位置', '世界原点在相机坐标里的位置', '相机移动的速度', '相机到场景的距离'], a: 1, e: $`令 \(\mathbf X_w=\mathbf 0\)，得 \(\mathbf X_c=\mathbf T\)。相机中心是 \(-\mathbf R^{\top}\mathbf T\)。` },
      { q: $`\(\mathbf w\neq\mathbf 0\) 时，\(\hat{\mathbf w}\) 的秩是？`, o: ['3', '1', '0', '2'], a: 3, e: $`\(\hat{\mathbf w}\mathbf w=\mathbf w\times\mathbf w=\mathbf 0\)，核是 1 维，所以秩是 2。任何 3×3 反对称矩阵的行列式都是 0。` },
      { q: $`旋转矩阵 \(\mathbf R\) 的迹是 −1，转角是？`, o: ['180°', '0°', '90°', '120°'], a: 0, e: $`\(\cos\theta=\frac{-1-1}2=-1\Rightarrow\theta=180^\circ\)。这时 \(\sin\theta=0\)，轴要从 \(\mathbf R+\mathbf I\) 里读。` },
      { q: $`关于 \(\dot{\mathbf R}=\hat{\mathbf w}\mathbf R\)，正确的是？`, o: ['只在 R 是单位矩阵时成立', 'ŵ 可以是任意的 3×3 实数矩阵', '它由 R Rᵀ = I 求导得到', '只有角速度 w 保持恒定时才成立'], a: 2, e: $`对 \(\mathbf R\mathbf R^{\top}=\mathbf I\) 求导，得到 \(\dot{\mathbf R}\mathbf R^{\top}\) 反对称。\(\mathbf w\) 可以随时间变；只有它恒定时，解才是简单的 \(e^{\hat{\mathbf w}t}\)。` },
      { q: 'twist 有几个自由度？SE(3) 的 4×4 矩阵有多少个不固定的元素？', o: ['3；9', '6；12', '6；16', '12；12'], a: 1, e: 'R 的 9 个加 T 的 3 个是 12 个数，但 R 有 6 条约束，所以自由度是 6，正好等于 twist 的维数。' },
      { q: $`相机只绕自己的 y 轴转动，不平移。相机坐标里两个静止点，一个深度 2 m，一个深度 20 m，方向相同。它们的三维速度？`, o: ['一样大，和深度没有关系', '近的快 10 倍', '远的快 10 倍', '都为零，因为没有平移'], a: 2, e: $`\(\dot{\mathbf X}=\mathbf w\times\mathbf X\) 和 \(\mathbf X\) 的长度成正比。但它们在照片上移动得一样快，所以纯旋转看不出深度（第 9 章）。` }
    ],
    drills: [
      { en: $`\(\mathbf w=\pi\,(0,\,0.6,\,0.8)\). Compute \(e^{\hat{\mathbf w}}\).`, q: $`\(\mathbf w=\pi\,(0,\,0.6,\,0.8)\)。求 \(e^{\hat{\mathbf w}}\)。`, s: [$`\(\|(0,0.6,0.8)\|=1\)，所以 \(\theta=\pi,\ \mathbf k=(0,0.6,0.8)\)`, $`\(\sin\pi=0,\ 1-\cos\pi=2\)：\(\mathbf R=\mathbf I+2\hat{\mathbf k}^2=\mathbf I+2(\mathbf k\mathbf k^{\top}-\mathbf I)=2\mathbf k\mathbf k^{\top}-\mathbf I\)`, $`\(\mathbf k\mathbf k^{\top}=\begin{bmatrix}0&0&0\\0&0.36&0.48\\0&0.48&0.64\end{bmatrix}\)`], a: $`\(\begin{bmatrix}-1&0&0\\0&-0.28&0.96\\0&0.96&0.28\end{bmatrix}\)，迹 = −1，符合 θ = π` },
      { en: $`Show that \(\mathbf R\hat{\mathbf w}\mathbf R^{\top}=\widehat{\mathbf R\mathbf w}\) for all \(\mathbf R\in SO(3)\) and \(\mathbf w\in\mathbb R^3\).`, q: $`证明：对任意 \(\mathbf R\in SO(3)\)、\(\mathbf w\in\mathbb R^3\)，\(\mathbf R\hat{\mathbf w}\mathbf R^{\top}=\widehat{\mathbf R\mathbf w}\)。`, s: [$`对任意 \(\mathbf u\) 计算左边：\(\mathbf R\hat{\mathbf w}\mathbf R^{\top}\mathbf u=\mathbf R(\mathbf w\times\mathbf R^{\top}\mathbf u)\)`, $`旋转保持叉积：\(\mathbf R(\mathbf a\times\mathbf b)=(\mathbf R\mathbf a)\times(\mathbf R\mathbf b)\)`, $`所以等于 \((\mathbf R\mathbf w)\times(\mathbf R\mathbf R^{\top}\mathbf u)=(\mathbf R\mathbf w)\times\mathbf u=\widehat{\mathbf R\mathbf w}\,\mathbf u\)`], a: $`对所有 \(\mathbf u\) 成立，两个矩阵相等。第 7 章把 \(E=\hat{\mathbf T}\mathbf R\) 改写成 \(\mathbf R\,\widehat{\mathbf R^{\top}\mathbf T}\) 时会用到` },
      { en: $`\(g=(\mathbf R,\mathbf T)\), \(\mathbf R=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix},\ \mathbf T=(1,2,3)\). State \(g^{-1}\), and transform the camera coordinates \((0,0,2)\) back to world coordinates.`, q: $`\(g=(\mathbf R,\mathbf T)\)，\(\mathbf R=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix},\ \mathbf T=(1,2,3)\)。写出 \(g^{-1}\)，并把相机坐标 \((0,0,2)\) 换回世界坐标。`, s: [$`\(\mathbf R^{\top}=\begin{bmatrix}0&1&0\\-1&0&0\\0&0&1\end{bmatrix}\)，\(-\mathbf R^{\top}\mathbf T=(-2,1,-3)\)`, $`\(\mathbf X_w=\mathbf R^{\top}(0,0,2)^{\top}+(-2,1,-3)=(0,0,2)+(-2,1,-3)\)`], a: $`\(g^{-1}=(\mathbf R^{\top},(-2,1,-3))\)，\(\mathbf X_w=(-2,1,-1)\)` },
      { en: $`\(\mathbf w=(0,0,\pi),\ \mathbf v=(\pi,0,2)\). Compute \(e^{\hat{\boldsymbol\xi}}\).`, q: $`\(\mathbf w=(0,0,\pi),\ \mathbf v=(\pi,0,2)\)。求 \(e^{\hat{\boldsymbol\xi}}\)。`, s: [$`旋转：绕 z 转 180°，\(e^{\hat{\mathbf w}}=\mathrm{diag}(-1,-1,1)\)`, $`\(\hat{\mathbf w}\mathbf v=(0,\pi^2,0)\)，\((\mathbf I-e^{\hat{\mathbf w}})\hat{\mathbf w}\mathbf v=(0,2\pi^2,0)\)`, $`\(\mathbf w\mathbf w^{\top}\mathbf v=(0,0,2\pi^2)\)，相加除以 \(\pi^2\)`], a: $`\(\mathbf R=\mathrm{diag}(-1,-1,1),\ \mathbf T=(0,2,2)\)` }
    ],
    summary: [
      { t: '刚体运动', d: '世界 → 相机；相机中心要倒过来算', f: '\\mathbf X_c=\\mathbf R\\mathbf X_w+\\mathbf T,\\ \\mathbf C=-\\mathbf R^{\\top}\\mathbf T' },
      { t: '帽子矩阵', d: '叉乘写成矩阵；反对称，秩 2', f: '\\hat{\\mathbf w}\\mathbf u=\\mathbf w\\times\\mathbf u' },
      { t: '旋转的导数', d: '由正交条件求导得到', f: '\\dot{\\mathbf R}=\\hat{\\mathbf w}\\mathbf R' },
      { t: 'Rodrigues', d: '指数映射的有限写法；反过来用迹', f: 'e^{\\hat{\\mathbf w}}=\\mathbf I+\\sin\\theta\\,\\hat{\\mathbf k}+(1-\\cos\\theta)\\hat{\\mathbf k}^2' },
      { t: 'twist', d: '6 个数代表一个刚体速度', f: '\\hat{\\boldsymbol\\xi}=\\begin{bmatrix}\\hat{\\mathbf w}&\\mathbf v\\\\\\mathbf 0&0\\end{bmatrix}\\in se(3)' },
      { t: '点的速度', d: '相机坐标里静止点的速度', f: '\\dot{\\mathbf X}=\\hat{\\mathbf w}\\mathbf X+\\mathbf v' }
    ],
    read: [
      { b: 'm', s: '第 2 章 2.2–2.5 节', t: '刚体运动、指数坐标和坐标变换，本课记号基本沿用这里。' }
    ]
  });
  function lerp3(A, B, k) { return A.map((r, i) => lerp(r, B[i], k)); }
})();
