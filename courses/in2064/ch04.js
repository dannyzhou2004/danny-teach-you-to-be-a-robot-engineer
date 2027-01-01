/* IN2064 第 4 章：多元高斯。协方差的几何、马氏距离、线性变换、边缘、条件、估计与融合 */
(function () {
  const L = LIB_in2064, { fmt, seg, rng, range, sum, mean, gauss, clamp, mul, inv, det, eigSym, rot2, chol, T: tr, dot, mvn } = LA, V = { x: [0, 10], y: [0, 8] };
  const S2 = s => [[s.s1 * s.s1, s.rho * s.s1 * s.s2], [s.rho * s.s1 * s.s2, s.s2 * s.s2]], maha = (d, S) => Math.sqrt(Math.max(0, dot(d, LA.solve(S, d))));
  const KN = [{ k: 's1', label: '\\(\\sigma_1\\)', min: .4, max: 1.6, step: .1, val: 1.3 }, { k: 's2', label: '\\(\\sigma_2\\)', min: .4, max: 1.6, step: .1, val: .8 }], RHO = { k: 'rho', label: '相关系数 \\(\\rho\\)', min: -.95, max: .95, step: .05, val: .7 };
  const Z = (() => { const r = rng(42); return range(220, () => [r.n(), r.n()]); })();
  const rings = (g, m, S, c = 'purple', o = {}) => [1, 2, 3].forEach(k => g.cov(m, S, k, Object.assign({ c, w: 3.4 - k * .7, a: 1.15 - k * .25 }, o)));

  RCI.chapter(4, {
    title: '多元高斯', en: 'Multivariate Gaussian',
    intro: { need: '第 1 章的方差、协方差、条件概率；第 3 章的高斯最大似然。矩阵乘法会当场用数字复习。', goals: ['由协方差矩阵画出等高线椭圆：方向和半轴长', '计算马氏距离，说出它和欧氏距离的区别', '写出 y = Ax + b 的均值和协方差', '写出高斯的边缘分布和条件分布，并代数字计算', '由数据手算均值向量和协方差矩阵'] },
    steps: [
      {
        sec: 'A 形状', title: '两个量一起服从高斯',
        why: ['真实数据每条都有好几个特征，一维钟形曲线不够用。', '多元高斯用"一个中心 + 一个矩阵"描述一整团数据。', '日常：身高和体重画在一起是一团椭圆形的点｜工业现场：移动机器人的位置误差，在地图上就画成一个椭圆'],
        q: '两个特征的数据，钟形曲线长什么样？',
        body: R`先看最简单的：两个<b>独立</b>的高斯。联合密度是两条钟形曲线相乘：\[p(x_1,x_2)=\mathcal N(x_1\mid\mu_1,\sigma_1^2)\ \mathcal N(x_2\mid\mu_2,\sigma_2^2)\]把数据写成<b>列向量</b> \(\mathbf x=(x_1,x_2)^\top\)，\(\top\) 表示转置（横竖互换）。密度相同的点连成一圈<b>等高线</b>。指数里是 \(\frac{(x_1-\mu_1)^2}{\sigma_1^2}+\frac{(x_2-\mu_2)^2}{\sigma_2^2}\)，令它等于常数，正是一个<b>椭圆</b>，半轴和 \(\sigma_1,\sigma_2\) 成正比。`,
        bodyS: '在地上倒一堆沙，从正上方往下看，沙堆是一圈一圈的。左右两个方向撒得一样开，圈是圆的；左右撒得开、前后撒得窄，圈就是横着的椭圆。<br>沿着边框的两条曲线，是从侧面看到的沙堆轮廓。拖动两个旋钮，看侧影变胖时，圈怎么跟着拉长。',
        one: '两个独立高斯相乘，等高线是横平竖直的椭圆。', next: '如果两个特征有关联，椭圆会怎么变？',
        scene: '2d', view: { x: [-4.6, 5.4], y: [-3.7, 4.3] }, knobs: KN,
        draw(g, s, t) {
          const f = (x, y) => gauss(x, 0, s.s1) * gauss(y, 0, s.s2), G = L.memo(s, 'G', [s.s1, s.s2], () => L.grid(f, [-4.2, 4.2], [-3.3, 3.3], 56)), m = f(0, 0); L.heat(g, G, { lo: 0, hi: m, cm: g.cmap('blue'), a: .75 }, 'blue'); [1, 2, 3].forEach(k => { g.ellipse(0, 0, k * s.s1, k * s.s2, 0, { c: 'white', w: 2 }); });
          g.arrow(-4.2, -3.3, 4.6, -3.3, { c: 'mut', w: 1.5 }); g.arrow(-4.2, -3.3, -4.2, 4, { c: 'mut', w: 1.5 }); g.text(4.6, -3.3, 'x₁', { bold: 1, dy: -14 }); g.text(-4.2, 4, 'x₂', { bold: 1, dx: 14 });
          const k = seg(t, 0, 1.2); g.path(range(90, i => { const x = -4.2 + i * 8.4 / 89; return [x, 3.35 + gauss(x, 0, s.s1) * 1.0 * k]; }), { c: 'red', w: 3 }); g.path(range(90, i => { const y = -3.3 + i * 6.6 / 89; return [4.25 + gauss(y, 0, s.s2) * 1.0 * k, y]; }), { c: 'green', w: 3 }); g.text(-2.6, 3.8, '从侧面看 x₁', { c: 'red', bold: 1 }); g.text(g.narrow ? 4.3 : 4.85, g.narrow ? -2.1 : -2.7, '看 x₂', { c: 'green', bold: 1 });
          g.arrow(0, 0, s.s1, 0, { c: 'red', w: 3, label: 'σ₁' }); g.arrow(0, 0, 0, s.s2, { c: 'green', w: 3, label: 'σ₂' });
        },
        info: s => `内圈半轴：横 ${fmt(s.s1, 1)}，竖 ${fmt(s.s2, 1)}；中心密度 \\(\\frac{1}{2\\pi\\sigma_1\\sigma_2}\\) = <b>${fmt(1 / (2 * Math.PI * s.s1 * s.s2), 3)}</b>`
      },
      {
        sec: 'A 形状', title: '协方差矩阵：把关联也写进去',
        g: { q: R`下面哪个矩阵<b>不能</b>当协方差矩阵？`, o: [R`\(\begin{bmatrix}4&1\\1&1\end{bmatrix}\)`, R`\(\begin{bmatrix}1&2\\2&1\end{bmatrix}\)`, R`\(\begin{bmatrix}2&-1\\-1&2\end{bmatrix}\)`], a: 1, why: R`它对应的相关系数是 \(\rho=2/(1\cdot1)=2\)，超过了 1，不可能。负的协方差没问题，只要不超过 \(\sigma_1\sigma_2\)。` },
        why: ['独立只是特例，多数特征会一起变化。', '把所有方差、协方差排成一张表，就能描述任意方向的椭圆。', '日常：身高体重的点云是斜着的｜工业现场：里程计误差"前后"和"偏航"互相关联，误差椭圆是歪的'],
        q: '两个特征有关联时，椭圆怎么变？',
        body: R`<b>协方差矩阵</b> \(\boldsymbol\Sigma\) 把两两之间的协方差排成表：\[\boldsymbol\Sigma=\begin{bmatrix}\sigma_1^2&\rho\sigma_1\sigma_2\\\rho\sigma_1\sigma_2&\sigma_2^2\end{bmatrix}\]对角线是各自的方差，两侧是协方差，左右对称。合格的 \(\boldsymbol\Sigma\) 必须<b>半正定</b>：对任意方向 \(\mathbf v\)，\(\mathbf v^\top\boldsymbol\Sigma\mathbf v\ge0\)。这个数就是数据沿 \(\mathbf v\) 方向的方差，方差当然不能是负的。\(\rho\) 越接近 ±1，椭圆越扁。`,
        bodyS: '这张 2×2 的小表是数据团的"体检单"：左上角是横向有多散，右下角是竖向有多散，另外两格（总是一样）写着<b>一起变的程度</b>。<br>把 \\(\\rho\\) 往右推，圆胖的点云被压成一条斜线；往左推，斜线换个方向。推到接近 1，知道一个就几乎知道另一个。',
        one: '对角线管各自多散，非对角线管一起变的程度。', next: '同样离中心 2 格远，沿长轴和沿短轴的点一样"反常"吗？',
        mis: '协方差为 0 就是圆——只说明椭圆不歪。要成为圆，还得两个方差相等。',
        scene: '2d', view: { x: [-4.4, 4.4], y: [-3.5, 3.5] }, knobs: [...KN, RHO],
        draw(g, s, t) {
          const S = S2(s.locked ? { s1: 1.3, s2: .8, rho: 0 } : s), C = chol(S), k = seg(t, 0, 1.2); g.grid(1); g.axes({ xl: 'x₁', yl: 'x₂' }); Z.slice(0, Math.max(1, Math.round(220 * k))).forEach(z => { const p = mul(C, z); g.dot(p[0], p[1], { r: 3.5, c: 'blue', a: .55 }); }); rings(g, [0, 0], S); g.text(-4.2, 3.2, 'Σ =', { align: 'left', bold: 1, fs: 18 }); const T = S; [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([i, j]) => g.text(-3 + j * .85, 3.35 - i * .5, fmt(T[i][j]), { bold: 1, fs: 16, c: i === j ? 'blue' : 'red' })); g.line(-3.45, 3.6, -3.45, 2.6, { w: 2.5 }); g.line(-1.72, 3.6, -1.72, 2.6, { w: 2.5 });
        },
        info: s => `协方差 = ρσ₁σ₂ = <b class="no">${fmt(s.rho * s.s1 * s.s2)}</b>，\\(\\det\\boldsymbol\\Sigma\\) = ${fmt(det(S2(s)), 3)}（椭圆面积的平方正比于它）`
      },
      {
        sec: 'A 形状', title: '马氏距离',
        g: { q: '数据沿右上–左下方向拉得很长。红、绿两点离中心一样远，红点在长方向上，绿点在短方向上。谁更反常？', o: ['一样反常', '红点', '绿点'], a: 2, why: '短方向上本来就很少有点跑那么远。离得远不远，要拿那个方向的标准差当单位来量。' },
        why: ['判断一个点反不反常，要先说清楚距离怎么量。', '马氏距离是给"离数据中心多远"打分的常用办法。', '日常：身高 2 米、体重 50 公斤，单看都不离谱，放一起就很怪｜工业现场：用它判断一次测量该不该当成异常值扔掉'],
        q: '怎样才算"离这团数据很远"？',
        body: R`多元高斯的密度：\[\mathcal N(\mathbf x\mid\boldsymbol\mu,\boldsymbol\Sigma)=\frac{1}{(2\pi)^{D/2}|\boldsymbol\Sigma|^{1/2}}\,e^{-\frac12\Delta^2}\]\[\Delta^2=(\mathbf x-\boldsymbol\mu)^\top\boldsymbol\Sigma^{-1}(\mathbf x-\boldsymbol\mu)\]\(D\) 是维数，\(|\boldsymbol\Sigma|\) 是行列式。\(\Delta\) 叫<b>马氏距离</b>：一维时就是 \(|x-\mu|/\sigma\)，即"几个标准差"。同一条等高线上 \(\Delta\) 相同。2×2 的逆：\(\begin{bmatrix}a&b\\c&d\end{bmatrix}^{-1}\!=\frac1{ad-bc}\begin{bmatrix}d&-b\\-c&a\end{bmatrix}\)。`,
        bodyS: '在长长的走廊里，离中间十米也很正常；在窄窄的走廊宽度方向上，偏一米就撞墙了。同样的"一米"，分量不一样。<br>马氏距离就是换了一把<b>会随方向变长变短的尺子</b>。拖着点走一圈：直尺读数不变时，马氏读数在变；让点贴着一条椭圆走，马氏读数就一直不变。',
        one: '马氏距离 = 沿这个方向量，离中心几个标准差。', next: '椭圆的长轴短轴指向哪里，能直接从矩阵算出来吗？',
        ex: { q: R`\(\boldsymbol\mu=\mathbf 0\)，\(\boldsymbol\Sigma=\begin{bmatrix}2&1\\1&2\end{bmatrix}\)。求 \((1,1)\) 和 \((1,-1)\) 的马氏距离平方。`, s: [R`行列式 \(4-1=3\)，\(\boldsymbol\Sigma^{-1}=\frac13\begin{bmatrix}2&-1\\-1&2\end{bmatrix}\)`, R`\((1,1)\)：\(\boldsymbol\Sigma^{-1}\mathbf x=\frac13(1,1)^\top\)，再和 \(\mathbf x\) 点乘：\(\Delta^2=\frac23\)`, R`\((1,-1)\)：\(\boldsymbol\Sigma^{-1}\mathbf x=\frac13(3,-3)^\top=(1,-1)^\top\)，\(\Delta^2=2\)`], a: R`\(\frac23\) 对 \(2\)。两点的欧氏距离都是 \(\sqrt2\)，后者却反常得多` },
        drag: '拖动金色的点', scene: '2d', view: { x: [-4.4, 4.4], y: [-3.5, 3.5] }, knobs: [RHO], init(s) { s.p = [1.2, -1.2]; s.S0 = [[1.7, 1.1], [1.1, 1.2]]; },
        draw(g, s, t) {
          if (s.locked) { const S = [[1.7, 1.15], [1.15, 1.2]]; g.grid(1); Z.forEach(z => { const p = mul(chol(S), z); g.dot(p[0], p[1], { r: 3.5, c: 'blue', a: .5 }); }); g.circle(0, 0, 1.7, { c: 'mut', dash: true }); g.dot(1.2, 1.2, { r: 9, c: 'red', ring: 'ink' }); g.dot(1.2, -1.2, { r: 9, c: 'green', ring: 'ink' }); return; }
          const S = S2({ s1: 1.3, s2: 1.1, rho: s.rho }), d = maha(s.p, S), e = LA.norm(s.p), th = Math.atan2(s.p[1], s.p[0]), u = [Math.cos(th), Math.sin(th)], one = 1 / maha(u, S); g.grid(1); Z.forEach(z => { const p = mul(chol(S), z); g.dot(p[0], p[1], { r: 3, c: 'blue', a: .35 }); }); rings(g, [0, 0], S); g.cov([0, 0], S, d, { c: 'gold', w: 3.5, dash: true }); g.circle(0, 0, e, { c: 'mut', w: 1.5, dash: true }); range(Math.floor(d) + 1).forEach(i => { if (i) g.dot(u[0] * one * i, u[1] * one * i, { r: 4, c: 'ink' }); }); g.arrow(0, 0, s.p[0], s.p[1], { c: 'gold', w: 3 }); g.handle('p', s.p, { c: 'gold' }); g.text(...s.p, 'Δ = ' + fmt(d), { bold: 1, c: 'gold', dy: -26, fs: 17 }); g.text(-4.2, 3.25, '紫圈：1、2、3 个标准差　灰虚线：直尺等距', { align: 'left', c: 'mut' }); s.r = { d, e };
        },
        info: s => s.r ? `直尺（欧氏）<b>${fmt(s.r.e)}</b>　马氏 <b style="color:#b7791f">${fmt(s.r.d)}</b> 个标准差` : ''
      },
      {
        sec: 'B 变换', title: '椭圆的轴就是特征向量',
        why: ['想画出椭圆，得知道它朝哪边、有多长。', '矩阵的特征向量给方向，特征值给长度，一次全解决。', '日常：揉面时总有一个方向拉得最长｜工业现场：定位误差椭圆的长轴，指出机器人最没把握的方向；第 13 章的 PCA 也靠它'],
        q: '椭圆的长短轴，能从矩阵里直接算出来吗？',
        body: R`先复习矩阵乘向量：每一行和向量点乘，\(\begin{bmatrix}2&1\\1&2\end{bmatrix}\begin{bmatrix}1\\1\end{bmatrix}=\begin{bmatrix}3\\3\end{bmatrix}\)。这里结果和原向量<b>同方向</b>，只是长了 3 倍。这样的方向 \(\mathbf u\) 叫<b>特征向量</b>，倍数 \(\lambda\) 叫<b>特征值</b>：\[\boldsymbol\Sigma\mathbf u=\lambda\mathbf u\]对称矩阵的特征向量互相垂直。等高线椭圆的轴就沿着它们，"1 个标准差"那圈的半轴长是 \(\sqrt{\lambda_1},\sqrt{\lambda_2}\)。转动蓝箭头，找到红箭头和它重合的方向。`,
        bodyS: '拿一块有弹性的布，上面画满箭头，再斜着一扯。大部分箭头被扯得<b>转了方向</b>，只有两个特殊方向的箭头，扯完还指着原来的方向，只是变长或变短。<br>这两个方向就是椭圆的两根轴。转动蓝箭头，当红箭头和它落在一条线上时，就找到了。',
        one: '特征向量是椭圆的轴向，√特征值是半轴长。', next: '反过来，怎样从一团圆的点造出想要的椭圆？',
        hard: R`由 \(\boldsymbol\Sigma\mathbf u=\lambda\mathbf u\) 得 \((\boldsymbol\Sigma-\lambda\mathbf I)\mathbf u=\mathbf 0\)。要有非零解，行列式必须为 0。对 2×2：\[\lambda^2-(\underbrace{\Sigma_{11}+\Sigma_{22}}_{\text{迹}})\lambda+\underbrace{|\boldsymbol\Sigma|}_{\text{行列式}}=0\]把两个特征向量排成 \(\mathbf U\)，有 \(\boldsymbol\Sigma=\mathbf U\boldsymbol\Lambda\mathbf U^\top\)。换到新坐标 \(\mathbf z=\mathbf U^\top(\mathbf x-\boldsymbol\mu)\)：\[\Delta^2=\sum_i\frac{z_i^2}{\lambda_i}\]就是横平竖直的椭圆方程，半轴 \(\sqrt{\lambda_i}\)。`,
        ex: { q: R`求 \(\boldsymbol\Sigma=\begin{bmatrix}2&1\\1&2\end{bmatrix}\) 的特征值、特征向量，描述等高线。`, s: [R`迹 4，行列式 3：\(\lambda^2-4\lambda+3=0\Rightarrow\lambda=3,\ 1\)`, R`\(\lambda=3\)：\(-u_1+u_2=0\)，\(\mathbf u_1=(1,1)/\sqrt2\)`, R`\(\lambda=1\)：\(u_1+u_2=0\)，\(\mathbf u_2=(1,-1)/\sqrt2\)`], a: R`长轴沿 45°，半轴 \(\sqrt3\approx1.73\)；短轴沿 −45°，半轴 1` },
        scene: '2d', view: { x: [-4, 4], y: [-3.2, 3.2] }, knobs: [{ k: 'a', label: '蓝箭头方向', min: 0, max: 180, step: 1, val: 10, fmt: v => v + '°' }, RHO],
        draw(g, s, t) {
          const S = S2({ s1: 1.4, s2: 1, rho: s.rho }), e = eigSym(S), th = LA.rad(s.a), v = [Math.cos(th), Math.sin(th)], w = mul(S, v), c = Math.abs(dot(v, w)) / LA.norm(w); s.r = { e, c, k: dot(v, w) }; g.grid(1); [0, 1].forEach(i => { const u = [e.V[0][i], e.V[1][i]], q = Math.sqrt(e.w[i]); g.line(-u[0] * 3.4, -u[1] * 3.4, u[0] * 3.4, u[1] * 3.4, { c: 'line', dash: true }); if (c > .9995) g.line(0, 0, u[0] * q, u[1] * q, { c: 'purple', w: 5, a: .8 }); }); g.cov([0, 0], S, 1, { c: 'purple', w: 3.5, fill: 'purple', fa: .07 }); g.arrow(0, 0, w[0], w[1], { c: 'red', w: 5, label: 'Σv' }); g.arrow(0, 0, v[0], v[1], { c: 'blue', w: 4, label: 'v' }); g.text(0, -2.95, c > .9995 ? '同方向了：这就是一个特征向量' : '两个箭头不在一条线上', { bold: 1, fs: 17, c: c > .9995 ? 'green' : 'mut' });
        },
        info: s => { if (!s.r) return ''; const e = s.r.e, a = i => { const d = LA.deg(Math.atan2(e.V[1][i], e.V[0][i])); return fmt((d + 360) % 180, 0); }; return `\\(\\boldsymbol\\Sigma=${LA.tex(S2({ s1: 1.4, s2: 1, rho: s.rho }))}\\)<br>两箭头夹角 <b>${fmt(LA.deg(Math.acos(clamp(s.r.c, 0, 1))), 1)}°</b><br>特征值 ${fmt(e.w[0])}（方向 ${a(0)}°）和 ${fmt(e.w[1])}（方向 ${a(1)}°），半轴 ${fmt(Math.sqrt(e.w[0]))}、${fmt(Math.sqrt(e.w[1]))}`; }
      },
      {
        sec: 'B 变换', title: '高斯经过线性变换还是高斯',
        q: '怎样从一团圆的点造出想要的椭圆？',
        body: R`对每个样本做同一个<b>线性变换</b> \(\mathbf y=\mathbf A\mathbf x+\mathbf b\)。若 \(\mathbf x\sim\mathcal N(\boldsymbol\mu,\boldsymbol\Sigma)\)，则\[\mathbf y\sim\mathcal N(\mathbf A\boldsymbol\mu+\mathbf b,\ \mathbf A\boldsymbol\Sigma\mathbf A^\top)\]这是一维规则 \(\operatorname{Var}[aX+b]=a^2\operatorname{Var}[X]\) 的矩阵版。<br>用途一：<b>造样本</b>。先取独立的标准高斯 \(\mathbf z\)，再令 \(\mathbf x=\boldsymbol\mu+\mathbf L\mathbf z\)，其中 \(\mathbf L\mathbf L^\top=\boldsymbol\Sigma\)（Cholesky 分解）。用途二：<b>误差传播</b>，已知输入误差，算输出误差。`,
        bodyS: '一块印满圆点的橡皮布：拉一下，转一下，再斜着推一下，每个点都跟着走，圆变成了椭圆。<br>橡皮布怎么动，写在矩阵 \\(\\mathbf A\\) 里。只要是"直来直去"的动作（线性变换），拉完仍是一团漂亮的椭圆，绝不会变成香蕉形。切换三种动作看看。',
        one: 'y = Ax + b 的协方差是 AΣAᵀ。', next: '只关心其中一个特征时，另一个怎么扔掉？',
        hard: R`均值：\(\mathbb E[\mathbf A\mathbf x+\mathbf b]=\mathbf A\boldsymbol\mu+\mathbf b\)。协方差：\[\begin{aligned}\operatorname{Cov}[\mathbf y]&=\mathbb E[(\mathbf y-\mathbb E\mathbf y)(\mathbf y-\mathbb E\mathbf y)^\top]\\&=\mathbb E[\mathbf A(\mathbf x-\boldsymbol\mu)(\mathbf x-\boldsymbol\mu)^\top\mathbf A^\top]\\&=\mathbf A\boldsymbol\Sigma\mathbf A^\top\end{aligned}\]用到 \((\mathbf A\mathbf v)^\top=\mathbf v^\top\mathbf A^\top\)，转置时次序颠倒。`,
        ex: { q: R`\(\mathbf x\sim\mathcal N(\mathbf 0,\mathbf I)\)，\(\mathbf A=\begin{bmatrix}1&1\\0&1\end{bmatrix}\)。求 \(\mathbf y=\mathbf A\mathbf x\) 的协方差和两个分量的相关系数。`, s: [R`\(\mathbf A\mathbf I\mathbf A^\top=\begin{bmatrix}1&1\\0&1\end{bmatrix}\begin{bmatrix}1&0\\1&1\end{bmatrix}=\begin{bmatrix}2&1\\1&1\end{bmatrix}\)`, R`\(\rho=\frac{1}{\sqrt{2\times1}}\)`], a: R`\(\operatorname{Cov}[\mathbf y]=\begin{bmatrix}2&1\\1&1\end{bmatrix}\)，\(\rho\approx0.71\)` },
        scene: '2d', view: { x: [-4.6, 4.6], y: [-3.7, 3.7] }, knobs: [{ type: 'chips', k: 'm', label: '动作', opts: [['s', '拉伸'], ['r', '拉伸再旋转'], ['c', 'Cholesky L']], val: 's' }],
        draw(g, s, t) {
          const A = { s: [[1.6, 0], [0, .6]], r: mul(rot2(.7), [[1.6, 0], [0, .6]]), c: chol([[2, 1.2], [1.2, 1.1]]) }[s.m], k = seg(t % 6, .8, 2.6), M = LA.add(LA.scale(LA.I(2), 1 - k), A, k), Q = mul(M, tr(M)); s.A = A; g.grid(1); g.axes({}); Z.forEach(z => { const p = mul(M, z); g.dot(p[0], p[1], { r: 3.5, c: 'blue', a: .5 }); }); g.circle(0, 0, 2, { c: 'mut', dash: true, w: 1.5 }); g.cov([0, 0], Q, 2, { c: 'purple', w: 3.5 }); g.arrow(0, 0, M[0][0], M[1][0], { c: 'red', w: 4, label: 'A 的第 1 列', fs: 13 }); g.arrow(0, 0, M[0][1], M[1][1], { c: 'green', w: 4, label: '第 2 列', fs: 13 }); g.text(-4.4, 3.4, k < .05 ? '原来：圆形的标准高斯' : k > .95 ? '变换之后' : '正在变换……', { align: 'left', bold: 1, fs: 17 });
        },
        info: s => s.A ? `\\(\\mathbf A=${LA.tex(s.A)}\\)，　\\(\\mathbf A\\mathbf A^\\top=${LA.tex(mul(s.A, tr(s.A)))}\\)` : ''
      },
      {
        sec: 'C 边缘条件', title: '边缘分布：只看其中一个量',
        g: { q: R`把相关系数 \(\rho\) 从 0 调到 0.9，\(x_1\) 自己的分布会变吗？`, o: ['变窄', '变宽', '不变'], a: 2, why: R`\(x_1\) 的边缘分布只看 \(\mu_1\) 和 \(\Sigma_{11}\)。\(\rho\) 改的是"一起变的程度"，不改变单看 \(x_1\) 时的散开程度。` },
        q: '只关心其中一个特征时，另一个怎么扔掉？',
        body: R`按求和规则，把 \(x_2\) 积分掉：\(p(x_1)=\int p(x_1,x_2)\,dx_2\)。对高斯不用真的积分，结果直接从 \(\boldsymbol\mu,\boldsymbol\Sigma\) 里<b>抄出对应的格子</b>：\[p(x_1)=\mathcal N(x_1\mid\mu_1,\ \Sigma_{11})\]维数更高也一样：想留哪几个变量，就保留均值里对应的数、协方差矩阵里对应的行和列，其余划掉。画面里，每个点垂直落到横轴上，堆出来的直方图就是边缘分布。`,
        bodyS: '全班的身高体重画成一团点。只想看身高？把每个点<b>垂直拍到横轴上</b>，堆成一排小柱子就行，体重是多少已经不重要。<br>点云怎么倾斜，拍下去的那排柱子都一样宽。拖动 \\(\\rho\\)，上面的点云歪来歪去，下面的柱子几乎不动。',
        one: '高斯的边缘：抄出对应的均值和协方差格子。', next: '如果 x₁ 的值已经知道了，对 x₂ 的判断会怎样？',
        ex: { q: R`\(\boldsymbol\mu=(1,2,3)^\top\)，\(\boldsymbol\Sigma=\begin{bmatrix}4&1&0\\1&2&1\\0&1&5\end{bmatrix}\)。求 \((x_1,x_3)\) 的分布。`, s: ['保留第 1、3 个分量，划掉第 2 行第 2 列'], a: R`\(\mathcal N\left(\begin{bmatrix}1\\3\end{bmatrix},\begin{bmatrix}4&0\\0&5\end{bmatrix}\right)\)；因为是联合高斯，协方差为 0，所以两者独立` },
        scene: '2d', view: V, knobs: [RHO],
        draw(g, s, t) {
          const S = S2({ s1: 1.2, s2: 1, rho: s.locked ? 0 : s.rho }), C = chol(S), p = g.panel(0, 0, 1, .64, { x: [-4, 4], y: [-3, 3], free: true }), q = L.P(g, [0, .66, 1, 1], { title: '只看 x₁：柱子是样本，红线是 N(μ₁, Σ₁₁)', x: [-4, 4], y: [0, .46], xt: [-4, -2, 0, 2, 4], xl: 'x₁', pad: { l: 8, r: 8 } }), k = seg(t, .6, 2.2), h = Array(32).fill(0), P = Z.map(z => mul(C, z)); P.forEach(v => { const i = Math.floor((v[0] + 4) / .25); if (i >= 0 && i < 32) h[i]++; });
          P.forEach((v, i) => { if (i % 6 === 0 && k > 0 && k < 1) p.line(v[0], v[1], v[0], v[1] + (-3 - v[1]) * k, { c: 'gold', w: 1.2, a: .7 }); p.dot(v[0], v[1], { r: 4, c: 'blue', a: .55 }); }); const e = eigSym(S); [1, 2].forEach(m => p.cov([0, 0], S, m, { c: 'purple', w: 3 - m * .6 })); void e; h.forEach((v, i) => { if (v) q.rect(-4 + i * .25, 0, .23, v / 220 / .25 * k, { fill: 'gold', fa: .6, c: null, r: 2 }); }); q.plot(x => gauss(x, 0, 1.2), -4, 4, { c: 'red', w: 3 });
        },
        info: s => `\\(\\Sigma_{11}=1.2^2=1.44\\)，不含 ρ。现在 ρ = ${fmt(s.rho)}，\\(p(x_1)\\) 仍是 \\(\\mathcal N(0,\\ 1.44)\\)`
      },
      {
        sec: 'C 边缘条件', title: '条件分布：切一刀看剖面',
        g: { q: '身高和体重正相关。听说某人比平均高很多，你对他体重的估计会怎么变？', o: ['估得更重，把握也更大', '估得更重，但把握不变', '不变，因为只告诉了身高，体重的情况一个字也没提'], a: 0, why: R`正相关，所以期望上移；同时不确定性变小：方差从 \(\Sigma_{22}\) 降到 \(\Sigma_{22}(1-\rho^2)\)。` },
        why: ['预测就是"知道 x₁，猜 x₂"，正是条件分布。', '高斯的条件仍是高斯，均值沿一条直线移动。', '日常：听脚步声猜来的是谁｜工业现场：只测了温度，用它推算没装传感器的那一点的压力'],
        q: 'x₁ 已经知道了，对 x₂ 的判断会怎样？',
        body: R`在 \(x_1\) 处竖着切一刀，剖面（红线）放大到面积为 1，就是条件分布。它仍是高斯：\[\mu_{2|1}=\mu_2+\frac{\Sigma_{21}}{\Sigma_{11}}(x_1-\mu_1)\]\[\sigma^2_{2|1}=\Sigma_{22}-\frac{\Sigma_{21}^2}{\Sigma_{11}}=\Sigma_{22}(1-\rho^2)\]两点要记住：① 条件均值随 \(x_1\) <b>线性</b>变化，这条直线就是下一章的回归；② 条件方差<b>不依赖</b>观测到的 \(x_1\) 是多少，只看 \(\rho\)。`,
        bodyS: '一座小山，用刀在某个位置<b>竖着切一刀</b>，看切面的轮廓：又是一条钟形曲线。<br>山是斜着的，所以刀往右移，切面的顶点就跟着往一边挪。山越扁（\\(\\rho\\) 越大），切面越窄，也就是知道 \\(x_1\\) 之后，\\(x_2\\) 几乎跑不掉。拖动切刀，再拖动 \\(\\rho\\)，看顶点怎么走。',
        one: '观察到一个量，另一个的均值移动、方差缩小。', next: '变量有很多个、同时观察到好几个时，公式长什么样？',
        ex: { q: R`身高（cm）、体重（kg）：\(\boldsymbol\mu=(170,65)^\top\)，\(\boldsymbol\Sigma=\begin{bmatrix}64&48\\48&81\end{bmatrix}\)。已知身高 178，求体重的分布。`, s: [R`均值：\(65+\frac{48}{64}(178-170)=65+6=71\)`, R`方差：\(81-\frac{48^2}{64}=81-36=45\)`], a: R`\(\mathcal N(71,\ 45)\)，标准差从 9 降到约 6.7` },
        mis: '条件分布的方差取决于观测值有多极端——高斯里不会。观测到平均值也好、极端值也好，剩下的不确定性一样大。',
        scene: '3d', cam: { target: [0, 0, .5], r: 9.2, th: -.95, ph: .62 }, knobs: [{ k: 'c', label: '观察到 \\(x_1\\)', min: -2.4, max: 2.4, step: .1, val: 1.2 }, RHO],
        init(s) { s.H = 7; s.f = (x, y, r) => Math.exp(-(x * x - 2 * r * x * y + y * y) / (2 * (1 - r * r))) / (2 * Math.PI * Math.sqrt(1 - r * r)); },
        build(w, s) {
          w.ground({ size: 7, step: 1 }); w.arrow([-3.5, -3.5, 0], [3.9, -3.5, 0], { c: 'mut', r: .02 }); w.arrow([-3.5, -3.5, 0], [-3.5, 3.9, 0], { c: 'mut', r: .02 }); w.label('x1', 'x₁', [4.05, -3.5, 0]); w.label('x2', 'x₂', [-3.5, 4.05, 0]);
          s.sf = w.surf((x, y) => s.H * s.f(x, y, s.rho), { x: [-3.4, 3.4], y: [-3.4, 3.4], n: 56, op: .82, colorBy: (x, y, z) => G2.mixHex('#e8eefb', '#1f5fe0', clamp(z / 1.6, 0, 1)) }); s.k0 = s.rho; s.pl = w.poly([[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], { c: 'gold', op: .22 }); s.cv = w.line([[0, 0, 0], [0, 0, 1]], { c: 'red', r: .04 }); s.rl = w.line([[0, 0, 0], [0, 0, 1]], { c: 'green', r: .025 }); s.tp = w.sphere([0, 0, 0], .1, { c: 'red' }); s.lb = w.label('m', '条件均值', [0, 0, 0], 'red'); w.label('r', w.S.W < 760 ? '均值线' : '条件均值走的直线', [0, 0, 0], 'green');
        },
        tick(w, s, t) {
          const r = s.locked ? .7 : s.rho; if (s.k0 !== r) { s.k0 = r; s.sf.set((x, y) => s.H * s.f(x, y, r)); } const c = s.locked ? 0 : s.dragC != null ? s.dragC : s.c, on = !s.locked; s.pl.set([[c, -3.4, 0], [c, 3.4, 0], [c, 3.4, 2.1], [c, -3.4, 2.1]]).show(on); s.cv.set(range(41, i => { const y = -3.4 + 6.8 * i / 40; return [c, y, s.H * s.f(c, y, r) + .015]; })).show(on); s.rl.set([[-3.2, -3.2 * r, .03], [3.2, 3.2 * r, .03]]).show(on); s.tp.at([c, r * c, s.H * s.f(c, r * c, r)]).show(on); s.lb.at([c, r * c, s.H * s.f(c, r * c, r) + .25]).show(on); w.label('r', w.S.W < 760 ? '均值线' : '条件均值走的直线', w.S.W < 760 ? [1.5, 1.5 * r, .05] : [3, 3 * r, .05], 'green').show(on);
        },
        info: s => `\\(\\mu_{2|1}=\\rho x_1\\) = <b class="no">${fmt(s.rho * s.c)}</b>，\\(\\sigma^2_{2|1}=1-\\rho^2\\) = <b class="no">${fmt(1 - s.rho ** 2)}</b>（原来是 1）`,
        note: '画面里两个变量的方差都设为 1，均值为 0，公式因此特别短。'
      },
      {
        sec: 'C 边缘条件', title: '一般公式：分块矩阵',
        q: '变量有很多个、同时观察到好几个时，公式长什么样？',
        body: R`把变量分成两组：想知道的 \(\mathbf x_a\) 和已观察到的 \(\mathbf x_b\)，矩阵也跟着切成四块：\[\boldsymbol\mu=\begin{bmatrix}\boldsymbol\mu_a\\\boldsymbol\mu_b\end{bmatrix},\quad\boldsymbol\Sigma=\begin{bmatrix}\boldsymbol\Sigma_{aa}&\boldsymbol\Sigma_{ab}\\\boldsymbol\Sigma_{ba}&\boldsymbol\Sigma_{bb}\end{bmatrix}\]\[\boldsymbol\mu_{a|b}=\boldsymbol\mu_a+\boldsymbol\Sigma_{ab}\boldsymbol\Sigma_{bb}^{-1}(\mathbf x_b-\boldsymbol\mu_b)\]\[\boldsymbol\Sigma_{a|b}=\boldsymbol\Sigma_{aa}-\boldsymbol\Sigma_{ab}\boldsymbol\Sigma_{bb}^{-1}\boldsymbol\Sigma_{ba}\]和二维公式一一对应，除法换成了乘逆矩阵。画面：一根杆上 7 个点的温度，相邻的点相关性强。`,
        bodyS: '一根金属杆上有七个位置，挨得近的温度差不多。量了其中一处，它旁边几处的估计跟着动，而且误差条<b>变短</b>；离得远的几乎不受影响。<br>再量第二处，夹在中间的位置就被"两头拉住"了。左边的方格图记着谁和谁走得近，颜色越深关系越紧。点按钮，一处一处地量。',
        one: '条件 = 原均值 + 相关性 × 意外程度，方差只减不增。', next: 'μ 和 Σ 平时从哪来？从数据估计。',
        note: '第 9 章的高斯过程就是把这 7 个点换成无穷多个点，公式一字不改。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'o', label: '量过的位置', opts: [['', '都没量'], ['2', '第 3 处'], ['25', '第 3、6 处'], ['0246', '第 1、3、5、7 处']], val: '2' }],
        init(s) { s.K = range(7, i => range(7, j => Math.exp(-((i - j) ** 2) / (2 * 1.5 ** 2)) + (i === j ? .001 : 0))); s.y = [.4, 1.1, 1.5, .8, -.3, -1.2, -.9]; s.m = Array(7).fill(0); s.v = Array(7).fill(1); },
        draw(g, s, t, dt) {
          const b = [...s.o].map(Number), a = range(7).filter(i => !b.includes(i)), K = s.K; let M = Array(7).fill(0), W = Array(7).fill(1); if (b.length) { const Kbb = b.map(i => b.map(j => K[i][j])), al = LA.solve(Kbb, b.map(i => s.y[i])); a.forEach(i => { const k = b.map(j => K[i][j]); M[i] = dot(k, al); W[i] = Math.max(0, K[i][i] - dot(k, LA.solve(Kbb, k))); }); b.forEach(i => { M[i] = s.y[i]; W[i] = 0; }); } const r = 1 - Math.exp(-dt * 5); s.m = s.m.map((v, i) => v + (M[i] - v) * r); s.v = s.v.map((v, i) => v + (W[i] - v) * r); s.T = { M, W };
          const q = g.panel(0, .16, .4, .78, { title: '协方差矩阵 Σ', x: [0, 7], y: [0, 7], free: false }); q.heat(K, { x: [0, 7], y: [0, 7], cm: 'blue', lo: 0, hi: 1 }); b.forEach(i => { q.rect(0, 6 - i, 7, 1, { c: 'gold', w: 2.5, r: 0 }); q.rect(i, 0, 1, 7, { c: 'gold', w: 2.5, r: 0 }); }); g.text(2, 1.1, b.length ? '金框：量过的位置所在的行和列' : '颜色越深，相关越强', { c: 'mut' });
          const p = L.P(g, [.43, 0, 1, 1], { title: '7 个位置的温度估计（点 = 均值，条 = ±2σ）', x: [.4, 7.8], y: [-2.8, 2.8], xt: [1, 2, 3, 4, 5, 6, 7], yt: [-2, -1, 0, 1, 2], xl: '位置' }); p.line(.4, 0, 7.6, 0, { c: 'line' }); s.m.forEach((m, i) => { const e = 2 * Math.sqrt(s.v[i]), ob = b.includes(i); if (!ob) { p.line(i + 1, m - e, i + 1, m + e, { c: 'blue', w: 9, a: .35 }); } p.dot(i + 1, m, { r: ob ? 9 : 7, c: ob ? 'gold' : 'blue', ring: 'ink' }); }); p.path(s.m.map((m, i) => [i + 1, m]), { c: 'blue', w: 1.5, dash: true });
        },
        info: s => s.T ? `各处剩余标准差：${s.T.W.map(v => fmt(Math.sqrt(v), 2)).join('、')}` : ''
      },
      {
        sec: 'D 估计融合', title: '从数据估出 μ 和 Σ',
        q: 'μ 和 Σ 平时从哪里来？',
        body: R`和一维一样写对数似然、求导，得到最大似然估计：\[\hat{\boldsymbol\mu}=\frac1N\sum_n\mathbf x_n,\quad\hat{\boldsymbol\Sigma}=\frac1N\sum_n(\mathbf x_n-\hat{\boldsymbol\mu})(\mathbf x_n-\hat{\boldsymbol\mu})^\top\]列向量乘行向量得到一个矩阵，叫<b>外积</b>：\(\begin{bmatrix}2\\1\end{bmatrix}\begin{bmatrix}2&1\end{bmatrix}=\begin{bmatrix}4&2\\2&1\end{bmatrix}\)。每个样本贡献一张小表，取平均就是 \(\hat{\boldsymbol\Sigma}\)。\(D\) 维高斯要估 \(D+\frac{D(D+1)}2\) 个数，维数高时很吃数据；样本数不超过 \(D\) 时 \(\hat{\boldsymbol\Sigma}\) 不可逆。`,
        bodyS: '五颗图钉撒在板上，怎么给它们套一个最合适的椭圆？先找<b>重心</b>，再看每颗图钉相对重心往哪边偏、偏多少，把五份"偏离记录"平均一下，椭圆就定了。<br>拖动图钉试试：把一颗拖得老远，整个椭圆都会被它带歪，因为偏离是按平方算的。',
        one: '均值取平均，协方差取"偏差外积"的平均。', next: '两个来源各给出一个高斯，怎么合成一个？',
        ex: { q: R`数据 \((0,0),(2,2),(4,2),(2,0)\)。求 \(\hat{\boldsymbol\mu}\) 和 \(\hat{\boldsymbol\Sigma}\)。`, s: [R`\(\hat{\boldsymbol\mu}=(8/4,\ 4/4)=(2,1)\)`, R`偏差：\((-2,-1),(0,1),(2,1),(0,-1)\)`, R`\(\hat\Sigma_{11}=(4+0+4+0)/4=2\)，\(\hat\Sigma_{22}=(1+1+1+1)/4=1\)`, R`\(\hat\Sigma_{12}=(2+0+2+0)/4=1\)`], a: R`\(\hat{\boldsymbol\mu}=(2,1)^\top,\ \hat{\boldsymbol\Sigma}=\begin{bmatrix}2&1\\1&1\end{bmatrix}\)` },
        drag: '拖动蓝色图钉', scene: '2d', view: { x: [-1.4, 7.6], y: [-1.6, 5.6] }, init(s) { s.P = [[1, 1], [2.4, 2.6], [3.6, 1.8], [4.6, 3.6], [2.6, 3.8]]; },
        draw(g, s) { const m = [0, 1].map(d => mean(s.P.map(p => p[d]))), D = s.P.map(p => LA.sub(p, m)), S = [0, 1].map(a => [0, 1].map(b => mean(D.map(d => d[a] * d[b])))); s.r = { m, S }; g.grid(1); g.axes({ xl: 'x₁', yl: 'x₂' }); const Sr = S.map((r, i) => r.map((v, j) => v + (i === j ? 1e-6 : 0))); [1, 2].forEach(k => g.cov(m, Sr, k, { c: 'purple', w: 4 - k, fill: k === 1 ? 'purple' : null, fa: .08 })); s.P.forEach(p => g.line(...m, ...p, { c: 'gold', w: 2 })); g.dot(...m, { r: 8, c: 'red', ring: 'ink', label: '均值' }); s.P.forEach((p, i) => g.handle('p' + i, p, { c: 'blue', r: 8 })); },
        info: s => s.r ? `\\(\\hat{\\boldsymbol\\mu}=${LA.tex(s.r.m)},\\quad\\hat{\\boldsymbol\\Sigma}=${LA.tex(s.r.S)}\\)` : ''
      },
      {
        sec: 'D 估计融合', title: '两个高斯相乘：信息融合',
        g: { q: '两个传感器各给出位置估计，误差椭圆一个横着长、一个竖着长。融合之后的椭圆会怎样？', o: ['取两者平均', '比两个都小', '比大的那个还大'], a: 1, why: '每个传感器在自己擅长的方向上提供了信息，合在一起，两个方向都更确定。独立的信息只会让不确定性变小。' },
        why: ['机器人很少只靠一个传感器。', '两个高斯密度相乘，仍然是高斯的形状，有现成公式可算。', '日常：两个目击者各说一个大概位置，要合成一个判断｜工业现场：摄像头和激光雷达各报一个位置，要合成一个'],
        q: '两个来源各给一个高斯，怎么合成一个？',
        body: R`先验 \(\mathcal N(\boldsymbol\mu_1,\boldsymbol\Sigma_1)\)，另一个独立来源给出 \(\mathcal N(\boldsymbol\mu_2,\boldsymbol\Sigma_2)\)。按贝叶斯公式，后验正比于两者之积，精度矩阵（协方差的逆）相加：\[\boldsymbol\Sigma^{-1}=\boldsymbol\Sigma_1^{-1}+\boldsymbol\Sigma_2^{-1}\]\[\boldsymbol\mu=\boldsymbol\Sigma\left(\boldsymbol\Sigma_1^{-1}\boldsymbol\mu_1+\boldsymbol\Sigma_2^{-1}\boldsymbol\mu_2\right)\]这就是第 3 章"两股力量拔河"的多维版，也是卡尔曼滤波更新一步的核心。`,
        bodyS: '甲说："东西准确在这条横线附近，左右不好说。"乙说："左右我很确定，前后不好说。"把两人的话<b>叠起来</b>看，答案落在两人都觉得较可能的地方；谁在某个方向上更有把握，那个方向就更听谁的。<br>蓝椭圆和绿椭圆是两个人的说法，红椭圆是合并后的结论。拖动两个中心、转动绿椭圆，看红椭圆落在哪里、有多小。',
        one: '融合：精度相加，均值按精度加权，椭圆只会更小。', next: '高斯备齐了。下一章用它给"拟合一条直线"找到概率上的解释。',
        ex: { q: R`\(\mathcal N\left(\begin{bmatrix}0\\0\end{bmatrix},\begin{bmatrix}4&0\\0&1\end{bmatrix}\right)\) 和 \(\mathcal N\left(\begin{bmatrix}2\\2\end{bmatrix},\begin{bmatrix}1&0\\0&4\end{bmatrix}\right)\) 融合。`, s: [R`对角矩阵，逐维算。第 1 维精度 \(0.25+1=1.25\)，方差 0.8；第 2 维 \(1+0.25=1.25\)，方差 0.8`, R`第 1 维均值：\(0.8(0.25\times0+1\times2)=1.6\)`, R`第 2 维均值：\(0.8(1\times0+0.25\times2)=0.4\)`], a: R`\(\mathcal N\left((1.6,\ 0.4)^\top,\ 0.8\,\mathbf I\right)\)，每一维都更相信更准的那个来源` },
        drag: '拖动两个中心', scene: '2d', view: { x: [-4.4, 4.4], y: [-3.5, 3.5] }, knobs: [{ k: 'a', label: '绿椭圆方向', min: 0, max: 180, step: 5, val: 90, fmt: v => v + '°' }], init(s) { s.A = [-.9, -.6]; s.B = [.9, .7]; },
        draw(g, s, t) {
          const S1 = [[2.2, 0], [0, .16]], Q = rot2(LA.rad(s.a)), S3 = mul(Q, [[2.2, 0], [0, .16]], tr(Q)), P1 = inv(S1), P2 = inv(S3), S = inv(LA.add(P1, P2)), m = mul(S, LA.add(mul(P1, s.A), mul(P2, s.B))), k = s.locked ? 0 : seg(t, .4, 1.4); s.r = { S, m }; g.grid(1); [[s.A, S1, 'blue'], [s.B, S3, 'green']].forEach(([c, q, col]) => { g.cov(c, q, 1, { c: col, w: 3, fill: col, fa: .1 }); g.cov(c, q, 2, { c: col, w: 1.5, dash: true }); }); if (k > 0) { g.cov(m, S, 1, { c: 'red', w: 4, fill: 'red', fa: .3, a: k }); g.cov(m, S, 2, { c: 'red', w: 2, a: k }); g.dot(...m, { r: 5, c: 'red', a: k }); g.text(...m, '融合', { c: 'red', bold: 1, dx: 34, dy: -20, a: k }); } g.handle('A', s.A, { c: 'blue', label: '来源 1' }); g.handle('B', s.B, { c: 'green', label: '来源 2' });
        },
        info: s => s.r ? `椭圆面积（1 个标准差）：两个来源各 ${fmt(Math.PI * Math.sqrt(2.2 * .16))}，融合后 <b class="no">${fmt(Math.PI * Math.sqrt(det(s.r.S)))}</b>` : ''
      }
    ],
    quiz: [
      { q: R`\(\boldsymbol\Sigma=\begin{bmatrix}9&0\\0&1\end{bmatrix}\)。"1 个标准差"等高线的形状是？`, o: ['半轴 9 和 1 的横椭圆', '半轴 3 和 1 的横椭圆', '半轴 1 和 3 的竖椭圆', '圆'], a: 1, e: R`半轴是特征值的平方根：\(\sqrt9=3\)，\(\sqrt1=1\)。忘开根号是最常见的错误。` },
      { q: R`两个分量<b>联合</b>服从高斯，而且协方差为 0。它们独立吗？`, o: ['独立', '不一定', '不独立', '要看均值'], a: 0, e: '一般情况下不相关推不出独立，但联合高斯是例外：协方差为 0 时，联合密度正好拆成两个一维高斯的乘积。' },
      { q: R`\(\mathbf x\sim\mathcal N(\mathbf 0,\boldsymbol\Sigma)\)，\(y=\mathbf a^\top\mathbf x\)。\(y\) 的方差是？`, o: [R`\(\boldsymbol\Sigma\mathbf a\)`, R`\(\mathbf a\mathbf a^\top\)`, R`\(\mathbf a^\top\boldsymbol\Sigma\mathbf a\)`, R`\(\mathbf a^\top\boldsymbol\Sigma^{-1}\mathbf a\)`], a: 2, e: R`套用 \(\mathbf A\boldsymbol\Sigma\mathbf A^\top\)，这里 \(\mathbf A=\mathbf a^\top\) 只有一行，结果是一个数。` },
      { q: R`二维高斯，\(\rho=0.8\)，\(x_2\) 的方差是 25。观察到 \(x_1\) 后，\(x_2\) 的条件方差是？`, o: ['25', '16', '5', '9'], a: 3, e: R`\(25\times(1-0.8^2)=25\times0.36=9\)。和 \(x_1\) 具体等于多少无关。` },
      { q: '马氏距离和欧氏距离在什么时候给出相同的排序？', o: ['样本的数量趋于无穷多时', '协方差矩阵是单位矩阵的倍数时', '数据的均值正好是零时', '两个特征的量纲相同时'], a: 1, e: R`\(\boldsymbol\Sigma=\sigma^2\mathbf I\) 时，\(\Delta=\|\mathbf x-\boldsymbol\mu\|/\sigma\)，只差一个倍数，等高线是圆。` },
      { q: '三维高斯，想得到第 1、3 个分量的边缘分布，应当？', o: ['对协方差矩阵求逆，再取对应子矩阵', '用条件分布公式，令第 2 个量取均值', '直接取均值和协方差里第 1、3 行列对应的格子', '把第 2 个分量的均值和方差都设成 0'], a: 2, e: '边缘化就是划掉不要的行和列。先求逆再取子矩阵得到的是条件分布的精度，是另一回事。' }
    ],
    drills: [
      { q: R`\(\boldsymbol\Sigma=\begin{bmatrix}5&2\\2&2\end{bmatrix}\)。求特征值、特征向量，并画出 \(\Delta=1\) 的椭圆（方向和半轴）。`, en: R`\(\boldsymbol\Sigma=\begin{bmatrix}5&2\\2&2\end{bmatrix}\). Compute the eigenvalues and eigenvectors, and draw the ellipse \(\Delta=1\) (directions and semi-axes).`, s: [R`迹 7，行列式 \(10-4=6\)：\(\lambda^2-7\lambda+6=0\Rightarrow\lambda=6,\ 1\)`, R`\(\lambda=6\)：\(-u_1+2u_2=0\)，方向 \((2,1)/\sqrt5\)`, R`\(\lambda=1\)：\(4u_1+2u_2=0\)，方向 \((1,-2)/\sqrt5\)，和上一个垂直，检查通过`], a: R`长半轴 \(\sqrt6\approx2.45\) 沿 \((2,1)\)，短半轴 1 沿 \((1,-2)\)` },
      { q: R`\(\mathbf x\sim\mathcal N\left(\mathbf 0,\begin{bmatrix}1&0.5\\0.5&1\end{bmatrix}\right)\)。令 \(y_1=x_1+x_2,\ y_2=x_1-x_2\)。求 \(\mathbf y\) 的分布，\(y_1,y_2\) 独立吗？`, en: R`\(\mathbf x\sim\mathcal N\left(\mathbf 0,\begin{bmatrix}1&0.5\\0.5&1\end{bmatrix}\right)\). Let \(y_1=x_1+x_2,\ y_2=x_1-x_2\). Determine the distribution of \(\mathbf y\). Are \(y_1\) and \(y_2\) independent?`, s: [R`\(\mathbf A=\begin{bmatrix}1&1\\1&-1\end{bmatrix}\)，\(\mathbf A\boldsymbol\Sigma=\begin{bmatrix}1.5&1.5\\0.5&-0.5\end{bmatrix}\)`, R`\(\mathbf A\boldsymbol\Sigma\mathbf A^\top=\begin{bmatrix}3&0\\0&1\end{bmatrix}\)`, '联合高斯且协方差为 0'], a: R`\(\mathbf y\sim\mathcal N(\mathbf 0,\operatorname{diag}(3,1))\)，独立` },
      { q: R`\(\boldsymbol\mu=\mathbf 0\)，\(\boldsymbol\Sigma=\begin{bmatrix}4&2&2\\2&3&1\\2&1&2\end{bmatrix}\)。已知 \(x_3=2\)，求 \((x_1,x_2)\) 的条件分布。`, en: R`\(\boldsymbol\mu=\mathbf 0\), \(\boldsymbol\Sigma=\begin{bmatrix}4&2&2\\2&3&1\\2&1&2\end{bmatrix}\). Given \(x_3=2\), determine the conditional distribution of \((x_1,x_2)\).`, s: [R`\(\boldsymbol\Sigma_{ab}=(2,1)^\top\)，\(\Sigma_{bb}=2\)`, R`均值：\((2,1)^\top\cdot\frac12\cdot2=(2,1)^\top\)`, R`协方差：\(\begin{bmatrix}4&2\\2&3\end{bmatrix}-\frac12\begin{bmatrix}4&2\\2&1\end{bmatrix}\)`], a: R`\(\mathcal N\left(\begin{bmatrix}2\\1\end{bmatrix},\begin{bmatrix}2&1\\1&2.5\end{bmatrix}\right)\)` },
      { q: R`二维 \(\mathcal N(\mathbf 0,\operatorname{diag}(4,1))\)。(a) 原点处的密度是多少？(b) 密度降到最大值的 \(e^{-2}\) 时，等高线的半轴是多少？`, en: R`Consider the two-dimensional distribution \(\mathcal N(\mathbf 0,\operatorname{diag}(4,1))\). (a) What is the density at the origin? (b) What are the semi-axes of the contour on which the density has dropped to \(e^{-2}\) times its maximum?`, s: [R`(a) \(\frac1{2\pi\sqrt{|\boldsymbol\Sigma|}}=\frac1{2\pi\cdot2}\)`, R`(b) \(e^{-\Delta^2/2}=e^{-2}\Rightarrow\Delta=2\)`, R`半轴 \(=2\sqrt{\lambda_i}\)：\(2\times2\) 和 \(2\times1\)`], a: R`(a) 约 0.0796；(b) 半轴 4 和 2` }
    ],
    summary: [
      { t: '密度', d: '指数里是马氏距离的平方', f: R`e^{-\frac12(\mathbf x-\boldsymbol\mu)^\top\boldsymbol\Sigma^{-1}(\mathbf x-\boldsymbol\mu)}` },
      { t: '椭圆', d: '特征向量定方向，√特征值定半轴', f: R`\boldsymbol\Sigma\mathbf u=\lambda\mathbf u` },
      { t: '线性变换', d: '还是高斯', f: R`\mathbf A\mathbf x+\mathbf b\sim\mathcal N(\mathbf A\boldsymbol\mu+\mathbf b,\mathbf A\boldsymbol\Sigma\mathbf A^\top)` },
      { t: '边缘与条件', d: '边缘抄格子；条件要修正', f: R`\boldsymbol\mu_{a|b}=\boldsymbol\mu_a+\boldsymbol\Sigma_{ab}\boldsymbol\Sigma_{bb}^{-1}(\mathbf x_b-\boldsymbol\mu_b)` },
      { t: '条件协方差', d: '只减不增，和观测值无关', f: R`\boldsymbol\Sigma_{aa}-\boldsymbol\Sigma_{ab}\boldsymbol\Sigma_{bb}^{-1}\boldsymbol\Sigma_{ba}` },
      { t: '融合', d: '精度相加，均值按精度加权', f: R`\boldsymbol\Sigma^{-1}=\boldsymbol\Sigma_1^{-1}+\boldsymbol\Sigma_2^{-1}` }
    ],
    read: [
      { b: 'bishop', s: '2.3 节', t: '读马氏距离、条件高斯和边缘高斯的完整推导' },
      { b: 'pml1', s: '3.2 节', t: '读多元高斯的几何和条件分布' }
    ]
  });
  void sum; void mvn;
})();
