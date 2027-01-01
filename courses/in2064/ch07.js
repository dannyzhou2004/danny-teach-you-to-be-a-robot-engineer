/* IN2064 第 7 章：优化与随机搜索。梯度下降、学习率、凸性、条件数、牛顿法、SGD、动量/Adam、随机重启、模拟退火、进化策略 */
(function () {
  const L = LIB_in2064, { fmt, rng, range, sum, mean, clamp, solve, seg } = LA, V = { x: [0, 10], y: [0, 8] }, BX = [-3.4, 3.4], BY = [-2.7, 2.7];
  const num = (f, w, h = 1e-5) => w.map((_, i) => { const a = w.slice(), b = w.slice(); a[i] += h; b[i] -= h; return (f(a) - f(b)) / (2 * h); });
  const gmap = (g, G, lv, c = 'green', hi) => { if (!G.lh) { const v = G.V.flat(); G.lh = [Math.min(...v), Math.max(...v)]; } L.hp(g, G, c, .55, .5, 0, { lo: G.lh[0], hi: hi == null ? G.lh[1] : hi }); L.contour(g, G, lv, { c: 'white', w: 1.6, a: .8 }); };
  /* 1 维：很多坑 */
  const bf = x => .05 * (x - 1.3) ** 2 + .5 * Math.sin(2.1 * x + 1.3) + .45 * Math.sin(4.7 * x) + 1.1, bg = x => (bf(x + 1e-5) - bf(x - 1e-5)) / 2e-5;
  const down = (x, n = 400, e = .03) => { const P = [x]; for (let i = 0; i < n; i++) { x = clamp(x - e * bg(x), -6, 6); P.push(x); } return P; };
  const [BXM, BFM] = (() => { let b = 0, m = 1e9; for (let x = -6; x <= 6; x += .002) if (bf(x) < m) { m = bf(x); b = x; } return [b, m]; })();
  let BAS = null, RATE = null;
  /* 2 维：细长谷、多坑、台阶 */
  const F2 = { round: w => .5 * (w[0] ** 2 + 1.4 * w[1] ** 2), ravine: w => .5 * (.35 * w[0] ** 2 + 10 * w[1] ** 2), bumpy: w => .16 * ((w[0] - .8) ** 2 + (w[1] + .5) ** 2) + .8 * (1 - Math.cos(2.6 * (w[0] - .8)) * Math.cos(2.6 * (w[1] + .5))), stairs: w => Math.floor(3 * Math.hypot(w[0] - .8, w[1] + .5)) / 3 };
  const M2 = { round: [0, 0], ravine: [0, 0], bumpy: [.8, -.5], stairs: [.8, -.5] };
  const run = { gd: (f, w, n, e) => { const P = [w]; for (let i = 0; i < n; i++) { const g = num(f, w); w = w.map((v, d) => v - e * g[d]); P.push(w); } return P; },
    mom: (f, w, n, e, b = .9) => { const P = [w]; let v = w.map(() => 0); for (let i = 0; i < n; i++) { const g = num(f, w); v = v.map((u, d) => b * u + g[d]); w = w.map((u, d) => u - e * v[d]); P.push(w); } return P; },
    adam: (f, w, n, e) => { const P = [w]; let m = w.map(() => 0), s = w.map(() => 0); for (let i = 1; i <= n; i++) { const g = num(f, w); m = m.map((u, d) => .9 * u + .1 * g[d]); s = s.map((u, d) => .999 * u + .001 * g[d] ** 2); w = w.map((u, d) => u - e * m[d] / (1 - .9 ** i) / (Math.sqrt(s[d] / (1 - .999 ** i)) + 1e-8)); P.push(w); } return P; },
    sa: (f, w, n, r, T0 = 1) => { const P = [w]; let E = f(w); for (let i = 0; i < n; i++) { const T = T0 * (1 - i / n) ** 2 + 1e-6, c = [w[0] + r.n(0, .55), w[1] + r.n(0, .55)], e = f(c); if (r() < Math.exp(-(e - E) / T)) { w = c; E = e; } P.push(w); } return P; },
    es: (f, w, gen, lam, mu, r, s0 = 1) => { const H = []; let m = w.slice(), s = s0; for (let k = 0; k < gen; k++) { const X = range(lam, () => m.map(v => v + r.n(0, s))).map(x => [f(x), x]).sort((a, b) => a[0] - b[0]), el = X.slice(0, mu).map(q => q[1]); H.push({ m, s, X: X.map(q => q[1]), el }); const m2 = m.map((_, d) => mean(el.map(x => x[d]))); s = Math.max(.02, Math.sqrt(mean(el.map(x => ((x[0] - m[0]) ** 2 + (x[1] - m[1]) ** 2) / 2)))); m = m2; } H.push({ m, s, X: [], el: [] }); return H; } };

  RCI.chapter(7, {
    title: '优化与随机搜索', en: 'Optimisation and Stochastic Search',
    intro: { need: '第 5 章的梯度，第 6 章的逻辑回归损失。', goals: ['手算几步梯度下降，并由曲率求出学习率的上限', '判断一个函数是否凸，说出凸性带来的保证', '写出牛顿法更新并手算', '解释 SGD、动量、Adam 各解决什么问题', '用随机重启、模拟退火、进化策略处理多个低谷或没有梯度的问题，会算接受概率'] },
    steps: [
      {
        sec: 'A 下山', title: '梯度下降：朝最陡的下坡走',
        why: ['逻辑回归、神经网络都没有闭式解，只能一步步改进。', '只需要会算梯度，几乎什么损失都能用。', '日常：大雾里下山，看不见谷底，只能感觉脚下的坡｜工业现场：在线微调控制器参数，每次改一点点'],
        q: '没有公式能直接给出最低点，怎么办？',
        body: R`梯度 \(\nabla f\) 指向上升最快的方向，反过来走就是下降最快。<b>梯度下降</b>反复执行：\[\mathbf w_{t+1}=\mathbf w_t-\eta\,\nabla f(\mathbf w_t)\]\(\eta\)（eta）叫<b>学习率</b>，管步子大小。实际步长是 \(\eta\|\nabla f\|\)：坡陡时步子自动变大，接近谷底时坡变缓，步子自动变小。梯度几乎为 0，或者损失不再下降，就停。<br>拖动起点，再点"走一步"：每一步都和脚下的等高线垂直。`,
        bodyS: '大雾天站在山坡上，看不见谷底，只能用脚感觉<b>哪边最陡</b>，朝那边迈一步，再感觉，再迈。坡陡就迈大步，快平了就挪小步。<br>画面上的一圈圈是等高线，每一步都从这条线正对着下一条线走。换几个起点试试，在这只碗里，从哪出发都会到同一个底。',
        one: '沿负梯度方向一步步走，步长 = 学习率 × 坡度。', next: '学习率取多大合适？越大是不是越快？',
        ex: { q: R`\(f(\mathbf w)=w_1^2+4w_2^2\)，从 \((2,1)\) 出发，\(\eta=0.1\)，走两步。`, s: [R`\(\nabla f=(2w_1,\ 8w_2)=(4,\ 8)\)`, R`第 1 步：\((2-0.4,\ 1-0.8)=(1.6,\ 0.2)\)，\(f\) 从 8 降到 \(2.56+0.16=2.72\)`, R`第 2 步：梯度 \((3.2,1.6)\)，得 \((1.28,\ 0.04)\)`], a: R`\((1.28,\ 0.04)\)，\(f=1.645\)。陡的 \(w_2\) 方向降得快，平的 \(w_1\) 方向慢` },
        drag: '拖动起点', scene: '2d', view: { x: BX, y: BY }, knobs: L.btns(), init(s) { s.p = [-2.8, 1.9]; s.f = w => .5 * (w[0] ** 2 + 2.4 * w[1] ** 2) + .5 * w[0] * w[1]; s.G = L.grid((x, y) => s.f([x, y]), BX, BY, 56); },
        draw(g, s, t) {
          const i = L.play(s, t, .55, 14), P = L.memo(s, 'P', s.p, () => run.gd(s.f, s.p, 14, .18)), w = P[i], gr = num(s.f, w); gmap(g, s.G, [.15, .6, 1.5, 3, 5, 8, 12]); L.contour(g, Object.assign({}, s.G, { _s: null }), s.f(w), { c: 'gold', w: 2.5 }); g.path(P.slice(0, i + 1), { c: 'ink', w: 3 }); P.slice(1, i + 1).forEach(p => g.dot(...p, { r: 4.5, c: 'ink' })); const k = .35; g.arrow(...w, w[0] - gr[0] * k, w[1] - gr[1] * k, { c: 'red', w: 4, label: '−∇f' }); g.handle('p', s.p, { c: 'blue', label: '起点' }); g.dot(...w, { r: 7, c: 'gold', ring: 'ink' }); s.r = { w, gr, f: s.f(w), i };
        },
        info: s => s.r ? `第 ${s.r.i} 步：f = <b class="no">${fmt(s.r.f, 4)}</b>，坡度 \\(\\|\\nabla f\\|\\) = <b>${fmt(LA.norm(s.r.gr), 3)}</b>` : ''
      },
      {
        sec: 'A 下山', title: '学习率',
        g: { q: '在一只固定的碗里，把学习率一直加大，会怎样？', o: ['越大越快，步子大就早早到底', '先变快，再来回振荡，最后越跳越远', '终点一样，只是步数不一样'], a: 1, why: '步子超过"到谷底距离"的两倍，就会落在对面更高的地方，下一步坡更陡、步子更大，于是发散。' },
        q: '学习率越大，是不是越快？',
        body: R`看最简单的碗 \(f(w)=\frac L2w^2\)，\(L\) 是<b>曲率</b>（二阶导数）。梯度是 \(Lw\)，更新变成：\[w_{t+1}=w_t-\eta Lw_t=(1-\eta L)\,w_t\]每步乘同一个倍数。要收敛，必须 \(|1-\eta L|\lt1\)：\[0\lt\eta\lt\frac2L\]\(\eta=\frac1L\) 时一步到底；介于 \(\frac1L\) 和 \(\frac2L\) 之间会左右跳着靠近；超过 \(\frac2L\) 就发散。碗越陡（\(L\) 大），允许的学习率越小。画面里 \(L=1\)。`,
        bodyS: '荡秋千想停在最低点，可是每次都用力过猛，直接荡到另一边。力气小，慢慢挪，要很久；力气刚好，一下就停在中间；<b>力气太大，越荡越高</b>，最后飞出去。<br>把旋钮从左推到右，看金色的点从慢吞吞，到一步到位，到左右横跳，再到冲出画面。',
        one: '学习率必须小于 2 ÷ 曲率，否则发散。', next: '碗只有一个底。什么样的函数保证只有一个底？',
        ex: { q: R`\(f(w)=2w^2\)，从 \(w=1\) 出发。\(\eta\) 分别取 0.1、0.25、0.4、0.6，会怎样？`, s: [R`\(f'=4w\)，\(L=4\)，倍数 \(1-4\eta\)，上限 \(2/L=0.5\)`, R`0.1：倍数 0.6，慢慢缩小；0.25：倍数 0，一步到底`, R`0.4：倍数 \(-0.6\)，左右交替着缩小；0.6：倍数 \(-1.4\)，发散`], a: R`前三个收敛，0.6 发散。0.6 的前几步：\(1,-1.4,1.96,-2.74,\dots\)` },
        scene: '2d', view: V, knobs: [{ k: 'e', label: '学习率 \\(\\eta\\)', min: .05, max: 2.2, step: .05, val: .3 }],
        draw(g, s, t) {
          const e = s.locked ? .1 : s.e, k = Math.min(14, Math.floor(t / .35)), W = [2.6]; for (let i = 0; i < 14; i++) W.push(W[i] * (1 - e)); const p = L.P(g, [0, 0, .62, 1], { title: `f(w) = ½w²，η = ${fmt(e)}`, x: [-4.2, 4.2], y: [-.6, 9], xt: [-4, -2, 0, 2, 4], yt: [2, 4, 6, 8], at: [0, 0], xl: 'w' }); p.plot(w => w * w / 2, -4.1, 4.1, { c: 'blue', w: 3.5 }); if (s.locked) { p.dot(2.6, 3.38, { r: 8, c: 'gold', ring: 'ink' }); return; }
          p.clip(() => { for (let i = 0; i < k; i++) p.line(W[i], W[i] ** 2 / 2, W[i + 1], W[i + 1] ** 2 / 2, { c: 'red', w: 2, a: .7 }); range(k + 1).forEach(i => p.dot(W[i], W[i] ** 2 / 2, { r: i === k ? 9 : 5, c: i === k ? 'gold' : 'red', ring: i === k ? 'ink' : null })); });
          const q = L.P(g, [.65, 0, 1, 1], { title: '离谷底的距离 |w|', x: [0, 14.5], y: [0, 5], xt: [0, 5, 10], yt: [0, 1, 2, 3, 4], xl: '步' }); q.path(range(k + 1, i => [i, Math.min(4.9, Math.abs(W[i]))]), { c: 'red', w: 3 }); range(k + 1).forEach(i => q.dot(i, Math.min(4.9, Math.abs(W[i])), { r: 4, c: 'red' })); q.text(7.4, 4.4, e > 2.001 ? '发散' : e > 1.999 ? '永远来回跳' : e > 1.001 ? '振荡着收敛' : Math.abs(e - 1) < .001 ? '一步到底' : '平稳收敛', { bold: 1, fs: 17, c: e > 1.999 ? 'red' : 'green' });
        },
        info: s => `每步乘以 \\(1-\\eta\\) = <b class="no">${fmt(1 - s.e)}</b>；10 步后剩下原来的 ${fmt(Math.abs(1 - s.e) ** 10 * 100, 2)}%`
      },
      {
        sec: 'A 下山', title: '凸函数：局部最低就是全局最低',
        why: ['走到一个低谷，得知道还有没有更低的。', '凸函数保证：只要走不动了，就是全局最优。', '日常：碗里的弹珠总停在碗底，蛋托里的不一定｜工业现场：能写成凸问题的调度，求解器敢给出"最优"证明'],
        q: '什么样的函数保证只有一个底？',
        body: R`<b>凸函数</b>：任取图像上两点连一条弦，曲线总在弦的下方：\[f(\lambda a+(1-\lambda)b)\le\lambda f(a)+(1-\lambda)f(b),\ \ 0\le\lambda\le1\]一维可导时等价于 \(f''\ge0\)。多维时看<b>海森矩阵</b> \(\mathbf H\)，即二阶偏导排成的表 \(H_{ij}=\frac{\partial^2f}{\partial w_i\partial w_j}\)：处处半正定就是凸。凸函数的局部最低点必是全局最低点。最小二乘、岭回归、逻辑回归、下一章的 SVM 都是凸的；神经网络和混合模型不是。`,
        bodyS: '在山谷两侧各钉一颗钉子，拉直一根绳子。如果<b>绳子不管钉在哪都不会碰到地</b>，这就是一个干净的碗，只有一个底。<br>如果中间鼓起一个包，绳子会扎进土里，说明这地形有好几个坑。换几种函数，拖动两颗钉子，试着让绳子碰到地面。',
        one: '弦总在曲线上方就是凸；凸函数没有假的谷底。', next: '凸的碗也有难走的：又细又长的。会怎样？',
        hard: R`<b>逻辑回归是凸的</b>：对 \(\nabla E=\sum_n(p_n-y_n)\mathbf x_n\) 再求一次导，用 \(\sigma'=\sigma(1-\sigma)\)：\[\mathbf H=\sum_np_n(1-p_n)\,\mathbf x_n\mathbf x_n^\top\]对任意 \(\mathbf v\)：\(\mathbf v^\top\mathbf H\mathbf v=\sum_np_n(1-p_n)(\mathbf v^\top\mathbf x_n)^2\ge0\)，半正定，证毕。<br><b>岭回归</b>：\(\mathbf H=\boldsymbol\Phi^\top\boldsymbol\Phi+\lambda\mathbf I\)，正定，所以最低点唯一。`,
        ex: { q: R`判断 \(f(w_1,w_2)=w_1^2+3w_1w_2+w_2^2\) 是否凸。`, s: [R`\(\mathbf H=\begin{bmatrix}2&3\\3&2\end{bmatrix}\)`, R`行列式 \(4-9=-5\lt0\)，特征值 5 和 \(-1\)，一正一负`], a: R`不凸。沿 \((1,-1)\) 方向 \(f=-w^2\)，一路向下，是马鞍形` },
        drag: '拖动两颗钉子', scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '函数', opts: [['q', 'x²/4'], ['h', 'max(0, 1−x)'], ['l', 'ln(1+e⁻ˣ)'], ['n', '带鼓包']], val: 'n' }], init(s) { s.a = [-1.9, 0]; s.b = [1.5, 0]; },
        draw(g, s, t) {
          const f = { q: x => x * x / 4, h: x => Math.max(0, 1 - x), l: x => Math.log(1 + Math.exp(-x)), n: x => .16 * x * x + .8 * Math.cos(2.2 * x) + .6 }[s.m], p = L.P(g, [0, 0, 1, 1], { title: '绳子（弦）和地面（曲线）', x: [-4, 4], y: [-.6, 5], at: [-4, 0], xt: [-3, -2, -1, 0, 1, 2, 3], xl: 'x' }); p.plot(f, -3.9, 3.9, { c: 'blue', w: 4.5, area: 0, fa: .08 }); s.a[1] = f(s.a[0]); s.b[1] = f(s.b[0]); let bad = 0, ex = null; const xs = LA.linspace(s.a[0], s.b[0], 80); xs.forEach(x => { const u = (x - s.a[0]) / ((s.b[0] - s.a[0]) || 1), c = s.a[1] + u * (s.b[1] - s.a[1]), d = f(x) - c; if (d > bad + 1e-9) { bad = d; ex = [x, c, f(x)]; } }); p.line(...s.a, ...s.b, { c: bad > .001 ? 'red' : 'green', w: 4 }); const u = .5 + .45 * Math.sin(t), mx = LA.lerp(s.a[0], s.b[0], u), my = LA.lerp(s.a[1], s.b[1], u); p.line(mx, my, mx, f(mx), { c: 'gold', w: 2.5, dash: true }); p.dot(mx, f(mx), { r: 5, c: 'gold' }); p.dot(mx, my, { r: 5, c: 'gold' }); if (ex && bad > .001) { p.line(ex[0], ex[1], ex[0], ex[2], { c: 'red', w: 5 }); p.text(ex[0], ex[2], '地面高过绳子：不凸', { c: 'red', bold: 1, dy: -18 }); }
          p.handle('a', s.a, { c: 'ink', label: 'a', lockY: true, on() { } }); p.handle('b', s.b, { c: 'ink', label: 'b', lockY: true }); s.bad = bad;
        },
        info: s => s.bad == null ? '' : s.bad > .001 ? `曲线最多高出弦 <b class="no">${fmt(s.bad)}</b>：<b>不是凸函数</b>，有一对反例就够了` : '这一对点没有找到反例。前三个函数怎么拖都找不到，因为它们的二阶导处处不小于 0'
      },
      {
        sec: 'A 下山', title: '细长的山谷',
        g: { q: R`两个方向的曲率分别是 1 和 25。学习率受哪个方向限制？`, o: ['曲率为 1 的那个方向', '两个方向各用各的', '曲率为 25 的方向'], a: 2, why: R`所有方向共用一个学习率，必须小于 \(2/25\)，否则陡的方向先发散。于是平缓的方向只能一点点挪。` },
        q: '凸的碗里也有难走的吗？',
        body: R`把碗写成 \(f=\frac12(\lambda_1w_1^2+\lambda_2w_2^2)\)。最大曲率 \(\lambda_{\max}\) 限制学习率，最小曲率 \(\lambda_{\min}\) 决定要走多久。两者之比叫<b>条件数</b>：\[\kappa=\frac{\lambda_{\max}}{\lambda_{\min}}\]用最合适的固定学习率，每一步误差也只能缩到 \(\frac{\kappa-1}{\kappa+1}\) 倍。\(\kappa=1\)（圆碗）一步到位；\(\kappa\) 很大时在两壁之间来回折线。对策：先把特征<b>标准化</b>（第 2 章），碗就变圆了；或者换更聪明的算法。`,
        bodyS: '一条又窄又深、朝远处缓缓下降的沟。脚下最陡的方向几乎总是<b>朝着沟壁</b>，而不是沿沟往前。于是左撞一下右撞一下，往前没走多少。<br>拖动旋钮把沟变窄，数一数要多少步。再把它拉回圆碗，几步就到。把特征缩放到同样大小，就是在把沟撑圆。',
        one: '条件数越大，梯度下降越爱走之字形。', next: '能不能把曲率也用上，直接朝谷底跳？',
        ex: { q: R`\(\kappa=9\)，用最合适的学习率，误差缩到原来的 1% 要几步？`, s: [R`每步的倍数 \(\frac{9-1}{9+1}=0.8\)`, R`\(0.8^n\le0.01\)，\(n\ge\frac{\ln0.01}{\ln0.8}=20.6\)`], a: R`21 步。\(\kappa=99\) 时倍数 0.98，要 228 步` },
        scene: '2d', view: { x: BX, y: BY }, knobs: [{ k: 'k', label: '条件数 \\(\\kappa\\)', min: 1, max: 40, step: 1, val: 14 }],
        draw(g, s, t) {
          const k = s.k, f = w => .5 * (w[0] ** 2 + k * w[1] ** 2), G = L.memo(s, 'G', [k], () => L.grid((x, y) => f([x, y]), BX, BY, 60)), hi = f([3.4, .9]); gmap(g, G, [.1, .4, 1, 2, 3.5, 5.5].map(v => v), 'green', Math.max(6, hi)); const e = 1.9 / (1 + k), w0 = [3, Math.min(2, 3 / Math.sqrt(k) + .25)], P = [w0]; for (let i = 0; i < 400; i++) { const w = P[i]; P.push([w[0] * (1 - e), w[1] * (1 - e * k)]); } const n = Math.min(400, Math.floor(t / .12)); g.path(P.slice(0, n + 1), { c: 'red', w: 2.5 }); P.slice(0, Math.min(n + 1, 60)).forEach(p => g.dot(...p, { r: 4, c: 'red' })); g.dot(...P[n], { r: 8, c: 'gold', ring: 'ink' }); g.cross(0, 0, { c: 'ink', w: 3 }); const need = P.findIndex(p => f(p) < .001 * f(w0)); s.r = { need, n }; g.text(-3.2, 2.4, `第 ${n} 步`, { align: 'left', bold: 1, fs: 17 });
        },
        info: s => s.r ? `损失降到千分之一需要 <b class="no">${s.r.need}</b> 步（学习率取 \\(1.9/(1+\\kappa)\\) = ${fmt(1.9 / (1 + s.k), 3)}）` : ''
      },
      {
        sec: 'B 更快', title: '牛顿法：用抛物线猜谷底',
        q: '能不能把曲率也用上，直接朝谷底跳？',
        body: R`在当前点用一条<b>抛物线</b>贴住曲线：高度、坡度、曲率都对上（二阶泰勒展开），然后直接跳到抛物线的底。一维和多维分别是：\[w_{t+1}=w_t-\frac{f'(w_t)}{f''(w_t)},\qquad\mathbf w_{t+1}=\mathbf w_t-\mathbf H^{-1}\nabla f(\mathbf w_t)\]相当于每个方向自动配好学习率 1/曲率，所以不怕细长的山谷。二次函数一步到底；接近最优时，误差每步大约平方一次，极快。代价：\(D\) 个参数要存 \(D^2\) 个数、解一次方程约 \(D^3\) 次运算，百万参数的网络用不起。`,
        bodyS: '下山时不光感觉坡度，还感觉<b>坡度变化有多快</b>，据此在脑子里画一只碗，直接跳到那只碗的底，再重新画一只。<br>碗画得准，两三跳就到；离谷底远时，碗可能画歪，跳过头。每点一步，看虚线抛物线怎么贴着曲线，金点怎么落到它的底部。',
        one: '牛顿法 = 梯度除以曲率，步数少但每步贵。', next: '数据有一百万条时，连算一次完整的梯度都嫌贵，怎么办？',
        hard: R`二阶泰勒：\(f(\mathbf w+\mathbf d)\approx f+\nabla f^\top\mathbf d+\frac12\mathbf d^\top\mathbf H\mathbf d\)。对 \(\mathbf d\) 求导令零：\(\nabla f+\mathbf H\mathbf d=\mathbf 0\)，得 \(\mathbf d=-\mathbf H^{-1}\nabla f\)。要求 \(\mathbf H\) 正定，否则"底"可能是顶或鞍点。<br>用在逻辑回归上：\(\mathbf H=\mathbf X^\top\mathbf S\mathbf X\)，\(\mathbf S=\operatorname{diag}(p_n(1-p_n))\)，每一步都像解一次加权最小二乘，所以叫 IRLS（迭代重加权最小二乘）。`,
        ex: { q: R`\(f(w)=e^w-2w\)，从 \(w=0\) 出发做三步牛顿法。真正的最低点在 \(\ln2=0.6931\)。`, s: [R`\(f'=e^w-2,\ f''=e^w\)，更新 \(w\leftarrow w-1+2e^{-w}\)`, R`\(w=0\to0-1+2=1\)`, R`\(w=1\to0+2e^{-1}=0.7358\)`, R`\(w=0.7358\to-0.2642+0.9582=0.6940\)`], a: R`误差依次是 0.31、0.043、0.0009，每步大约平方一次` },
        scene: '2d', view: V, knobs: [{ k: 'w0', label: '起点', min: -1.6, max: 2.4, step: .1, val: -1.2 }, ...L.btns()],
        init(s) { s.f = w => Math.exp(w) - 2 * w; s.d1 = w => Math.exp(w) - 2; s.d2 = w => Math.exp(w); s.key = null; },
        draw(g, s, t) {
          if (s.key !== s.w0) { s.key = s.w0; s.i = 0; s.tl = t; } const i = L.play(s, t, 1.1, 7), W = [s.w0]; for (let k = 0; k < 7; k++) W.push(W[k] - s.d1(W[k]) / s.d2(W[k])); const w = W[i], n = W[i + 1] == null ? w : W[i + 1], p = L.P(g, [0, 0, 1, 1], { title: `第 ${i} 步，w = ${fmt(w, 4)}`, x: [-2.2, 4], y: [-1.6, 9], at: [-2.2, 0], xt: [-2, -1, 0, 1, 2, 3], yt: [0, 2, 4, 6, 8], xl: 'w' }), T = u => s.f(w) + s.d1(w) * (u - w) + .5 * s.d2(w) * (u - w) ** 2; p.clip(() => { p.plot(s.f, -2.2, 3.2, { c: 'blue', w: 4 }); p.plot(T, -2.2, 4, { c: 'orange', w: 3, dash: true }); if (Math.abs(n) < 5) { p.line(w, s.f(w), w, -1.4, { c: 'mut', w: 1.2, dash: true }); p.dot(n, T(n), { r: 6, c: 'orange' }); p.line(n, T(n), n, s.f(n), { c: 'orange', w: 2 }); } p.dot(w, s.f(w), { r: 9, c: 'gold', ring: 'ink' }); }); p.line(Math.log(2), 0, Math.log(2), -.5, { c: 'green', w: 3 }); p.text(Math.log(2), -.5, 'ln 2', { c: 'green', bold: 1, dy: 14 }); p.text(.55, 8.5, '橙虚线：\n当前点的抛物线近似', { c: 'orange', bold: 1 }); s.r = { w, i };
        },
        info: s => s.r ? `离最低点还有 <b class="no">${Math.abs(s.r.w - Math.log(2)).toExponential(1)}</b>` : ''
      },
      {
        sec: 'B 更快', title: '随机梯度下降（SGD）',
        g: { q: '100 万条数据。为了走一步梯度下降，每次随机抽 10 条来估计梯度，会怎样？', o: ['方向带噪声，但大体朝下', '结果全是错的，只会乱走', '和用全部数据算出的结果一样'], a: 0, why: '随机抽样的平均值，期望正好等于全体平均。单次有误差，多次互相抵消，而每步便宜 10 万倍，同样的计算量能多走很多步。' },
        q: '数据太多，连一次完整梯度都嫌贵，怎么办？',
        body: R`损失通常是对样本求平均：\(\nabla f=\frac1N\sum_n\nabla f_n\)。<b>随机梯度下降</b>（SGD）每步只抽一个<b>小批量</b> \(\mathcal B\)：\[\mathbf w\leftarrow\mathbf w-\eta\ \frac1{|\mathcal B|}\sum_{n\in\mathcal B}\nabla f_n(\mathbf w)\]它是真梯度的无偏估计。看完一遍全部数据叫一个 <b>epoch</b>。右图横轴是"看过的样本数"，也就是真正的计算量：小批量在第一个 epoch 里就快到底了。固定学习率会在谷底附近抖动，所以要让 \(\eta\) 逐渐减小。`,
        bodyS: '想知道全城人的口味，不必问遍一百万人，<b>随机问十个</b>，马上改菜单，再问十个，再改。每次都有点偏，但大方向是对的，而且一天能改几十次。<br>全量梯度像做一次人口普查才改一次菜单。切换批量大小，看路线的抖动，也看右边谁先降下来。',
        one: '小批量梯度平均来说是对的，便宜得多，所以更快。', next: '抖动和细长山谷都让路线绕弯，能不能让它走得更顺？',
        ex: { q: '四个样本各自的梯度是 4、−2、1、5。全量梯度是多少？批量大小为 2 时，{1,2} 和 {3,4} 两批各给出多少？', s: ['全量：(4−2+1+5)/4 = 2', '{1,2}：(4−2)/2 = 1；{3,4}：(1+5)/2 = 3', '两批的平均：(1+3)/2 = 2'], a: '全量 2；两批给出 1 和 3，平均正好是 2（无偏）' },
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'b', label: '批量大小', opts: [['200', '200（全量）'], ['10', '10'], ['1', '1']], val: '10' }],
        init(s) {
          const r = rng(31), N = 200, X = range(N, () => r.n()), Y = X.map(x => .6 + 1.1 * x + r.n(0, .7)), f = w => mean(X.map((x, i) => .5 * (w[0] + w[1] * x - Y[i]) ** 2)); s.f = f; s.G = L.grid((x, y) => f([x, y]), [-2.6, 2.2], [-2, 2.4], 44); s.R = {}; const o = L.ridge(X.map(x => [1, x]), Y); s.o = o; s.fo = f(o);
          [[200, .7, 0], [10, .35, 60], [1, .09, 500]].forEach(([b, e, k]) => { const q = rng(5), P = [{ n: 0, w: [-2.2, -1.5] }]; let w = P[0].w, id = [], n = 0, c = 0; while (n < 1000) { if (id.length < b) id = q.shuffle(range(N)); const B = id.splice(0, b), G = [0, 0]; B.forEach(i => { const d = (w[0] + w[1] * X[i] - Y[i]) / b; G[0] += d; G[1] += d * X[i]; }); const h = k ? e / (1 + c / k) : e; w = [w[0] - h * G[0], w[1] - h * G[1]]; n += b; c++; P.push({ n, w }); } P.forEach(p => { p.f = f(p.w); }); s.R[b] = P; });
        },
        draw(g, s, t) {
          const n = clamp((t - .4) * 160, 0, 1000), p = g.panel(0, 0, .56, 1, { title: `看过 ${Math.round(n)} 个样本`, x: [-2.6, 2.2], y: [-2, 2.4], free: true }); gmap(p, s.G, [.27, .35, .55, .9, 1.4, 2.2, 3.2, 4.5]); p.cross(...s.o, { c: 'ink', w: 3 }); if (!s.locked) { const P = s.R[s.b].filter(q => q.n <= n); p.path(P.map(q => q.w), { c: 'red', w: s.b === '1' ? 1.2 : 2.5 }); if (s.b !== '1') P.forEach(q => p.dot(...q.w, { r: 3.5, c: 'red' })); p.dot(...P[P.length - 1].w, { r: 8, c: 'gold', ring: 'ink' }); }
          const q = L.P(g, [.59, 0, 1, 1], { title: '损失 与 看过的样本数', x: [0, 1030], y: [0, 3.2], xt: [0, 200, 400, 600, 800], yt: [0, 1, 2, 3], xl: '样本' }); if (s.locked) { q.text(500, 1.6, '先猜一猜', { c: 'mut' }); return; } [['200', 'blue'], ['1', 'orange'], ['10', 'green']].forEach(([b, c], i) => { const P = s.R[b].filter(u => u.n <= n); q.path(P.map(u => [u.n, Math.min(3.15, u.f)]), { c, w: b === s.b ? 4 : 1.8, a: b === s.b ? 1 : .55 }); q.text(990, 2.9 - i * .26, '批量 ' + b, { c, bold: 1, align: 'right' }); }); q.line(0, s.fo, 1000, s.fo, { c: 'mut', dash: true, w: 1.2 });
        },
        info: s => { const a = b => s.R[b].find(q => q.n >= 200).f; return `看完 1 遍数据（200 个样本）后的损失：全量 ${fmt(a('200'))}，批量 10 <b class="no">${fmt(a('10'))}</b>，批量 1 ${fmt(a('1'))}；最低 ${fmt(s.fo)}`; }
      },
      {
        sec: 'B 更快', title: '动量与 Adam',
        why: ['深度网络的损失到处是细长的沟和噪声。', '攒住速度、按方向调步长，能省下大量训练时间。', '日常：滚下坡的球会把小坑冲过去｜工业现场：今天训练神经网络，默认起手式就是 Adam'],
        q: '怎样让路线走得更顺？',
        body: R`<b>动量</b>：记住过去的方向，像有惯性的球。\[\mathbf v\leftarrow\beta\mathbf v+\nabla f,\qquad\mathbf w\leftarrow\mathbf w-\eta\mathbf v\]\(\beta\approx0.9\)。来回摆动的分量互相抵消，一致的分量越攒越大。<br><b>Adam</b>：再给每个参数单独配步长。记梯度的滑动平均 \(\mathbf m\) 和平方的滑动平均 \(\mathbf s\)：\[\mathbf w\leftarrow\mathbf w-\eta\ \frac{\hat{\mathbf m}}{\sqrt{\hat{\mathbf s}}+\epsilon}\]一直很陡的方向除以大数，平缓的方向除以小数，相当于便宜地近似了曲率。戴帽子表示修正了从 0 起步的偏差。`,
        bodyS: '普通梯度下降像<b>每走一步都忘了刚才往哪走</b>的人，在沟里左右乱撞。动量像一颗铁球：左右的晃动互相抵消，向前的速度越滚越快，不过到谷底可能冲过头再滚回来。<br>Adam 像四轮独立悬挂的车：颠簸的轮子自动放软，平稳的轮子放手去跑。三条路线同时出发，比一比。',
        one: '动量攒速度，Adam 给每个参数配步长。', next: '以上都靠坡度。如果地形有很多坑，掉进小坑怎么办？',
        ex: { q: R`梯度一直是 1，\(\beta=0.9\)，\(\eta=0.1\)，\(v\) 从 0 开始。前三步的 \(v\) 是多少？最终步长是普通梯度下降的几倍？`, s: [R`\(v_1=1,\ v_2=0.9+1=1.9,\ v_3=1.71+1=2.71\)`, R`极限满足 \(v=0.9v+1\)，\(v=10\)`], a: '1、1.9、2.71；最终是 10 倍，即 1/(1−β)' },
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '地形', opts: [['r', '细长山谷'], ['b', '弯曲山谷']], val: 'r' }],
        init(s) { const fr = w => .5 * (.08 * w[0] ** 2 + 12 * w[1] ** 2), fb = w => .5 * (.25 * (w[0] - 1.6) ** 2 + 5 * (w[1] - .35 * w[0] ** 2 + 1.2) ** 2); s.F = { r: { f: fr, w: [-3, 1.6], e: [.15, .045, .25], o: [0, 0], l: [.03, .12, .3, .8, 2, 5, 9] }, b: { f: fb, w: [-2.9, 2.3], e: [.04, .02, .2], o: [1.6, -.304], l: [.05, .2, .6, 1.4, 3, 6, 11] } }; Object.values(s.F).forEach(q => { q.G = L.grid((x, y) => q.f([x, y]), BX, BY, 60); q.P = [run.gd(q.f, q.w, 80, q.e[0]), run.mom(q.f, q.w, 80, q.e[1]), run.adam(q.f, q.w, 80, q.e[2])]; }); },
        draw(g, s, t) {
          const q = s.F[s.m], n = Math.min(80, Math.floor(t / .09)), C = ['blue', 'orange', 'purple'], N = ['梯度下降', '动量', 'Adam'], p = g.panel(0, 0, 1, .7, { title: `第 ${n} 步`, x: BX, y: BY, free: true }); gmap(p, q.G, q.l, 'green', 14); p.clip(() => q.P.forEach((P, i) => { p.path(P.slice(0, n + 1), { c: C[i], w: 3 }); P.slice(0, n + 1).forEach((w, k) => { if (k % 2 === 0) p.dot(...w, { r: 3, c: C[i] }); }); p.dot(...P[n], { r: 8, c: C[i], ring: 'ink' }); })); p.cross(...q.o, { c: 'ink', w: 3.5 });
          const a = L.P(g, [0, .72, 1, 1], { title: '损失（对数刻度）', x: [0, 81], y: [-4, 1.6], xt: [0, 20, 40, 60, 80], yt: [-4, -2, 0], yn: ['10⁻⁴', '10⁻²', '1'], xl: '步', pad: { b: 24, l: 46 } }); q.P.forEach((P, i) => { a.path(P.slice(0, n + 1).map((w, k) => [k, clamp(Math.log10(q.f(w) + 1e-12), -4, 1.5)]), { c: C[i], w: 3 }); a.text(60 + i * 9.5, 1.2, N[i], { c: C[i], bold: 1, fs: 13 }); }); s.r = q.P.map(P => q.f(P[n]));
        },
        info: s => s.r ? `当前损失：梯度下降 <b style="color:#1f5fe0">${s.r[0].toPrecision(2)}</b>，动量 <b style="color:#e07a1f">${s.r[1].toPrecision(2)}</b>，Adam <b style="color:#7b3fc4">${s.r[2].toPrecision(2)}</b>` : ''
      },
      {
        sec: 'C 随机搜索', title: '随机重启：多试几个起点',
        g: { q: '从随机位置出发，每次有 20% 的机会走到全局最低点。独立试 10 次，至少成功一次的概率是？', o: ['20%', '约 89%', '100%'], a: 1, why: R`全部失败的概率是 \(0.8^{10}=0.107\)，至少成功一次是 \(1-0.107=0.893\)。概率不能直接相加。` },
        why: ['非凸函数有许多低谷，梯度下降只会掉进最近的那个。', '主动引入随机性，就有机会逃出来，这类方法叫随机搜索。', '日常：找停车位，多绕几条街｜工业现场：排产、布线、机器人抓取姿态，常用它们'],
        q: '掉进小坑怎么办？',
        body: R`最简单的<b>随机搜索</b>（stochastic search）：随机撒许多起点，各自做梯度下降，留下最好的结果。设一次成功的概率是 \(p\)，独立试 \(n\) 次：\[P(\text{至少成功一次})=1-(1-p)^n\]想达到 \(1-\delta\) 的把握，需要 \(n\ge\frac{\ln\delta}{\ln(1-p)}\)。优点：能并行、不用调参。缺点：维数一高，掉进全局谷底的概率 \(p\) 可能小得可怜。k-means 和 EM（第 11、12 章）就常用它。`,
        bodyS: '一片有很多坑的高尔夫球场，闭着眼扔一个球，它滚进<b>最近的坑</b>就不动了。只扔一个，多半不是最深的坑；扔二十个，再看谁最深，就靠谱多了。<br>点按钮一个个扔球，下面的色带表示从这里出发能不能滚到最深的坑（绿色能，灰色不能）。最深的坑只占一小段，这一段的宽度就是成功率 \\(p\\)。',
        one: '多个随机起点，取最好的；失败概率按 (1−p)ⁿ 缩小。', next: '能不能让一个点自己从坑里爬出来？',
        ex: { q: R`\(p=0.2\)，要有 99% 的把握找到全局最低点，至少试几次？`, s: [R`\(0.8^n\le0.01\)`, R`\(n\ge\frac{\ln0.01}{\ln0.8}=\frac{-4.605}{-0.223}=20.6\)`], a: '21 次' },
        scene: '2d', view: V, knobs: [{ type: 'button', label: '扔 1 个球', on(s) { s.add(1); } }, { type: 'button', label: '扔 10 个球', on(s) { s.add(10); } }, { type: 'button', label: '清空', on(s) { s.B = []; } }],
        init(s) { const r = rng(12); s.B = []; s.now = 0; s.add = n => { for (let i = 0; i < n && s.B.length < 60; i++) s.B.push({ P: down(-6 + 12 * r()), t0: s.now + i * .12 }); }; s.add(1); const K = 240; s.bas = BAS || (BAS = range(K, i => { const e = down(-6 + 12 * (i + .5) / K, 500); return e[e.length - 1]; })); s.p = mean(s.bas.map(x => Math.abs(x - BXM) < .15 ? 1 : 0)); s.K = K; },
        draw(g, s, t) {
          s.now = t; const p = L.P(g, [0, 0, 1, .8], { title: '每个球都用梯度下降滚到底', x: [-6, 6], y: [-.2, 4.4], at: [-6, -.2], xt: [-4, -2, 0, 2, 4], xl: 'w', pad: { l: 14, r: 14 } }); p.plot(bf, -6, 6, { c: 'blue', w: 4, n: 400 }); let best = 1e9, hit = 0; if (!s.locked) s.B.forEach(b => { const k = clamp(Math.round((t - b.t0) * 160), 0, 400), x = b.P[k]; if (k > 0 || t >= b.t0) { p.dot(x, bf(x), { r: 7, c: k >= 400 ? 'gold' : 'red', ring: 'ink', a: .9 }); if (k >= 400) { best = Math.min(best, bf(x)); if (Math.abs(x - BXM) < .15) hit++; } } }); if (!s.locked) { p.line(BXM, BFM - .12, BXM, -.15, { c: 'green', w: 2, dash: true }); p.text(BXM, 0, '全局最低', { c: 'green', bold: 1, dx: 38 }); }
          const q = g.panel(0, .82, 1, 1, { title: '绿色：从这里出发能到全局最低；灰色：掉进别的坑', x: [-6, 6], y: [0, 1], pad: { l: 14, r: 14, t: 30 } }); if (!s.locked) s.bas.forEach((x, i) => q.rect(-6 + 12 * i / s.K, .1, 12 / s.K + .01, .8, { fill: Math.abs(x - BXM) < .15 ? 'green' : 'gray', fa: Math.abs(x - BXM) < .15 ? .9 : .3, c: null, r: 0 })); s.r = { best, hit };
        },
        info: s => `成功率 p = <b>${fmt(s.p * 100, 0)}%</b>；扔了 ${s.B.length} 个，理论上至少一次成功的概率 <b class="no">${fmt((1 - (1 - s.p) ** s.B.length) * 100, 0)}%</b>，实际成功 ${s.r ? s.r.hit : 0} 个`
      },
      {
        sec: 'C 随机搜索', title: '模拟退火：先敢上坡，再慢慢冷静',
        q: '能不能让一个点自己从坑里爬出来？',
        body: R`<b>模拟退火</b>（simulated annealing）不用梯度。每步在附近随机提一个新位置，设损失变化 \(\Delta E=E_{\text{新}}-E_{\text{旧}}\)：<ul><li>变好（\(\Delta E\le0\)）：接受；</li><li>变差：以概率 \(e^{-\Delta E/T}\) 接受。</li></ul>\(T\) 叫温度，从高往低慢慢降。温度高时几乎什么都接受，满场乱跑；温度低时几乎只下坡，定在一个谷里。降得足够慢，停在全局最低的概率就很高；降得太快等于普通下坡，容易卡在半路。`,
        bodyS: '摇一盒弹珠。一开始<b>使劲摇</b>，弹珠到处乱蹦，再深的坑也困不住它；慢慢减小力气，浅坑里的弹珠还能被晃出来，深坑里的出不来了；最后停手，多半停在最深的坑。<br>突然停手就全凭运气。把降温调快，多试几次，看它是不是常常卡在浅坑里。',
        one: '以 e^(−ΔE/T) 的概率接受变差，T 慢慢降到 0。', next: '一个点单打独斗太慢，能不能派出一群？',
        ex: { q: R`当前损失 5，新位置损失 7。\(T=2\) 和 \(T=0.5\) 时，接受的概率各是多少？若新位置损失是 4 呢？`, s: [R`\(\Delta E=2\)：\(T=2\) 时 \(e^{-1}=0.368\)；\(T=0.5\) 时 \(e^{-4}=0.018\)`, R`\(\Delta E=-1\le0\)：直接接受`], a: '0.368；0.018；变好时概率为 1，和温度无关' },
        mis: '以为温度越低越好。一开始就低温，等于只肯下坡的贪心搜索，会卡在离起点最近的坑里。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'n', label: '降温', opts: [[60, '很快（60 步）'], [1500, '慢（1500 步）']], val: 1500 }, { type: 'button', label: '再来一次', on(s) { s.sd++; } }],
        init(s) { s.sd = 5; s.go = (sd, n) => { const r = rng(sd * 97 + 5), P = [-5.2]; let x = -5.2, E = bf(x); const T = i => 1.6 * (1 - i / n) ** 1.6 + .004; for (let i = 0; i < n; i++) { const y = x + r.n(0, .7), e = Math.abs(y) > 6 ? 1e9 : bf(y); if (r() < Math.exp(-(e - E) / T(i))) { x = y; E = e; } P.push(x); } return { P, T }; }; if (!RATE) { RATE = {}; [60, 1500].forEach(n => { RATE[n] = mean(range(60, k => { const { P } = s.go(500 + k, n); return Math.abs(P[n] - BXM) < .5 ? 1 : 0; })); }); } s.rate = RATE; },
        draw(g, s, t) {
          const key = s.sd + '|' + s.n; if (s.key !== key) { s.key = key; s.t0 = t; Object.assign(s, s.go(s.sd, s.n)); s.h = Array(48).fill(0); s.k = 0; } const k = Math.min(s.n, Math.floor(clamp((t - s.t0) / 5.5, 0, 1) * s.n)); while (s.k <= k) { s.h[clamp(Math.floor((s.P[s.k] + 6) * 4), 0, 47)]++; s.k++; } const x = s.P[k], T = s.T(Math.min(k, s.n - 1)), p = L.P(g, [0, 0, .86, .7], { title: `第 ${k} / ${s.n} 步`, x: [-6, 6], y: [-.2, 4.4], at: [-6, -.2], xt: [-4, -2, 0, 2, 4], xl: 'w' }); p.plot(bf, -6, 6, { c: 'blue', w: 4, n: 400 }); s.P.slice(Math.max(0, k - 24), k).forEach((u, i, a) => p.dot(u, bf(u), { r: 4, c: 'red', a: .1 + .5 * i / a.length })); p.dot(x, bf(x), { r: 10, c: 'gold', ring: 'ink' }); p.dot(BXM, BFM, { r: 4, c: 'green' }); p.text(BXM, BFM, '全局最低', { c: 'green', bold: 1, dy: 17 });
          const h = g.panel(.88, 0, 1, .7, { title: '温度', x: [0, 1], y: [0, 1.7] }); h.rect(.3, 0, .4, 1.62, { c: 'line', fill: 'bg' }); h.rect(.3, 0, .4, Math.max(.005, T), { fill: 'red', fa: .8, c: null }); h.text(.5, T, fmt(T), { bold: 1, dy: -12 }); const q = g.panel(0, .72, .86, 1, { title: '停留过的位置（直方图）', x: [-6, 6], y: [0, Math.max(...s.h) * 1.1 + 1], pad: { l: 16, r: 16 } }); s.h.forEach((v, i) => q.rect(-6 + i / 4, 0, .23, v, { fill: 'gold', fa: .8, c: null, r: 0 }));
        },
        info: s => `真跑 60 次的成功率：很快 <b class="no">${fmt(s.rate[60] * 100, 0)}%</b>，慢 <b style="color:#0f9f6e">${fmt(s.rate[1500] * 100, 0)}%</b>`
      },
      {
        sec: 'C 随机搜索', title: '进化策略：一群候选，优胜劣汰',
        g: { q: '损失是台阶形的（几乎处处梯度为 0）。梯度下降会怎样？', o: ['照样能走到底', '走得慢一点', '原地不动'], a: 2, why: '更新量是学习率乘梯度，梯度为 0 就不动。只比较大小、不求导的方法才有用。' },
        q: '能不能派出一群点一起找？',
        body: R`<b>进化策略</b>（evolution strategy）只需要能算出损失值，不需要梯度。每一代：<ol><li>以均值 \(\mathbf m\)、标准差 \(s\) 撒 \(\lambda\) 个候选 \(\mathbf w_i\sim\mathcal N(\mathbf m,s^2\mathbf I)\)；</li><li>算损失，留下最好的 \(\mu\) 个（画面里的绿点）；</li><li>新的 \(\mathbf m\) 取它们的平均，\(s\) 按它们离旧均值的远近更新。</li></ol>成片的好点会把云团拉过去，靠近谷底后云团自动收缩。只看排名，所以对噪声、台阶、断点都不敏感。代价：每代要算 \(\lambda\) 次损失，参数上万时很吃力。`,
        bodyS: '派一队探险者空降在山里，每人报一个海拔。队长只看<b>最低的那几位</b>站在哪，下一轮就以他们的中心为圆心再空降一队。选中的人离原来的圆心远，下一圈就画得大；都聚在原圆心附近，圈子就缩小。<br>没有人需要知道坡往哪边斜，只要会比高低。换成台阶地形，一样能用。',
        one: '撒点、选优、更新分布；不需要梯度。', next: '方法不少了。面对一个具体问题，该选哪个？',
        ex: { q: R`\(f(w)=w^2\)，\(m=3\)，四个候选是 3.5、2.0、4.1、2.6，留最好的 2 个。新均值？`, s: ['损失：12.25、4、16.81、6.76', '最好的两个：2.0 和 2.6'], a: '新均值 2.3，向最低点 0 靠近了 0.7' },
        scene: '2d', view: { x: BX, y: BY }, knobs: [{ type: 'chips', k: 'm', label: '地形', opts: [['bumpy', '很多坑'], ['stairs', '台阶']], val: 'bumpy' }, ...L.btns('下一代')],
        init(s) { s.H = {}; s.G = {}; ['bumpy', 'stairs'].forEach(m => { s.H[m] = run.es(F2[m], [-2.3, 1.7], 14, 30, 8, rng(m === 'bumpy' ? 6 : 3), 1.1); s.G[m] = L.grid((x, y) => F2[m]([x, y]), BX, BY, 64); }); },
        draw(g, s, t) {
          const m = s.locked ? 'stairs' : s.m, i = L.play(s, t, .8, 14), h = s.H[m][s.locked ? 0 : i]; L.hp(g, s.G[m], 'green', .68, 1, .08, { lo: 0 }); if (m === 'bumpy') L.contour(g, s.G[m], [.2, .6, 1, 1.4, 1.8, 2.4], { c: 'white', w: 1.3, a: .8 }); g.cross(...M2[m], { c: 'ink', w: 3.5 }); if (s.locked) { g.dot(-2.3, 1.7, { r: 9, c: 'blue', ring: 'ink' }); return; }
          g.clip(() => { g.path(s.H[m].slice(0, i + 1).map(q => q.m), { c: 'ink', w: 2, dash: true }); h.X.forEach(x => g.dot(...x, { r: 4.5, c: 'red', a: .75 })); h.el.forEach(x => g.dot(...x, { r: 6.5, c: 'green', ring: 'white' })); g.circle(...h.m, h.s, { c: 'purple', w: 3 }); g.circle(...h.m, 2 * h.s, { c: 'purple', w: 1.5, dash: true }); }); g.dot(...h.m, { r: 7, c: 'gold', ring: 'ink' }); g.text(-3.2, 2.45, `第 ${i} 代　绿 = 留下的 8 个，红 = 淘汰的`, { align: 'left', bold: 1 }); s.r = { h, i, f: F2[m](h.m) };
        },
        info: s => s.r ? `均值处损失 <b class="no">${fmt(s.r.f, 3)}</b>，标准差 s = <b style="color:#7b3fc4">${fmt(s.r.h.s, 3)}</b>，共算了 ${s.r.i * 30} 次损失` : '',
        note: '画面里 λ = 30、μ = 8。常用的 CMA-ES 还会学出整个协方差矩阵，让云团能沿山谷拉长。'
      },
      {
        sec: 'C 随机搜索', title: '选哪种优化方法',
        q: '面对一个具体问题，该选哪个？',
        body: R`先看问题长什么样：<table><tr><th>情形</th><th>首选</th></tr><tr><td>有闭式解</td><td>直接解（线性回归）</td></tr><tr><td>凸、参数不多</td><td>牛顿法 / 迭代重加权最小二乘 IRLS（逻辑回归）</td></tr><tr><td>凸或近似凸、数据很多</td><td>SGD</td></tr><tr><td>神经网络</td><td>小批量 + Adam 或动量</td></tr><tr><td>很多坑、维数低</td><td>随机重启、模拟退火</td></tr><tr><td>没有梯度、有噪声</td><td>进化策略、随机搜索</td></tr></table>画面给每种方法同样的 300 次计算预算，从同一个起点出发，每种随机方法跑 20 次取中位数。`,
        bodyS: '钥匙和锁要配。圆碗里，跟着坡走最省事；很多坑的地方，跟着坡走就上当，要靠随机；台阶上坡度是 0，跟坡走的人<b>干脆迈不开腿</b>。<br>换地形，看哪几根柱子变短。没有一种方法在所有地形上都最好，所以先认清地形，再选方法。',
        one: '有梯度又光滑用梯度法；坑多或没梯度用随机搜索。', next: '到此为止变量都能随便动。下一章：带着约束找最优。',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '地形', opts: [['round', '圆碗'], ['ravine', '细长谷'], ['bumpy', '很多坑'], ['stairs', '台阶']], val: 'round' }],
        init(s) { s.G = {}; s.c = {}; s.mk = m => { const f = F2[m], w = [-2.6, 1.9], med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)], e = { round: .5, ravine: .18, bumpy: .1, stairs: .1 }[m], A = run.gd(f, w, 150, e), B = run.adam(f, w, 150, .15), C = range(20, k => run.sa(f, w, 300, rng(40 + k))), D = range(20, k => run.es(f, w, 12, 25, 7, rng(80 + k), 1.1)); const E = [f(A[150]), f(B[150]), med(C.map(P => f(P[300]))), med(D.map(H => f(H[12].m)))]; const pk = (Q, v, i) => Q[v.findIndex(x => x === E[i])] || Q[0]; return { P: [A, B, pk(C, C.map(P => f(P[300])), 2), pk(D, D.map(H => f(H[12].m)), 3).map(h => h.m)], E, G: L.grid((x, y) => f([x, y]), BX, BY, 60) }; }; },
        draw(g, s, t) {
          const q = s.c[s.m] || (s.c[s.m] = s.mk(s.m)), k = clamp(t / 4, 0, 1), C = ['blue', 'purple', 'orange', 'teal'], N = ['梯度下降', 'Adam', '模拟退火', '进化策略'], p = g.panel(0, 0, .6, 1, { title: '各走一次的路线', x: BX, y: BY, free: true }); L.hp(p, q.G, 'green', .6, .5, .05); p.clip(() => [2, 0, 1, 3].forEach(i => { const P = q.P[i], n = Math.max(1, Math.round((P.length - 1) * k)); p.path(P.slice(0, n + 1), { c: C[i], w: i === 2 ? 1.2 : 3, a: i === 2 ? .6 : 1 }); p.dot(...P[n], { r: 8, c: C[i], ring: 'ink' }); })); p.cross(...M2[s.m], { c: 'ink', w: 3.5 });
          const b = L.P(g, [.63, 0, 1, 1], { title: '最终损失（对数，越短越好）', x: [-4.2, 1], y: [0, 4], at: [-4.2, 0], xt: [-4, -2, 0], xn: ['10⁻⁴', '10⁻²', '1'], pad: { b: 28 } }); q.E.forEach((e, i) => { const v = clamp(Math.log10(e + 1e-12), -4, .9), y = 3.1 - i; b.rect(-4.2, y, Math.max(.04, (v + 4.2) * seg(t, 0, 1.5)), .42, { fill: C[i], fa: .8, c: null }); b.text(-4.1, y + .66, `${N[i]}：${e < 1e-4 ? '<0.0001' : fmt(e, 4)}`, { align: 'left', bold: 1, c: C[i] }); }); s.r = q.E;
        },
        info: s => s.r ? `这种地形上损失最低的是 <b class="no">${['梯度下降', 'Adam', '模拟退火', '进化策略'][s.r.indexOf(Math.min(...s.r))]}</b>` : ''
      }
    ],
    quiz: [
      { q: R`\(f(w)=5w^2\)。梯度下降能收敛的学习率范围是？`, o: [R`\(0\lt\eta\lt0.4\)`, R`\(0\lt\eta\lt0.1\)`, R`\(0\lt\eta\lt0.2\)`, R`\(0\lt\eta\lt1\)`], a: 2, e: R`曲率 \(L=f''=10\)，上限 \(2/L=0.2\)。别把系数 5 当成曲率。` },
      { q: '下面哪个训练问题的损失不是凸的？', o: ['岭回归', '神经网络', '逻辑回归', '最小二乘'], a: 1, e: '神经网络里权重互相相乘、隐藏单元可以互换，有许多局部最低点和鞍点。另外三个都是凸的。' },
      { q: '对一个二次函数（正定）用牛顿法，需要几步到达最低点？', o: ['取决于条件数', '取决于学习率', '无穷多步', '1 步'], a: 3, e: '二阶近似对二次函数是精确的，抛物面的底就是真正的底，所以一步到位，和条件数无关。' },
      { q: '固定学习率的 SGD 在最低点附近会怎样？', o: ['在附近抖动，停不稳', '精确停在最低点', '学习率固定不变，抖动一步步放大，最后发散', '梯度为 0，立即停下'], a: 0, e: '最低点处总梯度为 0，但单个小批量的梯度不为 0，所以会一直抖。让学习率逐渐减小可以解决。' },
      { q: R`模拟退火：\(\Delta E=3\)，\(T=3\)。接受这次变差的概率约为？`, o: ['0', '0.5', '0.37', '1'], a: 2, e: R`\(e^{-3/3}=e^{-1}=0.368\)。` },
      { q: '损失函数是一段黑盒仿真程序，只能给出一个带噪声的分数，参数有 8 个。先试哪种方法？', o: ['牛顿法', '进化策略', '梯度下降', '正规方程'], a: 1, e: '没有梯度、有噪声、维数不高，适合只比较好坏的随机搜索方法。另外几种都需要导数或特殊结构。' }
    ],
    drills: [
      { q: R`\(f(\mathbf w)=w_1^2+2w_2^2\)，起点 \((4,-2)\)。(a) \(\eta=0.25\)，走两步；(b) 学习率的上限是多少？`, en: R`\(f(\mathbf w)=w_1^2+2w_2^2\), starting point \((4,-2)\). (a) With \(\eta=0.25\), perform two steps. (b) What is the upper limit of the learning rate?`, s: [R`\(\nabla f=(2w_1,4w_2)=(8,-8)\)，第 1 步：\((4-2,\ -2+2)=(2,0)\)`, R`第 2 步：\(\nabla f=(4,0)\)，得 \((1,0)\)`, R`(b) 海森矩阵 \(\operatorname{diag}(2,4)\)，最大曲率 4，上限 \(2/4\)`], a: R`(a) \((1,0)\)；(b) 0.5` },
      { q: R`\(f(w)=\frac14w^4-w\)。求最低点，并从 \(w=2\) 出发做两步牛顿法。`, en: R`\(f(w)=\frac14w^4-w\). Find the minimum, and perform two steps of Newton's method starting from \(w=2\).`, s: [R`\(f'=w^3-1=0\Rightarrow w=1\)；\(f''=3w^2\ge0\)，凸`, R`第 1 步：\(2-\frac{8-1}{12}=1.4167\)`, R`第 2 步：\(1.4167-\frac{2.843-1}{6.021}=1.1105\)`], a: R`最低点 \(w=1\)；两步后 1.1105` },
      { q: R`模拟退火，\(T=1\) 不变，当前损失 5。依次提出损失为 4、6、4.5 的新位置，对应的均匀随机数 \(u\) 为 0.9、0.3、0.5（\(u\lt\) 接受概率则接受）。最后停在哪个损失？`, en: R`Simulated annealing with constant \(T=1\); the current loss is 5. New positions with losses 4, 6 and 4.5 are proposed in this order, with uniform random numbers \(u\) equal to 0.9, 0.3 and 0.5 (a proposal is accepted if \(u\lt\) the acceptance probability). At which loss do you end up?`, s: [R`4：变好，接受，当前 4`, R`6：\(\Delta E=2\)，\(e^{-2}=0.135\)，\(u=0.3\) 更大，拒绝`, R`4.5：\(\Delta E=0.5\)，\(e^{-0.5}=0.607\)，\(u=0.5\) 更小，接受`], a: '4.5。虽然比 4 差，但按规则接受了' },
      { q: '证明：凸函数的局部最低点一定是全局最低点。', en: R`Show that a local minimum of a convex function is always a global minimum.`, s: [R`反证：设 \(\mathbf a\) 是局部最低点，但存在 \(\mathbf b\) 使 \(f(\mathbf b)\lt f(\mathbf a)\)`, R`在连线上取 \(\mathbf w=(1-\lambda)\mathbf a+\lambda\mathbf b\)，\(0\lt\lambda\le1\)`, R`由凸性：\(f(\mathbf w)\le(1-\lambda)f(\mathbf a)+\lambda f(\mathbf b)\lt f(\mathbf a)\)`, R`让 \(\lambda\to0\)，\(\mathbf w\) 可以任意靠近 \(\mathbf a\)，却总比它低，和"局部最低"矛盾`], a: '所以不存在更低的点，局部最低即全局最低' }
    ],
    summary: [
      { t: '梯度下降', d: '沿负梯度走，学习率小于 2/曲率', f: R`\mathbf w\leftarrow\mathbf w-\eta\nabla f` },
      { t: '凸性', d: '弦在曲线上方；海森矩阵半正定', f: R`\mathbf v^\top\mathbf H\mathbf v\ge0` },
      { t: '牛顿法', d: '梯度除以曲率，二次函数一步到底', f: R`\mathbf w\leftarrow\mathbf w-\mathbf H^{-1}\nabla f` },
      { t: 'SGD', d: '小批量给出无偏、便宜的梯度估计', f: R`\tfrac1{|\mathcal B|}\sum_{n\in\mathcal B}\nabla f_n` },
      { t: '动量 / Adam', d: '攒速度；按参数配步长', f: R`\mathbf v\leftarrow\beta\mathbf v+\nabla f` },
      { t: '随机搜索', d: '重启、退火、进化：不怕坑，不需要梯度', f: R`P(\text{接受})=e^{-\Delta E/T}` }
    ],
    read: [
      { b: 'pml1', s: '8.2–8.4 节', t: '读梯度下降、牛顿法、动量和随机梯度' },
      { b: 'murphy', s: '24.6 节', t: '读模拟退火' }
    ]
  });
  void sum; void solve; void seg;
})();
