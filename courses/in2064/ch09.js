/* IN2064 第 9 章：核方法与高斯过程。升维、核技巧、合法核、RBF-SVM、核岭回归、GP 先验/后验、噪声、边缘似然、组合核、主动采样 */
(function () {
  const L = LIB_in2064, { fmt, range, sum, mean, clamp, dot, rng, chol, eigSym, lerp } = LA, V = { x: [0, 10], y: [0, 8] }, BX = [-3.4, 3.4], BY = [-2.7, 2.7];
  const sg = y => y.map(v => v ? 1 : -1), err = (f, D) => mean(D.X.map((x, i) => (f(x) > 0 ? 1 : 0) === D.y[i] ? 0 : 1));
  const RING = L.ring(5, 80, .95, 2.05, .28), RING2 = L.ring(77, 80, .95, 2.05, .28), mo = (s, n) => { const d = L.moons(s, n, .24); return { X: d.X.map(p => [(p[0] - .5) * 1.7, (p[1] - .25) * 1.9]), y: d.y }; }, MOON = mo(5, 80), MOON2 = mo(77, 80);
  /* GP 画图：GX 是横轴网格，band 画 ±2σ 阴影，post 一次算好均值和标准差 */
  const VG = { x: [-4.3, 4.3], y: [-3.1, 3.1], free: true }, GX = range(97, i => -4 + i / 12), SX = range(61, i => -4 + i * 8 / 60);
  const post = (X, Y, k, sn, xs = GX) => { const m = L.gp(X, Y, k, sn); return { m, xs, mu: xs.map(m.mu), sd: xs.map(x => Math.sqrt(m.v(x))) }; };
  const band = (p, q, o = {}) => p.clip(() => { const z = o.z || 2, e = o.sn ? q.sd.map(v => Math.hypot(v, o.sn)) : q.sd; p.poly([...q.xs.map((x, i) => [x, q.mu[i] + z * e[i]]), ...q.xs.map((x, i) => [x, q.mu[i] - z * e[i]]).reverse()], { fill: o.c || 'blue', fa: o.fa || .17, c: null }); if (o.mean !== false) p.path(q.xs.map((x, i) => [x, q.mu[i]]), { c: o.c || 'blue', w: 4 }); });
  /* 从 GP（先验或后验）里抽函数：协方差做 Cholesky 再乘标准正态 */
  const draws = (X, k, m, n, seed) => { const G = SX.length, K0 = X.length ? LA.inv(m.K) : null, Ks = X.length ? SX.map(x => X.map(a => k(a, x))) : null, KI = X.length ? Ks.map(r => K0.map(c => dot(c, r))) : null, S = SX.map((a, i) => SX.map((b, j) => k(a, b) - (X.length ? dot(KI[i], Ks[j]) : 0) + (i === j ? 1e-5 : 0))), C = chol(S), r = rng(seed); return range(n, () => { const z = range(G, () => r.n()); return SX.map((x, i) => { let v = m.mu(x); for (let j = 0; j <= i; j++) v += C[i][j] * z[j]; return [x, v]; }); }); };
  const DC = ['orange', 'green', 'purple', 'teal', 'pink'];
  /* 带噪声的 14 个点（第 8、9 步共用） */
  const ND = (() => { const r = rng(4), X = range(14, i => -3.6 + 7.2 * (i + .5) / 14 + r.n(0, .12)); return { X, Y: X.map(x => 1.3 * Math.sin(1.5 * x) * Math.exp(-.02 * x * x) + r.n(0, .3)) }; })();
  /* 趋势 + 周期数据（第 10 步） */
  const HF = x => .34 * x - 1.2 + .65 * Math.sin(2 * Math.PI * x / 1.6), TD = (() => { const r = rng(9), X = range(26, i => .1 + 5.8 * i / 25); return { X, Y: X.map(x => HF(x) + r.n(0, .12)) }; })();
  const per = (a, b) => Math.exp(-2 * Math.sin(Math.PI * (a - b) / 1.6) ** 2), lin = (a, b) => 1.44 + .16 * a * b;
  const KS = { rbf: ['RBF（ℓ = 0.5）', L.rbf(.5, 1)], lin: ['线性', lin], per: ['周期', per], sum: ['线性 + 周期', (a, b) => lin(a, b) + per(a, b)] };
  /* 合法核检查用的五个函数 */
  const VK = { rbf: ['RBF', (a, b) => Math.exp(-((a - b) ** 2) / 2), 'k=e^{-(x-z)^2/2}'], poly: ['多项式', (a, b) => (a * b + 1) ** 2, 'k=(xz+1)^2'], box: ['近=1 远=0', (a, b) => Math.abs(a - b) < 1 ? 1 : 0, 'k=1\\ (|x-z|\\lt1),\\ \\text{else }0'], neg: ['xz − 1', (a, b) => a * b - 1, 'k=xz-1'] };
  /* 主动采样实验：整章只算一次 */
  let ACT = null, LG = null; const FT = x => 1.1 * Math.sin(1.3 * x) + .5 * Math.cos(2.4 * x + .6), KA = L.rbf(.8, 1), RM = q => Math.sqrt(mean(q.xs.map((x, i) => (q.mu[i] - FT(x)) ** 2)));
  const act = () => { if (ACT) return ACT; const go = (pick, n) => { const X = [], Y = [], E = [], Q = []; for (let i = 0; i <= n; i++) { const q = post(X, Y, KA, .05); E.push(RM(q)); Q.push(q); if (i === n) break; const x = pick(q, X); X.push(x); Y.push(FT(x)); } return { X, Y, E, Q }; }, mx = q => { let b = 0; q.sd.forEach((v, i) => { if (v > q.sd[b] + 1e-9) b = i; }); return b; }; const a = go((q, X) => X.length ? q.xs[mx(q)] : 0, 12), rs = range(30, s => { const r = rng(100 + s); return go(() => -4 + 8 * r(), 12); }); return ACT = { a, r: rs[3], re: range(13, i => mean(rs.map(z => z.E[i]))), mx }; };

  RCI.chapter(9, {
    title: '核方法与高斯过程', en: 'Kernels and Gaussian Processes',
    intro: { need: '第 8 章的 SVM 对偶（数据只以内积出现），第 4 章的高斯条件分布，第 5 章的岭回归。', goals: ['说明核技巧省掉了哪一步计算，并手算验证一个核', '判断一个函数是不是合法的核', '推导核岭回归的 α = (K + λI)⁻¹y', '手算高斯过程在新点的预测均值和方差', '用边缘似然解释并选择核的超参数'] },
    steps: [
      {
        sec: 'A 核技巧', title: '换个角度看数据',
        g: { q: '蓝点在中间，红点围成一圈，一条直线分不开。如果给每个点多加一个坐标 x₁² + x₂²（高度），会怎样？', o: ['还是分不开，数据没变', '蓝点会跑到红点外面', '红点整体更高，一块平板就能隔开'], a: 2, why: '红点离原点远，x₁² + x₂² 就大，升得高；蓝点留在低处，中间能插进一块平板。' },
        why: ['SVM 和逻辑回归只会画直线，现实边界常常是弯的。', '特征可以自己加工，加工方式决定直线算法能画出什么边界。', '日常：同一堆东西换个角度看，样子可能不一样｜工业现场：合格件的尺寸在中间，过大过小都不行'],
        q: '圆圈套圆点，直线怎么分？',
        body: R`给每个点配上新特征 \(\boldsymbol\phi(\mathbf x)=(x_1,\ x_2,\ x_1^2+x_2^2)\)。在三维里，平面 \(x_1^2+x_2^2=c\) 就能把两类隔开。切回原来的二维，平面与曲面的交线投影下来是一个<b>圆</b>：<ul><li>特征空间里：直的（线性分类器）</li><li>原空间里：弯的</li></ul>第 5 章用 \(x^2,x^3\) 拟合曲线，是同一个办法。麻烦在于：特征一多，维数爆炸。100 维输入取全部二次项，就要 5050 个新特征。`,
        bodyS: '一张桌布上撒着黄豆和红豆，黄豆在中间，红豆在外圈。用一把直尺怎么摆都分不开。<br>现在把桌布<b>往下按成一只碗</b>：中间低，四周高。拿一块平板水平插进去，高度合适时，板下面全是蓝点，板上面全是红点。再把桌布摊平，刚才板切过的地方，就是一个圆圈。',
        one: '换到更高维的特征里，直的边界投回来就是弯的。', next: '新特征太多，算不过来怎么办？',
        scene: '3d', cam: { target: [0, 0, .9], r: 9.2, th: -1.05, ph: .42 }, knobs: [{ k: 'c', label: '平板高度 \\(c\\)', min: .2, max: 5, step: .1, val: 3.4 }, { type: 'button', label: '压平 / 升起', on(s) { s.up = !s.up; } }],
        init(s) { s.up = true; s.u = 0; s.h = .42; },
        build(w, s) {
          w.ground({ size: 6, step: 1 }); s.sf = [...[.6, 1.1, 1.6, 2, 2.4, 2.7].map(r => range(49, i => [r * Math.cos(i * Math.PI / 24), r * Math.sin(i * Math.PI / 24), r * r * s.h])), ...range(12, j => range(15, i => { const r = 2.7 * i / 14, a = j * Math.PI / 6; return [r * Math.cos(a), r * Math.sin(a), r * r * s.h]; }))].map(q => w.line(q, { c: 'gray', r: .009 })); s.P = RING.X.map((p, i) => w.sphere([p[0], p[1], 0], .085, { c: RING.y[i] ? 'red' : 'blue' })); s.pl = w.poly([[-2.8, -2.8, 0], [2.8, -2.8, 0], [2.8, 2.8, 0], [-2.8, 2.8, 0]], { c: 'gold', op: .34 }); const C = range(61, i => [Math.cos(i * Math.PI / 30), Math.sin(i * Math.PI / 30)]); s.C = C; s.c1 = w.line(C.map(q => [q[0], q[1], 1]), { c: 'ink', r: .03 }); s.c0 = w.line(C.map(q => [q[0], q[1], .01]), { c: 'gold', r: .03 }); w.arrow([-2.9, 2.6, 0], [-2.9, 2.6, 2.7], { c: 'mut', r: .02 }); s.lz = w.label('z', '\\(x_1^2+x_2^2\\)', [-2.9, 2.6, 2.95]); s.l2 = w.label('c', '投影回来：圆', [0, -2.2, 0], 'gold');
        },
        tick(w, s, t, dt) {
          const go = s.up && !s.locked ? 1 : 0; s.u += clamp(go - s.u, -dt * .7, dt * .7); const u = s.u * s.u * (3 - 2 * s.u), on = u > .98; RING.X.forEach((p, i) => s.P[i].at([p[0], p[1], (p[0] ** 2 + p[1] ** 2) * s.h * u + .05])); s.sf.forEach(q => q.show(on)); s.pl.show(on); s.c1.show(on); s.lz.show(on); const r = Math.sqrt(s.c), z = s.c * s.h, sh = !s.locked; if (on) { s.pl.set([[-2.8, -2.8, z], [2.8, -2.8, z], [2.8, 2.8, z], [-2.8, 2.8, z]]); s.c1.set(s.C.map(q => [q[0] * r, q[1] * r, z])); } s.c0.show(sh); s.c0.set(s.C.map(q => [q[0] * r, q[1] * r, .015])); s.l2.show(sh).at([0, -r - .35, 0]);
        },
        info: s => { const e = RING.X.filter((p, i) => (p[0] ** 2 + p[1] ** 2 > s.c ? 1 : 0) !== RING.y[i]).length; return `平板 \\(x_1^2+x_2^2=\\) ${fmt(s.c, 1)}，投影成半径 ${fmt(Math.sqrt(s.c))} 的圆；分错 <b class="no">${e}</b> 个（共 80）`; }
      },
      {
        sec: 'A 核技巧', title: '核技巧：不升维也能算内积',
        why: ['二次特征已经上万维，更高次根本存不下。', 'SVM 的对偶只需要内积；能直接算出内积，就不必写出特征。', '日常：想知道两人多合拍，直接聊聊，不用先列一万条爱好｜工业现场：几百维光谱数据做非线性分类，一台工控机就能跑'],
        q: '特征太多，能不能只算需要的那个内积？',
        body: R`SVM 对偶里，数据只以 \(\mathbf x_n^\top\mathbf x_m\) 出现（第 8 章）。升维后就变成 \(\boldsymbol\phi(\mathbf x)^\top\boldsymbol\phi(\mathbf z)\)。这个数常常有<b>捷径</b>，直接由原坐标算出：\[k(\mathbf x,\mathbf z)=\boldsymbol\phi(\mathbf x)^\top\boldsymbol\phi(\mathbf z)\]\(k\) 叫<b>核函数</b>。例：\(k=(\mathbf x^\top\mathbf z)^2\) 对应 \(\boldsymbol\phi=(x_1^2,\sqrt2x_1x_2,x_2^2)\)。把算法里每个内积都换成 \(k\)，等于在高维里跑，却从不进入高维。这就是<b>核技巧</b>。拖动两个箭头，两条路的结果永远相等。`,
        bodyS: '想知道两个人口味有多像。笨办法：每人写一张很长的爱好清单，再逐条对照。聪明办法：问一个<b>巧问题</b>，当场就得出同样的分数。<br>左边拖动两支箭。右边两条路：上面先写清单再对照，下面直接一步算。分数一模一样，但清单越长，上面那条路越累。',
        one: '核 k(x,z) 直接给出高维内积，省掉升维。', next: '怎样判断一个"相似度"函数能不能当核？',
        hard: R`展开验证：\((x_1z_1+x_2z_2)^2=x_1^2z_1^2+2x_1z_1x_2z_2+x_2^2z_2^2\)，正好是 \((x_1^2,\sqrt2x_1x_2,x_2^2)\cdot(z_1^2,\sqrt2z_1z_2,z_2^2)\)。<br>RBF 核 \(e^{-(x-z)^2/2}=e^{-x^2/2}e^{-z^2/2}\sum_{j\ge0}\frac{(xz)^j}{j!}\)，对应 \(\phi_j(x)=e^{-x^2/2}x^j/\sqrt{j!}\)，\(j=0,1,2,\dots\)，特征有<b>无穷多个</b>，写不完，但核一步就算出来。`,
        ex: { q: R`\(\mathbf x=(1,2)^\top,\ \mathbf z=(3,1)^\top\)，\(k=(\mathbf x^\top\mathbf z)^2\)。用两条路各算一遍。`, s: [R`直接：\(\mathbf x^\top\mathbf z=3+2=5\)，\(k=25\)`, R`升维：\(\boldsymbol\phi(\mathbf x)=(1,\,2\sqrt2,\,4)\)，\(\boldsymbol\phi(\mathbf z)=(9,\,3\sqrt2,\,1)\)`, R`内积：\(9+12+4=25\)`], a: '都是 25' },
        drag: '拖动两个箭头尖', scene: '2d', view: V, knobs: [{ k: 'D', label: '输入维数 \\(D\\)', min: 2, max: 200, step: 1, val: 100 }], init(s) { s.p = [1, 2]; s.q = [3, 1]; },
        draw(g, s) {
          const p = g.panel(0, 0, .5, .72, { title: '原来的两个向量', x: [-3.6, 3.6], y: [-3.2, 3.2], free: false }); p.grid(1); p.line(-3.6, 0, 3.6, 0, { c: 'mut', w: 1.2 }); p.line(0, -3.2, 0, 3.2, { c: 'mut', w: 1.2 }); [s.p, s.q].forEach(v => { v[0] = clamp(v[0], -3.4, 3.4); v[1] = clamp(v[1], -3, 3); }); p.arrow(0, 0, ...s.p, { c: 'blue', w: 4 }); p.arrow(0, 0, ...s.q, { c: 'orange', w: 4 }); p.handle('p', s.p, { c: 'blue', label: 'x' }); p.handle('q', s.q, { c: 'orange', label: 'z' });
          const ph = v => [v[0] ** 2, Math.SQRT2 * v[0] * v[1], v[1] ** 2], a = ph(s.p), b = ph(s.q), k = dot(s.p, s.q); g.text(5.35, 7.75, '第一条路：先升维，再内积', { align: 'left', bold: 1, c: 'purple', fs: 15 }); g.table(5.35, 7.4, [['', 'x₁²', '√2·x₁x₂', 'x₂²'], ['φ(x)', ...a.map(v => fmt(v))], ['φ(z)', ...b.map(v => fmt(v))], ['相乘', ...a.map((v, i) => fmt(v * b[i]))]], { cw: 1.12, rh: .52, head: 1, fs: 14, hl: (r, c) => r === 3 && c ? 'purple' : null }); g.text(5.35, 4.95, `加起来 = ${fmt(dot(a, b))}`, { align: 'left', bold: 1, fs: 18, c: 'purple' }); g.text(5.35, 3.95, '第二条路：直接算', { align: 'left', bold: 1, c: 'green', fs: 15 }); g.text(5.35, g.narrow ? 3.15 : 3.35, `x·z = ${fmt(k)}${g.narrow ? '\n' : '，'}平方 = ${fmt(k * k)}`, { align: 'left', bold: 1, fs: g.narrow ? 15 : 18, c: 'green' });
          const D = s.D, n1 = D * (D + 1) / 2; g.text(0, 1.75, `${D} 维输入的乘法次数（条长按对数）`, { align: 'left', bold: 1, c: 'mut' }); [['先升维', 5 * n1, 'purple'], ['直接算', D + 1, 'green']].forEach(([n, v, c], i) => { g.text(0, 1.15 - i * .7, n, { align: 'left', bold: 1, c }); g.rect(1.1, .93 - i * .7, Math.log10(v) * 1.35, .44, { fill: c, fa: .6, c: null, r: 4 }); g.text(1.1 + Math.log10(v) * 1.35, 1.15 - i * .7, '约 ' + v, { align: 'left', bold: 1, dx: 8 }); });
        },
        info: s => `二次特征共 \\(D(D+1)/2\\) = <b>${s.D * (s.D + 1) / 2}</b> 个`,
        note: '乘法次数的算法：升维时每个特征约 2 次乘法，两个向量共 4 次，再加内积 1 次；直接算是 D 次加一次平方。'
      },
      {
        sec: 'A 核技巧', title: '什么样的函数才是合法的核',
        g: { q: '定义"相似度"：两点距离小于 1 就算 1，否则算 0。看着挺合理，它能当核吗？', o: ['不能，有的点组会得出负的"长度平方"', '能，因为它对称，而且取值非负', '归一化之后就能当核使用'], a: 0, why: '取 0、0.8、1.6 三个点，格拉姆矩阵有一个特征值是 −0.41。任何真正的内积都不会这样。' },
        why: ['核必须真的等于某个空间里的内积，否则优化问题不再是凸的。', '记住一个判据和几条拼装规则，就能快速判断和自造核。', '日常：拼积木，合格零件按规则拼出来的还是合格｜工业现场：把"位置相近"和"材质相同"两个核相乘，组成新核'],
        q: '怎样判断一个相似度能不能当核？',
        body: R`任取 N 个点，把两两核值排成<b>格拉姆矩阵</b> \(\mathbf K\)，\(K_{nm}=k(\mathbf x_n,\mathbf x_m)\)。\(k\) 合法的充要条件：<b>对任何点组</b>，\(\mathbf K\) 都对称且半正定（特征值全 ≥ 0）。因为 \(\mathbf a^\top\mathbf K\mathbf a=\|\sum_na_n\boldsymbol\phi(\mathbf x_n)\|^2\ge0\)。<br>拼装规则（\(k_1,k_2\) 合法，\(c\gt0\)）：<ul><li>\(c\,k_1\)，\(k_1+k_2\)，\(k_1k_2\) 合法</li><li>\(f(\mathbf x)k_1f(\mathbf z)\)，\(e^{k_1}\) 合法</li><li>\(\mathbf x^\top\mathbf z\) 和正常数合法</li></ul>证明合法用规则或写出 \(\boldsymbol\phi\)；证明不合法只要一个反例。`,
        bodyS: '检查一种新砝码靠不靠谱，办法是拿它称各种东西：只要有一次称出<b>负的重量</b>，这砝码就是坏的。<br>左边的方格是几个点两两的相似度，右边的柱子是称出来的结果。柱子伸到横线<b>下面</b>变红，就抓到问题了。把间距慢慢拖动，有的函数在某些间距下没事，换个间距就露馅。',
        one: '合法核：任何点组的格拉姆矩阵都半正定。', next: '有了合法的核，装进 SVM 会怎样？',
        ex: { q: R`"距离小于 1 记 1，否则记 0"。取 \(x=0,\ 0.8,\ 1.6\)，证明它不是核。`, s: [R`\(\mathbf K=\begin{bmatrix}1&1&0\\1&1&1\\0&1&1\end{bmatrix}\)`, R`\(\det\mathbf K=1(1-1)-1(1-0)+0=-1\)`, '行列式是特征值的乘积，为负说明至少有一个负特征值'], a: R`特征值 \(1,\ 1\pm\sqrt2\)，最小的 \(-0.41\lt0\)，不半正定，不是合法核` },
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'f', label: '函数', opts: Object.keys(VK).map(k => [k, VK[k][0]]), val: 'box' }, { k: 'd', label: '相邻点间距', min: .2, max: 1.4, step: .1, val: .8 }],
        draw(g, s) {
          const n = 5, X = range(n, i => (i - 2) * s.d), k = VK[s.f][1], K = X.map(a => X.map(b => k(a, b))), e = eigSym(K), ev = Array.isArray(e) ? e[0] : e.w || e.d || e.values, m = Math.max(...K.flat().map(Math.abs)); g.line(.6, 7.35, 4.6, 7.35, { c: 'mut', w: 1.5 }); X.forEach((x, i) => g.dot(2.6 + x * .7, 7.35, { r: 6, c: 'blue', label: 'x_' + (i + 1), dy: -15 })); g.tex(2.6, 6.55, VK[s.f][2], { fs: 18 }); g.table(.1, 5.95, K.map(r => r.map(v => fmt(v))), { cw: 1, rh: .8, fs: 15, hl: (i, j) => K[i][j] < -1e-9 ? 'red' : K[i][j] > .5 * m ? 'gold' : null }); g.text(2.6, 1.6, '格拉姆矩阵 K', { bold: 1, c: 'mut' });
          const p = g.panel(.56, .06, 1, .92, { title: s.locked ? '特征值（先猜）' : 'K 的五个特征值', x: [0, 10], y: [-1.3, 5.2] }); p.line(0, 0, 10, 0, { c: 'ink', w: 2 }); if (s.locked) return; const mx = Math.max(...ev.map(Math.abs)); ev.forEach((v, i) => { const h = v / mx * (v < 0 ? Math.min(4.2, mx) : 4.2), H = Math.abs(h) < .03 ? .03 : v < 0 ? Math.max(-1.05, h) : h; p.rect(.5 + i * 1.9, Math.min(0, H), 1.3, Math.abs(H), { fill: v < -1e-9 ? 'red' : 'green', c: null, r: 3 }); const neg = v < -1e-9; p.text(1.15 + i * 1.9, neg ? Math.min(0, H) : Math.max(0, H), Math.abs(v) < 5e-4 ? '0.000' : fmt(v, 3), { bold: 1, dy: neg ? 13 : -12, c: neg ? 'red' : 'ink' }); }); s.r = Math.min(...ev);
        },
        info: s => s.r == null ? '' : s.r < -1e-9 ? `最小特征值 <b class="no">${fmt(s.r, 3)}</b> < 0：反例找到，<b>不是</b>合法核` : `这组点上没有负特征值。${s.f === 'rbf' || s.f === 'poly' ? '用拼装规则可以证明它永远合法。' : '但一组点没事不等于合法，换个间距再试。'}`
      },
      {
        sec: 'A 核技巧', title: 'RBF 核 SVM：边界想多弯就多弯',
        q: '把核装进 SVM，会画出什么样的边界？',
        body: R`最常用的是<b>RBF 核</b>（高斯核）：\[k(\mathbf x,\mathbf z)=\exp\!\Big(-\frac{\|\mathbf x-\mathbf z\|^2}{2\ell^2}\Big)\]离得近接近 1，离得远接近 0；\(\ell\) 是<b>长度尺度</b>。把对偶里的内积全换成 \(k\)，预测变成：\[f(\mathbf x)=\sum_{n\in SV}\alpha_ny_n\,k(\mathbf x_n,\mathbf x)+b\]\(\ell\) 太小：每个点只管自己脚下一小块，过拟合；\(\ell\) 太大：接近直线。\(\ell\) 和 \(C\) 要用验证集或交叉验证一起选。画面每次都真的重新训练。`,
        bodyS: '每个金圈里的点都是一盏灯，红点亮红光，蓝点亮蓝光，\\(\\ell\\) 是灯照得多远。所有光叠在一起，红蓝正好相抵的地方就是边界。<br>照得太近：每盏灯只照亮自己脚边，边界碎成一个个小圈，新来的点常落在黑影里。照得太远：光糊成一片，弯都拐不动了。',
        one: 'RBF-SVM 的边界由支持向量的"光斑"叠加出来。', next: '回归问题也能这样"核化"吗？',
        ex: { q: R`一维 RBF-SVM：支持向量 \(x_1=0\)（\(y=+1\)）和 \(x_2=2\)（\(y=-1\)），\(\alpha_1=\alpha_2=1\)，\(b=0\)，\(k=e^{-(x-z)^2}\)。判断 \(x=0.5\) 的类别，并求边界。`, s: [R`\(k(0,0.5)=e^{-0.25}=0.7788\)`, R`\(k(2,0.5)=e^{-2.25}=0.1054\)`, R`\(f=0.7788-0.1054=0.673\gt0\)`], a: R`判为 \(+1\)。两项相等时 \(|x-0|=|x-2|\)，边界在 \(x=1\)` },
        scene: '2d', view: { x: BX, y: BY }, knobs: [{ type: 'chips', k: 'm', label: '数据', opts: [['r', '圆环'], ['m', '月牙']], val: 'm' }, { k: 'll', label: '\\(\\log_{10}\\ell\\)', min: -1, max: .7, step: .1, val: 0 }, { k: 'lc', label: '\\(\\log_{10}C\\)', min: -1, max: 3, step: .5, val: 1 }],
        draw(g, s) {
          const [A, B] = s.m === 'r' ? [RING, RING2] : [MOON, MOON2], l = 10 ** s.ll, C = 10 ** s.lc, q = L.memo(s, 'm', [s.m, s.ll, s.lc], () => { const m = L.svm(A.X, sg(A.y), C, L.rbf(l), { it: 6000, tol: 1e-3 }); return { m, G: L.grid((x, y) => m.f([x, y]), BX, BY, 52), a: err(m.f, A), b: err(m.f, B) }; }); L.heat(g, q.G, { lo: -1.6, hi: 1.6, cm: L.pcm(g) }, 'rb'); L.contour(g, q.G, [-1], { c: 'blue', w: 2, dash: true }); L.contour(g, q.G, [1], { c: 'red', w: 2, dash: true }); L.contour(g, q.G, 0, { c: 'ink', w: 4 }); L.dots(g, A.X, A.y, { r: 5 }); q.m.sv.forEach(i => g.circle(...A.X[i], .13, { c: 'gold', w: 2.5 })); s.r = q; g.text(-3.25, 2.45, '实线 f = 0，虚线 f = ±1，金圈是支持向量', { align: 'left', bold: 1, fs: 13, tag: true });
        },
        info: s => s.r ? `\\(\\ell\\) = ${fmt(10 ** s.ll)}，C = ${(10 ** s.lc).toPrecision(2)}：支持向量 <b>${s.r.m.sv.length}</b>/80，训练错误 ${fmt(s.r.a * 100, 1)}%，新数据错误 <b class="no">${fmt(s.r.b * 100, 1)}%</b>` : ''
      },
      {
        sec: 'A 核技巧', title: '核岭回归：每个数据点一座小山',
        q: '回归也能核化吗？',
        body: R`岭回归（第 5 章）的最优解总能写成数据的加权和 \(\mathbf w=\boldsymbol\Phi^\top\boldsymbol\alpha\)。代进去，只剩内积 \(\mathbf K=\boldsymbol\Phi\boldsymbol\Phi^\top\)：\[\boldsymbol\alpha=(\mathbf K+\lambda\mathbf I)^{-1}\mathbf y,\qquad f(\mathbf x)=\sum_n\alpha_n\,k(\mathbf x_n,\mathbf x)\]每个数据点贡献一座核形状的小山，高度 \(\alpha_n\)，可正可负，加起来就是预测。解的方程从 \(M\times M\)（特征数）变成 \(N\times N\)（样本数），所以特征可以无穷多。<b>表示定理</b>说：带 L2 正则化的这类问题，解都长这样。`,
        bodyS: '沙滩上每个数据点堆一座小沙丘，都是同样的宽窄，高低不同，还允许挖坑。所有沙丘叠起来，形成一条起伏的地形，正好从各个点附近经过。<br>\\(\\ell\\) 决定沙丘多胖，\\(\\lambda\\) 决定堆沙有多<b>省力</b>：越省，地形越平，离点越远。拖动红点，看哪座沙丘在长高。',
        one: 'α = (K + λI)⁻¹y，预测是小山的叠加。', next: '预测有了，可它有多大把握？能不能连不确定性一起给出？',
        hard: R`对 \(\frac12\|\mathbf y-\boldsymbol\Phi\mathbf w\|^2+\frac\lambda2\|\mathbf w\|^2\) 求梯度并令零：\(\lambda\mathbf w=\boldsymbol\Phi^\top(\mathbf y-\boldsymbol\Phi\mathbf w)\)。令 \(\boldsymbol\alpha=\frac1\lambda(\mathbf y-\boldsymbol\Phi\mathbf w)\)，就有 \(\mathbf w=\boldsymbol\Phi^\top\boldsymbol\alpha\)。代回 \(\boldsymbol\alpha\) 的定义：\[\lambda\boldsymbol\alpha=\mathbf y-\boldsymbol\Phi\boldsymbol\Phi^\top\boldsymbol\alpha=\mathbf y-\mathbf K\boldsymbol\alpha\ \Rightarrow\ (\mathbf K+\lambda\mathbf I)\boldsymbol\alpha=\mathbf y\]预测 \(f(\mathbf x)=\mathbf w^\top\boldsymbol\phi(\mathbf x)=\sum_n\alpha_n\boldsymbol\phi(\mathbf x_n)^\top\boldsymbol\phi(\mathbf x)\)。`,
        ex: { q: R`数据 \(x=1,2\)，\(y=1,3\)，线性核 \(k=xz\)，\(\lambda=1\)。求 \(\boldsymbol\alpha\)，并和普通岭回归对比。`, s: [R`\(\mathbf K+\lambda\mathbf I=\begin{bmatrix}2&2\\2&5\end{bmatrix}\)，行列式 6`, R`\(\boldsymbol\alpha=\frac16\begin{bmatrix}5&-2\\-2&2\end{bmatrix}\begin{bmatrix}1\\3\end{bmatrix}=\begin{bmatrix}-1/6\\2/3\end{bmatrix}\)`, R`\(f(x)=x(-\frac16\cdot1+\frac23\cdot2)=\frac76x\)`], a: R`普通岭回归：\(w=\frac{1\cdot1+2\cdot3}{1+4+1}=\frac76\)，完全一致 ✓` },
        drag: '上下左右拖动红点', scene: '2d', view: VG, knobs: [{ k: 'l', label: '\\(\\ell\\)', min: .2, max: 2, step: .05, val: .7 }, { k: 'll', label: '\\(\\log_{10}\\lambda\\)', min: -4, max: 1, step: .5, val: -2 }], init(s) { s.P = [[-3.2, -.8], [-2.1, .9], [-1.2, 1.5], [0, .2], [1.1, -1.3], [2.4, -.4], [3.4, 1.1]]; },
        draw(g, s) {
          const k = L.rbf(s.l), lam = 10 ** s.ll, X = s.P.map(p => p[0]), K = X.map((a, i) => X.map((b, j) => k(a, b) + (i === j ? lam + 1e-9 : 0))), al = LA.solve(K, s.P.map(p => p[1])), f = x => sum(al.map((a, i) => a * k(X[i], x))); g.axes({ at: [-4.2, 0], xt: [-4, -2, 0, 2, 4], yt: [-2, -1, 0, 1, 2], xl: 'x' }); al.forEach((a, i) => g.clip(() => g.plot(x => a * k(X[i], x), -4.2, 4.2, { c: DC[i % 5], w: 1.6, area: 0, a: .75 }))); g.clip(() => g.plot(f, -4.2, 4.2, { c: 'blue', w: 4.5 })); s.P.forEach((p, i) => g.handle('p' + i, p, { c: 'red', r: 7 })); s.al = al;
        },
        info: s => s.al ? `\\(\\boldsymbol\\alpha\\) = (${s.al.map(v => fmt(v)).join(', ')})` : ''
      },
      {
        sec: 'B 高斯过程', title: '函数也能随机抽：GP 先验',
        g: { q: '假设函数很平滑。知道 f(0) = 1 后，对 f(0.1) 和 f(3) 的了解会怎样？', o: ['两个都和原来一样，一无所知', 'f(0.1) 和 f(3) 都会接近 1', 'f(0.1) 接近 1，f(3) 难说'], a: 2, why: '平滑意味着邻近的函数值高度相关，远处几乎不相关。这正是核函数描述的东西。' },
        why: ['只给一条曲线不够，还要知道哪里可信、哪里是瞎猜。', '直接在"函数"上放先验，贝叶斯更新后自带误差带。', '日常：天气预报给降水概率而不是一句"会下"｜工业现场：机器人模型在没到过的区域主动报告"没把握"'],
        q: '能不能对"整条函数"说概率？',
        body: R`<b>高斯过程</b>（GP）：任取有限个输入 \(x_1,\dots,x_n\)，函数值 \((f(x_1),\dots,f(x_n))\) 都服从多元高斯（第 4 章）：\[f\sim\mathcal{GP}(0,k),\qquad\mathrm{Cov}[f(x),f(x')]=k(x,x')\]核在这里是<b>协方差</b>：越近的点越相关，所以曲线平滑。协方差矩阵就是格拉姆矩阵，必须半正定，正好是合法核的条件。左图是抽出的几条函数；右图只看两个位置的函数值，抽 200 次：靠得近，点挤成斜线；离得远，散成圆。`,
        bodyS: '一根软绳两头不固定，随手一抖就是一种形状。左边是抖了几次的结果，都很平滑，但每次不同。<br>盯住绳子上两个位置，记下它们的高度，画成右边的一个点。两处挨得近，高度几乎一样，点排成<b>斜线</b>；隔得远，各跳各的，点散成一团。绳子越硬（\\(\\ell\\) 越大），远处也会跟着动。',
        one: 'GP：任意几个函数值都服从联合高斯，核是协方差。', next: '看到几个数据点后，哪些函数该被淘汰？',
        hard: R`和第 5 章的关系：若 \(f(\mathbf x)=\mathbf w^\top\boldsymbol\phi(\mathbf x)\)，\(\mathbf w\sim\mathcal N(\mathbf 0,\tau^2\mathbf I)\)，则 \(\mathbb E[f(\mathbf x)f(\mathbf x')]=\boldsymbol\phi(\mathbf x)^\top\mathbb E[\mathbf w\mathbf w^\top]\boldsymbol\phi(\mathbf x')=\tau^2\boldsymbol\phi(\mathbf x)^\top\boldsymbol\phi(\mathbf x')\)。所以贝叶斯线性回归就是核为 \(\tau^2\boldsymbol\phi^\top\boldsymbol\phi\) 的 GP。GP 把"权重上的先验"换成"函数上的先验"。<br>抽样方法：\(\mathbf K=\mathbf L\mathbf L^\top\)（Cholesky），\(\mathbf f=\mathbf L\mathbf z\)，\(\mathbf z\) 是标准正态。`,
        ex: { q: R`RBF 核 \(k=e^{-(x-x')^2/2}\)。写出 \(x=0,1,2\) 处函数值的协方差矩阵。`, s: [R`距离 0：\(1\)；距离 1：\(e^{-0.5}=0.607\)；距离 2：\(e^{-2}=0.135\)`], a: R`\(\begin{bmatrix}1&0.607&0.135\\0.607&1&0.607\\0.135&0.607&1\end{bmatrix}\)` },
        scene: '2d', view: V, knobs: [{ k: 'l', label: '\\(\\ell\\)', min: .3, max: 3, step: .1, val: 1 }, { k: 'd', label: '两个位置的距离', min: .1, max: 4, step: .1, val: .6 }, { type: 'button', label: '重新抽一批', on(s) { s.sd = (s.sd || 1) + 1; } }],
        draw(g, s, t) {
          const k = L.rbf(s.l), q = L.memo(s, 'd', [s.l, s.sd || 1], () => draws([], k, { mu: () => 0 }, 5, 40 + (s.sd || 1))), xa = -1.5, xb = xa + s.d, p = L.P(g, [0, 0, .62, 1], { title: s.locked ? '从先验抽一条函数' : '从先验抽出的五条函数', x: [-4, 4], y: [-3.3, 3.3], at: [-4, 0], xt: [-3, -2, -1, 0, 1, 2, 3], yt: [-2, 0, 2], xl: 'x' }); p.rect(-4, -2, 8, 4, { fill: 'gray', fa: .12, c: null, r: 0 }); q.slice(0, s.locked ? 1 : 5).forEach((c, i) => { const n = Math.max(2, Math.round(LA.seg(t, i * .25, 1.2 + i * .25) * 61)); p.path(c.slice(0, n), { c: DC[i], w: 3 }); }); if (s.locked) return; const at = (c, x) => { const u = (x + 4) / 8 * 60, i = clamp(Math.floor(u), 0, 59); return lerp(c[i][1], c[i + 1][1], u - i); }; [[xa, 'blue', 'A'], [xb, 'red', 'B']].forEach(([x, c, n]) => { p.line(x, -3.2, x, 3.2, { c, dash: true, w: 2 }); p.text(x, -3.05, n, { c, bold: 1, fs: 16, dx: c === 'red' ? 11 : -11 }); q.forEach(z => p.dot(x, at(z, x), { r: 4, c })); });
          const rho = k(0, s.d), S = [[1, rho], [rho, 1]], Z = s.z || (s.z = (() => { const r = rng(8); return range(200, () => [r.n(), r.n()]); })()), h = g.panel(.65, .2, 1, .8, { title: 'f(A) 与 f(B)，抽 200 次', x: [-3.2, 3.2], y: [-3.2, 3.2], free: false }); h.line(-3.2, 0, 3.2, 0, { c: 'line' }); h.line(0, -3.2, 0, 3.2, { c: 'line' }); h.clip(() => Z.forEach(z => h.dot(z[0], rho * z[0] + Math.sqrt(1 - rho * rho) * z[1], { r: 2.4, c: 'purple', a: .55 }))); h.cov([0, 0], S, 2, { c: 'ink', w: 2.5 }); h.text(2.9, 0, 'f(A)', { c: 'blue', bold: 1, dy: 14, dx: -6 }); h.text(0, 2.95, 'f(B)', { c: 'red', bold: 1, dx: 24 }); s.r = rho;
        },
        info: s => s.r == null ? '' : `相关系数 \\(k(A,B)=e^{-d^2/2\\ell^2}\\) = <b class="no">${fmt(s.r, 3)}</b>。灰带是先验的 ±2σ`
      },
      {
        sec: 'B 高斯过程', title: 'GP 后验：看到数据，淘汰函数',
        q: '看到几个数据点后，预测变成什么？',
        body: R`训练点的值 \(\mathbf y\) 和新点的值 \(f_*\) 一起服从高斯，用第 4 章的<b>条件分布公式</b>，直接得到：\[\mu_*=\mathbf k_*^\top\mathbf K^{-1}\mathbf y,\qquad\sigma_*^2=k(x_*,x_*)-\mathbf k_*^\top\mathbf K^{-1}\mathbf k_*\]\(\mathbf k_*\) 是新点与各训练点的核值。<ul><li>均值：和核岭回归同形，数据的加权和</li><li>方差：先验方差减去"数据带来的信息"，<b>和 \(\mathbf y\) 无关</b></li></ul>训练点上方差为 0；离数据远了，均值回到 0，方差回到先验。点空白处加数据。`,
        bodyS: '先准备一大堆形状各异的软绳。墙上钉一颗钉子，不经过钉子的绳子全部扔掉。再钉一颗，再扔一批。<br>钉子附近，剩下的绳子都挤在一起，<b>很有把握</b>；两颗钉子中间，绳子鼓成一个肚子；离钉子远的地方，绳子爱怎么飘就怎么飘。蓝色的带子就是"剩下的绳子大多在这里"。',
        one: 'GP 后验 = 高斯条件分布：均值加权，方差变小。', next: '测量总有误差，模型该怎么对待？',
        hard: R`联合分布：\(\begin{bmatrix}\mathbf y\\f_*\end{bmatrix}\sim\mathcal N\!\left(\mathbf 0,\begin{bmatrix}\mathbf K&\mathbf k_*\\\mathbf k_*^\top&k_{**}\end{bmatrix}\right)\)。第 4 章的条件公式 \(\boldsymbol\mu_{a|b}=\boldsymbol\mu_a+\boldsymbol\Sigma_{ab}\boldsymbol\Sigma_{bb}^{-1}(\mathbf x_b-\boldsymbol\mu_b)\)，取 \(a=f_*,\ b=\mathbf y\)，均值全为 0，就得到 \(\mu_*\)；\(\sigma_*^2=\Sigma_{aa}-\boldsymbol\Sigma_{ab}\boldsymbol\Sigma_{bb}^{-1}\boldsymbol\Sigma_{ba}\)。`,
        ex: { q: R`一个数据点 \(x_1=0,\ y_1=1\)，核 \(k=e^{-(x-x')^2/2}\)，无噪声。求 \(x_*=1\) 和 \(x_*=3\) 处的预测。`, s: [R`\(\mathbf K=1\)；\(x_*=1\)：\(k_*=e^{-0.5}=0.607\)`, R`\(\mu_*=0.607\times1\times1=0.607\)，\(\sigma_*^2=1-0.607^2=0.632\)`, R`\(x_*=3\)：\(k_*=e^{-4.5}=0.011\)，\(\mu_*=0.011\)，\(\sigma_*^2=0.9999\)`], a: R`\(x_*=1\)：\(0.61\pm1.59\)（±2σ）；\(x_*=3\) 几乎就是先验，数据够不着` },
        drag: '轻点图里的空白处加点（最多 9 个）；按住红点拖动', scene: '2d', view: VG, knobs: [{ k: 'l', label: '\\(\\ell\\)', min: .3, max: 2.5, step: .1, val: 1 }, { type: 'button', label: '清空数据', on(s) { s.P = []; } }, { type: 'button', label: '恢复两个点', on(s) { s.P = [[-1.8, -.7], [.6, 1.2]]; } }], init(s) { s.P = [[-1.8, -.7], [.6, 1.2]]; },
        tap(g, s, [x, y]) { if (s.P.length < 9 && s.P.every(p => Math.abs(p[0] - x) > .12)) s.P.push([clamp(x, -4, 4), clamp(y, -2.8, 2.8)]); },
        draw(g, s) {
          const k = L.rbf(s.l), X = s.P.map(p => p[0]), Y = s.P.map(p => p[1]), q = L.memo(s, 'q', [s.l, X, Y], () => { const q = post(X, Y, k, .02); q.D = draws(X, k, q.m, 4, 21); return q; }); g.axes({ at: [-4.2, 0], xt: [-4, -2, 0, 2, 4], yt: [-2, -1, 0, 1, 2], xl: 'x' }); band(g, q); q.D.forEach((c, i) => g.clip(() => g.path(c, { c: DC[i], w: 1.6, a: .8 }))); s.P.forEach((p, i) => g.handle('p' + i, p, { c: 'red', r: 7 })); g.text(-4.05, 2.85, '蓝线 μ，蓝带 ±2σ，细线是从后验抽的函数', { align: 'left', bold: 1, fs: 13, tag: true }); s.r = q; s.N = X.length;
        },
        info: s => { if (!s.r) return ''; const i = s.r.sd.indexOf(Math.max(...s.r.sd)); return `${s.N} 个数据点。最没把握的地方 x ≈ ${fmt(s.r.xs[i], 1)}，σ = <b class="no">${fmt(s.r.sd[i])}</b>`; }
      },
      {
        sec: 'B 高斯过程', title: '观测带噪声时',
        g: { q: '14 个带噪声的测量值。如果告诉 GP"测量没有误差"，曲线会怎样？', o: ['更准，因为更信任手上的数据', '为了穿过每个点来回猛拐，两点之间还可能冲过头', '变成一条直线，抹掉起伏'], a: 1, why: '它把噪声也当成真实起伏去解释，和第 5 章的高次多项式犯同一个毛病。' },
        q: '测量有误差时怎么改公式？',
        body: R`观测值 \(y=f(x)+\varepsilon\)，\(\varepsilon\sim\mathcal N(0,\sigma_n^2)\)。只有训练点自己的方差多了 \(\sigma_n^2\)，所以对角线上加一项：\[\mu_*=\mathbf k_*^\top(\mathbf K+\sigma_n^2\mathbf I)^{-1}\mathbf y\]\[\sigma_*^2=k_{**}-\mathbf k_*^\top(\mathbf K+\sigma_n^2\mathbf I)^{-1}\mathbf k_*\]和核岭回归一比：均值完全相同，\(\lambda=\sigma_n^2\)。GP 多给了误差带。注意两种不确定：\(\sigma_*^2\) 是<b>函数值</b>的，会随数据减少；预测<b>下一次测量</b>还要再加 \(\sigma_n^2\)，那一份永远减不掉。`,
        bodyS: '用一把<b>抖动的尺子</b>量了 14 次。要是硬说尺子绝对准，画出来的线就得上蹿下跳去迁就每个点。承认尺子会抖，线就从点群中间平稳穿过。<br>颜色浓的带子：真实曲线大概在哪，量得越多越窄。颜色淡的带子：下一次量出来的数会落在哪，尺子抖多少，它至少就有多宽。',
        one: '噪声只加在对角线：K + σₙ²I，等价于岭回归的 λ。', next: 'ℓ 和 σₙ 该取多少？能让数据自己说话吗？',
        ex: { q: R`上一步的例子加上噪声 \(\sigma_n^2=0.25\)。求 \(x_*=1\) 处函数值的均值、方差，以及下一次测量的方差。`, s: [R`\(\mathbf K+\sigma_n^2=1.25\)`, R`\(\mu_*=0.607/1.25=0.485\)`, R`\(\sigma_*^2=1-0.368/1.25=0.706\)`, R`测量：\(0.706+0.25=0.956\)`], a: R`均值 0.485，函数方差 0.706，测量方差 0.956。比无噪声时更保守` },
        scene: '2d', view: VG, knobs: [{ k: 'sn', label: '噪声 \\(\\sigma_n\\)', min: .02, max: 1.2, step: .02, val: .3 }, { k: 'n', label: '用几个数据点', min: 2, max: 14, step: 1, val: 14 }],
        draw(g, s) {
          const n = s.locked ? 14 : s.n, id = range(n, i => (i * 5) % 14), X = id.map(i => ND.X[i]), Y = id.map(i => ND.Y[i]); g.axes({ at: [-4.2, 0], xt: [-4, -2, 0, 2, 4], yt: [-2, -1, 0, 1, 2], xl: 'x' }); if (!s.locked) { const q = L.memo(s, 'q', [s.sn, n], () => post(X, Y, L.rbf(.95), s.sn)); band(g, q, { sn: s.sn, fa: .1, mean: false }); band(g, q, { fa: .24 }); g.clip(() => g.plot(x => 1.3 * Math.sin(1.5 * x) * Math.exp(-.02 * x * x), -4, 4, { c: 'green', w: 2, dash: true })); g.text(-4.05, 2.85, '浓带：函数 f；淡带：下一次测量 y；绿虚线：真实函数', { align: 'left', bold: 1, fs: 13, tag: true }); s.r = q; } X.forEach((x, i) => g.dot(x, Y[i], { r: 6, c: 'red', ring: 'white' }));
        },
        info: s => s.r ? `曲线离数据点的平均距离 ${fmt(mean(range(s.n, i => (i * 5) % 14).map(i => Math.abs(s.r.m.mu(ND.X[i]) - ND.Y[i]))))}，中间处函数 σ = <b class="no">${fmt(s.r.sd[48], 3)}</b>` : '',
        note: '造数据时用的真实噪声是 σₙ = 0.3，ℓ 固定为 0.95。'
      },
      {
        sec: 'B 高斯过程', title: '边缘似然：让数据自己选 ℓ 和 σₙ',
        q: 'ℓ 和 σₙ 没有标准答案，怎么选？',
        body: R`问一个问题：在这组超参数下，抽到手上这批数据的概率有多大？\(\mathbf y\sim\mathcal N(\mathbf 0,\mathbf K_y)\)，\(\mathbf K_y=\mathbf K+\sigma_n^2\mathbf I\)，取对数：\[\ln p(\mathbf y)=\underbrace{-\tfrac12\mathbf y^\top\mathbf K_y^{-1}\mathbf y}_{\text{拟合}}\ \underbrace{-\tfrac12\ln|\mathbf K_y|}_{\text{复杂度}}-\tfrac N2\ln2\pi\]第一项奖励解释得好，第二项惩罚太灵活（能产生的数据种类越多，分到手上这批的概率越少）。两者自动平衡，叫<b>边缘似然</b>，不用另留验证集。对 \(\ln\ell,\ln\sigma_n\) 用梯度爬到最高点即可，但可能有多个峰。`,
        bodyS: '三个人事后解释比赛结果。第一个什么都能解释，换个结果他也说得通，等于没说。第二个死板，解释不了眼前的事。第三个的理论<b>恰好</b>只允许这类结果，最值得信。<br>左边是地形图，越绿得分越高，拖旋钮移动金点；右边看这组设定画出的曲线。',
        one: '边缘似然 = 拟合好 − 太灵活的惩罚，取最大。', next: '核的形状本身呢？不同的核表达什么样的假设？',
        ex: { q: R`只有一个数据 \(y=2\)，模型 \(y\sim\mathcal N(0,s)\)，\(s=\sigma_f^2+\sigma_n^2\)。比较 \(s=1,4,16\) 的对数边缘似然。`, s: [R`\(\ln p=-\frac{y^2}{2s}-\frac12\ln s-0.919\)`, R`\(s=1\)：\(-2-0-0.919=-2.92\)（拟合差）`, R`\(s=4\)：\(-0.5-0.693-0.919=-2.11\)`, R`\(s=16\)：\(-0.125-1.386-0.919=-2.43\)（太灵活）`], a: R`\(s=4=y^2\) 最好：不大不小，刚好解释得了` },
        scene: '2d', view: V, knobs: [{ k: 'a', label: '\\(\\ln\\ell\\)', min: -1.6, max: 1.6, step: .1, val: -1.1 }, { k: 'c', label: '\\(\\ln\\sigma_n\\)', min: -3, max: .6, step: .1, val: -2.4 }, { type: 'button', label: '自己爬到山顶', on(s) { s.go = true; } }],
        draw(g, s, t, dt) {
          const F = (a, c) => L.gp(ND.X, ND.Y, L.rbf(Math.exp(a)), Math.exp(c)), G = LG || (LG = L.grid((a, c) => Math.max(-90, F(a, c).lml), [-1.7, 1.7], [-3.1, .7], 42, 40)); if (s.go) { const h = .02, da = (F(s.a + h, s.c).lml - F(s.a - h, s.c).lml) / (2 * h), dc = (F(s.a, s.c + h).lml - F(s.a, s.c - h).lml) / (2 * h), n = Math.hypot(da, dc), k = Math.min(.05 * n, 1.1) / (n + 1e-9) * Math.min(dt, .05); s.a = clamp(s.a + da * k, -1.6, 1.6); s.c = clamp(s.c + dc * k, -3, .6); if (n < .15) s.go = false; }
          const p = L.P(g, [0, 0, .5, 1], { title: '对数边缘似然（越绿越高）', x: [-1.7, 1.7], y: [-3.1, .7], xt: [-1, 0, 1], yt: [-3, -2, -1, 0], xl: 'ln ℓ', yl: 'ln σₙ' }); L.hp(p, G, 'green', .7, 1.6, 0, { lo: -60, hi: -14.6 }); L.contour(p, G, [-50, -40, -30, -25, -20, -17, -15.3], { c: 'white', w: 1.5 }); p.dot(s.a, s.c, { r: 9, c: 'gold', ring: 'ink' }); const q = L.memo(s, 'q', [s.a, s.c], () => post(ND.X, ND.Y, L.rbf(Math.exp(s.a)), Math.exp(s.c))), m = q.m;
          const h = L.P(g, [.52, 0, 1, .52], { title: '这组超参数画出的曲线', x: [-4, 4], y: [-3, 3], at: [-4, 0], xt: [-2, 0, 2], yt: [-2, 0, 2] }); band(h, q); h.clip(() => ND.X.forEach((x, i) => h.dot(x, ND.Y[i], { r: 5, c: 'red', ring: 'white' }))); const b = g.panel(.52, .55, 1, 1, { title: '两项相加（省略常数项）', x: [-50, 30], y: [0, 3.2] }); b.line(0, 0, 0, 3.1, { c: 'mut', w: 1.5 }); [['拟合', m.fit, 'blue'], ['复杂度', m.cx, 'orange'], ['合计', m.fit + m.cx, 'green']].forEach(([n, v, c], i) => { const y = 2.25 - i, w = clamp(v, -49, 29); b.rect(Math.min(0, w), y, Math.abs(w), .6, { fill: c, c: null, r: 3 }); b.text(v < 0 ? 0 : w, y + .3, `${n} ${fmt(v, 1)}`, { bold: 1, align: 'left', dx: 8, c }); }); s.r = q;
        },
        info: s => s.r ? `\\(\\ell\\) = ${fmt(Math.exp(s.a))}，\\(\\sigma_n\\) = ${fmt(Math.exp(s.c))}：对数边缘似然 <b class="no">${fmt(s.r.m.lml)}</b>。全图最高约 −14.65，在 ℓ ≈ 0.95、σₙ ≈ 0.37` : ''
      },
      {
        sec: 'C 用起来', title: '换核就是换假设',
        g: { q: '26 个数据点有上升趋势，还有周期波动。用 RBF 核的 GP 预测很远的将来，会怎样？', o: ['回到 0，误差带张开', '顺着数据里的上升趋势和周期波动，照原样一直延续下去', '一直停在最后一个值'], a: 0, why: '离数据几个 ℓ 之后，RBF 核值接近 0，数据帮不上忙，只剩先验：均值 0，方差最大。' },
        why: ['核决定了模型在没见过的地方怎么猜。', '把知识写进核：有趋势加线性核，有周期加周期核。', '日常：知道有春节，才预测得准客流｜工业现场：刀具磨损 = 缓慢上升 + 随转速的周期波动'],
        q: '核的形状表达了什么假设？',
        body: R`每种核都是一种信念：<ul><li>RBF：平滑，远处不相关</li><li>线性 \(\sigma_0^2+\sigma_1^2xx'\)：函数是直线</li><li>周期 \(\exp\!\big(-2\sin^2(\pi(x-x')/p)/\ell^2\big)\)：每隔 \(p\) 重复</li></ul>相加表示"两种成分叠加"，相乘表示"同时满足才算像"，都仍是合法核。灰色区域没有数据，全靠核<b>外推</b>。四种核的训练点都一样，外推天差地别。选核时也可以比较边缘似然。`,
        bodyS: '同一段历史，四个人来预测未来。第一个只相信"昨天和今天差不多"，时间一长就说"不知道"。第二个只看趋势，画条直线。第三个只相信轮回，不承认上涨。第四个说"<b>一边涨一边轮回</b>"，猜得最准。<br>没有数据的地方，答案来自你一开始的信念，这个信念就是核。',
        one: '核 = 对函数形状的假设，外推全靠它。', next: 'GP 知道自己哪里没把握，这能拿来干什么？',
        ex: { q: R`判断 \(k(x,z)=3xz+2e^{-(x-z)^2}\cos(x-z)\) 是不是合法核（\(x,z\) 是数）。`, s: [R`\(xz\) 合法，乘正数 3 仍合法`, R`\(e^{-(x-z)^2}\) 是 RBF，合法`, R`\(\cos(x-z)=\cos x\cos z+\sin x\sin z\)，即 \(\boldsymbol\phi=(\cos x,\sin x)\)，合法`, '合法核相乘合法，乘 2 合法，两部分相加合法'], a: '合法' },
        scene: '2d', view: { x: [-.4, 10.4], y: [-3.6, 4.2], free: true }, knobs: [{ type: 'chips', k: 'k', label: '核', opts: Object.keys(KS).map(k => [k, KS[k][0]]), val: 'rbf' }],
        draw(g, s) {
          const xs = range(121, i => i / 12); g.rect(6, -3.5, 4.3, 7.6, { fill: 'gray', fa: .13, c: null, r: 0 }); g.axes({ at: [-.2, 0], xt: [0, 2, 4, 6, 8, 10], yt: [-3, -2, -1, 0, 1, 2, 3], xl: 'x' }); g.text(8.1, 3.8, '没有数据，靠外推', { bold: 1, c: 'mut' }); if (!s.locked) { const q = L.memo(s, 'q', [s.k], () => { const q = post(TD.X, TD.Y, KS[s.k][1], .12, xs), f = range(41, i => 6 + i / 10); q.e = Math.sqrt(mean(f.map(x => (q.m.mu(x) - HF(x)) ** 2))); return q; }); band(g, q); g.plot(HF, 0, 10, { c: 'green', w: 2, dash: true }); s.r = q; } TD.X.forEach((x, i) => g.dot(x, TD.Y[i], { r: 5, c: 'red', ring: 'white' }));
        },
        info: s => s.r ? `灰区里和真实函数（绿虚线）的均方根误差 <b class="no">${fmt(s.r.e)}</b>，对数边缘似然 ${fmt(s.r.m.lml, 1)}` : '',
        note: '周期 p = 1.6 按已知处理，其他超参数也事先固定；实际中它们由边缘似然一起学出来。'
      },
      {
        sec: 'C 用起来', title: '下一次量哪里？再看代价',
        q: 'GP 知道哪里没把握，这能拿来干什么？',
        body: R`方差公式不含 \(\mathbf y\)，所以<b>还没测</b>就知道测哪里最值：挑 \(\sigma_*\) 最大的位置，叫<b>主动学习</b>。想找最高点而不是学整条曲线，就挑"均值高又没把握"的地方，叫贝叶斯优化。<br>代价：解 \(N\times N\) 方程要 \(O(N^3)\) 时间、\(O(N^2)\) 内存。N 从 1000 变成 10000，时间约 1000 倍。<table><tr><th>方法</th><th>适合</th></tr><tr><td>GP</td><td>数据少而贵，需要误差带</td></tr><tr><td>核 SVM</td><td>中等规模分类，只存支持向量</td></tr><tr><td>神经网络</td><td>数据多，特征要自己学（第 10 章）</td></tr></table>`,
        bodyS: '用探针量一条起伏的管道，每量一次都很贵。瞎戳，常常戳在已经清楚的地方。聪明的做法是每次都戳<b>带子最胖</b>的地方，因为那里最不清楚。<br>左边看机器一次次挑位置，带子一截截收窄；右边两条线比较误差：金线是聪明地挑，灰线是随便挑 30 遍的平均。',
        one: 'GP 能指出下一次该量哪里；代价是 O(N³)。', next: '核要人来选。能不能让机器自己学出好特征？',
        scene: '2d', view: V, knobs: L.btns('量一次'),
        draw(g, s, t) {
          const A = act(), i = L.play(s, t, .8, 12), q = A.a.Q[i], j = A.mx(q), p = L.P(g, [0, 0, .62, 1], { title: `已经量了 ${i} 次`, x: [-4, 4], y: [-2.8, 2.8], at: [-4, 0], xt: [-2, 0, 2], yt: [-2, -1, 0, 1, 2], xl: 'x' }); band(p, q); p.plot(FT, -4, 4, { c: 'green', w: 2, dash: true }); A.a.X.slice(0, i).forEach((x, n) => p.dot(x, A.a.Y[n], { r: n === i - 1 ? 8 : 5.5, c: 'red', ring: n === i - 1 ? 'ink' : 'white' })); if (i < 12) { const x = i ? q.xs[j] : 0; p.line(x, -2.7, x, 2.7, { c: 'gold', w: 3, dash: true }); p.text(clamp(x, -3.2, 3.2), -2.5, '下一次量这里', { c: 'gold', bold: 1, tag: true }); }
          const h = L.P(g, [.65, .1, 1, .8], { title: '和真实函数的误差', x: [0, 12.4], y: [0, 1.1], xt: [0, 4, 8, 12], yt: [0, .5, 1], xl: '次数', yn: 1 }); h.path(A.re.map((v, n) => [n, v]), { c: 'gray', w: 3 }); h.path(A.a.E.slice(0, i + 1).map((v, n) => [n, v]), { c: 'gold', w: 4 }); h.dot(i, A.a.E[i], { r: 7, c: 'gold', ring: 'ink' }); h.text(9.2, A.re[9], '随机挑', { c: 'mut', bold: 1, dy: -18 }); s.r = [i, A.a.E[i], A.re[i]];
        },
        info: s => s.r ? `量 ${s.r[0]} 次后误差：挑最没把握的 <b style="color:#b7791f">${fmt(s.r[1], 3)}</b>，随机挑（30 次平均）${fmt(s.r[2], 3)}` : ''
      }
    ],
    quiz: [
      { q: R`核技巧能用的前提是？`, o: ['数据必须线性可分', '特征维数小于样本数', '算法里的数据只以内积形式出现', '标签必须是 ±1'], a: 2, e: R`只要算法能写成只含 \(\mathbf x_n^\top\mathbf x_m\) 的形式，就能把内积换成 \(k(\mathbf x_n,\mathbf x_m)\)，回归、分类、PCA 都行。` },
      { q: '下面哪个不是合法的核（x、z 是向量）？', o: [R`\((\mathbf x^\top\mathbf z+1)^3\)`, R`\(-\,\mathbf x^\top\mathbf z\)`, R`\(e^{-\|\mathbf x-\mathbf z\|^2}+5\)`, R`\(2\,\mathbf x^\top\mathbf z\)`], a: 1, e: R`取一个非零点，\(k(\mathbf x,\mathbf x)=-\|\mathbf x\|^2\lt0\)，\(1\times1\) 的格拉姆矩阵就已经不是半正定。其他几个都能用拼装规则得到。` },
      { q: R`RBF 核 SVM 训练错误 0%，验证错误 30%，几乎所有训练点都是支持向量。最可能的原因？`, o: [R`\(\ell\) 太小`, R`\(\ell\) 太大`, '没有加偏置', '训练点太多'], a: 0, e: '每个点只影响自己附近一小块，模型把训练点背了下来。应加大 ℓ 或减小 C。' },
      { q: R`无噪声 GP 中，把训练标签 \(\mathbf y\) 全部乘以 2，某个新点的预测方差会？`, o: ['变成 2 倍', '变成 4 倍', '变成一半', '不变'], a: 3, e: R`\(\sigma_*^2=k_{**}-\mathbf k_*^\top\mathbf K^{-1}\mathbf k_*\) 里没有 \(\mathbf y\)。超参数固定时，方差只取决于输入的位置。均值会变成 2 倍。` },
      { q: R`GP 回归的噪声 \(\sigma_n^2\) 对应核岭回归里的哪个量？`, o: [R`核函数里控制弯曲程度的长度尺度 \(\ell\)`, R`正则强度 \(\lambda\)`, R`对偶权重向量 \(\boldsymbol\alpha\)`, '样本数量 N'], a: 1, e: R`两者的均值都是 \(\mathbf k_*^\top(\mathbf K+c\,\mathbf I)^{-1}\mathbf y\)，\(c\) 分别叫 \(\sigma_n^2\) 和 \(\lambda\)。` },
      { q: '边缘似然里的 −½ln|K| 这一项起什么作用？', o: ['惩罚过于灵活、什么数据都能解释的模型', '衡量模型在训练点上的误差', '保证核矩阵可逆', '让预测出来的曲线更平滑'], a: 0, e: R`\(|\mathbf K|\) 大表示这个先验能产生的数据种类很多，分到手上这批数据的概率就少。它与拟合项拉锯，自动防止过拟合。` }
    ],
    drills: [
      { q: R`\(x,z\) 是数，\(k(x,z)=(1+xz)^2\)。写出对应的 \(\boldsymbol\phi\)，并用 \(x=2,z=3\) 验证。`, en: R`\(x,z\) are scalars and \(k(x,z)=(1+xz)^2\). Write down the corresponding \(\boldsymbol\phi\) and verify it for \(x=2,z=3\).`, s: [R`展开：\(1+2xz+x^2z^2\)`, R`每一项拆成"x 的函数 × z 的同一个函数"：\(1\cdot1+(\sqrt2x)(\sqrt2z)+x^2z^2\)`, R`\(k(2,3)=7^2=49\)；\(\boldsymbol\phi(2)=(1,2\sqrt2,4)\)，\(\boldsymbol\phi(3)=(1,3\sqrt2,9)\)，内积 \(1+12+36\)`], a: R`\(\boldsymbol\phi(x)=(1,\sqrt2x,x^2)\)，两边都是 49` },
      { q: R`判断是否合法并说明理由（\(\mathbf x,\mathbf z\) 是向量）：(a) \(\mathbf x^\top\mathbf z+(\mathbf x^\top\mathbf z)^2\)；(b) \(5-\mathbf x^\top\mathbf z\)；(c) \(\exp(\mathbf x^\top\mathbf z)\)；(d) \(\|\mathbf x-\mathbf z\|^2\)。`, en: R`Decide whether each of the following is a valid kernel and justify your answer (\(\mathbf x,\mathbf z\) are vectors): (a) \(\mathbf x^\top\mathbf z+(\mathbf x^\top\mathbf z)^2\); (b) \(5-\mathbf x^\top\mathbf z\); (c) \(\exp(\mathbf x^\top\mathbf z)\); (d) \(\|\mathbf x-\mathbf z\|^2\).`, s: ['(a) 合法核的积合法，和合法', R`(b) 取 \(\|\mathbf x\|^2=9\) 的一个点：\(k(\mathbf x,\mathbf x)=-4\lt0\)`, R`(c) 泰勒展开 \(\sum_j(\mathbf x^\top\mathbf z)^j/j!\)，是合法核的正系数和（极限）`, R`(d) 取两个距离为 1 的点：\(\mathbf K=\begin{bmatrix}0&1\\1&0\end{bmatrix}\)，特征值 \(\pm1\)`], a: '(a)(c) 合法，(b)(d) 不合法' },
      { q: R`无噪声 GP，\(k=e^{-(x-x')^2/2}\)，数据 \((0,1)\) 和 \((2,-1)\)。求 \(x_*=1\) 的预测均值和方差。`, en: R`Noise-free GP with \(k=e^{-(x-x')^2/2}\) and data \((0,1)\) and \((2,-1)\). Compute the predictive mean and variance at \(x_*=1\).`, s: [R`\(\mathbf K=\begin{bmatrix}1&0.135\\0.135&1\end{bmatrix}\)，\(\mathbf k_*=(0.607,0.607)^\top\)`, R`\(\mathbf k_*\) 是 \(\mathbf K\) 的特征向量（两分量相等），特征值 \(1.135\)，所以 \(\mathbf K^{-1}\mathbf k_*=\mathbf k_*/1.135\)`, R`\(\mu_*=\frac{0.607}{1.135}(1-1)=0\)`, R`\(\sigma_*^2=1-\frac{2\times0.368}{1.135}\)`], a: R`\(\mu_*=0,\ \sigma_*^2=0.352\)。两边的证据相互抵消，但方差照样变小` },
      { q: R`从 \(\boldsymbol\alpha=(\mathbf K+\lambda\mathbf I)^{-1}\mathbf y\) 说明：样本数 N = 200、二次特征数 M = 5050 时，核形式比原始岭回归省多少？N = 100000、M = 10 时呢？`, en: R`Starting from \(\boldsymbol\alpha=(\mathbf K+\lambda\mathbf I)^{-1}\mathbf y\), explain how much the kernel form saves compared with primal ridge regression when the number of samples is N = 200 and the number of quadratic features is M = 5050. What about N = 100000 and M = 10?`, s: [R`原始形式解 \(M\times M\) 方程，约 \(M^3\)；核形式解 \(N\times N\)，约 \(N^3\)`, R`第一种：\(5050^3/200^3=(25.25)^3\approx1.6\times10^4\)`, R`第二种：\(N^3=10^{15}\)，而 \(M^3=10^3\)，再加上组成 \(\boldsymbol\Phi^\top\boldsymbol\Phi\) 的 \(NM^2=10^7\)`], a: '第一种核形式约快 1.6 万倍；第二种应该用原始形式，核矩阵连内存都放不下' }
    ],
    summary: [
      { t: '核技巧', d: '不升维，直接算高维内积', f: R`k(\mathbf x,\mathbf z)=\boldsymbol\phi(\mathbf x)^\top\boldsymbol\phi(\mathbf z)` },
      { t: '合法核', d: '任何点组的格拉姆矩阵都半正定', f: R`\mathbf a^\top\mathbf K\mathbf a\ge0` },
      { t: '核岭回归', d: '每个数据点一座小山', f: R`\boldsymbol\alpha=(\mathbf K+\lambda\mathbf I)^{-1}\mathbf y` },
      { t: 'GP 均值', d: '数据的加权和', f: R`\mu_*=\mathbf k_*^\top(\mathbf K+\sigma_n^2\mathbf I)^{-1}\mathbf y` },
      { t: 'GP 方差', d: '先验减去信息，与 y 无关', f: R`k_{**}-\mathbf k_*^\top(\mathbf K+\sigma_n^2\mathbf I)^{-1}\mathbf k_*` },
      { t: '边缘似然', d: '拟合与复杂度自动平衡', f: R`-\tfrac12\mathbf y^\top\mathbf K_y^{-1}\mathbf y-\tfrac12\ln|\mathbf K_y|` }
    ],
    read: [
      { b: 'bishop', s: '6.1–6.2 节、6.4 节', t: '读对偶表示、怎样构造核，以及高斯过程回归' },
      { b: 'pml1', s: '17.1–17.2 节', t: '读 Mercer 核和高斯过程' }
    ]
  });
})();
