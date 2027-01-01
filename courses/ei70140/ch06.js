/* EI70140 第 6 章：QP、SQP 与离散化。两步推力写成 QP → 有效集 → 内点 → 线性化 → SQP → 积分 → 打靶 → 多重打靶 → 配点 → 全流程 */
(function () {
  const R = String.raw, L = LIB_ei70140, { fmt, range, clamp, solve } = LA;
  const sign = v => fmt(v).replace(/^-/, '−');
  const TAU = 2 * Math.PI;

  /* 两步推力的小 QP：J = ½zᵀHz + cᵀz + 4，z = (u0, u1) */
  const H = [[6, 2], [2, 4]], C = [-4, 0];
  const J = z => .5 * (H[0][0] * z[0] * z[0] + 2 * H[0][1] * z[0] * z[1] + H[1][1] * z[1] * z[1]) + C[0] * z[0] + C[1] * z[1] + 4;
  const gradJ = z => [H[0][0] * z[0] + H[0][1] * z[1] + C[0], H[1][0] * z[0] + H[1][1] * z[1] + C[1]];
  const ZF = solve(H, [-C[0], -C[1]]);
  /* J 的等高线椭圆（值 = 最小值 + lv） */
  const ellipses = (p, lvs) => {
    const ch = LA.chol(H), l11 = ch[0][0], l21 = ch[1][0], l22 = ch[1][1];
    lvs.forEach(lv => {
      const k = Math.sqrt(2 * lv);
      p.path(range(73, i => { const th = i / 72 * TAU, w2 = k * Math.sin(th) / l22, w1 = (k * Math.cos(th) - l21 * w2) / l11; return [ZF[0] + w1, ZF[1] + w2]; }), { c: 'purple', w: 1.6, a: .75 });
    });
  };
  const uplane = (g, o = {}) => {
    const p = g.panel(.02, .03, .98, .97, { title: o.title, x: o.x || [-.8, 1.4], y: o.y || [-.9, .7], free: false, pad: { l: 26, r: 10, t: 28, b: 14 } });
    p.axes({ xt: [-.5, .5, 1], yt: [-.5, .5], xl: 'u₀', yl: 'u₁' });
    return p;
  };
  /* 内点法：J − τ Σ ln(余量)，阻尼牛顿。限制 |u0| ≤ .5，|u1| ≤ .2 */
  const LIM = [.5, .2];
  const barrier = (tau, z0 = [0, 0]) => {
    let z = z0.slice();
    const val = y => (Math.abs(y[0]) < LIM[0] && Math.abs(y[1]) < LIM[1]) ? J(y) - tau * y.reduce((s, v, i) => s + Math.log(LIM[i] - v) + Math.log(LIM[i] + v), 0) : Infinity;
    for (let it = 0; it < 60; it++) {
      const g = gradJ(z).map((v, i) => v + tau * (1 / (LIM[i] - z[i]) - 1 / (LIM[i] + z[i])));
      const Hb = [0, 1].map(i => [0, 1].map(j => H[i][j] + (i === j ? tau * (1 / (LIM[i] - z[i]) ** 2 + 1 / (LIM[i] + z[i]) ** 2) : 0)));
      const d = solve(Hb, g.map(v => -v));
      let a = 1;
      while (val([z[0] + a * d[0], z[1] + a * d[1]]) > val(z) && a > 1e-9) a /= 2;
      z = [z[0] + a * d[0], z[1] + a * d[1]];
    }
    return z;
  };

  /* SQP：min (x−2)² + y²，x² + y² = 1。每步解线性化后的小 QP */
  const sqpStep = ([x, y], nu) => {
    const h = x * x + y * y - 1, gh = [2 * x, 2 * y], gf = [2 * (x - 2), 2 * y], w = 2 + 2 * nu;
    const s = solve([[w, 0, gh[0]], [0, w, gh[1]], [gh[0], gh[1], 0]], [-gf[0], -gf[1], -h]);
    return { z: [x + s[0], y + s[1]], nu: s[2], d: [s[0], s[1]] };
  };
  const sqpRun = (z, nu, n) => { const out = [{ z, nu }]; for (let i = 0; i < n; i++) { const r = sqpStep(out[i].z, out[i].nu); out.push({ z: r.z, nu: r.nu }); } return out; };

  /* 倒立摆积分 */
  const pendF = u => z => [z[1], 9.81 * Math.sin(z[0]) + u];
  const euler = (x, u, h) => { const f = pendF(u)(x); return [x[0] + h * f[0], x[1] + h * f[1]]; };
  const rk = (x, u, h) => LA.rk4(pendF(u), x, h);
  const path = (stepf, x0, h, T, u = 0) => { const out = [x0.slice()]; let x = x0; const n = Math.round(T / h); for (let k = 0; k < n; k++) { x = stepf(x, u, h); out.push(x); } return out; };
  const exactEnd = () => path(rk, [2.6, 0], .001, 1)[1000][0];
  let EX;
  const err = (stepf, h) => { if (EX == null) EX = exactEnd(); const p = path(stepf, [2.6, 0], h, 1); return Math.abs(p[p.length - 1][0] - EX); };

  /* 多重打靶：倒立摆 2 秒从垂下(π)摆到竖直(0)，10 段。变量 = 10 个力矩 + 9 个中间节点 */
  const NS = 10, HS = .2;
  const seg1 = (x, u) => rk(rk(x, u, HS / 2), u, HS / 2);
  const unpack = w => ({ u: w.slice(0, NS), x: [[Math.PI, 0]].concat(range(NS - 1, i => [w[NS + 2 * i], w[NS + 2 * i + 1]]), [[0, 0]]) });
  const resid = w => {
    const { u, x } = unpack(w), r = [];
    for (let k = 0; k < NS; k++) { const e = seg1(x[k], u[k]); r.push(100 * (e[0] - x[k + 1][0]), 100 * (e[1] - x[k + 1][1])); }
    u.forEach(v => r.push(.1 * v));
    return r;
  };
  let MS;
  const msRun = () => {
    if (MS) return MS;
    let w = Array(NS).fill(0).concat(range(NS - 1, i => [Math.PI * (1 - (i + 1) / NS), 0]).flat());
    const out = [w.slice()];
    for (let it = 0; it < 10; it++) {
      const r = resid(w), Jm = r.map(() => []);
      w.forEach((v, j) => { const w2 = w.slice(); w2[j] = v + 1e-6; resid(w2).forEach((q, i) => { Jm[i][j] = (q - r[i]) / 1e-6; }); });
      const Jt = LA.T(Jm), A = LA.mul(Jt, Jm), b = LA.mul(Jt, r).map(v => -v);
      A.forEach((row, i) => { row[i] += 1e-3; });
      const d = solve(A, b), cost = v => resid(v).reduce((s, q) => s + q * q, 0);
      let a = 1;
      while (cost(w.map((v, i) => v + a * d[i])) > cost(w) && a > 1e-3) a /= 2;
      w = w.map((v, i) => v + a * d[i]);
      out.push(w.slice());
    }
    return (MS = out);
  };
  const gap = w => { const { u, x } = unpack(w); return Math.max(...range(NS, k => { const e = seg1(x[k], u[k]); return Math.hypot(e[0] - x[k + 1][0], e[1] - x[k + 1][1]); })); };

  RCI.chapter(6, {
    title: 'QP、SQP 与离散化', en: 'QP, SQP and Discretization',
    intro: {
      need: '第 5 章的 KKT 条件、凸性；第 4 章的矩阵乘法。第 1 章的欧拉离散。',
      goals: ['把有限步的推力规划写成二次规划并手算小例', '说出有效集法和内点法各自怎么找解', '对带非线性约束的问题做一步 SQP', '比较欧拉、梯形和四阶龙格库塔的精度', '区分单次打靶、多重打靶和配点的决策变量']
    },
    steps: [
      {
        sec: 'A 二次规划', title: '两步推力写成一道题',
        q: '接下来两步各推多少，能写成优化问题吗？',
        why: ['学完这一章，机器人多会一件事：把"带上限的控制任务"整理成求解器能吃的形式。', '第 8 章的预测控制每个周期都在解这样一道题。', '日常：把"怎么排两天的活"写成变量和限制｜工业现场：机器人步态、车辆轨迹都在线解二次规划'],
        g: { q: '决定两步推力 u₀、u₁ 的总代价是二次式。它在 (u₀, u₁) 平面上的等高线是什么形状？', o: ['一组开口向外的双曲线', '一组平行的直线段落', '一组套在一起的椭圆'], a: 2, why: '代价矩阵的两个特征值都为正，是斜放的碗，等高线是椭圆。' },
        body: R`小车 \(p'=p+v,\ v'=v+u\)（步长 1 秒），从 \(p=-2,v=0\) 出发。走两步后 \(p_2=-2+u_0\)，\(v_2=u_0+u_1\)。代价 \(u_0^2+u_1^2+p_2^2+v_2^2\) 整理成\[J=\tfrac12z^\top Hz+c^\top z+4\]\(z=(u_0,u_1)\)，\(H=\begin{bmatrix}6&2\\2&4\end{bmatrix}\)，\(c=(-4,0)\)。二次代价加线性约束的问题叫<b>二次规划</b>（quadratic program, QP）。\(H\) 正定，所以是凸的。`,
        bodyS: '把两步的推力当成两个未知数，账单里有它们的平方、乘积，还有一次项和常数。画出账单，是一圈圈椭圆，中心就是不受限时最好的推法。<br>拖动两个滑块找中心。',
        one: '有限步线性二次问题就是一个二次规划。', next: '加上推力上限后，最优点会落在哪里？',
        ex: { q: R`求不受限时的最优 \(z\)。`, s: [R`\(Hz+c=0\)：\(6u_0+2u_1=4,\ 2u_0+4u_1=0\)`, R`第二式 \(u_1=-u_0/2\)，代回 \(5u_0=4\)`], a: R`\(z=(0.8,-0.4)\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: '\\(u_0\\)', min: -.6, max: 1.2, step: .1, val: 0 }, { k: 'b', label: '\\(u_1\\)', min: -.8, max: .6, step: .1, val: 0 }],
        draw(g, s) {
          const p = uplane(g, { title: '总代价的等高线' });
          if (s.locked) { p.dot(0, 0, { r: 8, c: 'gold' }); p.text(0, 0, '(0, 0)：J = 4', { dy: 18, fs: 13, c: 'gold' }); p.dot(1, 0, { r: 6, c: 'mut' }); p.text(1, 0, '(1, 0)：J = 3', { dy: -16, fs: 13 }); p.text(.45, -.66, 'J = u₀² + u₁² + (−2+u₀)² + (u₀+u₁)²', { bold: 1, fs: 14 }); p.text(.75, .55, '整张图的等高线是什么形状？', { bold: 1, c: 'gold' }); return; }
          p.clip(() => ellipses(p, [.1, .5, 1.2, 2.4, 4]));
          p.dot(ZF[0], ZF[1], { r: 6, c: 'green' }); p.dot(s.a, s.b, { r: 9, c: 'gold' });
        },
        info: s => `当前 J = <b>${fmt(J([s.a, s.b]))}</b>；最小值 ${fmt(J(ZF))} 在 (0.8, −0.4)`
      },
      {
        sec: 'A 二次规划', title: '有效集法：一面一面地贴',
        q: '限制很多时，怎么知道哪几条会顶住？',
        why: ['顶住的约束一旦知道，剩下的只是解线性方程。', '从可行点出发试探，撞到一条记一条。', '日常：搬大柜子进门，先靠住一面墙再滑动｜工业现场：许多嵌入式 QP 求解器用这类方法，能接着上一次继续'],
        g: { q: '限制 |u₀| ≤ 0.5、|u₁| ≤ 0.2。从原点直奔无约束最低点 (0.8, −0.4)，先撞到哪条边？', o: ['先撞到 u₁ 的下限 −0.2', '两条边同时撞到', '先撞到 u₀ 的上限 0.5'], a: 0, why: '走到比例 0.5 时 u₁ 到 −0.2，而 u₀ 要到比例 0.625 才到 0.5。' },
        body: R`<b>有效约束</b>（active constraint）是在当前点刚好顶住的约束。<b>有效集法</b>（active set method）：① 把顶住的约束当等式，解这个简化问题；② 朝它的解走，撞到新的边界就加入；③ 到达后看乘子，若有负的就放开那条，重复。<br>本题三步走完：\((0,0)\to(0.4,-0.2)\to(0.5,-0.2)\)，乘子 \(1.4\) 和 \(0.2\) 都非负，结束。`,
        bodyS: '一开始什么墙都不管，朝最低点走。撞墙了就贴着墙走。再撞一面就停在墙角，问每面墙："你是在推我吗？"全在推，就找到了。<br>拖步数看路线。',
        one: '有效集法反复猜"哪些约束顶住"，猜对后解线性方程。', next: '有没有不在边界上一条条试的办法？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '第几步', min: 0, max: 2, step: 1, val: 1 }],
        draw(g, s) {
          const p = uplane(g, { title: '方框内可行' }), P = [[0, 0], [.4, -.2], [.5, -.2]];
          p.rect(-.5, -.2, 1, .4, { fill: 'green', fa: .18, c: 'green', w: 2 });
          if (s.locked) { p.dot(0, 0, { r: 8, c: 'gold' }); p.dot(ZF[0], ZF[1], { r: 6, c: 'purple' }); p.line(0, 0, ZF[0], ZF[1], { c: 'mut', dash: true }); return; }
          p.clip(() => ellipses(p, [.1, .5, 1.2, 2.4]));
          p.dot(ZF[0], ZF[1], { r: 5, c: 'purple' });
          p.path(P.slice(0, s.n + 1), { c: 'gold', w: 3.5 });
          P.slice(0, s.n + 1).forEach(q => p.dot(q[0], q[1], { r: 7, c: 'gold' }));
          if (s.n >= 1) p.line(-.5, -.2, .5, -.2, { c: 'orange', w: 5 });
          if (s.n >= 2) p.line(.5, -.2, .5, .2, { c: 'orange', w: 5 });
        },
        info: s => ['起点 (0, 0) 可行，没有约束顶住。朝 (0.8, −0.4) 走', '走了比例 0.5 撞到 u₁ = −0.2，加入。固定它解出 u₀ = 0.73', '朝 0.73 走又撞到 u₀ = 0.5，加入。停在 (0.5, −0.2)，J = ' + fmt(J([.5, -.2])) + '，乘子 1.4、0.2 均非负'][s.n]
      },
      {
        sec: 'A 二次规划', title: '内点法：从里面慢慢靠近',
        q: '能不能不撞墙，从内部平滑地走到解？',
        why: ['约束很多时，逐个试探太慢。', '把"不许越界"换成"越靠近墙越贵"，就成了没有约束的问题。', '日常：走路时离墙越近越小心｜工业现场：大规模规划常用内点求解器'],
        body: R`给代价加一项<b>对数障碍</b>（log barrier）：\[J(z)-\tau\sum_i\ln(\text{第 }i\text{ 条边界的余量})\]余量趋于零时 \(-\ln\) 冲向无穷，解被挡在内部。\(\tau\) 大时解靠近中间；让 \(\tau\) 一步步变小，解沿一条光滑路径走到真正的最优点。这就是<b>内点法</b>（interior point method）。每个 \(\tau\) 用牛顿法解几步：用二次函数近似，一步跳到它的最低点。`,
        bodyS: '墙上装了排斥力场，人被推在屋子中间。把力场调弱，人就越贴近想去的角落，但永远不撞墙。<br>拖滑块调弱力场。',
        noterm: ['函数近似'],
        one: '内点法把边界换成障碍项，再让障碍逐渐消失。', next: '代价二次、约束线性时会解了。约束是曲线呢？',
        note: '两类方法的取舍：有效集法适合小问题、相邻时刻解相近；内点法每步花费稳定，适合约束多的大问题。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'e', label: '障碍强度 \\(\\log_{10}\\tau\\)', min: -4, max: 1, step: .25, val: 0, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const p = uplane(g, { title: '金色曲线：τ 从大到小的解' });
          p.rect(-.5, -.2, 1, .4, { fill: 'green', fa: .15, c: 'green', w: 2 });
          p.clip(() => ellipses(p, [.1, .5, 1.2, 2.4]));
          p.path(range(26, i => barrier(10 ** (1 - i * .2))), { c: 'gold', w: 3 });
          const z = barrier(10 ** s.e);
          p.dot(.5, -.2, { r: 6, c: 'orange' }); p.dot(z[0], z[1], { r: 9, c: 'gold' });
        },
        info: s => { const z = barrier(10 ** s.e); return `τ = ${(10 ** s.e).toPrecision(2)}：z = (<b>${fmt(z[0], 3)}</b>, <b>${fmt(z[1], 3)}</b>)，J = ${fmt(J(z))}`; }
      },
      {
        sec: 'B 序列二次规划', title: '约束是弯的：先拉直',
        q: '手爪必须落在圆弧上，这条约束是弯的，QP 吃不下，怎么办？',
        why: ['机器人几何和动力学几乎都是弯的。', '在当前点附近，曲线看起来像直线。', '日常：地球是圆的，量房间按平面算｜工业现场：非线性规划求解器的常见做法'],
        g: { q: '把弯的约束在当前点换成一条直线近似，在直线上解出新点。新点满足原来的弯约束吗？', o: ['完全无关，可能越来越远', '总能精确满足，一步到位', '一般不满足，只是更接近'], a: 2, why: '直线和圆只在当前点附近相像，解出的点落在直线上，离圆还差一小段。' },
        body: R`任务：手爪尖端限制在半径 1 的圆上，想尽量靠近点 \((2,0)\)：\[\min (x-2)^2+y^2,\quad h=x^2+y^2-1=0\]在当前点 \(z_k\) 用一阶近似把约束<b>线性化</b>：\[h(z_k)+\nabla h(z_k)^\top d=0\]它对步长 \(d\) 是线性的。代价用<b>拉格朗日函数</b> \(\mathcal L=f+\nu h\) 的二阶近似，整个 QP 子问题是\[\min_d\ \tfrac12d^\top\nabla^2\mathcal L\,d+\nabla f^\top d\quad\text{s.t.}\ \ h+\nabla h^\top d=0\]\(\nabla^2\mathcal L\) 是 \(\mathcal L\) 对 \(z\) 的二阶导数矩阵（海森矩阵），\(\nu\) 是当前乘子估计。本例 \(\nabla^2 f=2I\)、\(\nabla^2 h=2I\)，所以 \(\nabla^2\mathcal L=(2+2\nu)I\)。解出 \(d\)，走过去。`,
        bodyS: '手爪只能走圆弧。先假装眼前这一小段是直的，在直线上找好位置挪过去，发现偏出圆一点，再来一遍。<br>画面里绿圆是真约束，橙线是眼前的直线版。',
        one: '每一步把非线性问题换成当前点处的二次规划。', next: '反复做下去会收敛吗？',
        ex: { q: R`从 \((1,1)\)、乘子估计 \(\nu=1\) 做一步。`, s: [R`\(h=1,\ \nabla h=(2,2),\ \nabla f=(-2,2)\)`, R`二阶项 \(\nabla^2\mathcal L=(2+2\nu)I=4I\)`, R`解 \(4d+\nabla h\,\nu^+=-\nabla f,\ \nabla h^\top d=-h\)`, R`得 \(\nu^+=0.5,\ d=(0.25,-0.75)\)`], a: R`新点 \((1.25,\ 0.25)\)，\(h=0.625\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'd', label: '走多少比例', min: 0, max: 1, step: .1, val: 0 }],
        draw(g, s) {
          const p = g.panel(.02, .03, .98, .97, { title: '绿圆：真约束；橙线：线性化', x: [-1.4, 2.4], y: [-1.3, 1.6], free: false, pad: { l: 20, r: 10, t: 28, b: 10 } });
          p.axes({ xt: [-1, 1, 2], yt: [-1, 1] });
          p.clip(() => { p.path(range(73, i => [Math.cos(i / 72 * TAU), Math.sin(i / 72 * TAU)]), { c: 'green', w: 3 }); });
          p.dot(2, 0, { r: 6, c: 'purple' }); p.text(2, 0, '想去', { c: 'purple', dy: -15, fs: 12 });
          p.dot(1, 1, { r: 8, c: 'gold' }); p.text(1, 1, '当前', { c: 'gold', bold: 1, dy: -16 });
          if (s.locked) return;
          /* 线性化：1 + 2dx + 2dy = 0，即 x + y = 1.5 */
          p.clip(() => p.line(-.2, 1.7, 2.3, -.8, { c: 'orange', w: 3 }));
          const q = sqpStep([1, 1], 1), m = [1 + s.d * q.d[0], 1 + s.d * q.d[1]];
          p.arrow(1, 1, m[0], m[1], { c: 'gold', w: 3 }); p.dot(m[0], m[1], { r: 7, c: 'gold' });
        },
        info: s => { const q = sqpStep([1, 1], 1), x = 1 + s.d * q.d[0], y = 1 + s.d * q.d[1]; return `位置 (${fmt(x)}, ${fmt(y)})，离圆的偏差 x²+y²−1 = <b>${sign(x * x + y * y - 1)}</b>`; }
      },
      {
        sec: 'B 序列二次规划', title: 'SQP：反复拉直',
        q: '一轮轮线性化、解 QP，能落到真正的解上吗？',
        why: ['收敛好时，每轮误差大约平方式缩小，几轮就够。', '离得远时可能走过头，需要缩步。', '日常：瞄准后打一枪，看偏差再修正｜工业现场：非线性 MPC 常只做一轮，下个周期接着做'],
        body: R`这就是<b>序列二次规划</b>（sequential quadratic programming, SQP）：线性化 → 解 QP → 更新点和乘子 → 重复，直到步长接近零。停下时的点满足原问题的 KKT 条件。<br>起点远时常加<b>线搜索</b>：只走 \(\alpha d\)，\(\alpha\le1\) 按代价和违约量选。也可以限制步长。画面换起点看收敛轨迹。`,
        bodyS: '同样的办法做一遍又一遍，点很快贴上圆，再沿圆滑向目标。起点太离谱时可能绕远。<br>换起点和轮数。',
        one: 'SQP = 反复"线性化加解 QP"，收敛到 KKT 点。', next: '控制问题里的约束是微分方程，怎样变成有限个等式？',
        hard: R`用精确的拉格朗日二阶导数时是对 KKT 方程组做牛顿法，局部二次收敛。常用近似：高斯牛顿（代价是平方和时）、拟牛顿更新。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 's', label: '起点', opts: [['a', '(1, 1)'], ['b', '(0.6, 0.8)'], ['c', '(0.5, −1.2)']], val: 'a' }, { k: 'n', label: '迭代轮数', min: 0, max: 5, step: 1, val: 1 }],
        draw(g, s) {
          const z0 = { a: [1, 1], b: [.6, .8], c: [.5, -1.2] }[s.s], run = sqpRun(z0, 1, 5);
          const p = g.panel(.02, .03, .98, .97, { title: '迭代点', x: [-1.4, 2.4], y: [-1.4, 1.5], free: false, pad: { l: 20, r: 10, t: 28, b: 10 } });
          p.axes({ xt: [-1, 1, 2], yt: [-1, 1] });
          p.path(range(73, i => [Math.cos(i / 72 * TAU), Math.sin(i / 72 * TAU)]), { c: 'green', w: 3 });
          p.dot(2, 0, { r: 6, c: 'purple' });
          const P = run.slice(0, s.n + 1).map(r => r.z);
          p.clip(() => p.path(P, { c: 'gold', w: 2.5 }));
          P.forEach((q, i) => p.dot(q[0], q[1], { r: i === s.n ? 9 : 5, c: 'gold' }));
        },
        info: s => { const z0 = { a: [1, 1], b: [.6, .8], c: [.5, -1.2] }[s.s], r = sqpRun(z0, 1, s.n)[s.n], [x, y] = r.z; return `z = (${fmt(x, 3)}, ${fmt(y, 3)})，违约 ${sign(Math.round((x * x + y * y - 1) * 1e4) / 1e4)}，ν = ${fmt(r.nu, 3)}`; }
      },
      {
        sec: 'C 离散化', title: '两种积分公式，差多远',
        q: '连续的动力学要变成"下一步 = ..."，欧拉法够准吗？',
        why: ['优化器会相信你给的模型，积分误差会被当成真实情况。', '换更好的积分公式，常比缩小步长划算。', '日常：按固定间隔看表估路程，间隔越大越偏｜工业现场：仿真和控制器常用四阶龙格库塔'],
        g: { q: '欧拉法积分倒立摆 1 秒。步长从 0.02 秒减到 0.01 秒，末端误差大约怎样？', o: ['大约缩到原来的十分之一', '几乎不变，和步长无关', '大约缩到原来的一半'], a: 2, why: '欧拉法是一阶方法，误差和步长成正比。' },
        body: R`把一段时间内输入保持不变（<b>零阶保持</b>），下一状态 \(x_{k+1}=x_k+\int f\,dt\)。欧拉法只看区间起点的斜率。<b>四阶龙格库塔</b>（RK4）在区间里取四个斜率加权平均。<br>方法的<b>阶</b>：步长减半，一阶方法误差约减半，四阶方法约减到十六分之一。倒立摆从 \(\theta=2.6\) 弧度放手。`,
        bodyS: '欧拉法像只看脚下坡度就大步迈出去，步子越大偏得越多。龙格库塔先探几个点再迈。<br>改步长，比较两条曲线和虚线。',
        one: '步长减半：欧拉误差约减半，RK4 约减到 1/16。', next: '积分器有了。哪些量当作优化变量？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'h', label: '步长（秒）', opts: [['0.2', '0.2'], ['0.1', '0.1'], ['0.02', '0.02'], ['0.01', '0.01']], val: '0.2' }],
        draw(g, s) {
          const h = +s.h, p = g.panel(.02, .03, .98, .97, { title: '摆角 θ(t)：虚线是准确值', x: [0, 1], y: [.5, 5.5], pad: { l: 30, r: 10, t: 28, b: 18 } });
          p.axes({ at: [0, .5], xt: [.2, .4, .6, .8], yt: [1, 2, 3, 4, 5], xl: 't' });
          if (s.locked) { const ex0 = path(rk, [2.6, 0], .01, 1); p.clip(() => p.path(ex0.map((z, i) => [i * .01, z[0]]), { c: 'ink', w: 2, dash: true })); p.dot(0, 2.6, { r: 7, c: 'gold' }); p.text(.04, 2.2, '从 2.6 弧度放手，算 1 秒', { align: 'left', c: 'mut', fs: 13 }); p.text(.5, 4.8, '步长减半，欧拉的末端误差变成多少？', { bold: 1, c: 'gold' }); return; }
          const ex = path(rk, [2.6, 0], .01, 1), e = path(euler, [2.6, 0], h, 1), r = path(rk, [2.6, 0], h, 1);
          p.clip(() => {
            p.path(e.map((z, i) => [i * h, z[0]]), { c: 'orange', w: 3 });
            p.path(r.map((z, i) => [i * h, z[0]]), { c: 'blue', w: 3 });
            p.path(ex.map((z, i) => [i * .01, z[0]]), { c: 'ink', w: 1.6, dash: true });
          });
          p.text(.04, 5.1, '橙：欧拉', { c: 'orange', bold: 1, align: 'left' }); p.text(.04, 4.6, '蓝：RK4', { c: 'blue', bold: 1, align: 'left' });
        },
        info: s => { const h = +s.h, a = err(euler, h), b = err(rk, h); return `末端误差：欧拉 <b>${a.toPrecision(2)}</b>，RK4 <b>${b.toPrecision(2)}</b> 弧度`; }
      },
      {
        sec: 'C 离散化', title: '单次打靶：只猜推力',
        q: '只把各步推力当变量，状态全靠积分推出来，会有什么麻烦？',
        why: ['最直接的办法：改一个推力，重新仿真，看末端。', '早期的改动对末端影响多大，要看系统本身。', '日常：闭眼投篮，只能决定出手那一下｜工业现场：火箭、腿足机器人轨迹优化避免长段单次打靶'],
        g: { q: '倒立摆从竖直静止出发，全程加一个很小的恒定力矩。时长从 1 秒加到 2 秒，末端偏角大约变成几倍？', o: ['二十倍以上，指数放大', '大约 4 倍，按时间平方', '大约 2 倍，和时间成正比'], a: 0, why: '竖直附近偏差按指数增长，1 秒后到 2 秒后放大约二十五倍。' },
        body: R`<b>单次打靶</b>（single shooting）：变量只有 \(u_0,\dots,u_{N-1}\)；状态由初值一路积分得到；末端要求写成 \(x_N=x^\ast\)。变量少、轨迹永远满足动力学。<br>缺点：\(x_N\) 对早期输入极敏感，对不稳定系统尤其严重，优化的地形陡峭而扭曲。画面：从竖直出发，三条只差一点点力矩的轨迹。`,
        bodyS: '像打靶：定好枪口角度就扣扳机，中途不能改。瞄得差一丝，远处偏很多，越远越难调。<br>拖时长看三条线分开。',
        one: '单次打靶变量少，但对早期输入过于敏感。', next: '能不能半路"重新瞄准"？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'T', label: '时长（秒）', min: .5, max: 2, step: .1, val: 1 }],
        draw(g, s) {
          const T = s.locked ? 1 : s.T, p = g.panel(.02, .03, .98, .97, { title: '偏角 θ(t)，力矩 0.01、0、−0.01', x: [0, 2], y: [-.34, .34], pad: { l: 36, r: 10, t: 28, b: 14 } });
          p.axes({ at: [0, 0], xt: [.5, 1, 1.5], yt: [-.2, -.1, .1, .2], xl: 't' });
          [[.01, 'orange'], [0, 'ink'], [-.01, 'blue']].forEach(([u, c]) => p.clip(() => p.path(path(rk, [0, 0], .02, T, u).map((z, i) => [i * .02, z[0]]), { c, w: 3 })));
          if (s.locked) p.text(1.5, .25, '到 2 秒呢？', { bold: 1, c: 'gold' });
        },
        info: s => { const z = path(rk, [0, 0], .02, s.T, .01), v = z[z.length - 1][0]; return `力矩 0.01 时末端偏角 <b>${fmt(v, 3)}</b> 弧度`; }
      },
      {
        sec: 'C 离散化', title: '多重打靶：分段瞄准',
        q: '把时间切成小段，每段起点也当变量，会怎样？',
        why: ['误差只在一小段里放大，问题好解得多。', '初值可以随便猜一条路径，缺口由求解器慢慢合上。', '日常：长途开车分段设检查点｜工业现场：最优控制工具常用这种转录方式'],
        body: R`<b>多重打靶</b>（multiple shooting）：变量是各段输入<b>和</b>各节点状态 \(s_k\)；每段从 \(s_k\) 独立积分，再加等式 \(f(s_k,u_k)=s_{k+1}\)。刚开始段与段之间有缺口，求解器一轮轮缩小它。<br>画面任务：倒立摆 2 秒内从垂下（\(\theta=\pi\)）摆到竖直（0），分 10 段。解法是把缺口和力矩放在一起做最小二乘的高斯牛顿迭代。`,
        bodyS: '长途分成几段，每段单独走。一开始各段首尾对不上，一轮轮调整，接缝越来越小，最后连成一条路。<br>拖迭代轮数。',
        one: '多重打靶让段内独立积分，用等式把段缝合上。', next: '积分器能不能也变成约束？',
        note: '这里把力矩和缺口一起做最小二乘，缺口用大权重代替硬等式；正式求解器把它们作为等式约束用 SQP 或内点法处理。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'i', label: '迭代轮数', min: 0, max: 10, step: 1, val: 0 }],
        draw(g, s) {
          const w = msRun()[s.i], { u, x } = unpack(w);
          const p = g.panel(.02, .03, .98, .6, { title: '摆角 θ：每段单独积分', x: [0, 2], y: [-.7, 3.8], pad: { l: 30, r: 10, t: 28, b: 12 } });
          p.axes({ at: [0, 0], xt: [.5, 1, 1.5], yt: [1, 2, 3] });
          p.clip(() => range(NS, k => k).forEach(k => {
            const pts = [[k * HS, x[k][0]]]; let z = x[k];
            for (let j = 1; j <= 5; j++) { z = rk(z, u[k], HS / 5); pts.push([k * HS + j * HS / 5, z[0]]); }
            p.path(pts, { c: 'blue', w: 3 });
            p.line((k + 1) * HS, z[0], (k + 1) * HS, x[k + 1][0], { c: 'red', w: 3 });
            p.dot(k * HS, x[k][0], { r: 5, c: 'gold' });
          }));
          p.dot(2, 0, { r: 6, c: 'green' });
          const um = Math.max(6, ...u.map(Math.abs));
          const q = g.panel(.02, .62, .98, .98, { title: '各段力矩 u', x: [0, 2], y: [-um, um], pad: { l: 30, r: 10, t: 26, b: 8 } });
          q.axes({ at: [0, 0], yt: [-Math.round(um * .6), Math.round(um * .6)] });
          q.path(u.flatMap((v, k) => [[k * HS, v], [(k + 1) * HS, v]]), { c: 'orange', w: 2.5 });
        },
        info: s => `最大缺口 <b>${gap(msRun()[s.i]).toFixed(4)}</b>，最大力矩 ${fmt(Math.max(...unpack(msRun()[s.i]).u.map(Math.abs)))} 牛米`
      },
      {
        sec: 'C 离散化', title: '配点：让约束就是积分公式',
        q: '能不能不调用积分器，只要求节点之间满足一条公式？',
        why: ['每条约束只牵涉相邻两个节点，矩阵很稀疏，求解器喜欢。', '考试常考三种转录方式的区别。', '日常：只要求相邻两站的账对得上｜工业现场：航天器和机器人轨迹优化常用配点法'],
        body: R`<b>配点法</b>（collocation）：节点状态和输入都是变量，直接要求它们满足一个积分公式，例如<b>梯形公式</b>\[x_{k+1}-x_k=\tfrac h2\big(f(x_k,u_k)+f(x_{k+1},u_{k+1})\big)\]它是二阶的。更高阶的做法在区间内放多项式，要求在若干"配点"上满足微分方程。公式两边都含 \(x_{k+1}\)（隐式），在优化里一点不麻烦，反正它是变量。<br>画面用 \(\dot x=-3x\) 比较。`,
        bodyS: '不一步步往后推，只检查每两个相邻点是否合规矩：变化量等于两头斜率的平均乘时间。全部合规就是一条轨迹。<br>调步长，看哪种贴着虚线。',
        one: '配点法把积分公式直接当等式约束。', next: '从连续问题到求解器，整条流水线是什么？',
        ex: { q: R`\(\dot x=-3x,\ x_0=1,\ h=0.5\)。用梯形公式求 \(x_1\)。`, s: [R`\(x_1-1=0.25(-3-3x_1)\)`, R`\(1.75x_1=0.25\)`], a: R`\(x_1=1/7\approx0.14\)（准确值 \(e^{-1.5}\approx0.22\)）` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'h', label: '步长', opts: [['0.5', '0.5'], ['0.25', '0.25'], ['0.1', '0.1']], val: '0.5' }],
        draw(g, s) {
          const h = +s.h, n = Math.round(2 / h), e = range(n + 1, k => (1 - 3 * h) ** k), tr = range(n + 1, k => ((1 - 1.5 * h) / (1 + 1.5 * h)) ** k);
          const p = g.panel(.02, .03, .98, .97, { title: '虚线：准确值 e⁻³ᵗ', x: [0, 2], y: [-.6, 1.15], pad: { l: 36, r: 10, t: 28, b: 14 } });
          p.axes({ at: [0, 0], xt: [.5, 1, 1.5], yt: [-.5, .5, 1], xl: 't' });
          p.clip(() => {
            p.plot(t => Math.exp(-3 * t), 0, 2, { c: 'ink', w: 1.6, dash: true });
            p.path(e.map((v, k) => [k * h, v]), { c: 'orange', w: 3 });
            p.path(tr.map((v, k) => [k * h, v]), { c: 'blue', w: 3 });
          });
          tr.forEach((v, k) => p.dot(k * h, v, { r: 5, c: 'blue' }));
          p.text(1.2, .9, '橙：欧拉', { c: 'orange', bold: 1 }); p.text(1.2, .7, '蓝：梯形配点', { c: 'blue', bold: 1 });
        },
        info: s => { const h = +s.h; return `t = ${fmt(h)}：欧拉 ${sign(1 - 3 * h)}，梯形 ${fmt((1 - 1.5 * h) / (1 + 1.5 * h))}，准确值 <b>${fmt(Math.exp(-3 * h))}</b>`; }
      },
      {
        sec: 'C 离散化', title: '一条流水线和三种写法',
        q: '从"连续的控制任务"到"求解器吐出答案"，中间几步？',
        why: ['把本章串成一条线，后面各章直接用。', '知道变量有多少个，才能估计解得快不快。', '日常：菜谱、备料、下锅各一道工序｜工业现场：建模、转录、求解、执行'],
        g: { q: '状态 2 维、输入 1 维、分 20 段的多重打靶（起点状态给定），决策变量大约几个？', o: ['大约 800 个，两两组合', '大约 60 个，推力和节点', '大约 20 个，只有推力'], a: 1, why: '20 个输入加 20 个节点各 2 维状态，共 60 个。' },
        body: R`<table><tr><th></th><th>决策变量</th><th>动力学怎么进</th></tr><tr><td>单次打靶</td><td>只有 \(u\)：\(Nm\) 个</td><td>积分代入，没有等式</td></tr><tr><td>多重打靶</td><td>\(u\) 和节点：\(N(m+n)\)</td><td>段末等于下一节点</td></tr><tr><td>配点</td><td>节点和节点处的 \(u\)（梯形法 \(Nn+(N+1)m\) 个；有的方法还有区间内点）</td><td>积分公式作等式</td></tr></table>先离散化得到有限维的<b>非线性规划</b>；模型线性、代价二次时直接是 QP，否则用 SQP 或内点法。这叫<b>先离散再优化</b>。`,
        bodyS: '三种写法解的是同一件事，区别在"哪些当未知数"。未知数多一些，每条关系反而简单。<br>拖段数和状态维数，看变量个数。',
        one: '离散化把控制问题变成有限个变量的非线性规划。', next: '下一章：另一条路，沿轨迹反复倒推。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'N', label: '段数 \\(N\\)', min: 5, max: 50, step: 5, val: 20 }, { k: 'n', label: '状态维数 \\(n\\)', min: 2, max: 14, step: 2, val: 2 }],
        draw(g, s) {
          const N = s.locked ? 20 : s.N, n = s.locked ? 2 : s.n, a = N, b = N * (1 + n), top = Math.max(100, b * 1.2);
          const p = g.panel(.02, .03, .98, .97, { title: '决策变量个数（输入 1 维）', x: [0, 3], y: [-top * .1, top], pad: { l: 14, r: 14, t: 30, b: 14 } });
          p.line(0, 0, 3, 0, { c: 'mut' });
          [['单次打靶', a, .6, 'orange'], ['多重打靶', s.locked ? null : b, 1.5, 'blue'], ['梯形配点', s.locked ? null : (N + 1) * (1 + n) - n, 2.4, 'purple']].forEach(([name, v, x, c]) => {
            if (v != null) p.rect(x - .3, 0, .6, v, { fill: c, fa: .5, c, w: 2 });
            p.text(x, v == null ? top * .3 : v, v == null ? '?' : String(v), { bold: 1, dy: -12, c });
            p.text(x, -top * .05, name, { fs: 13, bg: false });
          });
        },
        info: s => `单次 ${s.N} 个，多重 <b>${s.N * (1 + s.n)}</b> 个，配点 ${(s.N + 1) * (1 + s.n) - s.n} 个（起点状态给定）`
      }
    ],
    quiz: [
      { q: '下面哪一个是二次规划？', o: ['代价四次，完全没有约束', '代价二次，约束都是线性的', '代价线性，约束是一个圆盘', '代价二次，动力学含正弦项'], a: 1, e: 'QP = 二次代价加线性的等式和不等式约束。' },
      { q: '有效集法里发现某条顶住约束的乘子是负的，应当做什么？', o: ['放开这条约束，继续走', '报告问题无解并退出', '把这个乘子直接改成零', '把步长放大到两倍重走'], a: 0, e: '负乘子说明离开这条边界还能降低代价。' },
      { q: '内点法中让障碍系数 τ 逐渐变小的作用是什么？', o: ['让解逼近真正的约束最优', '让矩阵变得更容易求逆', '让迭代点可以跳出边界', '让约束条数逐步减少'], a: 0, e: 'τ 越小，障碍只在紧贴边界处起作用。' },
      { q: 'SQP 每一轮对非线性约束做什么处理？', o: ['直接丢掉，最后再检查', '平方后并入代价函数', '在当前点处做一阶线性化', '换成一个足够大的方框'], a: 2, e: '线性化后约束对步长 d 是线性的，子问题是 QP。' },
      { q: '对不稳定系统，多重打靶相对单次打靶的主要好处是什么？', o: ['决策变量的个数更少', '误差只在各小段内放大', '不再需要任何积分器', '求得的一定是全局最优'], a: 1, e: '每段独立积分，敏感度大大降低；变量反而更多。' },
      { q: '步长减半，四阶龙格库塔的全局误差大约缩到多少？', o: ['四分之一', '二分之一', '十六分之一', '八分之一'], a: 2, e: '四阶：误差与 h⁴ 成正比。' }
    ],
    drills: [
      { en: R`Solve the QP \(\min\,u_0^2+u_1^2-2u_0-4u_1\) subject to \(u_0+u_1\le2\). State the multiplier.`, q: R`解 QP：\(\min u_0^2+u_1^2-2u_0-4u_1\)，满足 \(u_0+u_1\le2\)，并给出乘子。`, s: [R`不受限解 \((1,2)\)，和为 3，违反，约束顶住`, R`\(2u_0-2+\mu=0,\ 2u_1-4+\mu=0\)`, R`\(u_0+u_1=2\Rightarrow\mu=1\)`], a: R`\(u=(0.5,1.5)\)，\(\mu=1\ge0\)` },
      { en: R`Minimise \(x^2+y^2\) s.t. \(x^2+y-3=0\). Perform one SQP step from \((1,1)\) using the Hessian \(2I\) of the cost.`, q: R`\(\min x^2+y^2\)，\(x^2+y-3=0\)。从 \((1,1)\) 做一步 SQP，二阶项取代价的 \(2I\)。`, s: [R`\(h=-1,\ \nabla h=(2,1),\ \nabla f=(2,2)\)`, R`\(2d+\nu\nabla h=-\nabla f,\ \nabla h^\top d=1\)`, R`\(-(6+5\nu)/2=1\Rightarrow\nu=-1.6\)，\(d=(0.6,-0.2)\)`], a: R`新点 \((1.6,0.8)\)，约束违反 \(0.36\)` },
      { en: R`For \(\dot x=-2x\), \(x_0=1\), \(h=0.5\), compute \(x_1\) with explicit Euler and with the trapezoidal collocation constraint. Compare with the exact value.`, q: R`\(\dot x=-2x,\ x_0=1,\ h=0.5\)。分别用欧拉法和梯形配点求 \(x_1\)，和准确值比较。`, s: [R`欧拉：\(1+0.5\times(-2)=0\)`, R`梯形：\(x_1-1=0.25(-2-2x_1)\Rightarrow x_1=1/3\)`, R`准确：\(e^{-1}\approx0.368\)`], a: R`欧拉 0，梯形 0.33，梯形近得多` },
      { en: R`\(x_{k+1}=x_k+u_k\), \(x_0=2\), cost \(u_0^2+u_1^2+x_2^2\). Write it as \(\tfrac12z^\top Hz+c^\top z+\text{const}\) and solve.`, q: R`\(x_{k+1}=x_k+u_k,\ x_0=2\)，代价 \(u_0^2+u_1^2+x_2^2\)。写成 \(\tfrac12z^\top Hz+c^\top z+\) 常数并求解。`, s: [R`\(x_2=2+u_0+u_1\)`, R`\(H=\begin{bmatrix}4&2\\2&4\end{bmatrix},\ c=(4,4)\)`, R`\(Hz=-c\)，两分量相等：\(6u=-4\)`], a: R`\(u_0=u_1=-2/3\)` }
    ],
    summary: [
      { t: '二次规划', d: '二次代价加线性约束', f: R`\min\tfrac12z^\top Hz+c^\top z` },
      { t: '有效集与内点', d: '沿边界试，或从内部靠近', f: R`-\tau\sum\ln(b_i-a_i^\top z)` },
      { t: 'SQP', d: '反复线性化再解 QP', f: R`h+\nabla h^\top d=0` },
      { t: '积分精度', d: '阶数决定误差缩得多快', f: R`e\propto h^p` },
      { t: '打靶', d: '单次只含输入，多重加节点', f: R`f(s_k,u_k)=s_{k+1}` },
      { t: '配点', d: '积分公式当约束', f: R`\Delta x=\tfrac h2(f_k+f_{k+1})` }
    ],
    read: [
      { b: 'rmd', s: '数值最优控制一章', t: '看打靶、配点和 SQP' },
      { b: 'bbm', s: '讲线性与二次优化的开头部分', t: '看二次规划的 KKT 与解的结构' }
    ]
  });
})();
