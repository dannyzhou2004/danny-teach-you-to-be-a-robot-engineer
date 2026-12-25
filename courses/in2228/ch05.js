/* IN2228 第 5 章：相机标定（DLT、拆 K/R/T、重投影误差、棋盘平面法、畸变与联合优化） */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, det, dot, cross, unit, fmt, seg, clamp, range, lerp, rad, rotx, roty, rotz, rt, pt, invT, inv, I, svd, T: tr } = LA, PI = Math.PI;
  const K0 = [[800, 0, 320], [0, 800, 240], [0, 0, 1]];
  const pix = (P, X) => { const h = mul(P, [...X, 1]); return [h[0] / h[2], h[1] / h[2]]; };
  /* DLT：已知 X（3D）与 u（像素），解 3×4 投影矩阵，按第三行前 3 个数长度为 1 定尺度 */
  const rows = (X, u) => X.flatMap((p, i) => { const h = [...p, 1], [a, b] = u[i]; return [[...h, 0, 0, 0, 0, ...h.map(x => -a * x)], [0, 0, 0, 0, ...h, ...h.map(x => -b * x)]]; });
  const dlt = (X, u) => { const N = L.nrmT(u), v = u.map(p => L.dh(mul(N, L.h(p)))), S = svd(rows(X, v)), m = S.V.map(r => r[11]); let P = mul(inv(N), [m.slice(0, 4), m.slice(4, 8), m.slice(8, 12)]); const k = norm(P[2].slice(0, 3)) || 1; P = scale(P, (det(P.map(r => r.slice(0, 3))) < 0 ? -1 : 1) / k); return { P, S: S.S }; };
  /* 由 Π=K[R T] 拆出 K、R、T（从第三行往上逐行正交化） */
  const split = P => { const B = P.map(r => r.slice(0, 3)), r3 = B[2], k23 = dot(B[1], r3), b2 = sub(B[1], scale(r3, k23)), k22 = norm(b2), r2 = scale(b2, 1 / k22), k13 = dot(B[0], r3), k12 = dot(B[0], r2), b1 = sub(sub(B[0], scale(r3, k13)), scale(r2, k12)), k11 = norm(b1), r1 = scale(b1, 1 / k11), K = [[k11, k12, k13], [0, k22, k23], [0, 0, 1]], R = [r1, r2, r3]; return { K, R, T: mul(inv(K) || I(3), P.map(r => r[3])) }; };
  /* 标定架：两块互相垂直的点阵板（角对着相机） */
  const RIG = [0, 1].flatMap(f => range(4, i => range(4, j => f ? [.35 + i * .35, 0, .3 + j * .4] : [0, .35 + i * .35, .3 + j * .4])).flat());
  const CAM = L.look([3.3, 3.1, 1.6], [.45, .45, .85]), P0 = mul(K0, invT(CAM).slice(0, 3));

  RCI.chapter(5, {
    title: '相机标定', en: 'Camera Calibration',
    intro: { need: '第 4 章的 Π = K[R T]；第 2 章的齐次最小二乘（取 V 的最后一列）。', goals: ['说清标定要求出哪些数，各需要多少个已知点', '为一对"三维点 ↔ 像素"写出 DLT 的两行方程', '把投影矩阵拆成 K、R、T，手算一个例子', '解释重投影误差，以及为什么线性解之后还要非线性优化', '说出棋盘平面法里每张照片给出哪两个约束'] },
    steps: [
      {
        sec: 'A 为什么', title: '同一个像素，换个镜头就是另一个方向',
        q: '照片上第 520 列的那个点，到底在相机的正前方还是右侧多少度？',
        why: ['像素只是格子编号，不带角度，后面的几何全都要角度。', '标定求出 K，就能把任何像素换成一条空间里的光线。', '日常：手机的 0.5× 和 3× 镜头，画面边缘代表的角度差很多｜工业现场：视觉测量前必须先标定，否则毫米数全是错的'],
        g: { q: '两台相机照片都是 640 像素宽，焦距分别是 400 和 800（像素）。哪台看到的范围更宽？', o: ['焦距 800 的', '一样宽，像素数相同', '焦距 400 的'], a: 2, why: $`半视角的正切 = 320 ÷ 焦距。焦距越短，同样的像素宽度对应的角度越大，这就是"广角"。` },
        body: $`像素 \(u\) 对应的光线与光轴夹角 \(\theta\) 满足\[\tan\theta=\frac{u-o_x}{f}\]\(f\) 以像素为单位。不知道 \(f\) 和主点 \((o_x,o_y)\)，像素就换不成角度，也就谈不上三维。整张照片的<b>视角</b>是 \(2\arctan\frac{W}{2f}\)。<br><b>标定</b> = 求内参 \(\mathbf K\)（5 个数）和畸变系数；顺便也会得到拍照时的外参 \((\mathbf R,\mathbf T)\)。`,
        bodyS: '两把尺子的刻度间隔不一样，只说"第 52 格"没人知道有多长。<br>像素就是格子，<b>焦距</b>就是格子和角度之间的换算率。拖动焦距：扇形张开或收拢，同一个红色格子指向的方向跟着变。标定就是给相机<b>贴上刻度</b>。',
        one: '标定 = 求出把像素换成光线方向的那几个数。', next: '怎么测出这些数？总不能拆开镜头量。',
        ex: { q: '照片宽 640 像素，焦距 800 像素。水平视角是多少？第 520 列离光轴多少度（主点 320）？', s: [$`视角：\(2\arctan(320/800)=2\times21.8^\circ=43.6^\circ\)`, $`第 520 列：\(\arctan(200/800)=14.0^\circ\)`], a: '视角 43.6°；第 520 列在光轴右侧 14.0°' },
        scene: '2d', view: { x: [-3.2, 3.2], y: [-.6, 4.6] },
        knobs: [{ k: 'f', label: '焦距（像素）', min: 250, max: 1200, step: 10, val: 500, fmt: v => v }, { k: 'u', label: '像素列 u', min: 0, max: 640, step: 5, val: 520, fmt: v => v }],
        draw(g, s) { const k = 1 / 400, f = s.f * k, a = Math.atan(320 / s.f), th = Math.atan((s.u - 320) / s.f), R = 4.3; s.a = a; s.th = th; g.path([[0, 0], ...range(31, i => { const b = -a + 2 * a * i / 30; return [R * Math.sin(b), R * Math.cos(b)]; })], { fill: 'blue', fa: .13, c: null, close: true }); [-1, 1].forEach(q => g.line(0, 0, q * R * Math.sin(a), R * Math.cos(a), { c: 'blue', w: 2 })); g.line(0, 0, 0, R, { c: 'gray', dash: true, w: 1.5 }); g.line(-.8, f, .8, f, { c: 'ink', w: 5 }); range(17, i => g.line(-.8 + i * .1, f, -.8 + i * .1, f + .07, { c: 'ink', w: 1 })); const x = (s.u - 320) * k; if (!s.locked) { g.line(0, 0, R * Math.sin(th), R * Math.cos(th), { c: 'red', w: 3 }); g.arc(0, 0, .55, PI / 2, PI / 2 - th, { c: 'gold', wedge: true, label: 'θ' }); } g.dot(x, f, { r: 6, c: 'red' }); g.text(.95, f, '640 像素宽的感光片', { align: 'left', fs: 13, c: 'mut' }); g.dot(0, 0, { r: 6, label: '光心', dy: 16 }); g.text(0, R, '光轴', { c: 'mut', dy: -10, fs: 13 }); },
        info: s => s.a == null ? '' : `水平视角 <b>${fmt(2 * LA.deg(s.a), 1)}°</b>　第 ${s.u} 列与光轴夹角 <b>${fmt(LA.deg(s.th), 1)}°</b>`
      },
      {
        sec: 'A 为什么', title: '拍一个尺寸已知的东西',
        q: '不拆镜头，怎么从照片里反推镜头参数？',
        body: $`准备一个<b>标定物</b>：上面每个标记点的三维坐标 \(\mathbf X_i\) 都事先量好，把它自己当作世界坐标系。拍一张照片，读出每个标记点的像素 \(\mathbf x'_i\)。于是有许多对已知的"输入 → 输出"：\[\lambda_i\,\mathbf x'_i=\Pi\,\mathbf X_i,\qquad i=1,\dots,n\]\(\Pi\) 是未知的 3×4 矩阵。前几章是"已知相机求像"，现在反过来：<b>已知点和像，求相机</b>。先解出 \(\Pi\)，再从里面拆出 \(\mathbf K,\mathbf R,\mathbf T\)。`,
        bodyS: '想知道一台陌生的秤准不准，就放几个<b>重量已知的砝码</b>上去，看它读多少。<br>标定架就是砝码：每个黑点的真实位置都量过；照片就是读数。把"真实"和"读数"一对照，秤（相机）的脾气就摸清了。',
        one: '用已知的三维点和它们的像素，反求投影矩阵。', next: '一对点能给几条方程？总共要几个点？',
        scene: '3d', cam: { target: [1.5, 1.4, .8], r: 6.6, th: -.35, ph: .42 },
        build(w, s) { if (w.S.W < 760) { const c = { target: [1.5, 1.4, .8], r: 6.6, th: -.35, ph: .42 }; w.view(Object.assign({}, c, { r: c.r * 1.3 }), true); } w.ground({ size: 8, step: .5 }); w.poly([[0, 0, 0], [0, 1.7, 0], [0, 1.7, 1.8], [0, 0, 1.8]], { c: 'white', op: .55 }); w.poly([[0, 0, 0], [1.7, 0, 0], [1.7, 0, 1.8], [0, 0, 1.8]], { c: 'white', op: .55 }); w.points(RIG, { r: .045, c: 'pink' }); w.frame(I(4), .5, { label: '世界坐标系' }); w.camera3(CAM, { d: .9, w: .9, h: .68, label: '待标定的相机' }); s.x = RIG.map(p => L.on(CAM, L.proj(CAM, p), .9)); s.im = w.points([s.x[0]], { r: .016, c: 'red', max: RIG.length }); s.ray = w.line([RIG[0], s.x[0]], { c: 'yellow', r: .008 }); w.label('r', '标定架：点的位置已量好', [.6, .6, 1.95], 'dark'); },
        tick(w, s, t) { const n = clamp(Math.floor((t % 9) * 5) + 1, 1, RIG.length), k = n - 1; s.im.set(s.x.slice(0, n)); s.ray.set([RIG[k], LA.t(CAM)]); s.k = k; },
        info: s => { if (s.k == null) return ''; const p = RIG[s.k], u = pix(P0, p); return `第 ${s.k + 1} 个点：X = (${p.map(x => fmt(x)).join(', ')})　→　像素 <b>(${fmt(u[0], 1)}, ${fmt(u[1], 1)})</b>`; }
      },
      {
        sec: 'B 线性解', title: 'DLT：每个点给两行方程',
        why: ['上一步：λx′ = ΠX，但每个点都带一个未知深度 λ。', '消掉 λ 之后方程对 Π 是线性的，可以一次解出来。', '日常：两个已知读数就能定下一条直线的斜率和截距｜考试：写出 DLT 的两行、数出最少几个点，是标准题'],
        g: { q: 'Π 有 11 个自由度，每个点给 2 条方程。至少要几个点？', o: ['6 个', '4 个', '11 个'], a: 0, why: '11 ÷ 2 = 5.5，向上取整是 6。实际会用几十个点来压低噪声。' },
        q: '未知的深度怎么消？要多少个点？',
        body: $`用第 4 章的消去法 \(\hat{\mathbf x}'\Pi\mathbf X=\mathbf 0\)，或者直接把 \(u=\frac{\boldsymbol\pi_1^{\top}\mathbf X}{\boldsymbol\pi_3^{\top}\mathbf X}\) 两边乘分母：\[\begin{bmatrix}\mathbf X^{\top}&\mathbf 0^{\top}&-u\,\mathbf X^{\top}\\\mathbf 0^{\top}&\mathbf X^{\top}&-v\,\mathbf X^{\top}\end{bmatrix}\begin{bmatrix}\boldsymbol\pi_1\\\boldsymbol\pi_2\\\boldsymbol\pi_3\end{bmatrix}=\mathbf 0\]这叫<b>直接线性变换</b>（DLT）。把 \(n\) 个点叠起来得到 \(\mathbf M\boldsymbol\pi=\mathbf 0\)，\(\mathbf M\) 是 \(2n\times12\)。\(n\ge6\) 时秩能达到 11，核正好 1 维，就是答案。画面里每个点添两行，颜色是真实数值。`,
        bodyS: '一张 12 个空格的问卷，但整份答案同时放大几倍也算对，所以真正要定的是 11 个数。<br>每认识一个标记点，就多得<b>两条线索</b>（左右位置一条，上下位置一条）。5 个点有 10 条，差一条；6 个点有 12 条，够了。',
        one: $`每点两行；\(n\ge6\) 个点解 \(\mathbf M\boldsymbol\pi=\mathbf 0\)。`, next: '真实像素有误差，这个方程组还有精确解吗？',
        ex: { q: $`\(\mathbf X=(1,2,3)\)，像素 (520, 440)。写出它的两行。`, s: [$`\(\mathbf X\) 的齐次写法 (1, 2, 3, 1)`, $`第 1 行：\((1,2,3,1,\ 0,0,0,0,\ -520,-1040,-1560,-520)\)`, $`第 2 行：\((0,0,0,0,\ 1,2,3,1,\ -440,-880,-1320,-440)\)`], a: '两行 12 列，未知数是 Π 的 12 个元素（按行排）' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'n', label: '点的个数 n', min: 1, max: 8, step: 1, val: 3 }],
        init(s) { const id = [0, 5, 10, 18, 23, 29, 3, 26]; s.X = id.map(i => RIG[i]); s.u = s.X.map(p => pix(P0, p)); s.N = L.nrmT(s.u); s.M = rows(s.X, s.u.map(p => L.dh(mul(s.N, L.h(p))))); },
        draw(g, s) { const n = Math.round(s.n), M = s.M.slice(0, 2 * n), rh = .36, top = 6.9; g.heat(M, { x: [.7, 7.9], y: [top - rh * 2 * n, top], cm: 'div', lo: -1.8, hi: 1.8 }); range(17, i => i <= 2 * n && g.line(.7, top - rh * i, 7.9, top - rh * i, { c: 'line', w: i % 2 ? .5 : 2 })); range(4, i => g.line(.7 + 2.4 * i, top, .7 + 2.4 * i, top - rh * 2 * n, { c: 'ink', w: 1.5 })); ['π₁ 的 4 个数', 'π₂ 的 4 个数', 'π₃ 的 4 个数'].forEach((x, i) => g.text(1.9 + 2.4 * i, top, x, { bold: 1, dy: -13, fs: 13 })); range(n, i => g.text(.6, top - rh * (2 * i + 1), '点' + (i + 1), { align: 'right', fs: 12, c: 'mut' })); s.r = LA.rank(M, 1e-7); g.text(8.95, top - .8, '方程\n' + 2 * n, { bold: 1, fs: 20 }); g.text(8.95, top - 2.3, '秩\n' + s.r, { bold: 1, fs: 20, c: s.r >= 11 ? 'green' : 'red' }); g.text(8.95, top - 3.8, '需要\n11', { bold: 1, fs: 20, c: 'mut' }); },
        info: s => `\\(\\mathbf M\\) 是 ${2 * Math.round(s.n)} × 12，秩 ${s.r}　${s.r >= 11 ? '<span class="ok">核是 1 维：Π 唯一（差一个倍数）</span>' : `<span class="no">核有 ${12 - s.r} 维：Π 还不唯一</span>`}`
      },
      {
        sec: 'B 线性解', title: '有噪声时：取最小奇异值那一列',
        q: '点检测有零点几像素的误差，方程组没有精确解，怎么办？',
        body: $`改成求 \[\min_{\|\boldsymbol\pi\|=1}\|\mathbf M\boldsymbol\pi\|^2\]答案是第 2 章的老朋友：\(\mathbf M\) 的 SVD 里 \(\mathbf V\) 的最后一列，再排成 3×4。<br>两个坑：<ul><li><b>点不能全在一个平面上</b>。共面时秩只有 8，核有 4 维，\(\Pi\) 定不下来。切到"共面"看结果乱掉。</li><li>像素数值几百、三维坐标只有几，先把像素<b>归一化</b>（平移到中心、缩放到 1 左右）再解，数值才稳（第 8 章细讲）。</li></ul>红叉是测到的像素，蓝点是用估出的 \(\Pi\) 重新投影的位置。`,
        bodyS: '几十个证人各说各的，谁都有点记不准。不强求人人满意，找一个<b>让总矛盾最小</b>的说法。<br>但如果所有证人都站在同一面墙后面，他们只看到同一个侧面，说得再一致，也拼不出另一面的样子。这就是"点全共面"的麻烦。',
        one: 'SVD 取最后一列；标定点不能全在同一平面。', next: 'Π 有了，怎么从里面拆出焦距和相机位置？',
        scene: '2d', view: { x: [-20, 660], y: [-500, 40] },
        knobs: [{ k: 'sg', label: '像素噪声', min: 0, max: 3, step: .1, val: .5, unit: ' 像素' }, { type: 'chips', k: 'm', label: '标定点', opts: [['n', '两块板'], ['c', '只用一块板（共面）']], val: 'n' }],
        init(s) { s.fit = () => { const key = s.sg + s.m; if (s.key === key) return; s.key = key; const r = LA.rng(7), X = s.m === 'n' ? RIG : RIG.slice(0, 16), U = X.map(p => pix(P0, p)), u = U.map(p => [p[0] + s.sg * r.n(), p[1] + s.sg * r.n()]); s.X = X; s.u = u; const d = dlt(X, u); s.P = d.P; s.S = d.S; s.k = split(d.P); s.v = X.map(p => pix(d.P, p)); s.bad = !s.v.flat().every(isFinite); if (s.bad) s.v = s.v.map((p, i) => [320 + 90 * r.n(), 240 + 90 * r.n()]); s.rms = Math.sqrt(LA.mean(u.map((p, i) => (p[0] - s.v[i][0]) ** 2 + (p[1] - s.v[i][1]) ** 2))); }; },
        draw(g, s) { s.fit(); g.rect(0, -480, 640, 480, { fill: 'panel', c: 'ink', w: 2, r: 4 }); s.u.forEach((p, i) => { g.dot(s.v[i][0], -s.v[i][1], { r: 5, c: 'blue' }); g.cross(p[0], -p[1], { c: 'red', r: 5, w: 2.5 }); }); g.text(10, -462, '✕ 测到的像素　● 重新投影', { align: 'left', bg: false, bold: 1, fs: 13 }); },
        info: s => { if (!s.k) return ''; const K = s.k.K, bad = s.m === 'c'; return `估出：f = <b class="${bad ? 'no' : 'ok'}">${bad ? '不确定' : fmt(K[0][0], 0) + ' / ' + fmt(K[1][1], 0)}</b>，主点 ${bad ? '不确定' : `(${fmt(K[0][2], 0)}, ${fmt(K[1][2], 0)})`}　真实：800，(320, 240)<br>重投影误差（均方根）${bad ? '无意义' : fmt(s.rms) + ' 像素'}　最小的几个奇异值：${s.S.slice(8).map(x => fmt(x, 3)).join(', ')}${bad ? '<br><span class="no">4 个奇异值为 0：核有 4 维，随便取一个解，投影就乱了</span>' : ''}`; }
      },
      {
        sec: 'B 线性解', title: '拆开 Π：从第三行往上剥',
        why: ['上一步拿到 3×4 矩阵，但焦距、朝向、位置混在一起。', 'K 是上三角、R 是旋转，这两个形状保证拆法唯一。', '日常：知道总价和每样东西的特征，能把账单拆开｜工程里：拆出 K 可以反复用；(R, T) 只属于那一张照片'],
        q: 'K 和 R 乘在一起了，怎么分开？',
        body: $`前 3 列 \(\mathbf B=\mathbf K\mathbf R\)，上三角 × 旋转。这叫 <b>RQ 分解</b>（"上三角 × 正交"，字母顺序和 QR 分解相反），要求 \(\mathbf K\) 的对角线为正时唯一。手算从下往上剥，记 \(\mathbf b_i\) 为 \(\mathbf B\) 的第 \(i\) 行：<ul><li>先整体缩放，让 \(\|\mathbf b_3\|=1\)（因为 \(\mathbf K\) 右下角是 1）→ \(\mathbf r_3=\mathbf b_3\)</li><li>\(o_y=\mathbf b_2^{\top}\mathbf r_3\)，剩下的 \(\mathbf b_2-o_y\mathbf r_3\)：长度是 \(f_y\)，方向是 \(\mathbf r_2\)</li><li>\(o_x=\mathbf b_1^{\top}\mathbf r_3\)，倾斜 \(=\mathbf b_1^{\top}\mathbf r_2\)，剩下的长度是 \(f_x\)，方向是 \(\mathbf r_1\)</li><li>\(\mathbf T=\mathbf K^{-1}\boldsymbol\pi_4\)（第 4 列）</li></ul>画面用例题的数字走一遍。`,
        bodyS: '三层夹心饼：最底一层是纯奶油（就是相机朝前的方向），第二层是"奶油 + 巧克力"，第三层是三样混合。<br>从底下往上吃：先认出奶油的味道，再从第二层里减掉奶油，剩下的就是巧克力；第三层同样减两次。',
        one: '第三行就是 r₃；往上逐行减去已知方向，剩下的长度就是焦距。', next: '线性解的误差是按"方程残差"算的，这和照片上看到的误差是一回事吗？',
        ex: { q: $`\(\Pi=\begin{bmatrix}800&320&0&640\\0&240&-800&3680\\0&1&0&2\end{bmatrix}\)，求 \(\mathbf K,\mathbf R,\mathbf T\)。`, s: [$`\(\mathbf b_3=(0,1,0)\)，长度已经是 1，\(\mathbf r_3=(0,1,0)\)`, $`\(o_y=240\)；\(\mathbf b_2-240\mathbf r_3=(0,0,-800)\) ⇒ \(f_y=800,\ \mathbf r_2=(0,0,-1)\)`, $`\(o_x=320\)，倾斜 \(=0\)；剩 \((800,0,0)\) ⇒ \(f_x=800,\ \mathbf r_1=(1,0,0)\)`, $`\(\mathbf T\)：\(t_3=2\)，\(t_2=(3680-240\cdot2)/800=4\)，\(t_1=(640-320\cdot2)/800=0\)`], a: $`\(f=800\)，主点 (320, 240)，\(\mathbf T=(0,4,2)\)，正是第 4 章例题里的相机` },
        mis: '直接把第 4 列当成 T——第 4 列是 K T，必须先乘 K⁻¹。',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        draw(g, s, t) { const u = t % 14, k = u < 2 ? 0 : u < 4.5 ? 1 : u < 7.5 ? 2 : u < 10.5 ? 3 : 4, P = [[800, 320, 0, 640], [0, 240, -800, 3680], [0, 1, 0, 2]]; g.text(.3, 7.3, 'Π（已缩放，第三行前三个数长度为 1）', { align: 'left', bold: 1 }); g.table(.3, 6.95, P, { cw: 1.35, rh: .62, fs: 16, hl: (i, j) => k === 1 && i === 2 && j < 3 ? 'blue' : k === 2 && i === 1 && j < 3 ? 'green' : k === 3 && i === 0 && j < 3 ? 'red' : k === 4 && j === 3 ? 'gold' : null }); const E = [['① r₃ = b₃ = (0, 1, 0)', 'blue'], ['② o_y = b₂·r₃ = 240\n　 余下 (0, 0, −800)：f_y = 800，r₂ = (0, 0, −1)', 'green'], ['③ o_x = b₁·r₃ = 320，倾斜 b₁·r₂ = 0\n　 余下 (800, 0, 0)：f_x = 800，r₁ = (1, 0, 0)', 'red'], ['④ T = K⁻¹(640, 3680, 2) = (0, 4, 2)', 'gold']]; let y = 4.3; E.forEach(([x, c], i) => { if (g.narrow) { if (i === k - 1) g.text(.35, 1.5, x, { align: 'left', c, bold: 1, fs: 13 }); return; } const h = i === 1 || i === 2 ? .8 : .5; g.text(.35, y - h / 2, x, { align: 'left', c, bold: 1, fs: 15, a: k > i ? 1 : 0 }); y -= h + .28; }); const on = [k > 2, k > 2, k > 2, 0, k > 1, k > 1, 0, 0, 1], kv = [800, 0, 320, 0, 800, 240, 0, 0, 1]; g.text(8.1, 7.3, 'K', { bold: 1, fs: 17 }); g.table(6.5, 6.95, [0, 1, 2].map(i => [0, 1, 2].map(j => i > j || on[3 * i + j] ? kv[3 * i + j] : '?')), { cw: 1.05, rh: .62, fs: 15 }); g.text(8.1, 4.55, 'R', { bold: 1, fs: 17 }); const RR = [[1, 0, 0], [0, 0, -1], [0, 1, 0]]; g.table(6.5, 4.25, RR.map((r, i) => r.map(v => k > 2 - i ? v : '?')), { cw: 1.05, rh: .62, fs: 15, hl: i => k > 2 - i ? ['red', 'green', 'blue'][i] : null }); }
      },
      {
        sec: 'C 精细化', title: '重投影误差：在照片上量差了几个像素',
        q: '怎样公平地评价一组相机参数好不好？',
        body: $`DLT 最小化的是"方程左边离 0 多远"，叫<b>代数误差</b>，没有直接的几何意义。更合理的是<b>重投影误差</b>：用当前参数把已知三维点重新投影，看和测到的像素差多远：\[E(\mathbf K,\mathbf R,\mathbf T)=\sum_{i=1}^{n}\big\|\mathbf x'_i-\pi(\mathbf K,\mathbf R,\mathbf T,\mathbf X_i)\big\|^2\]\(\pi(\cdot)\) 表示"投影并除以深度"。它对参数是<b>非线性</b>的，没有一步到位的公式：用 DLT 的结果当初值，再迭代下降（第 11 章）。常报告的数是均方根（RMS），单位是像素。拖动焦距猜测，让红线都缩短。`,
        bodyS: '照着地图画一幅新地图，好不好，看每个城市<b>画偏了几毫米</b>，而不是看某个公式的余数。<br>红线段就是每个点画偏的距离。焦距猜大了，点往外散；猜小了，往里缩。右边的曲线记录总误差，谷底就是最好的焦距。',
        one: '重投影误差 = 照片上的像素差，是真正该最小化的量。', next: '带着两块垂直的精密板到处跑太麻烦，能不能只用一张打印的棋盘？',
        ex: { q: '三个点的误差向量是 (3, 4)、(0, 0)、(−4, 3) 像素。平方和与 RMS 各是多少？', s: ['长度平方：25、0、25，和 = 50', $`\(\mathrm{RMS}=\sqrt{50/3}\)`], a: '平方和 50，RMS ≈ 4.08 像素' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'f', label: '猜的焦距', min: 600, max: 1000, step: 5, val: 690, fmt: v => v }],
        init(s) { const r = LA.rng(3), g0 = invT(CAM); s.Xc = RIG.map(p => pt(g0, p)); s.m = s.Xc.map(p => [800 * p[0] / p[2] + 320 + .7 * r.n(), 800 * p[1] / p[2] + 240 + .7 * r.n()]); s.E = f => Math.sqrt(LA.mean(s.Xc.map((p, i) => (f * p[0] / p[2] + 320 - s.m[i][0]) ** 2 + (f * p[1] / p[2] + 240 - s.m[i][1]) ** 2))); },
        draw(g, s) { const q = p => [.1 + p[0] / 640 * 6.2, 6.2 - p[1] / 480 * 4.65]; g.rect(.1, 1.55, 6.2, 4.65, { fill: 'panel', c: 'ink', w: 2, r: 4 }); s.Xc.forEach((p, i) => { const v = [s.f * p[0] / p[2] + 320, s.f * p[1] / p[2] + 240]; g.line(...q(s.m[i]), ...q(v), { c: 'red', w: 3 }); g.dot(...q(v), { r: 4.5, c: 'blue' }); g.cross(...q(s.m[i]), { c: 'ink', r: 4, w: 2 }); }); g.text(3.2, 1.25, '✕ 测量　● 用当前焦距投影', { fs: 13, c: 'mut' }); const b = g.panel(.65, .2, 1, .8, { title: 'RMS（像素）随焦距变化', x: [570, 1030], y: [-3, 48], pad: { l: 26, b: 22 } }); b.axes({ at: [590, 0], xt: [600, 800, 1000], yt: [10, 20, 30, 40] }); b.clip(() => b.plot(s.E, 600, 1000, { c: 'blue', w: 3 })); b.dot(s.f, s.E(s.f), { r: 7, c: 'red' }); s.e = s.E(s.f); },
        info: s => s.e == null ? '' : `RMS 重投影误差 = <b class="${s.e < 1.5 ? 'ok' : 'no'}">${fmt(s.e)}</b> 像素　（测量噪声约 1 像素，误差降不到 0）`
      },
      {
        sec: 'C 精细化', title: '棋盘平面法：只用一块平板',
        why: ['上一步的线性解要求点不共面，精密立体标定架很贵。', '打印一张棋盘贴在平板上，换几个角度拍就够。', '日常：看一枚硬币，正着、斜着各看一眼，就能猜到自己离它多远｜工程里：机器人和手机厂的标定软件大多是这种做法'],
        g: { q: '一张棋盘照片给 K 两个约束，K 有 5 个未知数。不加任何假设时至少拍几张（姿态各不相同）？', o: ['1 张', '3 张', '5 张'], a: 1, why: '2 × 3 = 6 ≥ 5。若假定倾斜为 0，只剩 4 个未知数，2 张就够。平行移动棋盘拍出来的不算新姿态。' },
        q: '棋盘上的点全共面，DLT 会失败，怎么还能标定？',
        body: $`把世界坐标系放在棋盘上，所有点 \(Z=0\)，\(\mathbf R\) 的第 3 列用不上：\[\lambda\mathbf x'=\mathbf K[\mathbf r_1\ \mathbf r_2\ \mathbf T]\begin{bmatrix}X\\Y\\1\end{bmatrix}=\mathbf H\begin{bmatrix}X\\Y\\1\end{bmatrix}\]3×3 的 \(\mathbf H=[\mathbf h_1\ \mathbf h_2\ \mathbf h_3]\) 每张照片单独解（差一个倍数）。因为 \(\mathbf r_1,\mathbf r_2\) 垂直且等长，每张给出两个约束：\[\mathbf h_1^{\top}\mathbf Q\,\mathbf h_2=0,\quad \mathbf h_1^{\top}\mathbf Q\,\mathbf h_1=\mathbf h_2^{\top}\mathbf Q\,\mathbf h_2,\quad \mathbf Q=\mathbf K^{-\top}\mathbf K^{-1}\]对 \(\mathbf Q\) 是线性的，凑够方程解出 \(\mathbf Q\)，再还原 \(\mathbf K\)。`,
        bodyS: '一张方格纸，你知道它的格子<b>一定是正方形</b>。照片里它却歪成了梯形。歪成什么样，既取决于纸怎么摆，也取决于镜头。<br>每换一个角度拍一张，"横竖必须垂直、边长必须相等"就多给两条线索。三张不同角度，镜头参数就藏不住了。',
        one: $`每张棋盘照片：\(\mathbf r_1\perp\mathbf r_2\) 且等长，给 \(\mathbf K\) 两个约束。`, next: '线性方法都没管畸变，也没管像素噪声，最后怎么收尾？',
        ex: { q: $`已知主点 (0, 0)、无倾斜、\(f_x=f_y=f\)。一张棋盘照片得到 \(\mathbf h_1=(300,0,0.8),\ \mathbf h_2=(320,300,-0.48)\)。求 \(f\)。`, s: [$`\(\mathbf K^{-1}\mathbf h=(h_x/f,\ h_y/f,\ h_z)\)`, $`垂直条件：\(\frac{300\cdot320+0\cdot300}{f^2}+0.8\times(-0.48)=0\)`, $`\(f^2=96000/0.384=250000\)`, $`用等长条件检查：\(\frac{300^2}{f^2}+0.64=1\)，\(\frac{320^2+300^2}{f^2}+0.2304=1\)`], a: $`\(f=500\)（像素）` },
        scene: '3d', cam: { target: [.2, 2, .9], r: 7, th: -.7, ph: .45 },
        knobs: [{ k: 'n', label: '照片张数', min: 1, max: 5, step: 1, val: 3 }],
        build(w, s) { w.ground({ size: 7, step: .5 }); const T = L.look([0, 0, 1], [0, 4, 1]); w.camera3(T, { d: .8, w: 1, h: .75, label: '相机不动' }); const cs = ['pink', 'green', 'gold', 'purple', 'teal'], ps = [[-.9, 3, 1.1, .5, .3], [.9, 3.3, 1.2, -.6, .1], [.1, 2.5, .9, .1, -.7], [-.4, 4, 1.7, -.4, .6], [1.5, 2.6, .8, .7, -.3]]; s.B = ps.map(([x, y, z, a, b], q) => { const M = rt(mul(rotz(a), rotx(PI / 2 + b)), [x, y, z]), G = w.group({ T: M }); w.box([0, 0, 0], [1.1, .8, .02], { c: 'white', in: G }); range(6, i => range(4, j => (i + j) % 2 ? 0 : w.box([-.42 + i * .167, -.25 + j * .167, .012], [.165, .165, .012], { c: cs[q], in: G }))); const P = range(5, i => range(3, j => pt(M, [-.335 + i * .167, -.167 + j * .167, .02]))).flat(); const im = w.points(P.map(p => L.on(T, L.proj(T, p), .8)), { r: .011, c: cs[q] }); return { G, im }; }); },
        tick(w, s) { const n = s.locked ? 1 : s.n; s.B.forEach((b, i) => { b.G.show(i < n); b.im.show(i < n); }); },
        info: s => `约束 2 × ${s.n} = <b>${2 * s.n}</b>，K 的未知数 5　${2 * s.n >= 5 ? '<span class="ok">够了</span>' : s.n === 2 ? '<span class="no">不够；若假定倾斜 = 0（剩 4 个）就刚好</span>' : '<span class="no">不够</span>'}`
      },
      {
        sec: 'C 精细化', title: '最后一步：连畸变一起优化',
        q: '前面都假设没有畸变，结果能直接用吗？',
        body: $`标准流程分三步：<ul><li>忽略畸变，用线性方法得到 \(\mathbf K\) 和每张照片的 \((\mathbf R_j,\mathbf T_j)\)，当作<b>初值</b>；</li><li>畸变系数从 0 开始；</li><li>把所有参数放在一起，最小化总的重投影误差：\[\min\sum_{j}\sum_i\big\|\mathbf x'_{ij}-\pi(\mathbf K,k_1,k_2,\mathbf R_j,\mathbf T_j,\mathbf X_i)\big\|^2\]</li></ul>判断畸变有没有处理好，看<b>残差的样子</b>：好的结果，箭头长短方向杂乱无章；如果所有箭头都指向或背离中心，说明还有径向畸变没拟合掉。拖动 \(k_1\) 找到让箭头变乱的位置。`,
        bodyS: '裁缝先量个大概剪出毛坯（线性解），再穿在身上，把每条缝一起微调（联合优化）。<br>怎么知道调好了？看褶皱：如果所有褶皱都从中心往外放射，说明还有规律没照顾到；只剩零星的小皱，那就是布料本身的随机，不用再管。',
        one: '线性解当初值 → 所有参数一起最小化重投影误差。', next: '标定完成，K 有了。它具体怎么用？',
        note: '画面里其他参数已经固定在正确值，只留 k₁ 一个旋钮。真实软件会同时调几十到几百个参数。',
        scene: '2d', view: { x: [-1.05, 1.05], y: [-.8, .8] },
        knobs: [{ k: 'k1', label: $`\(k_1\) 的估计`, min: -.4, max: .2, step: .01, val: 0 }],
        init(s) { const r = LA.rng(5), P = range(9, i => range(7, j => [-.8 + i * .2, -.6 + j * .2])).flat(), D = (p, k) => scale(p, 1 + k * dot(p, p)); s.m = P.map(p => add(D(p, -.22), [.006 * r.n(), .006 * r.n()])); s.P = P; s.D = D; },
        draw(g, s) { g.rect(-1, -.75, 2, 1.5, { fill: 'panel', c: 'ink', w: 2, r: 4 }); let e = 0; s.P.forEach((p, i) => { const v = s.D(p, s.k1), d = sub(s.m[i], v); e += dot(d, d); g.dot(...v, { r: 3, c: 'blue' }); g.arrow(...v, ...add(v, scale(d, 2.5)), { c: 'red', w: 2 }); }); s.e = Math.sqrt(e / s.P.length) * 800; g.dot(0, 0, { r: 4, c: 'gold' }); g.text(0, -.75, '红箭头 = 残差（放大 2.5 倍）', { c: 'mut', fs: 13, dy: 15 }); },
        info: s => s.e == null ? '' : `RMS = <b class="${s.e < 8 ? 'ok' : 'no'}">${fmt(s.e, 1)}</b> 像素（按焦距 800 换算）　${s.e < 8 ? '残差杂乱：畸变拟合好了（真值 −0.22）' : '残差有放射状规律：还有畸变'}`
      },
      {
        sec: 'D 使用', title: '有了 K：相机变成量角器',
        q: '标定好的相机，能直接量出什么？',
        body: $`把像素换回归一化坐标，就是光线方向：\[\mathbf x=\mathbf K^{-1}\mathbf x'=\begin{bmatrix}(u-o_x)/f\\ (v-o_y)/f\\1\end{bmatrix}\]（无倾斜、\(f_x=f_y=f\)）。两个像素对应的光线夹角：\[\cos\theta=\frac{\mathbf x_a^{\top}\mathbf x_b}{\|\mathbf x_a\|\|\mathbf x_b\|}\]从第 6 章开始，凡是说"图像点 \(\mathbf x\)"，都默认已经乘过 \(\mathbf K^{-1}\)、去掉了畸变；没标定的情形会单独说明（第 7、9 章的基础矩阵）。`,
        bodyS: '标定以后，每个像素都连着一根<b>方向固定的细线</b>。指着照片上的两个点，就能说出"从相机看过去，它们相差多少度"。<br>但还是说不出多远：细线有多长，照片里没写。要距离，还得再拍一张，这就是接下来几章的事。',
        one: $`\(\mathbf x=\mathbf K^{-1}\mathbf x'\)：像素 → 光线方向。`, next: '两张照片要对得上，先得知道哪个点对哪个点。下一章：对应点。',
        ex: { q: $`\(f=800\)，主点 (320, 240)。像素 (520, 440) 与主点 (320, 240) 的光线夹角？`, s: ['归一化坐标：(0.25, 0.25, 1) 和 (0, 0, 1)', $`\(\cos\theta=1/\sqrt{0.0625+0.0625+1}=0.943\)`], a: '约 19.5°' },
        scene: '3d', cam: { target: [0, 1.7, 1], r: 6, th: -.65, ph: .42 },
        knobs: [{ k: 'u', label: '像素 u', min: 0, max: 640, step: 5, val: 520, fmt: v => v }, { k: 'v', label: '像素 v', min: 0, max: 480, step: 5, val: 440, fmt: v => v }],
        build(w, s) { w.ground({ size: 7, step: .5 }); s.T = L.look([0, 0, 1], [0, 4, 1]); w.camera3(s.T, { d: 1.6, w: 1.28, h: .96, label: '光心' }); w.arrow([0, 0, 1], [0, 3.8, 1], { c: 'gray', r: .015 }); w.label('z', '光轴（主点方向）', [0, 3.9, 1], 'dim'); s.r = w.arrow([0, 0, 1], [0, 1, 1], { c: 'red', r: .02 }); s.p = w.sphere([0, 0, 0], .04, { c: 'red' }); s.f = w.poly([[0, 0, 1], [0, 1, 1], [1, 1, 1]], { c: 'gold', op: .35 }); s.l = w.label('a', '', [0, 0, 0], 'gold'); },
        tick(w, s) { const x = [(s.u - 320) / 800, (s.v - 240) / 800], d = unit(mul(LA.R(s.T), L.h(x))), C = [0, 0, 1]; s.x = x; s.th = L.dirErr(L.h(x), [0, 0, 1]); s.r.set(C, add(C, d, 3.8)); s.p.at(L.on(s.T, x, 1.6)); s.f.set([C, add(C, [0, 1, 0], 2.6), add(C, d, 2.6)]); s.l.at(add(C, unit(add(d, [0, 1.001, 0])), 2.5)).set(fmt(s.th, 1) + '°'); },
        info: s => s.x ? `像素 (${s.u}, ${s.v})　→　x = K⁻¹x′ = (<b>${fmt(s.x[0], 3)}, ${fmt(s.x[1], 3)}, 1</b>)<br>与光轴夹角 <b>${fmt(s.th, 1)}°</b>` : ''
      }
    ],
    quiz: [
      { q: '用立体标定物做 DLT，最少需要几个不共面的已知点？', o: ['4', '5', '6', '11'], a: 2, e: 'Π 有 11 个自由度，每点 2 条方程，⌈11/2⌉ = 6。' },
      { q: 'DLT 求出的 Π 的最后要做的缩放，依据是什么？', o: ['R 第三行的长度是 1', '焦距必须是整数', 'Π 右下角元素必须是 1', '行列式必须为 0'], a: 0, e: $`\(\mathbf K\) 右下角是 1，所以 \(\Pi\) 第三行前三个数就是 \(\mathbf r_3^{\top}\)，长度必须为 1；再选符号让 \(\det>0\)。` },
      { q: '标定完成后残差箭头全部指向照片中心，最可能的原因是？', o: ['像素噪声太大', '标定点太多', '外参的左右平移错了', '径向畸变没有拟合好'], a: 3, e: '随机噪声的残差方向杂乱。沿半径方向的系统规律，说明模型里缺了径向畸变或系数不对。' },
      { q: '棋盘法里，棋盘平行移动（不转）又拍了一张。这张对求 K 有帮助吗？', o: ['有，棋盘换了位置，就又多出两个独立的约束', $`没有，\(\mathbf r_1,\mathbf r_2\) 没变，约束重复`, '有，但只能多出一个约束', '没有，因为标定时棋盘不许动'], a: 1, e: $`约束只涉及 \(\mathbf h_1,\mathbf h_2\sim\mathbf K\mathbf r_1,\mathbf K\mathbf r_2\)，平移只改变 \(\mathbf h_3\)。所以必须换角度。` },
      { q: $`代数误差 \(\|\mathbf M\boldsymbol\pi\|\) 和重投影误差的区别是？`, o: ['两者数值相等，只是记号不同', '重投影误差是线性的，代数误差不是', '重投影误差以像素计，有几何含义', '代数误差只适用于已标定相机'], a: 2, e: '代数误差是方程的余数，解起来线性、快，但每个点的权重不合理。重投影误差是非线性的，需要初值和迭代。' }
    ],
    drills: [
      { en: $`The DLT yields the (not yet rescaled) matrix \(\Pi=\begin{bmatrix}5&0&3&20\\0&5&2&20\\0&0&0.01&0.05\end{bmatrix}\). Compute \(\mathbf K,\mathbf R,\mathbf T\).`, q: $`DLT 解出（未缩放）\(\Pi=\begin{bmatrix}5&0&3&20\\0&5&2&20\\0&0&0.01&0.05\end{bmatrix}\)。求 \(\mathbf K,\mathbf R,\mathbf T\)。`, s: [$`第三行前三个数长度 0.01，整体乘 100：\(\begin{bmatrix}500&0&300&2000\\0&500&200&2000\\0&0&1&5\end{bmatrix}\)`, $`\(\mathbf r_3=(0,0,1)\)，\(o_y=200\)，余 \((0,500,0)\)：\(f_y=500,\ \mathbf r_2=(0,1,0)\)；同理 \(o_x=300,\ f_x=500,\ \mathbf r_1=(1,0,0)\)`, $`\(t_3=5\)，\(t_2=(2000-200\cdot5)/500=2\)，\(t_1=(2000-300\cdot5)/500=1\)`], a: $`\(\mathbf K=\begin{bmatrix}500&0&300\\0&500&200\\0&0&1\end{bmatrix},\ \mathbf R=\mathbf I,\ \mathbf T=(1,2,5)\)` },
      { en: $`Show that if all calibration points satisfy \(Z=0\), then the kernel of the DLT matrix \(\mathbf M\) has dimension at least 4.`, q: $`证明：所有标定点都满足 \(Z=0\) 时，DLT 矩阵 \(\mathbf M\) 的核至少是 4 维。`, s: [$`\(\mathbf X=(X,Y,0,1)\)，所以 \(\mathbf M\) 的第 3、7、11 列全是 0：对应 3 个线性无关的核向量（\(\Pi\) 的第 3 列任意取）`, $`真正的 \(\Pi\) 也满足 \(\mathbf M\boldsymbol\pi=\mathbf 0\)，且它的第 1、2、4 列不全为 0，与前 3 个无关`], a: '核 ≥ 3 + 1 = 4 维，秩 ≤ 8，所以 Π 定不下来：R 的第 3 列完全没被观测到' },
      { en: $`A camera is assumed to have zero skew and fx = fy, with unknown principal point. What is the minimum number of images for checkerboard (planar pattern) calibration? What if the principal point is known as well?`, q: '一台相机假定无倾斜、fx = fy，主点未知。棋盘法最少几张？若主点也已知呢？', s: ['未知数：f、o_x、o_y 共 3 个', '每张 2 个约束：⌈3/2⌉ = 2 张', '主点已知时只剩 f 一个未知数，1 张给 2 个约束'], a: '2 张；主点已知时 1 张就够（见正文例题）' },
      { en: $`\(f=600\), principal point (320, 240), image size 640×480. Compute the horizontal field of view, and the angle between the optical axis and the ray through the top-left pixel (0, 0).`, q: $`\(f=600\)，主点 (320, 240)，照片 640×480。求水平视角，以及左上角像素 (0, 0) 的光线与光轴的夹角。`, s: [$`\(2\arctan(320/600)=2\times28.07^\circ\)`, $`左上角归一化坐标：\((-0.533,-0.4)\)，到中心距离 \(\sqrt{0.2844+0.16}=0.6667\)`, $`\(\arctan(0.6667)=33.7^\circ\)`], a: '水平视角约 56.1°，左上角离光轴约 33.7°' }
    ],
    summary: [
      { t: '目标', d: '求 K（5 个数）+ 畸变，把像素换成光线', f: '\\mathbf x=\\mathbf K^{-1}\\mathbf x\'' },
      { t: 'DLT', d: '每点两行，至少 6 个不共面的点', f: '\\min_{\\|\\boldsymbol\\pi\\|=1}\\|\\mathbf M\\boldsymbol\\pi\\|' },
      { t: '拆 Π', d: '第三行是 r₃，往上逐行剥', f: '\\Pi=\\mathbf K[\\mathbf R\\ \\mathbf T]' },
      { t: '重投影误差', d: '照片上差几个像素；非线性，要初值', f: '\\sum_i\\|\\mathbf x\'_i-\\pi(\\mathbf X_i)\\|^2' },
      { t: '棋盘法', d: '每张两个约束，3 张以上', f: '\\mathbf h_1^{\\top}\\mathbf K^{-\\top}\\mathbf K^{-1}\\mathbf h_2=0' },
      { t: '收尾', d: '线性初值 → 加畸变 → 全部一起优化', f: '\\mathbf K,k_1,k_2,\\{\\mathbf R_j,\\mathbf T_j\\}' }
    ],
    read: [
      { b: 'm', s: '第 6 章 6.5 节', t: '用场景知识、标定架和平面标定板求内参。' },
      { b: 'h', s: '第 7 章 7.1–7.4 节', t: 'DLT 求相机矩阵、几何误差和径向畸变。' }
    ]
  });
})();
