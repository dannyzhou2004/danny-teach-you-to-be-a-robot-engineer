RCI.course({
  id: 'ei70140', code: 'EI70140', title: '最优控制与决策', en: 'Optimal Control and Decision Making', color: '#475b8a', version: 1,
  intro: '让机器人自己算出"每一刻该用多大力"。全课围着同一件小事：把一辆带着手爪的小车停到杯子前面。先用动态规划和 LQR 解它，再用优化和模型预测控制解它，最后让它从数据和试错里学着解。',
  exam: '笔试 90 分钟（TUMonline 模块描述）：考关键概念的理解，以及把它们用到新问题上。同一模块冬季学期用德语授课，夏季学期用英语授课。教席课程页写明讲课、习题课、Jupyter 例子的内容都会考。能带什么资料没有查到，以当学期公告为准',
  source: { name: 'TUMonline 模块描述 EI70140 与教席课程页（2026-12-25 查阅）', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1772070' },
  books: {
    bertsekas: { a: 'Dimitri P. Bertsekas', t: 'Dynamic Programming and Optimal Control', e: '第 1 卷第 4 版（Athena Scientific，2017）、第 2 卷第 4 版（2012）；模块描述列的参考书', url: 'http://www.athenasc.com/dpbook.html' },
    bertsekasrl: { a: 'Dimitri P. Bertsekas', t: 'Reinforcement Learning and Optimal Control', e: 'Athena Scientific，2019；模块描述列的参考书' },
    rmd: { a: 'James B. Rawlings, David Q. Mayne, Moritz M. Diehl', t: 'Model Predictive Control: Theory, Computation, and Design', e: '第 2 版（Nob Hill Publishing）；作者主页提供全文', url: 'https://sites.engineering.ucsb.edu/~jbraw/mpc/', free: true },
    sb: { a: 'Richard S. Sutton, Andrew G. Barto', t: 'Reinforcement Learning: An Introduction', e: '第 2 版（MIT Press，2018）；作者主页提供全文', url: 'http://incompleteideas.net/book/the-book-2nd.html', free: true },
    stengel: { a: 'Robert F. Stengel', t: 'Optimal Control and Estimation', e: '模块描述列的参考书' },
    gp: { a: 'Lars Grüne, Jürgen Pannek', t: 'Nonlinear Model Predictive Control', e: '模块描述列的参考书' },
    bbm: { a: 'Francesco Borrelli, Alberto Bemporad, Manfred Morari', t: 'Predictive Control for Linear and Hybrid Systems', e: '模块描述列的参考书' },
    ljung: { a: 'Lennart Ljung', t: 'System Identification: Theory for the User', e: '第 2 版；模块描述列的参考书' }
  },
  chapters: [
    { title: '最优控制问题', en: 'Optimal Control Problems' },
    { title: '动态规划', en: 'Dynamic Programming' },
    { title: '价值迭代与策略迭代', en: 'Value and Policy Iteration' },
    { title: '线性二次调节器 LQR', en: 'Linear Quadratic Regulator' },
    { title: '优化基础：凸与 KKT', en: 'Convexity and KKT Conditions' },
    { title: 'QP、SQP 与离散化', en: 'QP, SQP and Discretization' },
    { title: '迭代最优控制与极小值原理', en: 'Iterative Optimal Control and the Minimum Principle' },
    { title: '模型预测控制 MPC', en: 'Model Predictive Control' },
    { title: '稳定性与可行性', en: 'Stability and Feasibility' },
    { title: '非线性、鲁棒与实用 MPC', en: 'Nonlinear, Robust and Practical MPC' },
    { title: '从数据学模型', en: 'Learning Models from Data' },
    { title: '学到的模型加鲁棒控制', en: 'Robust Control with Learned Models' },
    { title: '强化学习的语言', en: 'The Language of Reinforcement Learning' },
    { title: '无模型强化学习', en: 'Model-Free Reinforcement Learning' },
    { title: '新方向与综合', en: 'Current Directions and Wrap-up' }
  ],
  syllabus: [
    { off: 'Optimale Steuerung: Dynamic Programming (DP), Bellman Gleichung', zh: '最优控制：动态规划与贝尔曼方程', ch: [1, 2] },
    { off: 'Value Iteration und Policy Iteration', zh: '价值迭代与策略迭代', ch: [3] },
    { off: 'Linear-quadratische Regler', zh: '线性二次调节器', ch: [4] },
    { off: 'Iterative Algorithmen der optimalen Steuerung', zh: '迭代最优控制算法', ch: [7] },
    { off: 'Grundlagen der Optimierung: Diskretisierung, KKT Bedingungen, Konvexität', zh: '优化基础：离散化、KKT 条件、凸性', ch: [5, 6] },
    { off: 'QP und SQP Methoden', zh: 'QP 与 SQP 方法', ch: [6] },
    { off: 'Modellprädiktive Regelung (MPC): Lineares MPC', zh: '模型预测控制：线性 MPC', ch: [8] },
    { off: 'Stabilität und Feasibility', zh: '稳定性与可行性', ch: [9] },
    { off: 'Nichtlineares und robustes MPC, Praktische Betrachtungen', zh: '非线性与鲁棒 MPC、实际实现问题', ch: [10] },
    { off: 'Modell-Lernen: Deterministische Ansätze (z.B. Lineare Regression, Neuronale Netze)', zh: '模型学习：确定性方法（线性回归、神经网络）', ch: [11] },
    { off: 'Probabilistische Ansätze (z.B. Bayes lineare Regression, Gauss Prozesse)', zh: '模型学习：概率方法（贝叶斯线性回归、高斯过程）', ch: [11, 12] },
    { off: 'Reinforcement Learning (RL): Markov Entscheidungsprozess, State-Value Function, Action Value Function', zh: '强化学习：马尔可夫决策过程、状态价值与动作价值', ch: [13] },
    { off: 'Modellbasiertes RL', zh: '基于模型的强化学习', ch: [13] },
    { off: 'Modellfreies RL (z.B. Monte Carlo, Q-Learning)', zh: '无模型强化学习（蒙特卡洛、Q-learning）', ch: [14] },
    { off: 'Aktuelle Forschungsfragen und Anwendungen', zh: '当前研究问题与应用', ch: [15] }
  ],
  beyond: '庞特里亚金极小值原理（第 7 章）、高斯过程 MPC（第 12 章）、经验回放（第 14 章）、深度强化学习、离线强化学习、安全学习（第 15 章）不在现行模块描述里，出现在本课前身 CIT4330014（Control for Robotics: from Optimal Control to Reinforcement Learning）的官方描述中，教席页写明那门课已改为本课。'
});

/* 全课共用：主线系统是"停到杯子前的小车"（双积分器），第二个例子是倒立摆。
   状态 x = [p, v]：p 离停车点的位置（米，左负右正），v 速度（米/秒）；推力 u（牛），小车 1 kg，所以 u 数值上等于加速度。 */
window.LIB_ei70140 = (function () {
  const L = {};
  L.CUP = .05;                                  // p 超过它就碰到杯子
  L.step = (x, u, T) => [x[0] + T * x[1], x[1] + T * u];   // 欧拉离散一步
  L.A = T => [[1, T], [0, 1]];
  L.B = T => [[0], [T]];
  /* 按给定推力跑 N 步。pol(k, x) 返回推力；kick(k) 返回这一步额外加到速度上的量 */
  L.roll = (x0, N, T, pol, kick) => {
    const xs = [x0.slice()], us = [];
    let x = x0.slice();
    for (let k = 0; k < N; k++) {
      const u = pol(k, x);
      x = L.step(x, u, T);
      if (kick) x = [x[0], x[1] + kick(k)];
      us.push(u); xs.push(x);
    }
    return { xs, us };
  };
  /* 代价 J = Σ (qp·p² + qv·v² + r·u²)·dt + 终端 (fp·p² + fv·v²) */
  L.cost = (xs, us, w) => {
    let J = 0;
    us.forEach((u, k) => { J += (w.qp * xs[k][0] ** 2 + w.qv * xs[k][1] ** 2 + w.r * u * u) * (w.dt || 1); });
    const e = xs[xs.length - 1];
    return J + w.fp * e[0] ** 2 + w.fv * e[1] ** 2;
  };
  /* 有限步线性二次问题的里卡蒂递推（推力只有一个）。返回每步的增益 K[k]（1×n）和起点代价矩阵 P */
  L.riccati = (A, B, Q, r, Qf, N) => {
    const { mul, T: tr, add, sub } = LA, K = [];
    let P = Qf;
    for (let k = N - 1; k >= 0; k--) {
      const BtP = mul(tr(B), P), S = r + mul(BtP, B)[0][0], G = mul(BtP, A)[0].map(v => v / S);
      K[k] = G;
      P = sub(add(Q, mul(tr(A), mul(P, A))), mul(mul(tr(A), mul(P, B)), [G]));
    }
    return { K, P };
  };
  /* 主线小车的最优反馈：阶段代价 T·(p² + r·u²)，终端 10(p² + v²)，N 步 */
  L.plan = (r, T = .2, N = 25) => {
    const R = L.riccati(L.A(T), L.B(T), [[T, 0], [0, 0]], T * r, [[10, 0], [0, 10]], N);
    R.u = (k, x) => -(R.K[k][0] * x[0] + R.K[k][1] * x[1]);
    return R;
  };
  /* 倒立摆：θ 从竖直向上量（弧度），摆长 1 m、质量 1 kg，u 为关节力矩。θ'' = 9.81 sin θ + u */
  L.pend = (x, f, dt) => LA.rk4(z => [z[1], 9.81 * Math.sin(z[0]) + f(z)], x, dt);

  /* —— 二次规划与线性 MPC —— */
  /* min ½zᵀHz + fᵀz，s.t. lo ≤ Az ≤ hi。ADMM：分解一次，反复迭代。返回 {z, viol, it}；viol 明显大于零表示无解 */
  L.qp = (H, f, A, lo, hi, maxIt = 6000) => {
    const n = f.length, m = lo.length, rho = .5, At = LA.T(A);
    const M = LA.mul(At, A).map((r, i) => r.map((v, j) => H[i][j] + rho * v + (i === j ? 1e-7 : 0)));
    const Mi = LA.inv(M), mv = (B, v) => B.map(r => { let s = 0; for (let i = 0; i < v.length; i++) s += r[i] * v[i]; return s; });
    let x = Array(n).fill(0), z = Array(m).fill(0), y = Array(m).fill(0), viol = 0, it = 0;
    for (; it < maxIt; it++) {
      const w = mv(At, z.map((v, i) => rho * v - y[i]));
      x = mv(Mi, w.map((v, i) => v - f[i] + 1e-7 * x[i]));
      const ax = mv(A, x), zo = z;
      z = ax.map((v, i) => { const q = 1.6 * v + (1 - 1.6) * zo[i]; return Math.min(hi[i], Math.max(lo[i], q + y[i] / rho)); });
      y = y.map((v, i) => v + rho * (1.6 * ax[i] + (1 - 1.6) * zo[i] - z[i]));
      if (it % 20 === 19) {
        const pr = Math.max(...ax.map((v, i) => Math.abs(v - z[i]))), Hx = mv(H, x), Aty = mv(At, y);
        const du = Math.max(...Hx.map((v, i) => Math.abs(v + f[i] + Aty[i])));
        if (pr < 1e-7 && du < 1e-7) break;
      }
    }
    viol = Math.max(0, ...mv(A, x).map((v, i) => Math.max(v - hi[i], lo[i] - v)));
    return { z: x, viol, it };
  };
  /* 把 N 步 MPC 写成只含推力的 QP。o: T 步长, r 用力权重, qf 终端权重(null 表示和阶段一样), Pf 终端矩阵, umax, pmax(null 不限) */
  L.condense = (x0, N, o) => {
    const T = o.T || .2, A = L.A(T), B = L.B(T), Phi = [], G = [];
    let Ak = [[1, 0], [0, 1]];
    const AB = [[B[0][0], B[1][0]]];
    for (let k = 1; k <= N; k++) { Ak = LA.mul(A, Ak); Phi.push(Ak); AB.push(LA.mul(Ak, B).map(r => r[0])); }
    for (let k = 1; k <= N; k++) G.push([0, 1].map(i => LA.range(N, j => j < k ? AB[k - 1 - j][i] : 0)));
    const stage = [[T, 0], [0, 0]], last = o.Pf || (o.qf == null ? stage : [[o.qf, 0], [0, o.qf]]);
    const H = LA.range(N, i => LA.range(N, j => i === j ? 2 * T * o.r : 0)), f = Array(N).fill(0);
    let free = Phi.map(P => [P[0][0] * x0[0] + P[0][1] * x0[1], P[1][0] * x0[0] + P[1][1] * x0[1]]);
    /* o.d：已知的每步速度附加量，写进自由响应 */
    if (o.d) { let x = x0; free = LA.range(N, k => (x = [x[0] + T * x[1], x[1] + (o.d[k] || 0)])); }
    for (let k = 0; k < N; k++) {
      const Q = k === N - 1 ? last : stage, g = G[k], Qg = [0, 1].map(a => g[0].map((_, j) => Q[a][0] * g[0][j] + Q[a][1] * g[1][j]));
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) H[i][j] += 2 * (g[0][i] * Qg[0][j] + g[1][i] * Qg[1][j]);
        f[i] += 2 * (Qg[0][i] * free[k][0] + Qg[1][i] * free[k][1]);
      }
    }
    const Ac = [], lo = [], hi = [], um = o.umax == null ? 1e6 : o.umax;
    LA.range(N, i => i).forEach(i => { Ac.push(LA.range(N, j => i === j ? 1 : 0)); lo.push(-um); hi.push(um); });
    if (o.pmax != null) for (let k = 0; k < N; k++) { Ac.push(G[k][0].slice()); lo.push(-1e6); hi.push(o.pmax - (o.margin ? o.margin[k] : 0) - free[k][0]); }
    /* o.stop：末端速度必须为零（停住以后 u = 0 就能一直待着） */
    if (o.stop) { Ac.push(G[N - 1][1].slice()); lo.push(-free[N - 1][1]); hi.push(-free[N - 1][1]); }
    return { H, f, A: Ac, lo, hi, G, free };
  };
  /* 当前状态解一次：返回整段计划和预测状态 */
  L.mpcPlan = (x0, N, o) => {
    const c = L.condense(x0, N, o), s = L.qp(c.H, c.f, c.A, c.lo, c.hi);
    const xs = [x0].concat(c.free.map((v, k) => [0, 1].map(i => v[i] + c.G[k][i].reduce((a, g, j) => a + g * s.z[j], 0))));
    return { us: s.z, xs, ok: s.viol < 2e-4, viol: s.viol };
  };
  /* 闭环：每步重解，只用第一个推力。kick(k) 是速度上的扰动。无解时停止并记录步号 */
  const cache = {};
  L.mpcRun = (x0, N, o, steps = 30, kick) => {
    const key = kick ? null : JSON.stringify([x0, N, o, steps]);
    if (key && cache[key]) return cache[key];
    const xs = [x0.slice()], us = [], plans = [];
    let x = x0.slice(), fail = null;
    for (let k = 0; k < steps; k++) {
      const p = L.mpcPlan(x, N, o);
      plans.push(p);
      if (!p.ok) { fail = k; break; }
      const u = p.us[0];
      x = L.step(x, u, o.T || .2);
      if (kick) x = [x[0], x[1] + kick(k)];
      us.push(u); xs.push(x);
    }
    const res = { xs, us, plans, fail };
    if (key) cache[key] = res;
    return res;
  };
  /* —— 画法 —— */
  /* 轨道、停车线、杯子。hit 为真时杯子倒下、水洒出来 */
  L.stage = (g, o = {}) => {
    g.line(Math.max(-1.5, g.vx[0] + .03), 0, Math.min(.72, g.vx[1] - .03), 0, { c: 'mut', w: 2.5 });
    const top = g.narrow ? .34 : .5;
    g.line(0, -.04, 0, top, { c: 'green', w: 2, dash: true });
    g.text(0, top, '停车点', { c: 'green', fs: 13, bold: 1, dy: -11 });
    if (o.hit) {
      g.poly([[.22, 0], [.48, 0], [.5, .15], [.25, .18]], { fill: 'gold', fa: .7, c: 'gold', w: 2 });
      g.path([[.47, .06], [.56, .02], [.62, .05], [.7, .01]], { c: 'blue', w: 4 });
      g.text(.55, .28, '撞翻了', { c: 'red', fs: 14, bold: 1 });
    } else {
      g.poly([[.21, 0], [.37, 0], [.39, .26], [.19, .26]], { fill: 'gold', fa: .5, c: 'gold', w: 2 });
      g.line(.2, .215, .38, .215, { c: 'blue', w: 3 });
      g.text(.29, .26, '杯子', { c: 'gold', fs: 13, bold: 1, dy: -12 });
    }
  };
  /* 小车：中心在 p，车头带手爪。o.u 推力箭头，o.v 速度箭头 */
  L.cart = (g, p, o = {}) => {
    const c = o.c || 'blue', a = o.a == null ? 1 : o.a;
    g.rect(p - .15, .06, .3, .16, { fill: c, fa: .35 * a, c, w: 2.5, r: 5, a });
    g.dot(p - .09, .035, { r: 6, c: 'ink', a });
    g.dot(p + .09, .035, { r: 6, c: 'ink', a });
    if (o.u) g.arrow(p - (o.u > 0 ? .15 : -.15), .14, p - (o.u > 0 ? .15 : -.15) + .16 * o.u, .14, { c: 'orange', w: 4 });
    if (o.v && Math.abs(o.v) > .03) g.arrow(p, .3, p + .28 * o.v, .3, { c: 'purple', w: 3 });
  };
  /* 小坐标图：cs = [{P, c, w, dash}]，refs = [{y, c, label}] */
  L.scope = (g, u0, v0, u1, v1, o) => {
    const p = g.panel(u0, v0, u1, v1, { title: o.title, x: o.x, y: o.y, pad: { l: 36, r: 12, t: 28, b: 24 } });
    p.axes({ at: [o.x[0], LA.clamp(0, o.y[0], o.y[1])], xt: o.xt, yt: o.yt });
    p.clip(() => {
      (o.refs || []).forEach(r => { p.line(o.x[0], r.y, o.x[1], r.y, { c: r.c || 'gray', dash: true, w: 1.8 }); if (r.label) p.text(o.x[1], r.y, r.label, { c: r.c || 'gray', align: 'right', dx: -8, dy: r.dy == null ? -10 : r.dy, fs: 12 }); });
      (o.cs || []).forEach(c => { if (c.P && c.P.length > 1) p.path(c.P, { c: c.c, w: c.w || 2.5, dash: c.dash, a: c.a }); });
    });
    return p;
  };
  /* 整数格子上的小车（步长 1 秒）：p ∈ {−4…0}（超过 0 就撞杯），v ∈ {−2…2}，u ∈ {−1,0,1}。
     p' = p + v，v' = v + u。阶段代价 p² + u²，终端代价 10(p² + v²)。出界的推法不许用。 */
  L.GRID = { P: [-4, -3, -2, -1, 0], V: [-2, -1, 0, 1, 2], U: [-1, 0, 1] };
  L.gridStep = (p, v, u) => { const q = [p + v, v + u]; return q[0] < -4 || q[0] > 0 || q[1] < -2 || q[1] > 2 ? null : q; };
  L.gridCost = (p, u) => p * p + u * u;
  L.gridEnd = (p, v) => 10 * (p * p + v * v);
  const key = (p, v) => p + ',' + v;
  /* 倒推 N 步：返回 V[n]、pi[n]，n = 还剩几步 */
  L.gridDP = N => {
    const G = L.GRID, V = [{}], pi = [null];
    G.P.forEach(p => G.V.forEach(v => { V[0][key(p, v)] = L.gridEnd(p, v); }));
    for (let n = 1; n <= N; n++) {
      V[n] = {}; pi[n] = {};
      G.P.forEach(p => G.V.forEach(v => {
        let best = Infinity, bu = null;
        G.U.forEach(u => { const q = L.gridStep(p, v, u); if (!q) return; const J = L.gridCost(p, u) + V[n - 1][key(...q)]; if (J < best - 1e-9) { best = J; bu = u; } });
        V[n][key(p, v)] = best; pi[n][key(p, v)] = bu;
      }));
    }
    return { V, pi };
  };
  L.key = key;
  /* 读数区的小表格，第一行是表头 */
  L.tbl = rows => '<table>' + rows.map((r, i) => '<tr>' + r.map(c => `<${i ? 'td' : 'th'} style="padding:1px 9px 1px 2px;text-align:left">${String(c).replace(/^-/, '−')}</${i ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table>';
  /* 把状态序列变成 [时间, 分量] 折线；推力画成台阶 */
  L.line = (xs, T, i) => xs.map((x, k) => [k * T, x[i]]);
  L.stairs = (us, T) => us.flatMap((u, k) => [[k * T, u], [(k + 1) * T, u]]);
  return L;
})();
