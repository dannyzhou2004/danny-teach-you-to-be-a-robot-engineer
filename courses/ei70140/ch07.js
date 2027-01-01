/* EI70140 第 7 章：迭代最优控制与极小值原理。线性化 → iLQR 倒推与前滚 → 线搜索 → 哈密顿函数 → 极小值原理 → 最短时间开关控制 → HJB 和两条路 */
(function () {
  const R = String.raw, L = LIB_ei70140, { fmt, range, clamp } = LA;
  const sign = v => fmt(v).replace(/^-/, '−');

  /* —— iLQR：倒立摆从垂下摆到竖直。模型为欧拉离散，步长 0.05 秒，60 步 —— */
  const DT = .05, N = 60, Qd = [1, .1], Ru = .2, Qf = [200, 20];
  const step = (x, u) => [x[0] + DT * x[1], x[1] + DT * (9.81 * Math.sin(x[0]) + u)];
  const cost = (X, U) => U.reduce((s, u, k) => s + DT * (Qd[0] * X[k][0] ** 2 + Qd[1] * X[k][1] ** 2 + Ru * u * u), 0) + Qf[0] * X[N][0] ** 2 + Qf[1] * X[N][1] ** 2;
  const roll0 = U => { const X = [[Math.PI, 0]]; U.forEach(u => X.push(step(X[X.length - 1], u))); return X; };
  /* 倒推：返回每步的前馈 k 和反馈 K */
  const backward = (X, U) => {
    let Vx = [2 * Qf[0] * X[N][0], 2 * Qf[1] * X[N][1]], Vxx = [[2 * Qf[0], 0], [0, 2 * Qf[1]]];
    const ks = [], Ks = [];
    for (let k = N - 1; k >= 0; k--) {
      const x = X[k], u = U[k], A = [[1, DT], [DT * 9.81 * Math.cos(x[0]), 1]], B = [0, DT];
      const AtV = [A[0][0] * Vx[0] + A[1][0] * Vx[1], A[0][1] * Vx[0] + A[1][1] * Vx[1]];
      const Qx = [2 * DT * Qd[0] * x[0] + AtV[0], 2 * DT * Qd[1] * x[1] + AtV[1]];
      const Qu = 2 * DT * Ru * u + B[1] * Vx[1];
      const VA = LA.mul(Vxx, A), Qxx = LA.mul(LA.T(A), VA);
      Qxx[0][0] += 2 * DT * Qd[0]; Qxx[1][1] += 2 * DT * Qd[1];
      const Quu = 2 * DT * Ru + B[1] * Vxx[1][1] * B[1], Qux = [B[1] * VA[1][0], B[1] * VA[1][1]];
      ks[k] = -Qu / Quu; Ks[k] = [-Qux[0] / Quu, -Qux[1] / Quu];
      Vx = [Qx[0] - Qux[0] * Qu / Quu, Qx[1] - Qux[1] * Qu / Quu];
      Vxx = [0, 1].map(i => [0, 1].map(j => Qxx[i][j] - Qux[i] * Qux[j] / Quu));
    }
    return { ks, Ks };
  };
  const forward = (X, U, G, a) => {
    let x = [Math.PI, 0];
    const Xn = [x], Un = [];
    for (let k = 0; k < N; k++) {
      const u = U[k] + a * G.ks[k] + G.Ks[k][0] * (x[0] - X[k][0]) + G.Ks[k][1] * (x[1] - X[k][1]);
      Un.push(u); x = step(x, u); Xn.push(x);
    }
    return { X: Xn, U: Un, J: cost(Xn, Un) };
  };
  let RUN;
  const ilqr = () => {
    if (RUN) return RUN;
    let U = Array(N).fill(0), X = roll0(U);
    const out = [{ X, U, J: cost(X, U), a: null }];
    for (let it = 0; it < 30; it++) {
      const G = backward(X, U);
      let a = 1, c = forward(X, U, G, a);
      while (c.J > out[out.length - 1].J && a > .01) { a /= 2; c = forward(X, U, G, a); }
      X = c.X; U = c.U;
      out.push({ X, U, J: c.J, a });
    }
    return (RUN = out);
  };

  /* —— 最短时间停车：p'' = u，|u| ≤ 1 —— */
  const sw = v => -v * Math.abs(v) / 2;
  const tmin = (p, v) => p - sw(v) < 0 ? -v + 2 * Math.sqrt(Math.max(0, v * v / 2 - p)) : v + 2 * Math.sqrt(Math.max(0, v * v / 2 + p));
  /* 从 (p,v) 按最优规律走，返回 [t,p,v,u] 列表 */
  const bang = (p, v) => {
    const T = tmin(p, v), s = p - sw(v), u0 = Math.abs(s) < 1e-9 ? -Math.sign(v) : -Math.sign(s);
    const t1 = Math.abs(s) < 1e-9 ? T : (T - v / u0) / 2;
    const at = t => {
      if (t <= t1) return [t, p + v * t + u0 * t * t / 2, v + u0 * t, u0];
      const ps = p + v * t1 + u0 * t1 * t1 / 2, vs = v + u0 * t1, d = Math.min(t, T) - t1;
      return [t, ps + vs * d - u0 * d * d / 2, vs - u0 * d, -u0];
    };
    return { T, t1, u0, pts: range(81, i => at(T * i / 80)), at };
  };
  /* 相平面 */
  const phase = (g, o = {}) => {
    const p = g.panel(.02, .03, .98, .97, { title: o.title, x: [-2.4, 2.4], y: [-2.2, 2.2], pad: { l: 26, r: 10, t: 28, b: 14 } });
    p.axes({ xt: [-2, -1, 1, 2], yt: [-1, 1], xl: 'p', yl: 'v' });
    return p;
  };
  const curve = p => { p.plot(q => q < 0 ? Math.sqrt(-2 * q) : -Math.sqrt(2 * q), -2.4, 2.4, { c: 'orange', w: 3 }); };

  RCI.chapter(7, {
    title: '迭代最优控制与极小值原理', en: 'Iterative Optimal Control and the Minimum Principle',
    intro: {
      need: '第 4 章的里卡蒂递推，第 6 章的线性化和线搜索。偏导数当场讲。',
      goals: ['说清 iLQR 每一轮的倒推、前滚、线搜索三件事', '由阶段代价和动力学写出哈密顿函数和协态方程', '用极小值原理推出双积分器的开关控制', '算出给定起点的最短时间', '比较动态规划和极小值原理各给出什么']
    },
    steps: [
      {
        sec: 'A 迭代 LQR', title: '在哪个角度线性化',
        q: '倒立摆不是线性系统，第 4 章的公式还用得上吗？',
        why: ['学完这一章，机器人多会一件事：对非线性的身体算出一条省力的动作和配套的修正增益。', '一小段范围内，弯曲的模型很像直线，可那条直线随位置改变。', '日常：扶扫帚和荡秋千，手感一样吗？｜工业现场：机械臂在不同姿态下重力矩不同'],
        g: { q: '单摆在正上方附近和正下方附近分别线性化。两处的重力项系数是什么关系？', o: ['大小相等，正负号相反', '完全相同，和位置无关', '下方的系数恰好等于零'], a: 0, why: '重力项 9.81·cos θ 在 θ = 0 处为 +9.81，在 θ = π 处为 −9.81。' },
        body: R`倒立摆 \(\ddot\theta=9.81\sin\theta+u\)。在角度 \(\bar\theta\) 附近，用切线代替正弦\[\sin\theta\approx\sin\bar\theta+\cos\bar\theta\,(\theta-\bar\theta)\]偏差 \(\delta\) 的模型就是线性的，系数 \(9.81\cos\bar\theta\)。正号：偏了会越偏越多（不稳定）；负号：偏了会往回拉。<br>摆起来要穿过所有角度，一处的增益不够用，需要<b>沿整条轨迹</b>逐点线性化。`,
        bodyS: '在山坡上每个地方，脚下的坡度不一样。用一把尺子贴着当前位置，尺子只在附近准。<br>拖角度，看切线怎样倾斜。',
        one: '非线性系统沿轨迹逐点线性化，得到一串随时间变化的 A、B。', next: '有了一串线性模型，倒推一遍能得到什么？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'th', label: '角度 \\(\\bar\\theta\\)', min: 0, max: 3.14, step: .157, val: .785 }],
        draw(g, s) {
          const th = s.locked ? 0 : s.th, p = g.panel(.02, .03, .98, .97, { title: '曲线 sin θ 和在当前角度的切线', x: [-.6, 3.8], y: [-.5, 1.6], pad: { l: 30, r: 10, t: 28, b: 14 } });
          p.axes({ at: [-.6, 0], xt: [1, 2, 3], yt: [.5, 1], xl: 'θ' });
          p.plot(Math.sin, -.4, 3.6, { c: 'blue', w: 3 });
          p.clip(() => p.plot(x => Math.sin(th) + Math.cos(th) * (x - th), th - .9, th + .9, { c: 'orange', w: 3 }));
          p.dot(th, Math.sin(th), { r: 8, c: 'gold' });
          if (s.locked) p.text(2.4, 1.35, 'θ = π 处的切线呢？', { bold: 1, c: 'gold' });
        },
        info: s => { const k = 9.81 * Math.cos(s.th); return `重力项系数 9.81·cos θ = <b>${sign(Math.abs(k) < .05 ? 0 : k)}</b>：${k > .1 ? '偏了会越偏越多' : k < -.1 ? '偏了会往回拉' : '几乎不受重力影响偏差'}`; }
      },
      {
        sec: 'A 迭代 LQR', title: 'iLQR：倒推和前滚',
        q: '手里只有一条很差的轨迹，怎么把它改好？',
        why: ['倒推给出"每一步该改多少、偏了怎么纠"，前滚用真模型检验。', '重复几轮，轨迹和增益一起改好。', '日常：投篮练习，看偏差、改动作、再投｜工业现场：机器人整身运动规划常用这一类方法'],
        body: R`<b>iLQR</b>（iterative LQR）每一轮：<br>① <b>倒推</b>：沿当前轨迹线性化模型、二次近似代价，做里卡蒂递推，得到每步的\[\delta u_k=k_k+K_k\,\delta x_k\]\(k_k\) 是前馈改动，\(K_k\) 是反馈增益，\(\delta\) 表示相对当前轨迹的偏差。算法：记下一步值函数的斜率 \(V_x\)、弯曲 \(V_{xx}\)，把\[Q(x,u)=\ell(x,u)+V\big(f(x,u)\big)\]的导数写出来（这里 \(Q\) 是这个两变量函数，不是权重矩阵）：\[Q_u=\ell_u+f_u^\top V_x,\ \ Q_{uu}=\ell_{uu}+f_u^\top V_{xx}f_u,\ \ Q_{ux}=\ell_{ux}+f_u^\top V_{xx}f_x\]让 \(Q\) 对 \(\delta u\) 最小：\(k=-Q_{uu}^{-1}Q_u\)，\(K=-Q_{uu}^{-1}Q_{ux}\)。（\(f_x,f_u\) 和回传给上一步的 \(V_x,V_{xx}\) 见硬核展开。）<br>② <b>前滚</b>：用<b>非线性</b>模型从起点走一遍，按上式给力矩，得到新轨迹。<br>任务：单摆从垂下（\(\theta=\pi\)）3 秒摆到竖直。代价：每步 \(0.05(\theta^2+0.1\dot\theta^2+0.2u^2)\)，末端 \(200\theta_N^2+20\dot\theta_N^2\)。画面第 0 轮什么力都没给。`,
        bodyS: '先随便给一条走法，回头看每一刻哪里能改，改完从头再走一次。走着走着偏了，当场用反馈拉回。<br>拖轮数，看摆角一步步靠近零。',
        one: '一轮 = 倒推出改动和增益，再用真模型前滚。', next: '改动一次走多远才合适？',
        ex: { q: R`\(x_{k+1}=x_k+u_k\)，阶段代价 \(u^2\)，末端 \(x_N^2\)，当前 \(x_{N-1}=1,u=0\)。求 \(k,K\)。`, s: [R`\(f_x=f_u=1\)；末端 \(V_x=2x_N=2,\ V_{xx}=2\)`, R`\(Q_u=0+2=2,\ Q_{uu}=2+2=4,\ Q_{ux}=0+2=2\)`, R`回传给上一步：\(Q_x=2,\ Q_{xx}=2\)，\(V_x=2-2\cdot2/4=1,\ V_{xx}=2-2^2/4=1\)`], a: R`\(k=-0.5,\ K=-0.5\)` },
        hard: R`回传给上一步所需的另外几项：\[Q_x=\ell_x+f_x^\top V_x,\ \ Q_{xx}=\ell_{xx}+f_x^\top V_{xx}f_x\]其中 \(f_x=\partial f/\partial x\)、\(f_u=\partial f/\partial u\) 是模型在当前轨迹这一点的导数；右边的 \(V_x,V_{xx}\) 属于下一步。代回去得本步的\[V_x=Q_x-Q_{ux}^\top Q_{uu}^{-1}Q_u,\ \ V_{xx}=Q_{xx}-Q_{ux}^\top Q_{uu}^{-1}Q_{ux}\]传给上一步；起点是末端代价的导数。<br>iLQR 只用动力学的一阶导数。把二阶导数也保留就是 DDP（微分动态规划），收敛更快、每轮更贵。\(Q_{uu}\) 要保持正定，否则加正则项。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'i', label: '迭代轮数', min: 0, max: 30, step: 1, val: 1 }],
        draw(g, s) {
          const r = ilqr()[s.i];
          const p = g.panel(.02, .03, .98, .6, { title: '摆角 θ(t)：目标是 0', x: [0, 3], y: [-1.2, 5], pad: { l: 28, r: 10, t: 28, b: 10 } });
          p.axes({ at: [0, 0], xt: [1, 2], yt: [1, 2, 3, 4] });
          p.clip(() => p.path(r.X.map((x, k) => [k * DT, x[0]]), { c: 'blue', w: 3 }));
          const um = Math.max(5, ...r.U.map(Math.abs));
          const q = g.panel(.02, .62, .98, .98, { title: '力矩 u(t)', x: [0, 3], y: [-um * 1.1, um * 1.1], pad: { l: 28, r: 10, t: 26, b: 8 } });
          q.axes({ at: [0, 0], yt: [-Math.round(um * .7), Math.round(um * .7)] });
          q.path(r.U.flatMap((u, k) => [[k * DT, u], [(k + 1) * DT, u]]), { c: 'orange', w: 2.5 });
        },
        info: s => { const r = ilqr()[s.i]; return `总代价 <b>${fmt(r.J, 1)}</b>，末端偏角 ${sign(Math.abs(r.X[N][0]) < .005 ? 0 : r.X[N][0])} 弧度，最大力矩 ${fmt(Math.max(...r.U.map(Math.abs)), 1)} 牛米`; }
      },
      {
        sec: 'A 迭代 LQR', title: '线搜索：改动打几折',
        q: '倒推算出的改动建立在近似模型上，照单全收安全吗？',
        why: ['线性化只在附近准，走太远代价可能反而上升。', '只给前馈改动乘一个 0 到 1 的系数，试几次挑下降的。', '日常：调味先加一半，尝一口再说｜工业现场：几乎所有非线性优化器都带线搜索'],
        body: R`前滚时用 \(u=\bar u+\alpha k+K(x-\bar x)\)，\(\alpha\in(0,1]\) 叫<b>步长系数</b>。<b>线搜索</b>（line search）从 \(\alpha=1\) 试起，代价没降就减半再试。<br>画面是第一轮：横轴是 \(\alpha\)，纵轴是前滚后的真实代价。反馈项保留，使前滚不发散。`,
        bodyS: '老师说"往这个方向改"，你先改一点点看看分数，好就多改，差就少改。<br>拖系数，看代价。',
        one: '线搜索保证每一轮的真实代价下降。', next: '换个角度：最优轨迹本身满足什么方程？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: '步长系数 \\(\\alpha\\)', min: 0, max: 1, step: .05, val: .5 }],
        draw(g, s) {
          const r0 = ilqr()[0], G = backward(r0.X, r0.U), J = a => forward(r0.X, r0.U, G, a).J;
          if (!s.curve) s.curve = range(41, i => [i / 40, J(i / 40)]);
          const top = Math.max(...s.curve.map(q => q[1])) * 1.1;
          const p = g.panel(.02, .03, .98, .97, { title: '第一轮：代价随 α 的变化', x: [0, 1.05], y: [-top * .08, top], pad: { l: 40, r: 10, t: 28, b: 16 } });
          p.axes({ at: [0, 0], xt: [.25, .5, .75, 1], yt: [500, 1000, 1500, 2000], xl: 'α' });
          p.path(s.curve, { c: 'blue', w: 3 });
          p.dot(s.a, J(s.a), { r: 9, c: 'gold' });
        },
        info: s => { const r0 = ilqr()[0], J = forward(r0.X, r0.U, backward(r0.X, r0.U), s.a).J; return `α = ${fmt(s.a)}：代价 <b>${fmt(J, 1)}</b>（不改是 ${fmt(r0.J, 1)}）`; }
      },
      {
        sec: 'B 极小值原理', title: '哈密顿函数和协态',
        q: '不列表、不倒推整个状态空间，最优轨迹要满足什么？',
        why: ['这是另一条历史悠久的路线，给出轨迹必须满足的微分方程。', '协态就是第 2 章值函数的斜率，两条路在这里接上。', '日常：做决定时把"对将来的影响"折成一个价格｜工业现场：航天轨道设计大量使用'],
        body: R`连续时间问题 \(\dot x=f(x,u)\)，代价 \(\int\ell\,dt\)。引入<b>协态</b>（costate）\(\lambda(t)\)，定义<b>哈密顿函数</b>（Hamiltonian）\[H(x,u,\lambda)=\ell(x,u)+\lambda^\top f(x,u)\]最优轨迹满足 \(\dot\lambda=-\partial H/\partial x\)。末端怎么收口：终点自由、有终端代价 \(\varphi(x(T))\) 时，\(\lambda(T)=\partial\varphi/\partial x\)；终点固定时 \(\lambda(T)\) 不给定，由终点状态必须等于目标这个条件定出来。\(\partial\) 是偏导数：只让一个变量变时的变化率。<br>协态等于值函数的斜率：\(\lambda=\partial V/\partial x\)，即"状态多偏一点，以后要多付多少"。`,
        bodyS: '每个时刻问两件事：现在用力要花多少，这一下会让以后的账变多少。后者的单价就是协态。<br>画面是最小的例子：x 的变化率就是 u。',
        one: 'H = 现在的代价 + 协态 × 状态变化率。', next: '每个时刻的 u 应该怎么选？',
        ex: { q: R`\(\dot x=u\)，代价 \(\int(x^2+u^2)dt\)。已知 \(V=x^2\)，验证最优控制。`, s: [R`\(\lambda=\partial V/\partial x=2x\)`, R`\(H=x^2+u^2+\lambda u\)`, R`对 \(u\) 求最小：\(2u+\lambda=0\)`], a: R`\(u=-\lambda/2=-x\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'x', label: '当前状态 \\(x\\)', min: -2, max: 2, step: .25, val: 1, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const x = s.x, p = g.panel(.02, .03, .98, .5, { title: '值函数 V = x²，斜率就是协态', x: [-2.4, 2.4], y: [-.8, 5], pad: { l: 28, r: 10, t: 28, b: 10 } });
          p.axes({ xt: [-2, -1, 1, 2], yt: [2, 4] });
          p.plot(z => z * z, -2.3, 2.3, { c: 'blue', w: 3 });
          p.clip(() => p.line(x - .7, x * x - 1.4 * x, x + .7, x * x + 1.4 * x, { c: 'gold', w: 3 }));
          p.dot(x, x * x, { r: 7, c: 'gold' });
          const q = g.panel(.02, .52, .98, .98, { title: 'H 随 u 变化', x: [-2.4, 2.4], y: [-3.5, 9], pad: { l: 28, r: 10, t: 28, b: 10 } });
          q.axes({ xt: [-2, -1, 1, 2], yt: [3, 6], xl: 'u' });
          q.clip(() => q.plot(u => x * x + u * u + 2 * x * u, -2.4, 2.4, { c: 'purple', w: 3 }));
          q.dot(-x, 0, { r: 8, c: 'green' }); q.text(-x, 0, '最低点', { c: 'green', bold: 1, dy: -16 });
        },
        info: s => `λ = 2x = <b>${sign(2 * s.x)}</b>，H 在 u = ${sign(-s.x)} 处最小，最小值 0`
      },
      {
        sec: 'B 极小值原理', title: '推力有上限时怎么选',
        q: '推力有上限 |u| ≤ 1 时，怎么选？',
        why: ['这就是庞特里亚金极小值原理。', '要解决的是：有上限时，每一刻怎样挑推力。', '日常：赶公交快迟到时，力气怎么使？｜工业现场：定位平台追求尽量短的节拍'],
        g: { q: '把小车尽快停到原点，推力限制在 ±1。最快的推法大致是什么样子？', o: ['全程保持一个中等推力', '推力从大到小平滑减弱', '先全力加速，再全力反向'], a: 2, why: '时间代价下 H 对 u 是线性的，最小值总在端点 ±1；停住需要一次反向。' },
        body: R`<b>极小值原理</b>（Pontryagin's minimum principle）：最优控制在每个时刻\[u^\ast(t)=\arg\min_{u\in U}H(x^\ast(t),u,\lambda(t))\]\(U\) 是允许的输入范围。<br>最短时间问题 \(\ell=1\)，小车 \(\dot p=v,\ \dot v=u\)：\[H=1+\lambda_1v+\lambda_2u\]对 \(u\) 是直线，斜率 \(\lambda_2\)。所以 \(u^\ast=-\text{sign}(\lambda_2)\)：只用 \(\pm1\)。这叫<b>开关控制</b>（bang-bang control）。`,
        bodyS: '油门只看一个指针的正负：指针为正就踩到底刹车，为负就踩到底加速。没有中间档。<br>拖动指针 λ₂，看直线哪一头低。',
        one: 'H 对 u 是线性时，最优输入跳在上下限之间。', next: '切换发生在什么时候？会切换几次？',
        note: '本例终点固定（停在原点），所以协态的终值不事先给定。还省略了奇异情形（λ₂ 在一段时间内恒为零），本例不会出现。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'l', label: '\\(\\lambda_2\\)', min: -1.5, max: 1.5, step: .25, val: .75, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const l = s.l, p = g.panel(.02, .03, .98, .97, { title: 'H 里和 u 有关的部分：λ₂·u', x: [-1.8, 1.8], y: [-2, 2], pad: { l: 28, r: 10, t: 28, b: 14 } });
          p.axes({ xt: [-1, 1], yt: [-1, 1], xl: 'u' });
          p.rect(-1, -1.9, 2, 3.8, { fill: 'green', fa: .1, c: null });
          if (s.locked) { p.text(0, 1.5, '最短时间怎么推？', { bold: 1, c: 'gold' }); return; }
          p.line(-1, -l, 1, l, { c: 'purple', w: 4 });
          if (Math.abs(l) > .01) { const u = -Math.sign(l); p.dot(u, l * u, { r: 10, c: 'gold' }); p.text(u, l * u, 'u* = ' + sign(u), { bold: 1, c: 'gold', dy: 20 }); }
          else p.text(0, .25, '任何 u 都一样', { bold: 1, c: 'mut' });
        },
        info: s => Math.abs(s.l) < .01 ? 'λ₂ = 0：这一瞬间 H 和 u 无关' : `λ₂ = ${sign(s.l)}，最优 u* = <b>${sign(-Math.sign(s.l))}</b>`
      },
      {
        sec: 'C 最短时间', title: '什么时候反向',
        q: '从静止、离目标 1 米出发，先加速，何时开始刹车？',
        why: ['切早了停不到，切晚了冲过头。', '协态 λ₂ 是时间的直线，所以最多切换一次。', '日常：停车入位时松油门的时机｜工业现场：伺服的梯形速度曲线'],
        g: { q: '推力限制 ±1（加速度 ±1 米/秒²），从静止走 1 米并停住。最短时间是多少秒？', o: ['2 秒，前后两段各 1 秒', '4 秒，前后两段各 2 秒', '1 秒，全程都在加速前进'], a: 0, why: '加速 1 秒走 0.5 米、速度到 1；再刹车 1 秒走 0.5 米停住。' },
        body: R`协态方程给出 \(\dot\lambda_1=0\)，\(\dot\lambda_2=-\lambda_1\)，所以 \(\lambda_2\) 随时间走直线，<b>最多过零一次</b>。候选走法只有"+1 再 −1"或"−1 再 +1"。<br>剩下的就是一个数：切换时刻 \(\tau\)。画面里调 \(\tau\)：总时长 \(2\) 秒，先 \(+1\) 后 \(-1\)。只有一个值能正好停在目标上。`,
        bodyS: '前半程使劲加速，后半程使劲刹车，像电梯。关键是哪一秒换。<br>拖换向时刻，看终点落在哪。',
        one: '最短时间停车最多换向一次。', next: '从任意位置、任意速度出发，切换点组成什么线？',
        ex: { q: R`从静止出发走 \(d=4\) 米，\(|u|\le1\)。求最短时间。`, s: [R`两段对称，各走 2 米`, R`\(2=\tfrac12t_1^2\Rightarrow t_1=2\)`], a: R`\(T=4\) 秒，切换在 \(t=2\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'tau', label: '换向时刻 \\(\\tau\\)', min: .2, max: 1.8, step: .1, val: .6 }],
        draw(g, s) {
          const tau = s.locked ? 0 : s.tau, pos = t => t <= tau ? -1 + t * t / 2 : -1 + tau * tau / 2 + tau * (t - tau) - (t - tau) ** 2 / 2;
          const p = g.panel(.02, .03, .98, .97, { title: '位置 p(t) 和目标线', x: [0, 2.2], y: [-1.3, .9], pad: { l: 30, r: 10, t: 28, b: 14 } });
          p.axes({ at: [0, 0], xt: [.5, 1, 1.5, 2], yt: [-1, -.5, .5], xl: 't' });
          p.line(0, 0, 2.2, 0, { c: 'green', dash: true, w: 2 });
          p.dot(0, -1, { r: 7, c: 'gold' });
          if (s.locked) { p.text(1.1, .55, '最快几秒停到 0？', { bold: 1, c: 'gold' }); p.rect(-0.0, -1.14, .2, .28, { fill: 'blue', fa: .35, c: 'blue', w: 2 }); p.arrow(.25, -1, .55, -1, { c: 'orange', w: 4 }); p.text(.62, -1, '推力最多 ±1', { align: 'left', c: 'orange', bold: 1, fs: 13 }); p.text(.1, -.75, '静止，离目标 1 米', { align: 'left', c: 'mut', fs: 13 }); p.text(1.6, .12, '目标：停在 0', { c: 'green', fs: 13 }); return; }
          p.clip(() => p.plot(pos, 0, 2, { c: 'blue', w: 3 }));
          p.dot(tau, pos(tau), { r: 6, c: 'orange' }); p.dot(2, clamp(pos(2), -1.3, .9), { r: 8, c: 'blue' });
        },
        info: s => { const tau = s.tau, p = -1 + tau * tau / 2 + tau * (2 - tau) - (2 - tau) ** 2 / 2, v = tau - (2 - tau); return `2 秒末：位置 ${sign(Math.abs(p) < .005 ? 0 : p)}，速度 <b>${sign(Math.abs(v) < .005 ? 0 : v)}</b>${Math.abs(tau - 1) < .01 ? '，正好停住' : ''}`; }
      },
      {
        sec: 'C 最短时间', title: '相平面上的切换曲线',
        q: '任意起点 (p, v)，该先推哪个方向？',
        why: ['把答案画在"位置—速度"平面上，一眼就能查。', '最后一段一定是满力刹进原点，这段轨迹就是切换线。', '日常：看离路口多远、车速多快决定踩不踩刹车｜工业现场：固定查表或公式的开关控制器'],
        body: R`全力 \(u=\pm1\) 时轨迹是抛物线。能直接进原点的那两段拼成<b>切换曲线</b>\[p=-\tfrac12v|v|\]起点在曲线左下方：先 \(u=+1\)，碰到曲线换 \(-1\)。右上方相反。即\[u=-\text{sign}\big(p+\tfrac12v|v|\big)\]正好落在曲线上时公式给 0，应改取 \(u=-\text{sign}(v)\)（沿曲线刹进原点）。最短时间（左下方起点）：\(T=-v+2\sqrt{v^2/2-p}\)；右上方：\(T=v+2\sqrt{v^2/2+p}\)。点画面任意位置当起点。`,
        bodyS: '橙线是"现在开始全力刹车就刚好停在目标"的所有状态。在线的一侧就加速，碰到线就换向。<br>点任意起点看路线和用时。',
        one: '反馈律：看状态在切换曲线哪一侧，决定 +1 还是 −1。', next: '真机按固定周期采样，开关控制还能这么干净吗？',
        ex: { q: R`起点 \((p,v)=(-1,1)\)。先推哪个方向？最短时间多少？`, s: [R`\(p+\tfrac12v|v|=-0.5<0\)，先 \(u=+1\)`, R`\(T=-1+2\sqrt{0.5+1}\)`], a: R`\(T\approx1.45\) 秒` },
        drag: '点任意位置当起点',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        init(s) { s.st = [-1.5, 0]; s.t0 = 0; },
        tap(g, s, q) {
          const p = g.panel(.02, .03, .98, .97, { title: ' ', x: [-2.4, 2.4], y: [-2.2, 2.2], pad: { l: 26, r: 10, t: 28, b: 14 } }), v = p.inv(g.X(q[0]), g.Y(q[1]));
          if (Math.abs(v[0]) <= 2.2 && Math.abs(v[1]) <= 2) { s.st = [Math.round(v[0] * 10) / 10, Math.round(v[1] * 10) / 10]; s.t0 = s.t; }
        },
        draw(g, s, t) {
          const p = phase(g, { title: '橙线：切换曲线' }), b = bang(...s.st);
          p.clip(() => { curve(p); p.path(b.pts.map(a => [a[1], a[2]]), { c: 'blue', w: 3 }); });
          const now = b.at(Math.min(b.T, (t - (s.t0 || 0)) % (b.T + 1.2)));
          p.dot(s.st[0], s.st[1], { r: 6, c: 'mut' }); p.dot(now[1], now[2], { r: 9, c: 'gold' });
          p.dot(0, 0, { r: 6, c: 'green' });
        },
        info: s => { const b = bang(...s.st); return `起点 (${sign(s.st[0])}, ${sign(s.st[1])})：先 u = ${sign(b.u0)}，${fmt(b.t1)} 秒时换向，总用时 <b>${fmt(b.T)}</b> 秒`; }
      },
      {
        sec: 'C 最短时间', title: '每隔一段时间才更新',
        q: '控制器每隔一小段时间才看一次状态，开关控制会怎样？',
        why: ['理论解和可实现的控制器之间常有距离。', '真机上，控制器按固定周期看状态、改推力。', '日常：热水器只有全开和全关两档｜工业现场：继电器控制的执行器只有开和关'],
        g: { q: '从 p = −0.9 静止出发，每 0.2 秒按开关公式更新一次推力。到达原点附近后会怎样？', o: ['在原点附近来回切换不停', '离原点越来越远直到发散', '一次停稳，推力归零不动'], a: 0, why: '推力只有 ±1，没有“轻一点”可用；按周期更新会错过该反向的时刻，冲过头后又往回拉。继电器控制里这种反复切换会磨损执行器。' },
        body: R`本步从 \(p=-0.9\) 静止出发。（从 −1 出发时切换点恰好落在采样时刻上，两秒停住，那是巧合。）<br>周期性更新时，该反向的时刻常落在两次更新之间，小车冲过头再被拉回。画面里到了原点附近，推力约每 4 个周期（0.8 秒）换一次向，位置在 −0.06 到 0.1 米之间来回摆，停不下来。这类持续来回切换叫<b>抖振</b>（chattering）。<br>常见处理：靠近目标后切换到线性反馈（例如第 4 章的 LQR），或在代价里加上用力项，让最优解本身变平滑。画面比较开关控制与 LQR（采样周期相同）。`,
        bodyS: '快到了还用全力，一下就过去了，又用全力拉回来，停不下来。临近终点换成轻柔的办法就好。<br>切换两种控制器看推力图。',
        one: '纯开关控制在采样系统里会抖振，近目标处要换平滑的反馈。', next: '这两条路线，动态规划和极小值原理，到底什么关系？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '控制器', opts: [['bb', '开关'], ['mix', '近处换 LQR']], val: 'bb' }],
        draw(g, s) {
          const r = sampled(s.locked ? 'none' : s.m);
          L.scope(g, .02, .02, .98, .5, { title: '位置 p(t)', x: [0, 6], y: [-1.2, .5], xt: [1, 2, 3, 4, 5], yt: [-1, -.5], cs: [{ P: L.line(r.xs, .2, 0), c: 'blue', w: 3 }], refs: [{ y: 0, c: 'green' }] });
          L.scope(g, .02, .52, .98, .98, { title: '推力 u(t)', x: [0, 6], y: [-1.4, 1.4], xt: [1, 2, 3, 4, 5], yt: [-1, 1], cs: [{ P: L.stairs(r.us, .2), c: 'orange' }] });
          if (s.locked) g.text(.5, .25, '接下来会怎样？', { bold: 1, c: 'gold' });
        },
        info: s => { const r = sampled(s.m), tail = r.us.slice(10), flips = tail.filter((u, i) => i && u * tail[i - 1] < -.25).length; return `2 到 6 秒里推力大幅反向 <b>${flips}</b> 次，末端离目标 ${fmt(Math.abs(r.xs[30][0]))} 米`; }
      },
      {
        sec: 'D 两条路', title: '最短时间的地图：值函数',
        q: '把每个起点的最短时间画出来，和协态有什么关系？',
        why: ['这张图就是这个问题的值函数。', '它的斜率就是协态，最优推力顺着下坡方向。', '日常：等时圈地图，看哪里半小时可达｜工业现场：路径规划里的"到目标代价场"'],
        body: R`颜色越浓的格子，离原点的最短时间越长。连续时间的贝尔曼方程叫 <b>HJB 方程</b>（Hamilton-Jacobi-Bellman）\[0=\min_u\Big[\ell(x,u)+\frac{\partial V}{\partial x}^\top f(x,u)\Big]\]方括号里正是 \(H\)，只是 \(\lambda\) 换成了 \(\partial V/\partial x\)。这里时间不显式出现（最短时间、无限时域）；有限时域时 \(V\) 还依赖 \(t\)，左边的 0 换成 \(-\partial V/\partial t\)。沿切换曲线 \(V\) 有折痕：斜率不连续。`,
        bodyS: '每个位置标上"最快几秒到家"，像地形图。往家走就是一直下坡。<br>拖两个滑块，看任意位置的时间。',
        one: 'HJB 里的 ∂V/∂x 就是极小值原理里的协态。', next: '两种方法实际该怎么选？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'p', label: '位置 \\(p\\)', min: -2, max: 2, step: .1, val: -1 }, { k: 'v', label: '速度 \\(v\\)', min: -1.8, max: 1.8, step: .1, val: 0 }],
        draw(g, s) {
          const p = phase(g, { title: '最短时间 V(p, v)' });
          const nx = 32, ny = 28, w = 4.4 / nx, h = 4 / ny;
          range(nx, i => i).forEach(i => range(ny, j => j).forEach(j => {
            const a = -2.2 + (i + .5) * w, b = -2 + (j + .5) * h, T = tmin(a, b);
            p.rect(a - w / 2, b - h / 2, w * .97, h * .97, { fill: 'blue', fa: clamp((Math.floor(T * 2) / 2) / 6, .04, .85), c: null });
          }));
          curve(p); p.dot(s.p, s.v, { r: 9, c: 'gold' });
          p.text(s.p, s.v, fmt(tmin(s.p, s.v)) + ' 秒', { bold: 1, dy: -18, c: 'gold' });
        },
        info: s => { const b = bang(s.p, s.v); return `V = <b>${fmt(b.T)}</b> 秒，此处最优 u = ${sign(b.u0)}`; }
      },
      {
        sec: 'D 两条路', title: '动态规划还是极小值原理',
        q: '两种方法给出的东西有什么不同？',
        why: ['考试常让比较两者。', '一个给整个状态空间的反馈，一个给一条轨迹的条件。', '日常：全城导航图与一条具体路线｜工业现场：离线规划一条轨迹，在线用反馈跟踪'],
        g: { q: '状态 4 维、每维分 100 格时，动态规划的值函数表大约有多少个格子？', o: ['大约 400 个，按维数相加', '大约一亿个，按指数增长', '大约一万个，按平方增长'], a: 1, why: '100⁴ = 10⁸。极小值原理只沿一条轨迹解，不需要这张表。' },
        body: R`<table><tr><th></th><th>动态规划 / HJB</th><th>极小值原理</th></tr><tr><td>给出</td><td>全状态的值函数和反馈</td><td>一条最优轨迹要满足的条件</td></tr><tr><td>条件</td><td>充分（能解出时）</td><td>必要</td></tr><tr><td>计算</td><td>状态网格，维数灾难</td><td>两点边值问题：起点给状态，终点给状态（固定时）或协态（自由时）</td></tr></table>iLQR 在中间：沿一条轨迹算局部的值函数和反馈。`,
        bodyS: '一种是把全城每个路口该往哪走都算好；另一种只算你这一趟。前者查起来快但太占地方，后者省但出了岔子要重算。<br>拖维数看格子数。',
        one: 'DP 给全局反馈但贵；极小值原理给局部必要条件但省。', next: '下一章：每个周期重新规划一次，两全其美。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '状态维数', min: 1, max: 6, step: 1, val: 2 }],
        draw(g, s) {
          const n = s.locked ? 2 : s.n, p = g.panel(.02, .03, .98, .97, { title: '值函数表的格子数（每维 100 格，按 10 的幂画）', x: [0, 7], y: [-1.5, 13], pad: { l: 30, r: 10, t: 30, b: 14 } });
          p.axes({ at: [0, 0], yt: s.locked ? [] : [2, 4, 6, 8, 10, 12] });
          range(6, i => i + 1).forEach(d => {
            const on = d <= n;
            if (!s.locked || d <= 2) p.rect(d - .35, 0, .7, 2 * d, { fill: 'blue', fa: on ? .55 : .08, c: on ? 'blue' : 'line' });
            if (s.locked && d <= 2) p.text(d, 2 * d + .7, d === 1 ? '100 格' : '10000 格', { fs: 12, bold: 1, bg: false });
            p.text(d, -.8, d + ' 维', { fs: 12, c: d === 4 && s.locked ? 'gold' : 'mut', bg: false });
          });
          if (s.locked) p.text(4, 9, '4 维：多少格？', { bold: 1, c: 'gold' }); else p.text(n, 2 * n + .7, '10 的 ' + 2 * n + ' 次方', { bold: 1, c: 'gold' });
        },
        info: s => `${s.n} 维：100 的 ${s.n} 次方 = <b>${(100 ** s.n).toLocaleString('en-US')}</b> 个格子`
      }
    ],
    quiz: [
      { q: 'iLQR 每一轮前滚时用的是哪个模型？', o: ['原来的非线性模型', '忽略重力的简化模型', '倒推用过的线性模型', '只含终端状态的模型'], a: 0, e: '倒推用线性化模型算改动，前滚用真模型检验。' },
      { q: '线搜索里的系数 α 乘在哪一项上？', o: ['系统矩阵 A_k', '前馈改动 k_k', '代价函数的整体', '积分步长 Δt'], a: 1, e: '反馈项保留，只缩放前馈改动。' },
      { q: '协态 λ 和值函数 V 的关系是？', o: ['λ 等于 V 的数值本身', 'λ 是 V 对状态的斜率', 'λ 与 V 之间没有关系', 'λ 是 V 在时间上的积分'], a: 1, e: 'λ = ∂V/∂x。' },
      { q: '双积分器最短时间问题（|u| ≤ 1），最优控制最多换向几次？', o: ['两次', '无限多次', '零次', '一次'], a: 3, e: 'λ₂ 是时间的一次函数，最多一个零点。' },
      { q: '下面哪种情况最优解会是开关控制？', o: ['系统没有任何输入上限', '代价里包含很大的 u² 项', 'H 对 u 是线性的且 u 有界', 'H 对 u 是严格凸的二次式'], a: 2, e: '线性函数在区间上的最小值在端点取得。' },
      { q: '极小值原理给出的是什么性质的条件？', o: ['只对离散时间成立', '任何问题下都充分', '只对线性系统成立', '最优解的必要条件'], a: 3, e: '一般情况下只是必要条件，满足它的轨迹还需比较。' }
    ],
    drills: [
      { en: R`Double integrator, \(|u|\le1\), minimum time to the origin from \((p,v)=(-2,0)\). Give the switching time and total time.`, q: R`双积分器，\(|u|\le1\)，从 \((-2,0)\) 最短时间到原点。求换向时刻和总时间。`, s: [R`先 \(u=+1\) 后 \(-1\)`, R`\(T=2\sqrt2\)`, R`对称，换向在一半处`], a: R`\(\tau=\sqrt2\approx1.41\) 秒，\(T=2\sqrt2\approx2.83\) 秒` },
      { en: R`For \(\dot x=-x+u\) with cost \(x(T)^2+\int_0^T(x^2+u^2)\,dt\) and free end state, write the Hamiltonian, the costate equation, the terminal condition and the minimising \(u\).`, q: R`\(\dot x=-x+u\)，代价 \(x(T)^2+\int_0^T(x^2+u^2)dt\)，终点自由。写出哈密顿函数、协态方程、末端条件和最优 \(u\)。`, s: [R`\(H=x^2+u^2+\lambda(-x+u)\)`, R`\(\dot\lambda=-\partial H/\partial x=-2x+\lambda\)`, R`\(\partial H/\partial u=2u+\lambda=0\)`, R`终点自由：\(\lambda(T)=\partial x^2/\partial x=2x(T)\)`], a: R`\(u^\ast=-\lambda/2\)，\(\lambda(T)=2x(T)\)` },
      { en: R`One iLQR backward step for \(x_{k+1}=x_k+u_k\), stage cost \(u^2\), terminal cost \(x_N^2\), nominal \(x_{N-1}=2,\ u_{N-1}=0\). Find \(k\) and \(K\).`, q: R`\(x_{k+1}=x_k+u_k\)，阶段代价 \(u^2\)，末端 \(x_N^2\)，当前轨迹 \(x_{N-1}=2,u=0\)。做一步倒推，求 \(k\) 和 \(K\)。`, s: [R`末端处 \(x_N=2\)，\(V_x=4,\ V_{xx}=2\)`, R`\(Q_u=0+4=4,\ Q_{uu}=2+2=4,\ Q_{ux}=2\)`, R`\(k=-Q_u/Q_{uu},\ K=-Q_{ux}/Q_{uu}\)`], a: R`\(k=-1,\ K=-0.5\)` },
      { en: R`A car at \((p,v)=(-1,1)\), \(|u|\le1\). Which input first, and what is the minimum time to the origin?`, q: R`小车在 \((-1,1)\)，\(|u|\le1\)。先给哪个输入？最短时间多少？`, s: [R`\(p+\tfrac12v|v|=-0.5<0\Rightarrow u=+1\)`, R`\(T=-v+2\sqrt{v^2/2-p}=-1+2\sqrt{1.5}\)`], a: R`先 \(u=+1\)；\(T\approx1.45\) 秒` }
    ],
    summary: [
      { t: 'iLQR', d: '线性化、倒推、前滚', f: R`u=\bar u+\alpha k+K(x-\bar x)` },
      { t: '线搜索', d: '代价不降就缩步', f: R`\alpha\in(0,1]` },
      { t: '哈密顿函数', d: '现在的代价加未来的价格', f: R`H=\ell+\lambda^\top f` },
      { t: '极小值原理', d: '每一刻让 H 最小', f: R`u^*=\arg\min_{u\in U}H` },
      { t: '开关控制', d: '切换曲线决定方向', f: R`u=-\mathrm{sign}(p+\tfrac12v|v|)` },
      { t: 'HJB', d: '连续时间的贝尔曼方程', f: R`0=\min_u[\ell+\nabla V^\top f]` }
    ],
    read: [
      { b: 'bertsekas', s: '第 1 卷确定性连续时间最优控制一章', t: '看 HJB 方程和极小值原理' },
      { b: 'stengel', s: '最优轨迹与邻近最优控制部分', t: '看哈密顿函数和协态方程的用法' }
    ]
  });

  /* 按周期 0.2 秒采样的开关控制；mode 'mix' 在近处换 LQR；'none' 只走到快要到达 */
  function sampled(mode) {
    const K = L.plan(.1).K[0];
    const h = .2, xs = [[-.9, 0]], us = [];
    for (let k = 0; k < (mode === 'none' ? 8 : 30); k++) {
      const [p, v] = xs[k], e = p - sw(v);
      let u = Math.abs(e) < 1e-9 ? (Math.abs(v) < 1e-9 ? 0 : -Math.sign(v)) : -Math.sign(e);
      if (mode === 'mix' && Math.hypot(p, v) < .35) u = clamp(-(K[0] * p + K[1] * v), -1, 1);
      us.push(u); xs.push([p + h * v + h * h / 2 * u, v + h * u]);
    }
    const r = { xs, us };
    return r;
  }
})();
