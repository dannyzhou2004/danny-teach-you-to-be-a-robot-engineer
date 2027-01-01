/* IN2064 第 8 章：约束优化与 SVM。拉格朗日乘子、KKT、对偶、最大间隔、支持向量、软间隔、hinge 损失 */
(function () {
  const L = LIB_in2064, { fmt, range, sum, clamp, dot, norm, sub, add, scale, seg, lerp } = LA, V = { x: [0, 10], y: [0, 8] }, BX = [-3.4, 3.4], BY = [-2.7, 2.7], VB = { x: BX, y: BY };
  const sg = y => y.map(v => v ? 1 : -1);
  /* 可分数据 */
  const D = (() => { const d = L.blobs(19, [[[-1.35, -.75], [[.4, -.06], [-.06, .36]], 16], [[1.35, .8], [[.42, -.05], [-.05, .34]], 16]]); return { X: d.X, y: sg(d.y) }; })(), SV = L.svm(D.X, D.y, 1e4);
  /* 不可分数据 */
  const M = (() => { const d = L.blobs(23, [[[-.85, -.45], [[.6, .1], [.1, .45]], 22], [[.95, .5], [[.55, .1], [.1, .5]], 22]]); return { X: d.X, y: sg(d.y) }; })();
  const pts = (g, X, y, o = {}) => X.forEach((x, i) => g.dot(x[0], x[1], { r: o.r || 6, c: y[i] > 0 ? 'red' : 'blue', a: o.a, ring: 'white', w: 1.2 }));
  /* 街道：|f| ≤ 1 的带子 + 三条线 */
  const street = (g, w, b, o = {}) => { const n = norm(w); if (n < 1e-9) return; const u = scale(w, 1 / n), t = [-u[1], u[0]], c = scale(w, -b / (n * n)), h = 1 / n, R = 12, P = (s, k) => [c[0] + u[0] * s * h + t[0] * k * R, c[1] + u[1] * s * h + t[1] * k * R]; g.clip(() => { if (o.band !== false) g.poly([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], { fill: 'gold', fa: .17, c: null }); g.line(...P(0, -1), ...P(0, 1), { c: 'ink', w: 4 }); [-1, 1].forEach(s => g.line(...P(s, -1), ...P(s, 1), { c: s > 0 ? 'red' : 'blue', w: 2, dash: true })); }); };
  /* 三道手算题：最近的一对点决定答案 */
  const HX = { a: { n: '两点', X: [[2, 3], [0, 1]], y: [1, -1], al: [.25, .25] }, b: { n: '多一个红点', X: [[2, 3], [0, 1], [4, 3]], y: [1, -1, 1], al: [.25, .25, 0] }, c: { n: '点对边', X: [[0, 2], [2, 2], [1, 0]], y: [1, 1, -1], al: [.25, .25, .5] } };

  RCI.chapter(8, {
    title: '约束优化与 SVM', en: 'Constrained Optimisation and SVM',
    intro: { need: '第 5 章的梯度，第 6 章的点到直线距离，第 7 章的凸函数。', goals: ['用拉格朗日乘子手算等式约束的最优解', '写出并使用 KKT 四个条件，判断约束是否起作用', '推导 SVM 的原问题和对偶问题', '由支持向量手算 w、b、α 和间隔宽度', '说明 C 的作用，把软间隔 SVM 写成 hinge 损失加正则化'] },
    steps: [
      {
        sec: 'A 约束', title: '只能沿着一条线走时',
        why: ['现实里的最优几乎都带条件：预算、行程、概率之和为 1。', '找到"带条件的最低点"有统一办法，SVM、PCA、EM 都要用。', '日常：钱就这么多，怎么分最划算｜工业现场：关节角有限位，电机有最大力矩，还要能耗最低'],
        q: '变量必须满足一个等式，最低点在哪里？',
        body: R`最小化 \(f(\mathbf x)=x_1^2+x_2^2\)，但必须待在直线 \(h(\mathbf x)=x_1+2x_2-5=0\) 上。沿线走，只要 \(\nabla f\) 在<b>线的方向</b>上还有分量，就能继续下降。走不动的地方，\(\nabla f\) 完全垂直于这条线。而 \(\nabla h\) 总是垂直于约束线，所以最优点处两个梯度<b>平行</b>：\[\nabla f(\mathbf x)=-\lambda\,\nabla h(\mathbf x)\]画面上，这正是等高线和约束线<b>相切</b>的地方。`,
        bodyS: '牵着绳子遛狗，狗只能沿一条直路走，路旁某处藏着骨头。狗想离骨头最近，就沿路来回跑，直到骨头在<b>正侧面</b>：再往左或往右都更远。<br>同心圆是"到骨头的距离"。沿路拖动金点，绿箭头永远垂直于路；红箭头和它排成一条线时，就到了最优点。',
        one: '约束下的最优点：f 的梯度与约束的梯度平行。', next: '每次画图找切点太麻烦，怎么变成解方程？',
        ex: { q: R`最小化 \(x_1^2+x_2^2\)，满足 \(x_1+2x_2=5\)。`, s: [R`\(\nabla f=(2x_1,2x_2)\) 要平行于 \(\nabla h=(1,2)\)，所以 \(x_2=2x_1\)`, R`代入约束：\(x_1+4x_1=5\)`], a: R`\((1,2)\)，\(f=5\)。也就是原点到这条直线的垂足` },
        scene: '2d', view: { x: [-2.6, 6], y: [-2.2, 4.7] }, knobs: [{ k: 'u', label: '沿直线移动', min: -2, max: 2, step: .05, val: 1.4 }],
        init(s) { s.G = L.grid((x, y) => x * x + y * y, [-2.6, 6], [-2.2, 4.7], 60); },
        draw(g, s) {
          const u = [2 / Math.sqrt(5), -1 / Math.sqrt(5)], p = [1 + u[0] * s.u, 2 + u[1] * s.u], f = dot(p, p), gr = scale(p, 2), h = [1, 2], cs = dot(gr, h) / norm(gr) / norm(h); L.hp(g, s.G, 'green', .5, .5, 0, { lo: 0, hi: 34 }); L.contour(g, s.G, [1, 3, 5, 8, 12, 17, 23], { c: 'white', w: 1.5 }); g.circle(0, 0, Math.sqrt(f), { c: 'gold', w: 3 }); L.hline(g, [1, 2], -5, { c: 'ink', w: 4.5 }); g.text(4.8, .1, '只能待在这条线上', { bold: 1, dy: -24, dx: -8, rot: -Math.atan(.5) }); g.dot(0, 0, { r: 6, c: 'green', label: '无约束的最低点', dy: 18 }); g.arrow(...p, p[0] + h[0] * .62, p[1] + h[1] * .62, { c: 'green', w: 4, label: '∇h' }); g.arrow(...p, p[0] + gr[0] * .28, p[1] + gr[1] * .28, { c: 'red', w: 4, label: '∇f' }); const tn = dot(gr, u); if (Math.abs(tn) > .12) g.arrow(...p, p[0] - u[0] * tn * .3, p[1] - u[1] * tn * .3, { c: 'purple', w: 4, label: '还能往这边降', lk: .6, lo: 16 }); g.dot(...p, { r: 9, c: 'gold', ring: 'ink' }); s.r = { p, f, a: LA.deg(Math.acos(clamp(cs, -1, 1))) };
        },
        info: s => s.r ? `x = (${fmt(s.r.p[0])}, ${fmt(s.r.p[1])})，f = <b class="no">${fmt(s.r.f)}</b>，两个梯度的夹角 <b>${fmt(s.r.a, 1)}°</b>` : ''
      },
      {
        sec: 'A 约束', title: '拉格朗日乘子：把约束装进函数',
        q: '画图找切点太麻烦，怎么变成解方程？',
        body: R`给约束 \(h(\mathbf x)=0\) 配一个新变量 \(\lambda\)，写出<b>拉格朗日函数</b>：\[\mathcal L(\mathbf x,\lambda)=f(\mathbf x)+\lambda\,h(\mathbf x)\]对所有变量求导，全部令零：\(\nabla_{\mathbf x}\mathcal L=\mathbf 0\) 就是"梯度平行"，\(\partial\mathcal L/\partial\lambda=0\) 就是约束本身。\(\lambda\) 叫<b>拉格朗日乘子</b>，它有实际意义：约束放宽一个单位，最优值变化约 \(|\lambda|\)。画面：靠墙围鸡舍，篱笆总长 \(c\)，求最大面积 \(xy\)，约束 \(2x+y=c\)。`,
        bodyS: '篱笆只有这么长，靠着墙围一块长方形地，怎么围最大？太浅或太窄都不划算，中间某处最好。<br>乘子 \\(\\lambda\\) 是<b>篱笆的身价</b>：再给你 1 米篱笆，面积能多几平方米。拖动 x 找到最高点，再把篱笆加长 1 米，看最大面积涨了多少，正好和 \\(\\lambda\\) 差不多。',
        one: 'L = f + λh，对 x 和 λ 都求导令零；λ 是约束的"价格"。', next: '约束如果是"不超过"，而不是"等于"呢？',
        ex: { q: R`篱笆 12 米，靠墙围长方形，最大面积是多少？乘子是多少？`, s: [R`最大化 \(xy\) 等于最小化 \(-xy\)：\(\mathcal L=-xy+\lambda(2x+y-12)\)`, R`\(\partial_x:\ -y+2\lambda=0\)；\(\partial_y:\ -x+\lambda=0\)，所以 \(y=2\lambda,\ x=\lambda\)`, R`代入约束：\(4\lambda=12\)，\(\lambda=3\)`], a: R`\(x=3,\ y=6\)，面积 18，\(\lambda=3\)。验证：最大面积 \(c^2/8\)，对 \(c\) 求导 \(c/4=3\) ✓` },
        scene: '2d', view: V, knobs: [{ k: 'c', label: '篱笆总长 \\(c\\)', min: 8, max: 14, step: 1, val: 12 }, { k: 'x', label: '进深 \\(x\\)', min: .5, max: 6.5, step: .1, val: 1.6 }],
        draw(g, s) {
          const c = s.c, x = Math.min(s.x, c / 2 - .2), y = c - 2 * x, A = x * y, k = .56, p = g.panel(0, 0, .5, 1, { title: '俯视图：上边是墙', x: [0, 8], y: [0, 9], free: false }); p.rect(.2, 7.6, 7.6, .7, { fill: 'gray', fa: .45, c: null, label: '墙' }); const w = y * k, h = x * k * 1.0, x0 = 4 - w / 2; p.rect(x0, 7.6 - h, w, h, { fill: 'green', fa: .25, c: null, r: 0 }); [[x0, 7.6, x0, 7.6 - h], [x0, 7.6 - h, x0 + w, 7.6 - h], [x0 + w, 7.6 - h, x0 + w, 7.6]].forEach(q => p.line(...q, { c: 'orange', w: 6 })); p.text(4, 7.6 - h, `y = ${fmt(y, 1)}`, { bold: 1, dy: 18, c: 'orange' }); p.text(x0, g.narrow ? 7.6 : 7.6 - h / 2, `x = ${fmt(x, 1)}`, { bold: 1, dx: g.narrow ? 0 : x0 > 1.6 ? -36 : 38, dy: g.narrow ? -30 : 0, c: 'orange' }); p.text(4, 7.6 - h / 2, `面积 ${fmt(A, 1)}`, { bold: 1, fs: 17 }); p.text(4, .8, `2x + y = ${c}`, { bold: 1, c: 'mut' });
          const q = L.P(g, [.53, 0, 1, 1], { title: '面积随 x 变化', x: [0, 7.2], y: [0, 27], xt: [0, 2, 4, 6], yt: [0, 5, 10, 15, 20, 25], xl: 'x' }); [8, 10, 12, 14].filter(v => v !== c).forEach(v => q.plot(u => u * (v - 2 * u), 0, v / 2, { c: 'line', w: 2 })); q.plot(u => u * (c - 2 * u), 0, c / 2, { c: 'green', w: 4 }); q.dot(c / 4, c * c / 8, { r: 6, c: 'green', label: `最大 ${fmt(c * c / 8, 1)}` }); q.dot(x, A, { r: 9, c: 'gold', ring: 'ink' }); s.r = { c };
        },
        info: s => `最优 \\(x=c/4\\) = ${fmt(s.c / 4)}，\\(\\lambda=c/4\\) = <b class="no">${fmt(s.c / 4)}</b>；多 1 米篱笆，最大面积实际多 ${fmt(((s.c + 1) ** 2 - s.c ** 2) / 8)}`
      },
      {
        sec: 'A 约束', title: '不等式约束与 KKT 条件',
        g: { q: '最低点本来就在允许范围内，根本没碰到约束的边界。这时乘子 α 应该是多少？', o: ['1', '0', '很大'], a: 1, why: '约束没起作用，去掉它答案不变，所以它"没有价格"，α = 0。碰到边界时 α 才大于 0。' },
        why: ['大多数约束是"不超过"：力矩上限、概率非负。', '约束有两种状态：碰到了、没碰到。KKT 用一个乘积式同时管住两种。', '日常：限速、预算这类要求都是"不超过"｜工业现场：判断是哪几个限位真正卡住了机器人'],
        q: '约束是"不超过"时怎么办？',
        body: R`最小化 \(f(\mathbf x)\)，满足 \(g(\mathbf x)\le0\)。写 \(\mathcal L=f+\alpha\,g\)，最优点必须满足 <b>KKT 条件</b>：<ul><li>平稳：\(\nabla f+\alpha\nabla g=\mathbf 0\)</li><li>原问题可行：\(g(\mathbf x)\le0\)</li><li>对偶可行：\(\alpha\ge0\)</li><li><b>互补松弛</b>：\(\alpha\,g(\mathbf x)=0\)</li></ul>最后一条说：要么约束贴住边界（\(g=0\)），要么乘子为 0，至少占一样。画面里 \(f(x)=(x-3)^2\)，约束 \(x\le c\)。凸问题里（满足轻微的正则条件），KKT 也是充分的。`,
        bodyS: '小球想滚到坑底，但半路上有<b>一堵墙</b>。墙在坑底左边：小球被拦下，紧紧顶着墙，墙也用同样大的力顶回来，这个力就是 \\(\\alpha\\)。墙在坑底右边：小球舒舒服服停在坑底，墙没出力，\\(\\alpha=0\\)。<br>墙只能推，不能拉，所以 \\(\\alpha\\) 不会是负的。拖动墙的位置看看。',
        one: 'KKT：平稳、可行、α ≥ 0、α·g = 0。', next: '乘子本身能不能反过来帮我们解题？',
        ex: { q: R`最小化 \((x-3)^2\)，满足 \(x\le c\)。求 \(c=1\) 和 \(c=5\) 时的 \(x,\alpha\)。`, s: [R`\(g=x-c\)，平稳：\(2(x-3)+\alpha=0\)`, R`\(c=1\)：假设没碰到，\(\alpha=0\Rightarrow x=3\gt1\)，不可行；所以碰到，\(x=1,\ \alpha=4\ge0\) ✓`, R`\(c=5\)：\(\alpha=0,\ x=3\le5\) ✓`], a: R`\(c=1\)：\(x=1,\alpha=4\)；\(c=5\)：\(x=3,\alpha=0\)` },
        scene: '2d', view: V, knobs: [{ k: 'c', label: '墙的位置 \\(c\\)', min: 0, max: 5.5, step: .1, val: 1.6 }],
        draw(g, s, t) {
          const c = s.locked ? 5.2 : s.c, x = Math.min(3, c), al = Math.max(0, 2 * (3 - c)), p = L.P(g, [0, 0, 1, 1], { title: '灰色区域不允许进入', x: [-.6, 6.6], y: [-1.6, 10], at: [-.6, 0], xt: [0, 1, 2, 3, 4, 5, 6], yt: [0, 2, 4, 6, 8], xl: 'x' }); p.rect(c, 0, 6.55 - c, 9.8, { fill: 'gray', fa: .22, c: null, r: 0 }); p.line(c, 0, c, 9.8, { c: 'ink', w: 6 }); p.text(c, 9.3, 'x ≤ ' + fmt(c, 1), { bold: 1, align: c > 3.4 ? 'right' : 'left', dx: c > 3.4 ? -10 : 10 }); p.plot(u => (u - 3) ** 2, -.1, 6.1, { c: 'blue', w: 4 }); p.dot(3, 0, { r: 6, c: 'green', label: '坑底', dy: 34 }); const k = seg(t, 0, 1), bx = LA.lerp(.1, x, s.locked ? 0 : k), by = (bx - 3) ** 2; if (!s.locked && al > .05) { p.arrow(bx, by, bx + al * .22, by, { c: 'red', w: 5 }); p.text(bx + al * .11, by, `−f′ = ${fmt(al, 1)}`, { c: 'red', bold: 1, dy: -18 }); p.arrow(bx, by - .62, bx - al * .22, by - .62, { c: 'purple', w: 5 }); p.text(bx - al * .11, by - .62, `墙的推力 α = ${fmt(al, 1)}`, { c: 'purple', bold: 1, dy: 20 }); } p.dot(bx, by, { r: 12, c: 'gold', ring: 'ink' }); if (!s.locked && al <= .05) p.text(3, 1.4, '没碰到墙，α = 0', { c: 'purple', bold: 1, fs: 17 });
        },
        info: s => { const x = Math.min(3, s.c), a = Math.max(0, 2 * (3 - s.c)); return `x* = ${fmt(x, 1)}，g = x − c = <b>${fmt(x - s.c, 1)}</b>，α = <b style="color:#7b3fc4">${fmt(a, 1)}</b>，乘积 α·g = ${fmt(a * (x - s.c), 1)}`; }
      },
      {
        sec: 'A 约束', title: '对偶：从下往上顶住答案',
        q: '乘子能不能反过来帮我们解题？',
        body: R`固定 \(\alpha\ge0\)，让 \(\mathbf x\) 不受约束地自由取最小，得到<b>对偶函数</b>：\[d(\alpha)=\min_{\mathbf x}\ \mathcal L(\mathbf x,\alpha)\]对任何可行的 \(\mathbf x\)，\(\alpha g(\mathbf x)\le0\)，所以 \(d(\alpha)\le f(\mathbf x)\)：每个 \(\alpha\) 都给出最优值 \(p^*\) 的一个<b>下界</b>。挑最大的下界，就是对偶问题 \(\max_{\alpha\ge0}d(\alpha)\)，记最大值 \(d^*\)。凸问题（满足轻微条件）有<b>强对偶</b>：\(d^*=p^*\)，两边正好顶上。SVM 用它换来一个更好解、还能装核函数的形式。`,
        bodyS: '猜一件东西的价格：买家从高往低试，每个报价都"不低于成本"；你从低往高顶，每次都给出"至少值这么多"的保证。<br>左图里，\\(\\alpha\\) 越合适，紫色曲线的<b>最低点</b>抬得越高；右图记录这个高度。抬到最高时，刚好碰到真正的答案，一点缝都不剩。',
        one: '对偶函数是最优值的下界；凸问题里最大的下界就是答案。', next: '工具齐了。回到分类：能把两类分开的线有无数条，选哪条？',
        ex: { q: R`最小化 \(x^2\)，满足 \(x\ge1\)。写出对偶问题并求解。`, s: [R`\(g=1-x\le0\)，\(\mathcal L=x^2+\alpha(1-x)\)`, R`对 \(x\) 求最小：\(2x-\alpha=0\Rightarrow x=\alpha/2\)`, R`\(d(\alpha)=\frac{\alpha^2}4+\alpha-\frac{\alpha^2}2=\alpha-\frac{\alpha^2}4\)`, R`\(d'=1-\frac\alpha2=0\Rightarrow\alpha=2\)，\(d^*=1\)`], a: R`\(\alpha=2,\ x=1\)，\(d^*=1=p^*\)，强对偶成立` },
        scene: '2d', view: V, knobs: [{ k: 'al', label: '\\(\\alpha\\)', min: 0, max: 4, step: .1, val: .6 }],
        draw(g, s) {
          const a = s.al, d = a - a * a / 4, p = L.P(g, [0, 0, .56, 1], { title: '函数值（灰区 x < 1 不可行）', x: [-1.3, 3], y: [-.8, 5], at: [-1.3, 0], xt: [-1, 0, 1, 2], yt: [0, 1, 2, 3, 4], xl: 'x' }); p.rect(-1.3, -.8, 2.3, 5.8, { fill: 'gray', fa: .16, c: null, r: 0 }); p.plot(x => x * x, -1.3, 2.2, { c: 'blue', w: 3.5 }); p.clip(() => p.plot(x => x * x + a * (1 - x), -1.3, 3, { c: 'purple', w: 3.5 })); p.line(-1.3, 1, 2.9, 1, { c: 'green', dash: true, w: 2 }); p.dot(1, 1, { r: 8, c: 'green', ring: 'ink' }); p.text(1, 1, '真正的答案 p* = 1', { c: 'green', bold: 1, dx: 78, dy: -16 }); p.dot(a / 2, d, { r: 8, c: 'purple', ring: 'ink' }); p.text(2.1, 4.55, 'x²', { c: 'blue', bold: 1, dx: -22 }); p.text(-1.15, 4.7, 'x² + α(1−x)', { c: 'purple', bold: 1, align: 'left' });
          const q = L.P(g, [.59, 0, 1, 1], { title: '对偶函数 d(α) = 紫线的最低高度', x: [-.1, 4.3], y: [-.8, 5], at: [-.1, 0], xt: [0, 1, 2, 3, 4], yt: [0, 1, 2], xl: 'α' }); q.line(0, 1, 4.2, 1, { c: 'green', dash: true, w: 2 }); q.plot(u => u - u * u / 4, 0, 4, { c: 'purple', w: 4 }); q.dot(a, d, { r: 9, c: 'purple', ring: 'ink' }); if (1 - d > .03) { q.line(a, d, a, 1, { c: 'red', w: 4 }); q.text(a, (1 + d) / 2, `差 ${fmt(1 - d)}`, { c: 'red', bold: 1, dx: a > 3 ? -34 : 34 }); } else q.text(2, 1.6, '顶上了：d* = p*', { c: 'green', bold: 1, fs: 17 });
        },
        info: s => `\\(d(\\alpha)=\\alpha-\\alpha^2/4\\) = <b style="color:#7b3fc4">${fmt(s.al - s.al ** 2 / 4)}</b> ≤ 1`
      },
      {
        sec: 'B 最大间隔', title: '该选哪条分界线',
        g: { q: '两类数据完全可分，能分开它们的直线有无数条。哪条在新数据上最可靠？', o: ['任意一条都行', '经过原点的那条', '离两边最近点都远的那条'], a: 2, why: '新数据会在训练点附近抖动。两边留的空地越宽，抖一下也不会越界。' },
        why: ['训练错误都是 0 的线有无数条，得有个挑选标准。', '有了明确的标准，选出来的线能讲清道理（理论见第 14 章）。', '日常：两家店要划一条配送分界线｜工业现场：分拣阈值设在哪，直接影响现场的误判'],
        q: '能分开两类的线有无数条，选哪条？',
        body: R`把分界线想成一条<b>街道</b>：向两侧各拓宽，直到碰到最近的点为止。街道宽度的一半叫<b>间隔</b>（margin），即最近的点到分界线的距离。<b>支持向量机</b>（SVM）就是找最宽的那条街：\[\max_{\mathbf w,b}\ \min_n\ \frac{y_n(\mathbf w^\top\mathbf x_n+b)}{\|\mathbf w\|}\]从这一章起标签改用 \(y_n\in\{-1,+1\}\)，这样"分对"可以写成 \(y_n(\mathbf w^\top\mathbf x_n+b)\gt0\)。拖动方向，右图是每个方向上街道能有多宽，只有一个最高峰。`,
        bodyS: '两排房子之间要修一条<b>笔直的马路</b>，越宽越好。方向一转，路就会被某栋房子的墙角卡住。把方向调到刚刚好，路最宽，这时两边各有房子的墙角正好贴着路沿。<br>转动方向旋钮找最宽的街，再点按钮，看机器找到的和你的差多少。',
        one: 'SVM：找两类之间最宽的街道。', next: '怎样把"最宽"写成一个能求解的优化问题？',
        scene: '2d', view: V, knobs: [{ k: 'a', label: '法向量方向', min: -40, max: 100, step: 1, val: 60, fmt: v => v + '°' }, { type: 'button', label: '让机器找最宽的', on(s) { s.a = Math.round(LA.deg(Math.atan2(SV.w[1], SV.w[0]))); } }],
        init(s) { s.W = a => { const u = [Math.cos(LA.rad(a)), Math.sin(LA.rad(a))], q = D.X.map(x => dot(u, x)), lo = Math.max(...q.filter((_, i) => D.y[i] < 0)), hi = Math.min(...q.filter((_, i) => D.y[i] > 0)); return { u, lo, hi, w: hi - lo }; }; s.C = range(141, i => [i - 40, Math.max(0, s.W(i - 40).w)]); },
        draw(g, s) {
          const r = s.W(s.a), p = g.panel(0, 0, .64, 1, { title: '两类数据之间的街道', x: BX, y: BY, free: false }); if (s.locked) { pts(p, D.X, D.y); [[.75, .7, .1], [.95, .15, -.1], [.3, 1, .1]].forEach(([a, b, c], i) => L.hline(p, [a, b], c, { c: ['orange', 'teal', 'purple'][i], w: 3, x: BX, y: BY })); return; }
          if (r.w > .02) { const h = 2 / r.w; street(p, scale(r.u, h), -h * (r.lo + r.hi) / 2); } pts(p, D.X, D.y); if (r.w > .02) D.X.forEach((x, i) => { const q = dot(r.u, x); if (Math.abs(q - (D.y[i] > 0 ? r.hi : r.lo)) < 1e-9) p.circle(x[0], x[1], .19, { c: 'gold', w: 3.5 }); }); else p.text(0, 2.35, '这个方向上分不开', { c: 'red', bold: 1, fs: 17 });
          const q = L.P(g, [.67, .12, 1, .75], { title: '每个方向的最大街宽', x: [-42, 102], y: [0, 2.2], xt: [-40, 0, 40, 80], yt: [0, 1, 2], xl: '角度' }); q.path(s.C, { c: 'gold', w: 4 }); q.dot(s.a, Math.max(0, r.w), { r: 8, c: 'red', ring: 'ink' }); s.r = r;
        },
        info: s => s.r ? `街宽 <b class="no">${fmt(Math.max(0, s.r.w), 3)}</b>，SVM 求出的最大值 ${fmt(2 / norm(SV.w), 3)}` : ''
      },
      {
        sec: 'B 最大间隔', title: '写成优化问题：最小的 ‖w‖',
        q: '怎样把"最宽"写成能求解的优化问题？',
        body: R`\((\mathbf w,b)\) 同乘一个正数，直线不变，多了一份自由。用掉它：规定最近的点满足 \(y_n(\mathbf w^\top\mathbf x_n+b)=1\)。于是街道两条边是 \(\mathbf w^\top\mathbf x+b=\pm1\)，街宽等于 \(\frac{2}{\|\mathbf w\|}\)。最宽就是 \(\|\mathbf w\|\) 最小：\[\min_{\mathbf w,b}\ \frac12\|\mathbf w\|^2\quad\text{s.t.}\ \ y_n(\mathbf w^\top\mathbf x_n+b)\ge1\ \ \forall n\]s.t. 读作"满足"。目标是二次函数，约束是线性的，所以是<b>凸</b>问题，答案唯一。画面固定方向，只缩放 \(\|\mathbf w\|\)：缩得越小街越宽，直到有点闯进街里。`,
        bodyS: '街道的宽度由一根橡皮筋控制：\\(\\|\\mathbf w\\|\\) 越小，街越宽。规矩只有一条：<b>谁也不许站在街上</b>。<br>把 \\(\\|\\mathbf w\\|\\) 往小拖，街道撑开，直到有人被压在路面上（变红圈），说明撑过头了。刚好没人被压的那一刻，就是答案。',
        one: '约束 y·f(x) ≥ 1，最小化 ½‖w‖²，街宽 2/‖w‖。', next: '每个点一个约束，怎么用乘子解它？',
        hard: R`点 \(\mathbf x_n\) 到直线的距离是 \(\frac{|\mathbf w^\top\mathbf x_n+b|}{\|\mathbf w\|}\)（第 6 章）。规定最近点的分子为 1，距离就是 \(\frac1{\|\mathbf w\|}\)，两侧合起来 \(\frac2{\|\mathbf w\|}\)。最大化 \(\frac1{\|\mathbf w\|}\) 和最小化 \(\frac12\|\mathbf w\|^2\) 的解相同；写成平方是为了处处可导，\(\frac12\) 让梯度正好是 \(\mathbf w\)。`,
        ex: { q: R`两个点：\((1,1)\) 标 \(+1\)，\((-1,-1)\) 标 \(-1\)。验证 \(\mathbf w=(0.5,0.5)^\top,b=0\) 满足约束，并求街宽。`, s: [R`\((1,1)\)：\(+1\times(0.5+0.5)=1\) ✓；\((-1,-1)\)：\(-1\times(-1)=1\) ✓`, R`\(\|\mathbf w\|=\sqrt{0.5}=0.707\)，街宽 \(2/0.707=2.83\)`], a: R`街宽 \(2\sqrt2\)，正好是两点的距离，不可能更宽了` },
        scene: '2d', view: VB, knobs: [{ k: 'n', label: '\\(\\|\\mathbf w\\|\\)', min: .5, max: 4, step: .05, val: 2.6 }],
        draw(g, s) {
          const n0 = norm(SV.w), k = s.n / n0, w = scale(SV.w, k), b = SV.b * k; g.grid(1); street(g, w, b); pts(g, D.X, D.y); const bad = D.X.filter((x, i) => D.y[i] * (dot(w, x) + b) < 1 - 1e-3); bad.forEach(x => g.circle(x[0], x[1], .2, { c: 'red', w: 4 })); const u = LA.unit(w), h = 1 / s.n, c = scale(w, -b / dot(w, w)), t = [-u[1], u[0]], q = add(c, scale(t, 1.6)); g.arrow(q[0] - u[0] * h, q[1] - u[1] * h, q[0] + u[0] * h, q[1] + u[1] * h, { c: 'gold', w: 4, both: 1 }); g.text(q[0], q[1], `2/‖w‖ = ${fmt(2 / s.n)}`, { c: 'gold', bold: 1, tag: true, dx: 0, dy: -24 }); g.text(-3.2, 2.45, bad.length ? `${bad.length} 个点违反约束` : '所有约束都满足', { align: 'left', bold: 1, fs: 17, c: bad.length ? 'red' : 'green' }); s.r = { bad: bad.length, n0 };
        },
        info: s => s.r ? `\\(\\frac12\\|\\mathbf w\\|^2\\) = <b>${fmt(s.n ** 2 / 2, 3)}</b>。能满足全部约束的最小 ‖w‖ 约为 <b class="no">${fmt(s.r.n0, 3)}</b>` : ''
      },
      {
        sec: 'B 最大间隔', title: 'SVM 的对偶：每个点一个 α',
        noterm: ['外推'],
        why: ['原问题有 N 个约束，直接解不直观。', '对偶把问题变成"每个点有多重要"，而且数据只以内积的形式出现。', '日常：投票时每个人的票权不同｜工业现场：只需保存几十个关键样本就能做判断；第 9 章的核技巧就靠内积这一点'],
        q: '每个点一个约束，怎么用乘子解它？',
        body: R`每个约束配一个 \(\alpha_n\ge0\)：\[\mathcal L=\tfrac12\|\mathbf w\|^2-\sum_n\alpha_n\big[y_n(\mathbf w^\top\mathbf x_n+b)-1\big]\]对 \(\mathbf w\) 和 \(b\) 求导令零：\[\mathbf w=\sum_n\alpha_ny_n\mathbf x_n,\qquad\sum_n\alpha_ny_n=0\]代回去，\(\mathbf w\) 和 \(b\) 都消失，得到<b>对偶问题</b>：\[\max_{\boldsymbol\alpha\ge0}\ \sum_n\alpha_n-\tfrac12\sum_{n,m}\alpha_n\alpha_my_ny_m\,\mathbf x_n^\top\mathbf x_m\]画面真的在解它（序列最小优化 SMO 算法）：每步挑两个违反 KKT 最厉害的 \(\alpha\) 一起调，保持 \(\sum\alpha_ny_n=0\)。圆的大小就是 \(\alpha_n\)。`,
        bodyS: '每个点手里有一根弹簧，抵着街道边往外推，力气是 \\(\\alpha\\)。红队和蓝队的<b>总力气必须相等</b>，否则街道会被推跑。<br>一开始大家都没用力。每一步挑两个最不服气的点，一起调力气（红蓝总力气始终保持相等），街道随之转动。最后只剩街边的两三个点还在使劲，其余全都松手。',
        one: 'w 是样本的加权和，权重 α 由对偶问题求出。', next: '训练完以后，各个点的 α 有什么讲究？',
        hard: R`代回：第一项 \(\frac12\|\mathbf w\|^2=\frac12\sum_{n,m}\alpha_n\alpha_my_ny_m\mathbf x_n^\top\mathbf x_m\)。第二项里 \(\sum_n\alpha_ny_n\mathbf w^\top\mathbf x_n=\mathbf w^\top\mathbf w\)，是它的两倍；\(b\sum_n\alpha_ny_n=0\)；剩下 \(+\sum_n\alpha_n\)。合起来：\[d(\boldsymbol\alpha)=\sum_n\alpha_n-\frac12\|\mathbf w\|^2\]强对偶时 \(\frac12\|\mathbf w\|^2=\sum\alpha_n-\frac12\|\mathbf w\|^2\)，所以最优处 \(\sum_n\alpha_n=\|\mathbf w\|^2\)，这是手算时很好用的检查。`,
        ex: { q: R`\((1,1)\) 标 \(+1\)，\((-1,-1)\) 标 \(-1\)。解对偶问题。`, s: [R`\(\sum\alpha_ny_n=0\Rightarrow\alpha_1=\alpha_2=\alpha\)`, R`内积：\(\mathbf x_1^\top\mathbf x_1=\mathbf x_2^\top\mathbf x_2=2\)，\(\mathbf x_1^\top\mathbf x_2=-2\)，乘上 \(y_1y_2=-1\) 得 \(+2\)`, R`\(d=2\alpha-\frac12\alpha^2(2+2+2+2)=2\alpha-4\alpha^2\)`, R`\(d'=2-8\alpha=0\Rightarrow\alpha=0.25\)，\(\mathbf w=0.25(1,1)-0.25(-1,-1)\)`], a: R`\(\alpha_1=\alpha_2=0.25,\ \mathbf w=(0.5,0.5)^\top,\ b=0\)。检查：\(\sum\alpha_n=0.5=\|\mathbf w\|^2\) ✓` },
        scene: '2d', view: V, knobs: L.btns(), init(s) { s.H = L.svm(D.X, D.y, 1e4, dot, { hist: 1, tol: 1e-3 }).hist; s.n = s.H.length - 1; s.st = range(Math.min(s.n, 40) + 1, i => i <= 12 ? i : Math.round(12 + (s.n - 12) * (i - 12) / Math.max(1, Math.min(s.n, 40) - 12))); s.Z = s.H.map(h => { const w = [0, 1].map(d => sum(h.a.map((a, i) => a * D.y[i] * D.X[i][d]))); return { w, o: sum(h.a) - .5 * dot(w, w) }; }); },
        draw(g, s, t) {
          const i = L.play(s, t, .5, s.st.length - 1), k = s.st[i], h = s.H[k], z = s.Z[k], p = g.panel(0, 0, .66, 1, { title: `第 ${k} 步（共 ${s.n} 步）`, x: BX, y: BY, free: false }), mx = Math.max(...s.H[s.n].a); if (norm(z.w) > .05) street(p, z.w, h.b); h.a.forEach((a, n) => { if (a > 1e-6) p.dot(...D.X[n], { r: 7 + 17 * Math.sqrt(a / mx), c: 'gold', a: .55 }); }); pts(p, D.X, D.y); if (i && h.a.some(a => a > 0)) [h.i, h.j].forEach(n => { if (n >= 0 && k < s.n) p.circle(...D.X[n], .24, { c: 'purple', w: 3, dash: true }); });
          const q = L.P(g, [.69, 0, 1, .56], { title: '对偶目标值，只升不降', x: [0, s.st.length], y: [0, s.Z[s.n].o * 1.15], xt: [], yt: [], xl: '步' }); q.path(range(i + 1, j => [j, s.Z[s.st[j]].o]), { c: 'purple', w: 3.5 }); q.dot(i, z.o, { r: 7, c: 'purple', ring: 'ink' }); g.text(8.45, 2.7, '金色圆越大 = α 越大', { c: 'gold', bold: 1, fs: 13 }); g.text(8.45, 2.2, '紫圈 = 下一步要调的两个点', { c: 'purple', bold: 1, fs: 13, max: 250 }); s.r = { z, h };
        },
        info: s => s.r ? `\\(\\sum\\alpha_n\\) = <b>${fmt(sum(s.r.h.a), 3)}</b>，\\(\\|\\mathbf w\\|^2\\) = <b>${fmt(dot(s.r.z.w, s.r.z.w), 3)}</b>（到最优时相等），不为 0 的 α 有 <b class="no">${s.r.h.a.filter(a => a > 1e-6).length}</b> 个` : ''
      },
      {
        sec: 'B 最大间隔', title: '支持向量',
        g: { q: '把一个远离街道的点（不在街边上）删掉，重新训练，边界会怎样？', o: ['跟着挪一挪', '完全不变', '街道变窄'], a: 1, why: '它的约束没起作用，乘子 α = 0，对 w 没有任何贡献，删掉也没有影响。' },
        q: '训练完以后，各个点的 α 有什么讲究？',
        body: R`因为<b>互补松弛</b>：\[\alpha_n\big[y_n(\mathbf w^\top\mathbf x_n+b)-1\big]=0\]<ul><li>点在街外（\(y_nf(\mathbf x_n)\gt1\)）：\(\alpha_n=0\)，对 \(\mathbf w\) 没贡献；</li><li>\(\alpha_n\gt0\)：点必定正好在街边上，叫<b>支持向量</b>。</li></ul>预测只用支持向量：\[f(\mathbf x)=\sum_{n\in\text{SV}}\alpha_ny_n\,\mathbf x_n^\top\mathbf x+b\]取任一支持向量，由 \(y_n f(\mathbf x_n)=1\) 可求出 \(b=y_n-\mathbf w^\top\mathbf x_n\)。拖动点，看哪些会牵动街道。`,
        bodyS: '帐篷由几根桩子绷着，<b>只有拉紧绳子的那几根</b>决定它的形状；旁边堆着的备用桩挪来挪去，帐篷纹丝不动。<br>拖动远处的点，街道一点反应都没有。拖动金圈里的点，街道马上跟着转。再把一个远处的点拖进街里，它就变成了新的支持向量。',
        one: '只有街边的点 α > 0，边界由它们决定。', next: '点很少时，能不能不解方程，直接手算？',
        drag: '拖动任意一个点', scene: '2d', view: VB, init(s) { s.P = [[-1.7, -1.6], [-2.3, .2], [-.9, -.3], [-.4, -1.8], [-1.6, 1], [1.4, 1.5], [2.4, .3], [.7, .5], [1.9, -1], [.4, 2]]; s.y = range(10, i => i < 5 ? -1 : 1); },
        draw(g, s) {
          g.grid(1); const m = L.svm(s.P, s.y, 1e4, dot, { it: 3000, tol: 1e-4 }), ok = Math.max(...m.a) < 9e3; if (!s.locked) { if (ok) { street(g, m.w, m.b); m.sv.forEach(i => { g.circle(...s.P[i], .27, { c: 'gold', w: 5 }); g.text(...s.P[i], `α=${fmt(m.a[i], 3)}`, { c: 'gold', bold: 1, dy: -46, fs: 14 }); }); } else g.text(0, 2.45, '两类已经不能用直线分开，硬间隔无解', { c: 'red', bold: 1, fs: 17 }); s.r = { n: m.sv.length, ok, w: ok ? 2 / norm(m.w) : 0 }; } s.P.forEach((p, i) => g.handle('p' + i, p, { c: s.y[i] > 0 ? 'red' : 'blue', r: 8 }));
        },
        info: s => !s.r ? '' : s.r.ok ? `支持向量 <b>${s.r.n}</b> 个，街宽 <b class="no">${fmt(s.r.w, 3)}</b>` : '下一节的软间隔就是为这种情况准备的'
      },
      {
        sec: 'B 最大间隔', title: '手算一道 SVM',
        q: '点很少时，怎么手算？',
        body: R`考试里的小数据集不必解二次规划，按几何来：<ol><li><b>猜支持向量</b>：找两类之间离得最近的一对点，或"点对边"；</li><li><b>定方向</b>：\(\mathbf w\) 沿最近连线的方向，边界是中垂线；</li><li><b>定缩放</b>：让支持向量处 \(y_nf(\mathbf x_n)=1\)，解出 \(\mathbf w,b\)；</li><li><b>求 \(\alpha\)</b>：\(\mathbf w=\sum\alpha_ny_n\mathbf x_n\) 和 \(\sum\alpha_ny_n=0\)；</li><li><b>检查</b>：其余点 \(y_nf\ge1\)，所有 \(\alpha_n\ge0\)，\(\sum\alpha_n=\|\mathbf w\|^2\)。</li></ol>第 5 步通过，就是 KKT 全部成立，保证是最优解。`,
        bodyS: '两座岛之间修桥，先找<b>最近的两个岸点</b>，桥就架在它们之间。海峡的正中线垂直于桥，就是分界线。<br>有时最近的是"一个岬角对着一段平直的海岸"，那么中线和海岸平行，三个点都算支持向量。换三种摆法，一步步看答案怎么出来。',
        one: '最近的点定方向，y·f = 1 定缩放，再用 KKT 检查。', next: '数据分不干净，总有点站在街上，怎么办？',
        ex: { q: R`\((2,3)\) 标 \(+1\)，\((4,3)\) 标 \(+1\)，\((0,1)\) 标 \(-1\)。求 \(\mathbf w,b,\boldsymbol\alpha\)、街宽。`, s: [R`最近的一对：\((2,3)\) 和 \((0,1)\)，差 \((2,2)\)，所以 \(\mathbf w=c(1,1)\)`, R`\(c(2+3)+b=1\)，\(c(0+1)+b=-1\)，相减 \(4c=2\)，\(c=0.5,\ b=-1.5\)`, R`检查 \((4,3)\)：\(0.5\times7-1.5=2\ge1\) ✓，所以它的 \(\alpha=0\)`, R`\(\mathbf w=\alpha(2,3)-\alpha(0,1)=\alpha(2,2)\Rightarrow\alpha=0.25\)`], a: R`\(\mathbf w=(0.5,0.5)^\top,\ b=-1.5\)，\(\boldsymbol\alpha=(0.25,0,0.25)\)，街宽 \(2/\|\mathbf w\|=2.83\)` },
        scene: '2d', view: { x: [-2.4, 6], y: [-1.7, 5] }, knobs: [{ type: 'chips', k: 'q', label: '题目', opts: Object.keys(HX).map(k => [k, HX[k].n]), val: 'b' }, ...L.btns()],
        init(s) { s.M = {}; Object.keys(HX).forEach(k => { s.M[k] = L.svm(HX[k].X, HX[k].y, 1e4, dot, { tol: 1e-9 }); }); },
        draw(g, s, t) {
          if (s.key !== s.q) { s.key = s.q; s.i = 0; s.tl = t; } const i = L.play(s, t, 1.6, 4), h = HX[s.q], m = s.M[s.q], T = ['1 找最近的点', '2 w 沿连线，边界是中垂线', '3 缩放到 y·f = 1，画出街道', '4 求 α', '5 检查 KKT']; g.grid(1); g.axes({ at: [0, 0], xt: [1, 2, 3, 4, 5], yt: [1, 2, 3, 4] }); const A = s.q === 'c' ? [1, 2] : h.X[0], B = s.q === 'c' ? [1, 0] : h.X[1], md = lerp(A, B, .5); if (i >= 2) street(g, m.w, m.b); else if (i === 1) L.hline(g, m.w, m.b, { c: 'ink', w: 4 }); g.line(...A, ...B, { c: 'gold', w: 3.5, dash: true }); if (i >= 1) { const u = LA.unit(m.w); g.arrow(...md, md[0] + u[0] * .9, md[1] + u[1] * .9, { c: 'purple', w: 4, label: 'w', lk: .55, lo: g.narrow ? -16 : 18 }); }
          h.X.forEach((x, n) => { if (i >= 3 && m.a[n] > 1e-6) g.circle(...x, .26, { c: 'gold', w: 5 }); g.dot(...x, { r: 9, c: h.y[n] > 0 ? 'red' : 'blue', ring: 'ink' }); g.text(...x, `(${x.join(', ')})`, { bold: 1, dx: 0, dy: 38, c: h.y[n] > 0 ? 'red' : 'blue' }); if (i >= 3) g.text(...x, `α = ${fmt(m.a[n])}` + (i >= 4 ? `${g.narrow ? '\n' : '，'}y·f = ${fmt(h.y[n] * m.f(x), 1)}` : ''), { bold: 1, dy: -40, dx: g.narrow && x[0] === 0 ? 22 : 0, c: 'gold' }); }); g.text(-2.2, 4.75, T[i], { align: 'left', bold: 1, fs: 18 }); s.r = { m, i };
        },
        info: s => s.r && s.r.i >= 2 ? `\\(\\mathbf w=(${s.r.m.w.map(v => +v.toFixed(2)).join(',\\ ')})^\\top,\\ b=${+s.r.m.b.toFixed(2)}\\)；\\(\\sum\\alpha_n\\) = ${fmt(sum(s.r.m.a))}，\\(\\|\\mathbf w\\|^2\\) = ${fmt(dot(s.r.m.w, s.r.m.w))}` : '点"走一步"继续'
      },
      {
        sec: 'C 软间隔', title: '软间隔',
        g: { q: R`参数 \(C\) 是对"站在街上"的罚款单价。把 \(C\) 调得很小，街道会？`, o: ['变窄，违规的点必须减少', '宽度不变，只有边界平移', '变宽，容忍更多违规'], a: 2, why: R`罚款便宜，就更在乎街宽。\(C\) 很大时寸步不让，街道变窄，容易被个别点带偏。` },
        q: '数据分不干净，怎么办？',
        body: R`这种改法叫<b>软间隔</b>（soft margin）。给每个点一个<b>松弛变量</b> \(\xi_n\ge0\)（读 xi），表示它越过自己那侧街边多少：\[\min\ \frac12\|\mathbf w\|^2+C\sum_n\xi_n\ \ \text{s.t.}\ y_nf(\mathbf x_n)\ge1-\xi_n,\ \xi_n\ge0\]\(\xi=0\) 守规矩；\(0\lt\xi\le1\) 站在街上但没过中线；\(\xi\gt1\) 分错了。对偶问题几乎不变，只多了上限：\[0\le\alpha_n\le C\]正好在街边的点 \(0\lt\alpha_n\lt C\)；越界的点 \(\alpha_n=C\)，都算支持向量。\(C\) 是超参数，用交叉验证挑。`,
        bodyS: '修街时总有几户钉子户。与其为了一户把整条街修得又窄又歪，不如让他<b>占道，按占的距离交罚款</b>，单价是 \\(C\\)。<br>单价低，街修得很宽，占道的一大片；单价高，街修得很窄，谁都不肯占。拖动 \\(C\\)，看红线（每户占道的距离）和街宽此消彼长。',
        one: '街宽和违规罚款做交换，C 是罚款单价。', next: '这个带 ξ 的式子，和第 6 章的损失函数有什么关系？',
        hard: R`为 \(\xi_n\ge0\) 再配乘子 \(\beta_n\ge0\)：\[\mathcal L=\tfrac12\|\mathbf w\|^2+C\sum\xi_n-\sum\alpha_n[y_nf(\mathbf x_n)-1+\xi_n]-\sum\beta_n\xi_n\]对 \(\xi_n\) 求导：\(C-\alpha_n-\beta_n=0\)。因为 \(\beta_n\ge0\)，所以 \(\alpha_n\le C\)。\(\xi_n\) 的系数全为 0，从对偶目标里消失。互补松弛 \(\beta_n\xi_n=0\)：若 \(\xi_n\gt0\)，则 \(\beta_n=0\)，\(\alpha_n=C\)。`,
        scene: '2d', view: VB, knobs: [{ k: 'lc', label: '\\(\\log_{10}C\\)', min: -2, max: 2, step: .25, val: 0 }], init(s) { s.c = {}; },
        draw(g, s) {
          const lc = s.locked ? 0 : s.lc, C = 10 ** lc, m = s.c[lc] || (s.c[lc] = L.svm(M.X, M.y, C, dot, { it: 20000, tol: 1e-4 })), n = norm(m.w), u = scale(m.w, 1 / n); g.grid(1); if (s.locked) { pts(g, M.X, M.y); return; } street(g, m.w, m.b); let xi = 0, bad = 0; M.X.forEach((x, i) => { const e = Math.max(0, 1 - M.y[i] * m.f(x)); if (e > 1e-3) { xi += e; const q = add(x, scale(u, M.y[i] * e / n)); g.line(...x, ...q, { c: 'red', w: 2.5 }); if (e > 1) { bad++; } } }); pts(g, M.X, M.y); M.X.forEach((x, i) => { if (m.a[i] > 1e-5) g.circle(...x, .16, { c: m.a[i] > C * .999 ? 'orange' : 'gold', w: 3 }); if (M.y[i] * m.f(x) < 0) g.cross(...x, { c: 'ink', r: 8, w: 2.5 }); }); g.text(-3.2, 2.45, '橙圈 α = C（越界），金圈 0 < α < C（街边），✕ 分错', { align: 'left', bold: 1, fs: 13, tag: true }); s.r = { C, n, xi, bad, sv: m.a.filter(a => a > 1e-5).length };
        },
        info: s => s.r ? `C = ${s.r.C.toPrecision(2)}：街宽 <b style="color:#b7791f">${fmt(2 / s.r.n)}</b>，\\(\\sum\\xi_n\\) = <b class="no">${fmt(s.r.xi)}</b>，分错 ${s.r.bad} 个，支持向量 ${s.r.sv} 个` : ''
      },
      {
        sec: 'C 软间隔', title: 'hinge 损失：SVM 也是"损失 + 正则化"',
        q: '带 ξ 的式子，和损失函数有什么关系？',
        body: R`最优时 \(\xi_n\) 一定取允许的最小值，即 \(\xi_n=\max(0,\,1-y_nf(\mathbf x_n))\)。代进去，约束全没了：\[\min_{\mathbf w,b}\ \underbrace{\sum_n\max\big(0,1-y_nf(\mathbf x_n)\big)}_{\text{hinge 损失}}+\frac1{2C}\|\mathbf w\|^2\]和岭回归、正则化逻辑回归是<b>同一个模板</b>：损失 + \(\frac\lambda2\|\mathbf w\|^2\)，\(\lambda=1/C\)，只是损失不同。横轴 \(z=yf(\mathbf x)\) 是"分对的程度"。hinge 在 \(z\ge1\) 后正好为 0，所以那些点没有贡献，这就是支持向量稀疏的来源；逻辑损失永远不为 0，每个点都沾点边。`,
        bodyS: '三种扣分办法。0/1：错了扣 1 分，对了不扣，简单但没法求坡度。逻辑损失：再对也扣一点点，催你更有把握。<b>hinge</b>：过了安全线就一分不扣，不过线按差距扣，像一扇合页，一半平一半斜。<br>拖动 \\(z\\)，看同一个点在几种规则下各扣多少。',
        one: 'SVM = hinge 损失 + L2 正则化，λ = 1/C。', next: '直线再宽，也分不开"圆圈套圆点"。下一章：让直线学会拐弯。',
        ex: { q: R`三个 \(y=+1\) 的点，\(f=1.5,\ 0.3,\ -0.5\)。各自的 \(\xi\)（hinge 损失）是多少？分别处在什么位置？`, s: [R`\(\max(0,1-1.5)=0\)：街外，守规矩`, R`\(\max(0,1-0.3)=0.7\)：在街上，但分对了`, R`\(\max(0,1+0.5)=1.5\)：过了中线，分错`], a: '0、0.7、1.5' },
        scene: '2d', view: V, knobs: [{ k: 'z', label: '\\(z=y\\,f(\\mathbf x)\\)', min: -2.4, max: 2.8, step: .1, val: .3 }],
        draw(g, s) {
          const z = s.z, F = [['0/1 损失', 'gray', u => u < 0 ? 1 : 0], ['平方误差 (1−z)²', 'orange', u => (1 - u) ** 2], ['逻辑损失 log₂(1+e⁻ᶻ)', 'blue', u => Math.log2(1 + Math.exp(-u))], ['hinge max(0, 1−z)', 'red', u => Math.max(0, 1 - u)]], p = L.P(g, [0, 0, 1, 1], { title: '一个样本的损失', x: [-2.6, 3], y: [-.35, 4.3], at: [-2.6, 0], xt: [-2, -1, 0, 1, 2], yt: [0, 1, 2, 3, 4], xl: 'z' }); p.rect(-2.6, 0, 2.6, 4.25, { fill: 'red', fa: .06, c: null, r: 0 }); p.rect(0, 0, 1, 4.25, { fill: 'gold', fa: .12, c: null, r: 0 }); p.rect(1, 0, 2, 4.25, { fill: 'green', fa: .08, c: null, r: 0 }); [[-1.3, '分错'], [.5, '街上'], [2, '街外']].forEach(([x, n]) => p.text(x, -.22, n, { c: 'mut', bold: 1, dy: g.narrow ? 17 : 6 })); p.line(-2.6, 1, 0, 1, { c: 'gray', w: 3 }); p.line(0, 0, 3, 0, { c: 'gray', w: 3 }); F.slice(1).forEach(([, c, f]) => p.clip(() => p.plot(u => Math.min(9, f(u)), -2.6, 3, { c, w: c === 'red' ? 4.5 : 3 }))); p.line(z, 0, z, 4.2, { c: 'mut', dash: true, w: 1.5 }); F.forEach(([, c, f]) => { if (f(z) < 4.3) p.dot(z, f(z), { r: 7, c, ring: 'ink' }); }); F.slice().reverse().forEach(([n, c, f], i) => p.text(2.3, 3.95 - i * .32, `${n}：${fmt(f(z))}`, { c, bold: 1, align: 'right' }));
        },
        info: s => `hinge = <b class="no">${fmt(Math.max(0, 1 - s.z))}</b>，坡度 ${s.z < 1 ? '−1（还在推）' : '0（不再出力，α = 0）'}`,
        note: '逻辑损失用了以 2 为底的对数，只是为了让它在 z = 0 处等于 1，方便比较；和自然对数只差一个常数倍。'
      }
    ],
    quiz: [
      { q: R`最优点处某个约束 \(g(\mathbf x)=-0.7\)（要求 \(g\le0\)）。它的乘子 \(\alpha\) 是？`, o: ['0.7', '0', '某个正数', '无法判断'], a: 1, e: R`互补松弛 \(\alpha g=0\)，\(g\neq0\)，所以 \(\alpha=0\)。约束没贴住边界，不起作用。` },
      { q: R`训练得到 \(\mathbf w=(3,4)^\top\)。硬间隔 SVM 的街道总宽度是？`, o: ['5', '0.2', '10', '0.4'], a: 3, e: R`\(\|\mathbf w\|=5\)，总宽 \(2/5=0.4\)。0.2 是单侧的间隔。` },
      { q: '硬间隔 SVM 训练完后，删掉所有非支持向量再重新训练，得到的边界？', o: ['和原来一模一样', '街道变窄', '取决于删掉点的个数', '变成无解'], a: 0, e: R`非支持向量的 \(\alpha=0\)，约束不起作用，去掉后原来的解仍满足 KKT，仍是最优。` },
      { q: R`软间隔 SVM 里，把 \(C\) 从 1 增大到 1000，通常会？`, o: ['街道变宽，训练错误变得更多', '街道不变', '街道变窄，更容易过拟合', '变成逻辑回归'], a: 2, e: R`违规的代价变高，模型宁可把街修窄也不让点越界，对个别噪声点更敏感。` },
      { q: '凸问题里，关于对偶函数 d(α)（α ≥ 0），哪句对？', o: ['它的值大于原问题的最优值', '它的值不超过原问题最优值', '对偶问题是另一个优化问题，两边的值没有固定的大小关系', '只在 α = 0 时它才有意义'], a: 1, e: R`对可行的 \(\mathbf x\)，\(\mathcal L=f+\alpha g\le f\)，再对 \(\mathbf x\) 取最小只会更小。最大的下界在强对偶时等于最优值。` },
      { q: R`对偶问题里，训练数据以什么形式出现？`, o: ['两两之间的内积', '每个点到原点的长度', '两类各自的均值向量', '协方差矩阵的逆矩阵'], a: 0, e: '只用到内积，所以把内积换成别的"相似度"就能得到非线性分类器，这是下一章核技巧的起点。' }
    ],
    drills: [
      { q: R`最小化 \(x^2+2y^2\)，满足 \(x+y=3\)。求最优点、最优值和乘子。`, en: R`Minimise \(x^2+2y^2\) subject to \(x+y=3\). Determine the optimal point, the optimal value and the multiplier.`, s: [R`\(\mathcal L=x^2+2y^2+\lambda(x+y-3)\)`, R`\(2x+\lambda=0,\ 4y+\lambda=0\Rightarrow x=2y\)`, R`代入约束：\(3y=3\)`], a: R`\((2,1)\)，最优值 6，\(\lambda=-4\)。约束右边从 3 变到 3.1，最优值约增加 \(0.4\)` },
      { q: R`最小化 \((x-2)^2+(y-1)^2\)，满足 \(x+y\le1\)。用 KKT 求解。`, en: R`Minimise \((x-2)^2+(y-1)^2\) subject to \(x+y\le1\). Solve using the KKT conditions.`, s: [R`无约束最低点 \((2,1)\)：\(2+1=3\gt1\)，不可行，所以约束起作用`, R`平稳：\(2(x-2)+\alpha=0,\ 2(y-1)+\alpha=0\Rightarrow x-2=y-1\)`, R`配合 \(x+y=1\)：\(x=1,\ y=0\)`, R`\(\alpha=2(2-1)=2\ge0\) ✓，互补松弛：\(2\times0=0\) ✓`], a: R`\((1,0)\)，\(\alpha=2\)，最优值 2` },
      { q: R`\((0,2)\) 和 \((2,2)\) 标 \(+1\)，\((1,0)\) 标 \(-1\)。求硬间隔 SVM 的 \(\mathbf w,b\)、街宽和全部 \(\alpha\)。`, en: R`The points \((0,2)\) and \((2,2)\) are labelled \(+1\), and \((1,0)\) is labelled \(-1\). Determine \(\mathbf w,b\), the margin width and all \(\alpha\) of the hard-margin SVM.`, s: [R`红点连成水平边 \(x_2=2\)，蓝点在 \(x_2=0\)，所以边界是 \(x_2=1\)，\(\mathbf w=(0,c)\)`, R`\(2c+b=1,\ b=-1\Rightarrow c=1\)，\(\mathbf w=(0,1)^\top,\ b=-1\)，街宽 2`, R`\(\mathbf w=\alpha_1(0,2)+\alpha_2(2,2)-\alpha_3(1,0)\)：第 1 维 \(2\alpha_2-\alpha_3=0\)，第 2 维 \(2\alpha_1+2\alpha_2=1\)`, R`\(\alpha_1+\alpha_2=\alpha_3\)，解得 \(\alpha_3=0.5\)`], a: R`\(\mathbf w=(0,1)^\top,\ b=-1\)，街宽 2，\(\boldsymbol\alpha=(0.25,0.25,0.5)\)。检查：\(\sum\alpha=1=\|\mathbf w\|^2\) ✓` },
      { q: R`\(\mathbf w=(1,-1)^\top,\ b=0.5,\ C=2\)。四个点：\((2,0)\) 标 \(+1\)，\((1,1)\) 标 \(+1\)，\((0,1)\) 标 \(-1\)，\((1,0)\) 标 \(-1\)。求每个 \(\xi\) 和软间隔目标值。`, en: R`\(\mathbf w=(1,-1)^\top,\ b=0.5,\ C=2\). Four points: \((2,0)\) labelled \(+1\), \((1,1)\) labelled \(+1\), \((0,1)\) labelled \(-1\), \((1,0)\) labelled \(-1\). Compute every \(\xi\) and the value of the soft-margin objective.`, s: [R`\(f\)：\(2.5,\ 0.5,\ -0.5,\ 1.5\)`, R`\(yf\)：\(2.5,\ 0.5,\ 0.5,\ -1.5\)`, R`\(\xi=\max(0,1-yf)\)：\(0,\ 0.5,\ 0.5,\ 2.5\)，和为 3.5`, R`目标 \(=\frac12\times2+2\times3.5\)`], a: R`\(\xi=(0,0.5,0.5,2.5)\)，目标值 8。第 4 个点 \(\xi\gt1\)，被分错` }
    ],
    summary: [
      { t: '拉格朗日乘子', d: '梯度平行；λ 是约束的价格', f: R`\mathcal L=f+\lambda h` },
      { t: 'KKT', d: '平稳、可行、α ≥ 0、互补松弛', f: R`\alpha\,g(\mathbf x)=0` },
      { t: '最大间隔', d: '街宽 2/‖w‖', f: R`\min\tfrac12\|\mathbf w\|^2,\ y_nf(\mathbf x_n)\ge1` },
      { t: '对偶', d: '只剩内积，每个点一个 α', f: R`\max\sum\alpha_n-\tfrac12\|\mathbf w\|^2` },
      { t: '支持向量', d: 'α > 0 的点决定边界', f: R`\mathbf w=\sum_n\alpha_ny_n\mathbf x_n` },
      { t: '软间隔', d: 'C 是违规单价；等价于 hinge + L2', f: R`\sum\max(0,1-y_nf)+\tfrac1{2C}\|\mathbf w\|^2` }
    ],
    read: [
      { b: 'bishop', s: '7.1 节', t: '读最大间隔、对偶和软间隔' },
      { b: 'pml1', s: '8.5 节、17.3 节', t: '读约束优化与 KKT，再看 SVM' }
    ]
  });
  void sub;
})();
