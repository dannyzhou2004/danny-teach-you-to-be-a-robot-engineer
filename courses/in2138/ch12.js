/* IN2138 第 12 章：EKF 与 UKF。链条：弯函数 → 切线 → 雅可比 → 测距一步 → 朝向误差变横向误差 → 代表点 → 手算 → 香蕉形对比 → EKF 过度自信 → 总账 */
(function () {
  const L = LIB_in2138, { seg, fmt } = LA;
  const memo = {};
  const once = (k, f) => memo[k] || (memo[k] = f());
  /* y = x²/5 的画图：横轴 x，纵轴 y */
  const sq = x => x * x / 5;
  const FV = { x: [-2, 7], y: [-1.6, 8] };
  const axes = g => { g.line(-2, 0, 7, 0, { c: 'mut' }); g.line(0, -1.6, 0, 8, { c: 'mut' }); g.text(6.6, -.45, 'x', { c: 'mut', fs: 14 }); g.text(.4, 7.7, 'y', { c: 'mut', fs: 14 }); g.path(LA.range(101, i => { const x = -1 + i * .07; return [x, sq(x)]; }), { c: 'gray', w: 3 }); };
  const xs = once('xs', () => { const f = LA.rng(7); return LA.range(600, () => f.n()); });
  /* 距离信标的更新：信标在原点 */
  const ekfRange = (m, P, z, R) => { const r = Math.hypot(...m), H = [m[0] / r, m[1] / r], PH = [P[0][0] * H[0] + P[0][1] * H[1], P[1][0] * H[0] + P[1][1] * H[1]], S = H[0] * PH[0] + H[1] * PH[1] + R, K = [PH[0] / S, PH[1] / S], e = z - r; return { r, H, S, K, x: [m[0] + K[0] * e, m[1] + K[1] * e], P: [[P[0][0] - K[0] * PH[0], P[0][1] - K[0] * PH[1]], [P[1][0] - K[1] * PH[0], P[1][1] - K[1] * PH[1]]] }; };
  const blob = (g, m, P, k, c, fa = .2) => { g.poly(L.ellipse(m, P, k), { fill: c, fa, c, w: 2.5 }); g.dot(...m, { r: 5, c }); };
  /* 极坐标转直角：r=10±0.2 m，θ=90°±sθ */
  const polar = st => once('pol' + st, () => {
    const f = LA.rng(3), pts = LA.range(3000, () => { const r = 10 + .2 * f.n(), th = Math.PI / 2 + st * f.n(); return [r * Math.cos(th), r * Math.sin(th)]; });
    const h = (r, th) => [r * Math.cos(th), r * Math.sin(th)], a = Math.sqrt(3);
    const sig = [[10, Math.PI / 2, 1 / 3], [10 + a * .2, Math.PI / 2, 1 / 6], [10 - a * .2, Math.PI / 2, 1 / 6], [10, Math.PI / 2 + a * st, 1 / 6], [10, Math.PI / 2 - a * st, 1 / 6]].map(([r, th, w]) => ({ p: h(r, th), w }));
    const mean = P => [LA.mean(P.map(p => p[0])), LA.mean(P.map(p => p[1]))];
    return { pts, sig, mc: mean(pts), ukf: [LA.sum(sig.map(s => s.w * s.p[0])), LA.sum(sig.map(s => s.w * s.p[1]))], ekf: [0, 10], exact: 10 * Math.exp(-st * st / 2) };
  });
  /* 过度自信：先验 (5,0)，方差 diag(1,25)，测距 5（方差 0.04） */
  const post = once('post', () => { const f = LA.rng(11), out = []; let tries = 0; while (out.length < 900 && tries < 3e5) { tries++; const p = [5 + f.n(), 5 * f.n()], d = Math.hypot(...p) - 5; if (f() < Math.exp(-d * d / .08)) out.push(p); } return out; });
  const E = ekfRange([5, 0], [[1, 0], [0, 25]], 5, .04);
  const inside = once('ins', () => { const P = E.P; return post.filter(p => { const dx = p[0] - E.x[0], dy = p[1] - E.x[1], det = P[0][0] * P[1][1] - P[0][1] * P[1][0], m = (P[1][1] * dx * dx - 2 * P[0][1] * dx * dy + P[0][0] * dy * dy) / det; return m <= 4; }).length / post.length; });

  RCI.chapter(12, {
    title: 'EKF 与 UKF', en: 'Extended and Unscented Kalman Filters',
    intro: {
      need: '第 11 章的预测和更新。会对一个量求偏导最好；不会也能跟着表格做。',
      goals: ['说明非线性为什么让高斯变形', '手算一步 EKF 测距更新', '写出一维的代表点并算均值方差', '说出两种方法各在什么时候不行']
    },
    steps: [
      {
        sec: 'A 弯函数', title: '弯着的关系把钟形弄歪',
        why: ['测距、测角、转弯，关系几乎都是弯的。', '卡尔曼公式默认直线关系，弯了就要想办法。', '日常：角度差一点，远处的落点差很多｜工业现场：雷达测到距离和角度，地图要直角坐标'],
        q: '高斯输入经过弯的函数，输出还是高斯吗？',
        g: { q: '\\(x\\) 服从以 2.5 为中心的高斯分布，\\(y=x^2/5\\)。\\(y\\) 的平均值和"把 2.5 代进去"得到的值是什么关系？', o: ['仅当方差超过均值时才不等', '一般不等，弯曲会把均值推开', '两者恒等，均值代进去就行'], a: 1, why: '右边的样本被函数拉得更远，左边的挤在一起，平均值偏向大的一侧。' },
        body: R`灰线是 \(y=x^2/5\)。蓝点是 \(x\) 的样本（均值 2.5），沿曲线映到纵轴得橙点。橙点的分布<b>歪了</b>：上头拖长尾。<br>绿线是"把均值代进函数"，红线是橙点的真实平均，二者<b>不重合</b>。拖 \(\sigma\)：越不确定，差得越多。`,
        bodyS: '一群人身高差不多，但体重和身高是弯的关系：平均身高对应的体重，并不等于大家体重的平均。',
        one: '非线性让分布变形，均值也会偏。', next: '能不能把弯线当直线看？',
        knobs: [{ k: 's', label: '输入标准差 σ', min: .2, max: 1.2, step: .2, val: 1, fmt: v => fmt(v, 1) }],
        scene: '2d', view: FV,
        draw(g, s) {
          axes(g); if (s.locked) { g.dot(2.5, 0, { r: 7, c: 'blue' }); g.line(2.5, 0, 2.5, sq(2.5), { c: 'green', w: 2, dash: [5, 5] }); g.line(2.5, sq(2.5), 0, sq(2.5), { c: 'green', w: 2, dash: [5, 5] }); return; }
          const P = xs.map(u => 2.5 + s.s * u).filter(x => x > -1 && x < 6); P.slice(0, 250).forEach(x => { g.dot(x, 0, { r: 2.5, c: 'blue' }); g.dot(0, sq(x), { r: 2.5, c: 'orange' }); });
          const m = LA.mean(xs.map(u => sq(2.5 + s.s * u))); g.line(0, sq(2.5), 6.5, sq(2.5), { c: 'green', w: 2.5 }); g.line(0, m, 6.5, m, { c: 'red', w: 2.5, dash: [7, 5] }); s.st = [sq(2.5), m];
        },
        info: s => s.locked || !s.st ? '' : '均值代入 ' + fmt(s.st[0]) + '　样本平均 <b>' + fmt(s.st[1]) + '</b>　差 ' + fmt(s.st[1] - s.st[0])
      },
      {
        sec: 'A 弯函数', title: '在估计点上画切线',
        why: ['直线关系时卡尔曼公式可以照用。', '在当前估计附近，弯线和切线差不多。', '日常：走在地球上，脚下当平的｜工业现场：扩展卡尔曼滤波是机器人定位的常见做法'],
        q: 'EKF 怎样处理弯的函数？',
        body: R`<b>扩展卡尔曼滤波</b>（Extended Kalman Filter，EKF）：在当前均值 \(\mu\) 处用<b>切线</b>代替曲线。<br>\[y\approx h(\mu)+h'(\mu)(x-\mu),\qquad \mathrm{Var}(y)\approx h'(\mu)^2\sigma^2\]<br>斜率 \(h'\) 决定不确定性放大几倍。切线离曲线越远（\(\sigma\) 大或弯得急），误差越大。`,
        bodyS: '弯路上只看脚下几步，它就是直的。看得太远，直路的假设就带你冲出路面。',
        one: 'EKF 在均值处做切线近似。', next: '几个变量的时候"斜率"是什么？',
        ex: { q: R`\(h(x)=x^2\)，\(\mu=2,\sigma^2=1\)。按切线法求均值和方差。`, s: [R`\(h(2)=4\)，\(h'(2)=4\)`, R`方差 \(4^2\times1=16\)`], a: '均值 4，方差 16（真实值是 5 和 18）' },
        knobs: [{ k: 'm', label: '估计点 μ', min: 0, max: 5, step: .5, val: 2.5, fmt: v => fmt(v, 1) }, { k: 's', label: '标准差 σ', min: .2, max: 1.2, step: .2, val: .6, fmt: v => fmt(v, 1) }],
        scene: '2d', view: FV,
        draw(g, s) { axes(g); const k = 2 * s.m / 5, T = x => sq(s.m) + k * (x - s.m); g.line(s.m - 2, T(s.m - 2), s.m + 2, T(s.m + 2), { c: 'purple', w: 3 }); g.dot(s.m, sq(s.m), { r: 7, c: 'purple', ring: 'white' }); g.line(s.m - s.s, 0, s.m + s.s, 0, { c: 'blue', w: 8 }); const y0 = T(s.m - s.s), y1 = T(s.m + s.s); g.line(0, y0, 0, y1, { c: 'orange', w: 8 }); },
        info: s => '斜率 h′ = ' + fmt(2 * s.m / 5) + '　输入 σ = ' + fmt(s.s, 1) + '　输出 σ ≈ <b>' + fmt(Math.abs(2 * s.m / 5) * s.s) + '</b>'
      },
      {
        sec: 'B EKF', title: '雅可比：一张斜率表',
        why: ['机器人状态有好几个量。', '每个输出对每个输入都有一个斜率。', '日常：体重受饮食和运动两个因素影响，各有各的斜率｜工业现场：代码里每个传感器模型都配一个雅可比函数'],
        q: '多个变量时切线是什么？',
        body: R`<b>雅可比矩阵</b>（Jacobian）\(H\)：第 \(i\) 行第 \(j\) 列是第 \(i\) 个输出对第 \(j\) 个状态的偏导（只动这一个量时的变化率）。<br>原点处信标测机器人 \((x,y)\)：<table><tr><th>测量 \(h\)</th><th>\(H\)</th></tr><tr><td>距离 \(r=\sqrt{x^2+y^2}\)</td><td>\((x/r,\ y/r)\)</td></tr><tr><td>方位角 \(\theta\)</td><td>\((-y/r^2,\ x/r^2)\)</td></tr></table>`,
        bodyS: '距离只在"朝着信标方向"上敏感；角度只在"横着走"时敏感。雅可比就是这两个敏感方向。',
        one: '雅可比把每个量的影响列成表。', next: '用它走一步更新。',
        drag: '拖机器人',
        scene: '2d', view: { x: [-2, 9], y: [-1.5, 7] },
        init(s) { s.p = [3, 4]; },
        draw(g, s) { s.p[0] = LA.clamp(s.p[0], .5, 8); s.p[1] = LA.clamp(s.p[1], .5, 6); const [x, y] = s.p, r = Math.hypot(x, y); g.dot(0, 0, { r: 9, c: 'gold' }); g.text(0, -.7, '信标', { c: 'gold', bold: 1 }); g.line(0, 0, x, y, { c: 'mut', w: 1.5, dash: [5, 5] }); g.arrow(x, y, x + 1.3 * x / r, y + 1.3 * y / r, { c: 'green', w: 4 }); g.arrow(x, y, x - 1.3 * y / r, y + 1.3 * x / r, { c: 'purple', w: 4 }); g.handle('p', s.p, { c: 'blue', r: 10 }); },
        info: s => { const [x, y] = s.p, r = Math.hypot(x, y); return 'r = ' + fmt(r) + '<br>测距 H = (' + fmt(x / r) + ', ' + fmt(y / r) + ')（绿）<br>测角 H = (' + fmt(-y / r / r) + ', ' + fmt(x / r / r) + ')（紫方向）'; }
      },
      {
        sec: 'B EKF', title: 'EKF 测距更新一步',
        why: ['考试的典型计算。', '除了多算一次 h 和 H，和上一章一样。', '日常：按定位模块的提示修正估计｜工业现场：超宽带测距室内定位'],
        q: '一步 EKF 更新怎么做？',
        body: R`<b>新息用真函数</b> \(z-h(x^-)\)，增益和协方差用 \(H\)：<br>\[S=HP^-H^T+R,\;K=P^-H^T/S\]\[x=x^-+K\,(z-h(x^-)),\;P=(I-KH)P^-\]<br>画面：信标在原点，估计 (3,4)，协方差单位阵。拖读数 \(z\)：椭圆沿<b>视线方向</b>变扁，横向不变。`,
        bodyS: '信标说你比想象的远：沿着你和信标的连线往外挪一点。左右偏了没有，它一点信息也给不了。',
        one: '测距只收窄视线方向。', next: '运动模型弯了怎么办？',
        ex: {
          q: R`\(x^-=(3,4)\)，\(P^-=I\)，\(R=1\)，读数 \(z=6\)。`,
          s: [R`\(h=5\)，\(H=(0.6,\ 0.8)\)`, R`\(S=0.36+0.64+1=2\)，\(K=(0.3,\ 0.4)\)`, R`新息 1，\(x=(3.3,\ 4.4)\)`, R`\(P=I-KH\)`], a: 'x = (3.3, 4.4)，P = [[0.82, −0.24], [−0.24, 0.68]]'
        },
        knobs: [{ k: 'z', label: '读数 z', min: 3, max: 7, step: .5, val: 6, fmt: v => fmt(v, 1) }],
        scene: '2d', view: { x: [-1, 8], y: [-1, 7] },
        draw(g, s) { const u = ekfRange([3, 4], [[1, 0], [0, 1]], s.z, 1); g.dot(0, 0, { r: 9, c: 'gold' }); g.circle(0, 0, s.z, { c: 'orange', w: 2, dash: [7, 6] }); g.line(0, 0, 4.8, 6.4, { c: 'mut', w: 1 }); blob(g, [3, 4], [[1, 0], [0, 1]], 1, 'purple', .08); blob(g, u.x, u.P, 1, 'green', .3); s.u = u; },
        info: s => s.u ? 'x = (<b>' + fmt(s.u.x[0]) + '</b>, <b>' + fmt(s.u.x[1]) + '</b>)　P = [[' + fmt(s.u.P[0][0]) + ', ' + fmt(s.u.P[0][1]) + '], [' + fmt(s.u.P[1][0]) + ', ' + fmt(s.u.P[1][1]) + ']]' : ''
      },
      {
        sec: 'B EKF', title: '朝向错一点，位置偏一片',
        why: ['移动机器人的运动模型本身就弯。', '预测协方差也要用雅可比。', '日常：出门方向差几度，走远了差一条街｜工业现场：扫地机靠里程计时朝向误差最致命'],
        q: '运动模型的雅可比说明什么？',
        body: R`状态 \((x,y,\theta)\)，前进 \(d\)：\(x'=x+d\cos\theta\)，\(y'=y+d\sin\theta\)，\(\theta'=\theta\)。<br>\[F=\begin{pmatrix}1&0&-d\sin\theta\\0&1&d\cos\theta\\0&0&1\end{pmatrix},\quad P^-=FPF^T+Q\]<br>第三列说明：<b>朝向误差乘上路程变成横向位置误差</b>。画面朝北走，原本只有朝向不准（\(\sigma_\theta=0.1\) 弧度）。`,
        bodyS: '蒙着眼走，方向偏一点点。走两步没什么，走二十步就偏到隔壁了。路越长，左右越没谱。',
        one: '运动也要线性化；朝向误差随路程放大。', next: '除了切线，还有没有别的办法？',
        ex: { q: R`\(\theta=90^\circ\)，\(d=2\)，只有朝向方差 0.01。求预测后 \(x\) 的方差。`, s: [R`\(F_{13}=-d\sin\theta=-2\)`, R`\((-2)^2\times0.01\)`], a: '0.04（标准差 0.2 m）' },
        knobs: [{ k: 'd', label: '前进距离 d', min: 1, max: 6, step: 1, val: 2 }],
        scene: '2d', view: { x: [-3.5, 3.5], y: [-.8, 7.5] },
        draw(g, s, t) {
          const d = s.d * seg(t, .3, 2), f = xs;
          g.line(0, 0, 0, d, { c: 'mut', w: 2, dash: [6, 5] }); for (let i = 0; i < 150; i++) { const th = Math.PI / 2 + .1 * f[i]; g.dot(d * Math.cos(th), d * Math.sin(th), { r: 2.5, c: 'blue' }); }
          g.line(-.2 * d / 2 * 2, d, .2 * d / 2 * 2, d, { c: 'purple', w: 4 }); g.dot(0, 0, { r: 8, c: 'ink' }); g.text(0, -.45, '起点', { c: 'mut' });
        },
        info: s => '横向标准差 ≈ d·σθ = <b>' + fmt(s.d * .1) + '</b> m（紫线是 ±2 倍）'
      },
      {
        sec: 'C UKF', title: '挑几个代表点过函数',
        why: ['求导麻烦，弯得急时切线又不准。', '挑几个有代表性的点直接代入函数，再看结果的均值和散布。', '日常：抽样问几个有代表性的人｜工业现场：仿真黑盒模型没法求导时'],
        q: 'UKF 的代表点怎么选？',
        body: R`<b>无迹卡尔曼滤波</b>（Unscented Kalman Filter，UKF）一维取三个 <b>sigma 点</b>（\(n=1,\kappa=2\)）：<br><table><tr><th>点</th><th>权重</th></tr><tr><td>\(\mu\)</td><td>\(2/3\)</td></tr><tr><td>\(\mu\pm\sqrt{3}\,\sigma\)</td><td>各 \(1/6\)</td></tr></table>每点代入 \(h\)，加权求均值和方差。<b>不用求导</b>。一般 \(n\) 维取 \(2n+1\) 个点。`,
        bodyS: '中间那位代表大多数，两头各派一位代表极端的。听听这三位的结果，就能估出整群人的情况。',
        one: '取代表点过函数，再加权统计。', next: '手算看看它准不准。',
        knobs: [{ k: 's', label: '标准差 σ', min: .2, max: 1.2, step: .2, val: 1, fmt: v => fmt(v, 1) }],
        scene: '2d', view: FV,
        draw(g, s) { axes(g); [[2.5, 2 / 3], [2.5 - Math.sqrt(3) * s.s, 1 / 6], [2.5 + Math.sqrt(3) * s.s, 1 / 6]].forEach(([x, w]) => { const r = 5 + 10 * w; g.line(x, 0, x, sq(x), { c: 'mut', w: 1, dash: [4, 4] }); g.line(x, sq(x), 0, sq(x), { c: 'mut', w: 1, dash: [4, 4] }); g.dot(x, 0, { r, c: 'blue' }); g.dot(x, sq(x), { r: 5, c: 'ink' }); g.dot(0, sq(x), { r, c: 'orange' }); }); },
        info: s => { const m = [[2.5, 2 / 3], [2.5 - Math.sqrt(3) * s.s, 1 / 6], [2.5 + Math.sqrt(3) * s.s, 1 / 6]].reduce((a, [x, w]) => a + w * sq(x), 0); return '代表点算出的均值 <b>' + fmt(m) + '</b>　真实均值 ' + fmt((6.25 + s.s * s.s) / 5) + '　切线法 ' + fmt(sq(2.5)); }
      },
      {
        sec: 'C UKF', title: '手算三个点',
        why: ['考试可能要求一维 UKF。', '和切线法对照，差别一眼可见。', '日常：用三个数估平均｜工业现场：单元测试里核对滤波器实现'],
        q: '代表点法对平方函数有多准？',
        body: R`\(h(x)=x^2\)，\(\mu=2,\sigma=1\)。三个点 \(2,\ 2\pm\sqrt3\)，平方得 \(4,\ 7\pm4\sqrt3\)。<br><table><tr><th>方法</th><th>均值</th><th>方差</th></tr><tr><td>真实</td><td>5</td><td>18</td></tr><tr><td>三点</td><td>5</td><td>18</td></tr><tr><td>切线</td><td>4</td><td>16</td></tr></table>这里三点法<b>分毫不差</b>；一般函数只是更接近。`,
        bodyS: '切线只看中间一个点和它的斜率；代表点还去两边看了看，所以知道曲线往上翘。',
        one: '三点法保住了弯曲带来的偏移。', next: '换成雷达那种弯法呢？',
        ex: {
          q: R`\(h(x)=x^2\)，\(\mu=1,\sigma^2=1\)。求代表点法的均值。`,
          s: [R`点 \(1,\ 1\pm\sqrt3\)`, R`平方 \(1,\ 4\pm2\sqrt3\)`, R`\(\frac23\cdot1+\frac16\cdot8\)`], a: '2'
        },
        scene: '2d', view: { x: [-1, 8], y: [-1.6, 15.5] },
        draw(g, s, t) {
          g.line(-1, 0, 6, 0, { c: 'mut' }); g.line(0, -1.6, 0, 15, { c: 'mut' }); g.path(LA.range(81, i => { const x = -.6 + i * .06; return [x, x * x]; }), { c: 'gray', w: 3 });
          const k = seg(t, .3, 2.5); [2, 2 - Math.sqrt(3), 2 + Math.sqrt(3)].forEach((x, i) => { g.dot(x, 0, { r: 7, c: 'blue' }); g.dot(x, x * x * k, { r: 6, c: 'orange' }); g.text(x + .2, x * x * k + .4, fmt(x * x, 2), { c: 'orange', fs: 13 }); });
          g.line(0, 5, 6, 5, { c: 'red', w: 2.5 }); g.line(0, 4, 6, 4, { c: 'purple', w: 2, dash: [6, 5] }); g.text(7.1, 5.4, '三点 5', { c: 'red', bold: 1 }); g.text(7.1, 3.6, '切线 4', { c: 'purple', bold: 1 });
        }
      },
      {
        sec: 'C UKF', title: '距离加角度：香蕉形',
        why: ['这是测距测角最典型的变形。', '看清切线法的偏差有多大。', '日常：知道走了十步、方向大概朝北，终点分布是弯的｜工业现场：激光目标定位'],
        q: '角度很不确定时，两种方法差多少？',
        g: { q: '测得距离 10 米、角度正北，但角度很不准。把这两个均值直接换成坐标，得到的点和大量样本的平均位置相比如何？', o: ['比平均位置离原点更近', '比平均位置离原点更远', '正好和平均位置重合'], a: 1, why: '样本落在一段弧上，它们的平均位置在弦的一侧，也就是弧的里面；代入均值得到的点仍在弧上。' },
        body: R`距离 \(10\pm0.2\) 米，角度 \(90^\circ\) 带标准差 \(\sigma_\theta\)。转成直角坐标，蓝点云弯成<b>香蕉形</b>。<br>红叉是 3000 个样本的平均，紫点是切线法（代入均值），绿点是代表点法。拖 \(\sigma_\theta\)：角度越乱，切线法的偏差越大。`,
        bodyS: '在圆弧上撒一把人，他们的"平均位置"在弧的里面，不在弧上。把平均角度代进去，却还站在弧上。',
        one: '弯得厉害时代表点法更接近真实均值。', next: 'EKF 还有什么隐患？',
        knobs: [{ k: 's', label: '角度标准差（弧度）', min: .1, max: .7, step: .2, val: .5, fmt: v => fmt(v, 1) }],
        scene: '2d', view: { x: [-11, 11], y: [1, 12] },
        draw(g, s) { if (s.locked) { g.dot(0, 1.5, { r: 8, c: 'gold' }); g.line(0, 1.5, 0, 10, { c: 'mut', w: 1.5, dash: [6, 5] }); g.line(0, 1.5, -5, 9, { c: 'mut', w: 1 }); g.line(0, 1.5, 5, 9, { c: 'mut', w: 1 }); g.text(2.6, 6, '10 m，朝北', { c: 'mut', bold: 1 }); return; } const D = polar(+s.s.toFixed(1)); D.pts.slice(0, 600).forEach(p => g.dot(...p, { r: 2, c: 'blue' })); g.dot(...D.ekf, { r: 8, c: 'purple', ring: 'white' }); g.dot(...D.ukf, { r: 8, c: 'green', ring: 'white' }); g.line(D.mc[0] - .5, D.mc[1] - .5, D.mc[0] + .5, D.mc[1] + .5, { c: 'red', w: 3 }); g.line(D.mc[0] - .5, D.mc[1] + .5, D.mc[0] + .5, D.mc[1] - .5, { c: 'red', w: 3 }); s.st = D; },
        info: s => !s.locked && s.st ? 'y 的均值：样本 ' + fmt(s.st.mc[1]) + '　代表点 <b>' + fmt(s.st.ukf[1]) + '</b>　切线 ' + fmt(s.st.ekf[1]) : ''
      },
      {
        sec: 'D 何时坏', title: '很没底时测一次距离',
        why: ['滤波器报告的协方差不一定诚实。', '这是实际系统里发散的常见起因。', '日常：只凭一条线索就下定论｜工业现场：机器人被搬走后定位不肯改口'],
        q: '初始很不确定时测一次距离，EKF 的结果可靠吗？',
        g: { q: '估计位置在信标正东 5 米，南北方向非常没把握。测到距离正好 5 米。EKF 给出的椭圆和真实可能区域相比如何？', o: ['中心移到信标的西边去了', '两者基本完全重合', '漏掉弧形弯出去的部分'], a: 2, why: '切线法只在估计点处看方向，以为距离只约束东西向；真实的可能区域是一段圆弧。' },
        body: R`蓝点是真实的后验样本（先验加权到"距离约 5"上）：一段<b>圆弧</b>。绿色是 EKF 的 2 倍标准差椭圆：一根竖直的细条。<br>这里线性化点本身正好吻合读数；问题出在南北方向太没把握，这么大的范围里距离函数弯得厉害。弧的两端离信标也是 5 米，却被 EKF 判为几乎不可能。之后的更新建立在这个过窄的估计上，可能越修越偏。`,
        bodyS: '有人说你离灯塔五公里。你以为自己大致在正东，就认定"东西方向已经确定"。其实南北一偏，东西也跟着变。',
        one: '先验太宽，函数在这个范围里弯得厉害，切线就不够用。', next: '什么时候该换工具？',
        scene: '2d', view: { x: [-8, 12], y: [-11, 11] },
        draw(g, s) { g.dot(0, 0, { r: 9, c: 'gold' }); g.text(0, -.9, '信标', { c: 'gold', bold: 1 }); blob(g, [5, 0], [[1, 0], [0, 25]], 1, 'purple', .08); if (s.locked) { g.circle(0, 0, 5, { c: 'orange', w: 2, dash: [7, 6] }); return; } post.forEach(p => g.dot(...p, { r: 2, c: 'blue' })); blob(g, E.x, E.P, 2, 'green', .35); },
        info: s => s.locked ? '' : '真实后验里只有 <b>' + fmt(100 * inside, 0) + '%</b> 落在 EKF 的 2σ 椭圆内'
      },
      {
        sec: 'D 何时坏', title: '两种扩展的总账',
        why: ['知道各自代价和边界才能选。', '下一章处理它们都解决不了的情形。', '日常：小偏差凑合用，大偏差换方法｜工业现场：按模型是否可导、噪声大小选择'],
        q: 'EKF 和 UKF 怎么选？',
        body: R`<table><tr><th></th><th>EKF</th><th>UKF</th></tr><tr><td>要求导</td><td>要</td><td>不要</td></tr><tr><td>计算量</td><td>小</td><td>同量级，多算几次函数</td></tr><tr><td>弯曲较强时</td><td>偏差大</td><td>通常更准</td></tr><tr><td>多个峰</td><td>不行</td><td>不行</td></tr></table>两者都把结果<b>硬塞回一个高斯</b>。弯成弧、分成几堆的情形，需要别的表示。`,
        bodyS: '两把都是改装过的直尺：一把在当前位置贴着量，一把多量几个点。可要是答案有两个互不相连的地方，一把尺子怎么也指不出两处。',
        one: '两者都保持单个高斯，多峰时无能为力。', next: '多峰怎么表示？',
        scene: '2d', view: { x: [-8, 12], y: [-6.5, 6.5] },
        draw(g) { g.dot(0, 0, { r: 9, c: 'gold' }); post.forEach(p => g.dot(...p, { r: 2, c: 'blue' })); blob(g, E.x, E.P, 2, 'green', .35); },
        note: '上图沿用上一步的场景。重复线性化（迭代 EKF）能缓解但不能表示圆弧。'
      }
    ],
    quiz: [
      { q: 'EKF 在什么地方做线性化？', o: ['当前的估计均值处', '坐标系的原点位置', '状态的初始值位置', '传感器读数所在处'], a: 0, e: '每步重新在当前估计处取雅可比。' },
      { q: '原点信标测距，机器人在 (6,8)，雅可比是多少？', o: ['(0.6, 0.8)', '(−0.08, 0.06)', '(0.8, 0.6)', '(6, 8)'], a: 0, e: '(x/r, y/r)，r=10。' },
      { q: 'EKF 更新里的新息按什么计算？', o: ['z 减去上一步的读数值', '预测状态减去读数 z', 'z 减去 h 作用在预测值', 'z 减去 H 乘预测状态'], a: 2, e: '用原本的非线性函数预测读数。' },
      { q: 'UKF 处理非线性的办法是什么？', o: ['把函数分段换成阶梯形', '在均值处求二阶偏导数', '取确定的代表点代入函数', '撒几千个随机点做统计'], a: 2, e: 'sigma 点。' },
      { q: '一维 UKF（κ=2）中心点的权重是多少？', o: ['2/3', '1/6', '1/3', '1/2'], a: 0, e: '两侧各 1/6。' },
      { q: '后验分成两个分开的区域时，EKF 和 UKF 怎样？', o: ['EKF 能表示两个峰而 UKF 不能', '两种都只能给出一个高斯', '两种都会自动分裂成两路', 'UKF 能表示两个峰而 EKF 不能'], a: 1, e: '都是单高斯表示。' }
    ],
    drills: [
      { en: R`A beacon at the origin measures the bearing to a robot. Prior (2, 0), P = I, R = 0.25 rad². Reading: 0.1 rad. One EKF update.`, q: '原点信标测方位角。先验 (2,0)，P=I，R=0.25，读数 0.1 弧度。做一步 EKF。', s: [R`\(h=0\)，\(H=(0,\ 0.5)\)`, R`\(S=0.25+0.25=0.5\)，\(K=(0,\ 1)\)`, R`新息 0.1`, R`\(P=\mathrm{diag}(1,\ 0.5)\)`], a: 'x = (2, 0.1)，P = 对角(1, 0.5)' },
      { en: R`For h(x) = x² with μ = 3 and σ² = 1, give mean and variance by linearisation.`, q: 'h(x)=x²，μ=3，σ²=1，按切线法求均值和方差。', s: [R`\(h(3)=9\)，\(h'=6\)`], a: '均值 9，方差 36（真实均值 10）' },
      { en: R`List the sigma points and weights for μ = 4, σ = 2 in one dimension with κ = 2.`, q: '一维 μ=4，σ=2，κ=2：列出代表点和权重。', s: [R`\(\sqrt{n+\kappa}\,\sigma=2\sqrt3\approx3.46\)`], a: '4（权 2/3），约 0.54 和 7.46（各 1/6）' },
      { en: R`Name two situations in which an EKF may diverge.`, q: '说出 EKF 可能发散的两种情形。', s: ['线性化点离真值远', '函数在不确定范围内弯得厉害'], a: '初始误差大、强非线性（或噪声设得过小）' }
    ],
    summary: [
      { t: '变形', d: '非线性让高斯走样', f: '' },
      { t: 'EKF', d: '均值处切线', f: 'P^-=FPF^T+Q' },
      { t: '雅可比', d: '偏导组成的表', f: 'H=(x/r,\\ y/r)' },
      { t: 'UKF', d: '代表点过函数再加权', f: '\\mu,\\ \\mu\\pm\\sqrt{n+\\kappa}\\,\\sigma' },
      { t: '隐患', d: '过分自信、发散', f: '' },
      { t: '边界', d: '只能表示一个高斯', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 8 章 Kalman Filtering', t: '读扩展卡尔曼滤波和定位例子' },
      { b: 'lavalle', s: '第 11 章', t: '按索引查非线性估计' }
    ]
  });
})();
