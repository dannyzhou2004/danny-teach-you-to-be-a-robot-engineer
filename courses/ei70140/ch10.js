/* EI70140 第 10 章：非线性、鲁棒与实用 MPC。线性模型失准 → 实时迭代 → 扰动越线 → 管子 → 收紧 → 软约束 → 精确罚 → 计算延迟 → 热启动 → 无静差 */
(function () {
  const R = String.raw, L = LIB_ei70140, { fmt, range, clamp } = LA;
  const sign = v => fmt(v).replace(/^-/, '−');
  const near0 = v => Math.abs(v) < .0005 ? 0 : v;
  const T = .2, A = L.A(T), B = L.B(T), X0 = [-1, 0];
  const CART = { r: .01, qf: 10, umax: 1, pmax: L.CUP };
  /* 闭环：o 决定控制器看到的模型，w(k) 是真实系统里速度上的扰动 */
  const C = {};
  const robust = (W, tight, steps = 40) => {
    const key = 'r' + W + tight + steps;
    if (C[key]) return C[key];
    const xs = [X0.slice()], us = [], m = tight ? margins(W, 60)[59] : 0, K = gain();
    let x = X0.slice(), z = X0.slice();
    for (let k = 0; k < steps; k++) {
      let u;
      if (tight) {
        /* 管子 MPC：名义状态 z 按模型走，实际输入再加误差反馈 */
        const v = L.mpcPlan(z, 10, { r: .01, qf: 10, umax: .8, pmax: L.CUP - m }).us[0];
        u = clamp(v - (K[0] * (x[0] - z[0]) + K[1] * (x[1] - z[1])), -1, 1);
        z = L.step(z, v, T);
      } else u = clamp(L.mpcPlan(x, 10, CART).us[0], -1, 1);
      x = L.step(x, u, T); x = [x[0], x[1] + W]; us.push(u); xs.push(x);
    }
    return (C[key] = { xs, us });
  };
  /* 误差反馈增益（LQR 稳态值）和第 k 步需要留的余量 */
  let KK;
  const gain = () => KK || (KK = L.riccati(A, B, [[T, 0], [0, 0]], T * .1, [[0, 0], [0, 0]], 400).K[0]);
  const margins = (W, N) => {
    const K = gain(), Ac = [[1, T], [-T * K[0], 1 - T * K[1]]];
    let e = [0, W], sum = 0;
    return range(N, () => { sum += Math.abs(e[0]); e = [Ac[0][0] * e[0] + Ac[0][1] * e[1], Ac[1][0] * e[0] + Ac[1][1] * e[1]]; return sum; });
  };
  /* 确定性的"随机"扰动，保证每次画面一样 */
  const noise = k => { const v = Math.sin((k + 1) * 12.9898) * 43758.5453; return 2 * (v - Math.floor(v)) - 1; };
  /* 实时迭代：x+ = 1.5 sin x + u，两步问题，高斯牛顿 */
  const h = x => 1.5 * Math.sin(x);
  const gn = (x, z) => {
    const [a, b] = z, x1 = h(x) + a, x2 = h(x1) + b, d = 1.5 * Math.cos(x1), q = Math.sqrt(.1);
    const res = [x1, x2, q * a, q * b], J = [[1, 0], [d, 1], [q, 0], [0, q]];
    const H = [0, 1].map(i => [0, 1].map(j => J.reduce((s, r) => s + r[i] * r[j], 0))), g = [0, 1].map(i => J.reduce((s, r, k) => s + r[i] * res[k], 0));
    const dz = LA.solve(H, [-g[0], -g[1]]);
    return [a + dz[0], b + dz[1]];
  };
  const rti = (x0, its, n = 10) => {
    const xs = [x0], us = [];
    let x = x0, z = [0, 0];
    for (let k = 0; k < n; k++) { for (let i = 0; i < its; i++) z = gn(x, z); us.push(z[0]); x = h(x) + z[0]; xs.push(x); z = [z[1], 0]; }
    return { xs, us };
  };
  /* 计算延迟：第 k 步算出的推力晚 d 步才用上；comp 为真时先把状态往前推算 d 步 */
  let GD;
  const fastK = () => GD || (GD = L.riccati(A, B, [[T, 0], [0, 0]], T * .01, [[0, 0], [0, 0]], 400).K[0]);
  const delayRun = (d, comp) => {
    const K = fastK(), xs = [X0.slice()], us = [], queue = Array(d).fill(0);
    let x = X0.slice();
    for (let k = 0; k < 30; k++) {
      let y = x.slice();
      if (comp) queue.forEach(u => { y = L.step(y, u, T); });
      queue.push(clamp(-(K[0] * y[0] + K[1] * y[1]), -3, 3));
      const u = queue.shift();
      x = L.step(x, u, T); us.push(u); xs.push(x);
    }
    return { xs, us };
  };
  /* 投影梯度解 min ½zᵀHz + fᵀz，|z| ≤ 1；数到离精确解 ref 不足 0.01 用了多少次迭代 */
  const pg = (H, f, z0, ref) => {
    const Lc = Math.max(...H.map(r => r.reduce((s, v) => s + Math.abs(v), 0)));
    let z = z0.slice(), it = 0;
    for (; it < 6000; it++) {
      if (Math.max(...z.map((v, i) => Math.abs(v - ref[i]))) < .01) break;
      z = z.map((v, i) => clamp(v - (H[i].reduce((s, h2, j) => s + h2 * z[j], 0) + f[i]) / Lc, -1, 1));
    }
    return { z, it };
  };
  const warm = () => {
    if (C.warm) return C.warm;
    const N = 10, o = { r: .1, qf: 10, umax: 1 }, cold = [], hot = [];
    let x = X0.slice(), prev = null;
    for (let k = 0; k < 20; k++) {
      const c = L.condense(x, N, o), ref = L.qp(c.H, c.f, c.A, c.lo, c.hi, 20000).z;
      const a = pg(c.H, c.f, Array(N).fill(0), ref), b = pg(c.H, c.f, prev ? prev.slice(1).concat([prev[N - 1]]) : Array(N).fill(0), ref);
      cold.push(a.it); hot.push(b.it); prev = b.z; x = L.step(x, ref[0], T);
    }
    return (C.warm = { cold, hot });
  };
  /* 无静差：每步有未知的常值扰动 W；估计它并让预测把它算进去 */
  const offset = (W, on) => {
    const K = fastK(), xs = [X0.slice()], us = [];
    let x = X0.slice(), dh = 0, pred = null;
    for (let k = 0; k < 50; k++) {
      if (pred != null) dh += .3 * (x[1] - pred);
      /* 要抵消扰动，稳态推力为 −dh/T */
      const u = clamp(-(K[0] * x[0] + K[1] * x[1]) - (on ? dh / T : 0), -3, 3);
      pred = x[1] + T * u + dh;
      x = [x[0] + T * x[1], x[1] + T * u + W]; us.push(u); xs.push(x);
    }
    return { xs, us, dh };
  };
  const trace = (g, v0, v1, runs, o = {}) => {
    const p = L.scope(g, .02, v0, .98, v1, { title: o.title || '位置 p(t)，红线是杯子边', x: [0, o.tmax || 6], y: o.y || [-1.1, .4], xt: [1, 2, 3, 4, 5], yt: [-1, -.5], cs: runs.map(r => ({ P: L.line(r.xs, T, 0), c: r.c, w: 3 })), refs: [{ y: L.CUP, c: 'red' }] });
    runs.forEach((r, i) => { if (r.name) p.text((o.tmax || 6) * .7, -.5 - i * .22, r.name, { c: r.c, bold: 1, fs: 13 }); });
    return p;
  };

  RCI.chapter(10, {
    title: '非线性、鲁棒与实用 MPC', en: 'Nonlinear, Robust and Practical MPC',
    intro: {
      need: '第 6 章的 SQP 与线性化，第 8、9 章的 MPC。',
      goals: ['说清非线性 MPC 每周期在解什么', '算出扰动累积出来的误差范围并收紧约束', '解释软约束和精确罚', '处理计算延迟、热启动和常值扰动']
    },
    steps: [
      {
        sec: 'A 非线性', title: '直线模型猜得准吗',
        q: '把单摆在竖直处线性化后，用它预测大角度，会差多少？',
        why: ['学完这一章，机器人多会一件事：模型有偏差、计算要时间时，控制器仍然守得住边界。', '线性 MPC 预测错了，算出的推力就不对。', '日常：拿平地的经验开陡坡｜工业现场：大范围运动的机械臂要用非线性模型'],
        g: { q: '单摆从偏离竖直 1.5 弧度处放手，预测 0.6 秒。线性模型 θ″ = 9.81θ 会怎样？', o: ['把偏角估得偏大很多', '和非线性模型几乎重合', '把偏角估得偏小很多'], a: 0, why: '线性模型用 θ 代替 sin θ；θ 大时 θ 比 sin θ 大，重力被高估。' },
        body: R`单摆 \(\ddot\theta=9.81\sin\theta\)（\(\theta\) 从竖直向上量）。在 0 附近 \(\sin\theta\approx\theta\)，角度一大就不准。<b>非线性 MPC</b>（nonlinear MPC, NMPC）直接把非线性模型写进约束\[x_{k+1}=f(x_k,u_k)\]于是优化问题不再是二次规划，也不再保证凸，只能用第 6 章的 SQP 反复线性化求解。`,
        bodyS: '一把直尺只能贴住曲线的一小段。走远了还照着直尺估计，就越估越离谱。<br>拖起始角度，看两条线分开多少。',
        one: '偏离线性化点越远，线性预测误差越大。', next: '非线性问题每周期解到收敛太慢，怎么办？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: '起始偏角（弧度）', min: .1, max: 1.5, step: .1, val: 1.5 }],
        draw(g, s) {
          const a = s.locked ? 1.5 : s.a, nl = [[a, 0]], li = [[a, 0]];
          for (let k = 0; k < 60; k++) { nl.push(LA.rk4(z => [z[1], 9.81 * Math.sin(z[0])], nl[k], .01)); li.push(LA.rk4(z => [z[1], 9.81 * z[0]], li[k], .01)); }
          const top = a * 4.2;
          const p = L.scope(g, .02, .03, .98, .97, { title: '偏角 θ(t)', x: [0, .6], y: [-top * .06, top], xt: [.2, .4], yt: top > 3 ? [2, 4] : [.5, 1, 2], cs: [{ P: L.line(nl, .01, 0), c: 'blue', w: 3 }].concat(s.locked ? [] : [{ P: L.line(li, .01, 0), c: 'orange', w: 3 }]) });
          p.text(.05, top * .9, '蓝：非线性', { c: 'blue', bold: 1, align: 'left' });
          p.text(.05, top * .76, s.locked ? '线性模型会画到哪？' : '橙：线性', { c: s.locked ? 'gold' : 'orange', bold: 1, align: 'left' });
        },
        info: s => { let n = [s.a, 0], l = [s.a, 0]; for (let k = 0; k < 60; k++) { n = LA.rk4(z => [z[1], 9.81 * Math.sin(z[0])], n, .01); l = LA.rk4(z => [z[1], 9.81 * z[0]], l, .01); } return `0.6 秒后：非线性 ${fmt(n[0])}，线性 ${fmt(l[0])}，相差 <b>${fmt(l[0] - n[0])}</b> 弧度`; }
      },
      {
        sec: 'A 非线性', title: '每周期只迭代一次',
        q: '每个周期没时间把非线性问题解到收敛，只做一轮行吗？',
        why: ['这叫实时迭代，让非线性 MPC 能跑在毫秒级的机器人上。', '上一步的解平移一格，已经离这一步的解很近。', '日常：导航不必每秒从头规划全程，在原路线上修一点｜工业现场：腿足机器人的在线优化常这样做'],
        g: { q: '每个周期只做一轮线性化求解，并用上一步的解做起点。和每次解到收敛相比，闭环轨迹会怎样？', o: ['几乎一样，差别很快消失', '永远差一个固定的大偏差', '完全乱掉，系统马上发散'], a: 0, why: '起点已经很接近，一轮修正就够；随着状态变化，迭代和系统一起收敛。' },
        body: R`系统 \(x^+=1.5\sin x+u\)，两步问题\[\min\ x_1^2+x_2^2+0.1(u_0^2+u_1^2)\]\(x_2=1.5\sin x_1+u_1\) 对 \(u_0\) 非线性。每轮在当前点线性化残差、解一个小的线性最小二乘（<b>高斯牛顿</b>，SQP 的一种简化）。<b>实时迭代</b>（real-time iteration）：每个采样周期只做一轮，下一周期用平移后的解接着做。`,
        bodyS: '考卷太长做不完，就每次在上次的草稿上改一遍。题目每次只变一点点，草稿越改越准。<br>切换迭代次数，比两条轨迹。',
        one: '热启动加单轮迭代，通常足以跟上缓慢变化的最优解。', next: '模型对了，还有外来的扰动呢？',
        hard: R`收敛性需要采样足够快，使相邻两步的问题足够接近。扰动很大时单轮迭代可能跟不上。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'n', label: '每周期迭代次数', opts: [['1', '1 次'], ['20', '20 次']], val: '1' }],
        draw(g, s) {
          const full = rti(1.4, 20), one = rti(1.4, +s.n);
          const p = L.scope(g, .02, .03, .98, .55, { title: '状态 x', x: [0, 10], y: [-.4, 1.7], xt: [2, 4, 6, 8], yt: [.5, 1, 1.5], cs: s.locked ? [{ P: full.xs.map((v, k) => [k, v]), c: 'mut', w: 3 }] : [{ P: full.xs.map((v, k) => [k, v]), c: 'mut', w: 6, a: .5 }, { P: one.xs.map((v, k) => [k, v]), c: 'blue', w: 3 }] });
          p.text(6, 1.3, s.locked ? '灰：解到收敛。一次呢？' : '灰：收敛解  蓝：所选', { c: s.locked ? 'gold' : 'mut', bold: 1, fs: 13 });
          L.scope(g, .02, .57, .98, .98, { title: '输入 u', x: [0, 10], y: [-1.8, .6], xt: [2, 4, 6, 8], yt: [-1.5, -1, -.5], cs: [{ P: L.stairs((s.locked ? full : one).us, 1), c: 'orange' }] });
        },
        info: s => { const full = rti(1.4, 20), one = rti(1.4, +s.n), d = Math.max(...one.xs.map((v, i) => Math.abs(v - full.xs[i]))); return `和收敛解的最大差距 <b>${fmt(d, 3)}</b>，第 10 步 x = ${sign(near0(one.xs[10]))}`; }
      },
      {
        sec: 'B 鲁棒', title: '一股风就越线了',
        q: '名义 MPC 严格守着约束，有扰动时还守得住吗？',
        why: ['优化器眼里的世界没有扰动。', '最优解常常贴着边界走，任何小扰动都会越界。', '日常：贴着路沿开车，一阵侧风就蹭上｜工业现场：贴着力矩上限规划的动作在实机上超限'],
        g: { q: '每步都有一阵风给速度加一点。控制器不知道有风，按杯子线约束规划。会怎样？', o: ['每步重算，绝不会越过杯子线', '立刻无解，小车完全停下不动', '风大一些时，小车会越过线'], a: 2, why: '重算能纠偏，但总是慢一步：下一步的扰动没有算进去。' },
        body: R`名义 MPC 假设 \(x^+=Ax+Bu\)，实际是\[x^+=Ax+Bu+w\]\(w\) 是扰动。约束 \(p\le0.05\) 只对预测成立。滚动时域的反馈能减小误差，但<b>不能保证</b>约束。画面里风沿正向吹（朝杯子），改风力看最远位置。`,
        bodyS: '计划写得再守规矩，外面有人推你，实际位置就和计划不一样了。<br>拖风力。',
        one: '名义约束满足不等于实际约束满足。', next: '能不能事先算出误差最大会有多大？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'w', label: '风（每步速度增加）', min: 0, max: .03, step: .01, val: .02 }],
        draw(g, s) {
          const r = robust(s.locked ? 0 : s.w, false);
          trace(g, .03, .97, [{ xs: r.xs, c: 'blue' }], { tmax: 8 });
          if (s.locked) g.text(.5, .55, '加上风以后呢？', { bold: 1, c: 'gold' });
        },
        info: s => { const m = Math.max(...robust(s.w, false).xs.map(x => x[0])); return `最远 <b>${fmt(m, 3)}</b> 米${m > L.CUP + 1e-4 ? '，<b class="no">越过杯子边</b>' : '，没有越过'}`; }
      },
      {
        sec: 'B 鲁棒', title: '误差装进一根管子',
        q: '扰动有界，误差会不会无限累积？',
        why: ['有反馈时，误差被限制在一个固定范围里。', '这个范围就是"管子"的半径。', '日常：车道里左右晃，但有固定幅度｜工业现场：鲁棒 MPC 用它决定留多少余量'],
        g: { q: '误差按 e⁺ = 0.5e + w 演化，|w| ≤ 0.1，从 e = 0 开始。|e| 最大能到多少？', o: ['不超过 0.1', '不超过 0.2', '可以无限增大'], a: 1, why: '最坏情况 0.1 + 0.05 + 0.025 + … = 0.2。' },
        body: R`给名义轨迹 \(z\) 配一个误差反馈 \(u=v-K(x-z)\)，误差 \(e=x-z\) 满足 \(e^+=(A-BK)e+w\)。标量例子 \(e^+=0.5e+w\)：最坏情况每步都朝同一边\[|e_k|\le0.1\,(1+0.5+\dots+0.5^{k-1})\to\frac{0.1}{1-0.5}=0.2\]实际状态总在名义值 ±0.2 之内，这根带子叫<b>管子</b>（tube）。`,
        bodyS: '每次偏差先缩一半，再被推一下。推得再久，缩和推最后打平，偏差停在一个固定上限。<br>拖反馈强度，看管子粗细。',
        one: '稳定的误差动态加有界扰动，误差有固定上界。', next: '知道了管子多粗，约束该怎么改？',
        ex: { q: R`\(e^+=0.8e+w\)，\(|w|\le0.1\)。管子半径？`, s: [R`\(0.1/(1-0.8)\)`], a: R`\(0.5\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: '误差的收缩系数', min: 0, max: .9, step: .1, val: .5 }],
        draw(g, s) {
          const a = s.locked ? .5 : Math.round(s.a * 10) / 10, R0 = .1 / (1 - a);
          const es = [0]; for (let k = 0; k < 30; k++) es.push(a * es[k] + .1 * noise(k));
          const p = g.panel(.02, .03, .98, .97, { title: '名义轨迹（虚线）和实际状态（蓝）', x: [0, 30], y: [-.4, 2.4], pad: { l: 30, r: 10, t: 28, b: 16 } });
          p.axes({ at: [0, 0], xt: [10, 20], yt: [.5, 1, 1.5, 2] });
          const z = k => 1.4 * Math.pow(.85, k) + .3;
          if (!s.locked) p.poly(range(31, k => [k, z(k) + R0]).concat(range(31, k => [30 - k, z(30 - k) - R0])), { fill: 'green', fa: .18, c: null });
          p.clip(() => { p.plot(z, 0, 30, { c: 'mut', w: 2, dash: true }); if (!s.locked) p.path(es.map((e, k) => [k, z(k) + e]), { c: 'blue', w: 2.5 }); });
          if (s.locked) p.text(15, 1.8, '实际状态能偏离虚线多远？', { bold: 1, c: 'gold' });
        },
        info: s => `管子半径 0.1 / (1 − ${fmt(s.a, 1)}) = <b>${fmt(.1 / (1 - s.a))}</b>`
      },
      {
        sec: 'B 鲁棒', title: '把约束往里收',
        q: '约束要收紧多少，实际才一定不越线？',
        why: ['这叫约束收紧，是鲁棒 MPC 最常用的实现。', '名义问题照常解，只把上限改小。', '日常：限高 3 米的洞，货只装到 2.8 米｜工业现场：安全距离就是收紧量'],
        g: { q: '预测越靠后的时刻，杯子线要收紧的量应当怎样？', o: ['越靠后越大，最后趋于上限', '每一步都一样，是个常数', '越靠后越小，直到可以忽略'], a: 0, why: '越远的时刻累积的扰动越多；反馈使累积量有界。' },
        body: R`对预测第 \(k\) 步，名义位置要满足\[p_k\le0.05-m_k,\qquad m_k=\sum_{i<k}\big|[1\ 0](A-BK)^i w\big|\]\(m_k\) 是最坏扰动在位置上累积出的偏差。\(K\) 取误差反馈用的 LQR 增益。画面同样的风（每步 0.02）。蓝线是<b>管子 MPC</b>：名义状态按模型走、守收紧后的线（直接用余量的上限），实际输入再加误差反馈 \(-K(x-z)\)。名义输入也收紧到 \(\pm0.8\)，给反馈留出力气。比较最远位置：不收紧 0.113 米（越线），收紧后 0.048 米。固定的误差反馈顶不掉一直朝一边吹的风，所以最后停的位置会偏离停车点（本章最后一步解决）。`,
        bodyS: '知道自己最多会被推偏多少，就提前把警戒线往回画这么多。越远的将来越说不准，线画得越靠里。<br>开关收紧，比两条线。',
        one: '按最坏误差收紧名义约束，实际轨迹就守得住原约束。', next: '万一扰动超出假设，问题无解了呢？',
        ex: { q: R`一步扰动只改变速度 \(\Delta v=0.06\)，步长 0.2 秒。第 2 步要留多少位置余量（忽略反馈修正）？`, s: [R`第 1 步位置不变，\(m_1=0\)`, R`第 2 步 \(\Delta p=0.2\times0.06\)`], a: R`\(m_2=0.012\) 米` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'c', label: '约束', opts: [['1', '收紧'], ['0', '不收紧']], val: '1' }],
        draw(g, s) {
          const W = .02, m = margins(W, 10);
          if (s.locked) { const p = L.scope(g, .02, .03, .98, .97, { title: '预测窗口里的杯子线', x: [0, 10], y: [-.3, .15], xt: [2, 4, 6, 8], yt: [-.2, -.1], cs: [], refs: [{ y: L.CUP, c: 'red' }] }); p.text(5, -.1, '每一步要往下收多少？', { bold: 1, c: 'gold' }); return; }
          const a = robust(W, false), b = robust(W, true);
          trace(g, .02, .58, [{ xs: a.xs, c: 'orange', name: '不收紧' }].concat(s.c === '1' ? [{ xs: b.xs, c: 'blue', name: '收紧' }] : []), { tmax: 8, y: [-1.1, .4] });
          L.scope(g, .02, .6, .98, .98, { title: '第 k 步要留的余量 m_k', x: [1, 10], y: [-.005, .05], xt: [3, 5, 7, 9], yt: [.02, .04], cs: [{ P: m.map((v, i) => [i + 1, v]), c: 'green', w: 3 }] });
        },
        info: s => { const r = robust(.02, s.c === '1'), mx = Math.max(...r.xs.map(x => x[0])), lim = margins(.02, 60)[59]; return `最远 <b>${fmt(mx, 3)}</b> 米${mx > L.CUP + 1e-4 ? '，<b class="no">越线</b>' : '，守住了'}${s.c === '1' ? `；名义上限 0.05 − ${fmt(lim, 3)} = ${fmt(L.CUP - lim, 3)}` : ''}`; }
      },
      {
        sec: 'C 软约束', title: '宁可违一点，也要有解',
        q: '状态已经越界，硬约束下优化无解，控制器该怎么办？',
        why: ['无解时控制器给不出任何推力，比越界一点更危险。', '软约束让优化永远有解。', '日常：迟到不可避免时，选迟到最少的走法｜工业现场：状态约束几乎都写成软的，输入约束保持硬的'],
        body: R`给状态约束加一个<b>松弛变量</b>（slack）\(\varepsilon\ge0\)，并在代价里罚它：\[x\le x_{\max}+\varepsilon,\qquad J+\rho\,\varepsilon\]输入限制是物理上限，保持<b>硬约束</b>。最小例子：当前 \(x=0\)，下一步 \(x_1=x+u\)，目标是让 \(x_1\) 到 2，状态约束 \(x_1\le1\)：\[\min_u\ (x+u-2)^2+\rho\max(0,x+u-1)\]因为 \(x=0\)，数值上 \(x_1\) 就是 \(u\)。`,
        bodyS: '把"绝对不许"改成"超了要罚款"。罚得越重越不愿超，但再急也总能给出一个办法。<br>拖罚款额，看选在哪。',
        one: '软约束：违反量进代价，问题永远可行。', next: '罚多重，才等于硬约束？',
        ex: { q: R`\(\rho=1\) 时最优 \(u\)？`, s: [R`在 \(u>1\) 上求导：\(2(u-2)+1=0\)`], a: R`\(u=1.5\)，违反 0.5` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'r', label: '罚的权重 \\(\\rho\\)', min: 0, max: 4, step: .5, val: .5, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const rho = s.r, f = u => (u - 2) ** 2 + rho * Math.max(0, u - 1), u = rho < 2 ? 2 - rho / 2 : 1;
          const p = g.panel(.02, .03, .98, .97, { title: '带罚的代价', x: [0, 3], y: [-.4, 5], pad: { l: 30, r: 10, t: 28, b: 16 } });
          p.axes({ at: [0, 0], xt: [1, 2], yt: [1, 2, 3, 4], xl: 'u' });
          p.line(1, 0, 1, 4.8, { c: 'red', dash: true });
          p.clip(() => p.plot(f, 0, 3, { c: 'blue', w: 3 }));
          p.dot(u, f(u), { r: 9, c: 'gold' });
        },
        info: s => { const u = s.r < 2 ? 2 - s.r / 2 : 1; return `最优 u = <b>${fmt(u)}</b>，违反量 ${fmt(u - 1)}`; }
      },
      {
        sec: 'C 软约束', title: '一次罚和二次罚',
        q: '罚绝对值和罚平方，哪个能做到"能守就完全守"？',
        why: ['选错罚函数，约束会长期被轻微违反。', '考试常问精确罚的条件。', '日常：固定罚款和按超速平方罚款｜工业现场：常两种一起用'],
        g: { q: '把罚项换成 ρ·ε²。ρ 取一个有限的大数，约束本来能满足时，解会恰好落在 u = 1 吗？', o: ['会，任何正的 ρ 都行', '不会，总超出一点点', '会，只要 ρ 大于某个有限值'], a: 1, why: '平方罚在边界处斜率为零，挡不住代价往外的拉力。' },
        body: R`沿用上一步的例子（\(x=0\)，约束 \(x_1=u\le1\) 是软的状态约束）。一次罚 \(\rho\varepsilon\) 在边界上有固定斜率 \(\rho\)。当 \(\rho\) 不小于原问题约束的 KKT 乘子（这里是 2）时，解和硬约束<b>完全相同</b>，叫<b>精确罚</b>（exact penalty）。二次罚 \(\rho\varepsilon^2\) 的解是\[u=\frac{2+\rho}{1+\rho}>1\]只能无限接近。`,
        bodyS: '固定单价的罚款，单价高过好处就没人超。按平方算的罚款，超一丁点几乎不花钱，总有人超一丁点。<br>切换两种罚。',
        one: '一次罚权重超过乘子就精确；二次罚永远留一点违反。', next: '约束处理好了。还有一件事：算推力本身要花时间。',
        ex: { q: R`二次罚 \(\rho=9\)，违反量？`, s: [R`\(u=11/10\)`], a: R`\(0.1\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '罚的形式', opts: [['1', '一次 ρε'], ['2', '二次 ρε²']], val: '1' }, { k: 'r', label: '\\(\\rho\\)', min: 0, max: 10, step: 1, val: 2 }],
        draw(g, s) {
          const sol = r => s.m === '1' ? Math.max(1, 2 - r / 2) : (2 + r) / (1 + r);
          const p = g.panel(.02, .03, .98, .97, { title: '最优 u 随 ρ 的变化', x: [0, 10.4], y: [.7, 2.15], pad: { l: 34, r: 10, t: 28, b: 16 } });
          p.axes({ at: [0, .7], xt: [2, 4, 6, 8, 10], yt: [1, 1.5, 2] });
          p.line(0, 1, 10.4, 1, { c: 'red', dash: true });
          if (s.locked) { p.dot(0, 2, { r: 7, c: 'gold' }); p.text(5, 1.6, 'ε² 罚能压到红线上吗？', { bold: 1, c: 'gold' }); return; }
          p.clip(() => p.plot(sol, 0, 10, { c: 'blue', w: 3 })); p.dot(s.r, sol(s.r), { r: 9, c: 'gold' });
        },
        info: s => { const u = s.m === '1' ? Math.max(1, 2 - s.r / 2) : (2 + s.r) / (1 + s.r); return `ρ = ${s.r}：违反量 <b>${fmt(u - 1, 3)}</b>`; }
      },
      {
        sec: 'D 实现', title: '算出来时已经晚了',
        q: '推力晚一两个周期才用上，会怎样？',
        why: ['优化要时间，状态在这段时间里已经变了。', '补救办法：先把状态推算到推力生效的时刻。', '日常：看着几秒前的后视镜开车｜工业现场：实时系统都要做延迟补偿'],
        g: { q: '推力总是晚 2 个周期生效，控制器按当前状态计算、不做任何补偿。结果？', o: ['只是整体平移，形状不变', '来回摆幅越来越大，发散', '和没有延迟完全一样'], a: 1, why: '依据旧状态纠偏，纠得总是过时的；晚 2 个周期时，摆幅一次比一次大。' },
        body: R`设计算耗时使 \(u\) 晚 \(d\) 步生效。补偿办法：已经发出、尚未生效的输入是知道的，用模型把当前状态往前推 \(d\) 步，\[\hat x_{k+d}=A^dx_k+\sum_{i}A^{d-1-i}Bu_{k+i}\]再从这个预测状态解优化问题。画面用比较猛的反馈（推力限 3 牛）让效果明显。`,
        bodyS: '快递三天后到，下单时就该想三天后缺什么。控制器也要为"推力生效时的状态"做打算。<br>拖延迟，开关补偿。',
        one: '延迟引起过冲，严重时发散；用模型预测到生效时刻可以补回来。', next: '计算时间本身能不能缩短？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'd', label: '延迟周期数', min: 0, max: 2, step: 1, val: 2 }, { type: 'chips', k: 'c', label: '补偿', opts: [['0', '关'], ['1', '开']], val: '0' }],
        draw(g, s) {
          const r = delayRun(s.locked ? 0 : s.d, s.c === '1');
          trace(g, .03, .97, [{ xs: r.xs, c: 'blue' }], { title: '位置 p(t)', y: [-1.2, 1.7] });
          if (s.locked) g.text(.5, .75, '晚两步会怎样？', { bold: 1, c: 'gold' });
        },
        info: s => `最远 <b>${fmt(Math.max(...delayRun(s.d, s.c === '1').xs.map(x => x[0])), 3)}</b> 米`
      },
      {
        sec: 'D 实现', title: '从上一次的答案开始',
        q: '每个周期的优化问题很像，能省计算吗？',
        why: ['热启动常能明显减少迭代次数。', '移位后的旧解几乎就是新解。', '日常：改上周的周报比从空白写快｜工业现场：嵌入式求解器普遍支持'],
        g: { q: '用迭代法解每步的二次规划。起点取上一步解的平移，和从零开始相比？', o: ['次数反而增加，因旧解误导', '次数完全一样，只看问题', '迭代次数通常明显减少'], a: 2, why: '起点离最优越近，需要的迭代越少。' },
        body: R`把上一步的最优序列左移一格、末尾重复一次最后的值，作为迭代起点，叫<b>热启动</b>（warm start）。画面用<b>投影梯度法</b>（沿负梯度走一步，再截到限制内）解 \(N=10\) 的问题，停止标准相同（离精确解不到 0.01），数每个周期的迭代次数。注意看合计：20 步里热启动明显更省，但第 8、9 步反而比从零开始多（旧解离新解较远时会这样）。`,
        bodyS: '两次考试题目几乎一样，拿上次的答案改几笔就行。<br>拖到某一步看次数。',
        one: '用平移的旧解做起点，合计明显更省迭代，个别步可能更多。', next: '最后一个麻烦：有一股一直在的风，停不准。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k', label: '第几步', min: 1, max: 19, step: 1, val: 5 }],
        draw(g, s) {
          const w = warm(), top = Math.max(...w.cold) * 1.15;
          const p = g.panel(.02, .03, .98, .97, { title: '每步的迭代次数', x: [-.5, 20], y: [-top * .07, top], pad: { l: 40, r: 10, t: 28, b: 8 } });
          p.axes({ at: [-.5, 0], yt: [Math.round(top * .3), Math.round(top * .6)] });
          w.cold.forEach((v, k) => p.rect(k - .4, 0, .38, v, { fill: 'gray', fa: .5, c: null }));
          if (s.locked) { p.text(10, top * .8, '灰：从零开始。热启动呢？', { bold: 1, c: 'gold' }); return; }
          w.hot.forEach((v, k) => p.rect(k + .02, 0, .38, v, { fill: 'blue', fa: k === s.k ? 1 : .55, c: null }));
          p.text(10, top * .9, '灰：从零　蓝：热启动', { c: 'mut', bold: 1, fs: 13 });
        },
        info: s => { const w = warm(), sum = a => a.reduce((x, y) => x + y, 0); return `第 ${s.k} 步：从零 ${w.cold[s.k]} 次，热启动 <b>${w.hot[s.k]}</b> 次。20 步合计 ${sum(w.cold)} 对 ${sum(w.hot)}`; }
      },
      {
        sec: 'D 实现', title: '一直吹的风，一直差一点',
        q: '常值扰动下，为什么总停在目标旁边？',
        why: ['模型里没有的常值力会留下稳态偏差。', '估计它、写进预测，偏差就消失。', '日常：斜坡上停车要一直带点油门｜工业现场：叫无静差控制，过程控制标配'],
        g: { q: '风一直朝杯子吹。控制器只按偏差给推力，最后小车停在哪？', o: ['停在偏向顺风一侧的地方', '停在偏向逆风一侧的地方', '正好停在停车点上'], a: 0, why: '要抵消风需要持续的推力，而推力和偏差成正比，所以必须留着偏差。' },
        body: R`扰动模型 \(x^+=Ax+Bu+\begin{bmatrix}0\\d\end{bmatrix}\)。每步比较预测速度和实测速度，修正估计\[\hat d\leftarrow\hat d+0.3\,(v_{\text{实测}}-v_{\text{预测}})\]然后让稳态推力抵消它：\(u=-Kx-\hat d/T\)。在 MPC 里等价于把 \(\hat d\) 写进预测方程。这叫<b>无静差</b>（offset-free）控制。`,
        bodyS: '发现每次都比预想的多走一点，就记下"这里有股风"，以后出力时先把它顶掉。<br>开关估计，看最后停哪。',
        one: '把扰动当状态来估计并放进预测，就能消除稳态偏差。', next: '下一章：模型本身从哪来？从数据里学。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'e', label: '扰动估计', opts: [['0', '关'], ['1', '开']], val: '0' }],
        draw(g, s) {
          const r = offset(.06, s.e === '1');
          if (s.locked) { const p = trace(g, .03, .97, [], { title: '停车点在 0', tmax: 10, y: [-1.1, .7] }); p.line(0, 0, 10, 0, { c: 'green', dash: true }); p.dot(0, -1, { r: 8, c: 'blue' }); p.text(5, .45, '风往上推，最后停哪？', { bold: 1, c: 'gold' }); return; }
          const p = trace(g, .03, .97, [{ xs: r.xs, c: 'blue' }], { title: '位置 p(t)', tmax: 10, y: [-1.1, .7] });
          p.line(0, 0, 10, 0, { c: 'green', dash: true });
        },
        info: s => { const r = offset(.06, s.e === '1'); return `10 秒后位置 <b>${sign(near0(r.xs[50][0]))}</b> 米${s.e === '1' ? `，估计的扰动 ${fmt(r.dh, 3)}（真值 0.06）` : ''}`; }
      }
    ],
    quiz: [
      { q: '非线性 MPC 与线性 MPC 相比，每周期的优化问题通常是？', o: ['规模更小的线性规划', '非凸的非线性规划问题', '有闭式解的线性方程组', '不再带任何约束的问题'], a: 1, e: '动力学作为非线性等式约束，一般非凸。' },
      { q: '实时迭代（real-time iteration）的做法是？', o: ['每周期一直迭代到收敛', '离线求解后只查表执行', '隔很多周期才求解一次', '每周期只做一轮线性化'], a: 3, e: '用平移的旧解热启动，一轮即用。' },
      { q: '约束收紧的余量沿预测步变大，原因是？', o: ['扰动在更长时间里累积', '优化器数值误差逐步变大', '输入上限随步数逐步减小', '代价权重随步数逐步增大'], a: 0, e: '有误差反馈时累积量有界。' },
      { q: '通常把哪一类约束做成软约束？', o: ['初始状态必须等于实测值', '执行器的物理输入上限', '可以短暂超出的状态限制', '系统的动力学方程本身'], a: 2, e: '物理上限软化没有意义。' },
      { q: '一次罚成为精确罚的条件是权重？', o: ['小于代价函数的最小值', '恰好等于零', '不小于该约束的乘子值', '随预测步数成正比增大'], a: 2, e: '斜率足够大，挡得住代价往外的拉力。' },
      { q: '消除常值扰动造成的稳态偏差，可以？', o: ['把采样周期大幅加长', '估计扰动并写进预测', '去掉所有的状态约束', '把预测步数大幅缩短'], a: 1, e: '这就是无静差 MPC 的扰动模型。' }
    ],
    drills: [
      { en: R`Error dynamics \(e^+=0.6e+w\), \(|w|\le0.2\), \(e_0=0\). Give the bound after 3 steps and as \(k\to\infty\).`, q: R`\(e^+=0.6e+w\)，\(|w|\le0.2\)，\(e_0=0\)。3 步后和无穷步后的误差界？`, s: [R`\(0.2(1+0.6+0.36)\)`, R`\(0.2/(1-0.6)\)`], a: R`\(0.392\)；\(0.5\)` },
      { en: R`State constraint \(x\le2\), tube from the previous problem (infinite horizon), input law \(u=v-0.4(x-z)\), \(|u|\le1\). Give the tightened constraints for the nominal \(z\) and \(v\).`, q: R`状态约束 \(x\le2\)，用上题的无穷步误差界，输入 \(u=v-0.4(x-z)\)、\(|u|\le1\)。名义量 \(z,v\) 的收紧约束？`, s: [R`\(z\le2-0.5\)`, R`\(|v|\le1-0.4\times0.5\)`], a: R`\(z\le1.5,\ |v|\le0.8\)` },
      { en: R`Solve \(\min_u (u-3)^2+\rho\max(0,u-1)\) for \(\rho=2\) and \(\rho=6\).`, q: R`解 \(\min_u (u-3)^2+\rho\max(0,u-1)\)，\(\rho=2\) 和 \(\rho=6\)。`, s: [R`\(u>1\) 上：\(u=3-\rho/2\)`, R`硬约束解的乘子是 \(4\)`], a: R`\(\rho=2\)：\(u=2\)；\(\rho=6\)：\(u=1\)` },
      { en: R`A constant disturbance acts on \(x^+=x+u+d\) with \(d=0.3\) and the controller is \(u=-0.5x\). What is the steady-state offset?`, q: R`\(x^+=x+u+d\)，\(d=0.3\)，控制器 \(u=-0.5x\)。稳态偏差？`, s: [R`稳态 \(x=x-0.5x+0.3\)`], a: R`\(x=0.6\)` }
    ],
    summary: [
      { t: '非线性 MPC', d: '模型直接进约束，SQP 解', f: R`x_{k+1}=f(x_k,u_k)` },
      { t: '管子与收紧', d: '按最坏误差留余量', f: R`z\in\mathcal X\ominus\mathcal E` },
      { t: '软约束', d: '违反进代价，永远有解', f: R`x\le x_{\max}+\varepsilon` },
      { t: '实时与热启动', d: '旧解平移接着算', f: R`(u_1,\dots,u_{N-1},u_{N-1})` },
      { t: '无静差', d: '估计扰动写进预测', f: R`x^+=Ax+Bu+d` }
    ],
    read: [
      { b: 'rmd', s: '讲鲁棒 MPC 与输出调节的部分', t: '看管子 MPC 和无静差的标准做法' },
      { b: 'gp', s: '讲非线性 MPC 数值实现的部分', t: '看实时迭代与热启动' }
    ]
  });
})();
