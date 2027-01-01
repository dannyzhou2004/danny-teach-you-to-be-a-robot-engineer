/* IN2064 第 10 章：神经网络。XOR、隐藏层、激活函数、拼曲线、计算图、前向、反向传播、梯度检查、训练、初始化、正则化 */
(function () {
  const L = LIB_in2064, { fmt, range, sum, mean, clamp, dot, rng, lerp, seg } = LA, V = { x: [0, 10], y: [0, 8] }, BX = [-3.4, 3.4], BY = [-2.7, 2.7], relu = z => Math.max(0, z);
  const mo = (s, n, z) => { const d = L.moons(s, n, z); return { X: d.X.map(p => [(p[0] - .5) * 1.7, (p[1] - .25) * 1.9]), y: d.y }; };
  const err = (net, D) => mean(D.X.map((x, i) => (L.fwd(net, x).y[0] > .5 ? 1 : 0) === D.y[i] ? 0 : 1)), loss = (net, D) => mean(D.X.map((x, i) => { const p = L.fwd(net, x).y[0]; return -Math.log((D.y[i] ? p : 1 - p) + 1e-12); }));
  const MA = mo(5, 120, .2), MB = mo(9, 300, .2), OT = mo(12, 60, .33), OV = mo(31, 300, .33);
  /* 训练只做一次，存在这里 */
  const HIS = {}, hist = (key, f) => HIS[key] || (HIS[key] = f()), pg = (net, n = 44) => L.grid((x, y) => L.fwd(net, [x, y]).y[0], BX, BY, n);
  /* XOR：四个角各 12 个点 */
  const XO = (() => { const r = rng(3), X = [], y = []; [[0, 0, 0], [1, 1, 0], [0, 1, 1], [1, 0, 1]].forEach(([a, b, c]) => range(12, () => { X.push([a + r.n(0, .07), b + r.n(0, .07)]); y.push(c); })); return { X, y }; })();
  /* 手算用的 2–2–1 网络：隐藏层 ReLU，输出线性，损失 ½(ŷ−t)² */
  const HN = { act: 'relu', out: 'lin', W: [[[1, -.5], [.5, 1]], [[2, -1]]], b: [[.5, -1.5], [.5]] }, HX = [1, 2], HT = 1.5, HG = L.grad(HN, [HX], [[HT]]), HF = L.fwd(HN, HX), ETA = .02, HM = (() => { const m = L.cl(HN); m.W.forEach((W, l) => W.forEach((w, i) => { w.forEach((_, j) => { w[j] -= ETA * HG.W[l][i][j]; }); m.b[l][i] -= ETA * HG.b[l][i]; })); return m; })();
  const NP = { x: [[1.1, 6.6], [1.1, 3]], h: [[4.8, 6.6], [4.8, 3]], y: [8.5, 4.8] };
  /* 画 2–2–1 网络：wl(l,i,j) 返回边上的字，nd 里是节点文字 */
  const net221 = (g, o) => { const R = 30, ed = (p, q, l, i, j) => { const c = o.ec ? o.ec(l, i, j) : 'mut'; g.edge(...p, ...q, { r: R, c, w: c === 'mut' ? 2 : 3.5, arrow: false }); }; NP.x.forEach((p, j) => NP.h.forEach((q, i) => ed(p, q, 0, i, j))); NP.h.forEach((p, j) => ed(p, NP.y, 1, 0, j)); const lb = (p, q, l, i, j, k) => { const s = o.wl(l, i, j); if (s != null) g.text(lerp(p[0], q[0], k), lerp(p[1], q[1], k), s, { bold: 1, fs: 14, tag: true, c: o.ec ? (o.ec(l, i, j) === 'mut' ? 'ink' : o.ec(l, i, j)) : 'ink' }); }; NP.x.forEach((p, j) => NP.h.forEach((q, i) => lb(p, q, 0, i, j, i === j ? .5 : .3))); NP.h.forEach((p, j) => lb(p, NP.y, 1, 0, j, .5)); NP.x.forEach((p, i) => g.node(...p, fmt(HX[i], 0), { r: R, fill: g.mix('panel', 'blue', .2), c: 'blue', fs: 17, sub: 'x' + '₁₂'[i] })); NP.h.forEach((p, i) => g.node(...p, o.h ? o.h[i] : 'h' + '₁₂'[i], { r: R, c: o.hc || 'ink', fill: o.hf ? g.mix('panel', o.hf, .25) : 'panel', fs: 16, sub: o.hs ? o.hs[i] : null, sfs: 13, sc: o.hc || 'mut' })); g.node(...NP.y, o.y || 'ŷ', { r: R, c: o.yc || 'ink', fill: o.yf ? g.mix('panel', o.yf, .25) : 'panel', fs: 16, sub: o.ys, sfs: 13, sc: o.yc || 'mut' }); };

  RCI.chapter(10, {
    title: '神经网络', en: 'Neural Networks and Backpropagation',
    intro: { need: '第 5 章的链式求导，第 6 章的逻辑回归，第 7 章的梯度下降。', goals: ['分析单层线性分类器在 XOR 数据上的表现，并用两个 ReLU 单元解开 XOR', '手算一个小网络的前向传播', '用反向传播手算全部权重的梯度并更新一步', '写出 δ 的矩阵递推式，用数值差分检查梯度', '解释梯度消失、初始化和早停'] },
    steps: [
      {
        sec: 'A 为什么要层', title: 'XOR 数据与单层模型',
        g: { q: '红点在左上和右下，蓝点在左下和右上（XOR 数据）。随便怎么放一条直线，至少有多少点会分错？', o: ['0%', '25%', '50%'], a: 1, why: '一条线最多把四堆里的三堆分对，总有一堆落在错的一边，也就是 1/4。' },
        why: ['单层模型（逻辑回归、线性 SVM）只能画一条直线。', '看清它解不了什么，才明白为什么要多加一层。', '日常：两个双控开关，一个开一个关灯才亮｜工业现场：两个传感器读数"不一致"才报警，就是 XOR'],
        q: '一个神经元能解决所有分类问题吗？',
        body: R`一个<b>神经元</b>先算加权和，再过一个函数：\(\hat y=\varphi(\mathbf w^\top\mathbf x+b)\)。\(\varphi\) 取 sigmoid 就是逻辑回归，决策边界是直线。<br><b>XOR</b>（异或）数据：两个输入不同时标 1，相同时标 0。拖动直线试试：最好也只能分对 3 堆，错误率不会低于 25%。加更多数据、训练更久都没用，这是<b>模型形状</b>的限制。第 9 章的办法是人来选特征或核；这一章让机器自己学出特征。`,
        bodyS: '一张方桌四个角，对角坐着同一队的人。给你<b>一根直棍</b>，把两队分开。<br>横着放、竖着放、斜着放，都有一个角落的人站错边。不是你手笨，是一根棍子做不到。要么再来一根棍子，要么先让大家<b>换个位置坐</b>。下一步就让他们换位置。',
        one: '单层网络只有一条直边界，解不了 XOR。', next: '加一层，能做到什么？',
        ex: { q: R`证明不存在 \(w_1,w_2,b\) 使 \(\mathrm{sign}(w_1x_1+w_2x_2+b)\) 表示 XOR。`, s: [R`\((0,0)\) 标 0：\(b\lt0\)`, R`\((1,0)\) 标 1：\(w_1+b\gt0\)；\((0,1)\) 标 1：\(w_2+b\gt0\)`, R`后两式相加：\(w_1+w_2+2b\gt0\)，即 \(w_1+w_2+b\gt-b\gt0\)`, R`但 \((1,1)\) 标 0 要求 \(w_1+w_2+b\lt0\)`], a: '矛盾，所以不存在这样的直线' },
        scene: '2d', view: { x: [-.9, 1.9], y: [-.62, 1.62] }, knobs: [{ k: 'a', label: '直线方向', min: 0, max: 360, step: 5, val: 20, fmt: v => v + '°' }, { k: 'd', label: '直线位置', min: -1, max: 1, step: .02, val: 0 }],
        draw(g, s) { g.grid(.5); if (!s.locked) { const u = [Math.cos(LA.rad(s.a)), Math.sin(LA.rad(s.a))], b = -(u[0] + u[1]) / 2 - s.d, f = x => dot(u, x) + b, c = [.5 + u[0] * s.d, .5 + u[1] * s.d], t = [-u[1], u[0]]; g.clip(() => { [[1, 'red'], [-1, 'blue']].forEach(([k, q]) => g.poly([[c[0] + 4 * t[0], c[1] + 4 * t[1]], [c[0] - 4 * t[0], c[1] - 4 * t[1]], [c[0] - 4 * t[0] + 5 * k * u[0], c[1] - 4 * t[1] + 5 * k * u[1]], [c[0] + 4 * t[0] + 5 * k * u[0], c[1] + 4 * t[1] + 5 * k * u[1]]], { fill: q, fa: .12, c: null })); }); L.hline(g, u, b, { c: 'ink', w: 4 }); g.text(-.82, 1.52, '✕ 分错', { align: 'left', bold: 1, tag: true }); s.e = XO.X.filter((x, i) => (f(x) > 0 ? 1 : 0) !== XO.y[i]).length / 48; XO.X.forEach((x, i) => { if ((f(x) > 0 ? 1 : 0) !== XO.y[i]) g.cross(...x, { c: 'ink', r: 9, w: 2 }); }); s.best = Math.min(s.best == null ? 1 : s.best, s.e); } L.dots(g, XO.X, XO.y, { r: 6 }); [[0, 0], [1, 1], [0, 1], [1, 0]].forEach(p => g.text(p[0], p[1], `(${p[0]}, ${p[1]})`, { bold: 1, dy: 40, c: 'mut' })); },
        info: s => s.e == null ? '' : `分错 <b class="no">${fmt(s.e * 100, 1)}%</b>，你目前最好的成绩 ${fmt(s.best * 100, 1)}%`
      },
      {
        sec: 'A 为什么要层', title: '加一层：先把点搬家，再画直线',
        why: ['直线分不开时，可以换一套坐标再分。', '隐藏层就是"换坐标"，而且坐标是学出来的。', '日常：把乱放的衣服先按季节叠好，再分两柜就简单了｜工业现场：原始电流波形先变成几个特征，再判断好坏'],
        q: '多加一层，怎么就能解 XOR？',
        body: R`中间插入两个神经元，叫<b>隐藏层</b>，激活函数用 \(\mathrm{ReLU}(z)=\max(0,z)\)：\[\begin{aligned}h_1&=\mathrm{ReLU}(x_1+x_2)\\h_2&=\mathrm{ReLU}(x_1+x_2-1)\\\hat y&=h_1-2h_2\end{aligned}\]看右图：在 \((h_1,h_2)\) 坐标里，两堆红点<b>叠到了一起</b>，蓝点分在两侧，一条直线就够。换回原坐标，边界成了两条平行线。一般地，网络就是一层层的"线性变换 + 激活"：\(\mathbf a^{(l)}=\varphi(\mathbf W^{(l)}\mathbf a^{(l-1)}+\mathbf b^{(l)})\)，\(\mathbf a^{(0)}=\mathbf x\)。`,
        bodyS: '一张纸上有两个红点、两个蓝点，对角放着，剪一刀分不开。那就先<b>把纸折一折</b>：沿对角线对折，两个红点叠到一起，再折一下角，蓝点落到两边。现在一刀就分开了。<br>隐藏层就是在折纸。拖动"变形"，看点怎么从原来的位置搬到新位置。',
        one: '隐藏层学一套新坐标，让最后的直线分得开。', next: 'ReLU 起了什么作用？去掉它行不行？',
        ex: { q: R`用上面的网络算四个输入的输出。`, s: [R`\((0,0)\)：\(h=(0,0)\)，\(\hat y=0\)`, R`\((1,0)\) 和 \((0,1)\)：\(x_1+x_2=1\)，\(h=(1,0)\)，\(\hat y=1\)`, R`\((1,1)\)：\(x_1+x_2=2\)，\(h=(2,1)\)，\(\hat y=2-2=0\)`], a: '输出 0、1、1、0，正好是 XOR' },
        scene: '2d', view: V, knobs: [{ k: 'u', label: '变形（原坐标 → 隐藏坐标）', min: 0, max: 1, step: .02, val: 1, fmt: v => Math.round(v * 100) + '%' }],
        draw(g, s, t) {
          const f = x => relu(x[0] + x[1]) - 2 * relu(x[0] + x[1] - 1), H = x => [relu(x[0] + x[1]), relu(x[0] + x[1] - 1)], k = Math.min(s.u, seg(t, .5, 2.6)), G = s.G || (s.G = L.grid((x, y) => f([x, y]) > .5 ? 1 : 0, [-.4, 1.4], [-.4, 1.4], 60)), p = L.P(g, [0, .14, .48, .8], { title: '原坐标：边界是两条线', x: [-.4, 1.4], y: [-.4, 1.4], xt: [0, 1], yt: [0, 1], xl: 'x₁', yl: 'x₂' }); L.phe(p, G, { k: .22 }); L.dots(p, XO.X, XO.y, { r: 5 }); [[1, -.5], [1, -1.5]].forEach(([, b]) => L.hline(p, [1, 1], b, { c: 'ink', w: 3, x: [-.4, 1.4], y: [-.4, 1.4] }));
          const q = L.P(g, [.52, .14, 1, .8], { title: '隐藏坐标：一条线就够', x: [-.45, 2.45], y: [-.75, 1.65], xt: [0, 1, 2], yt: [0, 1], xl: 'h₁', yl: 'h₂' }); if (k > .97) L.hline(q, [1, -2], -.5, { c: 'ink', w: 3.5, x: [-.45, 2.45], y: [-.75, 1.65] }); XO.X.forEach((x, i) => { const h = H(x); q.dot(lerp(x[0], h[0], k), lerp(x[1], h[1], k), { r: 5, c: XO.y[i] ? 'red' : 'blue', ring: 'white' }); }); s.e = XO.X.filter((x, i) => (f(x) > .5 ? 1 : 0) !== XO.y[i]).length;
        },
        info: s => `用 \\(\\hat y\\gt0.5\\) 判断，48 个点分错 <b class="no">${s.e || 0}</b> 个`,
        note: '这组权重是手工挑的，用来看清原理。真正使用时由训练得到（第 9 步）。'
      },
      {
        sec: 'A 为什么要层', title: '激活函数',
        g: { q: '一个有 8 个隐藏单元的网络，把激活函数去掉（φ(z) = z），训练后边界是什么形状？', o: ['还是一条直线', '弯一点的曲线', '随机形状'], a: 0, why: '线性变换套线性变换，结果还是线性变换：W₂(W₁x) = (W₂W₁)x。' },
        q: 'φ 有什么用？选哪种？',
        body: R`没有激活函数时 \(\mathbf W_2(\mathbf W_1\mathbf x)=(\mathbf W_2\mathbf W_1)\mathbf x\)，叠多少层都等于一层。<b>非线性</b>的 \(\varphi\) 才让层数有意义。<table><tr><th>名称</th><th>φ(z)</th><th>导数</th></tr><tr><td>sigmoid</td><td>\(\sigma(z)\)</td><td>\(\sigma(1-\sigma)\le0.25\)</td></tr><tr><td>tanh</td><td>\(\tanh z\)</td><td>\(1-\tanh^2z\le1\)</td></tr><tr><td>ReLU</td><td>\(\max(0,z)\)</td><td>0 或 1</td></tr></table>sigmoid 和 tanh 两端是平的，坡度接近 0，叫<b>饱和</b>。ReLU 右边坡度恒为 1，便宜好训练，是隐藏层的常用默认；但总在负半边的单元梯度一直是 0，叫"死亡 ReLU"。右图是真的训练出来的边界。`,
        bodyS: '把透明胶片一张张叠起来，每张只会<b>平移和拉伸</b>图案，叠一百张也还是平移和拉伸。要能画弯，每张胶片必须会"折一下"。<br>激活函数就是那一折。ReLU 是直接对折，tanh 是柔和地弯。点一下"没有激活"，右边的边界立刻变回一条直线。',
        one: '非线性激活让多层有意义；没有它，多层等于一层。', next: '折的次数多了，能拼出任意形状吗？',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'a', label: '激活函数', opts: [['tanh', 'tanh'], ['relu', 'ReLU'], ['sig', 'sigmoid'], ['lin', '没有激活']], val: 'tanh' }],
        draw(g, s) {
          const A = L.AC[s.a], df = z => A[1](z, A[0](z)), p = L.P(g, [0, 0, .42, .5], { title: 'φ(z)', x: [-4, 4], y: [-1.3, 2.2], at: [-4, 0], xt: [-2, 0, 2], yt: [-1, 0, 1, 2], xl: 'z' }), q = L.P(g, [0, .52, .42, 1], { title: '导数 φ′(z)', x: [-4, 4], y: [-.25, 1.3], at: [-4, 0], xt: [-2, 0, 2], yt: [0, .5, 1], yn: 1, xl: 'z' }); p.clip(() => p.plot(A[0], -4, 4, { c: 'blue', w: 4 })); q.plot(df, -4, 4, { c: 'orange', w: 4, area: 0 }); const r = g.panel(.45, .1, 1, .84, { title: s.locked ? '训练数据' : '2–8–1 网络训练 400 步后的边界', x: BX, y: BY, free: false }); if (!s.locked) { const h = hist('a' + s.a, () => { const H = L.train(L.net([2, 8, 1], { seed: 2, act: s.a, b0: .5 }), MA.X, MA.y, { it: 400, every: 400, lr: .05 }), n = H[1].net; return { n, G: pg(n), e: err(n, MA), f: err(n, MB) }; }); L.phe(r, h.G); L.contour(r, h.G, .5, { c: 'ink', w: 3.5 }); s.r = h; } L.dots(r, MA.X, MA.y, { r: 4.5 });
        },
        info: s => s.r ? `训练错误 <b>${fmt(s.r.e * 100, 1)}%</b>，新数据错误 <b class="no">${fmt(s.r.f * 100, 1)}%</b>` : ''
      },
      {
        sec: 'A 为什么要层', title: '隐藏单元够多，什么曲线都能拼',
        noterm: ['精度'],
        q: '网络能表示多复杂的函数？',
        body: R`输入一维、隐藏层 ReLU、输出线性：\[\hat y(x)=b+\sum_{j=1}^{M}c_j\,\mathrm{ReLU}(x-t_j)\]每个单元从 \(t_j\) 开始给斜率加上 \(c_j\)，所以结果是一条<b>折线</b>，每个单元多一个拐点。拐点越密越贴合目标。<b>万能近似定理</b>：只要隐藏单元足够多，单隐藏层网络能以任意精度逼近有界闭区间上的任何连续函数。<br>但它只说"存在这样的权重"，没说要多少单元，也没说训练能不能找到。实践中，更深往往比更宽省参数。`,
        bodyS: '用一根根<b>直尺</b>拼一条弯路：每把尺子接上一把时，可以拐一个角度。尺子只有两三把，拼得很粗糙；有二十把，远看就是一条光滑的弯路。<br>下图里每条细线是一个单元的贡献：前半段是 0，从自己的拐点开始使劲往上或往下拽。全部加起来就是上图的蓝线。',
        one: '单隐藏层网络是折线拼图，单元够多就能逼近任意连续函数。', next: '权重不能总靠手工挑。怎么算每个权重该怎么改？',
        ex: { q: R`\(f(x)=\mathrm{ReLU}(x)-2\,\mathrm{ReLU}(x-1)+\mathrm{ReLU}(x-2)\)。算 \(x=0.5,1,1.5,3\)，说出形状。`, s: [R`\(x=0.5\)：\(0.5\)；\(x=1\)：\(1\)`, R`\(x=1.5\)：\(1.5-2(0.5)=0.5\)`, R`\(x=3\)：\(3-2(2)+1=0\)`], a: '一个尖顶帐篷：从 0 升到 1（在 x=1），再降回 0（在 x=2），之后一直是 0。用很多帐篷就能拼出任意曲线' },
        scene: '2d', view: V, knobs: [{ k: 'M', label: '隐藏单元数 \\(M\\)', min: 1, max: 24, step: 1, val: 5 }],
        draw(g, s) {
          const f0 = x => 1.3 * Math.sin(1.5 * x) + .7 * Math.cos(.7 * x + .4), M = s.M, T = range(M + 1, i => -4 + 8 * i / M), Y = T.map(f0), S = range(M, i => (Y[i + 1] - Y[i]) / (T[i + 1] - T[i])), c = S.map((v, i) => v - (i ? S[i - 1] : 0)), f = x => Y[0] + sum(c.map((v, i) => v * relu(x - T[i]))), p = L.P(g, [0, 0, 1, .56], { title: '网络输出（蓝）和目标函数（绿虚线）', x: [-4, 4], y: [-2.6, 2.6], at: [-4, 0], xt: [-3, -2, -1, 0, 1, 2, 3], yt: [-2, 0, 2], xl: 'x' }); p.plot(f0, -4, 4, { c: 'green', w: 2.5, dash: true }); p.path(T.map((t, i) => [t, Y[i]]), { c: 'blue', w: 4 }); T.slice(0, M).forEach((t, i) => p.dot(t, Y[i], { r: 4.5, c: 'orange', ring: 'white' }));
          const q = L.P(g, [0, .59, 1, 1], { title: '每个单元的贡献 cⱼ·ReLU(x − tⱼ)', x: [-4, 4], y: [-5, 5], at: [-4, 0], xt: [-3, -2, -1, 0, 1, 2, 3], yt: [-4, 0, 4], xl: 'x' }); q.clip(() => c.forEach((v, i) => q.path([[-4, 0], [T[i], 0], [4, v * (4 - T[i])]], { c: L.CC[i % 6], w: 2.5 }))); s.e = Math.max(...range(400, i => { const x = -4 + i / 50; return Math.abs(f(x) - f0(x)); }));
        },
        info: s => `最大误差 <b class="no">${fmt(s.e || 0, 3)}</b>。M 翻倍，误差大约缩到四分之一（M 较大时）`,
        note: '这里的权重是按折线公式直接算出来的，用来证明"存在"，不是训练出来的。'
      },
      {
        sec: 'B 反向传播', title: '计算图：导数沿着箭头往回乘',
        noterm: ['责任'],
        why: ['网络动辄上百万个权重，不能一个一个试着改。', '反向传播走一趟，就得到所有权重的梯度。', '日常：蛋糕太甜，倒着查每道工序各多放了多少糖｜工业现场：末端偏了 2 mm，往回算每个关节各负多少责任'],
        q: '怎么算出每个权重对损失的影响？',
        body: R`把计算拆成小步，画成<b>计算图</b>。例：\(E=\frac12(wx+b-t)^2\)，拆成乘、加、减、平方。<ul><li><b>前向</b>（蓝）：从左到右算出每个中间值</li><li><b>反向</b>（红）：从 \(\partial E/\partial E=1\) 开始往回走，每过一步乘上这一步的<b>局部导数</b></li></ul>这就是链式法则。加法：梯度原样传给两边。乘法：传给一边的，要乘上<b>另一边的值</b>。如果一个量分叉流向多处，回来的梯度要<b>相加</b>。每条边只走一次，所以算全部梯度的代价和前向计算差不多。`,
        bodyS: '一条流水线，最后一站发现产品偏了 2 毫米。质检员从终点<b>倒着走</b>，每经过一站就问：你这里动一点，会让结果变多少？把这个比例乘到手里的单子上，继续往前走。<br>走到起点，每个旋钮上都贴好了一张单子：你往哪边拧、拧多少，能让偏差变小。',
        one: '反向传播 = 从损失往回，逐步乘局部导数。', next: '换成真正的网络，前向怎么算？',
        ex: { q: R`\(y=x(x+1)\)，\(x=3\)。用计算图求 \(dy/dx\)，注意 \(x\) 用了两次。`, s: [R`令 \(u=x+1=4\)，\(y=xu=12\)`, R`直接这条路：\(\partial y/\partial x=u=4\)`, R`经过 \(u\) 的路：\(\partial y/\partial u=x=3\)，再乘 \(\partial u/\partial x=1\)，得 3`, R`两条路相加：\(4+3\)`], a: R`\(7\)。验证：\(y=x^2+x\)，\(y'=2x+1=7\) ✓` },
        scene: '2d', view: V, knobs: [{ k: 'w', label: '\\(w\\)', min: -1, max: 3, step: .5, val: 1.5 }, { k: 'b', label: '\\(b\\)', min: -3, max: 3, step: .5, val: -1 }, ...L.btns()],
        draw(g, s, t) {
          const i = L.play(s, t, .9, 8), x = 2, tt = 4, a = s.w * x, z = a + s.b, r = z - tt, E = r * r / 2;
          const T = ['准备：输入值已知', '前向：w·x', '前向：加上 b', '前向：减去目标 t', '前向：平方再除以 2，得到损失', '反向：½r² 的导数是 r', '反向：减法，左边原样，右边变号', '反向：加法，两边原样', '反向：乘法，乘上另一边的值'], VAL = [['w', 'm', s.w, r * x, 0, 8], ['x', 'm', x, r * s.w, 0, 8], ['m', 'p', a, r, 1, 7], ['b', 'p', s.b, r, 0, 7], ['p', 's', z, r, 2, 6], ['t', 's', tt, -r, 0, 6], ['s', 'e', r, r, 3, 5]], ND = [['w', 'w', 'orange'], ['x', 'x', 'blue'], ['b', 'b', 'orange'], ['t', 't', 'gray'], ['m', '×'], ['p', '+'], ['s', '−'], ['e', '½( )²']];
          s.r = [r * x, r, i];
          if (g.narrow) {   // 手机：从上往下排，数字写在边的外侧
            const p = g.panel(0, 0, 1, 1, { x: [0, 10], y: [0, 10], frame: false, pad: { l: 0, r: 0, t: 0, b: 0 } }), M = { w: [2, 9.4], x: [5, 9.4], m: [3.5, 7.65], b: [7, 7.65], p: [5.25, 5.9], t: [8.5, 5.9], s: [6.9, 4.15], e: [6.9, 2.45] };
            VAL.forEach(([u, v, val, d, f, k]) => { const A = M[u], B = M[v], left = A[0] < B[0], c = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], q = dx => ({ align: left ? 'right' : 'left', dx: left ? -dx : dx, bold: 1, fs: 17 }); p.edge(...A, ...B, { r: 18, c: i >= k ? 'red' : i >= f ? 'blue' : 'line', w: i >= f ? 3 : 2 }); if (i >= f) p.text(...c, fmt(val, 1), Object.assign({ c: 'blue' }, q(left ? 52 : 14))); if (i >= k) p.text(...c, fmt(d, 1), Object.assign({ c: 'red' }, q(left ? 14 : 52))); });
            ND.forEach(([k, n, c]) => p.node(...M[k], n, { r: 18, c: c || 'ink', fs: n.length > 2 ? 12 : 18, fill: c ? g.mix('panel', c, .2) : 'panel' }));
            if (i >= 4) p.text(...M.e, `E = ${fmt(E)}`, { align: 'right', bold: 1, c: 'blue', fs: 17, dx: -28 }); if (i >= 5) p.text(...M.e, '从 1 开始', { align: 'left', bold: 1, c: 'red', fs: 16, dx: 28 });
            p.text(.2, 1.3, T[i], { align: 'left', bold: 1, fs: 16, c: i > 4 ? 'red' : 'blue' }); p.text(.2, .65, '蓝字：前向的值　红字：∂E/∂(这个量)', { align: 'left', c: 'mut', bold: 1, fs: 14 }); return;
          }
          const N = { w: [.7, 6.9], x: [.7, 4.9], m: [2.9, 5.9], b: [2.9, 3.6], p: [5, 4.9], t: [5, 2.7], s: [7, 4], e: [9.1, 4] }; const ed = (p, q, v, d, f, k, o = {}) => { g.edge(...N[p], ...N[q], { r: 27, c: i >= k ? 'red' : i >= f ? 'blue' : 'line', w: i >= f ? 3 : 2 }); const c = [(N[p][0] + N[q][0]) / 2, (N[p][1] + N[q][1]) / 2]; if (i >= f) g.text(c[0], c[1], fmt(v, 1), { c: 'blue', bold: 1, dy: -16 + (o.u || 0), fs: 15 }); if (i >= k) g.text(c[0], c[1], fmt(d, 1), { c: 'red', bold: 1, dy: 17 + (o.v || 0), fs: 15 }); }; ed('w', 'm', s.w, r * x, 0, 8, { u: -6, v: 2 }); ed('x', 'm', x, r * s.w, 0, 8, { u: -2, v: 6 }); ed('m', 'p', a, r, 1, 7, { u: -6, v: 2 }); ed('b', 'p', s.b, r, 0, 7, { u: -4, v: 8 }); ed('p', 's', z, r, 2, 6, { u: -6, v: 2 }); ed('t', 's', tt, -r, 0, 6, { u: -4, v: 8 }); ed('s', 'e', r, r, 3, 5); ND.forEach(([k, n, c]) => g.node(...N[k], n, { r: 27, c: c || 'ink', fs: n.length > 2 ? 13 : 19, fill: c ? g.mix('panel', c, .2) : 'panel' })); if (i >= 4) { g.text(9.1, 4, `E = ${fmt(E)}`, { bold: 1, c: 'blue', dy: -46, fs: 16, dx: -8 }); if (i >= 5) g.text(9.1, 4, '从 1 开始', { bold: 1, c: 'red', dy: 44, dx: -8 }); }
          g.text(0, 1.5, T[i], { align: 'left', bold: 1, fs: 18, c: i > 4 ? 'red' : 'blue' }); g.text(0, .85, '蓝字：前向的值　红字：∂E/∂(这个量)', { align: 'left', c: 'mut', bold: 1 });
        },
        info: s => s.r && s.r[2] >= 8 ? `\\(\\partial E/\\partial w=r\\,x\\) = <b class="no">${fmt(s.r[0], 1)}</b>，\\(\\partial E/\\partial b=r\\) = <b class="no">${fmt(s.r[1], 1)}</b>` : '点"走一步"看下一格'
      },
      {
        sec: 'B 反向传播', title: '前向传播：手算一遍',
        noterm: ['责任'],
        q: '一个 2–2–1 网络，输出怎么算？',
        body: R`<b>前向传播</b>（forward pass）：从输入一层层算到输出。网络：2 个输入，2 个 ReLU 隐藏单元，1 个线性输出。\[\mathbf W^{(1)}=\begin{bmatrix}1&-0.5\\0.5&1\end{bmatrix},\ \mathbf b^{(1)}=\begin{bmatrix}0.5\\-1.5\end{bmatrix}\]\[\mathbf W^{(2)}=\begin{bmatrix}2&-1\end{bmatrix},\ b^{(2)}=0.5\]\(W_{ij}\)：<b>第 i 行是下一层的第 i 个单元，第 j 列是本层的第 j 个</b>。每层两步：<ul><li>\(\mathbf z^{(l)}=\mathbf W^{(l)}\mathbf a^{(l-1)}+\mathbf b^{(l)}\)</li><li>\(\mathbf a^{(l)}=\varphi(\mathbf z^{(l)})\)</li></ul>输入 \((1,2)\)，目标 \(t=1.5\)，损失 \(E=\frac12(\hat y-t)^2\)。中间的 \(\mathbf z,\mathbf a\) 要<b>记下来</b>，反向时要用。`,
        bodyS: '两份原料送进两台机器，每台机器按自己的比例混合，再加一点底料。混出来是负数就倒掉，记成 0。两台机器的产出再按比例送到最后一台，得出成品。<br>跟着箭头一格一格走，每一格只做"乘、加"两件事。路上的<b>半成品重量</b>都记在小本子上，等会儿要倒查。',
        one: '前向：z = Wa + b，a = φ(z)，一层层算，中间值留着。', next: '输出 0.5，目标 1.5。每个权重该负多少责任？',
        ex: { q: R`按画面里的网络，写出全部计算。`, s: [R`\(z_1=1\cdot1-0.5\cdot2+0.5=0.5\)，\(a_1=0.5\)`, R`\(z_2=0.5\cdot1+1\cdot2-1.5=1\)，\(a_2=1\)`, R`\(\hat y=2\cdot0.5-1\cdot1+0.5=0.5\)`, R`\(E=\frac12(0.5-1.5)^2\)`], a: R`\(\hat y=0.5\)，\(E=0.5\)` },
        scene: '2d', view: V, knobs: L.btns(),
        draw(g, s, t) {
          const i = L.play(s, t, 1.3, 4), on = (l, r) => (i === 1 && l === 0) || (i === 3 && l === 1), n = g.narrow ? g.panel(0, 0, 1, .62, { x: [0, 10], y: [1.6, 7.6], frame: false, pad: { l: 0, r: 0, t: 0, b: 0 } }) : g; net221(n, { ec: (l) => on(l) ? 'blue' : 'mut', wl: (l, r, c) => fmt(HN.W[l][r][c], 1), h: i >= 2 ? HF.A[1].map(v => fmt(v, 1)) : i >= 1 ? ['?', '?'] : null, hs: i >= 1 ? HF.Z[0].map(v => 'z = ' + fmt(v, 1)) : ['b = 0.5', 'b = −1.5'], hc: i === 1 || i === 2 ? 'blue' : 'ink', hf: i >= 2 ? 'blue' : null, y: i >= 3 ? fmt(HF.y[0], 1) : 'ŷ', ys: i >= 3 ? 'z = 0.5' : 'b = 0.5', yc: i >= 3 ? 'blue' : 'ink', yf: i >= 3 ? 'blue' : null }); if (i >= 4) n.text(8.5, 6.3, '目标 1.5\nE = 0.5', { bold: 1, c: 'red', fs: 16 }); const T = ['① 输入 x = (1, 2)', '② z⁽¹⁾：1·1 − 0.5·2 + 0.5 = 0.5；　0.5·1 + 1·2 − 1.5 = 1', '③ 过 ReLU：max(0, 0.5) = 0.5；　max(0, 1) = 1', '④ 输出：2·0.5 − 1·1 + 0.5 = 0.5', '⑤ 损失：½(0.5 − 1.5)² = 0.5']; if (g.narrow) {   // 手机：走过的每一步都留着，写紧一点
            const C = ['① x = (1, 2)', '② z₁ = 1 − 1 + 0.5 = 0.5，z₂ = 0.5 + 2 − 1.5 = 1', '③ ReLU：a = (0.5, 1)', '④ ŷ = 2·0.5 − 1·1 + 0.5 = 0.5', '⑤ E = ½(0.5 − 1.5)² = 0.5'], p = g.panel(0, .63, 1, 1, { x: [0, 10], y: [0, 5], frame: false, pad: { l: 0, r: 0, t: 0, b: 0 } }); C.slice(0, i + 1).forEach((q, k) => p.text(.25, 4.5 - k, q, { align: 'left', bold: 1, fs: 15, c: k === i ? 'blue' : 'mut' }));
          } else T.slice(0, i + 1).slice(-3).forEach((q, k) => g.text(0, 1.45 - k * .55, q, { align: 'left', bold: 1, fs: 15, c: k === Math.min(i, 2) ? 'blue' : 'mut' }));
        },
        info: s => ['准备', '算 z⁽¹⁾', '过激活函数', '算输出', '算损失'][s.i || 0]
      },
      {
        sec: 'B 反向传播', title: '反向传播：手算全部梯度',
        noterm: ['责任'],
        why: ['考试最常要求"给一个小网络，算出某个权重的梯度"。', '只要记住 δ 的三条规则，任何层数都一样算。', '日常：接力赛复盘，从最后一棒往前追责任｜工业现场：在嵌入式芯片上自己写训练代码时，就按这几步'],
        q: '九个参数的梯度，怎么一次算完？',
        body: R`给每个单元定义<b>误差信号</b> \(\delta=\partial E/\partial z\)。三条规则：<ul><li>输出层：\(\delta^{(2)}=\hat y-t\)（线性输出 + 平方误差）</li><li>往回传：\(\delta^{(1)}_i=\Big(\sum_kW^{(2)}_{ki}\delta^{(2)}_k\Big)\varphi'(z^{(1)}_i)\)</li><li>权重梯度：\(\dfrac{\partial E}{\partial W^{(l)}_{ij}}=\delta^{(l)}_i\,a^{(l-1)}_j\)，\(\dfrac{\partial E}{\partial b^{(l)}_i}=\delta^{(l)}_i\)</li></ul>一句话：<b>一条边的梯度 = 箭头终点的 δ × 起点的 a</b>。最后走一步 \(w\leftarrow w-\eta\,\partial E/\partial w\)，\(\eta=0.02\)。`,
        bodyS: '成品轻了 1 份，这个"−1"就是责任单。它沿着管子往回送：管子越粗，分到的责任越大。经过机器时，如果这台机器当时<b>关着</b>（ReLU 输出 0），责任到此为止。<br>每根管子该改多少，等于"下游的责任"乘"当时流过的量"。没有东西流过的管子，改它也没用。',
        one: '边的梯度 = 终点 δ × 起点 a；δ 沿权重往回传。', next: '单元多了，怎么写成矩阵？怎么确认没算错？',
        hard: R`为什么 \(\delta^{(1)}_i\) 是这个式子：\(z^{(1)}_i\) 先影响 \(a^{(1)}_i\)，再影响下一层的每个 \(z^{(2)}_k=\sum_iW^{(2)}_{ki}a^{(1)}_i+b_k\)。链式法则，各条路相加：\[\frac{\partial E}{\partial z^{(1)}_i}=\sum_k\frac{\partial E}{\partial z^{(2)}_k}\frac{\partial z^{(2)}_k}{\partial a^{(1)}_i}\frac{\partial a^{(1)}_i}{\partial z^{(1)}_i}=\sum_k\delta^{(2)}_kW^{(2)}_{ki}\varphi'(z^{(1)}_i)\]`,
        ex: { q: '接着上一步的前向结果，算出全部梯度，并用 η = 0.02 更新一步。', s: [R`\(\delta^{(2)}=0.5-1.5=-1\)`, R`\(\nabla\mathbf W^{(2)}=\delta^{(2)}\mathbf a^{(1)\top}=(-0.5,\,-1)\)，\(\nabla b^{(2)}=-1\)`, R`\(\delta^{(1)}_1=2\cdot(-1)\cdot1=-2\)，\(\delta^{(1)}_2=-1\cdot(-1)\cdot1=1\)`, R`\(\nabla\mathbf W^{(1)}=\boldsymbol\delta^{(1)}\mathbf x^\top=\begin{bmatrix}-2&-4\\1&2\end{bmatrix}\)，\(\nabla\mathbf b^{(1)}=(-2,1)\)`, R`更新：\(\mathbf W^{(1)}=\begin{bmatrix}1.04&-0.42\\0.48&0.96\end{bmatrix}\)，\(\mathbf W^{(2)}=(2.01,-0.98)\)，\(\mathbf b^{(1)}=(0.54,-1.52)\)，\(b^{(2)}=0.52\)`], a: R`重新前向：\(\hat y=1.145\)，损失从 0.5 降到 0.063` },
        scene: '2d', view: V, knobs: L.btns(),
        draw(g, s, t) {
          const i = L.play(s, t, 1.5, 5), f1 = i >= 5 ? L.fwd(HM, HX) : HF, N = i >= 5 ? HM : HN, d1 = HG.b[0], d2 = HG.b[1][0]; net221(g, { ec: (l) => (i === 2 && l === 1) || (i === 4 && l === 0) ? 'red' : i === 3 && l === 1 ? 'purple' : i === 5 ? 'green' : 'mut', wl: (l, r, c) => (i >= 2 && i < 5 && l === 1 && i !== 3) || (i === 4 && l === 0) ? '∇ ' + fmt(HG.W[l][r][c], 1) : fmt(N.W[l][r][c], i >= 5 ? 2 : 1), h: f1.A[1].map(v => fmt(v, i >= 5 ? 2 : 1)), hs: i === 5 ? null : i >= 3 ? d1.map(v => 'δ = ' + fmt(v, 0)) : [null, null], hc: i >= 3 && i < 5 ? 'red' : 'ink', hf: i === 5 ? 'green' : 'blue', y: fmt(f1.y[0], i >= 5 ? 2 : 1), ys: i >= 1 && i < 5 ? 'δ = ' + fmt(d2, 0) : null, yc: i >= 1 && i < 5 ? 'red' : 'ink', yf: i === 5 ? 'green' : 'blue' }); g.text(8.5, 6.3, i === 5 ? `目标 1.5\nE = ${fmt(.5 * (f1.y[0] - HT) ** 2, 3)}` : '目标 1.5\nE = 0.5', { bold: 1, c: i === 5 ? 'green' : 'red', fs: 16 }); const T = ['⓪ 前向已算完，中间值都在圈里', '① 输出层 δ = ŷ − t = 0.5 − 1.5 = −1', '② 右边两条边：δ·a = −1·0.5 和 −1·1', '③ 往回传：2·(−1)·1 = −2，　(−1)·(−1)·1 = 1', '④ 左边四条边：δ·x，如 −2·2 = −4', '⑤ 更新 w ← w − 0.02·∇，重新前向']; T.slice(0, i + 1).slice(-3).forEach((q, k, A) => g.text(0, 1.45 - k * .55, q, { align: 'left', bold: 1, fs: 15, c: k === A.length - 1 ? (i === 5 ? 'green' : 'red') : 'mut' }));
        },
        info: s => (s.i || 0) >= 5 ? '损失从 0.5 降到 <b class="no">0.063</b>' : '红色是反向传来的量，圈里是前向的值'
      },
      {
        sec: 'B 反向传播', title: '矩阵形式与梯度检查',
        q: '单元多了怎么写？写完怎么确认没错？',
        body: R`一层一次算完（\(\odot\) 是逐个元素相乘）：\[\boldsymbol\delta^{(l)}=\big(\mathbf W^{(l+1)\top}\boldsymbol\delta^{(l+1)}\big)\odot\varphi'(\mathbf z^{(l)})\]\[\nabla_{\mathbf W^{(l)}}E=\boldsymbol\delta^{(l)}\mathbf a^{(l-1)\top},\qquad\nabla_{\mathbf b^{(l)}}E=\boldsymbol\delta^{(l)}\]<b>核对形状</b>：梯度和 \(\mathbf W^{(l)}\) 必须一样大。<b>梯度检查</b>：把一个权重挪动 \(\pm\varepsilon\)，用差分估算：\[\frac{\partial E}{\partial w}\approx\frac{E(w+\varepsilon)-E(w-\varepsilon)}{2\varepsilon}\]和反向传播的结果比。\(\varepsilon\) 太大，曲线弯曲带来误差；太小，两个数几乎相等，相减只剩舍入误差。\(10^{-5}\) 左右最准。`,
        bodyS: '算完梯度，心里没底怎么办？找一个旋钮，往右拧<b>一点点</b>，看结果变多少；再往左拧一点点，再看。两次相减除以拧的距离，就是真正的坡度，拿来和公式的答案对。<br>拧太多，路是弯的，量不准；拧太少，尺子的刻度分不清。下图的谷底就是最合适的"一点点"。',
        one: '反传一次算完所有梯度；用中心差分抽查一个。', next: '梯度会算了，真的训练一次看看。',
        ex: { q: R`网络 784–128–10（每层都有偏置）。一共多少参数？\(\nabla_{\mathbf W^{(2)}}\) 是几行几列？`, s: [R`第 1 层：\(784\times128+128=100480\)`, R`第 2 层：\(128\times10+10=1290\)`, R`\(\boldsymbol\delta^{(2)}\) 是 \(10\times1\)，\(\mathbf a^{(1)\top}\) 是 \(1\times128\)`], a: R`共 101770 个；\(\nabla_{\mathbf W^{(2)}}\) 是 \(10\times128\)，与 \(\mathbf W^{(2)}\) 相同` },
        scene: '2d', view: V, knobs: [{ k: 'n', label: '本层单元数', min: 2, max: 6, step: 1, val: 4 }, { k: 'm', label: '下一层单元数', min: 1, max: 5, step: 1, val: 2 }, { k: 'e', label: '\\(\\log_{10}\\varepsilon\\)', min: -12, max: 0, step: .5, val: -2 }],
        draw(g, s) {
          const n = s.n, m = s.m, u = .4, cy = 6.4, mat = (x, r, c, col, nm, sz) => { range(r, i => range(c, j => g.rect(x + j * u, cy + r * u / 2 - (i + 1) * u, u * .92, u * .92, { fill: col, fa: .5, c: null, r: 3 }))); g.text(x + c * u / 2, cy - Math.max(r, 1) * u / 2, nm, { bold: 1, dy: 15 }); g.text(x + c * u / 2, cy + r * u / 2, sz, { c: 'mut', bold: 1, dy: -13 }); return x + c * u; }; let x = mat(.2, n, 1, 'red', 'δ⁽ˡ⁾', `${n}×1`); g.text(x + .4, cy, '=', { bold: 1, fs: 22 }); x = mat(x + .8, n, m, 'orange', 'W⁽ˡ⁺¹⁾ᵀ', `${n}×${m}`); g.text(x + .3, cy, '·', { bold: 1, fs: 24 }); x = mat(x + .6, m, 1, 'red', 'δ⁽ˡ⁺¹⁾', `${m}×1`); g.text(x + .45, cy, '⊙', { bold: 1, fs: 22 }); mat(x + .9, n, 1, 'green', 'φ′(z⁽ˡ⁾)', `${n}×1`);
          const D = hist('gc', () => { const net = L.net([2, 4, 1], { seed: 6, act: 'tanh', b0: .5 }), X = MA.X.slice(0, 20), Y = MA.y.slice(0, 20), g0 = L.grad(net, X, Y).W[0][0][0], E = d => { const q = L.cl(net); q.W[0][0][0] += d; return L.grad(q, X, Y).E; }, E0 = E(0), at = k => { const e = 10 ** k, c = (E(e) - E(-e)) / (2 * e), f = (E(e) - E0) / e, r = v => Math.log10(Math.max(1e-13, Math.abs(v - g0) / Math.abs(g0))); return { k, c, rc: r(c), rf: r(f) }; }; return { g0, P: range(49, i => at(-12 + i / 4)) }; }), q = L.P(g, [0, .5, 1, 1], { title: '差分和反向传播的相对误差（对数）', x: [-12.3, .3], y: [-12, 1], xt: [-12, -10, -8, -6, -4, -2, 0], yt: [-12, -8, -4, 0], xl: 'lg ε' }); q.path(D.P.map(p => [p.k, Math.max(-11.9, p.rf)]), { c: 'orange', w: 3 }); q.path(D.P.map(p => [p.k, Math.max(-11.9, p.rc)]), { c: 'blue', w: 4 }); q.text(-2.1, D.P[40].rf, '单边差分', { c: 'orange', bold: 1, dy: -22, dx: -20 }); q.text(-2.1, D.P[40].rc, '中心差分', { c: 'blue', bold: 1, dy: 18, dx: 34 }); const p = D.P[Math.round((s.e + 12) * 4)]; q.dot(p.k, Math.max(-11.9, p.rc), { r: 8, c: 'gold', ring: 'ink' }); s.r = [D.g0, p.c, p.rc];
        },
        info: s => s.r ? `反向传播 ${fmt(s.r[0], 9)}，中心差分 <b>${fmt(s.r[1], 9)}</b>，相对误差约 10 的 ${fmt(s.r[2], 1)} 次方` : '',
        note: '下图是一个 2–4–1 网络、20 个样本上真算的结果，查的是 W⁽¹⁾ 左上角那个权重。'
      },
      {
        sec: 'C 训练', title: '真的训练一次',
        q: '把前向、反向、更新连起来跑，会发生什么？',
        body: R`训练循环：<ol><li>前向算 \(\hat y\) 和损失</li><li>反向算梯度</li><li>用 Adam 或 SGD 更新（第 7 章）</li></ol>画面是真的在训练一个 2–M–1 网络（tanh + sigmoid 输出 + 交叉熵），共 500 步。<b>细虚线</b>是每个隐藏单元自己的直线 \(\mathbf w_j^\top\mathbf x+b_j=0\)，它们移动、转向，合起来围出弯曲的边界。<br>M=2 时只能折两下，不够用；M=4 刚好；M=12 更宽裕。损失函数对权重<b>不是凸的</b>，换个初始值会走到不同的解，但往往都不错。`,
        bodyS: '几个工人各拿一根直栅栏，要围出一块弯弯的菜地。开工时大家乱站，每喊一次口令，每人就按"怎样围得更准"挪一小步、转一点角度。<br>只有两个人，拐弯不够，总有菜在外面；四个人就围得不错。看左图细线怎么<b>找位置</b>，右图损失怎么往下掉。',
        one: '前向、反向、更新，反复几百次；隐藏单元合力画出弯边界。', next: '层数再多一些，还能这样顺利吗？',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'M', label: '隐藏单元', opts: [[2, 'M = 2'], [4, 'M = 4'], [12, 'M = 12']], val: 4 }, ...L.btns('训练 10 步')],
        draw(g, s, t) {
          if (s.lm !== s.M) { s.lm = s.M; s.i = 0; s.tl = t; } const M = +s.M, H = hist('m' + M, () => L.train(L.net([2, M, 1], { seed: M === 4 ? 2 : 1, act: 'tanh', b0: .5 }), MA.X, MA.y, { it: 500, every: 10, lr: .04 })), i = L.play(s, t, .12, H.length - 1), h = H[i], G = L.memo(s, 'G', [M, i], () => pg(h.net, 38)), p = g.panel(0, .06, .64, .88, { title: `第 ${h.it} 步`, x: BX, y: BY, free: false }); L.phe(p, G); p.clip(() => h.net.W[0].forEach((w, j) => L.hline(p, w, h.net.b[0][j], { c: 'purple', w: 1.8, dash: true, x: BX, y: BY }))); L.contour(p, G, .5, { c: 'ink', w: 3.5 }); L.dots(p, MA.X, MA.y, { r: 4.2 }); const q = L.P(g, [.67, .18, 1, .74], { title: '训练损失', x: [0, 510], y: [0, .8], xt: [0, 250, 500], yt: [0, .2, .4, .6, .8], yn: 1, xl: '步' }); q.path(H.slice(0, i + 1).map(z => [z.it, Math.min(.79, z.E)]), { c: 'blue', w: 3.5 }); q.dot(h.it, Math.min(.79, h.E), { r: 6, c: 'blue', ring: 'ink' }); s.r = L.memo(s, 'e', [M, i], () => [h.E, err(h.net, MA), err(h.net, MB)]);
        },
        info: s => s.r ? `损失 ${fmt(s.r[0], 3)}，训练错误 <b>${fmt(s.r[1] * 100, 1)}%</b>，新数据错误 <b class="no">${fmt(s.r[2] * 100, 1)}%</b>` : ''
      },
      {
        sec: 'C 训练', title: '深层网络的梯度与初始化',
        noterm: ['责任', '残差'],
        g: { q: '10 层的 sigmoid 网络，每往回传一层，梯度至少要乘一个不超过 0.25 的数。传到第一层还剩多少？', o: ['和原来差不多一样大', '每层的梯度逐层累加起来，传到第一层反而大出好几倍', '只剩百万分之一左右'], a: 2, why: '0.25 的 10 次方约等于 10⁻⁶。前面几层几乎学不动，这就是梯度消失。' },
        q: '层数再多一些，还能这样顺利吗？',
        body: R`误差信号每回传一层，就乘一次 \(\mathbf W^\top\) 再乘一次 \(\varphi'\)。乘很多次之后：<ul><li>平均小于 1：指数变小，<b>梯度消失</b></li><li>平均大于 1：指数变大，<b>梯度爆炸</b></li></ul>办法：<ul><li>隐藏层用 ReLU（导数 0 或 1），不用 sigmoid</li><li>按输入数 \(n\) 设初始权重的方差：tanh 用 \(1/n\)（Xavier），ReLU 用 \(2/n\)（He），让每层信号大小差不多</li><li>残差连接、批归一化、梯度裁剪</li></ul>权重也<b>不能全设 0</b>：同一层的单元会永远一模一样。`,
        bodyS: '十个人排成一队传话。每人只传出听到音量的<b>四分之一</b>，传到第一个人，什么也听不见；每人都放大一倍，传到最后震耳欲聋。只有每人都原样大小，话才能传完整队。<br>上排柱子是往前传的信号，下排是往回传的责任。换成 tanh 或 ReLU，再拖动初始大小，找到每排柱子差不多<b>一样高</b>的位置。',
        one: '每层都乘一个数：太小消失，太大爆炸；初始化让它约等于 1。', next: '训练顺利了，怎么防止它把训练集背下来？',
        hard: R`设 \(a_j\) 均值平方的期望相同，权重独立、均值 0、方差 \(\sigma_w^2\)，则 \(\mathrm{Var}[z_i]=n\,\sigma_w^2\,\mathbb E[a_j^2]\)。要每层大小不变：<ul><li>tanh 在 0 附近 \(a\approx z\)，需要 \(n\sigma_w^2=1\)</li><li>ReLU 把一半变成 0，\(\mathbb E[a^2]=\frac12\mathrm{Var}[z]\)，需要 \(n\sigma_w^2=2\)</li></ul>往回传同理，只是 \(n\) 换成输出数。Xavier 的原始版本取两者折中 \(2/(n_{in}+n_{out})\)。`,
        ex: { q: R`一层有 200 个输入，隐藏层用 ReLU。初始权重的标准差应取多少？`, s: [R`\(\sigma_w^2=2/n=2/200=0.01\)`], a: R`\(\sigma_w=0.1\)。若用 tanh，取 \(\sqrt{1/200}\approx0.071\)` },
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'a', label: '激活函数', opts: [['sig', 'sigmoid'], ['tanh', 'tanh'], ['relu', 'ReLU']], val: 'sig' }, { k: 'gn', label: '初始大小 \\(\\sqrt n\\,\\sigma_w\\)', min: .4, max: 2.6, step: .1, val: 1 }],
        draw(g, s) {
          const N = 30, D = 10, R = L.memo(s, 'R', [s.a, s.gn], () => { const net = L.net([N, ...Array(D).fill(N), 1], { seed: 7, act: s.a, std: s.gn / Math.sqrt(N) }), r = rng(3), F = Array(D).fill(0), B = Array(D).fill(0), df = L.AC[s.a][1]; range(20, () => { const f = L.fwd(net, range(N, () => r.n())); let d = [f.y[0] - (r() < .5 ? 0 : 1)]; for (let l = D; l >= 1; l--) { d = f.A[l].map((a, j) => sum(d.map((v, i) => v * net.W[l][i][j])) * df(f.Z[l - 1][j], a)); B[l - 1] += mean(d.map(v => v * v)) / 20; const m = mean(f.A[l]); F[l - 1] += mean(f.A[l].map(v => (v - (s.a === 'sig' ? m : 0)) ** 2)) / 20; } }); return { F: F.map(v => Math.log10(Math.sqrt(v) + 1e-14)), B: B.map(v => Math.log10(Math.sqrt(v) + 1e-14)) }; }); [[R.F, '往前：每层输出的大小（对数刻度）', 'blue', [0, 0, 1, .48], -4, 2.4], [R.B, '往回：每层误差信号 δ 的大小（对数刻度）', 'red', [0, .52, 1, 1], -10, 2.4]].forEach(([A, n, c, u, lo, hi], z) => { const p = g.panel(...u, { title: n, x: [-.9, 10.3], y: [lo - .9, hi], pad: { t: 32 } }); if (z && s.locked) { p.text(4.5, (lo + hi) / 2, '先猜，再看', { bold: 1, c: 'mut', fs: 18 }); return; } (z ? [-10, -8, -6, -4, -2, 0, 2] : [-4, -2, 0, 2]).forEach(k => { p.line(-.1, k, 10.2, k, { c: 'line', w: k === 0 ? 2 : 1 }); p.text(-.25, k, k === 0 ? '1' : '10' + String(k).replace(/./g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] || '⁻'), { c: 'mut', align: 'right', fs: 12 }); }); A.forEach((v, i) => { const h = clamp(v, lo, hi - .2); p.rect(i + .15, lo, .7, h - lo, { fill: c, fa: .75, c: null, r: 3 }); p.text(i + .5, lo, `${i + 1}`, { c: 'mut', dy: 12, fs: 12 }); }); }); s.r = R;
        },
        info: s => s.r ? `第 1 层与第 10 层的 δ 之比：10 的 <b class="no">${fmt(s.r.B[0] - s.r.B[9], 1)}</b> 次方（10 个隐藏层，每层 30 个单元）` : ''
      },
      {
        sec: 'C 训练', title: '防止背答案，以及输出层怎么配',
        q: '怎么防止过拟合？输出层和损失怎么选？',
        body: R`网络参数多，很容易背下训练集。常用手段：<ul><li><b>早停</b>：验证损失不再下降就停，取那时的权重</li><li><b>权重衰减</b>：加 \(\frac\lambda2\sum w^2\)（L2 正则化）</li><li><b>dropout</b>：训练时随机关掉一部分单元</li><li>更多数据、数据增强</li></ul><table><tr><th>任务</th><th>输出</th><th>损失</th></tr><tr><td>回归</td><td>线性</td><td>平方误差</td></tr><tr><td>二分类</td><td>sigmoid</td><td>交叉熵</td></tr><tr><td>多分类</td><td>softmax</td><td>交叉熵</td></tr></table>三种搭配的输出层误差信号<b>都是</b> \(\boldsymbol\delta=\hat{\mathbf y}-\mathbf t\)。`,
        bodyS: '学生刷题，开始时练习和模考成绩一起涨。刷到后来，他开始<b>背答案</b>：练习满分，模考反而下降。最好的做法是在模考成绩最高的那天停下来。<br>蓝线是练习，红线是模考。拖动训练步数，看左边的边界怎样从平滑变得疙疙瘩瘩。',
        one: '盯住验证损失：早停、权重衰减、dropout。', next: '到此为止都有标签。如果一个标签也没有呢？下一章：聚类。',
        hard: R`sigmoid + 交叉熵：\(E=-t\ln\hat y-(1-t)\ln(1-\hat y)\)，\(\hat y=\sigma(z)\)。\(\frac{\partial E}{\partial\hat y}=\frac{\hat y-t}{\hat y(1-\hat y)}\)，乘 \(\sigma'(z)=\hat y(1-\hat y)\)，正好约掉，\(\delta=\hat y-t\)。<br>若改用平方误差：\(\delta=(\hat y-t)\hat y(1-\hat y)\)，错得离谱时 \(\hat y\) 接近 0 或 1，\(\delta\) 反而接近 0，学不动。所以分类不用平方误差。`,
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'l', label: '权重衰减 \\(\\lambda\\)', opts: [[0, '0'], [.01, '0.01'], [.05, '0.05']], val: 0 }, { k: 'it', label: '训练步数', min: 0, max: 800, step: 20, val: 800 }],
        draw(g, s, t) {
          const Q = hist('o' + s.l, () => { const H = L.train(L.net([2, 24, 1], { seed: 4, act: 'tanh', b0: 1 }), OT.X, OT.y, { it: 800, every: 20, lr: .01, lam: +s.l }), tr = H.map(h => loss(h.net, OT)), va = H.map(h => loss(h.net, OV)); return { H, tr, va, b: va.indexOf(Math.min(...va)) }; }), i = Math.round(s.it / 20), h = Q.H[i], G = L.memo(s, 'G', [s.l, i], () => pg(h.net, 40)), p = g.panel(0, .02, .56, .74, { title: `第 ${h.it} 步（60 个训练点）`, x: BX, y: BY, free: false }); L.phe(p, G); L.contour(p, G, .5, { c: 'ink', w: 3.5 }); L.dots(p, OT.X, OT.y, { r: 4.5 }); const q = L.P(g, [.58, .02, 1, .74], { title: '损失', x: [0, 820], y: [0, 1.15], xt: [0, 400, 800], yt: [0, .5, 1], yn: 1, xl: '步' }); q.path(Q.tr.map((v, k) => [k * 20, Math.min(1.14, v)]), { c: 'blue', w: 3.5 }); q.path(Q.va.map((v, k) => [k * 20, Math.min(1.14, v)]), { c: 'red', w: 3.5 }); q.line(Q.b * 20, 0, Q.b * 20, 1.12, { c: 'green', dash: true, w: 2 }); q.text(Q.b * 20, 1.08, '最佳停点', { c: 'green', bold: 1, align: 'left', dx: 8 }); q.line(h.it, 0, h.it, 1, { c: 'mut', w: 1.5 }); q.dot(h.it, Math.min(1.14, Q.tr[i]), { r: 6, c: 'blue', ring: 'ink' }); q.dot(h.it, Math.min(1.14, Q.va[i]), { r: 6, c: 'red', ring: 'ink' }); g.text(0, 1.45, g.narrow ? '蓝：训练损失　红：验证损失（300 个新点）\n绿：验证损失最低的位置' : '蓝：训练损失　红：验证损失（300 个新点）　绿：验证损失最低的位置', { align: 'left', bold: 1, c: 'mut' }); s.r = [Q.tr[i], Q.va[i], Q.b * 20, L.memo(s, 'e', [s.l, i], () => err(h.net, OV))];
        },
        info: s => s.r ? `训练损失 ${fmt(s.r[0], 3)}，验证损失 <b class="no">${fmt(s.r[1], 3)}</b>，验证错误 ${fmt(s.r[3] * 100, 1)}%。应停在第 <b>${s.r[2]}</b> 步` : ''
      }
    ],
    quiz: [
      { q: '一个 5 层网络，所有激活函数都换成 φ(z) = z。它能表示的函数和哪个模型一样？', o: ['核 SVM', 'k 近邻', '一层的线性模型', '非线性网络'], a: 2, e: R`\(\mathbf W_5\cdots\mathbf W_1\mathbf x\) 等于一个矩阵乘 \(\mathbf x\)。没有非线性，深度没有意义。` },
      { q: R`反向传播中，权重 \(W^{(l)}_{ij}\)（从本层 j 到下一层 i）的梯度是？`, o: [R`\(\delta^{(l)}_i\,a^{(l-1)}_j\)`, R`\(\delta^{(l)}_j\,a^{(l-1)}_i\)`, R`\(W^{(l)}_{ij}\,\delta^{(l)}_i\)`, R`\(a^{(l)}_i\,a^{(l-1)}_j\)`], a: 0, e: '终点的误差信号乘起点的激活值。写成矩阵是 δ aᵀ，形状和 W 相同。' },
      { q: '某个 ReLU 隐藏单元对一个样本的 z = −2。这个样本对该单元输入权重的梯度是？', o: ['看标签', '−2', '1', '0'], a: 3, e: 'ReLU 在负半边导数是 0，δ = 0，所以它的输入权重收不到任何更新。如果对所有样本都这样，就成了"死亡 ReLU"。' },
      { q: '把所有权重都初始化成 0（隐藏层 tanh），训练会怎样？', o: ['收敛得比随机初始化更快', '同一层的隐藏单元始终一模一样，多放几个也是白放', '各层梯度越传越大，最后发散', '和随机初始化没有任何区别'], a: 1, e: '同一层单元的输入、输出和梯度全都相同，更新后仍相同，对称性打不破，多放的单元等于白放。这里 tanh(0) = 0、输出权重又是 0，隐藏层的梯度干脆全是 0，只有输出偏置在变。所以权重要随机初始化；偏置可以为 0。' },
      { q: '训练损失持续下降，验证损失从第 200 步开始上升。最合理的做法是？', o: ['取第 200 步附近的权重', '继续训练到训练损失为 0', '调大学习率', '增加隐藏单元'], a: 0, e: '验证损失上升说明开始过拟合。早停就是取验证损失最低时的权重，也可以加权重衰减或更多数据。' },
      { q: '反向传播求全部 P 个参数的梯度，计算量和前向传播相比？', o: ['大约 P 倍', '大约 P² 倍', '同一量级，约几倍', '远小于前向'], a: 2, e: '每条边前向走一次、反向走一次。若用差分逐个参数估算，就要做约 P 次前向，所以差分只用来抽查。' }
    ],
    drills: [
      { q: R`网络 1–1–1，隐藏和输出都是 sigmoid，损失是交叉熵。\(x=2,\ w_1=0.5,\ b_1=-1,\ w_2=2,\ b_2=-1,\ t=1\)。求全部梯度。`, en: R`A 1–1–1 network with sigmoid activation in both the hidden and the output unit and cross-entropy loss. \(x=2,\ w_1=0.5,\ b_1=-1,\ w_2=2,\ b_2=-1,\ t=1\). Compute all gradients.`, s: [R`\(z_1=0.5\cdot2-1=0\)，\(a_1=0.5\)；\(z_2=2\cdot0.5-1=0\)，\(\hat y=0.5\)`, R`\(\delta_2=\hat y-t=-0.5\)`, R`\(\partial E/\partial w_2=\delta_2a_1=-0.25\)，\(\partial E/\partial b_2=-0.5\)`, R`\(\delta_1=w_2\delta_2\,a_1(1-a_1)=2(-0.5)(0.25)=-0.25\)`], a: R`\(\partial E/\partial w_1=\delta_1x=-0.5,\ \partial E/\partial b_1=-0.25,\ \partial E/\partial w_2=-0.25,\ \partial E/\partial b_2=-0.5\)；\(E=\ln2=0.693\)` },
      { q: R`2–2–1 网络，隐藏 ReLU，输出线性，\(E=\frac12(\hat y-t)^2\)。\(\mathbf W^{(1)}=\begin{bmatrix}1&2\\2&1\end{bmatrix}\)，\(\mathbf W^{(2)}=(3,1)\)，偏置全 0，\(\mathbf x=(1,-1)^\top,\ t=3\)。求两个权重矩阵的梯度。`, en: R`A 2–2–1 network with ReLU hidden units, a linear output and \(E=\frac12(\hat y-t)^2\). \(\mathbf W^{(1)}=\begin{bmatrix}1&2\\2&1\end{bmatrix}\), \(\mathbf W^{(2)}=(3,1)\), all biases are 0, \(\mathbf x=(1,-1)^\top,\ t=3\). Compute the gradients of both weight matrices.`, s: [R`\(\mathbf z^{(1)}=(1-2,\ 2-1)=(-1,1)\)，\(\mathbf a^{(1)}=(0,1)\)，\(\hat y=1\)`, R`\(\delta^{(2)}=1-3=-2\)，\(\nabla\mathbf W^{(2)}=(0,-2)\)`, R`\(\boldsymbol\delta^{(1)}=(3\cdot(-2)\cdot0,\ 1\cdot(-2)\cdot1)=(0,-2)\)`, R`\(\nabla\mathbf W^{(1)}=\boldsymbol\delta^{(1)}\mathbf x^\top\)`], a: R`\(\nabla\mathbf W^{(1)}=\begin{bmatrix}0&0\\-2&2\end{bmatrix}\)，\(\nabla\mathbf W^{(2)}=(0,-2)\)。第一个单元关着，收不到梯度` },
      { q: R`证明：softmax 输出 \(\hat y_k=e^{z_k}/\sum_je^{z_j}\) 配交叉熵 \(E=-\sum_kt_k\ln\hat y_k\)（\(\sum_kt_k=1\)）时，\(\partial E/\partial z_k=\hat y_k-t_k\)。`, en: R`Show that for a softmax output \(\hat y_k=e^{z_k}/\sum_je^{z_j}\) combined with the cross-entropy \(E=-\sum_kt_k\ln\hat y_k\) (\(\sum_kt_k=1\)), we have \(\partial E/\partial z_k=\hat y_k-t_k\).`, s: [R`\(\ln\hat y_k=z_k-\ln\sum_je^{z_j}\)`, R`\(E=-\sum_kt_kz_k+\ln\sum_je^{z_j}\)（用到 \(\sum_kt_k=1\)）`, R`对 \(z_k\) 求导：第一项 \(-t_k\)，第二项 \(e^{z_k}/\sum_je^{z_j}\)`], a: R`\(\partial E/\partial z_k=\hat y_k-t_k\)。K = 2 时就是逻辑回归的结果` },
      { q: R`20 层 tanh 网络，每层 \(n=100\) 个单元，权重标准差 0.05。估计信号经过 20 层后缩小多少倍？应该改成多少？`, en: R`A 20-layer tanh network has \(n=100\) units per layer and a weight standard deviation of 0.05. Estimate by what factor the signal shrinks after 20 layers. What should the standard deviation be instead?`, s: [R`信号小时 \(\tanh z\approx z\)，每层标准差乘 \(\sqrt n\,\sigma_w=10\times0.05=0.5\)`, R`20 层：\(0.5^{20}\approx9.5\times10^{-7}\)`, R`要每层乘 1：\(\sigma_w=1/\sqrt{100}\)`], a: '约缩小到百万分之一；应取 0.1' }
    ],
    summary: [
      { t: '隐藏层', d: '学出新坐标，再画直线', f: R`\mathbf a^{(l)}=\varphi(\mathbf W^{(l)}\mathbf a^{(l-1)}+\mathbf b^{(l)})` },
      { t: '激活函数', d: '没有非线性，多层等于一层', f: R`\mathrm{ReLU}(z)=\max(0,z)` },
      { t: '输出层 δ', d: '三种常用搭配都一样', f: R`\boldsymbol\delta=\hat{\mathbf y}-\mathbf t` },
      { t: '回传', d: '乘权重转置，再乘导数', f: R`(\mathbf W^{(l+1)\top}\boldsymbol\delta^{(l+1)})\odot\varphi'(\mathbf z^{(l)})` },
      { t: '权重梯度', d: '终点 δ × 起点 a', f: R`\boldsymbol\delta^{(l)}\mathbf a^{(l-1)\top}` },
      { t: '初始化', d: 'tanh 用 1/n，ReLU 用 2/n', f: R`n\,\sigma_w^2=1\ \text{或}\ 2` }
    ],
    read: [
      { b: 'bishop', s: '5.1–5.3 节、5.5 节', t: '读网络结构、反向传播和正则化' },
      { b: 'pml1', s: '13.2–13.5 节', t: '读多层感知机、反向传播和训练技巧' }
    ]
  });
})();
